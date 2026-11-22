"""Slice a 2x2 or MxN cinema storyboard grid into individual high-quality JPG shots.

Usage:
  python scripts/slice_grid.py storyboard-a.jpg public/ep01/shots --grid 2x2 --start-index 1 --trim 6
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("sheet", type=Path)
    ap.add_argument("out_dir", type=Path)
    ap.add_argument("--grid", default="2x2", help="Cols x Rows (e.g. 2x2, 3x2)")
    ap.add_argument("--start-index", type=int, default=1)
    ap.add_argument("--prefix", default="shot-")
    ap.add_argument("--trim", type=int, default=4, help="Pixels to trim inside each cell border")
    ap.add_argument("--quality", type=int, default=94)
    args = ap.parse_args()

    cols, rows = (int(v) for v in args.grid.lower().split("x"))
    img = Image.open(args.sheet).convert("RGB")
    cw, ch = img.width // cols, img.height // rows
    args.out_dir.mkdir(parents=True, exist_ok=True)

    idx = args.start_index
    for r in range(rows):
        for c in range(cols):
            x0 = c * cw + args.trim
            y0 = r * ch + args.trim
            x1 = (c + 1) * cw - args.trim
            y1 = (r + 1) * ch - args.trim
            crop = img.crop((x0, y0, x1, y1))
            out_path = args.out_dir / f"{args.prefix}{idx:02d}.jpg"
            crop.save(out_path, quality=args.quality, subsampling=0)
            print(f"Saved {out_path} ({crop.width}x{crop.height})")
            idx += 1


if __name__ == "__main__":
    main()
