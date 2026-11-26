---
name: produce-vox-video
description: End-to-end production workflow for creating Arabic or multilingual VOX-style Shorts (9:16) and Long Videos (16:9) inside short-vox-studio using Remotion, transparent cutout motion, Gemini TTS, Whisper alignment, and EBU R128 mastering.
---

# Produce VOX Video Skill

Follow this workflow whenever the user asks to create a new Short (`1080x1920`, `30 fps`) or Long Video (`1920x1080`, `24–30 fps`) in `short-vox-studio`.

## Step 1 — Read Project Rules, Central Tool Catalog & Visual References
1. Read `AGENTS.md`, `src/engine/docs/TOOLS_CATALOG.md`, and `src/engine/docs/MOTION_RECIPES.md`.
2. Inspect relevant visual contact sheets listed in `references/INDEX.md` (and `public/audio/catalog.json` for SFX & BGM).
3. If you invent a new reusable visual component or CLI tool during production, export it, add its entry to `src/engine/docs/TOOLS_CATALOG.md`, save a lightweight JPEG capture (`<= 300 KB`) in `references/`, and add a row to `references/INDEX.md`.

## Step 2 — Script & Audio
1. Prepare the narration script faithful to the source material. For Arabic, include proper tashkil and place acting/pacing instructions inside `[square brackets]`.
2. Generate narration audio with `scripts/tts_gemini.py` (default: `--model gemini-3.8-flash-tts --voice Mako --temperature 2.0`, or `--model gemini-2.5-flash-preview-tts --voice Sadaltager --temperature 1.2`).
3. Align word timestamps with `scripts/align_whisper.py --lang ar --max-words 4` and verify the Arabic text in `captions.json` matches the source script word-for-word.

## Step 3 — Prepare Visuals (3 Combinable Modes)
Choose the best mix for the story:
- **Cinema shots**: Slice storyboard grids via `scripts/slice_grid.py` into `public/<slug>/shots/shot-01.jpg...` and drive them with `<CinemaStage />`.
- **Transparent cutouts**: Cut transparent (or solid-background via `--bg-remove auto|green|white`) sprite sheets via `scripts/cut_assets.py` into `public/<slug>/props/` and inspect every `*-proof.png`. Animate with `<BezierTraveler />`, `<CauseRibbon />`, `<SplitMergeGroup />`, `<VoxCamera />`, and `<SLAP />`.
- **Archival VOX overlays**: Use `<VoxManuscriptOverlay />`, `<VoxBarChartOverlay />`, and `<PathReveal />` while passing `overlayStrength` to `<CinemaStage />` so the live shot blurs & golden-darkens underneath.

## Step 4 — Compose, Typecheck, Render & Master
1. Create `src/episodes/<slug>/<Name>.tsx` and register it in `src/Root.tsx`.
2. Include a unique mid-roll `<VoxCtaCard />` (~4–7 s at a cliffhanger pause before the climax) and pass both `<VoxCtaCard />` and `<VoxManuscriptOverlay />` windows into `<VoxCaptions hideRanges={[...]} />`.
3. Add `<Bgm />` (ducked under voice-over) and frame-accurate `<SfxTrack />` cues.
4. Run:
   - `npm run typecheck`
   - `python scripts/ypp_audit.py --script <script.txt> --source "<Rijel hawla al rassoul/NN - Name.txt>" --tsx src/episodes/<slug>/<Name>.tsx --meta <meta.json>` *(mandatory YPP compliance gate: must return `ypp_ok: true` — `<VoxProStage />`, >= 5 shots & >= 1 VOX mechanic on Shorts, >= 8 shots & >= 3 mechanics on Longs, 0 modern-book prose copy, 0 modern-book credit)*
   - `npx remotion render src/index.ts <CompositionId> out/<slug>-raw.mp4`
   - `python scripts/master_audio.py out/<slug>-raw.mp4 out/<slug>-final.mp4`
   - `python scripts/review_sheet.py out/<slug>-final.mp4 out/<slug>-review.jpg`
   - `python scripts/verify_video.py out/<slug>-final.mp4 --out out/<slug>-verification.json`
5. Inspect `out/<slug>-review.jpg` and `out/<slug>-verification.json` (`ok: true`, `av_sync_delta_s <= 0.25`, `lufs ≈ -14`) before presenting or uploading the final video (`upload_youtube.py` defaults to `made_for_kids=false` and `containsSyntheticMedia=true`).
