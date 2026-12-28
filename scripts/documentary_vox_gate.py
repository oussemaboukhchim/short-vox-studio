"""Reject a documentary that bypasses the native VOX studio scene engine.

This is a structural/evidence gate, not a human artistic verdict. The report
must still record an actual visual review of the rendered proof.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re

from PIL import Image


def digest(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def verify_vox_review(root: Path, episode_id: str, review_path: Path | None) -> dict:
    def fail(message: str):
        raise SystemExit("ERROR: Documentary native VOX gate: " + message)

    if review_path is None:
        fail("record --vox-review with real scene composition and preview evidence before COMPOSED.")
    root = root.resolve()
    episode = (root / "src" / "episodes" / episode_id).resolve()
    review_path = (root / review_path).resolve() if not review_path.is_absolute() else review_path.resolve()
    if not review_path.is_relative_to(episode) or not review_path.is_file():
        fail("review must be a JSON file in the episode directory.")
    try:
        r = json.loads(review_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        fail("review is not readable JSON.")
    if not isinstance(r, dict) or r.get("id") != episode_id or r.get("visual_pass") is not True:
        fail("wrong ID or visual review not passed.")
    scenes = r.get("scene_files")
    comp_id = r.get("composition_id")
    if not isinstance(comp_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]+", comp_id):
        fail("invalid Remotion composition ID.")
    if not isinstance(scenes, list) or not scenes:
        fail("supply hashed native TSX scene files.")
    sources = []
    for item in scenes:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            fail("invalid scene entry.")
        p = (root / item["path"]).resolve()
        if not p.is_relative_to(episode) or p.suffix != ".tsx" or not p.is_file():
            fail("scene must be an existing episode TSX source.")
        if digest(p) != item.get("sha256"):
            fail("scene source changed since visual review.")
        sources.append(p.read_text(encoding="utf-8"))
    joined = "\n".join(sources)
    # Require native engine imports and actual JSX, not an OffthreadVideo-only
    # wrapper around a separately generated slideshow or pre-rendered plates.
    for component in ("VoxProStage", "CinemaStage"):
        if not re.search(r"import\s+\{[^}]*\b" + component + r"\b[^}]*\}\s*from\s*['\"][^'\"]*engine/", joined, re.S) or not re.search(r"<" + component + r"\b", joined):
            fail("native engine component " + component + " must drive actual scenes.")
    if not re.search(r"\bid\s*:\s*['\"]" + re.escape(comp_id) + r"['\"]", joined):
        fail("composition ID is not defined in reviewed sources.")
    root_tsx = (root / "src" / "Root.tsx").read_text(encoding="utf-8")
    if not re.search(r"from\s*['\"]\./episodes/" + re.escape(episode_id) + r"/", root_tsx):
        fail("register the native composition in src/Root.tsx.")
    previews = r.get("previews")
    if not isinstance(previews, list) or len(previews) < 3:
        fail("review actual rendered stills from opening, later chapter, ending.")
    phases = set()
    paths = set()
    hashes = set()
    for item in previews:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            fail("invalid preview entry.")
        p = (root / item["path"]).resolve()
        if not p.is_relative_to(root) or p.suffix.lower() not in {".jpg", ".png", ".jpeg"} or not p.is_file():
            fail("preview file missing or outside workspace.")
        sha = digest(p)
        if sha != item.get("sha256") or str(p) in paths or sha in hashes:
            fail("preview changed or duplicated.")
        try:
            with Image.open(p) as im:
                width, height = im.size
                im.verify()
            if width < 480 or height < 270 or abs(width / height - 16 / 9) > 0.02:
                fail("preview must be a readable 16:9 rendered frame.")
        except (OSError, ValueError):
            fail("preview is not a decodable image.")
        paths.add(str(p))
        hashes.add(sha)
        if not isinstance(item.get("observation"), str) or not item["observation"].strip():
            fail("record what the actual rendered example demonstrates.")
        phases.add(item.get("phase"))
    if not {"opening", "progression", "ending"}.issubset(phases):
        fail("visual evidence must cover opening, progression and ending.")
    return {"path": str(review_path.relative_to(root)), "sha256": digest(review_path), "composition_id": comp_id}
