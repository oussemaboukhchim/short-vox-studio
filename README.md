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
   - For Arabic historical Shorts the agent uses the [goal-driven-historical-shorts writing skill](.agents/skills/goal-driven-historical-shorts/SKILL.md). It reads the full biography, verifies the events and quotations, then writes the selected stories in vocalized Arabic. To use it directly, ask: “Avec `$goal-driven-historical-shorts`, propose les angles vérifiés du chapitre 02, puis écris le Short le plus fort avec son titre, son texte de miniature et ses sources.”
   - For factory production, the [writing and evaluation guide](./factory/SCRIPT_EXTRACTION_METHOD.md) specifies the manifest format and review. Up to 10 scripts can be registered per chapter. Reviewed generated scripts enter production when they pass the review and score **at least 8/10**.
3. **Quota-resilient handoff (ENTRY / Checkpoints / EXIT)**:
   - Every agent starts with `git pull && python scripts/factory_cli.py next`.
   - If a previous agent stopped mid-Short (has an **ENTRY** trace in [`factory/LEDGER.md`](./factory/LEDGER.md) without an **EXIT** trace), the next agent resumes directly from the last completed checkpoint in `factory/reports/<short-id>.md`.
   - Every milestone is committed and pushed via `python scripts/factory_cli.py push-checkpoint -m "..."`.

```bash
python scripts/factory_cli.py status   # Overall progress across all 60 stories
python scripts/factory_cli.py next     # Next action (RESUME / START / GENERATE_SCRIPTS)
```

### Restore and verify an episode

Run the Python commands below from the environment set up by `scripts/setup.sh` or `scripts/setup.ps1`.

The approved narration for `01-short-01`, `09-short-02`, `09-short-06`, and `15-long-01` is versioned as `public/<episode-id>/narration.flac`. Remotion reads these lossless sources directly. The historical cut `09-short-04` still requires its original `public/generated/09-short-04/narration-with-cta.wav`, which includes the voice edit timed to the composition. Rendering that episode stops with the missing path until the original is restored.

```bash
python scripts/verify_video.py out/<id>-final.mp4 --profile short --out out/<id>-verified.json
python scripts/factory_cli.py checkpoint <id> --step VERIFIED --verification out/<id>-verified.json
python scripts/upload_youtube.py --video out/<id>-final.mp4 --meta <meta.json> \
  --verification out/<id>-verified.json --schedule-after-verification --receipt out/<id>-youtube-receipt-v1.json
python scripts/factory_cli.py checkpoint <id> --step DELIVERED --receipt out/<id>-youtube-receipt-v1.json
python scripts/factory_cli.py exit <id> --status DONE
```

For a long video use `--profile long`. Use `--publish-at <RFC3339>` for a fixed time. The relative option schedules 13 hours and 15 minutes after verification, with a new 13-hour-15-minute window from the upload attempt when the original slot is within one minute. The verifier requires the expected size, frame rate, H.264, AAC at 48 kHz, audible audio and an A/V boundary difference of at most 0.25 s. Final Short and Long exports must be within 1 LUFS of −14. Review the frames and captions separately.

The Cloud uploader reads `OAUTH_YOUTUBE_CLIENT` and `YOUTUBE_TOKEN` in memory. Local OAuth paths remain available. Keep the receipt in private persistent storage, outside Git. Retry with the same MP4, metadata, scheduling arguments and receipt. If a session has expired, recover the existing YouTube ID before restarting. With `--existing-video-id <id>`, the uploader checks the existing video without creating a duplicate. When recovering without a saved receipt, pass the original scheduled time with `--publish-at`. The factory records only the confirmed status, URL, verification timestamp, and video fingerprint. For intentionally local delivery, use `checkpoint <id> --step DELIVERED --local-delivery out/<id>-final.mp4` after verification.

Run `python -m unittest discover -s tests` for upload recovery and delivery checkpoint tests. These tests use mocked API responses.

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
