"""Autonomous Shorts & Long-Form Factory coordinator CLI (crash-safe, lock-protected, progressive-context).

Manages:
  - factory/state.json    (machine-readable state across all 60 stories & their episodes)
  - factory/LEDGER.md     (chronological ENTRY / EXIT trace log with report links)
  - factory/reports/*.md  (per-episode checkpoint reports with preserved Producer Notes)

Commands:
  python scripts/factory_cli.py init-stories
  python scripts/factory_cli.py status
  python scripts/factory_cli.py next [--format short|long|all] [--full-inventory]
  python scripts/factory_cli.py inventory [--section all|editorial|capabilities|components|audio|cli|references]
  python scripts/factory_cli.py doctor
  python scripts/factory_cli.py register-scripts --story 01 --file factory/stories/01/scripts.json
  python scripts/factory_cli.py register-long --story 15 --id 15-long-01 --title "..."
  python scripts/factory_cli.py enter 01-short-01 --agent studio-agent --mode local
  python scripts/factory_cli.py checkpoint 01-short-01 --step TTS_DONE --artifact public/generated/01-short-01/narration.wav --note "..."
  python scripts/factory_cli.py invalidate 01-short-01 --from TTS_DONE --reason "Script revised"
  python scripts/factory_cli.py exit 01-short-01 --status DONE|BLOCKED|SKIPPED|CANCELLED --note "..."
  python scripts/factory_cli.py push-checkpoint --short 01-short-01 -m "checkpoint(01-short-01): ALIGNED" [--push]
"""
from __future__ import annotations

import ast
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import subprocess
import sys

from env_utils import advisory_file_lock
from verify_video import file_sha256
from documentary_vox_gate import verify_vox_review
from youtube_transfer import confirmed_delivery, read_timestamp, save_receipt

ROOT = Path(__file__).resolve().parent.parent
STORIES_DIR = ROOT / "Rijel hawla al rassoul"
FACTORY_DIR = ROOT / "factory"
STATE_PATH = FACTORY_DIR / "state.json"
LEDGER_PATH = FACTORY_DIR / "LEDGER.md"
REPORTS_DIR = FACTORY_DIR / "reports"
STORY_SCRIPTS_DIR = FACTORY_DIR / "stories"
TOOLS_CATALOG_PATH = ROOT / "src" / "engine" / "docs" / "TOOLS_CATALOG.md"
AUDIO_CATALOG_PATH = ROOT / "public" / "audio" / "catalog.json"
REFERENCES_DIR = ROOT / "references"

STEPS = [
    "SCRIPT_READY",
    "TTS_DONE",
    "ALIGNED",
    "ASSETS_READY",
    "COMPOSED",
    "RENDERED",
    "MASTERED",
    "VERIFIED",
    "DELIVERED",
]

STEP_PREREQUISITES: dict[str, list[str]] = {
    "SCRIPT_READY": [],
    "TTS_DONE": ["SCRIPT_READY"],
    "ALIGNED": ["TTS_DONE"],
    "ASSETS_READY": ["SCRIPT_READY"],
    "COMPOSED": ["ALIGNED", "ASSETS_READY"],
    "RENDERED": ["COMPOSED"],
    "MASTERED": ["RENDERED"],
    "VERIFIED": ["MASTERED"],
    "DELIVERED": ["VERIFIED"],
}

DOWNSTREAM_DEPENDENTS: dict[str, list[str]] = {
    "SCRIPT_READY": ["TTS_DONE", "ALIGNED", "ASSETS_READY", "COMPOSED", "RENDERED", "MASTERED", "VERIFIED", "DELIVERED"],
    "TTS_DONE": ["ALIGNED", "COMPOSED", "RENDERED", "MASTERED", "VERIFIED", "DELIVERED"],
    "ALIGNED": ["COMPOSED", "RENDERED", "MASTERED", "VERIFIED", "DELIVERED"],
    "ASSETS_READY": ["COMPOSED", "RENDERED", "MASTERED", "VERIFIED", "DELIVERED"],
    "COMPOSED": ["RENDERED", "MASTERED", "VERIFIED", "DELIVERED"],
    "RENDERED": ["MASTERED", "VERIFIED", "DELIVERED"],
    "MASTERED": ["VERIFIED", "DELIVERED"],
    "VERIFIED": ["DELIVERED"],
    "DELIVERED": [],
}

MIN_SCORE = 8.0
SHORT_WRITING_SKILL = ".agents/skills/goal-driven-historical-shorts/SKILL.md"
SHORT_NARRATIVE_REFERENCE = ".agents/skills/goal-driven-historical-shorts/references/hudhayfa-narrative-analysis.md"
DOCUMENTARY_METHOD = "factory/DOCUMENTARY_METHOD.md"
# Known pre-existing Studio upload; never re-render or re-upload automatically.
LEGACY_LONG_REVIEW = {"07-long-01": "https://studio.youtube.com/video/ZVT1sFCk4rQ/edit"}
PRODUCER_NOTES_START = "<!-- PRODUCER_NOTES_START -->"
PRODUCER_NOTES_END = "<!-- PRODUCER_NOTES_END -->"
EPHEMERAL_PREFIXES = ("public/generated/", "out/", "tmp/", "dist/", "build/")


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def state_lock_path() -> Path:
    return FACTORY_DIR / ".state.lock"


def load_state() -> dict:
    if not STATE_PATH.exists():
        return {"version": 1, "min_score": MIN_SCORE, "updated_at": utc_now(), "stories": []}
    return json.loads(STATE_PATH.read_text(encoding="utf-8"))


def save_state(state: dict) -> None:
    FACTORY_DIR.mkdir(parents=True, exist_ok=True)
    state["updated_at"] = utc_now()
    save_receipt(STATE_PATH, state)


def ensure_ledger() -> None:
    FACTORY_DIR.mkdir(parents=True, exist_ok=True)
    if not LEDGER_PATH.exists():
        LEDGER_PATH.write_text(
            "# Short VOX Factory — Trace Ledger (ENTRY / EXIT)\n\n"
            "> Audit log of ENTRY and EXIT events. Machine selection uses `factory/state.json`; "
            "run `python scripts/factory_cli.py doctor` to verify ledger/state consistency.\n\n"
            "| Timestamp (UTC) | Trace | Short ID | Agent | Status / Step | Report | Note |\n"
            "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n",
            encoding="utf-8",
        )


def append_ledger(trace: str, short_id: str, agent: str, status: str, report_rel: str, note: str) -> None:
    ensure_ledger()
    safe_note = note.replace("|", "/").replace("\n", " ").strip()
    row = f"| {utc_now()} | **{trace}** | `{short_id}` | `{agent}` | `{status}` | [{short_id}.md]({report_rel}) | {safe_note} |\n"
    with LEDGER_PATH.open("a", encoding="utf-8") as fh:
        fh.write(row)


def scan_source_stories() -> list[dict]:
    if not STORIES_DIR.exists():
        raise SystemExit(f"ERROR: Source stories directory not found: {STORIES_DIR}")
    items = []
    for p in sorted(STORIES_DIR.glob("*.txt")):
        m = re.match(r"^(\d+)\s*-\s*(.+)\.txt$", p.name)
        if not m:
            continue
        num = m.group(1).zfill(2)
        title = m.group(2).strip()
        items.append({
            "id": num,
            "title": title,
            "source_file": f"Rijel hawla al rassoul/{p.name}",
            "scripts_status": "PENDING",  # PENDING | READY
            "scripts_source": None,       # MANUAL | AI_GENERATED
            "scripts_file": f"factory/stories/{num}/scripts.json",
            "shorts": [],
        })
    items.sort(key=lambda x: int(x["id"]))
    return items


def find_story(state: dict, story_id: str) -> dict:
    sid = story_id.zfill(2)
    for st in state["stories"]:
        if st["id"] == sid:
            return st
    raise SystemExit(f"ERROR: Story '{sid}' not found in factory/state.json")


def find_short(state: dict, short_id: str) -> tuple[dict, dict]:
    for st in state["stories"]:
        for sh in st.get("shorts", []):
            if sh["id"] == short_id:
                return st, sh
    raise SystemExit(f"ERROR: Production '{short_id}' not found in factory/state.json")


def extract_preserved_notes(report_path: Path) -> str:
    """Extract manual notes inside PRODUCER_NOTES markers so report regeneration never erases them."""
    if not report_path.exists():
        return ""
    text = report_path.read_text(encoding="utf-8")
    m = re.search(
        re.escape(PRODUCER_NOTES_START) + r"(.*?)" + re.escape(PRODUCER_NOTES_END),
        text,
        flags=re.DOTALL,
    )
    if m:
        return m.group(1).strip()
    m2 = re.search(r"(?:^|\n)## Producer Notes\s*\n(.*)\Z", text, flags=re.DOTALL)
    if m2:
        return m2.group(1).strip()
    return ""


def render_report(story: dict, short: dict, preserved_notes: str = "") -> str:
    done_steps = set(short.get("completed_steps", []))
    proof = short.get("delivery_proof") or {}
    lines = [
        f"# Production Report — `{short['id']}`",
        "",
        f"- **Story**: `{story['id']}` — {story['title']} (`{story['source_file']}`)",
        f"- **Title**: {short.get('title', '')}",
        f"- **Format**: `{short.get('format', 'short')}`",
        *([f"- **Documentary target**: {short['documentary_target_minutes']} min; plan: `{short['documentary_plan_file']}`"] if short.get("documentary_target_minutes") else []),
        f"- **Score**: `{short.get('score', 'manual')}/10` (Origin: `{short.get('origin', 'AI_GENERATED')}`)",
        f"- **Execution Mode**: `{short.get('mode', 'local')}`",
        f"- **Status**: `{short['status']}`",
        f"- **Current / Last Agent**: `{short.get('agent') or 'unassigned'}`",
        f"- **Entered (UTC)**: `{short.get('started_at') or '-'}`",
        f"- **Exited (UTC)**: `{short.get('finished_at') or '-'}`",
        f"- **Delivery / YouTube**: {short.get('delivery') or '_pending_'}",
        f"- **Delivery State**: `{proof.get('delivery_state') or proof.get('kind') or '-'}`",
        f"- **Verified (UTC)**: `{short.get('verification', {}).get('verified_at', '-')}`",
        f"- **YouTube scheduled (UTC)**: `{proof.get('publish_at') or '-'}`",
        "",
        "## Checkpoints (Resume from the first unchecked item)",
        "",
    ]
    for step in STEPS:
        mark = "x" if step in done_steps else " "
        art_list = (short.get("artifacts") or {}).get(step) or []
        art_paths = ", ".join(f"`{a['path']}`" for a in art_list)
        suffix = f" — artifacts: {art_paths}" if art_paths else ""
        lines.append(f"- [{mark}] `{step}`{suffix}")
    lines.extend(["", "## Activity Log", ""])
    for ev in short.get("log", []):
        lines.append(f"- `{ev['at']}` — **{ev['type']}** (`{ev.get('step', '-')}`): {ev.get('note', '')}")
    if preserved_notes:
        lines.extend([
            "",
            "## Producer Notes",
            PRODUCER_NOTES_START,
            preserved_notes,
            PRODUCER_NOTES_END,
        ])
    lines.append("")
    return "\n".join(lines)


def write_report(story: dict, short: dict) -> str:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    path = REPORTS_DIR / f"{short['id']}.md"
    preserved = extract_preserved_notes(path)
    path.write_text(render_report(story, short, preserved_notes=preserved), encoding="utf-8")
    return f"reports/{short['id']}.md"


def next_step_for(short: dict) -> str:
    done = set(short.get("completed_steps", []))
    for s in STEPS:
        if s not in done:
            return s
    return "EXIT_READY"


def rel_repo_path(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT.resolve())).replace("\\", "/")
    except ValueError:
        return str(path).replace("\\", "/")


def record_artifact_entry(path: Path) -> dict:
    if not path.exists():
        raise ValueError(f"Artifact file not found: {path}")
    rel = rel_repo_path(path)
    ephemeral = any(rel.startswith(prefix) for prefix in EPHEMERAL_PREFIXES)
    return {
        "path": rel,
        "sha256": file_sha256(path),
        "bytes": path.stat().st_size,
        "recoverable_in_git": not ephemeral,
    }


def check_physical_artifacts(short: dict) -> dict:
    """Verify physical presence and hash integrity of artifacts recorded for an IN_PROGRESS episode."""
    present: list[dict] = []
    missing: list[dict] = []
    drifted: list[dict] = []

    for step, entries in (short.get("artifacts") or {}).items():
        for entry in entries:
            p = Path(entry["path"])
            if not p.is_absolute():
                p = ROOT / p
            if not p.exists():
                missing.append({
                    "step": step,
                    "path": entry["path"],
                    "recoverable_in_git": entry.get("recoverable_in_git", False),
                })
            else:
                cur_sha = file_sha256(p)
                if entry.get("sha256") and cur_sha != entry["sha256"]:
                    drifted.append({
                        "step": step,
                        "path": entry["path"],
                        "expected_sha256": entry["sha256"],
                        "actual_sha256": cur_sha,
                    })
                else:
                    present.append({"step": step, "path": entry["path"]})

    cta_ready = (ROOT / "public" / "generated" / "short-cta" / "source-video.mp4").exists()
    return {
        "present": present,
        "missing": missing,
        "drifted": drifted,
        "cta_ready": cta_ready,
    }


def invalidate_steps(short: dict, steps_to_remove: list[str], reason: str, event_type: str = "INVALIDATE") -> list[str]:
    done = short.setdefault("completed_steps", [])
    removed = [s for s in steps_to_remove if s in done]
    if not removed:
        return []
    short["completed_steps"] = [s for s in done if s not in removed]
    if "COMPOSED" in removed:
        short.pop("documentary_vox_review", None)
    if "VERIFIED" in removed:
        short.pop("verification", None)
    if "DELIVERED" in removed:
        short.pop("delivery_proof", None)
        short["delivery"] = None
    artifacts = short.get("artifacts")
    if isinstance(artifacts, dict):
        for s in removed:
            artifacts.pop(s, None)
    short["last_step"] = short["completed_steps"][-1] if short["completed_steps"] else None
    short.setdefault("log", []).append({
        "at": utc_now(),
        "type": event_type,
        "step": ",".join(removed),
        "note": reason,
    })
    return removed


def classify_youtube_delivery_state(proof: dict) -> str:
    privacy = proof.get("privacy")
    publish_at = proof.get("publish_at")
    if privacy == "public":
        return "youtube_public_confirmed"
    if privacy == "unlisted":
        return "youtube_unlisted_confirmed"
    if privacy == "private" and publish_at:
        return "youtube_scheduled_confirmed"
    return "youtube_private_confirmed"


def cmd_init_stories(_args: argparse.Namespace) -> None:
    with advisory_file_lock(state_lock_path()):
        state = load_state()
        existing = {s["id"]: s for s in state.get("stories", [])}
        scanned = scan_source_stories()
        merged = []
        added = 0
        for item in scanned:
            if item["id"] in existing:
                cur = existing[item["id"]]
                cur["title"] = item["title"]
                cur["source_file"] = item["source_file"]
                merged.append(cur)
            else:
                merged.append(item)
                added += 1
        state["stories"] = merged
        save_state(state)
        ensure_ledger()
    print(f"Synced {len(merged)} stories ({added} added) -> {STATE_PATH}")


def cmd_status(_args: argparse.Namespace) -> None:
    state = load_state()
    counts = {"DONE": 0, "IN_PROGRESS": 0, "TODO": 0, "SKIPPED": 0, "BLOCKED": 0, "CANCELLED": 0}
    stories_ready = 0
    in_prog = []
    for st in state.get("stories", []):
        if st.get("scripts_status") == "READY":
            stories_ready += 1
        for sh in st.get("shorts", []):
            counts[sh["status"]] = counts.get(sh["status"], 0) + 1
            if sh["status"] == "IN_PROGRESS":
                in_prog.append({
                    "short_id": sh["id"],
                    "format": sh.get("format", "short"),
                    "agent": sh.get("agent"),
                    "mode": sh.get("mode", "local"),
                    "last_step": sh.get("last_step"),
                    "next_step": next_step_for(sh),
                })
    print(json.dumps({
        "stories_total": len(state.get("stories", [])),
        "stories_with_scripts": stories_ready,
        "shorts": counts,
        "active_in_progress": in_prog,
    }, ensure_ascii=False, indent=2))


def detect_unregistered_scripts(story: dict) -> tuple[Path, bool] | None:
    """Detect unregistered scripts.json or scripts.md and inspect whether manual=true."""
    sid = story["id"]
    json_path = STORY_SCRIPTS_DIR / sid / "scripts.json"
    if json_path.exists():
        is_manual = False
        try:
            data = json.loads(json_path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                is_manual = bool(data.get("manual", False))
            elif isinstance(data, list):
                is_manual = any(isinstance(item, dict) and bool(item.get("manual", False)) for item in data)
        except Exception:
            is_manual = False
        return json_path, is_manual
    md_path = STORY_SCRIPTS_DIR / sid / "scripts.md"
    if md_path.exists():
        return md_path, True
    return None


def detect_unregistered_manual_scripts(story: dict) -> Path | None:
    """Legacy compatibility wrapper returning Path if any unregistered scripts file exists."""
    found = detect_unregistered_scripts(story)
    return found[0] if found else None


def collect_studio_inventory(section: str = "all") -> dict:
    """Auto-scan CLI scripts, cataloged engine components, SFX/BGM, and references (filterable by section)."""
    cli_tools = {}
    scripts_dir = ROOT / "scripts"
    if scripts_dir.exists() and section in ("all", "cli"):
        for p in sorted(scripts_dir.glob("*.py")):
            doc = ""
            try:
                tree = ast.parse(p.read_text(encoding="utf-8"))
                raw = ast.get_docstring(tree) or ""
                doc = raw.splitlines()[0].strip() if raw else ""
            except Exception:
                doc = ""
            cli_tools[f"scripts/{p.name}"] = doc

    components = {}
    if TOOLS_CATALOG_PATH.exists() and section in ("all", "components"):
        cur_name = None
        for line in TOOLS_CATALOG_PATH.read_text(encoding="utf-8").splitlines():
            if line.startswith("### "):
                name = line[4:].strip()
                if not name.startswith("<"):
                    cur_name = name
                    components[cur_name] = ""
                else:
                    cur_name = None
            elif cur_name and line.startswith("- **Use for**:"):
                components[cur_name] = line.split(":", 1)[1].strip()

    audio = {"sfx_events": [], "bgm_tracks": []}
    if AUDIO_CATALOG_PATH.exists() and section in ("all", "audio"):
        cat = json.loads(AUDIO_CATALOG_PATH.read_text(encoding="utf-8"))
        audio["sfx_events"] = sorted(cat.get("sfx", {}).get("events", {}).keys())
        audio["bgm_tracks"] = [b["id"] for b in cat.get("bgm", [])]

    refs = []
    if REFERENCES_DIR.exists() and section in ("all", "references"):
        for ext in ("*.jpg", "*.jpeg", "*.png"):
            for p in sorted(REFERENCES_DIR.glob(ext)):
                refs.append(f"references/{p.name}")

    shared_assets = {}
    if section in ("all", "capabilities", "components"):
        for bucket, rel in (("textures", "public/textures"), ("geo", "public/geo"), ("fonts", "public/fonts")):
            d = ROOT / rel
            if d.exists():
                shared_assets[bucket] = [f"{rel}/{p.name}" for p in sorted(d.iterdir()) if p.is_file() and not p.name.startswith("LICENSE")]

    narrative_refs = []
    nref_dir = FACTORY_DIR / "references"
    if nref_dir.exists() and section in ("all", "editorial", "references"):
        narrative_refs = [f"factory/references/{p.name}" for p in sorted(nref_dir.glob("*.txt"))]

    capabilities_summary = [
        "1. 35mm Cinema Shots (slice_grid.py, CinemaStage, Ken Burns, rackFocus, shake, overlayStrength, GoldenDustMotes)",
        "2. Transparent Cutout Props (cut_assets.py --bg-remove auto|green|white, VoxStickerProp #stickerTorn)",
        "3. Three.js 3D Spatial Graphics (VoxThreeStage, three, @remotion/three, @react-three/fiber, --gl=swangle)",
        "4. Real D3/TopoJSON Maps & Vector Data (d3-geo, world-atlas, regionProjection/HEJAZ_LEVANT_BOX, hijaz-map.json, PathReveal, collage/data)",
        "5. Graphic Arabic Typography (ArabicText offline Amiri/Plex, VoxProStrip, #markerEdge multiply highlight, voxbold, VoxCaptions tactile)",
        "6. VOX PRO v2 Organic Tactile Style (VoxProStage SVG boil: #tornFibre, #stickerTorn, #markerEdge, #pencil, #crayon, #warp, #duoRed + FilmLook)",
        "7. Stop-Motion, Camera & Physical Transitions (POP/STAMP/SLAP, spring, VoxCamera, BezierTraveler/CauseRibbon/SplitMergeGroup, CutCamera/SlantedSheet/InkBlackout/TileMosaic/WhipBoard/DiscIris + timing.ts)",
        "8. Broadcast Sound Design (Gemini TTS, Whisper + sync_captions_text, 4 ducked BGM beds, 60 SFX across 22 events, -14 LUFS mastering)",
        "9. Layered Modular CTA & Fast Verification (ShortCta.tsx + cta-sources.zip, preflight.py, preview_stills.py, ypp_audit.py, review_sheet.py, verify_video.py)",
    ]

    if section == "editorial":
        return {
            "charter_doc": "factory/CHARTER.md",
            "script_writing_skill": SHORT_WRITING_SKILL,
            "hudhayfa_narrative_analysis": SHORT_NARRATIVE_REFERENCE,
            "script_method_doc": "factory/SCRIPT_EXTRACTION_METHOD.md",
            "quality_framework_doc": "factory/QUALITY_FRAMEWORK.md",
            "narrative_references": narrative_refs,
        }
    if section == "capabilities":
        return {
            "capabilities_doc": "src/engine/docs/ENGINE_CAPABILITIES.md",
            "api_cheatsheet_doc": "src/engine/docs/API_CHEATSHEET.md",
            "visual_hook_doc": "factory/VISUAL_HOOK_METHOD.md",
            "cta_doc": "factory/cta/README.md",
            "capabilities_summary": capabilities_summary,
            "shared_assets": shared_assets,
        }
    if section == "components":
        return {
            "api_cheatsheet_doc": "src/engine/docs/API_CHEATSHEET.md",
            "catalog_doc": "src/engine/docs/TOOLS_CATALOG.md",
            "engine_components": components,
            "shared_assets": shared_assets,
        }
    if section == "audio":
        return {"audio_catalog": "public/audio/catalog.json", "audio": audio}
    if section == "cli":
        return {"cli_tools": cli_tools}
    if section == "references":
        return {
            "references_index": "references/INDEX.md",
            "visual_benchmark": "references/12-vox-pro-benchmark-muta.jpg",
            "visual_references": sorted(refs),
            "narrative_references": narrative_refs,
        }

    return {
        "charter_doc": "factory/CHARTER.md",
        "capabilities_doc": "src/engine/docs/ENGINE_CAPABILITIES.md",
        "api_cheatsheet_doc": "src/engine/docs/API_CHEATSHEET.md",
        "catalog_doc": "src/engine/docs/TOOLS_CATALOG.md",
        "visual_hook_doc": "factory/VISUAL_HOOK_METHOD.md",
        "cta_doc": "factory/cta/README.md",
        "quality_framework_doc": "factory/QUALITY_FRAMEWORK.md",
        "agent_architecture_doc": "factory/AGENT_ARCHITECTURE.md",
        "references_index": "references/INDEX.md",
        "capabilities_summary": capabilities_summary,
        "shared_assets": shared_assets,
        "narrative_references": narrative_refs,
        "visual_references": sorted(refs),
        "engine_components": components,
        "cli_tools": cli_tools,
        "audio": audio,
        "visual_benchmark": "references/12-vox-pro-benchmark-muta.jpg",
    }


def stage_context_for_step(step: str, fmt: str = "short", documentary: bool = False) -> dict:
    """Progressive disclosure: return ONLY the docs and commands relevant to the current production step."""
    if step in ("SCRIPT_READY", "TTS_DONE", "ALIGNED"):
        return {
            "phase": "editorial_and_audio",
            "docs": [
                "factory/CHARTER.md",
                *([SHORT_WRITING_SKILL, SHORT_NARRATIVE_REFERENCE, "factory/SCRIPT_EXTRACTION_METHOD.md"] if fmt == "short" else [DOCUMENTARY_METHOD if documentary else "factory/LONG_VIDEO_METHOD.md"]),
            ],
            "tools": ["scripts/preflight.py", "scripts/ypp_audit.py", "scripts/tts_gemini.py", "scripts/align_whisper.py", "scripts/sync_captions_text.py"],
            "inventory_hint": "Run `python scripts/factory_cli.py inventory --section editorial` if you need narrative references.",
        }
    if step == "ASSETS_READY":
        return {
            "phase": "artistic_direction_and_assets",
            "docs": [
                "factory/CHARTER.md",
                "factory/VISUAL_HOOK_METHOD.md",
                *([DOCUMENTARY_METHOD] if documentary else []),
                "src/engine/docs/ENGINE_CAPABILITIES.md",
                "references/INDEX.md",
            ],
            "visual_benchmark": "references/12-vox-pro-benchmark-muta.jpg",
            "tools": ["scripts/slice_grid.py", "scripts/cut_assets.py"],
            "inventory_hint": "Decide artistic direction from the story FIRST, then run `inventory --section capabilities` or inspect references.",
        }
    if step == "COMPOSED":
        return {
            "phase": "remotion_composition",
            "docs": [
                "src/engine/docs/API_CHEATSHEET.md",
                "src/engine/docs/TOOLS_CATALOG.md",
                "factory/cta/README.md" if fmt == "short" else DOCUMENTARY_METHOD if documentary else "factory/LONG_VIDEO_METHOD.md",
                "public/audio/catalog.json",
            ],
            "tools": ["scripts/preview_stills.py", "scripts/ypp_audit.py", "scripts/preflight.py"],
            "inventory_hint": "Run `python scripts/factory_cli.py inventory --section components` or `--section audio` as needed.",
        }
    return {
        "phase": "render_qa_and_delivery",
        "docs": [
            "factory/QUALITY_FRAMEWORK.md",
            "factory/CHARTER.md",
            *([DOCUMENTARY_METHOD] if fmt == "long" else []),
        ],
        "tools": [
            "scripts/preview_stills.py",
            "scripts/master_audio.py",
            "scripts/review_sheet.py",
            "scripts/verify_video.py",
            "scripts/upload_youtube.py",
        ],
        "inventory_hint": "Verify all 4 QA dimensions before recording DELIVERED and exiting DONE.",
    }


def cmd_inventory(args: argparse.Namespace) -> None:
    section = getattr(args, "section", "all") or "all"
    print(json.dumps(collect_studio_inventory(section=section), ensure_ascii=False, indent=2))


def cmd_next(args: argparse.Namespace) -> None:
    state = load_state()
    full_inv = bool(getattr(args, "full_inventory", False))
    requested = getattr(args, "format", "short")
    deferred = []
    for st in state.get("stories", []):
        for sh in st.get("shorts", []):
            if requested == "long" and sh.get("format") == "long" and sh.get("status") != "DONE" and (sh["id"] in LEGACY_LONG_REVIEW or not sh.get("documentary_target_minutes")):
                deferred.append({"id": sh["id"], "studio": LEGACY_LONG_REVIEW.get(sh["id"]), "reason": "Legacy/micro production; reconcile any existing upload and review identity, duration, visibility and receipt manually before documentary production."})
    def eligible(sh: dict) -> bool:
        return (
            (requested == "all" or sh.get("format", "short") == requested)
            and not (requested == "long" and (sh["id"] in LEGACY_LONG_REVIEW or not sh.get("documentary_target_minutes")))
        )

    # Priority 1: Any production currently IN_PROGRESS
    for st in state.get("stories", []):
        for sh in st.get("shorts", []):
            if (sh["status"] == "IN_PROGRESS" or (requested == "long" and sh["status"] == "BLOCKED")) and eligible(sh):
                nxt = next_step_for(sh)
                fmt = sh.get("format", "short")
                payload: dict = {
                    "action": "RESUME_LONG" if requested == "long" else "RESUME_SHORT",
                    "deferred_legacy": deferred,
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "source_file": st["source_file"],
                    "short_id": sh["id"],
                    "short_title": sh.get("title"),
                    "format": fmt,
                    "mode": sh.get("mode", "local"),
                    "agent": sh.get("agent"),
                    "documentary_target_minutes": sh.get("documentary_target_minutes"),
                    "plan_file": sh.get("documentary_plan_file"),
                    "script_file": sh.get("script_file"),
                    "script_origin": sh.get("origin", "AI_GENERATED"),
                    "report": f"factory/reports/{sh['id']}.md",
                    "completed_steps": sh.get("completed_steps", []),
                    "next_step": nxt,
                    "artifact_status": check_physical_artifacts(sh),
                    "stage_context": stage_context_for_step(nxt, fmt=fmt, documentary=bool(sh.get("documentary_target_minutes"))),
                    "instruction": (
                        f"Resume '{sh['id']}' from '{nxt}' (read factory/reports/{sh['id']}.md). "
                        "Check artifact_status for missing or drifted local files before continuing. "
                        "If an AI-generated script is revised, run `factory_cli.py invalidate` on dependent steps. "
                        + (f"Before new TTS run `python scripts/factory_cli.py review-short {sh['id']}`. " if fmt == "short" and sh.get("origin") != "MANUAL" else "")
                    ),
                }
                if full_inv:
                    payload["studio_inventory"] = collect_studio_inventory("all")
                print(json.dumps(payload, ensure_ascii=False, indent=2))
                return

    # Priority 2: First TODO production in stories that already have scripts
    for st in state.get("stories", []):
        for sh in st.get("shorts", []):
            if sh["status"] == "TODO" and eligible(sh):
                scripts_file_rel = sh.get("script_manifest") or st.get("scripts_file")
                script_file_rel = sh.get("script_file")
                if not script_file_rel and scripts_file_rel:
                    sp = ROOT / scripts_file_rel
                    if sp.exists():
                        try:
                            sdata = json.loads(sp.read_text(encoding="utf-8"))
                            raw_list = sdata.get("shorts", []) if isinstance(sdata, dict) else sdata
                            for item in raw_list:
                                if isinstance(item, dict) and item.get("id") == sh["id"]:
                                    script_file_rel = item.get("script_file")
                                    break
                        except Exception:
                            script_file_rel = None
                if not script_file_rel:
                    candidate = STORY_SCRIPTS_DIR / st["id"] / f"{sh['id']}.txt"
                    if candidate.exists():
                        script_file_rel = str(candidate.relative_to(ROOT)).replace("\\", "/")
                origin = sh.get("origin", "AI_GENERATED")
                fmt = sh.get("format", "short")
                payload = {
                    "action": "START_LONG" if requested == "long" else "START_SHORT",
                    "deferred_legacy": deferred,
                    "documentary_target_minutes": sh.get("documentary_target_minutes"),
                    "plan_file": sh.get("documentary_plan_file"),
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "source_file": st["source_file"],
                    "scripts_file": scripts_file_rel,
                    "script_file": script_file_rel,
                    "script_origin": origin,
                    "format": fmt,
                    "short_id": sh["id"],
                    "short_title": sh.get("title"),
                    "score": sh.get("score"),
                    "stage_context": stage_context_for_step("TTS_DONE", fmt=fmt, documentary=bool(sh.get("documentary_target_minutes"))),
                    "instruction": (
                        f"Review '{script_file_rel or scripts_file_rel}' (origin={origin}; keep untouched if MANUAL). "
                        + (f"Before new TTS run `python scripts/factory_cli.py review-short {sh['id']}`. " if fmt == "short" and origin != "MANUAL" else "")
                        + f"Confirm delivery mode (local | shared-git | youtube), then run: "
                        f"python scripts/factory_cli.py enter {sh['id']} {'--format ' + fmt + ' ' if requested != 'all' else ''}--agent <your-agent-id> --mode <local|shared-git|youtube>. "
                        "Use `python scripts/factory_cli.py inventory --section <capabilities|components|audio>` when entering artistic/composition phases."
                    ),
                }
                if full_inv:
                    payload["studio_inventory"] = collect_studio_inventory("all")
                print(json.dumps(payload, ensure_ascii=False, indent=2))
                return

    if requested == "long":
        # Documentary inventory is independent from the short scripts manifest.
        # Do not overwrite reserved/manual/legacy productions; one documentary per unserved chapter.
        for st in state.get("stories", []):
            if any(sh.get("format") == "long" for sh in st.get("shorts", [])):
                continue
            sid = f"{st['id']}-long-01"
            folder = f"factory/stories/{st['id']}"
            payload = {
                "action": "GENERATE_LONG", "format": "long", "story_id": st["id"],
                "story_title": st["title"], "source_file": st["source_file"], "short_id": sid,
                "script_file": f"{folder}/{sid}.txt", "plan_file": f"{folder}/{sid}-plan.json",
                "target_duration_minutes": [15, 45], "deferred_legacy": deferred,
                "editorial_context": [DOCUMENTARY_METHOD, "factory/CHARTER.md"],
                "instruction": f"Read the complete chapter and {DOCUMENTARY_METHOD}. Create and review the documentary script and plan; register-long --story {st['id']} --id {sid} --title ... --script-file {folder}/{sid}.txt --plan-file {folder}/{sid}-plan.json --target-minutes <15-45>. Never alter short manifests or locked manual scripts. Then rerun next --format long.",
            }
            if full_inv:
                payload["studio_inventory"] = collect_studio_inventory("all")
            print(json.dumps(payload, ensure_ascii=False, indent=2))
            return
        print(json.dumps({"action": "ALL_DONE", "format": "long", "deferred_legacy": deferred, "message": "No unserved documentary chapter or ready documentary remains; reconcile deferred work manually."}, ensure_ascii=False, indent=2))
        return

    # Priority 3: Next story with PENDING scripts
    for st in state.get("stories", []):
        if st.get("scripts_status") != "READY":
            found = detect_unregistered_scripts(st)
            if found:
                script_path, is_manual = found
                action_name = "REGISTER_MANUAL_SCRIPTS" if is_manual else "REGISTER_SCRIPTS"
                payload = {
                    "action": action_name,
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "scripts_file": rel_repo_path(script_path),
                    "manual_file": rel_repo_path(script_path) if is_manual else None,
                    "manual": is_manual,
                    "instruction": (
                        f"Unregistered {'manual' if is_manual else 'AI-generated'} scripts detected at {script_path.name}. "
                        f"Validate against factory/SCRIPT_EXTRACTION_METHOD.md and run: "
                        f"python scripts/factory_cli.py register-scripts --story {st['id']} --file factory/stories/{st['id']}/scripts.json"
                    ),
                }
                if full_inv:
                    payload["studio_inventory"] = collect_studio_inventory("all")
                print(json.dumps(payload, ensure_ascii=False, indent=2))
                return

            payload = {
                "action": "GENERATE_SCRIPTS",
                "story_id": st["id"],
                "story_title": st["title"],
                "source_file": st["source_file"],
                "output_scripts_file": f"factory/stories/{st['id']}/scripts.json",
                "min_score": state.get("min_score", MIN_SCORE),
                "editorial_context": collect_studio_inventory("editorial"),
                "instruction": (
                    f"Read the complete chapter '{st['source_file']}' and apply {SHORT_WRITING_SKILL} + factory/CHARTER.md. "
                    "Explore its full narrative potential (no fixed quota; up to 10 standalone verified stories). "
                    "Use the detailed Hudhayfa analysis to write then cold-read and revise. Verify primary sources; record version-bound editorial_review evidence per the Short method, "
                    f"save factory/stories/{st['id']}/scripts.json, then run: "
                    f"python scripts/factory_cli.py register-scripts --story {st['id']} --file factory/stories/{st['id']}/scripts.json"
                ),
            }
            if full_inv:
                payload["studio_inventory"] = collect_studio_inventory("all")
            print(json.dumps(payload, ensure_ascii=False, indent=2))
            return

    payload = {"action": "ALL_DONE", "message": "All 60 stories and eligible productions are completed!"}
    if full_inv:
        payload["studio_inventory"] = collect_studio_inventory("all")
    print(json.dumps(payload, ensure_ascii=False, indent=2))


def validate_short_review(raw: dict, short_id: str, manifest_root: Path) -> str:
    """Validate the evidence contract, not subjective story quality or source truth."""
    def fail(message: str) -> None:
        raise ValueError(f"{short_id}: {message}; revise/review against factory/SCRIPT_EXTRACTION_METHOD.md.")

    def nonempty(value) -> bool:
        return isinstance(value, str) and bool(value.strip())

    def normalize(value: str) -> str:
        return " ".join(value.split())

    rel = raw.get("script_file")
    if not nonempty(rel):
        fail("editorial review requires script_file")
    path = ROOT / rel
    if not path.is_file():
        path = manifest_root / rel
    if not path.is_file() or not path.resolve().is_relative_to(ROOT.resolve()):
        fail("reviewed script must be a file inside the repository")
    review = raw.get("editorial_review")
    if raw.get("editorial_pass") is not True or not isinstance(review, dict):
        fail("missing passing editorial_review")
    for field in ("cold_read_summary", "promise", "opening_excerpt", "closing_excerpt", "payoff",
                  "main_objection", "objection_resolution"):
        if not nonempty(review.get(field)):
            fail(f"missing editorial_review.{field}")
    if review.get("review_mode") not in ("independent", "separate_self_review"):
        fail("review_mode must identify an independent or separate self-review")
    if not nonempty(raw.get("title")) or review.get("reviewed_title") != raw["title"]:
        fail("editorial review title does not match final title")
    digest = file_sha256(path)
    if review.get("script_sha256") != digest:
        fail("editorial review SHA-256 is missing or stale")
    # Remove acting cues, not Quran reference tokens (these are narration content).
    narration = normalize(re.sub(r"\[(?!QURAN:)[^\]\n]+\]", "", path.read_text(encoding="utf-8")))
    if not narration:
        fail("script has no narration")
    opening = normalize(review["opening_excerpt"])
    closing = normalize(review["closing_excerpt"])
    if not narration.startswith(opening) or not narration.endswith(closing):
        fail("opening/closing excerpts must match the actual narration edges")
    if len(opening) + len(closing) >= len(narration):
        fail("opening and closing must leave room for narrative progression")
    progression = review.get("progression")
    if not isinstance(progression, list) or not progression:
        fail("record at least one distinct intervening audience discovery")
    cursor = len(opening)
    limit = len(narration) - len(closing)
    for beat in progression:
        if not isinstance(beat, dict) or not nonempty(beat.get("excerpt")) or not nonempty(beat.get("audience_effect")):
            fail("progression needs exact excerpt and audience_effect")
        excerpt = normalize(beat["excerpt"])
        idx = narration.find(excerpt, cursor, limit)
        if idx < 0:
            fail("progression excerpts must occur in order between opening and closing")
        cursor = idx + len(excerpt)
    sources = raw.get("sources")
    if not isinstance(sources, list) or not sources or not all(
        isinstance(source, dict) and all(nonempty(source.get(key)) for key in ("book", "reference", "corroborates"))
        for source in sources
    ):
        fail("sources must identify the consulted book, reference and corroborated facts")
    references = {source["reference"] for source in sources}
    checks = review.get("source_checks")
    if not isinstance(checks, list) or not checks:
        fail("record source_checks for factual claims and quotations")
    for check in checks:
        if (not isinstance(check, dict) or not nonempty(check.get("excerpt"))
                or not nonempty(check.get("finding")) or not nonempty(check.get("reference"))
                or check["reference"] not in references or normalize(check["excerpt"]) not in narration):
            fail("source_checks need actual narration excerpts, listed references and findings")
    return digest


def review_registered_short(story: dict, short: dict) -> str | None:
    if short.get("format", "short") != "short" or short.get("origin") == "MANUAL":
        return None
    manifest = ROOT / (short.get("script_manifest") or story.get("scripts_file") or f"factory/stories/{story['id']}/scripts.json")
    if not manifest.is_file():
        raise ValueError(f"{short['id']}: manifest missing; restore the reviewed script and evidence before TTS.")
    data = json.loads(manifest.read_text(encoding="utf-8"))
    items = data.get("shorts", []) if isinstance(data, dict) else data
    for index, raw in enumerate(items, 1):
        if isinstance(raw, dict) and (raw.get("id") or f"{story['id']}-short-{index:02d}") == short["id"]:
            if short.get("script_file") and raw.get("script_file") != short["script_file"]:
                raise ValueError(f"{short['id']}: manifest script_file differs from registry; reconcile before TTS.")
            if short.get("title") and raw.get("title") != short["title"]:
                raise ValueError(f"{short['id']}: manifest title differs from registry; reconcile before TTS.")
            return validate_short_review(raw, short["id"], manifest.parent)
    raise ValueError(f"{short['id']}: no matching manifest review; restore the production entry before TTS.")


def cmd_review_short(args: argparse.Namespace) -> None:
    story, short = find_short(load_state(), args.short_id)
    digest = review_registered_short(story, short)
    print(json.dumps({"short_id": short["id"], "review_evidence": "STRUCTURAL_PASS" if digest else "MANUAL_OR_LONG_NOT_APPLICABLE",
                      "script_sha256": digest, "note": "Structural evidence only; human/editorial and historical judgment still required."}, ensure_ascii=False))

def validate_manifest_item(
    raw: dict,
    short_id: str,
    manual_item: bool,
    allow_legacy: bool,
    check_files: bool,
    manifest_root: Path,
) -> tuple[float, bool, str | None, str]:
    if not isinstance(raw, dict):
        raise ValueError(f"Manifest entry for '{short_id}' must be a JSON object.")

    raw_score = raw.get("score", 10.0 if manual_item else None)
    if raw_score is None:
        raise ValueError(f"{short_id}: missing numeric 'score' (0..10).")
    score = float(raw_score)
    if not (0.0 <= score <= 10.0):
        raise ValueError(f"{short_id}: score {score} out of valid range [0, 10].")

    breakdown = raw.get("score_breakdown")
    if breakdown is not None:
        if not isinstance(breakdown, dict):
            raise ValueError(f"{short_id}: score_breakdown must be an object.")
        for k, v in breakdown.items():
            val = float(v)
            if not (0.0 <= val <= 2.0):
                raise ValueError(f"{short_id}: score_breakdown['{k}']={val} must be in [0, 2].")

    if manual_item:
        editorial_pass = bool(raw.get("editorial_pass", True))
    elif "editorial_pass" in raw:
        if not isinstance(raw["editorial_pass"], bool):
            raise ValueError(f"{short_id}: editorial_pass must be a JSON boolean.")
        editorial_pass = raw["editorial_pass"]
    elif allow_legacy:
        editorial_pass = True
    else:
        raise ValueError(
            f"{short_id}: missing explicit boolean 'editorial_pass'. "
            "Set editorial_pass true/false after editorial review (or pass --allow-legacy for pre-v2 manifests)."
        )

    fmt = raw.get("format", "short")
    if fmt not in ("short", "long"):
        raise ValueError(f"{short_id}: format must be 'short' or 'long' (got '{fmt}').")

    script_file = raw.get("script_file")
    if script_file is not None:
        if not isinstance(script_file, str) or not script_file.strip():
            raise ValueError(f"{short_id}: script_file must be a non-empty path string.")
        if check_files:
            candidate = Path(script_file)
            if not candidate.is_absolute():
                if not (ROOT / candidate).exists() and not (manifest_root / candidate).exists():
                    raise ValueError(f"{short_id}: referenced script_file not found: {script_file}")
            elif not candidate.exists():
                raise ValueError(f"{short_id}: referenced script_file not found: {script_file}")

    if not manual_item and fmt == "short" and editorial_pass and not allow_legacy:
        validate_short_review(raw, short_id, manifest_root)

    return score, editorial_pass, script_file, fmt


def cmd_register_scripts(args: argparse.Namespace) -> None:
    allow_legacy = bool(getattr(args, "allow_legacy", False))
    check_files = not bool(getattr(args, "skip_file_check", False))
    prune_todo = bool(getattr(args, "prune_unlisted_todo", False))

    src_path = Path(args.file)
    if not src_path.exists():
        raise SystemExit(f"ERROR: Manifest file not found: {src_path}")
    data = json.loads(src_path.read_text(encoding="utf-8"))

    if isinstance(data, list):
        items = data
        is_manual = False
        exploration = None
    elif isinstance(data, dict):
        items = data.get("shorts", [])
        is_manual = bool(data.get("manual", False))
        exploration = data.get("chapter_exploration")
    else:
        raise SystemExit("ERROR: scripts JSON must be an object with 'shorts' or a JSON array.")

    if not isinstance(items, list) or not items:
        raise SystemExit("ERROR: scripts JSON contains no shorts.")

    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story = find_story(state, args.story)
        min_score = float(state.get("min_score", MIN_SCORE))
        existing_by_id = {sh["id"]: sh for sh in story.get("shorts", [])}

        registered = []
        seen_ids: set[str] = set()
        selected = 0
        skipped = 0
        preserved_existing = 0

        for idx, raw in enumerate(items, start=1):
            if not isinstance(raw, dict):
                raise ValueError(f"Manifest entry #{idx} must be a JSON object.")
            short_id = raw.get("id") or f"{story['id']}-short-{idx:02d}"
            if short_id in seen_ids:
                raise ValueError(f"Duplicate production ID in manifest: '{short_id}'")
            seen_ids.add(short_id)

            if short_id in existing_by_id:
                registered.append(existing_by_id[short_id])
                preserved_existing += 1
                continue

            manual_item = is_manual or bool(raw.get("manual", False))
            score, editorial_pass, script_file, fmt = validate_manifest_item(
                raw,
                short_id=short_id,
                manual_item=manual_item,
                allow_legacy=allow_legacy,
                check_files=check_files,
                manifest_root=src_path.parent,
            )
            keep = manual_item or (editorial_pass and score >= min_score)
            status = "TODO" if keep else "SKIPPED"
            if keep:
                selected += 1
            else:
                skipped += 1
            entry: dict = {
                "id": short_id,
                "title": raw.get("title", f"Short {idx:02d}"),
                "format": fmt,
                "score": score,
                "editorial_pass": editorial_pass,
                "origin": "MANUAL" if manual_item else "AI_GENERATED",
                "status": status,
                "agent": None,
                "started_at": None,
                "finished_at": None,
                "delivery": None,
                "completed_steps": ["SCRIPT_READY"] if keep else [],
                "last_step": "SCRIPT_READY" if keep else None,
                "log": [],
            }
            if script_file:
                entry["script_file"] = script_file
            if not manual_item and fmt == "short":
                entry["script_manifest"] = rel_repo_path(src_path)
            registered.append(entry)

        # Preserve existing unlisted productions (NEVER silently lose DONE, IN_PROGRESS, BLOCKED, or TODO)
        registered_ids = {r["id"] for r in registered}
        preserved_unlisted = 0
        for sid_old, old_sh in existing_by_id.items():
            if sid_old in registered_ids:
                continue
            if prune_todo and old_sh.get("format", "short") == "short" and old_sh.get("status") in ("TODO", "SKIPPED"):
                continue
            registered.append(old_sh)
            preserved_unlisted += 1

        story["shorts"] = registered
        story["scripts_status"] = "READY"
        story["scripts_source"] = "MANUAL" if is_manual else "AI_GENERATED"
        story["scripts_file"] = rel_repo_path(src_path)
        if isinstance(exploration, dict):
            story["chapter_exploration_summary"] = {
                "verified": len(exploration.get("verified_angles", [])),
                "pending": len(exploration.get("pending_angles", [])),
                "excluded": len(exploration.get("excluded_angles", [])),
            }

        save_state(state)

    print(json.dumps({
        "story_id": story["id"],
        "total_scripts": len(registered),
        "selected_todo": selected,
        "skipped_below_threshold": skipped,
        "preserved_existing": preserved_existing,
        "preserved_unlisted": preserved_unlisted,
        "min_score": min_score,
    }, indent=2))


def cmd_register_long(args: argparse.Namespace) -> None:
    """Register a 16:9 long-form production entry under a story."""
    target = getattr(args, "target_minutes", None)
    plan_file = getattr(args, "plan_file", None)
    if target is not None or plan_file:
        if not isinstance(target, int) or not 15 <= target <= 45 or not plan_file or not args.script_file:
            raise ValueError("Documentary requires --target-minutes 15–45, --script-file and --plan-file.")
        script_path = ROOT / args.script_file
        plan_path = ROOT / plan_file
        for path in (script_path, plan_path):
            if not path.resolve().is_relative_to(ROOT.resolve()) or not path.is_file():
                raise ValueError(f"Missing/non-repository documentary artifact: {path}")
        if not script_path.read_text(encoding="utf-8").strip():
            raise ValueError("Documentary script is empty.")
        plan = json.loads(plan_path.read_text(encoding="utf-8"))
        if not isinstance(plan, dict) or plan.get("editorial_pass") is not True or plan.get("target_minutes") != target:
            raise ValueError("Documentary plan must record target_minutes and editorial_pass=true.")
        for field in ("promise", "editorial_review"):
            if not isinstance(plan.get(field), str) or not plan[field].strip():
                raise ValueError(f"Missing documentary plan field: {field}")
        for field in ("chapters", "sources"):
            if not isinstance(plan.get(field), list) or not plan[field] or not all(isinstance(x, dict) for x in plan[field]):
                raise ValueError(f"Documentary plan requires nonempty {field} objects.")
    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story = find_story(state, args.story)
        existing_ids = {sh["id"] for sh in story.get("shorts", [])}
        if args.id in existing_ids:
            raise SystemExit(f"ERROR: Production '{args.id}' is already registered under story '{story['id']}'.")
        entry: dict = {
            "id": args.id,
            "title": args.title,
            "format": "long",
            "score": float(args.score),
            "editorial_pass": True,
            "origin": "MANUAL" if args.manual else "AI_GENERATED",
            "status": "TODO",
            "agent": None,
            "started_at": None,
            "finished_at": None,
            "delivery": None,
            "completed_steps": ["SCRIPT_READY"],
            "last_step": "SCRIPT_READY",
            "log": [],
        }
        if args.script_file:
            entry["script_file"] = args.script_file
        if target is not None:
            entry["documentary_target_minutes"] = target
            entry["documentary_plan_file"] = plan_file
        story.setdefault("shorts", []).append(entry)
        save_state(state)
    print(json.dumps({"registered_long": args.id, "story_id": story["id"], "format": "long"}, indent=2))


def cmd_enter(args: argparse.Namespace) -> None:
    force = bool(getattr(args, "force", False))
    mode = getattr(args, "mode", None) or "local"

    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story, short = find_short(state, args.short_id)
        requested = getattr(args, "format", None)
        if requested and short.get("format", "short") != requested:
            raise ValueError(f"Production {short['id']} is not format={requested}.")
        if requested == "long" and (short["id"] in LEGACY_LONG_REVIEW or not short.get("documentary_target_minutes")):
            raise ValueError("Legacy/micro-film cannot be claimed by the documentary job; reconcile manually.")
        if not force:
            for st in state.get("stories", []):
                for sh in st.get("shorts", []):
                    if sh["status"] == "IN_PROGRESS" and sh["id"] != args.short_id and sh.get("format", "short") == short.get("format", "short"):
                        raise SystemExit(
                            f"ERROR: '{sh['id']}' is already IN_PROGRESS! Resume it first (see `factory_cli.py next`) or pass --force."
                        )

        if short["status"] == "DONE":
            raise SystemExit(f"ERROR: '{short['id']}' is already DONE.")
        if short["status"] == "IN_PROGRESS" and not force:
            cur_agent = short.get("agent")
            if cur_agent and cur_agent != args.agent:
                raise SystemExit(
                    f"ERROR: '{short['id']}' is already claimed IN_PROGRESS by '{cur_agent}'. "
                    "Coordinate handoff or pass --force to take over."
                )

        short["status"] = "IN_PROGRESS"
        short["agent"] = args.agent
        short["mode"] = mode
        if not short.get("started_at"):
            short["started_at"] = utc_now()
        note = args.note or f"Entered work on production (mode={mode})"
        short.setdefault("log", []).append({"at": utc_now(), "type": "ENTRY", "step": next_step_for(short), "note": note})

        report_rel = write_report(story, short)
        save_state(state)
        append_ledger("ENTRY", short["id"], args.agent, f"IN_PROGRESS ({next_step_for(short)})", report_rel, note)

    print(f"ENTRY recorded for {short['id']} (mode={mode}) -> factory/{report_rel}")
    if mode != "local":
        print(f"NEXT: Commit/push scoped claim: python scripts/factory_cli.py push-checkpoint --short {short['id']} -m \"enter({short['id']}): claim\" --push")


def cmd_checkpoint(args: argparse.Namespace) -> None:
    if args.step not in STEPS:
        raise SystemExit(f"ERROR: Unknown step '{args.step}'. Choose from: {', '.join(STEPS)}")
    skip_prereq = bool(getattr(args, "skip_prereq_check", False))
    artifact_paths: list[Path] = list(getattr(args, "artifact", None) or [])

    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story, short = find_short(state, args.short_id)
        if short["status"] == "DONE":
            raise SystemExit(f"ERROR: '{short['id']}' is already DONE.")

        done = short.setdefault("completed_steps", [])
        if not skip_prereq:
            missing_prereqs = [req for req in STEP_PREREQUISITES.get(args.step, []) if req not in done]
            if missing_prereqs:
                raise SystemExit(
                    f"ERROR: Cannot record checkpoint '{args.step}' before prerequisite step(s): {', '.join(missing_prereqs)}. "
                    "(Pass --skip-prereq-check only for legacy state recovery.)"
                )

        if args.step == "TTS_DONE":
            review_registered_short(story, short)

        expected_profile = short.get("format", "short")
        # Require the native studio visual engine, not only a long container.
        # Shorts and legacy micro-films remain unchanged.
        if expected_profile == "long" and short.get("documentary_target_minutes") is not None:
            if args.step == "COMPOSED":
                short["documentary_vox_review"] = verify_vox_review(ROOT, short["id"], getattr(args, "vox_review", None))
            elif args.step == "RENDERED":
                previous = short.get("documentary_vox_review") or {}
                review_path = Path(previous["path"]) if previous.get("path") else None
                verified = verify_vox_review(ROOT, short["id"], review_path)
                if verified != previous:
                    raise SystemExit("ERROR: Documentary VOX review changed; repeat COMPOSED review.")

        if args.step == "VERIFIED":
            if not args.verification:
                raise SystemExit("ERROR: VERIFIED requires --verification from verify_video.py.")
            report = json.loads(args.verification.read_text(encoding="utf-8"))
            digest = report.get("sha256", "")
            if report.get("ok") is not True or report.get("profile") != expected_profile or not re.fullmatch(r"[0-9a-f]{64}", digest):
                raise SystemExit(f"ERROR: Expected a successful final '{expected_profile}' verification report.")
            if short.get("documentary_target_minutes") is not None:
                duration = report.get("video", {}).get("duration_s")
                if not isinstance(duration, (int, float)) or not 900 <= duration <= 2700:
                    raise SystemExit("ERROR: Documentary verified duration must be 15–45 minutes (900–2700 seconds).")
            read_timestamp(report.get("verified_at"))
            proof = {"sha256": digest, "verified_at": report["verified_at"], "profile": expected_profile}
            prev_ver = short.get("verification")
            if short.get("delivery_proof") and prev_ver and (
                proof["sha256"] != prev_ver.get("sha256") or proof["verified_at"] != prev_ver.get("verified_at")
            ):
                raise SystemExit("ERROR: Cannot change the verified file after delivery.")
            short["verification"] = proof

        if args.step == "DELIVERED":
            verification = short.get("verification")
            if not verification or "VERIFIED" not in done:
                raise SystemExit("ERROR: Finish VERIFIED before DELIVERED.")
            if args.receipt:
                receipt = json.loads(args.receipt.read_text(encoding="utf-8"))
                proof = confirmed_delivery(receipt)
                if (
                    proof["video_sha256"] != verification["sha256"]
                    or receipt.get("profile") != expected_profile
                    or read_timestamp(receipt.get("verified_at")) != read_timestamp(verification["verified_at"])
                ):
                    raise SystemExit(f"ERROR: Receipt does not match the verified {expected_profile}.")
                proof["kind"] = "youtube"
                proof["delivery_state"] = classify_youtube_delivery_state(proof)
                delivery = proof["url"]
            elif args.local_delivery:
                if file_sha256(args.local_delivery) != verification["sha256"]:
                    raise SystemExit(f"ERROR: Local delivery does not match the verified {expected_profile}.")
                delivery = str(args.local_delivery)
                proof = {
                    "kind": "local",
                    "delivery_state": "local_verified",
                    "video_sha256": verification["sha256"],
                }
            else:
                raise SystemExit("ERROR: DELIVERED requires --receipt, or --local-delivery for a local-only delivery.")
            if short.get("delivery_proof") and short["delivery_proof"] != proof:
                raise SystemExit("ERROR: A different delivery is already recorded.")
            short["delivery_proof"] = proof
            short["delivery"] = delivery

        # Artifact tracking & automatic downstream invalidation on changed upstream artifact hash
        auto_invalidated: list[str] = []
        if artifact_paths:
            new_entries = [record_artifact_entry(p) for p in artifact_paths]
            artifacts_map = short.setdefault("artifacts", {})
            prev_entries = artifacts_map.get(args.step) or []
            prev_hashes = {e["path"]: e.get("sha256") for e in prev_entries}
            new_hashes = {e["path"]: e.get("sha256") for e in new_entries}
            if args.step in done and prev_entries and prev_hashes != new_hashes:
                auto_invalidated = invalidate_steps(
                    short,
                    DOWNSTREAM_DEPENDENTS.get(args.step, []),
                    reason=f"Artifact changed at {args.step}; downstream steps invalidated automatically.",
                    event_type="AUTO_INVALIDATE",
                )
            artifacts_map[args.step] = new_entries

        done = short.setdefault("completed_steps", [])
        if args.step not in done:
            done.append(args.step)
        short["last_step"] = args.step
        if args.agent:
            short["agent"] = args.agent
        short.setdefault("log", []).append({"at": utc_now(), "type": "CHECKPOINT", "step": args.step, "note": args.note or ""})

        report_rel = write_report(story, short)
        save_state(state)

    msg = f"CHECKPOINT {args.step} saved for {short['id']} (next: {next_step_for(short)}) -> factory/{report_rel}"
    if auto_invalidated:
        msg += f" [auto-invalidated downstream: {', '.join(auto_invalidated)}]"
    print(msg)


def cmd_invalidate(args: argparse.Namespace) -> None:
    if args.from_step not in STEPS:
        raise SystemExit(f"ERROR: Unknown step '{args.from_step}'. Choose from: {', '.join(STEPS)}")
    downstream_only = bool(getattr(args, "downstream_only", False))
    reopen = bool(getattr(args, "reopen", False))

    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story, short = find_short(state, args.short_id)
        if short["status"] == "DONE" and not reopen:
            raise SystemExit(
                f"ERROR: '{short['id']}' is already DONE. Pass --reopen to explicitly reopen and invalidate checkpoints."
            )
        targets = list(DOWNSTREAM_DEPENDENTS.get(args.from_step, []))
        if not downstream_only:
            targets = [args.from_step, *targets]
        removed = invalidate_steps(short, targets, reason=args.reason or f"Invalidated from {args.from_step}")
        if short["status"] == "DONE" and reopen:
            short["status"] = "IN_PROGRESS"
            short["finished_at"] = None
        report_rel = write_report(story, short)
        save_state(state)

    print(json.dumps({
        "short_id": short["id"],
        "invalidated_steps": removed,
        "next_step": next_step_for(short),
        "report": f"factory/{report_rel}",
    }, indent=2))


def cmd_exit(args: argparse.Namespace) -> None:
    with advisory_file_lock(state_lock_path()):
        state = load_state()
        story, short = find_short(state, args.short_id)
        if short["status"] == "DONE":
            if args.status == "DONE" and args.delivery in (None, short.get("delivery")):
                print(f"{short['id']} is already DONE.")
                return
            raise SystemExit("ERROR: Cannot alter a finished Short.")
        if args.status == "DONE":
            missing = [step for step in STEPS if step not in short.get("completed_steps", [])]
            if missing or not short.get("delivery_proof"):
                raise SystemExit(
                    f"ERROR: DONE requires all checkpoints and delivery evidence. Missing: {', '.join(missing) or 'delivery evidence'}."
                )
            if args.delivery and args.delivery != short.get("delivery"):
                raise SystemExit("ERROR: Delivery must match the recorded receipt or local file.")
        short["status"] = args.status
        if args.agent:
            short["agent"] = args.agent
        if args.delivery:
            short["delivery"] = args.delivery
        short["finished_at"] = utc_now()
        note = args.note or f"Exited with status {args.status}"
        short.setdefault("log", []).append({"at": utc_now(), "type": "EXIT", "step": args.status, "note": note})
        report_rel = write_report(story, short)
        save_state(state)
        append_ledger("EXIT", short["id"], short.get("agent") or "agent", args.status, report_rel, note)

    print(f"EXIT ({args.status}) recorded for {short['id']} -> factory/{report_rel}")


def scoped_paths_for_short(short_id: str) -> list[str]:
    """Build exact Git-safe paths belonging to one episode (never sweeping unrelated work)."""
    story_id = short_id.split("-", 1)[0].zfill(2)
    candidates = [
        "factory/state.json",
        "factory/LEDGER.md",
        f"factory/reports/{short_id}.md",
        f"factory/stories/{story_id}",
        f"src/episodes/{short_id}",
        "src/Root.tsx",
        f"public/{short_id}",
    ]
    return [p for p in candidates if (ROOT / p).exists()]


def count_unpushed_commits() -> int:
    try:
        out = subprocess.check_output(
            ["git", "rev-list", "--count", "@{u}..HEAD"],
            cwd=ROOT,
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return int(out)
    except Exception:
        return 0


def cmd_push_checkpoint(args: argparse.Namespace) -> None:
    short_id = getattr(args, "short", None)
    explicit_paths: list[str] = list(getattr(args, "paths", None) or [])
    stage_all = bool(getattr(args, "all", False))
    do_push = bool(getattr(args, "push", False))
    force_push = bool(getattr(args, "force_push", False))

    if short_id and do_push and not force_push:
        try:
            state = load_state()
            _, sh = find_short(state, short_id)
            if sh.get("mode") == "local":
                raise SystemExit(
                    f"ERROR: '{short_id}' is in mode='local'. Refusing remote git push. "
                    "Commit locally without --push, switch mode to 'shared-git', or pass --force-push."
                )
        except SystemExit:
            raise
        except Exception:
            pass

    if explicit_paths:
        target_paths = explicit_paths
    elif short_id:
        target_paths = scoped_paths_for_short(short_id)
    elif stage_all:
        target_paths = ["factory", "src", "public", "references", "scripts"]
    else:
        # Safe default: only factory state/ledger/reports (never sweeps unrelated src/public/scripts work)
        target_paths = [p for p in ("factory/state.json", "factory/LEDGER.md", "factory/reports") if (ROOT / p).exists()]

    if target_paths:
        subprocess.run(["git", "add", "--", *target_paths], cwd=ROOT, check=False)

    # Check diff strictly for target_paths so pre-staged unrelated user files are untouched
    diff_cmd = ["git", "diff", "--cached", "--quiet"]
    if target_paths and not stage_all:
        diff_cmd.extend(["--", *target_paths])
    diff = subprocess.run(diff_cmd, cwd=ROOT)

    committed = False
    if diff.returncode != 0:
        commit_cmd = ["git", "commit", "-m", args.message]
        if target_paths and not stage_all:
            commit_cmd.extend(["--", *target_paths])
        subprocess.run(commit_cmd, cwd=ROOT, check=True)
        committed = True
    else:
        print("Nothing new staged in target scope to commit.")

    if not do_push:
        if committed:
            print("Committed locally (pass --push when remote sync is authorized).")
        return

    remotes = subprocess.check_output(["git", "remote"], cwd=ROOT, text=True).strip()
    if not remotes:
        print("Committed locally (no git remote configured yet).")
        return

    ahead = count_unpushed_commits()
    if committed or ahead > 0:
        subprocess.run(["git", "push"], cwd=ROOT, check=True)
        print("Pushed checkpoint commit(s) to remote.")
    else:
        print("Remote is already up to date.")


def parse_ledger_entries() -> list[dict]:
    if not LEDGER_PATH.exists():
        return []
    rows = []
    for line in LEDGER_PATH.read_text(encoding="utf-8").splitlines():
        if not line.startswith("| 20"):
            continue
        parts = [c.strip() for c in line.strip("|").split("|")]
        if len(parts) < 7:
            continue
        rows.append({
            "at": parts[0],
            "trace": parts[1].strip("* "),
            "short_id": parts[2].strip("` "),
            "agent": parts[3].strip("` "),
            "status": parts[4].strip("` "),
            "note": parts[6],
        })
    return rows


def cmd_doctor(_args: argparse.Namespace) -> None:
    """Non-mutating consistency check across state.json, LEDGER.md, reports, and active artifacts."""
    state = load_state()
    ledger = parse_ledger_entries()

    # Track last ledger trace per short_id
    last_trace: dict[str, dict] = {}
    for row in ledger:
        last_trace[row["short_id"]] = row

    issues: list[dict] = []
    warnings: list[dict] = []

    all_shorts: dict[str, dict] = {}
    for st in state.get("stories", []):
        if st.get("scripts_status") == "READY" and st.get("scripts_file"):
            if not (ROOT / st["scripts_file"]).exists():
                warnings.append({"code": "missing_scripts_manifest", "story_id": st["id"], "path": st["scripts_file"]})
        for sh in st.get("shorts", []):
            sid = sh["id"]
            all_shorts[sid] = sh
            status = sh.get("status")
            if status == "IN_PROGRESS":
                report_path = REPORTS_DIR / f"{sid}.md"
                if not report_path.exists():
                    issues.append({"code": "missing_report_for_in_progress", "short_id": sid})
                art = check_physical_artifacts(sh)
                if art["missing"]:
                    issues.append({"code": "missing_physical_artifacts", "short_id": sid, "missing": art["missing"]})
                if art["drifted"]:
                    warnings.append({"code": "drifted_physical_artifacts", "short_id": sid, "drifted": art["drifted"]})
                lt = last_trace.get(sid)
                if not lt or lt["trace"] != "ENTRY":
                    warnings.append({"code": "in_progress_without_open_ledger_entry", "short_id": sid})
            elif status == "DONE":
                proof = sh.get("delivery_proof")
                if not proof:
                    warnings.append({"code": "legacy_done_without_delivery_proof", "short_id": sid})

    for sid, lt in last_trace.items():
        if lt["trace"] == "ENTRY":
            sh = all_shorts.get(sid)
            if not sh or sh.get("status") != "IN_PROGRESS":
                issues.append({
                    "code": "unclosed_ledger_entry_mismatch",
                    "short_id": sid,
                    "state_status": sh.get("status") if sh else "NOT_IN_STATE",
                })

    report = {
        "healthy": len(issues) == 0,
        "stories": len(state.get("stories", [])),
        "productions": len(all_shorts),
        "ledger_rows": len(ledger),
        "issues": issues,
        "warnings": warnings,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("init-stories", help="Sync all 60 source stories into factory/state.json")
    sub.add_parser("status", help="Show overall factory progress")
    sub.add_parser("doctor", help="Audit consistency across state.json, LEDGER.md, reports, and active artifacts")

    p_inv = sub.add_parser("inventory", help="Print live inventory of studio tools, components, SFX/BGM, and references")
    p_inv.add_argument(
        "--section",
        choices=["all", "editorial", "capabilities", "components", "audio", "cli", "references"],
        default="all",
        help="Return only one focused section for progressive disclosure",
    )

    p_next = sub.add_parser("next", help="Determine the next action with progressive stage-appropriate context")
    p_next.add_argument("--format", choices=["short", "long", "all"], default="short", help="Isolate scheduled production; all is manual legacy inventory")
    p_next.add_argument("--full-inventory", action="store_true", help="Include full studio_inventory dump in output")

    p_reg = sub.add_parser("register-scripts", help="Validate and register manual or rated scripts")
    p_reg.add_argument("--story", required=True, help="Story number, e.g. 01")
    p_reg.add_argument("--file", required=True, help="Path to scripts.json")
    p_reg.add_argument("--allow-legacy", action="store_true", help="Import historical manifests without current editorial evidence (still required before new TTS)")
    p_reg.add_argument("--skip-file-check", action="store_true", help="Skip verifying script_file existence on disk")
    p_reg.add_argument("--prune-unlisted-todo", action="store_true", help="Drop unlisted TODO/SKIPPED entries (DONE/IN_PROGRESS always kept)")

    p_review = sub.add_parser("review-short", help="Check current registered AI Short review evidence before TTS")
    p_review.add_argument("short_id")

    p_long = sub.add_parser("register-long", help="Register a 16:9 long-form production under a story")
    p_long.add_argument("--story", required=True, help="Story number, e.g. 15")
    p_long.add_argument("--id", required=True, help="Production ID, e.g. 15-long-01")
    p_long.add_argument("--title", required=True, help="Arabic/working episode title")
    p_long.add_argument("--script-file", default=None, help="Script path (required for documentary)")
    p_long.add_argument("--plan-file", default=None, help="Reviewed documentary plan JSON")
    p_long.add_argument("--target-minutes", type=int, default=None, help="15–45 minute documentary; omit only for legacy micro-film")
    p_long.add_argument("--score", type=float, default=9.0)
    p_long.add_argument("--manual", action="store_true")

    p_ent = sub.add_parser("enter", help="Write mandatory ENTRY trace and claim a production")
    p_ent.add_argument("short_id")
    p_ent.add_argument("--format", choices=["short", "long"], default=None, help="Assert intended format; long requires documentary registration")
    p_ent.add_argument("--agent", default="studio-agent")
    p_ent.add_argument("--mode", choices=["local", "shared-git", "youtube"], default="local", help="Explicit delivery/sync mode (default: local)")
    p_ent.add_argument("--note", default="")
    p_ent.add_argument("--force", action="store_true")

    p_cp = sub.add_parser("checkpoint", help="Record a completed pipeline checkpoint with optional artifact hashes")
    p_cp.add_argument("short_id")
    p_cp.add_argument("--step", required=True, choices=STEPS)
    p_cp.add_argument("--agent", default=None)
    p_cp.add_argument("--note", default="")
    p_cp.add_argument("-a", "--artifact", type=Path, action="append", default=[], help="Repeatable artifact file path to hash & track")
    p_cp.add_argument("--skip-prereq-check", action="store_true", help="Bypass step prerequisite order check (legacy recovery only)")
    p_cp.add_argument("--vox-review", type=Path, help="Native studio visual review JSON required for documentary COMPOSED")
    p_cp.add_argument("--verification", type=Path, help="Successful verify_video.py report, required for VERIFIED")
    delivery = p_cp.add_mutually_exclusive_group()
    delivery.add_argument("--receipt", type=Path, help="Confirmed YouTube receipt, required for YouTube DELIVERED")
    delivery.add_argument("--local-delivery", type=Path, help="Explicit local-only delivery of the verified MP4")

    p_inv_step = sub.add_parser("invalidate", help="Invalidate a checkpoint and its downstream dependents after revision")
    p_inv_step.add_argument("short_id")
    p_inv_step.add_argument("--from", dest="from_step", required=True, choices=STEPS, help="Step that changed")
    p_inv_step.add_argument("--downstream-only", action="store_true", help="Keep --from step checked and clear only downstream dependents")
    p_inv_step.add_argument("--reopen", action="store_true", help="Explicitly reopen a DONE production")
    p_inv_step.add_argument("--reason", default="", help="Reason recorded in activity log")

    p_ex = sub.add_parser("exit", help="Write mandatory EXIT trace when a production finishes, blocks, or is cancelled")
    p_ex.add_argument("short_id")
    p_ex.add_argument("--status", choices=["DONE", "BLOCKED", "SKIPPED", "CANCELLED"], default="DONE")
    p_ex.add_argument("--agent", default=None)
    p_ex.add_argument("--delivery", default=None, help="YouTube URL or verified local delivery path")
    p_ex.add_argument("--note", default="")

    p_push = sub.add_parser("push-checkpoint", help="Commit scoped checkpoint files locally (and push only when --push is explicitly passed)")
    p_push.add_argument("-m", "--message", required=True)
    p_push.add_argument("--short", default=None, help="Scope staging/commit strictly to this episode ID + state/ledger/report")
    p_push.add_argument("--paths", nargs="*", default=None, help="Explicit paths to stage and commit")
    p_push.add_argument("--all", action="store_true", help="Legacy wide staging across factory/src/public/references/scripts")
    p_push.add_argument("--push", action="store_true", help="Explicitly push commits to remote (retries unpushed commits too)")
    p_push.add_argument("--force-push", action="store_true", help="Override mode=local push guard")

    args = ap.parse_args()
    handlers = {
        "init-stories": cmd_init_stories,
        "status": cmd_status,
        "doctor": cmd_doctor,
        "inventory": cmd_inventory,
        "next": cmd_next,
        "register-scripts": cmd_register_scripts,
        "review-short": cmd_review_short,
        "register-long": cmd_register_long,
        "enter": cmd_enter,
        "checkpoint": cmd_checkpoint,
        "invalidate": cmd_invalidate,
        "exit": cmd_exit,
        "push-checkpoint": cmd_push_checkpoint,
    }
    try:
        handlers[args.cmd](args)
    except (KeyError, OSError, RuntimeError, ValueError) as error:
        raise SystemExit(f"ERROR: {error}") from None


if __name__ == "__main__":
    main()
