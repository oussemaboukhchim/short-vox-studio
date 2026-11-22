# Short VOX Studio

Cloud-ready Remotion + Python video studio for producing **VOX-style historical & explainer Shorts (9:16) and Long Videos (16:9)** — combining 35 mm cinema storytelling, transparent-cutout semantic motion, archival VOX overlays, offline Arabic typography, 60 synced SFX, and royalty-free documentary BGM.

---

## Quick Start

### Linux / Cloud (Remote Antigravity / Codespaces)
```bash
git clone <your-repo-url>
cd short-vox-studio
bash scripts/setup.sh
```

### Windows (PowerShell)
```powershell
git clone <your-repo-url>
cd short-vox-studio
.\scripts\setup.ps1
```

Set your Gemini API key in `.env` (never commit `.env`):
```bash
GEMINI_API_KEY=your_key_here
```

### Smoke Test Render
```bash
npm run typecheck
npm run smoke
```
Renders `out/starter-short.mp4` (6-second 9:16 test exercising Arabic torn-paper captions, semantic ribbons/paths, blurred golden manuscript overlay, BGM, and SFX).

---

## Included Libraries & Tools

- **Unified Remotion Engine (`src/engine/`)**:
  - `vox/`: `CinemaStage` (Ken Burns + automatic golden blur behind overlays), `VoxCaptions` (torn-paper active-word pop + dramatic crimson solo word + auto-hide during full-page quotes), `VoxOverlays` (`VoxPaperSheet`, `VoxManuscriptOverlay`, `VoxBarChartOverlay`, `VoxChannelBadge`), `SemanticMotion` (`BezierTraveler`, `CauseRibbon`, `SplitMergeGroup`), `ArabicText`, `PathReveal`.
  - `collage/`: `VoxCamera`, `SLAP`, `FilmLook`, `ColorField`, `Bgm` (auto-ducking), `SfxTrack`, `editorial`, `map` (`d3-geo` + `world-atlas`), `transitions`, `voxbold`.
- **Reusable Media (`public/`)**:
  - `audio/sfx/synth/`: **60 SFX** (20 motion events × 3 variants) indexed in `public/audio/catalog.json`.
  - `audio/bgm/`: **4 lightweight royalty-free BGM beds** (`desert_history_calm`, `dramatic_tension_pulse`, `documentary_atelier`, `curious_explainer`).
  - `fonts/`: Offline `Amiri`, `IBM Plex Sans Arabic`, and `DejaVu` fonts.
  - `textures/` & `geo/`: Vintage parchment texture + Hijaz SVG map paths.
- **Production CLI (`scripts/`)**:
  - `tts_gemini.py` — Gemini TTS narration (`gemini-3.8-flash-tts`, `gemini-2.5-flash-preview-tts`).
  - `align_whisper.py` — Word-level alignment (`faster-whisper` + FFmpeg PCM) → `captions.json`.
  - `cut_assets.py` — Transparent sprite-sheet cutter with `--bg-remove` chroma/solid-bg detourage & light/dark proof cards.
  - `slice_grid.py` — Storyboard grid (`2x2`, `MxN`) slicer.
  - `generate_bgm.py` — Procedural ambient documentary BGM synthesizer.
  - `master_audio.py` — Two-pass EBU R128 mastering (`-14 LUFS`, `-2.0 dBTP`).
  - `review_sheet.py` & `verify_video.py` — Visual review grid + technical/sync/LUFS verification.

---

## AI Agent Usage
Any AI agent opening this repository reads [`AGENTS.md`](./AGENTS.md), [`.agents/skills/produce-vox-video/SKILL.md`](./.agents/skills/produce-vox-video/SKILL.md), [`src/engine/docs/MOTION_RECIPES.md`](./src/engine/docs/MOTION_RECIPES.md), and [`public/audio/catalog.json`](./public/audio/catalog.json) to produce new episodes end-to-end.
