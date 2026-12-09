"""Generate narration audio with Gemini TTS (supports inline [bracket] cues).

Usage:
  python scripts/tts_gemini.py --script script.txt --out public/generated/ep01/narration.wav
  python scripts/tts_gemini.py --script script.txt --out narration.wav --model gemini-3.8-flash-tts --voice Mako --temperature 2.0
  python scripts/tts_gemini.py --script script.txt --out narration.wav --model gemini-2.5-flash-preview-tts --voice Sadaltager --temperature 1.2

Notes:
  - Reads GEMINI_API_KEY from environment or local .env file (never hardcode keys).
  - For gemini-3.8-flash-tts, place all pacing/emotion instructions inside [square brackets]
    inside the script text (they are obeyed silently and NOT spoken aloud). Never use
    systemInstruction with gemini-3.8-flash-tts.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

from env_utils import load_dotenv_if_present
import quran_api

RETRYABLE_HTTP_CODES = {429, 500, 502, 503, 504}


def classify_http_error(code: int, body: str) -> str:
    low = body.lower()
    if code == 429 or "quota" in low or "resource_exhausted" in low or "rate" in low:
        return "quota_or_rate_limit"
    if code in (401, 403):
        return "auth_or_permission_error"
    if code >= 500:
        return "transient_server_error"
    return "client_request_error"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_api_key() -> str:
    load_dotenv_if_present(Path(__file__).resolve().parent.parent)
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    raise SystemExit("ERROR: GEMINI_API_KEY is not set in environment or .env")


def call_gemini_tts(
    req: urllib.request.Request,
    retries: int = 2,
    backoff_base: float = 2.0,
    timeout: int = 180,
) -> dict:
    """Execute Gemini TTS HTTP request with bounded exponential backoff on transient/429 errors."""
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            category = classify_http_error(e.code, err_body)
            if e.code in RETRYABLE_HTTP_CODES and attempt < retries:
                delay = backoff_base * (2**attempt)
                print(
                    f"WARNING: Gemini TTS HTTP {e.code} ({category}), retrying in {delay:.1f}s "
                    f"(attempt {attempt + 1}/{retries})...",
                    file=sys.stderr,
                )
                time.sleep(delay)
                last_err = e
                continue
            diagnostic = {
                "error": "gemini_tts_http_error",
                "http_status": e.code,
                "category": category,
                "retryable": e.code in RETRYABLE_HTTP_CODES,
                "detail": err_body[:800],
            }
            raise SystemExit(json.dumps(diagnostic, ensure_ascii=False, indent=2)) from e
        except urllib.error.URLError as e:
            if attempt < retries:
                delay = backoff_base * (2**attempt)
                print(
                    f"WARNING: Gemini TTS network error ({e.reason}), retrying in {delay:.1f}s "
                    f"(attempt {attempt + 1}/{retries})...",
                    file=sys.stderr,
                )
                time.sleep(delay)
                last_err = e
                continue
            diagnostic = {
                "error": "gemini_tts_network_error",
                "category": "network_error",
                "retryable": True,
                "detail": str(e.reason),
            }
            raise SystemExit(json.dumps(diagnostic, ensure_ascii=False, indent=2)) from e
    raise SystemExit(f"ERROR: Gemini TTS failed after {retries + 1} attempts: {last_err}")


def write_pcm_wav(raw_pcm: bytes, out_path: Path, sample_rate: int = 24000) -> None:
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(raw_pcm)


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def validate_gemini_bracket_cues(text: str, model: str) -> None:
    if model != "gemini-3.8-flash-tts":
        return
    if "[" not in text:
        print("WARNING: gemini-3.8-flash-tts responds best to inline English [bracket] style cues.", file=sys.stderr)
    for m in re.findall(r"\[([^\]]+)\]", text):
        if m.upper().startswith("QURAN:"):
            continue
        if re.search(r"[\u0600-\u06FF]", m):
            raise SystemExit(
                f"ERROR: Arabic text inside [{m}] may be spoken aloud by gemini-3.8-flash-tts! "
                "Use short English cues inside [square brackets] only (e.g. [warm dramatic tone])."
            )


def synthesize_gemini_segment(
    text: str,
    out_wav: Path,
    *,
    api_key: str,
    model: str,
    voice: str,
    temperature: float,
    retries: int,
    backoff: float,
) -> str:
    """Synthesize a single narration segment (NEVER Quranic verses) via Gemini TTS."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "temperature": temperature,
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice,
                    }
                }
            },
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    body = call_gemini_tts(req, retries=retries, backoff_base=backoff)

    parts = body["candidates"][0]["content"]["parts"]
    inline = next((p["inlineData"] for p in parts if "inlineData" in p), None)
    if not inline:
        raise SystemExit(f"ERROR: No audio returned in response: {json.dumps(body)[:500]}")

    mime = inline.get("mimeType", "")
    raw = base64.b64decode(inline["data"])
    out_wav.parent.mkdir(parents=True, exist_ok=True)

    if "wav" in mime.lower() or raw[:4] == b"RIFF":
        out_wav.write_bytes(raw)
    else:
        rate = 24000
        if "rate=" in mime:
            try:
                rate = int(mime.split("rate=", 1)[1].split(";", 1)[0])
            except ValueError:
                pass
        write_pcm_wav(raw, out_wav, sample_rate=rate)
    return mime


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--script", type=Path, required=True, help="UTF-8 narration text file")
    ap.add_argument("--out", type=Path, required=True, help="Output WAV path")
    ap.add_argument("--model", default="gemini-3.8-flash-tts", help="Gemini TTS model ID")
    ap.add_argument("--voice", default="Mako", help="Prebuilt voice name (e.g. Mako, Puck, Sadaltager)")
    ap.add_argument("--temperature", type=float, default=2.0, help="Sampling temperature")
    ap.add_argument("--retries", type=int, default=2, help="Max retries on transient 429/5xx errors (default: 2)")
    ap.add_argument("--backoff", type=float, default=2.0, help="Base exponential backoff seconds (default: 2.0)")
    ap.add_argument(
        "--qari",
        default=None,
        help=f"Quran reciter key for [QURAN:...] tags (default: $QURAN_QARI or {quran_api.DEFAULT_QARI})",
    )
    ap.add_argument(
        "--istiadha",
        action="store_true",
        help="Recite Isti'adha ('أعوذ بالله من الشيطان الرجيم') via Qari before every [QURAN:...] tag",
    )
    ap.add_argument(
        "--quran-pause-before",
        type=float,
        default=quran_api.DEFAULT_PAUSE_BEFORE_S,
        help=f"Reverent silence before Quran recitation in seconds (default: {quran_api.DEFAULT_PAUSE_BEFORE_S})",
    )
    ap.add_argument(
        "--quran-pause-after",
        type=float,
        default=quran_api.DEFAULT_PAUSE_AFTER_S,
        help=f"Reverent silence after Quran recitation in seconds (default: {quran_api.DEFAULT_PAUSE_AFTER_S})",
    )
    ap.add_argument(
        "--quran-cache-dir",
        type=Path,
        default=quran_api.DEFAULT_CACHE_DIR,
        help="Local cache directory for Quran API audio & metadata",
    )
    ap.add_argument(
        "--allow-raw-quran-tts",
        action="store_true",
        help="Bypass safety guard for untagged ﴿...﴾ spans (NOT recommended; violates Quran API standard)",
    )
    args = ap.parse_args()

    raw_script_bytes = args.script.read_bytes()
    text = raw_script_bytes.decode("utf-8").strip()
    if not text:
        raise SystemExit(f"ERROR: Empty script file: {args.script}")

    validate_gemini_bracket_cues(text, args.model)

    # Guard against untagged Quranic verses and validate Islamic Adab when [QURAN:...] is used
    has_q_tags = quran_api.has_quran_tags(text)
    untagged_quran = quran_api.find_untagged_quran_spans(text)
    if untagged_quran and not args.allow_raw_quran_tts:
        raise SystemExit(
            "ERROR: Untagged Quranic verse(s) inside ﴿...﴾ detected! "
            "Quranic verses MUST NOT be generated with AI TTS. "
            "Replace with [QURAN:surah:ayah] (e.g. قَالَ اللَّهُ تَعَالَى: [QURAN:31:15]) "
            "so authentic Qari audio is fetched via the Quran API."
        )

    quran_manifest_path: Path | None = None
    quran_ranges: list[dict] = []
    default_qari = quran_api.resolve_default_qari(args.qari) if has_q_tags else None
    mime = "audio/wav"

    if has_q_tags:
        adab = quran_api.validate_quran_adab(text, strict_intro=True)
        for w in adab.warnings:
            print(f"WARNING: {w}", file=sys.stderr)
        if not adab.ok:
            raise SystemExit("ERROR: Islamic Adab validation failed:\n  - " + "\n  - ".join(adab.errors))

        segments = quran_api.parse_script_segments(text)
        has_narration = any(
            seg.kind == "narration" and re.sub(r"\[[^\]]+\]", "", seg.text).strip()
            for seg in segments
        )
        api_key = load_api_key() if has_narration else ""

        with tempfile.TemporaryDirectory() as td:
            tmp_dir = Path(td)
            parts: list[dict] = []
            narr_idx = 0

            for seg in segments:
                if seg.kind == "narration":
                    speakable = re.sub(r"\[[^\]]+\]", "", seg.text).strip()
                    if not speakable:
                        continue
                    narr_idx += 1
                    seg_wav = tmp_dir / f"narr_{narr_idx}.wav"
                    mime = synthesize_gemini_segment(
                        seg.text,
                        seg_wav,
                        api_key=api_key,
                        model=args.model,
                        voice=args.voice,
                        temperature=args.temperature,
                        retries=args.retries,
                        backoff=args.backoff,
                    )
                    parts.append({"kind": "narration", "wav": seg_wav})
                elif seg.kind == "quran" and seg.tag is not None:
                    tag = seg.tag
                    qari = quran_api.resolve_default_qari(tag.qari or default_qari)
                    assets = [
                        quran_api.fetch_ayah_asset(tag.surah, a, qari=qari, cache_dir=args.quran_cache_dir)
                        for a in tag.ayahs
                    ]
                    istiadha_path = (
                        quran_api.fetch_istiadha_audio(qari=qari, cache_dir=args.quran_cache_dir)
                        if (args.istiadha or tag.istiadha)
                        else None
                    )
                    basmala_asset = (
                        quran_api.fetch_ayah_asset(1, 1, qari=qari, cache_dir=args.quran_cache_dir)
                        if tag.basmala and tag.surah != 9
                        else None
                    )
                    mushaf_data = quran_api.fetch_mushaf_for_tag(
                        tag,
                        qari=qari,
                        cache_dir=args.quran_cache_dir,
                    )
                    parts.append({
                        "kind": "quran",
                        "tag": tag,
                        "assets": assets,
                        "istiadha_path": istiadha_path,
                        "basmala_asset": basmala_asset,
                        "mushaf": mushaf_data,
                    })

            quran_ranges = quran_api.splice_narration_and_quran(
                parts,
                args.out,
                sample_rate=24000,
                pause_before_s=args.quran_pause_before,
                pause_after_s=args.quran_pause_after,
            )

        quran_manifest_path = args.out.with_suffix(".quran.json")
        quran_manifest_path.write_text(
            json.dumps(
                {
                    "defaultQari": default_qari,
                    "pauseBeforeSec": args.quran_pause_before,
                    "pauseAfterSec": args.quran_pause_after,
                    "quranRanges": quran_ranges,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    else:
        api_key = load_api_key()
        mime = synthesize_gemini_segment(
            text,
            args.out,
            api_key=api_key,
            model=args.model,
            voice=args.voice,
            temperature=args.temperature,
            retries=args.retries,
            backoff=args.backoff,
        )

    dur = wav_duration(args.out)
    result = {
        "out": str(args.out),
        "model": args.model,
        "voice": args.voice,
        "mimeType": mime,
        "duration_s": round(dur, 3),
        "bytes": args.out.stat().st_size,
        "script_sha256": sha256_bytes(raw_script_bytes),
        "out_sha256": sha256_bytes(args.out.read_bytes()),
    }
    if quran_manifest_path is not None:
        result["quran_manifest"] = str(quran_manifest_path)
        result["quran_qari"] = default_qari
        result["quran_ranges"] = quran_ranges
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
