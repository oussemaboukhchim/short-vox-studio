"""Render fast key-frame stills via Remotion and stitch a labeled pre-render review contact sheet.

Catches stuck transitions, invisible highlights, caption collisions, and safe-zone defects in ~15-30 seconds
BEFORE committing to a multi-minute full H.264 render.

Usage:
  python scripts/preview_stills.py StarterShort out/starter-stills.jpg --frames 0,30,90,120,175
  python scripts/preview_stills.py SalmanThreeSigns out/05-short-01-stills.jpg --times 0,5,13.5,34.5,60,80.5,105 --fps 30
  python scripts/preview_stills.py StarterShort out/starter-stills.jpg --duration-frames 180 --count 6
"""
from __future__ import annotations

import argparse
import math
from pathlib import Path
import shutil
import subprocess
import tempfile

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent


def compute_sample_frames(
    frames_arg: str | None,
    times_arg: str | None,
    duration_frames: int | None,
    count: int,
    fps: float,
) -> list[int]:
    """Build sorted deduplicated frame indices, always prioritizing frame 0 when auto-sampling."""
    selected: list[int] = []
    if frames_arg:
        for tok in frames_arg.split(","):
            tok = tok.strip()
            if tok:
                selected.append(max(0, int(tok)))
    if times_arg:
        for tok in times_arg.split(","):
            tok = tok.strip()
            if tok:
                selected.append(max(0, round(float(tok) * fps)))
    if not selected:
        if duration_frames is None or duration_frames <= 1:
            raise ValueError("Provide --frames, --times, or --duration-frames (> 1).")
        n = max(2, count)
        max_f = duration_frames - 1
        selected = [round(i * max_f / (n - 1)) for i in range(n)]

    dedup: list[int] = []
    seen: set[int] = set()
    for f in sorted(selected):
        if f not in seen:
            seen.add(f)
            dedup.append(f)
    return dedup


def stitch_contact_sheet(
    tiles: list[tuple[int, Path]],
    out_path: Path,
    fps: float,
    cols: int = 4,
    tile_width: int = 420,
) -> Path:
    """Assemble rendered still PNGs/JPEGs into a crisp dark-framed labeled JPEG sheet via Pillow."""
    if not tiles:
        raise ValueError("No still images to stitch.")

    loaded: list[tuple[int, Image.Image]] = []
    for frame_idx, p in tiles:
        with Image.open(p) as im:
            rgb = im.convert("RGB")
            ratio = tile_width / max(1, rgb.width)
            new_h = max(1, round(rgb.height * ratio))
            loaded.append((frame_idx, rgb.resize((tile_width, new_h), Image.Resampling.LANCZOS)))

    cols = max(1, min(cols, len(loaded)))
    rows = math.ceil(len(loaded) / cols)
    tile_h = max(im.height for _, im in loaded)
    pad = 8
    label_h = 26

    canvas_w = pad + cols * (tile_width + pad)
    canvas_h = pad + rows * (tile_h + label_h + pad)
    canvas = Image.new("RGB", (canvas_w, canvas_h), color=(22, 22, 22))
    draw = ImageDraw.Draw(canvas)

    for idx, (frame_idx, img) in enumerate(loaded):
        r = idx // cols
        c = idx % cols
        x = pad + c * (tile_width + pad)
        y = pad + r * (tile_h + label_h + pad)
        canvas.paste(img, (x, y))
        draw.rectangle((x, y + tile_h, x + tile_width, y + tile_h + label_h), fill=(34, 30, 26))
        label = f"f={frame_idx}  ({frame_idx / fps:.2f}s)"
        draw.text((x + 10, y + tile_h + 6), label, fill=(245, 233, 204))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="JPEG", quality=90)
    return out_path


def render_stills(
    composition_id: str,
    frames: list[int],
    tmp_dir: Path,
    gl: str | None = None,
    entry: str = "src/index.ts",
) -> list[tuple[int, Path]]:
    """Bundle the Remotion project ONCE, then render each target still frame cleanly."""
    npx = shutil.which("npx") or shutil.which("npx.cmd") or "npx"
    bundle_dir = tmp_dir / "bundle"
    subprocess.run(
        [npx, "remotion", "bundle", entry, "--out-dir", str(bundle_dir)],
        cwd=ROOT,
        check=True,
    )
    results: list[tuple[int, Path]] = []
    for f in frames:
        still_path = tmp_dir / f"still-{f:06d}.png"
        cmd = [npx, "remotion", "still", str(bundle_dir), composition_id, str(still_path), f"--frame={f}"]
        if gl:
            cmd.append(f"--gl={gl}")
        subprocess.run(cmd, cwd=ROOT, check=True)
        results.append((f, still_path))
    return results


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("composition_id", help="Remotion Composition ID (registered in src/Root.tsx)")
    ap.add_argument("out", type=Path, help="Output labeled JPEG contact sheet path")
    ap.add_argument("--frames", default=None, help="Comma-separated frame indices (e.g. 0,45,380,395)")
    ap.add_argument("--times", default=None, help="Comma-separated seconds (e.g. 0,2.5,12.9,44.0)")
    ap.add_argument("--duration-frames", type=int, default=None, help="Total duration in frames for even auto-sampling")
    ap.add_argument("--count", type=int, default=8, help="Number of evenly spaced stills when auto-sampling (default: 8)")
    ap.add_argument("--fps", type=float, default=30.0, help="Composition FPS (default: 30)")
    ap.add_argument("--cols", type=int, default=4, help="Grid columns (default: 4)")
    ap.add_argument("--tile-width", type=int, default=420, help="Tile width in px (default: 420)")
    ap.add_argument("--gl", default=None, help="Optional Remotion --gl backend (e.g. swangle for headless 3D)")
    ap.add_argument("--keep-dir", type=Path, default=None, help="Optional directory to keep individual still PNGs")
    args = ap.parse_args()

    frames = compute_sample_frames(args.frames, args.times, args.duration_frames, args.count, args.fps)
    if args.keep_dir:
        args.keep_dir.mkdir(parents=True, exist_ok=True)
        tiles = render_stills(args.composition_id, frames, args.keep_dir, gl=args.gl)
        stitch_contact_sheet(tiles, args.out, fps=args.fps, cols=args.cols, tile_width=args.tile_width)
    else:
        scratch_parent = ROOT / "out"
        scratch_parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".vox-stills-", dir=scratch_parent) as tmp:
            tiles = render_stills(args.composition_id, frames, Path(tmp), gl=args.gl)
            stitch_contact_sheet(tiles, args.out, fps=args.fps, cols=args.cols, tile_width=args.tile_width)

    print(f"Saved {len(frames)}-frame preview sheet -> {args.out} (frames={frames})")


if __name__ == "__main__":
    main()
