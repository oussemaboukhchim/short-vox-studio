---
name: produce-vox-video
description: End-to-end production workflow for creating Arabic or multilingual VOX-style Shorts (9:16) and Long Videos (16:9) inside short-vox-studio using Remotion, transparent cutout motion, Gemini TTS, Whisper alignment, fast pre-render stills, 4-dimension QA, and EBU R128 mastering.
---

# Produce VOX Video Skill

Follow this workflow when producing a Short (`1080×1920`, `30 fps`, `--format short`) or Long Video (`1920×1080`, `24–30 fps`, `--format long`) in `short-vox-studio`.

> **Core Invariants**: Always obey [`factory/CHARTER.md`](../../../factory/CHARTER.md) and [YouTube practices](../../../factory/YOUTUBE_PRACTICES.md): the ethical, historical and educational mission determines the choices; use audience practices to serve it. Confirm explicit delivery mode (`local` | `shared-git` | `youtube`). For multi-role collaboration or parallel specialists, follow [`factory/AGENT_ARCHITECTURE.md`](../../../factory/AGENT_ARCHITECTURE.md).

---

## Step 1 — Preflight & Lock Narration
1. Run `python scripts/preflight.py` (read-only) to verify FFmpeg, FFprobe, Chromium, Whisper cache, CTA sources, and credentials.
2. Lock the script:
   - For Shorts: use [goal-driven-historical-shorts](../goal-driven-historical-shorts/SKILL.md) + `factory/SCRIPT_EXTRACTION_METHOD.md`.
   - For legacy 2–5 minute micro-films: follow `factory/LONG_VIDEO_METHOD.md`.
   - For 15–45 minute autonomous documentaries: follow `factory/DOCUMENTARY_METHOD.md`; its chapter-based script, segmentation, QA, authorized audio and local/shared-git delivery rules take precedence over the micro-film/Short workflow. The native VOX visual engine and real preview gate remain mandatory; do not substitute flat Python-generated slides.
   - Preserve `manual: true` scripts verbatim. For registered AI-generated Shorts, run `python scripts/factory_cli.py review-short <id>` on the final narration and manifest **before** Gemini TTS. Missing/stale review means revise and review again.
   - Run `python scripts/ypp_audit.py --script <script.txt> --source "<chapter.txt>" --format <short|long>` BEFORE TTS to verify prose originality and check `estimated_duration_s` (~1.9 words/s).
3. Synthesize and align audio:
   - **Quranic verses (mandatory API-only + `<VoxMushafExcerpt />` standard)**: If the script contains any Quranic Ayah, write **ONLY** the reference tag `[QURAN:surah:ayah]` after a reverent introduction (e.g. `قَالَ اللَّهُ تَعَالَى: [QURAN:31:15]`) — **never** type `﴿...﴾` verse text in `.txt` or `.tsx`, and **never** let Gemini TTS speak a Quranic verse! `tts_gemini.py` automatically fetches authentic Qari recitation (default `alafasy`), verified Uthmani text, AND official King Fahd Complex **QCF V2** Mushaf font (`public/fonts/qcf-v2/p{page}.woff2`) + word-by-word millisecond timings into `<out>.quran.json` → `captions.json` (`quranRanges[].mushaf`). In `.tsx`, render the Ayah with **`<VoxMushafExcerpt data={quranRange.mushaf} audioStartSec={quranRange.start} />`** (and hide `<VoxCaptions>` during that window).
   - `python scripts/tts_gemini.py --script <script.txt> --out public/generated/<slug>/narration.wav` *(retries transient 429/5xx automatically; outputs SHA-256 + `narration.quran.json` when Quran tags are present)*.
   - Listen/check diction on names, honorifics, and quotes; optionally archive lossless `public/<slug>/narration.flac` for Git portability.
   - `python scripts/align_whisper.py --audio <audio> --out src/episodes/<slug>/captions-raw.json --lang ar --max-words 4`
   - `python scripts/sync_captions_text.py --raw src/episodes/<slug>/captions-raw.json --script <script.txt> --out src/episodes/<slug>/captions.json` *(pass `--quran-manifest public/generated/<slug>/narration.quran.json` when Quran tags are used)* — inspect `alignmentStats` (`match_ratio`, `interpolated`) and verify no lines were skipped.

---

## Step 2 — Story-First Artistic Direction & Visual Assets
1. **Decide artistic direction from the story FIRST** (emotion, pacing, what the image adds beyond the voice — propose 2 contrasting concepts briefly when the choice is consequential).
2. Design Frame 0 using [`factory/VISUAL_HOOK_METHOD.md`](../../../factory/VISUAL_HOOK_METHOD.md) and write a **Visual Continuity Sheet** (`factory/AGENT_ARCHITECTURE.md` §3) before generating shots.
3. Consult [`src/engine/docs/ENGINE_CAPABILITIES.md`](../../../src/engine/docs/ENGINE_CAPABILITIES.md) (intent-to-instrument matrix) and inspect `references/12-vox-pro-benchmark-muta.jpg` / `references/INDEX.md` ONLY to calibrate finish quality — **never copy-paste templates**, and **never force 3D or maps unless they serve the story**.
4. Prepare assets cleanly:
   - **35 mm Cinema shots**: Prefer cohesive `2×2` storyboard grids sliced via `scripts/slice_grid.py` into `public/<slug>/shots/shot-01.jpg...` for strong character/lighting continuity. Validate Frame 0 silently at phone size BEFORE proceeding.
   - **Transparent cutouts**: Cut sprite sheets via `scripts/cut_assets.py --bg-remove auto|green|white` into `public/<slug>/props/` and visually inspect every `*-proof.png`.

---

## Step 3 — Compose in Remotion & Fast Pre-Render Stills Check
1. Read [`src/engine/docs/API_CHEATSHEET.md`](../../../src/engine/docs/API_CHEATSHEET.md) for exact TypeScript props, timing origins (`relative` vs `wipeTiming="absolute"`), transition lifecycle (`autoUnmount` / `until`), and phrase-anchoring helpers (`findCueTime`, `secToFrame`).
2. Create `src/episodes/<slug>/<Name>.tsx` and register it in `src/Root.tsx`:
   - Wrap in `<VoxProStage />` (keep `FilmLook` enabled).
   - Anchor key beats to spoken words (`findCueTime`) where helpful so future audio retakes don't break sync.
   - Use `<VoxCaptions tactile />` (`top={1460}` on Shorts, `top={860}` on Long; pass `hideRanges` during full-page quotes and CTA).
   - Include `<ShortCta />` on Shorts per `factory/CHARTER.md` §4 & `factory/cta/README.md` (or `<VoxCtaCard />` on Long Videos).
   - Pass `autoUnmount` (or `until`) on self-closing overlay transitions (`<InkBlackout />`, `<SlantedSheet />`, `<DiscIris />`).
   - Add ducked `<Bgm />` (and pass `mute={quranMuteFrames(captions.quranRanges, fps)}` whenever the episode includes Quran API recitation so BGM is 100% silent during the Ayah) and purposeful `<SfxTrack />` cues from `public/audio/catalog.json` (zero SFX during Quran windows).
3. **Fast Pre-Render Gate (BEFORE full multi-minute render!)**:
   ```bash
   npm run typecheck
   python scripts/preflight.py --episode <slug> --tsx src/episodes/<slug>/<Name>.tsx
   python scripts/ypp_audit.py --script <script.txt> --source "<chapter.txt>" --tsx src/episodes/<slug>/<Name>.tsx --meta <meta.json> --format <short|long>
   python scripts/preview_stills.py <CompositionId> out/<slug>-stills.jpg --times 0,2.5,14,30,45,60 --fps <30|24>
   ```
   - Inspect `out/<slug>-stills.jpg` via vision (Frame 0, transitions `+2 frames`, quote highlight mid-wipe, CTA join, caption safe zones). Fix any visual/timing defects NOW in 20 seconds instead of burning a 5–8 minute full render!

---

## Step 4 — Render, Master, 4-Dimension QA & Authorized Delivery
```bash
npx remotion render src/index.ts <CompositionId> out/<slug>-raw.mp4    # add --gl=swangle for headless 3D
python scripts/master_audio.py out/<slug>-raw.mp4 out/<slug>-final.mp4
python scripts/review_sheet.py out/<slug>-final.mp4 out/<slug>-review.jpg --cols 4 --rows 3
python scripts/verify_video.py out/<slug>-final.mp4 --profile <short|long> --out out/<slug>-verification.json
```
1. Execute the **4-Dimension Quality Review** (`factory/QUALITY_FRAMEWORK.md`):
   - **Historical & Religious** (verified sources, zero Prophet ﷺ depiction, full *adab*).
   - **Editorial** (first-listen clarity, promise→payoff).
   - **Artistic** (Frame 0, continuity, purposeful visuals, inspect `out/<slug>-review.jpg`).
   - **Technical** (`verification.json` `ok: true`, `-14 ± 1 LUFS`, A/V delta `<= 0.25 s`, listening check on names/quotes).
2. Deliver strictly according to authorized mode (`local`, `shared-git`, or `youtube` via `scripts/upload_youtube.py`). Before any authorized upload, inspect the exact outgoing metadata JSON/CLI description: historical citations are book names and report numbers/pages/chapter locators, not lookup websites/URLs; retain internal evidence URLs, uncertainty, the synthetic-reconstruction disclosure and required media credits. Do not remove unrelated legitimate links or modify a published description without authorization.
3. **Proportional Capitalization**: Keep episode-specific scenes inside `src/episodes/<slug>/`. Promote a new component to `src/engine/` + `TOOLS_CATALOG.md` + `references/` ONLY when it is genuinely reusable across multiple stories.
