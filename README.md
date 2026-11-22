# Short VOX Studio

Cloud-ready Remotion + Python autonomous studio for producing **Arabic VOX-style historical Shorts (9:16) and Long Videos (16:9)** from the 60 biographies in `Rijel hawla al rassoul/` — combining 35 mm cinema storytelling, transparent-cutout semantic motion, archival VOX overlays, offline Arabic typography, 60 synced SFX, royalty-free BGM, and a **quota-resilient multi-agent factory ledger**.

---

## Quick Start

### Linux / Cloud (Remote Antigravity)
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

Configure `.env` (never commit `.env` or OAuth JSON files):
```bash
GEMINI_API_KEY=your_key_here
```

---

## Autonomous 60-Story Shorts Factory (`factory/`)

1. **60 source biographies**: `Rijel hawla al rassoul/01 - ...` → `60 - ...`.
2. **Human + AI hybrid scripts**:
   - You can manually push scripts for any story `NN` into `factory/stories/NN/scripts.json` (with `"manual": true`).
   - Otherwise, an agent reads the biography, extracts **10 Shorts** following [`factory/SCRIPT_EXTRACTION_METHOD.md`](./factory/SCRIPT_EXTRACTION_METHOD.md), rates each `/10`, and automatically keeps only **`>= 8/10`**.
3. **Quota-resilient handoff (ENTRY / Checkpoints / EXIT)**:
   - Every agent starts with `git pull && python scripts/factory_cli.py next`.
   - If a previous agent stopped mid-Short (has an **ENTRY** trace in [`factory/LEDGER.md`](./factory/LEDGER.md) without an **EXIT** trace), the next agent resumes directly from the last completed checkpoint in `factory/reports/<short-id>.md`.
   - Every milestone is committed and pushed via `python scripts/factory_cli.py push-checkpoint -m "..."`.

```bash
python scripts/factory_cli.py status   # Overall progress across all 60 stories
python scripts/factory_cli.py next     # Next action (RESUME / START / GENERATE_SCRIPTS)
```

---

## Included Libraries & Tools

- **Unified Remotion Engine (`src/engine/`)**:
  - `vox/`: `CinemaStage` (Ken Burns + automatic golden blur behind overlays), `VoxCaptions` (torn-paper active-word pop + dramatic crimson solo word + auto-hide during full-page quotes), `VoxOverlays` (`VoxPaperSheet`, `VoxManuscriptOverlay`, `VoxBarChartOverlay`, `VoxChannelBadge`), `SemanticMotion` (`BezierTraveler`, `CauseRibbon`, `SplitMergeGroup`), `ArabicText`, `PathReveal`.
  - `collage/`: `VoxCamera`, `SLAP`, `FilmLook`, `ColorField`, `Bgm` (auto-ducking), `SfxTrack`, `editorial`, `map` (`d3-geo` + `world-atlas`), `transitions`, `voxbold`.
- **Reusable Media (`public/`)**:
  - `audio/sfx/synth/`: **60 SFX** (20 motion events × 3 variants) indexed in `public/audio/catalog.json`.
  - `audio/bgm/`: **4 royalty-free BGM beds** (`desert_history_calm`, `dramatic_tension_pulse`, `documentary_atelier`, `curious_explainer`).
  - `fonts/`, `textures/`, `geo/`: Offline `Amiri`, `IBM Plex Sans Arabic`, `DejaVu`, vintage paper texture, Hijaz SVG map.
- **Production CLI (`scripts/`)**:
  - `factory_cli.py` — Multi-agent queue, ENTRY/EXIT ledger, checkpoints & auto-push.
  - `tts_gemini.py`, `align_whisper.py`, `cut_assets.py` (with `--bg-remove`), `slice_grid.py`, `generate_bgm.py`, `master_audio.py`, `review_sheet.py`, `verify_video.py`, `upload_youtube.py`.
