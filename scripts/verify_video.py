"""Verify a rendered video's resolution, fps, duration, audio/video sync, and loudness.

Usage:
  python scripts/verify_video.py out/final.mp4 --out out/verification.json
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", type=Path)
    ap.add_argument("--out", type=Path, default=None)
    args = ap.parse_args()

    probe = json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(args.video)],
            text=True,
        )
    )

    v = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        raise SystemExit("ERROR: No video stream found")

    v_dur = float(v.get("duration") or probe["format"]["duration"])
    a_dur = float(a.get("duration") or 0.0) if a else 0.0
    sync_delta = round(abs(v_dur - a_dur), 3) if a else None

    lufs = None
    peak = None
    if a:
        err = subprocess.run(
            ["ffmpeg", "-hide_banner", "-nostats", "-i", str(args.video), "-af", "ebur128=peak=true", "-f", "null", "-"],
            capture_output=True,
            text=True,
            check=True,
        ).stderr
        i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
        p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
        lufs = float(i[-1]) if i else None
        peak = float(p[-1]) if p else None

    report = {
        "file": str(args.video),
        "bytes": args.video.stat().st_size,
        "video": {
            "width": int(v["width"]),
            "height": int(v["height"]),
            "fps": v["r_frame_rate"],
            "codec": v["codec_name"],
            "duration_s": round(v_dur, 3),
        },
        "audio": (
            {
                "codec": a["codec_name"],
                "sample_rate": int(a["sample_rate"]),
                "channels": int(a["channels"]),
                "duration_s": round(a_dur, 3),
                "lufs": lufs,
                "true_peak_dbfs": peak,
            }
            if a
            else None
        ),
        "av_sync_delta_s": sync_delta,
        "ok": sync_delta is None or sync_delta <= 0.25,
    }

    payload = json.dumps(report, indent=2) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload, encoding="utf-8")
    print(payload)
    if not report["ok"]:
        raise SystemExit(f"ERROR: A/V sync delta too large ({sync_delta}s)")


if __name__ == "__main__":
    main()
