"""Map exact vocalized Arabic source script words onto Whisper word timestamps.

Fixes Whisper Arabic ASR spelling drift (e.g. مسعب -> مُصْعَبُ) and restores full tashkil
while preserving accurate spoken word start/end timings.

Usage:
  python scripts/sync_captions_text.py --raw src/episodes/09-short-04/captions-raw.json --script factory/stories/09/09-short-04.txt --out src/episodes/09-short-04/captions.json --max-words 4
"""
from __future__ import annotations

import argparse
from difflib import SequenceMatcher
import json
from pathlib import Path
import re

import quran_api

AR_DIACRITICS = re.compile(r"[\u064B-\u065F\u0670\u0640]")
PUNCT_STRIP = re.compile(r"[^\w\u0600-\u06FF]+")


def norm_ar(word: str) -> str:
    w = AR_DIACRITICS.sub("", word)
    w = PUNCT_STRIP.sub("", w)
    w = re.sub(r"[إأآا]", "ا", w)
    w = w.replace("ة", "ه").replace("ى", "ي")
    return w.strip()


def extract_script_words(script_path: Path, quran_manifest: dict | None = None) -> list[str]:
    text = script_path.read_text(encoding="utf-8")
    if quran_api.has_quran_tags(text):
        text, _ = quran_api.expand_script_for_captions(text, quran_manifest)
    # Remove remaining [bracket] TTS cues
    text = re.sub(r"\[[^\]]+\]", " ", text)
    words = [w.strip() for w in re.split(r"\s+", text) if w.strip()]
    return words


def map_words_with_stats(script_words: list[str], asr_words: list[dict]) -> tuple[list[dict], dict]:
    s_norm = [norm_ar(w) for w in script_words]
    a_norm = [norm_ar(w["text"]) for w in asr_words]

    sm = SequenceMatcher(None, s_norm, a_norm, autojunk=False)
    mapped: list[dict] = []
    equal_count = 0
    replaced_count = 0
    interpolated_count = 0
    dropped_asr_count = 0

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "delete":
            interpolated_count += i2 - i1
            # Script words not matched in ASR: interpolate between neighbors
            prev_t = mapped[-1]["end"] if mapped else (asr_words[j1]["start"] if j1 < len(asr_words) else 0.0)
            next_t = asr_words[j2]["start"] if j2 < len(asr_words) else (prev_t + 0.35 * (i2 - i1))
            span = max(0.12 * (i2 - i1), next_t - prev_t)
            step = span / max(1, i2 - i1)
            for k, idx in enumerate(range(i1, i2)):
                mapped.append({
                    "text": script_words[idx],
                    "start": round(prev_t + k * step, 3),
                    "end": round(prev_t + (k + 1) * step, 3),
                })
        elif tag == "insert":
            dropped_asr_count += j2 - j1
            # Stray ASR words not in script: ignore
            continue
        elif tag == "equal":
            equal_count += i2 - i1
            for s_i, a_j in zip(range(i1, i2), range(j1, j2)):
                mapped.append({
                    "text": script_words[s_i],
                    "start": round(float(asr_words[a_j]["start"]), 3),
                    "end": round(float(asr_words[a_j]["end"]), 3),
                })
        elif tag == "replace":
            replaced_count += i2 - i1
            t0 = float(asr_words[j1]["start"])
            t1 = float(asr_words[j2 - 1]["end"])
            span = max(0.15, t1 - t0)
            # Weight duration by character length of each vocalized word
            lens = [max(1, len(norm_ar(script_words[idx]))) for idx in range(i1, i2)]
            total_len = sum(lens)
            cur = t0
            for idx, ln in zip(range(i1, i2), lens):
                dur = span * (ln / total_len)
                mapped.append({
                    "text": script_words[idx],
                    "start": round(cur, 3),
                    "end": round(cur + dur, 3),
                })
                cur += dur

    total = max(1, len(script_words))
    stats = {
        "script_words": len(script_words),
        "asr_words": len(asr_words),
        "equal": equal_count,
        "replaced": replaced_count,
        "interpolated": interpolated_count,
        "dropped_asr": dropped_asr_count,
        "match_ratio": round(equal_count / total, 3),
        "interpolated_ratio": round(interpolated_count / total, 3),
    }
    return mapped, stats


def map_words(script_words: list[str], asr_words: list[dict]) -> list[dict]:
    mapped, _ = map_words_with_stats(script_words, asr_words)
    return mapped


def chunk_words(words: list[dict], max_words: int, max_gap: float, dramatic_phrases: list[str]) -> list[dict]:
    cues: list[dict] = []
    buf: list[dict] = []

    def flush(dramatic: bool = False) -> None:
        nonlocal buf
        if not buf:
            return
        cues.append({
            "start": round(buf[0]["start"], 3),
            "end": round(buf[-1]["end"], 3),
            **({"dramatic": True} if dramatic else {}),
            "words": buf,
        })
        buf = []

    norm_dram = [norm_ar(p) for p in dramatic_phrases if p.strip()]
    i = 0
    while i < len(words):
        # Check if a dramatic phrase starts here
        matched_dram = False
        for dp in norm_dram:
            for span_len in range(1, min(6, len(words) - i + 1)):
                joined = "".join(norm_ar(w["text"]) for w in words[i : i + span_len])
                if joined == dp.replace(" ", ""):
                    flush()
                    buf = words[i : i + span_len]
                    flush(dramatic=True)
                    i += span_len
                    matched_dram = True
                    break
            if matched_dram:
                break
        if matched_dram:
            continue

        w = words[i]
        if buf and (len(buf) >= max_words or (w["start"] - buf[-1]["end"]) > max_gap):
            flush()
        buf.append(w)
        if w["text"].endswith((".", "!", "?", "؟", "،", ":", "»", "...")):
            flush()
        i += 1

    flush()
    return cues


def tag_quran_cues(cues: list[dict], quran_ranges: list[dict]) -> list[dict]:
    """Annotate caption cues that fall inside a Quran API recitation window."""
    if not quran_ranges:
        return cues
    for cue in cues:
        mid = 0.5 * (float(cue["start"]) + float(cue["end"]))
        for qr in quran_ranges:
            if float(qr["start"]) - 0.08 <= mid <= float(qr["end"]) + 0.08:
                cue["isQuran"] = True
                cue["quranRef"] = qr["ref"]
                if qr.get("surahNameAr"):
                    cue["surahNameAr"] = qr["surahNameAr"]
                break
    return cues


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, required=True, help="Whisper captions JSON")
    ap.add_argument("--script", type=Path, required=True, help="Exact vocalized script .txt")
    ap.add_argument("--out", type=Path, required=True, help="Synced captions JSON")
    ap.add_argument("--quran-manifest", type=Path, default=None, help="Optional narration.quran.json sidecar from tts_gemini.py")
    ap.add_argument("--max-words", type=int, default=4)
    ap.add_argument("--max-gap", type=float, default=0.55)
    ap.add_argument("--dramatic", action="append", default=[], help="Phrase to flag as dramatic crimson solo cue")
    args = ap.parse_args()

    raw = json.loads(args.raw.read_text(encoding="utf-8"))
    asr_words = [w for cue in raw.get("cues", []) for w in cue.get("words", [])]
    quran_manifest = (
        json.loads(args.quran_manifest.read_text(encoding="utf-8"))
        if args.quran_manifest and args.quran_manifest.exists()
        else None
    )
    quran_ranges = (quran_manifest or {}).get("quranRanges", [])
    script_words = extract_script_words(args.script, quran_manifest=quran_manifest)

    mapped, stats = map_words_with_stats(script_words, asr_words)
    cues = chunk_words(mapped, max_words=args.max_words, max_gap=args.max_gap, dramatic_phrases=args.dramatic)
    cues = tag_quran_cues(cues, quran_ranges)

    out_data = {
        "language": raw.get("language", "ar"),
        "duration": raw.get("duration", mapped[-1]["end"] if mapped else 0.0),
        "wordCount": len(mapped),
        "alignmentStats": stats,
        **({"quranRanges": quran_ranges} if quran_ranges else {}),
        "cues": cues,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Synced {len(mapped)} exact vocalized words into {len(cues)} cues "
        f"(match={stats['match_ratio']*100:.1f}%, interpolated={stats['interpolated']}) -> {args.out}"
    )
    if stats["interpolated_ratio"] > 0.10 or stats["match_ratio"] < 0.70:
        import sys
        print(
            f"WARNING: High ASR-to-script drift (match={stats['match_ratio']*100:.1f}%, "
            f"interpolated={stats['interpolated']}/{stats['script_words']}, dropped_asr={stats['dropped_asr']}). "
            "Listen to the audio take to verify no phrases were skipped or misread.",
            file=sys.stderr,
        )


if __name__ == "__main__":
    main()
