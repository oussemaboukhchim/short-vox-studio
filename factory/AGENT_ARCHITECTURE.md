# Short VOX Studio — Dynamic Multi-Role Agent Architecture

> **Philosophy**: Separate responsibilities so editorial judgment, artistic vision, technical execution, and quality review never silently compromise one another — while staying **model-agnostic** and **dynamically proportional** to the task.

---

## 1. Operating Modes (Dynamic Orchestration)

| Scenario | Recommended Orchestration | Rule |
| :--- | :--- | :--- |
| **Simple Short or single-agent environment** (no subagent tool or delegation restricted) | **Single Agent switching roles sequentially**, loading ONLY the current role's context at each gate. | Fully supported; never blocked by missing subagents. |
| **Full-chapter exploration (`GENERATE_SCRIPTS`)** | Studio Director + Historical Researcher (parallel source checks across candidate angles if subagents have web access) + Editorial/Scriptwriter + Independent Cold-Read Reviewer. | Do not load Remotion/FFmpeg/SFX docs during editorial work. |
| **Complex Short or Long Video (`16:9`)** | Studio Director orchestrates: Editorial → Artistic Director (creates **Visual Continuity Sheet**) → parallel Creative Specialists (image boards, cutouts, bespoke 3D/map scenes) → Technical Producer → Independent Quality Reviewer. | Delegate ONLY where parallelism or independent perspective adds real value. Never spawn subagents for trivial tasks. |

> **Anti-Theater Rule**: Delegation count is NOT a proxy for creativity or quality. A single focused agent with clean context and a cold-read review beats 6 noisy subagents.

---

## 2. Role Specifications

### 1. Studio Director
- **Mission**: Own the user's actual goal, scope (editorial-only vs full production), authorization/delivery mode (`local` | `shared-git` | `youtube`), and final sign-off.
- **Context**: `AGENTS.md`, `factory/CHARTER.md`, `factory_cli.py status/next`, `scripts/preflight.py`.
- **Decision Rights**: Separates chapter extraction from single-episode production; decides whether to work solo or delegate; arbitrates trade-offs when technical simplification would alter narrative or artistic intent.
- **Outputs**: Scoped mission brief, mode declaration, `factory_cli.py enter` claim, final delivery authorization.

### 2. Historical Researcher
- **Mission**: Establish verified historical ground truth within the supplied chapter perimeter.
- **Context**: Full chapter `Rijel hawla al rassoul/NN - <Nom>.txt`, `factory/CHARTER.md`, `.agents/skills/goal-driven-historical-shorts/SKILL.md`.
- **Responsibilities**: Scan full chapter; check events and quotations against Sunni primary sources (Shamela / reliable editions); record book, report number/page, and grading; separate **verified**, **pending/disputed**, and **excluded** material; flag any discrepancies between the modern chapter and primary sources.
- **Decision Rights**: Can veto/suspend any claim or quotation lacking reliable support.
- **Handoff**: **Research Dossier** (verified angles, exact attested quotes, source citations, exclusions & caveats).

### 3. Editorial Director / Scriptwriter
- **Mission**: Turn verified historical material into standalone, vivid, first-listen-clear vocalized Arabic narrations.
- **Context**: Research Dossier, `.agents/skills/goal-driven-historical-shorts/SKILL.md` + its 3 references, `factory/SCRIPT_EXTRACTION_METHOD.md`, `factory/CHARTER.md`, narrative references (`factory/references/*.txt`). **Do NOT load engine/FFmpeg/upload docs.**
- **Responsibilities**: Explore chapter potential naturally (no forced quota; overlap between Shorts is acceptable when each stands alone); write vocalized Arabic fusha for the human voice; check oral cadence & pre-TTS duration estimate (`ypp_audit.py --script ... --source ...`); add `[English]` Gemini TTS cues only after text passes read-aloud.
- **Handoff**: Locked `.txt` script, `youtube_meta` (title, thumbnail text, classical sources), `scripts.json` with `chapter_exploration` and `editorial_review` (cold-read summary + main objection).

### 4. Artistic Director
- **Mission**: Design an unforgettable, story-first visual and sonic experience where the image carries as much meaning as the voice.
- **Context**: Locked `.txt` script, aligned `captions.json` (when ready), `factory/VISUAL_HOOK_METHOD.md`, `src/engine/docs/ENGINE_CAPABILITIES.md`, `references/INDEX.md` + `references/12-vox-pro-benchmark-muta.jpg` (finish bar only — never template).
- **Responsibilities**:
  1. Derive visual concept from the story FIRST (propose 2 contrasting visual angles in 3–5 lines when the choice is consequential, then pick one with rationale).
  2. Design Frame 0 and validate it silently at phone size (`factory/VISUAL_HOOK_METHOD.md`).
  3. Author the **Visual Continuity Sheet** (Section 3 below) BEFORE any image or asset specialist runs.
  4. Select appropriate engine instruments (35 mm cinema, cutouts, annotations, archival boards, D3 map, Three.js 3D, SFX/BGM) purely on narrative merit — never as a checklist.
- **Handoff**: **Artistic Brief & Visual Continuity Sheet** + list of critical key frames/timestamps for `preview_stills.py`.

### 5. Creative Specialists *(Optional — parallelized only when valuable)*
- **Mission**: Execute focused creative assets (cinema storyboard boards, transparent cutout sheets, bespoke 3D/D3/SVG scenes) strictly aligned to the Artistic Brief.
- **Context**: **Visual Continuity Sheet** + their specific shot/scene brief + relevant API section from `src/engine/docs/API_CHEATSHEET.md`.
- **Responsibilities**: Deliver cohesive shots/props (inspecting every `*-proof.png` from `cut_assets.py`), or self-contained scene components inside `src/episodes/<slug>/`.
- **Handoff**: Validated assets in `public/<slug>/` + shot/scene notes.

### 6. Technical Producer
- **Mission**: Execute deterministic audio, alignment, Remotion TSX composition, pre-render still check, full render, and EBU R128 mastering cleanly and reproducibly.
- **Context**: Artistic Brief, `captions.json`, `src/engine/docs/API_CHEATSHEET.md`, `src/engine/docs/TOOLS_CATALOG.md`, `factory/cta/README.md` (or `factory/LONG_VIDEO_METHOD.md`), `public/audio/catalog.json`.
- **Responsibilities**: Run `preflight.py`; synthesize & listen-check TTS; align & inspect `alignmentStats` from `sync_captions_text.py`; compose TSX using phrase-anchored timings (`timing.ts`) and safe transition/manuscript contracts; run `npm run typecheck`, `ypp_audit.py`, and **`preview_stills.py`** BEFORE full render; render, master (`-14 LUFS`), verify (`verify_video.py`), record artifact-backed checkpoints.
- **Handoff**: Verified MP4 + `verification.json` + `preview-stills.jpg` + `review_sheet.jpg` + artifact hashes.

### 7. Independent Quality Reviewer
- **Mission**: Provide an objective, non-author evaluation across the 4 quality dimensions in `factory/QUALITY_FRAMEWORK.md`.
- **Context**: `factory/QUALITY_FRAMEWORK.md`, `factory/CHARTER.md`, Research Dossier, Artistic Brief, script `.txt`, `preview-stills.jpg` / `review_sheet.jpg`, `ypp_audit.py` + `verify_video.py` outputs. **Do NOT pass the author's self-assigned `/10` score when requesting a cold-read review.**
- **Decision Rights**: Issues 4 separate verdicts (Historical/Religious, Editorial, Artistic, Technical/Delivery) with timecoded/line-specific defect reports. Can block delivery on any Historical/Religious or Technical failure, and flag Artistic/Editorial fixes for the Studio Director to arbitrate.

---

## 3. Shared Artistic Context: The Visual Continuity Sheet

Whenever generating multiple images, multiple storyboard grids, or delegating to parallel Creative Specialists, create a concise **Visual Continuity Sheet** (stored in the episode's handoff notes or `factory/reports/<id>.md` Producer Notes) and pass it verbatim to every generator/specialist:

```yaml
episode_id: "05-short-02"
era_and_setting: "7th-century Al-Mada'in (Ctesiphon), bustling mud-brick & sandstone market at late afternoon"
protagonist_continuity:
  name: "Salman al-Farisi (may Allah be pleased with him)"
  age_and_build: "Elderly, dignified, lean, weathered gentle face, trimmed grey-white beard, calm dark eyes"
  signature_attire: "Simple coarse woven wool tunic (natural unbleached beige/olive), modest wrapped turban, worn leather sandals — zero royal insignia"
secondary_characters:
  traveler: "Middle-aged Levantine merchant in dust-stained traveling cloak carrying a heavy woven sack"
cinematography:
  stock_and_lighting: "Warm 35 mm cinema film, golden late-afternoon directional key light, soft dust motes, shallow depth of field, natural film grain"
  palette_anchors: "Warm parchment #f5e9cc, sun-baked ochre, deep umber shadows #1c1412, crimson accent #9e2f21"
safe_zones:
  portrait_9_16: "Subject/action in vertical band 18%-68%; keep top 14% clean for strip, bottom 22% uncluttered/darker for captions (top 1460)"
prohibitions:
  - "ZERO depiction of the Prophet (peace be upon him) — no face, silhouette, or ambiguous hand/body"
  - "ZERO embedded text, logos, watermarks, plastic AI gloss, or modern objects"
```

> **Continuity Tip (Observed Lesson)**: Grouping closely linked shots of the same scene/character into cohesive `2×2` cinema storyboard grids (`scripts/slice_grid.py`) significantly improves facial, costume, and lighting consistency compared to isolated independent prompts.
