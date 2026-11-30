---
name: autonomous-shorts-factory
description: Run one full quota-resilient cycle of the 60-story Short VOX Factory (check git, resume any unfinished IN_PROGRESS Short or extract 10 rated scripts keeping >= 8/10, log ENTRY trace, push checkpoints at every stage, publish/deliver, and log EXIT trace).
---

# Autonomous Shorts Factory Skill

Use this skill when asked to run the cloud Shorts factory on the 60 biographies in `Rijel hawla al rassoul/`.

## Step 1 — Pull, Inspect Next Action & Review Live Tool Inventory
```bash
git pull
python scripts/factory_cli.py next
```
- Notice `studio_inventory` in the output: it lists **all 9 technical capabilities, shared assets (textures/geo/fonts), layered CTA, CLI scripts, engine components, SFX/BGM, and visual references** automatically.
- **Story-First, Anti-Template, Anti-Slideshow**: Decide your artistic direction from the narration FIRST (`factory/VISUAL_HOOK_METHOD.md` for Shot 1 — NEVER a calm back-view walking shot or empty vista), then consult **`src/engine/docs/ENGINE_CAPABILITIES.md`** and **visually inspect `references/12-vox-pro-benchmark-muta.jpg` (plus relevant captures among the 12 files in `references/`)** ONLY to calibrate VOX PRO v2 visual density and finish quality — NEVER copy-paste an episode's layout or components, and NEVER ship a bare photo slideshow. Every Short MUST pass `ypp_audit.py --format short` (`>= 2` capability pillars, `>= 2` physical VOX transitions, `>= 10` SFX, lower-third `top >= 1380` captions, and `<ShortCta />` default). Never read old completed `factory/reports/*.md` just to discover tools.

## Step 1B — Inventing New Creative Components or Tools (Encouraged!)
If a scene deserves a new reusable effect or helper script:
1. Build it generically in `src/engine/vox/` (and export from `src/engine/index.ts`) or `scripts/` (with a clear 1-line docstring).
2. Document it following the exact template in `src/engine/docs/TOOLS_CATALOG.md`.
3. Save a lightweight JPEG capture (`<= 300 KB`) in `references/` and add a row to `references/INDEX.md`.
4. Push it immediately (`factory_cli.py push-checkpoint`) so `factory_cli.py next` exposes it to all future agents.

## Step 2 — Branch Strictly on the Returned Action
1. **`RESUME_SHORT`**:
   - Read `factory/reports/<short-id>.md`.
   - Never restart completed steps! Resume from `next_step` (e.g. if `ALIGNED` is checked, start directly at `ASSETS_READY`).
2. **`REGISTER_MANUAL_SCRIPTS`**:
   - The user pushed manual scripts into `factory/stories/NN/`. Preserve them untouched (`manual: true`), ensure valid `scripts.json`, run `factory_cli.py register-scripts --story NN --file factory/stories/NN/scripts.json`, push, and call `factory_cli.py next` again.
3. **`GENERATE_SCRIPTS`**:
   - Read `factory/SCRIPT_EXTRACTION_METHOD.md`, the narrative gold-standard references in `factory/references/` (**`khalid-muta-banner.txt`** and **`hudhayfa-ibn-mihsan-v2.txt`**), and the full biography `Rijel hawla al rassoul/NN - <Name>.txt`.
   - Generate distinct, source-faithful, cinematic vocalized Arabic Shorts with `[...]` Gemini TTS cues (NO flat Wikipedia/report framing like *«تروي السيرة / تنقل الكتب»*, NO spoken subscription CTAs inline — reserve pauses for `<ShortCta />`, and NO forced `visual_modes` in `scripts.json`).
   - Rate each `/10` honestly across the 5 rubric criteria.
   - Write `factory/stories/NN/scripts.json` (referencing each `script_file`), run `factory_cli.py register-scripts --story NN --file factory/stories/NN/scripts.json` (auto-keeps `>= 8/10`), and immediately push:
     ```bash
     python scripts/factory_cli.py push-checkpoint -m "scripts(NN): rated Shorts (filtered >= 8/10)"
     ```
   - Then run `python scripts/factory_cli.py next` to pick the first `TODO` Short.
4. **`START_SHORT`**:
   - Read `script_file` and `script_origin` returned directly by `factory_cli.py next`. Preserve `MANUAL` scripts untouched; if `AI_GENERATED` reads flat or contains an old spoken CTA inline, elevate it to the **`factory/references/khalid-muta-banner.txt`** & **`hudhayfa-ibn-mihsan-v2.txt`** benchmark before TTS.
   - Claim it immediately with an **ENTRY** trace and push **before** generating audio or assets:
     ```bash
     python scripts/factory_cli.py enter <short-id> --agent cloud-agent --note "Starting production"
     python scripts/factory_cli.py push-checkpoint -m "enter(<short-id>): claim Short"
     ```

## Step 3 — Produce & Push Checkpoints After Every Stage
Follow `.agents/skills/produce-vox-video/SKILL.md` and record + push checkpoints after each milestone so quota limits never lose progress:
- After TTS WAV generated → `checkpoint <id> --step TTS_DONE`
- After Whisper alignment + Arabic text check → `checkpoint <id> --step ALIGNED` + `push-checkpoint`
- After cinema shots / transparent cutouts verified, record the opening image's intended effect and the result of the standalone phone-size check from [`factory/VISUAL_HOOK_METHOD.md`](../../../factory/VISUAL_HOOK_METHOD.md) → `checkpoint <id> --step ASSETS_READY` + `push-checkpoint`
- After Remotion TSX created + `npm run typecheck` + `python scripts/ypp_audit.py ...` (`ypp_ok: true`) passes → `checkpoint <id> --step COMPOSED` + `push-checkpoint`
- After Remotion render → `checkpoint <id> --step RENDERED`
- After `master_audio.py` (`-14 LUFS`) → `checkpoint <id> --step MASTERED`
- After visual inspection and `verify_video.py --profile short --out <verification.json>` succeeds → `checkpoint <id> --step VERIFIED --verification <verification.json>`
- For scheduled production, use `upload_youtube.py --verification <verification.json> --schedule-after-verification --receipt <private-receipt.json>`. Once YouTube confirms the requested timestamp and privacy → `checkpoint <id> --step DELIVERED --receipt <private-receipt.json>`. Retry interrupted uploads with the same receipt and original inputs.

## Step 4 — Mandatory EXIT Trace & Final Push
```bash
python scripts/factory_cli.py exit <short-id> --status DONE --note "All checkpoints and delivery confirmed"
python scripts/factory_cli.py push-checkpoint -m "exit(<short-id>): DONE"
```
If blocked (missing API key / missing OAuth token), keep status `IN_PROGRESS` (or `BLOCKED` if unrecoverable) with a clear checkpoint note and push everything done so far so the next agent finishes effortlessly.
