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
import json
import os
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path


def load_api_key() -> str:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    env_file = Path(".env")
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("GEMINI_API_KEY=") and not line.startswith("#"):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                if val:
                    return val
    raise SystemExit("ERROR: GEMINI_API_KEY is not set in environment or .env")


def write_pcm_wav(raw_pcm: bytes, out_path: Path, sample_rate: int = 24000) -> None:
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(raw_pcm)


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--script", type=Path, required=True, help="UTF-8 narration text file")
    ap.add_argument("--out", type=Path, required=True, help="Output WAV path")
    ap.add_argument("--model", default="gemini-3.8-flash-tts", help="Gemini TTS model ID")
    ap.add_argument("--voice", default="Mako", help="Prebuilt voice name (e.g. Mako, Puck, Sadaltager)")
    ap.add_argument("--temperature", type=float, default=2.0, help="Sampling temperature")
    args = ap.parse_args()

    api_key = load_api_key()
    text = args.script.read_text(encoding="utf-8").strip()
    if not text:
        raise SystemExit(f"ERROR: Empty script file: {args.script}")

    if args.model == "gemini-3.8-flash-tts":
        if "[" not in text:
            print("WARNING: gemini-3.8-flash-tts responds best to inline English [bracket] style cues.", file=sys.stderr)
        import re
        for m in re.findall(r"\[([^\]]+)\]", text):
            if re.search(r"[\u0600-\u06FF]", m):
                raise SystemExit(
                    f"ERROR: Arabic text inside [{m}] may be spoken aloud by gemini-3.8-flash-tts! "
                    "Use short English cues inside [square brackets] only (e.g. [warm dramatic tone])."
                )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{args.model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "temperature": args.temperature,
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": args.voice,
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

    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise SystemExit(f"HTTP {e.code} from Gemini TTS:\n{err_body}") from e

    parts = body["candidates"][0]["content"]["parts"]
    inline = next((p["inlineData"] for p in parts if "inlineData" in p), None)
    if not inline:
        raise SystemExit(f"ERROR: No audio returned in response: {json.dumps(body)[:500]}")

    mime = inline.get("mimeType", "")
    raw = base64.b64decode(inline["data"])
    args.out.parent.mkdir(parents=True, exist_ok=True)

    if "wav" in mime.lower() or raw[:4] == b"RIFF":
        args.out.write_bytes(raw)
    else:
        rate = 24000
        if "rate=" in mime:
            try:
                rate = int(mime.split("rate=", 1)[1].split(";", 1)[0])
            except ValueError:
                pass
        write_pcm_wav(raw, args.out, sample_rate=rate)

    dur = wav_duration(args.out)
    print(json.dumps({
        "out": str(args.out),
        "model": args.model,
        "voice": args.voice,
        "mimeType": mime,
        "duration_s": round(dur, 3),
        "bytes": args.out.stat().st_size,
    }, indent=2))


if __name__ == "__main__":
    main()
