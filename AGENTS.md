# AGENTS.md — Short VOX Studio (Autonomous 60-Story Shorts Factory)

`short-vox-studio` is a cross-platform (Linux cloud + Windows) Remotion + Python autonomous studio for producing **Arabic VOX-style historical Shorts (9:16) and Long Videos (16:9)** from the 60 biographies in `Rijel hawla al rassoul/`.

For Short ideas, writing and editorial review, use the [goal-driven-historical-shorts skill](.agents/skills/goal-driven-historical-shorts/SKILL.md) and its three references. Use the full chapter and the scope of the user's request to select the deliverable. When the request is for editorial work alone, deliver the ideas or scripts here. The factory protocol below applies when running production.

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
     - Review the undelivered script against the current story and YouTube criteria in `factory/SCRIPT_EXTRACTION_METHOD.md`. Record the review in the report. If an AI-generated narration needs revision, redo the narration and the checkpoints that depend on it.
   - **`REGISTER_MANUAL_SCRIPTS`** *(User manually pushed scripts for a story)*:
     - Respect the user's manual scripts (`manual: true`), never overwrite them, register via `factory_cli.py register-scripts`, and push.
   - **`GENERATE_SCRIPTS`** *(No scripts exist yet for the next story `01..60`)*:
     - Apply the writing skill to the full chapter in `source_file`. Verify the selected events and quotations before drafting a publishable script. Follow `factory/SCRIPT_EXTRACTION_METHOD.md` for studio delivery, including source citations and placement of the layered `<ShortCta />`.
     - Generate **up to 10 complete, faithful stories in vocalized Arabic**. Score each for YouTube reach using the method's `/10` rubric and record `editorial_pass`. Save `factory/stories/NN/scripts.json` using `script_file` without forcing `visual_modes`. Register via `factory_cli.py register-scripts`, which requires both **`>= 8/10`** and a passed editorial review for new evaluated drafts, and **push immediately**.
   - **`START_SHORT`** *(Next `TODO` Short is ready)*:
     - Check `script_file` and `script_origin` returned by `factory_cli.py next`. If `script_origin == "MANUAL"`, keep the script untouched. If `script_origin == "AI_GENERATED"` and the queued `.txt` reads flat/academic or contains an old spoken CTA inline, elevate it to the **`factory/references/khalid-muta-banner.txt`** & **`hudhayfa-ibn-mihsan-v2.txt`** narrative standard before TTS.
     - Log the mandatory **ENTRY trace** and push **before** doing heavy work:
       ```bash
       python scripts/factory_cli.py enter <short-id> --agent <your-agent-name>
       python scripts/factory_cli.py push-checkpoint -m "enter(<short-id>): claim Short"
       ```
     - Before TTS, read the draft aloud and apply the reference-level review in `factory/SCRIPT_EXTRACTION_METHOD.md`, using the approved Abu Dharr draft alongside the existing benchmarks. Check first-listen clarity, timing of context, the turning point and whether the ending fulfils the opening promise. Check fidelity to the studio charter. Record the review in the report. Revise and rescore AI-generated drafts that fail. If the draft still fails the review or falls below 8/10, record a `BLOCKED` exit with the reason.
3. **Checkpoint + Git Push After EVERY Major Stage** *(so quota exhaustion NEVER loses work)*:
   After each stage (`TTS_DONE`, `ALIGNED`, `ASSETS_READY`, `COMPOSED`, `RENDERED`, `MASTERED`, `VERIFIED`, `DELIVERED`):
   ```bash
   python scripts/factory_cli.py checkpoint <short-id> --step <STEP> --note "concise detail"
   python scripts/factory_cli.py push-checkpoint -m "checkpoint(<short-id>): <STEP>"
   ```
   Attach `--verification <verification.json>` to `VERIFIED` and `--receipt <private-receipt.json>` to `DELIVERED` for YouTube. Use `--local-delivery <final.mp4>` only for local-only delivery. Keep private resumable receipts outside Git.
4. **Mandatory EXIT Trace**:
   Once the Short is rendered, mastered (`-14 LUFS`), visually verified, and uploaded/delivered:
   ```bash
   python scripts/factory_cli.py exit <short-id> --status DONE --note "All checkpoints and delivery confirmed"
   python scripts/factory_cli.py push-checkpoint -m "exit(<short-id>): DONE"
   ```

---

## 2. Self-Evolving Creative Engine (Artistic-First, Anti-Template)

1. **Know Every Technical Capability Without Copying Templates**:
   - After locking the narration, **make your artistic direction decision FIRST from the story alone** (emotion, pacing, opening visual hook per `factory/VISUAL_HOOK_METHOD.md`, visual metaphors, spatial staging) — **BEFORE** browsing `references/*.jpg` or pre-built components.
   - Read **`src/engine/docs/ENGINE_CAPABILITIES.md`** to see **everything the engine can do technically** across its 9 capabilities (35 mm cinema, transparent cutout sheets, Three.js 3D, D3 maps/data, graphic Arabic typography, VOX PRO v2 SVG filters/textures, 12 fps & semantic motion + physical transitions, 60 SFX + BGM audio, layered CTA) so you can execute **your own artistic vision** freely.
   - `python scripts/factory_cli.py next` automatically prints `studio_inventory` (CLI scripts, engine capabilities doc, component reference, 22 SFX events & 4 BGM beds, visual references).
   - **Never read old completed `factory/reports/*.md` to discover tools**, and **NEVER treat `references/*.jpg` or existing episode components in `TOOLS_CATALOG.md` as mandatory templates to copy-paste** — they exist only to show visual finish quality and technical APIs.
2. **Creative Freedom & Mandatory Capitalization**:
   - You are **encouraged to invent new reusable Remotion components/effects** (e.g. tilting justice scale, unfolding timeline, wax seal stamp, custom animated diagram) or **new CLI tools** whenever a story deserves a fresh visual idea.
   - Whenever you create a new tool or creative component, you MUST immediately capitalize it so the next agent sees it on Turn 1:
     1. Make it generic and export it from `src/engine/index.ts` (or save CLI scripts in `scripts/` with a 1-line module docstring).
     2. Add its entry using the exact standard template in **`src/engine/docs/TOOLS_CATALOG.md`**.
     3. Save a lightweight JPEG capture (`<= 300 KB`, max width `1400 px`, never `.mp4`) in **`references/<NN>-<slug>.jpg`** and add one row to **`references/INDEX.md`**.
     4. Commit & push via `python scripts/factory_cli.py push-checkpoint -m "feat(engine): add <Name> + reference"`.

---

## 3. Non-Negotiable Content & Style Rules
1. **Strict Islamic Vision, *Adab* & Source Fidelity Charter (Mandatory on All 60 Stories)**:
   - **Sahabi Identity Upfront (`0–12 s`)**: Explicitly identify the protagonist as a Companion (**الصَّحَابِيُّ الجَلِيلُ <الاسم> رَضِيَ اللَّهُ عَنْهُ**) within the opening 10–15 seconds — never leave the viewer guessing for 30–60 seconds whether the story is about a Sahabi. Always honor Companions with **`رَضِيَ اللَّهُ عَنْهُ`**.
   - **Explicit Naming & *Adab* for the Prophet ﷺ**: Whenever attributing ANY action, statement, or scene to the Prophet ﷺ, **explicitly name him** (**`رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`** or **`النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`**) — **NEVER** use an ambiguous implicit pronoun that talks about the Prophet ﷺ without naming him (e.g., never say *"he told his companions to eat"* without explicitly saying *"فَقَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ لِأَصْحَابِهِ"*). Always write/speak the full blessing (`صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`).
   - **Zero Visual Depiction of the Prophet ﷺ**: **NEVER** visually depict the Prophet ﷺ (no face, silhouette, or ambiguous human hand/body shot during lines describing his actions — use calligraphy, architecture, natural light, or archival paper/dossier graphics). Dignified, sober 35 mm cinema portrayals of Sahaba faces are permitted.
   - **100 % Source Fidelity & Original Rewriting (YPP Copyright-Safe)**: Use `Rijel hawla al rassoul/NN - <Nom>.txt` strictly as a factual reference — every fact, chronological step, place name, and classical quote MUST match, **NEVER** invent modern figures or fabricate dialogue. **HOWEVER**, Khaled Mohammed Khaled's modern literary prose (died 1996) is **NOT public domain**: **NEVER** copy verbatim phrases (>= 8 words) from his modern prose (direct classical hadiths/verses/historical quotes are fine), and **NEVER** credit *"من كتاب رجال حول الرسول لخالد محمد خالد"* on-screen or in descriptions — cite only the classical public-domain primary sources (*سيرة ابن هشام، الطبقات الكبرى لابن سعد، مسند الإمام أحمد، سير أعلام النبلاء للذهبي*). Always pass `python scripts/ypp_audit.py` before TTS and before upload.
   - **Authentic Islamic Vision (*الرؤية الإسلامية*)**: Present the Companions as examples for Muslim viewers through their verified words, choices and actions. Let those scenes and their outcome reveal the qualities worth emulating. Keep this purpose implicit in the narration. Preserve the spiritual core of each biography (*التوحيد، الإيمان، اتّباع السنة، الزهد لله*).
2. **Unified VOX Visual Identity**:
   - **Opening image for Shorts**: Follow [`factory/VISUAL_HOOK_METHOD.md`](factory/VISUAL_HOOK_METHOD.md) before choosing shots or effects. **NEVER open on a calm back-view walking shot or empty landscape** — Frame 0 MUST show immediate front/three-quarter human expression, active gesture, or visual conflict paired with a VOX PRO v2 graphic hook (`0–3 s`). Validate frame zero silently at phone size, then check it with the first spoken line.
   - **Unified VOX PRO v2 Visual Identity (Mandatory Quality Bar — inspect `references/12-vox-pro-benchmark-muta.jpg` and the 12 captures in `references/` via image vision AFTER choosing your story's artistic direction, ONLY to calibrate finish quality, visual density & typography hierarchy — NEVER copy-paste any episode's layout or components)**:
     - Wrap every composition in `<VoxProStage />` (NEVER pass `showFilmLook={false}` — live 6 fps `<CollageFilters />` + analog `<FilmLook />` grain/vignette are part of the channel's signature identity).
     - Use **one consistent VOX torn-paper subtitle style** (`<VoxCaptions tactile top={1460} />` — ALWAYS keep `top` in `1420..1480`, NEVER `< 1380` across the hero's chest; `Amiri` bold with real `#tornFibre` frayed paper edges, enlarged active spoken word in `#efd34b` yellow with 12 fps wobble, dramatic single-word climax in `#9e2f21` crimson).
     - **Hard Anti-Slideshow Floor (enforced by `ypp_audit.py` — 100 % artistic freedom, ZERO copy-paste)**: NEVER deliver a plain AI photo slideshow with only 1 floating card or 1–2 text labels. Every Short MUST freely combine from **`src/engine/docs/ENGINE_CAPABILITIES.md`**:
       1. At least **2 distinct visual capability pillars** beyond bare cinema + text strips (chosen to fit THIS story: transparent cutout `props/*.png` via `cut_assets.py` + `<VoxStickerProp />`, waxy pencil annotations `<VoxHandDrawnCircle />` / `<VoxHandDrawnArrow />` / `#markerEdge`, 3D `<VoxThreeStage />` or D3 map / `<PathReveal />` / `<VoxCamera />`, or a dedicated full-bleed **Mode-B** archival parchment/Polaroid/sourced Hadith board).
       2. At least **2 physical VOX transitions** (`<SlantedSheet>`, `<InkBlackout>`, `<TileMosaic>`, `<WhipBoard>`, `<CutCamera>`) — no bare fade-only cuts.
       3. Broadcast sound design: **`>= 12` frame-accurate `<SfxTrack />` cues** + ducked `<Bgm />`.
   - **Never duplicate subtitles during full-page quotes or CTA cards**: whenever `<ShortCta />`, `<VoxManuscriptOverlay />`, or `<VoxCtaCard />` is visible, pass its `{from, to}` window to `<VoxCaptions hideRanges={[...]} />`.
   - **Short ending and official layered `<ShortCta />` (Standard Default)** — Include the official layered **`<ShortCta />`** ([CTA guide](factory/cta/README.md): separate source video, voice, and timed captions) as the standard default on every Short: either at a natural mid-roll cliffhanger pause (for looping Shorts, keeping dialogue questions and answers together) or as the ending CTA after the conclusion (for non-looping Shorts). Only omit `<ShortCta />` when the user explicitly requests a CTA-free Short.
   - **Blur + golden-darken live backgrounds behind large overlays**: pass `overlayStrength` to `<CinemaStage />` whenever a large VOX Map, Manuscript, Dossier, Balance Scale, or Bar Chart floats on screen.
   - **No static slideshows**: combine 35 mm photorealistic cinema cuts (never flat cartoon slides or dark SaaS dashboards), transparent-background cutout sprite animations (`cut_assets.py` + `<BezierTraveler>`, `<CauseRibbon>`, `<SplitMergeGroup>`), archival overlays, and frame-accurate `<SfxTrack />`.
   - **Same Channel Identity, Zero Copy-Paste of Components (Artistic Freedom & YPP)**: ALWAYS preserve the channel's unified **VOX PRO v2 × 35 mm** identity (palette, `<VoxProStage />` tactile filters/grain, offline `Amiri`/`Plex` typography, `<VoxCaptions tactile />`, Islamic ethics), **NEVER** copy-paste pre-built components (`VoxBalanceScale`, `VoxWaxSealDossier`, `VoxTornSplitScreen`, etc.) from previous episodes as a checklist. Let the story's artistic direction choose the exact mix of capabilities from **`src/engine/docs/ENGINE_CAPABILITIES.md`** (bespoke compositions built from primitives, 35 mm cinema, transparent cutouts, Three.js 3D, D3 maps, kinetic graphic text, custom SVG annotations) so every Short feels unmistakably from the same studio yet uniquely directed.
3. **Security & Git Hygiene**:
   - **NEVER** commit API keys, `.env`, YouTube OAuth files (`client_secret*.json`, `youtube_token.json`), `node_modules/`, `.venv/`, or episode renders. Track the compact CTA source archive at `factory/cta/cta-sources.zip`.

---

## 4. Repository Map
- `Rijel hawla al rassoul/` — All 60 Arabic biography source files (`01` → `60`).
- `factory/` — Autonomous state (`state.json`), ENTRY/EXIT ledger (`LEDGER.md`), per-Short reports (`reports/*.md`, only for resuming interrupted Shorts), story scripts (`stories/NN/scripts.json`), narrative style references (`references/*.txt`), reusable layered CTA source archive (`cta/README.md`, `cta/cta-sources.zip`), opening image guide (`VISUAL_HOOK_METHOD.md`), Shorts script method (`SCRIPT_EXTRACTION_METHOD.md`), and 16:9 Long-Form blueprint (`LONG_VIDEO_METHOD.md`).
- `src/engine/docs/ENGINE_CAPABILITIES.md` — **Artistic-First guide to all 9 technical capabilities of the engine** (read after choosing narration to build bespoke scenes in VOX PRO v2 identity without copy-pasting components).
- `src/engine/docs/TOOLS_CATALOG.md` & `MOTION_RECIPES.md` — Technical API reference & staging recipes for engine primitives, components, and CLI tools.
- `references/` — Lightweight JPEG finish-quality references (`01`..`11` + agent captures) and living `INDEX.md`.
- `src/engine/vox/` — VOX PRO v2, Cinema, 3D & Arabic toolkit (`VoxProTactile`, `VoxThreeStage`, `ArabicText`, `VoxCaptions`, `CinemaStage`, `VoxOverlays`, `SemanticMotion`, `PathReveal`, plus past episode component examples).
- `src/engine/collage/` — Tactile paper collage engine (`filters`, `VoxCamera`, `SLAP`, `POP`/`STAMP`, `FilmLook`, `ColorField`, `editorial`, `map`, `data`, `transitions`, `voxbold`, `Bgm`, `SfxTrack`).
- `src/cta/` — Reusable layered Short CTA (`ShortCta.tsx`, `captions.json`).
- `public/` — Shared offline fonts (`fonts/`), vintage paper textures (`textures/paper-vintage.jpg`), Hijaz GeoJSON (`geo/hijaz-map.json`), and `audio/catalog.json` (**60 SFX: 22 events × 3 variants** + **4 BGM beds**).
- `scripts/` — Cross-platform Python CLI pipeline (`factory_cli.py`, `tts_gemini.py`, `align_whisper.py`, `sync_captions_text.py`, `cut_assets.py`, `slice_grid.py`, `generate_bgm.py`, `master_audio.py`, `review_sheet.py`, `verify_video.py`, `ypp_audit.py`, `upload_youtube.py`).

---

## 5. Production Commands Reference

```bash
# 1. Narration (Gemini TTS — inline [bracket] cues only, no systemInstruction)
python scripts/tts_gemini.py --script factory/stories/01/01-short-01.txt --out public/generated/01-short-01/narration.wav --model gemini-3.8-flash-tts --voice Mako --temperature 2.0

# 2. Word-level Arabic alignment
python scripts/align_whisper.py --audio public/generated/01-short-01/narration.wav --out src/episodes/01-short-01/captions.json --lang ar --max-words 4

# 3. Visual assets (cinema grids & transparent cutout sheets)
python scripts/slice_grid.py raw/grid-a.jpg public/01-short-01/shots --grid 2x2 --start-index 1
python scripts/cut_assets.py raw/sheet.png --auto-grid 2x2 --names a.png,b.png,c.png,d.png public/01-short-01/props --bg-remove auto

# 4. Typecheck, YPP compliance gate, render, master, verify, upload
npm run typecheck
python scripts/ypp_audit.py --script factory/stories/01/01-short-01.txt --source "Rijel hawla al rassoul/01 - خالد بن الوليد.txt" --tsx src/episodes/01-short-01/Episode.tsx --meta factory/stories/01/01-short-01-meta.json --format short
npx remotion render src/index.ts <CompositionId> out/01-short-01-raw.mp4
python scripts/master_audio.py out/01-short-01-raw.mp4 out/01-short-01-final.mp4
python scripts/review_sheet.py out/01-short-01-final.mp4 out/01-short-01-review.jpg --cols 4 --rows 3
python scripts/verify_video.py out/01-short-01-final.mp4 --profile short --out out/01-short-01-verification.json
python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --meta factory/stories/01/01-short-01-meta.json --verification out/01-short-01-verification.json --schedule-after-verification
```
