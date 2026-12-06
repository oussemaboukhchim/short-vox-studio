"""Cut a sprite sheet into clean transparent PNG assets with automatic proof cards.

Supports BOTH:
  1. True transparent PNG atlases (default)
  2. Opaque AI-generated sheets on a solid background via --bg-remove auto|#RRGGBB|green|magenta|white

Usage:
  python scripts/cut_assets.py sheet.png crops.json public/ep01/props
  python scripts/cut_assets.py sheet.png crops.json public/ep01/props --bg-remove auto --tolerance 36
  python scripts/cut_assets.py sheet.png --auto-grid 2x2 --names a.png,b.png,c.png,d.png public/ep01/props --bg-remove green
"""
from __future__ import annotations

import argparse
from collections import deque
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def parse_hex_color(value: str) -> np.ndarray:
    presets = {
        "green": (0, 255, 0),
        "magenta": (255, 0, 255),
        "white": (255, 255, 255),
        "black": (0, 0, 0),
    }
    low = value.lower().strip()
    if low in presets:
        return np.array(presets[low], dtype=np.float32)
    h = low.lstrip("#")
    if len(h) != 6:
        raise ValueError(f"Invalid hex color: {value}")
    return np.array([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)], dtype=np.float32)


def remove_solid_background(img: Image.Image, mode: str, tolerance: float) -> Image.Image:
    """Flood-fill background removal starting from image borders (preserves interior colors!)."""
    rgba = np.array(img.convert("RGBA"))
    rgb = rgba[:, :, :3].astype(np.float32)
    h, w = rgb.shape[:2]

    if mode == "auto":
        corners = np.array([rgb[0, 0], rgb[0, w - 1], rgb[h - 1, 0], rgb[h - 1, w - 1]])
        bg = np.median(corners, axis=0)
    else:
        bg = parse_hex_color(mode)

    dist = np.linalg.norm(rgb - bg, axis=2)
    bg_candidate = dist <= tolerance

    # BFS flood fill from edges so matching pixels inside the object stay opaque
    bg_mask = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bg_candidate[y, x] and not bg_mask[y, x]:
                bg_mask[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bg_candidate[y, x] and not bg_mask[y, x]:
                bg_mask[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg_mask[ny, nx] and bg_candidate[ny, nx]:
                bg_mask[ny, nx] = True
                q.append((ny, nx))

    alpha = rgba[:, :, 3].astype(np.float32)
    alpha[bg_mask] = 0.0

    # Restrict soft feathering strictly to a 2 px exterior fringe adjacent to bg_mask
    # so matching interior highlights (e.g. white cloth inside a prop) are NEVER perforated.
    from PIL import ImageFilter

    bg_dilated = (
        np.array(
            Image.fromarray((bg_mask.astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(5)),
            dtype=np.uint8,
        )
        > 0
    )
    exterior_fringe = bg_dilated & (~bg_mask)
    soft_zone = exterior_fringe & (dist <= tolerance * 1.65)
    alpha[soft_zone] *= np.clip((dist[soft_zone] - tolerance) / max(1.0, tolerance * 0.65), 0.0, 1.0)

    # Also strip green/magenta JPEG compression halo on border pixels (despill + 2px choke)
    is_green_bg = (bg[1] - max(bg[0], bg[2])) > 80
    if is_green_bg:
        green_excess = rgb[:, :, 1] - np.maximum(rgb[:, :, 0], rgb[:, :, 2])
        # Flood-erode 2px of greenish halo along exterior boundary
        alpha_img = Image.fromarray(np.clip(alpha, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))
        alpha = np.minimum(alpha, np.array(alpha_img, dtype=np.float32))
        # Despill any residual green tint on outer rim
        spill_mask = (alpha > 0) & (green_excess > 12)
        rgba[spill_mask, 1] = np.maximum(rgba[spill_mask, 0], rgba[spill_mask, 2])

    rgba[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba)


def largest_component(alpha: Image.Image, threshold: int) -> Image.Image:
    arr = np.array(alpha)
    mask = arr >= threshold
    seen = np.zeros(mask.shape, dtype=bool)
    best: list[tuple[int, int]] = []
    height, width = mask.shape
    for y, x in zip(*np.where(mask)):
        if seen[y, x]:
            continue
        queue = deque([(int(y), int(x))])
        seen[y, x] = True
        component: list[tuple[int, int]] = []
        while queue:
            cy, cx = queue.popleft()
            component.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < height and 0 <= nx < width and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    queue.append((ny, nx))
        if len(component) > len(best):
            best = component
    if not best:
        raise ValueError("Crop contains no opaque object")
    keep = np.zeros(mask.shape, dtype=np.uint8)
    ys, xs = zip(*best)
    keep[ys, xs] = 1
    return Image.fromarray(arr * keep)


def build_grid_spec(width: int, height: int, grid: str, names: list[str] | None) -> dict:
    cols, rows = (int(v) for v in grid.lower().split("x"))
    cw, ch = width // cols, height // rows
    assets = []
    idx = 0
    for r in range(rows):
        for c in range(cols):
            name = names[idx] if names and idx < len(names) else f"prop-{idx + 1:02d}.png"
            if not name.endswith(".png"):
                name += ".png"
            assets.append({"name": name, "box": [c * cw, r * ch, (c + 1) * cw, (r + 1) * ch]})
            idx += 1
    return {"assets": assets}


def cut(
    sheet: Path,
    spec: dict,
    output: Path,
    bg_remove: str | None,
    tolerance: float,
    per_tile: bool = False,
) -> None:
    image = Image.open(sheet).convert("RGBA")
    if bg_remove and not per_tile:
        image = remove_solid_background(image, bg_remove, tolerance)
    elif not bg_remove and image.getextrema()[3][0] == 255:
        raise ValueError("Sheet is opaque. Supply a transparent PNG or pass --bg-remove auto|green|white|#RRGGBB.")

    output.mkdir(parents=True, exist_ok=True)
    records = []
    for asset in spec["assets"]:
        name = asset["name"]
        if Path(name).name != name or not name.endswith(".png"):
            raise ValueError(f"Asset name must be a plain PNG filename: {name}")
        x0, y0, x1, y1 = asset["box"]
        if not (0 <= x0 < x1 <= image.width and 0 <= y0 < y1 <= image.height):
            raise ValueError(f"Invalid crop box for {name}: {asset['box']}")
        cropped = image.crop((x0, y0, x1, y1))
        if bg_remove and per_tile:
            cropped = remove_solid_background(cropped, bg_remove, tolerance)
        if asset.get("largest_component", True):
            cropped.putalpha(largest_component(cropped.getchannel("A"), asset.get("alpha_threshold", 24)))
        bbox = cropped.getbbox()
        if bbox is None:
            raise ValueError(f"Empty crop for {name}")
        cropped = cropped.crop(bbox)
        margin = int(asset.get("margin", 24))
        padded = Image.new("RGBA", (cropped.width + 2 * margin, cropped.height + 2 * margin))
        padded.paste(cropped, (margin, margin))
        padded.save(output / name)

        # Light + Dark proof card to inspect cutout cleanliness
        proof = Image.new("RGB", (640, 350))
        draw = ImageDraw.Draw(proof)
        for i, bg in enumerate(("#f4ecdf", "#16212e")):
            draw.rectangle((i * 320, 0, (i + 1) * 320, 350), fill=bg)
            thumb = padded.copy()
            thumb.thumbnail((280, 285))
            proof.paste(thumb, (i * 320 + (320 - thumb.width) // 2, 30), thumb)
            draw.text((i * 320 + 12, 325), name, fill="#777777")
        proof.save(output / (Path(name).stem + "-proof.png"))

        records.append({
            "name": name,
            "box": asset["box"],
            "size": list(padded.size),
            "alpha_extrema": list(padded.getextrema()[3]),
        })

    (output / "crops.json").write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")
    print(f"Cut {len(records)} transparent assets -> {output}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("sheet", type=Path, help="Input sprite sheet PNG/JPG")
    ap.add_argument("spec_or_out", type=Path, help="crops.json (or output dir when using --auto-grid)")
    ap.add_argument("output", type=Path, nargs="?", help="Output directory")
    ap.add_argument("--auto-grid", default=None, help="Auto-slice evenly, e.g. 2x2 or 3x2")
    ap.add_argument("--names", default=None, help="Comma-separated filenames for --auto-grid")
    ap.add_argument("--bg-remove", default=None, help="Remove solid background: auto, green, magenta, white, or #RRGGBB")
    ap.add_argument("--tolerance", type=float, default=38.0, help="Color tolerance for --bg-remove (default 38)")
    ap.add_argument("--per-tile", action="store_true", help="Run --bg-remove independently on each cropped tile (prevents grid dividers from trapping background)")
    args = ap.parse_args()

    if args.auto_grid:
        im = Image.open(args.sheet)
        names = [n.strip() for n in args.names.split(",")] if args.names else None
        spec = build_grid_spec(im.width, im.height, args.auto_grid, names)
        out_dir = args.output or args.spec_or_out
    else:
        if args.output is None:
            raise SystemExit("ERROR: Provide both crops.json and output directory (or use --auto-grid).")
        spec = json.loads(args.spec_or_out.read_text(encoding="utf-8"))
        out_dir = args.output

    cut(args.sheet, spec, out_dir, args.bg_remove, args.tolerance, per_tile=args.per_tile or bool(args.auto_grid))


if __name__ == "__main__":
    main()
