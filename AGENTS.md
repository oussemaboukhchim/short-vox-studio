# AGENTS.md — Short VOX Studio

`short-vox-studio` is a cross-platform (Linux cloud + Windows) Remotion + Python production studio for **Arabic / multilingual VOX-style historical & explainer videos** (9:16 Shorts and 16:9 Long Videos).

---

## 1. Non-Negotiable Content & Style Rules
1. **Strict Historical & Religious Ethics**:
   - **NEVER** visually depict the Prophet ﷺ, nor use ambiguous human hand/body gestures during narration lines mentioning him (use purely symbolic objects like a lamp, parchment, or architecture).
   - Stay 100% faithful to the user's historical source texts and quotes; do not invent dialogue.
2. **Unified VOX Visual Identity**:
   - Use **one consistent VOX torn-paper subtitle style** (`<VoxCaptions />` — `Amiri` bold, `#f5e9cc` paper chips, enlarged active spoken word in `#efd34b` yellow, dramatic single-word climax in `#9e2f21` crimson).
   - **Never duplicate subtitles during full-page quotes**: whenever `<VoxManuscriptOverlay />` is visible, pass its `{from, to}` window to `<VoxCaptions hideRanges={[...]} />`.
   - **Blur + golden-darken live backgrounds behind large overlays**: pass `overlayStrength` to `<CinemaStage />` whenever a large VOX Map, Manuscript, or Bar Chart floats on screen.
   - **No static slideshows**: combine 35 mm cinema cuts, transparent-background cutout sprite animations (`cut_assets.py` + `<BezierTraveler>`, `<CauseRibbon>`, `<SplitMergeGroup>`), archival overlays, and frame-accurate `<SfxTrack />`.
3. **Security & Git Hygiene**:
   - **NEVER** commit API keys, `.env`, `node_modules/`, `.venv/`, or rendered `.mp4` files.
   - Always read `GEMINI_API_KEY` from environment variables or local `.env`.

---

## 2. Repository Map
- `src/engine/vox/` — Core VOX × Cinema & Arabic toolkit (`ArabicText`, `VoxCaptions`, `CinemaStage`, `VoxOverlays`, `SemanticMotion`, `PathReveal`).
- `src/engine/collage/` — Tactile paper collage engine (`VoxCamera`, `SLAP`, `FilmLook`, `ColorField`, `editorial`, `map`, `transitions`, `voxbold`, `Bgm`, `SfxTrack`).
- `src/engine/docs/MOTION_RECIPES.md` — Concrete JSX patterns for every storytelling beat.
- `src/episodes/<episode-slug>/` — One self-contained folder per episode (register in `src/Root.tsx`).
- `public/audio/catalog.json` — Machine-readable index of **60 royalty-free SFX (20 events × 3 variants)** and **4 BGM beds**.
- `public/fonts/` — Offline Arabic (`Amiri`, `IBM Plex Sans Arabic`) and Latin (`DejaVu`) fonts.
- `public/textures/paper-vintage.jpg` & `public/geo/hijaz-map.json` — Reusable parchment texture and Hijaz SVG map paths.
- `scripts/` — Cross-platform Python & shell production pipeline.

---

## 3. Standard End-to-End Video Production Pipeline

Run commands from the repository root (`python` = `.venv/bin/python` on Linux or `.venv\Scripts\python.exe` on Windows):

1. **Narration (Gemini TTS)**:
   - Write vocalized Arabic script (with tashkil) and put all pacing/emotion cues inside `[square brackets]` (for `gemini-3.8-flash-tts`, bracket cues are obeyed silently; never pass `systemInstruction`).
   - Generate WAV:
     ```bash
     python scripts/tts_gemini.py --script episodes/<slug>/script.txt --out public/generated/<slug>/narration.wav --model gemini-3.8-flash-tts --voice Mako --temperature 2.0
     ```
2. **Word-Level Alignment (Whisper)**:
   ```bash
   python scripts/align_whisper.py --audio public/generated/<slug>/narration.wav --out src/episodes/<slug>/captions.json --lang ar --max-words 4
   ```
   - Review `captions.json` against the source script and fix any Arabic spelling/tashkil mismatches; add `"dramatic": true` on any single-word climax cue.
3. **Visual Assets**:
   - **Cinema shots (2×2 storyboard grids)**: slice with:
     ```bash
     python scripts/slice_grid.py raw/grid-a.jpg public/<slug>/shots --grid 2x2 --start-index 1
     ```
   - **Transparent cutout sprite sheets**: cut & clean with:
     ```bash
     python scripts/cut_assets.py raw/sheet.png raw/crops.json public/<slug>/props
     # Or for AI-generated solid-background sheets:
     python scripts/cut_assets.py raw/sheet.png --auto-grid 2x2 --names a.png,b.png,c.png,d.png public/<slug>/props --bg-remove auto
     ```
   - Inspect generated `*-proof.png` cards to verify clean edges on light & dark backgrounds.
4. **Build Remotion Composition**:
   - Create `src/episodes/<slug>/<EpisodeName>.tsx` importing from `../../engine`.
   - Register the `Episode` in `src/Root.tsx`.
   - Validate types: `npm run typecheck`.
5. **Render, Master Audio, and Verify**:
   ```bash
   npx remotion render src/index.ts <CompositionId> out/<slug>-raw.mp4
   python scripts/master_audio.py out/<slug>-raw.mp4 out/<slug>-final.mp4
   python scripts/review_sheet.py out/<slug>-final.mp4 out/<slug>-review.jpg --cols 4 --rows 3
   python scripts/verify_video.py out/<slug>-final.mp4 --out out/<slug>-verification.json
   ```
   - Visually inspect `out/<slug>-review.jpg` before delivering to the user.

---

## 4. Environment Notes
- `remotion.config.ts` auto-detects Chromium on Linux (`/usr/bin/chromium`, `/usr/bin/google-chrome`), macOS, and Windows, or uses `FACTORY_BROWSER` if set.
- If `align_whisper.py` is run in an offline environment with cached models, set `HF_HUB_OFFLINE=1`.
- Never use FFmpeg `drawtext` (unstable across headless containers); always render text inside Remotion or use `scripts/review_sheet.py`.
