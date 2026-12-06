# Motion & Staging Recipes (Short VOX Studio)

Use these patterns to match every narration beat with **meaningful, monetization-safe motion** instead of static slides.

---

## 1. Combinable Scene Modes

### Pillar 1 — Unified VOX × Cinema (`<CinemaStage>` + `<VoxOverlays>`)
Best for dramatic historical storytelling.
- Keep `<CinemaStage cuts={cuts} overlayStrength={overlayStrength} />` running continuously underneath.
- Cut every **2.5–4.5 s** on Shorts (every **5–8 s** on Long Videos) with subtle Ken Burns (`s0: 1.0 → s1: 1.08`), directional pan, `rackFocus`, or subtle handheld `shake` during tension.
- Whenever a large VOX archival overlay appears (map, manuscript, bar chart), pass `overlayStrength={Math.max(mapEnv, quoteEnv, chartEnv)}` so the live cinema shot **blurs and golden-darkens** behind the paper sheet instead of cutting to a dead flat card.

### Pillar 2 — Transparent Cutout Collage & Semantic Motion (`src/engine/vox/SemanticMotion.tsx` + `src/engine/collage/`)
Best for explaining a process, journey, structure, or cause-and-effect using cut transparent PNGs (`scripts/cut_assets.py`):
- **Journey / Transmission / Caravan / Route** → `<BezierTraveler>`:
  Moves transparent objects along a drawn cubic Bézier arc with gentle hop & tilt. Pair with `{event: 'mapFly'}` and `{event: 'poseJump'}`.
- **1 Cause → N Effects (e.g. 1 ambassador → 3 tribes, 1 question → 3 outcomes)** → `<CauseRibbon>`:
  Draws colored paper ribbons from an origin point, then springs (`SLAP`) each transparent cutout onto the tip. Pair with `{event: 'shapePop'}` + `{event: 'popIn'}`.
- **Fragmentation / Gathering (1 → N or N → 1)** → `<SplitMergeGroup mode="split" | "merge">`:
  Explodes one element into pieces or converges multiple cutouts into a single payoff. Pair with `{event: 'burst'}` or `{event: 'mosaic'}`.
- **Camera Storytelling** → `<VoxCamera>` (from `src/engine/collage/camera.tsx`):
  Pulls back to reveal the whole diagram or punches into a single cutout detail.

### Pillar 3 — Archival Boards, Quotes & Data (`VoxManuscriptOverlay`, `VoxBarChartOverlay`, `VoxPaperSheet`)
- **Full-Page Highlighted Quote**: Use `<VoxManuscriptOverlay>` with sequential yellow `multiply` highlighter wipes (`wipeFrom` → `wipeTo`, relative by default OR global seconds with `wipeTiming="absolute"`) and `{event: 'pageTurn'}` + `{event: 'highlight'}`.
  - **Rule**: ALWAYS pass the manuscript window into `<VoxCaptions hideRanges={[QUOTE_WINDOW]} />` so bottom captions do NOT duplicate the full-page quote.
- **Data Comparison**: Use `<VoxBarChartOverlay>` (multiply bars + animated Arabic digits + `{event: 'pump'}`).

### Pillar 4 — Spatial 3D & Historical Maps (`VoxThreeStage`, `LandMap` + `regionProjection`, `PathReveal`)
- **Historical Map**: Use `LandMap` + `regionProjection(width, height, HEJAZ_LEVANT_BOX)` + `MapRoute` (or `public/geo/hijaz-map.json` + `<PathReveal>`) + `{event: 'mapFly'}`.
- **Spatial 3D (`VoxThreeStage`)**: Decide what depth should reveal in the storyboard. Mount `<VoxThreeStage>` in a `Sequence` inside `<VoxProStage>`. Drive animation with `useCurrentFrame()` and `useVideoConfig().fps`. Use `--gl=swangle` if headless GPU is unavailable.
- **Physical Transitions**: Always pass `autoUnmount` (or `until={endFrame}`) on self-closing overlay wipes (`<InkBlackout />`, `<SlantedSheet />`, `<DiscIris />`). See `API_CHEATSHEET.md`.

---

## 2. Unified Subtitle Rule (`<VoxCaptions>`)
- Keep **one consistent VOX torn-paper style** across the entire video (`Amiri` bold on `#f5e9cc` torn chips, active spoken word enlarged in `#efd34b` yellow).
- For a single-word climax (e.g. `أَنْصَفْتَ!`), set `dramatic: true` on that cue in `captions.json` — it switches to a giant crimson (`#9e2f21`) center-screen punch. Pair with `{event: 'slam'}`.
- Hide `<VoxCaptions>` whenever a full-page highlighted manuscript is on screen via `hideRanges`.

---

## 3. Audio Layering (`<Bgm>` + `<SfxTrack>`)
Read `public/audio/catalog.json` for all 22 SFX events (×3 deterministic variants) and 4 BGM beds:
- **Narration**: `-14 LUFS` final via `scripts/master_audio.py`.
- **BGM**: `<Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-6} duck={voRanges} duckDb={-8} />` (automatically ducks during narration).
- **SFX**: Place `<SfxTrack cues={...} />` on the exact frame where motion happens (cut, ribbon pop, highlighter sweep, map flight, slam).
