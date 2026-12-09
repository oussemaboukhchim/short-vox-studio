"""Quran API client, Islamic Adab validator, and audio splicing engine for Short VOX Studio.

Fetches authentic human Qari recitation audio (EveryAyah / AlQuran.cloud CDN) and verified
Uthmani Arabic text (AlQuran.cloud API) so Quranic verses are NEVER synthesized by AI TTS.

Script markup syntax:
  [QURAN:31:15]
  [QURAN:31:15-16]
  [QURAN:31:15|istiadha]
  [QURAN:31:15|qari=husary]
  [QURAN:2:1|basmala|qari=alafasy]

Optional paired display text immediately after a tag (ignored by Gemini TTS):
  قَالَ اللَّهُ تَعَالَى: [QURAN:31:15] ﴿وَإِنْ جَاهَدَاكَ ...﴾

CLI usage:
  python scripts/quran_api.py list-qaris
  python scripts/quran_api.py fetch 31:15 --qari alafasy
  python scripts/quran_api.py check-script factory/stories/06/06-short-01.txt
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass, field
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave

from env_utils import load_dotenv_if_present

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CACHE_DIR = REPO_ROOT / "public" / "generated" / "quran_cache"
DEFAULT_QARI = "alafasy"
DEFAULT_PAUSE_BEFORE_S = 0.45
DEFAULT_PAUSE_AFTER_S = 0.60
RETRYABLE_HTTP_CODES = {429, 500, 502, 503, 504}

# Reciter registry: EveryAyah 128kbps folder + AlQuran.cloud edition + Quran.com API v4 recitation_id
QARI_REGISTRY: dict[str, dict[str, str | int]] = {
    "alafasy": {
        "name": "Mishary Rashid Alafasy",
        "name_ar": "مشاري بن راشد العفاسي",
        "everyayah": "Alafasy_128kbps",
        "alquran_edition": "ar.alafasy",
        "quran_com_id": 7,
        "istiadha_url": "https://everyayah.com/data/Alafasy_128kbps/audhubillah.mp3",
    },
    "husary": {
        "name": "Mahmoud Khalil Al-Husary",
        "name_ar": "محمود خليل الحصري",
        "everyayah": "Husary_128kbps",
        "alquran_edition": "ar.husary",
        "quran_com_id": 6,
        "istiadha_url": "https://everyayah.com/data/Husary_128kbps/audhubillah.mp3",
    },
    "minshawi": {
        "name": "Muhammad Siddiq Al-Minshawi",
        "name_ar": "محمد صديق المنشاوي",
        "everyayah": "Minshawy_Murattal_128kbps",
        "alquran_edition": "ar.minshawi",
        "quran_com_id": 9,
        "istiadha_url": "https://everyayah.com/data/Minshawy_Murattal_128kbps/audhubillah.mp3",
    },
    "abdulbasit": {
        "name": "Abdul Basit Abd us-Samad (Murattal)",
        "name_ar": "عبد الباسط عبد الصمد",
        "everyayah": "Abdul_Basit_Murattal_128kbps",
        "alquran_edition": "ar.abdulbasitmurattal",
        "quran_com_id": 2,
        "istiadha_url": "https://everyayah.com/data/Abdul_Basit_Murattal_128kbps/audhubillah.mp3",
    },
    "yasser": {
        "name": "Yasser Al-Dosari",
        "name_ar": "ياسر الدوسري",
        "everyayah": "Yasser_Ad-Dussary_128kbps",
        "alquran_edition": "ar.yasseraldossari",
        "quran_com_id": 11,
        "istiadha_url": "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/audhubillah.mp3",
    },
}

# Exact tag syntax: [QURAN:surah:ayah] or [QURAN:surah:start-end] with optional |modifiers
# Optionally followed by paired ornate parentheses ﴿...﴾ on the same line
QURAN_TAG_RE = re.compile(
    r"\[QURAN:(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?(?:\|([^\]]+))?\](?:\s*﴿([^﴾]*)﴾)?",
    re.IGNORECASE,
)

# Standalone ornate Quranic parentheses ﴿...﴾ NOT preceded by a [QURAN:...] tag
ORNATE_QURAN_RE = re.compile(r"﴿([^﴾]+)﴾")

AR_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")

# Reverent Sunni introductory formulas expected immediately before reciting Quran
REVERENT_INTRO_PATTERNS = [
    r"قال\s+الله\s+تعالي",
    r"يقول\s+الله\s+تعالي",
    r"فقال\s+الله\s+تعالي",
    r"وقال\s+الله\s+تعالي",
    r"قال\s+تعالي",
    r"يقول\s+تعالي",
    r"قال\s+الله\s+عز\s+وجل",
    r"يقول\s+الله\s+عز\s+وجل",
    r"قال\s+الله\s+سبحانه",
    r"فانزل\s+الله\s+تعالي",
    r"انزل\s+الله\s+تعالي",
    r"فانزل\s+الله",
    r"انزل\s+الله",
    r"ونزل\s+قول\s+الله",
    r"فنزل\s+قول\s+الله",
    r"قول\s+الله\s+تعالي",
    r"قوله\s+تعالي",
    r"قال\s+ربنا",
    r"في\s+كتاب\s+الله",
    r"في\s+القران",
    r"تلا\s+قول\s+الله",
    r"قرا\s+قول\s+الله",
]

# Non-Sunnah habitual closing phrase flagged by strict Sunni Adab standard
SADAQALLAH_RE = re.compile(r"صدق\s+الله\s+العظيم")


@dataclass
class QuranTag:
    surah: int
    ayah_start: int
    ayah_end: int
    qari: str | None = None
    istiadha: bool = False
    basmala: bool = False
    paired_text: str | None = None
    raw_match: str = ""
    start_char: int = 0
    end_char: int = 0

    @property
    def ref(self) -> str:
        if self.ayah_start == self.ayah_end:
            return f"{self.surah}:{self.ayah_start}"
        return f"{self.surah}:{self.ayah_start}-{self.ayah_end}"

    @property
    def ayahs(self) -> list[int]:
        return list(range(self.ayah_start, self.ayah_end + 1))


@dataclass
class ScriptSegment:
    kind: str  # "narration" | "quran"
    text: str = ""
    tag: QuranTag | None = None


@dataclass
class AyahAsset:
    surah: int
    ayah: int
    qari: str
    audio_path: Path
    text_uthmani: str
    surah_name_ar: str
    surah_name_en: str
    global_number: int


@dataclass
class AdabReport:
    ok: bool
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    tags: list[QuranTag] = field(default_factory=list)
    raw_ornate_spans: list[str] = field(default_factory=list)


def normalize_ar_light(text: str) -> str:
    text = AR_DIACRITICS_RE.sub("", text)
    text = re.sub(r"[أإآٱ]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", " ", text).strip()


def resolve_default_qari(cli_qari: str | None = None) -> str:
    load_dotenv_if_present(REPO_ROOT)
    q = (cli_qari or os.environ.get("QURAN_QARI") or DEFAULT_QARI).strip().lower()
    if q not in QARI_REGISTRY:
        valid = ", ".join(sorted(QARI_REGISTRY))
        raise ValueError(f"Unknown Quran reciter '{q}'. Available: {valid}")
    return q


def _parse_modifiers(mod_str: str | None) -> tuple[str | None, bool, bool]:
    qari: str | None = None
    istiadha = False
    basmala = False
    if not mod_str:
        return qari, istiadha, basmala
    for part in mod_str.split("|"):
        token = part.strip().lower()
        if not token:
            continue
        if token in ("istiadha", "taawudh", "istiaadha"):
            istiadha = True
        elif token in ("basmala", "bismillah"):
            basmala = True
        elif token.startswith("qari="):
            qari = token.split("=", 1)[1].strip().lower()
        else:
            raise ValueError(f"Unknown [QURAN:...] modifier '{part.strip()}'")
    return qari, istiadha, basmala


def parse_script_segments(script_text: str) -> list[ScriptSegment]:
    """Split a narration script into ordered narration and Quran API segments."""
    segments: list[ScriptSegment] = []
    pos = 0
    for m in QURAN_TAG_RE.finditer(script_text):
        before = script_text[pos : m.start()].strip()
        if before:
            segments.append(ScriptSegment(kind="narration", text=before))

        surah = int(m.group(1))
        ayah_start = int(m.group(2))
        ayah_end = int(m.group(3)) if m.group(3) else ayah_start
        qari, istiadha, basmala = _parse_modifiers(m.group(4))
        paired_text = m.group(5).strip() if m.group(5) is not None else None

        tag = QuranTag(
            surah=surah,
            ayah_start=ayah_start,
            ayah_end=ayah_end,
            qari=qari,
            istiadha=istiadha,
            basmala=basmala,
            paired_text=paired_text,
            raw_match=m.group(0),
            start_char=m.start(),
            end_char=m.end(),
        )
        segments.append(ScriptSegment(kind="quran", text=paired_text or "", tag=tag))
        pos = m.end()

    tail = script_text[pos:].strip()
    if tail:
        segments.append(ScriptSegment(kind="narration", text=tail))
    return segments


def has_quran_tags(script_text: str) -> bool:
    return bool(QURAN_TAG_RE.search(script_text))


def find_untagged_quran_spans(script_text: str) -> list[str]:
    """Return any ornate Quranic quotes ﴿...﴾ that are NOT attached to a [QURAN:...] tag."""
    stripped = QURAN_TAG_RE.sub(" ", script_text)
    return [m.group(1).strip() for m in ORNATE_QURAN_RE.finditer(stripped)]


def validate_quran_adab(script_text: str, *, strict_intro: bool = True) -> AdabReport:
    """Validate Islamic Adab standards before and after every Quranic verse in a script.

    Checks:
      1. Zero untagged raw Quranic spans ﴿...﴾ (must use [QURAN:surah:ayah] so AI TTS never recites Quran).
      2. Valid Surah (1..114) and Ayah range (start <= end) and known Qari if overridden.
      3. Surah 9 (At-Tawbah) MUST NEVER have Basmala requested.
      4. Reverent Arabic introductory formula immediately preceding each [QURAN:...] tag
         (e.g. 'قَالَ اللَّهُ تَعَالَى', 'فَأَنْزَلَ اللَّهُ تَعَالَى', 'فِي الْقُرْآنِ').
      5. Strict Sunnah standard after Ayah: warns if 'صَدَقَ اللَّهُ الْعَظِيمُ' is appended after a verse.
    """
    errors: list[str] = []
    warnings: list[str] = []

    raw_spans = find_untagged_quran_spans(script_text)
    for span in raw_spans:
        preview = span[:60] + ("..." if len(span) > 60 else "")
        errors.append(
            f"Untagged Quranic verse ﴿{preview}﴾ found in script. "
            "Never synthesize Quran with AI TTS: replace with [QURAN:surah:ayah] (optionally followed by ﴿...﴾)."
        )

    try:
        segments = parse_script_segments(script_text)
    except ValueError as exc:
        errors.append(str(exc))
        return AdabReport(ok=False, errors=errors, warnings=warnings, raw_ornate_spans=raw_spans)

    tags = [seg.tag for seg in segments if seg.kind == "quran" and seg.tag is not None]

    for idx, seg in enumerate(segments):
        if seg.kind != "quran" or seg.tag is None:
            continue
        tag = seg.tag

        # Range & Surah validation
        if not (1 <= tag.surah <= 114):
            errors.append(f"Invalid Surah number {tag.surah} in {tag.raw_match} (must be 1..114).")
        if tag.ayah_start < 1 or tag.ayah_end < tag.ayah_start:
            errors.append(f"Invalid Ayah range {tag.ref} in {tag.raw_match}.")
        if tag.qari and tag.qari not in QARI_REGISTRY:
            errors.append(
                f"Unknown reciter '{tag.qari}' in {tag.raw_match}. "
                f"Available: {', '.join(sorted(QARI_REGISTRY))}."
            )

        # ZERO AI-WRITTEN QURAN TEXT: forbid inline ﴿...﴾ text even paired with [QURAN:...]
        if tag.paired_text:
            errors.append(
                f"Hardcoded/AI-written Quranic text ﴿{tag.paired_text[:40]}...﴾ found next to [QURAN:{tag.ref}]. "
                "NEVER type Quranic text in scripts: write ONLY the reference tag [QURAN:surah:ayah] "
                "so the exact Uthmani text is fetched exclusively from the verified Quran API."
            )

        # Islamic Adab: Surah At-Tawbah (9) has NO Basmala
        if tag.surah == 9 and tag.basmala:
            errors.append(
                f"Islamic Adab violation in {tag.raw_match}: Surah At-Tawbah (9) has no Basmala."
            )

        # Islamic Adab BEFORE Ayah: reverent introductory phrase
        prev_text = ""
        if idx > 0 and segments[idx - 1].kind == "narration":
            prev_text = segments[idx - 1].text
        # Strip [bracket] TTS cues and inspect the trailing 140 chars before the Ayah
        prev_clean = re.sub(r"\[[^\]]+\]", " ", prev_text)
        prev_tail = normalize_ar_light(prev_clean[-140:])
        has_intro = any(re.search(pat, prev_tail) for pat in REVERENT_INTRO_PATTERNS)
        if not has_intro:
            msg = (
                f"Islamic Adab before [QURAN:{tag.ref}]: missing reverent introduction in narration "
                "(e.g. 'قَالَ اللَّهُ تَعَالَى:' or 'فَأَنْزَلَ اللَّهُ تَعَالَى:' or 'فِي الْقُرْآنِ:')."
            )
            if strict_intro:
                errors.append(msg)
            else:
                warnings.append(msg)

        # Islamic Adab AFTER Ayah: Sunnah adherence (no habitual 'صدق الله العظيم')
        if idx + 1 < len(segments) and segments[idx + 1].kind == "narration":
            next_clean = re.sub(r"\[[^\]]+\]", " ", segments[idx + 1].text)
            next_head = normalize_ar_light(next_clean[:90])
            if SADAQALLAH_RE.search(next_head):
                warnings.append(
                    f"Islamic Adab after [QURAN:{tag.ref}]: found 'صَدَقَ اللَّهُ الْعَظِيمُ' after verse. "
                    "Studio Sunnah standard uses a respectful silent pause without appending 'صدق الله العظيم'."
                )

    return AdabReport(
        ok=len(errors) == 0,
        errors=errors,
        warnings=warnings,
        tags=tags,
        raw_ornate_spans=raw_spans,
    )


def _http_get_bytes(url: str, retries: int = 2, backoff_base: float = 1.5, timeout: int = 45) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) short-vox-studio/1.0",
            "Accept": "application/json, */*",
        },
        method="GET",
    )
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            last_err = exc
            if exc.code in RETRYABLE_HTTP_CODES and attempt < retries:
                time.sleep(backoff_base * (2**attempt))
                continue
            raise
        except urllib.error.URLError as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(backoff_base * (2**attempt))
                continue
            raise
    raise RuntimeError(f"Failed to fetch {url}: {last_err}")


def fetch_ayah_metadata(surah: int, ayah: int, cache_dir: Path = DEFAULT_CACHE_DIR) -> dict:
    """Fetch and cache verified Uthmani text & metadata from AlQuran.cloud API."""
    meta_dir = cache_dir / "meta"
    meta_dir.mkdir(parents=True, exist_ok=True)
    meta_path = meta_dir / f"{surah:03d}_{ayah:03d}.json"
    if meta_path.exists():
        return json.loads(meta_path.read_text(encoding="utf-8"))

    url = f"https://api.alquran.cloud/v1/ayah/{surah}:{ayah}/quran-uthmani"
    raw = _http_get_bytes(url)
    payload = json.loads(raw.decode("utf-8"))
    if payload.get("code") != 200 or "data" not in payload:
        raise RuntimeError(f"AlQuran.cloud API error for {surah}:{ayah}: {payload}")

    data = payload["data"]
    meta = {
        "surah": int(data["surah"]["number"]),
        "ayah": int(data["numberInSurah"]),
        "global_number": int(data["number"]),
        "text_uthmani": str(data["text"]).strip(),
        "surah_name_ar": str(data["surah"]["name"]).strip(),
        "surah_name_en": str(data["surah"]["englishName"]).strip(),
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return meta


def fetch_ayah_asset(
    surah: int,
    ayah: int,
    qari: str = DEFAULT_QARI,
    cache_dir: Path = DEFAULT_CACHE_DIR,
) -> AyahAsset:
    """Fetch and cache both verified Uthmani metadata and real Qari MP3 recitation for one Ayah."""
    qari = resolve_default_qari(qari)
    info = QARI_REGISTRY[qari]
    meta = fetch_ayah_metadata(surah, ayah, cache_dir=cache_dir)

    audio_dir = cache_dir / qari
    audio_dir.mkdir(parents=True, exist_ok=True)
    audio_path = audio_dir / f"{surah:03d}{ayah:03d}.mp3"

    if not audio_path.exists() or audio_path.stat().st_size < 512:
        everyayah_url = f"https://everyayah.com/data/{info['everyayah']}/{surah:03d}{ayah:03d}.mp3"
        alquran_url = (
            f"https://cdn.islamic.network/quran/audio/128/"
            f"{info['alquran_edition']}/{meta['global_number']}.mp3"
        )
        try:
            mp3_bytes = _http_get_bytes(everyayah_url)
        except Exception as exc:
            print(
                f"WARNING: EveryAyah fetch failed for {surah}:{ayah} ({exc}); falling back to AlQuran.cloud CDN.",
                file=sys.stderr,
            )
            mp3_bytes = _http_get_bytes(alquran_url)
        audio_path.write_bytes(mp3_bytes)

    return AyahAsset(
        surah=surah,
        ayah=ayah,
        qari=qari,
        audio_path=audio_path,
        text_uthmani=meta["text_uthmani"],
        surah_name_ar=meta["surah_name_ar"],
        surah_name_en=meta["surah_name_en"],
        global_number=meta["global_number"],
    )


def fetch_istiadha_audio(qari: str = DEFAULT_QARI, cache_dir: Path = DEFAULT_CACHE_DIR) -> Path | None:
    """Fetch and cache the Qari's Isti'adha ('أعوذ بالله من الشيطان الرجيم') audio if available."""
    qari = resolve_default_qari(qari)
    info = QARI_REGISTRY[qari]
    audio_dir = cache_dir / qari
    audio_dir.mkdir(parents=True, exist_ok=True)
    audio_path = audio_dir / "audhubillah.mp3"
    if audio_path.exists() and audio_path.stat().st_size >= 512:
        return audio_path
    try:
        mp3_bytes = _http_get_bytes(info["istiadha_url"])
        audio_path.write_bytes(mp3_bytes)
        return audio_path
    except Exception as exc:
        print(f"WARNING: Could not fetch Isti'adha for {qari}: {exc}", file=sys.stderr)
        return None


def _require_ffmpeg() -> str:
    ff = shutil.which("ffmpeg")
    if not ff:
        raise RuntimeError("FFmpeg is required to decode and splice Quran API audio into WAV.")
    return ff


def decode_to_pcm_wav(
    src_audio: Path,
    out_wav: Path,
    *,
    sample_rate: int = 24000,
    target_lufs: float | None = -16.0,
) -> Path:
    """Decode any audio file (MP3/WAV) to 24 kHz mono 16-bit PCM WAV with optional loudness normalization."""
    ffmpeg = _require_ffmpeg()
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src_audio)]
    if target_lufs is not None:
        cmd += ["-af", f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11"]
    cmd += ["-ac", "1", "-ar", str(sample_rate), "-c:a", "pcm_s16le", str(out_wav)]
    subprocess.run(cmd, check=True)
    return out_wav


def make_silence_pcm(duration_s: float, sample_rate: int = 24000) -> bytes:
    frames = max(0, int(round(duration_s * sample_rate)))
    return b"\x00\x00" * frames


def read_wav_pcm(wav_path: Path, expected_rate: int = 24000) -> tuple[bytes, float]:
    """Read raw 16-bit mono PCM bytes and duration from a WAV file (re-encoding if rate/channels differ)."""
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n = wf.getnframes()
        if ch == 1 and sw == 2 and sr == expected_rate:
            return wf.readframes(n), n / float(sr)

    with tempfile.TemporaryDirectory() as td:
        norm_wav = Path(td) / "norm.wav"
        decode_to_pcm_wav(wav_path, norm_wav, sample_rate=expected_rate, target_lufs=None)
        with wave.open(str(norm_wav), "rb") as wf:
            n = wf.getnframes()
            return wf.readframes(n), n / float(wf.getframerate())


def splice_narration_and_quran(
    parts: list[dict],
    out_wav: Path,
    *,
    sample_rate: int = 24000,
    pause_before_s: float = DEFAULT_PAUSE_BEFORE_S,
    pause_after_s: float = DEFAULT_PAUSE_AFTER_S,
) -> list[dict]:
    """Splice alternating narration WAVs and Quran API audio clips into one master WAV.

    Each item in `parts`:
      - {"kind": "narration", "wav": Path}
      - {"kind": "quran", "tag": QuranTag, "assets": list[AyahAsset], "istiadha_path": Path | None, "basmala_asset": AyahAsset | None}

    Returns `quranRanges` manifest with exact timestamps (start/end of recitation and muteFrom/muteTo
    including the reverent silence margins for <Bgm mute={...} />).
    """
    pcm_chunks: list[bytes] = []
    quran_ranges: list[dict] = []
    cursor_s = 0.0

    with tempfile.TemporaryDirectory() as td:
        tmp_dir = Path(td)
        clip_idx = 0

        for idx, part in enumerate(parts):
            if part["kind"] == "narration":
                pcm, dur = read_wav_pcm(part["wav"], expected_rate=sample_rate)
                pcm_chunks.append(pcm)
                cursor_s += dur
                continue

            if part["kind"] == "quran":
                tag: QuranTag = part["tag"]
                assets: list[AyahAsset] = part["assets"]
                istiadha_path: Path | None = part.get("istiadha_path")
                basmala_asset: AyahAsset | None = part.get("basmala_asset")

                # Reverent pause before recitation (only if something precedes or pause > 0)
                mute_from = round(cursor_s, 3)
                if pause_before_s > 0:
                    pcm_chunks.append(make_silence_pcm(pause_before_s, sample_rate))
                    cursor_s += pause_before_s

                recite_start = round(cursor_s, 3)

                # Optional Isti'adha
                if istiadha_path is not None:
                    clip_idx += 1
                    w = tmp_dir / f"q_{clip_idx}.wav"
                    decode_to_pcm_wav(istiadha_path, w, sample_rate=sample_rate, target_lufs=-16.0)
                    pcm, dur = read_wav_pcm(w, expected_rate=sample_rate)
                    pcm_chunks.append(pcm)
                    cursor_s += dur
                    pcm_chunks.append(make_silence_pcm(0.25, sample_rate))
                    cursor_s += 0.25

                # Optional Basmala (never for Surah 9; Surah 1 Ayah 1 is already Basmala)
                if basmala_asset is not None and tag.surah != 9 and not (tag.surah == 1 and tag.ayah_start == 1):
                    clip_idx += 1
                    w = tmp_dir / f"q_{clip_idx}.wav"
                    decode_to_pcm_wav(basmala_asset.audio_path, w, sample_rate=sample_rate, target_lufs=-16.0)
                    pcm, dur = read_wav_pcm(w, expected_rate=sample_rate)
                    pcm_chunks.append(pcm)
                    cursor_s += dur
                    pcm_chunks.append(make_silence_pcm(0.20, sample_rate))
                    cursor_s += 0.20

                # Recite each Ayah in order
                for a_idx, asset in enumerate(assets):
                    clip_idx += 1
                    w = tmp_dir / f"q_{clip_idx}.wav"
                    decode_to_pcm_wav(asset.audio_path, w, sample_rate=sample_rate, target_lufs=-16.0)
                    pcm, dur = read_wav_pcm(w, expected_rate=sample_rate)
                    pcm_chunks.append(pcm)
                    cursor_s += dur
                    if a_idx + 1 < len(assets):
                        pcm_chunks.append(make_silence_pcm(0.18, sample_rate))
                        cursor_s += 0.18

                recite_end = round(cursor_s, 3)

                # Reverent pause after recitation
                if pause_after_s > 0:
                    pcm_chunks.append(make_silence_pcm(pause_after_s, sample_rate))
                    cursor_s += pause_after_s

                mute_to = round(cursor_s, 3)

                qari_key = assets[0].qari if assets else resolve_default_qari(tag.qari)
                combined_text = " ".join(a.text_uthmani for a in assets).strip()
                mushaf_data = part.get("mushaf")
                quran_ranges.append({
                    "ref": tag.ref,
                    "surah": tag.surah,
                    "ayahStart": tag.ayah_start,
                    "ayahEnd": tag.ayah_end,
                    "surahNameAr": assets[0].surah_name_ar if assets else "",
                    "surahNameEn": assets[0].surah_name_en if assets else "",
                    "qari": qari_key,
                    "qariName": QARI_REGISTRY[qari_key]["name"],
                    "qariNameAr": QARI_REGISTRY[qari_key]["name_ar"],
                    "istiadha": bool(istiadha_path),
                    "basmala": bool(basmala_asset),
                    "textUthmani": combined_text,
                    "start": recite_start,
                    "end": recite_end,
                    "muteFrom": mute_from,
                    "muteTo": mute_to,
                    "pauseBefore": pause_before_s,
                    "pauseAfter": pause_after_s,
                    **({"mushaf": mushaf_data} if mushaf_data else {}),
                })

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        for chunk in pcm_chunks:
            wf.writeframes(chunk)

    return quran_ranges


def expand_script_for_captions(script_text: str, quran_manifest: dict | None = None) -> tuple[str, list[dict]]:
    """Replace [QURAN:...] tags with verified API Uthmani text (wrapped in ﴿...﴾) for caption sync.

    NEVER trusts AI-written/paired text in scripts; requires verified `textUthmani` from `quran_manifest`.
    Returns (expanded_text, quran_ranges).
    """
    ranges = (quran_manifest or {}).get("quranRanges", [])
    by_ref = {r["ref"]: r for r in ranges}

    def _repl(match: re.Match) -> str:
        surah = int(match.group(1))
        a1 = int(match.group(2))
        a2 = int(match.group(3)) if match.group(3) else a1
        ref = f"{surah}:{a1}" if a1 == a2 else f"{surah}:{a1}-{a2}"
        if ref in by_ref and by_ref[ref].get("textUthmani"):
            verse = by_ref[ref]["textUthmani"]
            return f" ﴿{verse}﴾ "
        raise ValueError(
            f"Missing API-verified Uthmani text for [QURAN:{ref}] in quran manifest. "
            "Pass --quran-manifest <narration.quran.json> generated by tts_gemini.py / quran_api.py."
        )

    expanded = QURAN_TAG_RE.sub(_repl, script_text)
    return expanded, ranges


def fetch_mushaf_ayah(
    surah: int,
    ayah: int,
    *,
    qari: str = DEFAULT_QARI,
    font_dir: Path = REPO_ROOT / "public" / "fonts" / "qcf-v2",
    out_audio: Path | None = None,
    cache_dir: Path = DEFAULT_CACHE_DIR,
) -> dict:
    """Fetch official King Fahd Complex QCF V2 Madani Mushaf glyphs, page font, and word-by-word timestamps.

    Uses Quran.com API v4 (zero AI-written text, exact millisecond word segments calibrated to the Qari).
    """
    qari = resolve_default_qari(qari)
    info = QARI_REGISTRY[qari]
    recitation_id = int(info["quran_com_id"])
    verse_key = f"{surah}:{ayah}"

    # 1. Official word-by-word QCF V2 glyphs + Madani Mushaf page/line layout
    verse_url = (
        f"https://api.quran.com/api/v4/verses/by_key/{verse_key}"
        "?words=true&word_fields=code_v2,line_number,page_number,text_uthmani"
    )
    verse_data = json.loads(_http_get_bytes(verse_url).decode("utf-8"))["verse"]
    page_number = int(verse_data["page_number"])

    # 2. Surah Arabic metadata from AlQuran.cloud cache
    meta = fetch_ayah_metadata(surah, ayah, cache_dir=cache_dir)

    # 3. Official millisecond word-by-word segments + Qari MP3 URL from Quran.com API v4
    seg_url = f"https://api.quran.com/api/v4/recitations/{recitation_id}/by_ayah/{verse_key}?fields=segments"
    seg_data = json.loads(_http_get_bytes(seg_url).decode("utf-8"))
    audio_entry = seg_data["audio_files"][0]
    raw_segments = audio_entry.get("segments") or []

    # Map 1-based word position -> (start_s, end_s) from Quran.com segments [idx, word_pos, start_ms, end_ms]
    pos_timing: dict[int, tuple[float, float]] = {}
    max_end_s = 0.0
    for seg in raw_segments:
        if len(seg) >= 4:
            word_pos = int(seg[1])
            s_sec = round(float(seg[2]) / 1000.0, 3)
            e_sec = round(float(seg[3]) / 1000.0, 3)
            if word_pos in pos_timing:
                prev_s, prev_e = pos_timing[word_pos]
                pos_timing[word_pos] = (min(prev_s, s_sec), max(prev_e, e_sec))
            else:
                pos_timing[word_pos] = (s_sec, e_sec)
            max_end_s = max(max_end_s, e_sec)

    words_out: list[dict] = []
    for w in verse_data["words"]:
        pos = int(w["position"])
        char_type = str(w.get("char_type_name", "word"))
        s_sec, e_sec = pos_timing.get(pos, (max_end_s, max_end_s))
        words_out.append({
            "position": pos,
            "codeV2": str(w["code_v2"]),
            "textUthmani": str(w.get("text_uthmani", "")),
            "lineNumber": int(w["line_number"]),
            "pageNumber": int(w["page_number"]),
            "isEnd": char_type == "end",
            "start": s_sec,
            "end": e_sec,
        })

    # 4. Download & cache official King Fahd Complex QCF V2 page font (p{page}.woff2)
    font_dir.mkdir(parents=True, exist_ok=True)
    font_file = font_dir / f"p{page_number}.woff2"
    if not font_file.exists() or font_file.stat().st_size < 1024:
        font_url = f"https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p{page_number}.woff2"
        font_file.write_bytes(_http_get_bytes(font_url))

    # 5. Download exact matching Qari MP3 (matching the millisecond segments!)
    rel_audio_url = str(audio_entry.get("url", "")).lstrip("/")
    full_audio_url = (
        rel_audio_url
        if rel_audio_url.startswith("http")
        else f"https://verses.quran.com/{rel_audio_url}"
    )
    saved_audio = None
    if out_audio is not None:
        out_audio.parent.mkdir(parents=True, exist_ok=True)
        out_audio.write_bytes(_http_get_bytes(full_audio_url))
        saved_audio = str(out_audio)

    # Group words by exact Madani Mushaf line_number
    lines_map: dict[int, list[dict]] = {}
    for w in words_out:
        lines_map.setdefault(w["lineNumber"], []).append(w)
    lines = [
        {"lineNumber": ln, "words": lines_map[ln]}
        for ln in sorted(lines_map)
    ]

    return {
        "ref": verse_key,
        "surah": surah,
        "ayah": ayah,
        "surahNameAr": meta["surah_name_ar"],
        "surahNameEn": meta["surah_name_en"],
        "pageNumber": page_number,
        "fontFamily": f"QCF_P{page_number}",
        "fontFile": f"fonts/qcf-v2/p{page_number}.woff2",
        "qari": qari,
        "qariName": str(info["name"]),
        "qariNameAr": str(info["name_ar"]),
        "durationSec": round(max_end_s, 3),
        "audioUrl": full_audio_url,
        "audioFile": saved_audio,
        "lines": lines,
    }


def fetch_mushaf_for_tag(
    tag: QuranTag,
    *,
    qari: str = DEFAULT_QARI,
    font_dir: Path = REPO_ROOT / "public" / "fonts" / "qcf-v2",
    cache_dir: Path = DEFAULT_CACHE_DIR,
) -> dict | None:
    """Fetch official QCF V2 Mushaf layout + word timings for a single Ayah or contiguous range.

    Returns a MushafAyahData-compatible dict (merged across ayahs if a range is requested),
    or None if Quran.com API v4 is unreachable.
    """
    try:
        items = [
            fetch_mushaf_ayah(tag.surah, a, qari=qari, font_dir=font_dir, out_audio=None, cache_dir=cache_dir)
            for a in tag.ayahs
        ]
    except Exception as exc:
        print(f"WARNING: Could not fetch QCF V2 Mushaf metadata for {tag.ref}: {exc}", file=sys.stderr)
        return None

    if not items:
        return None
    if len(items) == 1:
        return items[0]

    # Merge contiguous ayahs (shift subsequent ayah word timestamps by cumulative duration + 0.18s gap)
    merged_lines_map: dict[int, list[dict]] = {}
    offset_s = 0.0
    pos_counter = 0
    for idx, item in enumerate(items):
        for line in item["lines"]:
            ln = int(line["lineNumber"])
            for w in line["words"]:
                pos_counter += 1
                merged_lines_map.setdefault(ln, []).append({
                    **w,
                    "position": pos_counter,
                    "start": round(float(w["start"]) + offset_s, 3),
                    "end": round(float(w["end"]) + offset_s, 3),
                })
        offset_s += float(item["durationSec"]) + (0.18 if idx + 1 < len(items) else 0.0)

    first = items[0]
    return {
        **first,
        "ref": tag.ref,
        "ayah": tag.ayah_start,
        "ayahEnd": tag.ayah_end,
        "durationSec": round(offset_s, 3),
        "lines": [{"lineNumber": ln, "words": merged_lines_map[ln]} for ln in sorted(merged_lines_map)],
    }


def _cmd_list_qaris(_args: argparse.Namespace) -> None:
    print(json.dumps({"default": DEFAULT_QARI, "qaris": QARI_REGISTRY}, ensure_ascii=False, indent=2))


def _cmd_fetch(args: argparse.Namespace) -> None:
    m = re.fullmatch(r"(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?", args.ref.strip())
    if not m:
        raise SystemExit(f"ERROR: Invalid ref '{args.ref}'. Expected format: surah:ayah or surah:start-end (e.g. 31:15)")
    surah = int(m.group(1))
    a1 = int(m.group(2))
    a2 = int(m.group(3)) if m.group(3) else a1
    qari = resolve_default_qari(args.qari)
    results = []
    for ayah in range(a1, a2 + 1):
        asset = fetch_ayah_asset(surah, ayah, qari=qari, cache_dir=args.cache_dir)
        results.append({
            "ref": f"{surah}:{ayah}",
            "surahNameAr": asset.surah_name_ar,
            "surahNameEn": asset.surah_name_en,
            "qari": asset.qari,
            "audioPath": str(asset.audio_path),
            "textUthmani": asset.text_uthmani,
        })
    print(json.dumps(results, ensure_ascii=False, indent=2))


def _cmd_check_script(args: argparse.Namespace) -> None:
    text = args.script.read_text(encoding="utf-8")
    report = validate_quran_adab(text, strict_intro=not args.warn_only_intro)
    out = {
        "script": str(args.script),
        "ok": report.ok,
        "quran_tag_count": len(report.tags),
        "tags": [
            {
                "ref": t.ref,
                "qari": t.qari or resolve_default_qari(None),
                "istiadha": t.istiadha,
                "basmala": t.basmala,
            }
            for t in report.tags
        ],
        "errors": report.errors,
        "warnings": report.warnings,
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))
    if not report.ok:
        raise SystemExit(1)


def _cmd_fetch_mushaf(args: argparse.Namespace) -> None:
    m = re.fullmatch(r"(\d{1,3}):(\d{1,3})", args.ref.strip())
    if not m:
        raise SystemExit(f"ERROR: Invalid ref '{args.ref}'. Expected format: surah:ayah (e.g. 31:15)")
    data = fetch_mushaf_ayah(
        int(m.group(1)),
        int(m.group(2)),
        qari=resolve_default_qari(args.qari),
        font_dir=args.font_dir,
        out_audio=args.out_audio,
        cache_dir=args.cache_dir,
    )
    if args.out_json:
        args.out_json.parent.mkdir(parents=True, exist_ok=True)
        args.out_json.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "ref": data["ref"],
        "pageNumber": data["pageNumber"],
        "fontFile": data["fontFile"],
        "linesCount": len(data["lines"]),
        "durationSec": data["durationSec"],
        "outJson": str(args.out_json) if args.out_json else None,
        "outAudio": data["audioFile"],
    }, ensure_ascii=False, indent=2))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_list = sub.add_parser("list-qaris", help="List available Quran reciters (Qaris)")
    p_list.set_defaults(func=_cmd_list_qaris)

    p_fetch = sub.add_parser("fetch", help="Fetch and cache Ayah audio + verified Uthmani text")
    p_fetch.add_argument("ref", help="Surah:Ayah or Surah:Start-End (e.g. 31:15)")
    p_fetch.add_argument("--qari", default=None, help=f"Reciter key (default: {DEFAULT_QARI})")
    p_fetch.add_argument("--cache-dir", type=Path, default=DEFAULT_CACHE_DIR)
    p_fetch.set_defaults(func=_cmd_fetch)

    p_mushaf = sub.add_parser("fetch-mushaf", help="Fetch QCF V2 Mushaf page font, glyphs, and word-by-word timestamps")
    p_mushaf.add_argument("ref", help="Surah:Ayah (e.g. 31:15)")
    p_mushaf.add_argument("--qari", default=None, help=f"Reciter key (default: {DEFAULT_QARI})")
    p_mushaf.add_argument("--font-dir", type=Path, default=REPO_ROOT / "public" / "fonts" / "qcf-v2")
    p_mushaf.add_argument("--out-json", type=Path, default=None, help="Output Mushaf JSON manifest for Remotion")
    p_mushaf.add_argument("--out-audio", type=Path, default=None, help="Output matching Qari MP3 path")
    p_mushaf.add_argument("--cache-dir", type=Path, default=DEFAULT_CACHE_DIR)
    p_mushaf.set_defaults(func=_cmd_fetch_mushaf)

    p_chk = sub.add_parser("check-script", help="Validate Quran tags & Islamic Adab in a script")
    p_chk.add_argument("script", type=Path)
    p_chk.add_argument("--warn-only-intro", action="store_true", help="Downgrade missing intro to warning")
    p_chk.set_defaults(func=_cmd_check_script)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
