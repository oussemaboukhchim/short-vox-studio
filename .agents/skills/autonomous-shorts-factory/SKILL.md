---
name: autonomous-shorts-factory
description: Run one quota-resilient cycle of the 60-story Short VOX Factory (preflight check, state consistency check, resume any unfinished IN_PROGRESS production or explore a chapter with the Goal-Driven writing skill, claim with explicit mode, record artifact-backed checkpoints, verify across all 4 quality dimensions, and log EXIT trace).
---

# Autonomous Shorts Factory Skill

Use this skill when running a structured factory production cycle on the 60 biographies in `Rijel hawla al rassoul/`.

> **Mode & Authorization First**: Confirm the authorized execution mode before any remote sync or upload:
> - `local` *(default safe mode)* — no remote `git push`, no YouTube upload.
> - `shared-git` — authorized scoped commits and remote push (`--push`).
> - `youtube` — authorized YouTube Data API upload with private receipt outside Git (`out/`).

---

For autonomous 15–45 minute documentaries, use `factory/DOCUMENTARY_METHOD.md` and `next --format long` instead of this Short editorial flow. Never claim a long item during a Short schedule.

## Step 1 — Preflight, Sync (If Authorized) & Query Next Action
```bash
python scripts/preflight.py
python scripts/factory_cli.py doctor
python scripts/factory_cli.py next --format short
```
- Run `git pull` first ONLY when working in `shared-git` or `youtube` mode with remote sync authorized.
- `factory_cli.py next --format short` uses **progressive disclosure**: it returns ONLY the context documents and tools needed for the returned `action` and `next_step`. Query `python scripts/factory_cli.py inventory --section <editorial|capabilities|components|audio|cli|references>` on demand when transitioning phases.

---

## Step 2 — Branch Strictly on the Returned Action

1. **`RESUME_SHORT`**:
   - Read `factory/reports/<short-id>.md` and inspect `artifact_status` (`present`, `missing`, `drifted`, `cta_ready`) returned by `next`.
   - Restore or regenerate any missing/drifted local media before continuing.
   - Resume from `next_step` (never restart valid completed steps). If an AI-generated script needs revision, run `python scripts/factory_cli.py invalidate <short-id> --from SCRIPT_READY --reason "..."` so downstream steps are cleanly re-evaluated.
2. **`REGISTER_MANUAL_SCRIPTS` / `REGISTER_SCRIPTS`**:
   - Preserve `manual: true` scripts untouched. Validate manifest format against `factory/SCRIPT_EXTRACTION_METHOD.md` and run `python scripts/factory_cli.py register-scripts --story NN --file factory/stories/NN/scripts.json`.
3. **`GENERATE_SCRIPTS`**:
   - Load ONLY editorial context: [Goal-Driven Writing Skill](../goal-driven-historical-shorts/SKILL.md) (+ all its references, especially the detailed Hudhayfa narrative analysis), `factory/CHARTER.md`, `factory/SCRIPT_EXTRACTION_METHOD.md`, and the complete chapter `source_file`.
   - Explore the full narrative potential of the chapter (no forced quota; up to 10 standalone verified stories; overlap between Shorts is fine). Verify events & quotes in reliable Sunni primary sources. Write in a separate creative pass; cold-read without the score, revise, then record `chapter_exploration`, `sources`, the evidence-based `editorial_review`, and explicit boolean `editorial_pass` per the Short method.
   - Save `factory/stories/NN/scripts.json` and run `python scripts/factory_cli.py register-scripts --story NN --file factory/stories/NN/scripts.json`.
   - If the user asked for editorial exploration only, stop and deliver here. Otherwise call `factory_cli.py next --format short`.
4. **`START_SHORT`**:
   - Read `script_file` and `script_origin`. Keep `MANUAL` scripts verbatim. For `AI_GENERATED` drafts, apply a cold-read review against `factory/CHARTER.md` and `factory/SCRIPT_EXTRACTION_METHOD.md` (and check pre-TTS pacing via `ypp_audit.py --script ... --source ...`).
   - Before spending on TTS, run `python scripts/factory_cli.py review-short <short-id>` for AI_GENERATED Shorts (including resumed drafts). Fix missing/stale evidence in the manifest, never use legacy flags to bypass a fresh review.
   - Claim the production with explicit `--mode`:
     ```bash
     python scripts/factory_cli.py enter <short-id> --format short --agent <agent-id> --mode <local|shared-git|youtube> --note "concise direction"
     ```
   - In `shared-git` mode, push the scoped claim immediately:
     `python scripts/factory_cli.py push-checkpoint --short <short-id> -m "enter(<short-id>): claim" --push`

---

**Dedicated producer handoff (owner: Dot):** In a Short-video-only run, if the selector returns `GENERATE_SCRIPTS`, `REGISTER_SCRIPTS` or `REGISTER_MANUAL_SCRIPTS` rather than a registered eligible production, stop and report an empty ready queue. Do not perform those editorial actions. The script-only task registers reviewed drafts under `factory/stories` and updates [editorial progress](../../../factory/EDITORIAL_PROGRESS.md); only that task owns new AI narration revisions. Never start a new video from an unreviewed script.

## Step 3 — Produce with Artifact-Backed Checkpoints
Follow `.agents/skills/produce-vox-video/SKILL.md` (and `factory/AGENT_ARCHITECTURE.md` if delegating research, visual assets, or independent QA). Record artifact hashes at key checkpoints so resuming agents know exactly what exists and when upstream edits invalidate downstream steps:

- `TTS_DONE`: `checkpoint <id> --step TTS_DONE -a <narration.wav|flac> --note "..."`
- `ALIGNED`: `checkpoint <id> --step ALIGNED -a src/episodes/<id>/captions.json --note "..."`
- `ASSETS_READY`: `checkpoint <id> --step ASSETS_READY -a public/<id>/shots/shot-01.jpg --note "Frame 0 silent phone check: ..."`
- `COMPOSED`: after `npm run typecheck`, `ypp_audit.py` (`ypp_ok: true`), and **`preview_stills.py`** visual inspection → `checkpoint <id> --step COMPOSED -a src/episodes/<id>/<Name>.tsx --note "..."`
- `RENDERED`: `checkpoint <id> --step RENDERED -a out/<id>-raw.mp4 --note "..."`
- `MASTERED`: `checkpoint <id> --step MASTERED -a out/<id>-final.mp4 --note "..."`
- `VERIFIED`: after 4-dimension QA (`factory/QUALITY_FRAMEWORK.md`) + `verify_video.py --profile <short|long> --out <verification.json>` → `checkpoint <id> --step VERIFIED --verification <verification.json> --note "..."`
- `DELIVERED`:
  - Local mode: `checkpoint <id> --step DELIVERED --local-delivery out/<id>-final.mp4`
  - Authorized YouTube mode: `upload_youtube.py --verification <verification.json> --schedule-after-verification --receipt out/<id>-youtube-receipt-v1.json`, then `checkpoint <id> --step DELIVERED --receipt out/<id>-youtube-receipt-v1.json`

Use scoped commits only (`push-checkpoint --short <id> -m "..."`, adding `--push` ONLY when remote push is authorized).

---

## Step 4 — Mandatory EXIT Trace
```bash
python scripts/factory_cli.py exit <short-id> --status <DONE|BLOCKED|SKIPPED|CANCELLED> --note "Summary of verification & delivery state"
```
If cancelled or intentionally skipped, use `--status CANCELLED` or `--status SKIPPED` (do not overload `BLOCKED`).
