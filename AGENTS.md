# AGENTS.md — Short VOX Studio (Autonomous 60-Story Shorts Factory)

`short-vox-studio` is a cross-platform (Linux cloud + Windows) Remotion + Python autonomous studio for producing **Arabic VOX-style historical Shorts (9:16) and Long Videos (16:9)** from the 60 biographies in `Rijel hawla al rassoul/`.

---

## 1. Mandatory Autonomous Factory Protocol (Quota-Resilient Handoff)

**Every cloud or local agent working in factory mode MUST follow this exact loop:**

1. **Sync First**: Run `git pull` before touching any file.
2. **Ask the Coordinator What to Do**:
   ```bash
   python scripts/factory_cli.py next
   ```
   Follow the exact `action` returned:
   - **`RESUME_SHORT`** *(Priority 1 — previous agent hit quota/limit before EXIT trace!)*:
     - Open the linked report `factory/reports/<short-id>.md`.
     - **DO NOT start a new Short from scratch.** Resume strictly from `next_step` (first unchecked box).
   - **`REGISTER_MANUAL_SCRIPTS`** *(User manually pushed scripts for a story)*:
     - Respect the user's manual scripts (`manual: true`), never overwrite them, register via `factory_cli.py register-scripts`, and push.
   - **`GENERATE_SCRIPTS`** *(No scripts exist yet for the next story `01..60`)*:
     - Read `factory/SCRIPT_EXTRACTION_METHOD.md` and the full source file `Rijel hawla al rassoul/NN - <Name>.txt`.
     - Generate **10 faithful vocalized Arabic Short scripts**, score each `/10`, save `factory/stories/NN/scripts.json`, register via `factory_cli.py register-scripts` (automatically keeps **`>= 8/10`** as `TODO` and skips `< 8/10`), and **push immediately**.
   - **`START_SHORT`** *(Next `TODO` Short is ready)*:
     - Log the mandatory **ENTRY trace** and push **before** doing heavy work:
       ```bash
       python scripts/factory_cli.py enter <short-id> --agent <your-agent-name>
       python scripts/factory_cli.py push-checkpoint -m "enter(<short-id>): claim Short"
       ```
3. **Checkpoint + Git Push After EVERY Major Stage** *(so quota exhaustion NEVER loses work)*:
   After each stage (`TTS_DONE`, `ALIGNED`, `ASSETS_READY`, `COMPOSED`, `RENDERED`, `MASTERED`, `VERIFIED`, `DELIVERED`):
   ```bash
   python scripts/factory_cli.py checkpoint <short-id> --step <STEP> --note "concise detail"
   python scripts/factory_cli.py push-checkpoint -m "checkpoint(<short-id>): <STEP>"
   ```
4. **Mandatory EXIT Trace**:
   Once the Short is rendered, mastered (`-14 LUFS`), visually verified, and uploaded/delivered:
   ```bash
   python scripts/factory_cli.py exit <short-id> --status DONE --delivery "<youtube-url-or-delivery-link>" --note "verified -14 LUFS, 0.0s sync"
   python scripts/factory_cli.py push-checkpoint -m "exit(<short-id>): DONE"
   ```

---

## 2. Non-Negotiable Content & Style Rules
1. **Strict Historical & Religious Ethics**:
   - **NEVER** visually depict the Prophet ﷺ, nor use ambiguous human hand/body gestures during narration lines mentioning him (use purely symbolic objects like a lamp, parchment, or architecture).
   - Stay 100% faithful to `Rijel hawla al rassoul/` source texts and quotes; never invent dialogue.
2. **Unified VOX Visual Identity**:
   - Use **one consistent VOX torn-paper subtitle style** (`<VoxCaptions />` — `Amiri` bold, `#f5e9cc` paper chips, enlarged active spoken word in `#efd34b` yellow, dramatic single-word climax in `#9e2f21` crimson).
   - **Never duplicate subtitles during full-page quotes**: whenever `<VoxManuscriptOverlay />` is visible, pass its `{from, to}` window to `<VoxCaptions hideRanges={[...]} />`.
   - **Blur + golden-darken live backgrounds behind large overlays**: pass `overlayStrength` to `<CinemaStage />` whenever a large VOX Map, Manuscript, or Bar Chart floats on screen.
   - **No static slideshows**: combine 35 mm cinema cuts, transparent-background cutout sprite animations (`cut_assets.py` + `<BezierTraveler>`, `<CauseRibbon>`, `<SplitMergeGroup>`), archival overlays, and frame-accurate `<SfxTrack />`.
3. **Security & Git Hygiene**:
   - **NEVER** commit API keys, `.env`, YouTube OAuth files (`client_secret*.json`, `youtube_token.json`), `node_modules/`, `.venv/`, or rendered `.mp4` files.

---

## 3. Repository Map
- `Rijel hawla al rassoul/` — All 60 Arabic biography source files (`01` → `60`).
- `factory/` — Autonomous state (`state.json`), ENTRY/EXIT ledger (`LEDGER.md`), per-Short reports (`reports/*.md`), story scripts (`stories/NN/scripts.json`), and `SCRIPT_EXTRACTION_METHOD.md`.
- `src/engine/vox/` — VOX × Cinema & Arabic toolkit (`ArabicText`, `VoxCaptions`, `CinemaStage`, `VoxOverlays`, `SemanticMotion`, `PathReveal`).
- `src/engine/collage/` — Tactile paper collage engine (`VoxCamera`, `SLAP`, `FilmLook`, `ColorField`, `editorial`, `map`, `transitions`, `voxbold`, `Bgm`, `SfxTrack`).
- `src/engine/docs/MOTION_RECIPES.md` — Concrete JSX patterns for every storytelling beat.
- `public/audio/catalog.json` — Machine-readable index of **60 SFX (20 events × 3 variants)** and **4 BGM beds**.
- `scripts/` — Cross-platform Python CLI pipeline (`factory_cli.py`, `tts_gemini.py`, `align_whisper.py`, `cut_assets.py`, `slice_grid.py`, `master_audio.py`, `review_sheet.py`, `verify_video.py`, `upload_youtube.py`).

---

## 4. Production Commands Reference

```bash
# 1. Narration (Gemini TTS — inline [bracket] cues only, no systemInstruction)
python scripts/tts_gemini.py --script factory/stories/01/01-short-01.txt --out public/generated/01-short-01/narration.wav --model gemini-3.8-flash-tts --voice Mako --temperature 2.0

# 2. Word-level Arabic alignment
python scripts/align_whisper.py --audio public/generated/01-short-01/narration.wav --out src/episodes/01-short-01/captions.json --lang ar --max-words 4

# 3. Visual assets (cinema grids & transparent cutout sheets)
python scripts/slice_grid.py raw/grid-a.jpg public/01-short-01/shots --grid 2x2 --start-index 1
python scripts/cut_assets.py raw/sheet.png --auto-grid 2x2 --names a.png,b.png,c.png,d.png public/01-short-01/props --bg-remove auto

# 4. Typecheck, render, master, verify, upload
npm run typecheck
npx remotion render src/index.ts <CompositionId> out/01-short-01-raw.mp4
python scripts/master_audio.py out/01-short-01-raw.mp4 out/01-short-01-final.mp4
python scripts/review_sheet.py out/01-short-01-final.mp4 out/01-short-01-review.jpg --cols 4 --rows 3
python scripts/verify_video.py out/01-short-01-final.mp4 --out out/01-short-01-verification.json
python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --meta factory/stories/01/01-short-01-meta.json --privacy private
```
