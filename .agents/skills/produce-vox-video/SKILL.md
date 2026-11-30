---
name: produce-vox-video
description: End-to-end production workflow for creating Arabic or multilingual VOX-style Shorts (9:16) and Long Videos (16:9) inside short-vox-studio using Remotion, transparent cutout motion, Gemini TTS, Whisper alignment, and EBU R128 mastering.
---

# Produce VOX Video Skill

Follow this workflow whenever the user asks to create a new Short (`1080x1920`, `30 fps`) or Long Video (`1920x1080`, `24–30 fps`) in `short-vox-studio`.

## Step 1 — Understand Studio Identity & Engine Capabilities (Artistic-First)
1. Read `AGENTS.md` and **`src/engine/docs/ENGINE_CAPABILITIES.md`** to understand the channel's fixed **VOX PRO v2** identity AND the full technical capabilities available (35 mm cinema, transparent cutout sheets, Three.js 3D, D3 maps, graphic typography, SVG tactile filters, 12 fps motion/transitions, 60 SFX + BGM, layered CTA).
2. **Decide your artistic direction from the story/narration FIRST**, then **inspect `references/12-vox-pro-benchmark-muta.jpg` (and relevant captures among the 12 files in `references/`) via image vision** ONLY to calibrate visual finish quality, opening-shot punch, and VOX PRO v2 density — **NEVER copy-paste an episode's layout or components**, and **NEVER ship a bare AI photo slideshow with 1 floating card**.
3. If you invent a new reusable visual component or CLI tool during production, export it, add its entry to `src/engine/docs/TOOLS_CATALOG.md`, save a lightweight JPEG capture (`<= 300 KB`) in `references/`, and add a row to `references/INDEX.md`.

## Step 2 — Script & Audio
1. Prepare the narration script faithful to the source material. For a Short, read **`factory/SCRIPT_EXTRACTION_METHOD.md`** and the studio's primary narrative benchmarks in **`factory/references/`** (**`khalid-muta-banner.txt`** and **`hudhayfa-ibn-mihsan-v2.txt`**). Never ship flat encyclopedia summaries (*«تروي السيرة / تنقل الكتب»*) or spoken inline subscription CTAs — reserve natural pauses for the layered `<ShortCta />`. Verify each factual sentence and quote against the source before TTS. For Arabic, include full tashkil and place acting/pacing cues inside English `[square brackets]`.
2. Generate narration audio with `scripts/tts_gemini.py` (default: `--model gemini-3.8-flash-tts --voice Mako --temperature 2.0`, or `--model gemini-2.5-flash-preview-tts --voice Sadaltager --temperature 1.2`).
3. Align word timestamps with `scripts/align_whisper.py --lang ar --max-words 4` and verify the Arabic text in `captions.json` matches the source script word-for-word.

## Step 3 — Prepare Visuals
For a Short, design and test the opening image using [`factory/VISUAL_HOOK_METHOD.md`](../../../factory/VISUAL_HOOK_METHOD.md) before assembling the storyboard. Check the image alone first and then with the opening narration.

Choose the best mix for the story:
- **Cinema shots**: Slice storyboard grids via `scripts/slice_grid.py` into `public/<slug>/shots/shot-01.jpg...` and drive them with `<CinemaStage />`.
- **Transparent cutouts**: Cut transparent (or solid-background via `--bg-remove auto|green|white`) sprite sheets via `scripts/cut_assets.py` into `public/<slug>/props/` and inspect every `*-proof.png`. Animate with `<BezierTraveler />`, `<CauseRibbon />`, `<SplitMergeGroup />`, `<VoxCamera />`, and `<SLAP />`.
- **Archival VOX overlays**: Use `<VoxManuscriptOverlay />`, `<VoxBarChartOverlay />`, and `<PathReveal />` while passing `overlayStrength` to `<CinemaStage />` so the live shot blurs & golden-darkens underneath.
- **Three.js spatial graphics** — Use `<VoxThreeStage />` when perspective, volume, or spatial relationships help tell the story. Plan what the 3D scene reveals and time it to the narration. Use `--gl=swangle` for headless software WebGL if the browser lacks GPU access. See `src/engine/docs/MOTION_RECIPES.md`.

## Step 4 — Compose, Typecheck, Render & Master
1. Create `src/episodes/<slug>/<Name>.tsx` and register it in `src/Root.tsx`.
2. **Enforce VOX PRO v2 richness (zero copy-paste, zero slideshow)**: wrap in `<VoxProStage />` (keep `FilmLook` on), place `<VoxCaptions tactile top={1460} />` in the lower third (`1420..1480`, NEVER `< 1380`), combine **at least 2 distinct capability pillars** from `ENGINE_CAPABILITIES.md` beyond bare cinema + strips (transparent `props/*.png` cutouts, waxy pencil annotations, 3D/D3 map, or full-bleed Mode-B archival board), and use **at least 2 physical VOX transitions** (`SlantedSheet`, `InkBlackout`, `TileMosaic`, `WhipBoard`, `CutCamera`).
3. For a Short, include the official layered **`<ShortCta />`** (`factory/cta/README.md`) as the standard default — mid-roll at a natural pause (for looping Shorts) or at the end (for non-looping Shorts) — and pass `hideRanges` to `<VoxCaptions />` during `<ShortCta />` and full-page overlays so subtitles never double. For a long video, follow `factory/LONG_VIDEO_METHOD.md`.
4. Add `<Bgm />` (ducked under voice-over) and **`>= 12`** frame-accurate `<SfxTrack />` cues.
5. Run:
   - `npm run typecheck`
   - `python scripts/ypp_audit.py --script <script.txt> --source "<Rijel hawla al rassoul/NN - Name.txt>" --tsx src/episodes/<slug>/<Name>.tsx --meta <meta.json> --format short` *(mandatory gate: must return `ypp_ok: true` — `<VoxProStage />` with `FilmLook`, `>= 5` shots, `>= 2` capability pillars, `>= 2` physical VOX transitions, `>= 10` SFX, `top >= 1380` captions, `0` modern-book prose copy)*
   - `npx remotion render src/index.ts <CompositionId> out/<slug>-raw.mp4`
   - `python scripts/master_audio.py out/<slug>-raw.mp4 out/<slug>-final.mp4`
   - `python scripts/review_sheet.py out/<slug>-final.mp4 out/<slug>-review.jpg`
   - `python scripts/verify_video.py out/<slug>-final.mp4 --profile short --out out/<slug>-verification.json`
6. Visually inspect `out/<slug>-review.jpg` side-by-side against the finish bar of `references/12-vox-pro-benchmark-muta.jpg` (checking Frame 0 scroll-stopper punch, VOX PRO v2 richness, and lower-third subtitle clarity) and verify `out/<slug>-verification.json` (`ok: true`, `av_sync_delta_s <= 0.25`, `lufs ≈ -14`) before presenting or uploading (`upload_youtube.py` defaults to `made_for_kids=false` and `containsSyntheticMedia=true`).
