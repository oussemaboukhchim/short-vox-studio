"""Autonomous Shorts Factory coordinator CLI (crash-safe / quota-resilient).

Manages:
  - factory/state.json    (machine-readable state across all 60 stories & their Shorts)
  - factory/LEDGER.md     (chronological ENTRY / EXIT trace log with report links)
  - factory/reports/*.md  (per-Short checkpoint reports for seamless agent handoff)

Commands:
  python scripts/factory_cli.py init-stories
  python scripts/factory_cli.py status
  python scripts/factory_cli.py next
  python scripts/factory_cli.py register-scripts --story 01 --file factory/stories/01/scripts.json
  python scripts/factory_cli.py enter 01-short-01 --agent cloud-agent
  python scripts/factory_cli.py checkpoint 01-short-01 --step TTS --note "Generated Mako WAV (72.4s)"
  python scripts/factory_cli.py exit 01-short-01 --status DONE --delivery "https://youtu.be/..." --note "Mastered -14 LUFS"
  python scripts/factory_cli.py push-checkpoint -m "checkpoint(01-short-01): TTS + Whisper aligned"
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

from verify_video import file_sha256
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

MIN_SCORE = 8.0
SHORT_WRITING_SKILL = ".agents/skills/goal-driven-historical-shorts/SKILL.md"


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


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
            "> Every agent MUST log an **ENTRY** row before starting work (and `git push`), "
            "push checkpoints after each major step, and log an **EXIT** row when finished.\n"
            "> If a row has an **ENTRY** without a matching **EXIT**, the next agent MUST resume that Short from its report.\n\n"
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
    raise SystemExit(f"ERROR: Short '{short_id}' not found in factory/state.json")


def render_report(story: dict, short: dict) -> str:
    done_steps = set(short.get("completed_steps", []))
    lines = [
        f"# Production Report — `{short['id']}`",
        "",
        f"- **Story**: `{story['id']}` — {story['title']} (`{story['source_file']}`)",
        f"- **Short Title**: {short.get('title', '')}",
        f"- **Score**: `{short.get('score', 'manual')}/10` (Origin: `{short.get('origin', 'AI_GENERATED')}`)",
        f"- **Status**: `{short['status']}`",
        f"- **Current / Last Agent**: `{short.get('agent') or 'unassigned'}`",
        f"- **Entered (UTC)**: `{short.get('started_at') or '-'}`",
        f"- **Exited (UTC)**: `{short.get('finished_at') or '-'}`",
        f"- **Delivery / YouTube**: {short.get('delivery') or '_pending_'}",
        f"- **Verified (UTC)**: `{short.get('verification', {}).get('verified_at', '-')}`",
        f"- **YouTube scheduled (UTC)**: `{short.get('delivery_proof', {}).get('publish_at') or '-'}`",
        "",
        "## Checkpoints (Resume from the first unchecked item)",
        "",
    ]
    for step in STEPS:
        mark = "x" if step in done_steps else " "
        lines.append(f"- [{mark}] `{step}`")
    lines.extend(["", "## Activity Log", ""])
    for ev in short.get("log", []):
        lines.append(f"- `{ev['at']}` — **{ev['type']}** (`{ev.get('step', '-')}`): {ev.get('note', '')}")
    lines.append("")
    return "\n".join(lines)


def write_report(story: dict, short: dict) -> str:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    path = REPORTS_DIR / f"{short['id']}.md"
    path.write_text(render_report(story, short), encoding="utf-8")
    return f"reports/{short['id']}.md"


def next_step_for(short: dict) -> str:
    done = set(short.get("completed_steps", []))
    for s in STEPS:
        if s not in done:
            return s
    return "EXIT_READY"


def cmd_init_stories(_args: argparse.Namespace) -> None:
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
    counts = {"DONE": 0, "IN_PROGRESS": 0, "TODO": 0, "SKIPPED": 0, "BLOCKED": 0}
    stories_ready = 0
    in_prog = []
    for st in state.get("stories", []):
        if st.get("scripts_status") == "READY":
            stories_ready += 1
        for sh in st.get("shorts", []):
            counts[sh["status"]] = counts.get(sh["status"], 0) + 1
            if sh["status"] == "IN_PROGRESS":
                in_prog.append({"short_id": sh["id"], "last_step": sh.get("last_step"), "next_step": next_step_for(sh)})
    print(json.dumps({
        "stories_total": len(state.get("stories", [])),
        "stories_with_scripts": stories_ready,
        "shorts": counts,
        "active_in_progress": in_prog,
    }, ensure_ascii=False, indent=2))


def detect_unregistered_manual_scripts(story: dict) -> Path | None:
    sid = story["id"]
    candidates = [
        STORY_SCRIPTS_DIR / sid / "scripts.json",
        STORY_SCRIPTS_DIR / sid / "scripts.md",
    ]
    for c in candidates:
        if c.exists():
            return c
    return None


def collect_studio_inventory() -> dict:
    """Auto-scan all CLI scripts, cataloged engine components, SFX/BGM, and visual references."""
    cli_tools = {}
    scripts_dir = ROOT / "scripts"
    if scripts_dir.exists():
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
    if TOOLS_CATALOG_PATH.exists():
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
    if AUDIO_CATALOG_PATH.exists():
        cat = json.loads(AUDIO_CATALOG_PATH.read_text(encoding="utf-8"))
        audio["sfx_events"] = sorted(cat.get("sfx", {}).get("events", {}).keys())
        audio["bgm_tracks"] = [b["id"] for b in cat.get("bgm", [])]

    refs = []
    if REFERENCES_DIR.exists():
        for ext in ("*.jpg", "*.jpeg", "*.png"):
            for p in sorted(REFERENCES_DIR.glob(ext)):
                refs.append(f"references/{p.name}")

    shared_assets = {}
    for bucket, rel in (("textures", "public/textures"), ("geo", "public/geo"), ("fonts", "public/fonts")):
        d = ROOT / rel
        if d.exists():
            shared_assets[bucket] = [f"{rel}/{p.name}" for p in sorted(d.iterdir()) if p.is_file() and not p.name.startswith("LICENSE")]

    narrative_refs = []
    nref_dir = FACTORY_DIR / "references"
    if nref_dir.exists():
        narrative_refs = [f"factory/references/{p.name}" for p in sorted(nref_dir.glob("*.txt"))]

    return {
        "capabilities_doc": "src/engine/docs/ENGINE_CAPABILITIES.md",
        "catalog_doc": "src/engine/docs/TOOLS_CATALOG.md",
        "visual_hook_doc": "factory/VISUAL_HOOK_METHOD.md",
        "cta_doc": "factory/cta/README.md",
        "references_index": "references/INDEX.md",
        "capabilities_summary": [
            "1. 35mm Cinema Shots (slice_grid.py, CinemaStage, Ken Burns, rackFocus, shake, overlayStrength, GoldenDustMotes)",
            "2. Transparent Cutout Props (cut_assets.py --bg-remove auto|green|white, VoxStickerProp #stickerTorn)",
            "3. Three.js 3D Spatial Graphics (VoxThreeStage, three, @remotion/three, @react-three/fiber, --gl=swangle)",
            "4. Real D3/TopoJSON Maps & Vector Data (d3-geo, world-atlas, public/geo/hijaz-map.json, collage/map, PathReveal, collage/data)",
            "5. Graphic Arabic Typography (ArabicText offline Amiri/Plex, VoxProStrip, #markerEdge multiply highlight, voxbold, VoxCaptions tactile)",
            "6. VOX PRO v2 Organic Tactile Style (VoxProStage 6fps SVG boil: #tornFibre, #stickerTorn, #markerEdge, #pencil, #crayon, #warp, #duoRed + FilmLook)",
            "7. 12fps Motion, Camera & Physical Transitions (POP/STAMP/SLAP, spring, VoxCamera, BezierTraveler/CauseRibbon/SplitMergeGroup, CutCamera/SlantedSheet/InkBlackout/TileMosaic/WhipBoard)",
            "8. Broadcast Sound Design (Gemini Mako TTS, Whisper+sync_captions_text, 4 ducked BGM beds, 60 SFX across 22 events, -14 LUFS mastering)",
            "9. Layered Modular CTA & Quality Gates (ShortCta.tsx + cta-sources.zip, ypp_audit.py, review_sheet.py, verify_video.py)",
        ],
        "shared_assets": shared_assets,
        "narrative_references": narrative_refs,
        "visual_references": sorted(refs),
        "engine_components": components,
        "cli_tools": cli_tools,
        "audio": audio,
        "visual_benchmark": "references/12-vox-pro-benchmark-muta.jpg",
        "artistic_workflow": (
            "STORY-FIRST, ANTI-TEMPLATE, ANTI-SLIDESHOW: After locking the narration, decide your artistic direction "
            "from the story FIRST (opening shot must be a 0.3s scroll-stopper per factory/VISUAL_HOOK_METHOD.md — "
            "NEVER a calm back-view or empty landscape). Then read src/engine/docs/ENGINE_CAPABILITIES.md AND visually "
            "inspect references/12-vox-pro-benchmark-muta.jpg (plus relevant captures among all 12 references/*.jpg) "
            "ONLY as a finish-quality and visual-density benchmark — NEVER copy-paste any episode's layout or components. "
            "Every Short must freely combine >= 2 capability pillars (transparent props, pencil annotations, 3D/D3 map, "
            "or full-bleed Mode-B archival board), >= 2 physical VOX transitions, >= 12 SFX, lower-third captions "
            "(top 1420..1480), and default layered <ShortCta />."
        ),
        "creative_rule": (
            "You may invent new reusable components in src/engine/ or scripts in scripts/. "
            "Always export them, document them in src/engine/docs/TOOLS_CATALOG.md, "
            "add a lightweight JPEG capture (<=300KB) in references/ + references/INDEX.md, and push."
        ),
    }


def cmd_inventory(_args: argparse.Namespace) -> None:
    print(json.dumps(collect_studio_inventory(), ensure_ascii=False, indent=2))


def cmd_next(_args: argparse.Namespace) -> None:
    state = load_state()
    inv = collect_studio_inventory()

    # Priority 1: Any Short currently IN_PROGRESS (previous agent stopped before EXIT trace!)
    for st in state.get("stories", []):
        for sh in st.get("shorts", []):
            if sh["status"] == "IN_PROGRESS":
                print(json.dumps({
                    "action": "RESUME_SHORT",
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "short_id": sh["id"],
                    "short_title": sh.get("title"),
                    "report": f"factory/reports/{sh['id']}.md",
                    "completed_steps": sh.get("completed_steps", []),
                    "next_step": next_step_for(sh),
                    "script_writing_skill": SHORT_WRITING_SKILL,
                    "instruction": (
                        f"Previous agent did NOT finish '{sh['id']}'. Read factory/reports/{sh['id']}.md "
                        f"and resume from '{next_step_for(sh)}'. Review the undelivered script against "
                        f"{SHORT_WRITING_SKILL} and factory/SCRIPT_EXTRACTION_METHOD.md before continuing. "
                        "Preserve manual and previously approved scripts."
                    ),
                    "studio_inventory": inv,
                }, ensure_ascii=False, indent=2))
                return

    # Priority 2: First TODO Short in stories that already have scripts
    for st in state.get("stories", []):
        for sh in st.get("shorts", []):
            if sh["status"] == "TODO":
                scripts_file_rel = st.get("scripts_file")
                script_file_rel = None
                if scripts_file_rel:
                    sp = ROOT / scripts_file_rel
                    if sp.exists():
                        try:
                            sdata = json.loads(sp.read_text(encoding="utf-8"))
                            for item in sdata.get("shorts", []):
                                if item.get("id") == sh["id"]:
                                    script_file_rel = item.get("script_file")
                                    break
                        except Exception:
                            script_file_rel = None
                if not script_file_rel:
                    candidate = STORY_SCRIPTS_DIR / st["id"] / f"{sh['id']}.txt"
                    if candidate.exists():
                        script_file_rel = str(candidate.relative_to(ROOT)).replace("\\", "/")
                origin = sh.get("origin", "AI_GENERATED")
                print(json.dumps({
                    "action": "START_SHORT",
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "source_file": st["source_file"],
                    "scripts_file": scripts_file_rel,
                    "script_file": script_file_rel,
                    "script_origin": origin,
                    "script_writing_skill": SHORT_WRITING_SKILL,
                    "script_method_doc": "factory/SCRIPT_EXTRACTION_METHOD.md",
                    "narrative_benchmarks": [
                        "factory/references/khalid-muta-banner.txt",
                        "factory/references/hudhayfa-ibn-mihsan-v2.txt",
                    ],
                    "short_id": sh["id"],
                    "short_title": sh.get("title"),
                    "score": sh.get("score"),
                    "instruction": (
                        f"Read script '{script_file_rel or scripts_file_rel}' (origin={origin}; keep untouched if MANUAL, "
                        "or review it for story completeness, YouTube reach and fidelity under "
                        f"{SHORT_WRITING_SKILL} and factory/SCRIPT_EXTRACTION_METHOD.md before TTS if AI_GENERATED). "
                        "Preserve previously approved text. "
                        f"Run: python scripts/factory_cli.py enter {sh['id']} --agent <your-agent-id> and push immediately before producing the Short."
                    ),
                    "studio_inventory": inv,
                }, ensure_ascii=False, indent=2))
                return

    # Priority 3: Next story with PENDING scripts (check if user dropped manual scripts first!)
    for st in state.get("stories", []):
        if st.get("scripts_status") != "READY":
            manual_file = detect_unregistered_manual_scripts(st)
            if manual_file:
                print(json.dumps({
                    "action": "REGISTER_MANUAL_SCRIPTS",
                    "story_id": st["id"],
                    "story_title": st["title"],
                    "manual_file": str(manual_file.relative_to(ROOT)).replace("\\", "/"),
                    "instruction": (
                        f"Manual scripts detected at {manual_file.name}. Convert to scripts.json if .md "
                        f"(marking manual: true) and run: python scripts/factory_cli.py register-scripts --story {st['id']} --file factory/stories/{st['id']}/scripts.json"
                    ),
                    "studio_inventory": inv,
                }, ensure_ascii=False, indent=2))
                return

            print(json.dumps({
                "action": "GENERATE_SCRIPTS",
                "story_id": st["id"],
                "story_title": st["title"],
                "source_file": st["source_file"],
                "output_scripts_file": f"factory/stories/{st['id']}/scripts.json",
                "script_writing_skill": SHORT_WRITING_SKILL,
                "min_score": state.get("min_score", MIN_SCORE),
                "instruction": (
                    f"Apply {SHORT_WRITING_SKILL} and its references to the full chapter '{st['source_file']}'. "
                    "Use factory/SCRIPT_EXTRACTION_METHOD.md for the studio format. Write the verified stories "
                    "in vocalized Arabic (up to 10), rate each /10 and record editorial_pass, "
                    f"then save to factory/stories/{st['id']}/scripts.json "
                    f"then run: python scripts/factory_cli.py register-scripts --story {st['id']} --file factory/stories/{st['id']}/scripts.json "
                    f"and git push."
                ),
                "studio_inventory": inv,
            }, ensure_ascii=False, indent=2))
            return

    print(json.dumps({"action": "ALL_DONE", "message": "All 60 stories and eligible Shorts are completed!", "studio_inventory": inv}, ensure_ascii=False, indent=2))


def cmd_register_scripts(args: argparse.Namespace) -> None:
    state = load_state()
    story = find_story(state, args.story)
    src_path = Path(args.file)
    data = json.loads(src_path.read_text(encoding="utf-8"))
    items = data.get("shorts", data if isinstance(data, list) else [])
    if not items:
        raise SystemExit("ERROR: scripts JSON contains no shorts")

    min_score = float(state.get("min_score", MIN_SCORE))
    existing_by_id = {sh["id"]: sh for sh in story.get("shorts", [])}
    is_manual = bool(data.get("manual", False)) if isinstance(data, dict) else False

    registered = []
    selected = 0
    skipped = 0
    for idx, raw in enumerate(items, start=1):
        short_id = raw.get("id") or f"{story['id']}-short-{idx:02d}"
        if short_id in existing_by_id:
            registered.append(existing_by_id[short_id])
            continue
        manual_item = is_manual or bool(raw.get("manual", False))
        score = float(raw.get("score", 10.0 if manual_item else 0.0))
        # Older script files predate the editorial review field.
        editorial_pass = raw.get("editorial_pass", True)
        if not isinstance(editorial_pass, bool):
            raise SystemExit(f"ERROR: {short_id} editorial_pass must be a JSON boolean")
        keep = manual_item or (editorial_pass and score >= min_score)
        status = "TODO" if keep else "SKIPPED"
        if keep:
            selected += 1
        else:
            skipped += 1
        registered.append({
            "id": short_id,
            "title": raw.get("title", f"Short {idx:02d}"),
            "score": score,
            "origin": "MANUAL" if manual_item else "AI_GENERATED",
            "status": status,
            "agent": None,
            "started_at": None,
            "finished_at": None,
            "delivery": None,
            "completed_steps": ["SCRIPT_READY"] if keep else [],
            "last_step": "SCRIPT_READY" if keep else None,
            "log": [],
        })

    registered_ids = {r["id"] for r in registered}
    for sid_old, old_sh in existing_by_id.items():
        if sid_old not in registered_ids and old_sh.get("status") == "DONE":
            registered.append(old_sh)

    story["shorts"] = registered
    story["scripts_status"] = "READY"
    story["scripts_source"] = "MANUAL" if is_manual else "AI_GENERATED"
    try:
        story["scripts_file"] = str(src_path.resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        story["scripts_file"] = str(src_path).replace("\\", "/")

    save_state(state)
    print(json.dumps({
        "story_id": story["id"],
        "total_scripts": len(registered),
        "selected_todo": selected,
        "skipped_below_threshold": skipped,
        "min_score": min_score,
    }, indent=2))


def cmd_enter(args: argparse.Namespace) -> None:
    state = load_state()
    if not args.force:
        for st in state.get("stories", []):
            for sh in st.get("shorts", []):
                if sh["status"] == "IN_PROGRESS" and sh["id"] != args.short_id:
                    raise SystemExit(
                        f"ERROR: '{sh['id']}' is already IN_PROGRESS! Resume it first (see `factory_cli.py next`) or pass --force."
                    )

    story, short = find_short(state, args.short_id)
    if short["status"] == "DONE":
        raise SystemExit(f"ERROR: '{short['id']}' is already DONE.")

    short["status"] = "IN_PROGRESS"
    short["agent"] = args.agent
    if not short.get("started_at"):
        short["started_at"] = utc_now()
    note = args.note or "Entered work on Short"
    short.setdefault("log", []).append({"at": utc_now(), "type": "ENTRY", "step": next_step_for(short), "note": note})

    report_rel = write_report(story, short)
    save_state(state)
    append_ledger("ENTRY", short["id"], args.agent, f"IN_PROGRESS ({next_step_for(short)})", report_rel, note)
    print(f"ENTRY recorded for {short['id']} -> factory/{report_rel}")
    print("NEXT: Commit and push immediately so other agents see this Short is claimed.")


def cmd_checkpoint(args: argparse.Namespace) -> None:
    if args.step not in STEPS:
        raise SystemExit(f"ERROR: Unknown step '{args.step}'. Choose from: {', '.join(STEPS)}")
    state = load_state()
    story, short = find_short(state, args.short_id)
    if short["status"] == "DONE":
        raise SystemExit(f"ERROR: '{short['id']}' is already DONE.")
    if args.step == "VERIFIED":
        if not args.verification:
            raise SystemExit("ERROR: VERIFIED requires --verification from verify_video.py.")
        report = json.loads(args.verification.read_text(encoding="utf-8"))
        digest = report.get("sha256", "")
        if report.get("ok") is not True or report.get("profile") != "short" or not re.fullmatch(r"[0-9a-f]{64}", digest):
            raise SystemExit("ERROR: Expected a successful final Short verification report.")
        read_timestamp(report.get("verified_at"))
        proof = {"sha256": digest, "verified_at": report["verified_at"]}
        if short.get("delivery_proof") and proof != short.get("verification"):
            raise SystemExit("ERROR: Cannot change the verified file after delivery.")
        short["verification"] = proof
    if args.step == "DELIVERED":
        verification = short.get("verification")
        if not verification or "VERIFIED" not in short.get("completed_steps", []):
            raise SystemExit("ERROR: Finish VERIFIED before DELIVERED.")
        if args.receipt:
            receipt = json.loads(args.receipt.read_text(encoding="utf-8"))
            proof = confirmed_delivery(receipt)
            if (proof["video_sha256"] != verification["sha256"] or receipt.get("profile") != "short"
                    or read_timestamp(receipt.get("verified_at")) != read_timestamp(verification["verified_at"])):
                raise SystemExit("ERROR: Receipt does not match the verified Short.")
            proof["kind"] = "youtube"
            delivery = proof["url"]
        elif args.local_delivery:
            if file_sha256(args.local_delivery) != verification["sha256"]:
                raise SystemExit("ERROR: Local delivery does not match the verified Short.")
            delivery = str(args.local_delivery)
            proof = {"kind": "local", "video_sha256": verification["sha256"]}
        else:
            raise SystemExit("ERROR: DELIVERED requires --receipt, or --local-delivery for a local-only delivery.")
        if short.get("delivery_proof") and short["delivery_proof"] != proof:
            raise SystemExit("ERROR: A different delivery is already recorded.")
        short["delivery_proof"] = proof
        short["delivery"] = delivery
    done = short.setdefault("completed_steps", [])
    if args.step not in done:
        done.append(args.step)
    short["last_step"] = args.step
    if args.agent:
        short["agent"] = args.agent
    short.setdefault("log", []).append({"at": utc_now(), "type": "CHECKPOINT", "step": args.step, "note": args.note or ""})

    report_rel = write_report(story, short)
    save_state(state)
    print(f"CHECKPOINT {args.step} saved for {short['id']} (next: {next_step_for(short)}) -> factory/{report_rel}")


def cmd_exit(args: argparse.Namespace) -> None:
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
            raise SystemExit(f"ERROR: DONE requires all checkpoints and delivery evidence. Missing: {', '.join(missing) or 'delivery evidence'}.")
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


def cmd_push_checkpoint(args: argparse.Namespace) -> None:
    subprocess.run(["git", "add", "factory", "src", "public", "references", "scripts"], cwd=ROOT, check=False)
    diff = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=ROOT)
    if diff.returncode == 0:
        print("Nothing new staged to commit.")
        return
    subprocess.run(["git", "commit", "-m", args.message], cwd=ROOT, check=True)
    remotes = subprocess.check_output(["git", "remote"], cwd=ROOT, text=True).strip()
    if remotes:
        subprocess.run(["git", "push"], cwd=ROOT, check=True)
        print("Committed and pushed checkpoint to remote.")
    else:
        print("Committed locally (no git remote configured yet).")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("init-stories", help="Sync all 60 source stories into factory/state.json")
    sub.add_parser("status", help="Show overall factory progress")
    sub.add_parser("inventory", help="Print live inventory of all CLI tools, engine components, SFX/BGM, and references")
    sub.add_parser("next", help="Determine the exact next action AND print the live studio inventory")

    p_reg = sub.add_parser("register-scripts", help="Register manual or rated scripts (score and editorial review determine selection)")
    p_reg.add_argument("--story", required=True, help="Story number, e.g. 01")
    p_reg.add_argument("--file", required=True, help="Path to scripts.json")

    p_ent = sub.add_parser("enter", help="Write mandatory ENTRY trace and claim a Short")
    p_ent.add_argument("short_id")
    p_ent.add_argument("--agent", default="cloud-agent")
    p_ent.add_argument("--note", default="")
    p_ent.add_argument("--force", action="store_true")

    p_cp = sub.add_parser("checkpoint", help="Record a completed pipeline checkpoint for crash/quota recovery")
    p_cp.add_argument("short_id")
    p_cp.add_argument("--step", required=True, choices=STEPS)
    p_cp.add_argument("--agent", default=None)
    p_cp.add_argument("--note", default="")
    p_cp.add_argument("--verification", type=Path, help="Successful verify_video.py report, required for VERIFIED")
    delivery = p_cp.add_mutually_exclusive_group()
    delivery.add_argument("--receipt", type=Path, help="Confirmed YouTube receipt, required for YouTube DELIVERED")
    delivery.add_argument("--local-delivery", type=Path, help="Explicit local-only delivery of the verified MP4")

    p_ex = sub.add_parser("exit", help="Write mandatory EXIT trace when a Short is finished or blocked")
    p_ex.add_argument("short_id")
    p_ex.add_argument("--status", choices=["DONE", "BLOCKED"], default="DONE")
    p_ex.add_argument("--agent", default=None)
    p_ex.add_argument("--delivery", default=None, help="YouTube URL, GitHub Release URL, or delivery path")
    p_ex.add_argument("--note", default="")

    p_push = sub.add_parser("push-checkpoint", help="Stage safe factory/src/public files, commit, and git push")
    p_push.add_argument("-m", "--message", required=True)

    args = ap.parse_args()
    handlers = {
        "init-stories": cmd_init_stories,
        "status": cmd_status,
        "inventory": cmd_inventory,
        "next": cmd_next,
        "register-scripts": cmd_register_scripts,
        "enter": cmd_enter,
        "checkpoint": cmd_checkpoint,
        "exit": cmd_exit,
        "push-checkpoint": cmd_push_checkpoint,
    }
    try:
        handlers[args.cmd](args)
    except (KeyError, OSError, ValueError) as error:
        raise SystemExit(f"ERROR: {error}") from None


if __name__ == "__main__":
    main()
