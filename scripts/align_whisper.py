"""Word-level narration alignment using faster-whisper + FFmpeg PCM decoding.

Outputs a captions JSON ready for <VoxCaptions />:
  {
    "language": "ar",
    "duration": 59.82,
    "cues": [
      {"start": 0.12, "end": 1.84, "words": [{"text": "...", "start": 0.12, "end": 0.56}, ...]}
    ]
  }

Usage:
  python scripts/align_whisper.py --audio public/generated/ep01/narration.wav --out src/episodes/ep01/captions.json --lang ar --max-words 4
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


def decode_audio_16k_mono(path: Path) -> np.ndarray:
    """Decode any WAV/MP3/MP4 to float32 16kHz mono via FFmpeg (avoids PyAV version bugs)."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-f",
            "f32le",
            "-acodec",
            "pcm_f32le",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-",
        ],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32)


def chunk_words(words: list[dict], max_words: int, max_gap: float) -> list[dict]:
    cues: list[dict] = []
    buf: list[dict] = []

    def flush() -> None:
        nonlocal buf
        if not buf:
            return
        cues.append({
            "start": round(buf[0]["start"], 3),
            "end": round(buf[-1]["end"], 3),
            "words": buf,
        })
        buf = []

    for w in words:
        if buf and (len(buf) >= max_words or (w["start"] - buf[-1]["end"]) > max_gap):
            flush()
        buf.append(w)
        if w["text"].endswith((".", "!", "?", "؟", "،", ":", "»")):
            flush()
    flush()
    return cues


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audio", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--lang", default="ar", help="ISO language code (ar, fr, en, ...)")
    ap.add_argument("--model", default=os.environ.get("WHISPER_MODEL", "small"))
    ap.add_argument("--max-words", type=int, default=4, help="Max words per VOX caption group")
    ap.add_argument("--max-gap", type=float, default=0.55, help="Split cue on pauses longer than N seconds")
    ap.add_argument("--prompt", default=None, help="Optional initial prompt (e.g. proper names / tashkil vocabulary)")
    args = ap.parse_args()

    audio = decode_audio_16k_mono(args.audio)
    duration = len(audio) / 16000.0

    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        audio,
        language=args.lang,
        word_timestamps=True,
        vad_filter=True,
        initial_prompt=args.prompt,
    )

    words: list[dict] = []
    for seg in segments:
        if not seg.words:
            continue
        for w in seg.words:
            txt = w.word.strip()
            if not txt:
                continue
            words.append({
                "text": txt,
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
            })

    cues = chunk_words(words, max_words=args.max_words, max_gap=args.max_gap)
    result = {
        "language": args.lang,
        "duration": round(duration, 3),
        "wordCount": len(words),
        "cues": cues,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Aligned {len(words)} words into {len(cues)} cues ({duration:.2f}s) -> {args.out}")


if __name__ == "__main__":
    main()
