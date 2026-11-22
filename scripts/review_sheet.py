"""Generate a clean tiled visual review contact sheet from a rendered MP4.

Avoids FFmpeg drawtext so it works reliably on Windows and headless Linux without Fontconfig issues.

Usage:
  python scripts/review_sheet.py out/video.mp4 out/review.jpg --cols 4 --rows 3 --tile-width 420
"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)],
        text=True,
    )
    return float(json.loads(out)["format"]["duration"])


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--rows", type=int, default=3)
    ap.add_argument("--tile-width", type=int, default=420)
    args = ap.parse_args()

    dur = probe_duration(args.video)
    total = args.cols * args.rows
    fps_sample = max(0.01, total / max(0.5, dur))
    vf = f"fps={fps_sample:.5f},scale={args.tile_width}:-2,tile={args.cols}x{args.rows}:padding=6:margin=6:color=0x161616"
    args.out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(args.video), "-frames:v", "1", "-vf", vf, "-q:v", "3", str(args.out)],
        check=True,
    )
    print(f"Saved {args.cols}x{args.rows} review contact sheet -> {args.out} ({dur:.2f}s video)")


if __name__ == "__main__":
    main()
