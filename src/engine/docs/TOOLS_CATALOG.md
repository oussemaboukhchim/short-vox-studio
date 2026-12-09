# Short VOX Studio — Central Tools & Creative Components Catalog

> **Technical API reference (read AFTER making your artistic direction decision and reviewing `src/engine/docs/ENGINE_CAPABILITIES.md`; see `src/engine/docs/API_CHEATSHEET.md` for copy-paste TypeScript signatures & timing origins).**
> **Anti-Template Rule:** Specialized episode components listed below (`VoxBalanceScale`, `VoxWaxSealDossier`, `VoxTornSplitScreen`, `VoxAccordionTimeline`, etc.) are **examples of past realizations, NOT mandatory templates to copy-paste**. Always keep the channel's **VOX PRO v2** identity, but build bespoke scenes from the engine's primitives whenever the story calls for something fresh.
> **Proportional Capitalization:** Prototype freely inside `src/episodes/<slug>/`. Promote a new component to `src/engine/` (and export from `src/engine/index.ts`), document it below, and add a lightweight JPEG capture (`<= 300 KB`) in `references/` ONLY when it is genuinely reusable across multiple stories.

---

## 1. Remotion Engine Components (`import { ... } from '../../engine'`)

### CinemaStage
- **Path**: `src/engine/vox/CinemaStage.tsx`
- **Use for**: Continuous 35 mm cinematic shot sequencer with Ken Burns, rack focus, handheld shake, golden dust motes, and automatic **blur + golden-darkened veil** whenever `overlayStrength > 0`.
- **Reference**: `references/01-vox-cinema-usayd.jpg`
- **Example**: `<CinemaStage cuts={cuts} overlayStrength={Math.max(mapEnv, quoteEnv)} />`

### VoxCaptions
- **Path**: `src/engine/vox/VoxCaptions.tsx`
- **Use for**: Unified VOX torn-paper Arabic/RTL word-by-word captions (`Amiri`, enlarged active yellow `#efd34b` word, crimson `#9e2f21` solo `dramatic: true` punch, auto-hidden on `hideRanges` during full-page quotes).
- **Reference**: `references/04-vox-captions-style.jpg`
- **Example**: `<VoxCaptions cues={capData.cues} hideRanges={[QUOTE_WINDOW]} />`

### VoxThreeStage
- **Path**: `src/engine/vox/VoxThreeStage.tsx`
- **Use for**: Render Three.js geometry, lights, and a perspective camera on a transparent canvas in the Remotion timeline. Use depth to show a spatial relationship, a change in scale, or how an object is put together.
- **Reference**: `references/11-vox-three-stage.jpg`
- **Example**: `<Sequence from={revealFrame} durationInFrames={60}><VoxThreeStage><SpatialReveal /></VoxThreeStage></Sequence>`

### VoxManuscriptOverlay
- **Path**: `src/engine/vox/VoxOverlays.tsx`
- **Use for**: Full-page archival parchment quote floating over blurred golden cinema, with sequential yellow `multiply` highlighter wipes (`wipeTiming="relative"` default or `wipeTiming="absolute"` for global seconds). Always hide `VoxCaptions` during its window.
- **Reference**: `references/01-vox-cinema-usayd.jpg`
- **Example**: `<VoxManuscriptOverlay from={64.3} to={72.0} env={quoteEnv} wipeTiming="absolute" speaker="..." lines={[...]} />`

### VoxMushafExcerpt *(Mandatory Standard for Quranic Verses)*
- **Path**: `src/engine/vox/VoxMushafExcerpt.tsx`
- **Use for**: **Official Madani Mushaf page excerpt** rendered with authentic King Fahd Complex **QCF V2** page fonts (`public/fonts/qcf-v2/p{page}.woff2`) and exact millisecond word-by-word golden highlighting synced to the Qari's recitation (`captions.quranRanges[].mushaf`, auto-fetched by `scripts/tts_gemini.py` / `scripts/quran_api.py`). **ZERO AI-written Quran text.** Always pair with `<Bgm mute={quranMuteFrames(captions.quranRanges, fps)} />` and hide `<VoxCaptions>` during the recitation window.
- **Example**: `<VoxMushafExcerpt data={quranRange.mushaf as MushafAyahData} audioStartSec={quranRange.start} />`

### VoxBarChartOverlay
- **Path**: `src/engine/vox/VoxOverlays.tsx`
- **Use for**: Tactile VOX two-bar comparison chart with `multiply` bars and animated Arabic/Latin counters over archival parchment.
- **Reference**: `references/01-vox-cinema-usayd.jpg`
- **Example**: `<VoxBarChartOverlay from={95.2} env={chartEnv} title="..." bars={[{label, value}, {label, value}]} />`

### VoxBalanceScale
- **Path**: `src/engine/vox/VoxBalanceScale.tsx`
- **Use for**: Animated archival brass balance scale floating over blurred golden cinema — drops transparent cutouts onto the right pan (worldly temptation/choice 1), then drops the decisive cutout onto the left pan and physically tips the beam with spring physics & golden aura.
- **Reference**: `references/05-vox-balance-scale.jpg`
- **Example**: `<VoxBalanceScale from={52} env={scaleEnv} title="مِيزَانُ الِاخْتِيَارِ" rightPan={{label: 'النَّعِيمُ', payload: <Img ... />}} leftPan={{label: 'الْإِيمَانُ', payload: <Img ... />}} />`

### VoxCtaCard
- **Path**: `src/engine/vox/VoxCtaCard.tsx`
- **Use for**: Animated VOX CTA card for 16:9 Long Videos (or legacy Shorts — new Shorts default to layered `<ShortCta />` per `factory/CHARTER.md` §4). Always pass its window to `<VoxCaptions hideRanges={[...]} />`.
- **Reference**: `references/06-vox-cta-card.jpg`
- **Example**: `<VoxCtaCard from={71.6} env={ctaEnv} headline="اشْتَرِكْ لِتُشَاهِدَ قِصَصَ الصَّحَابَةِ كَامِلَةً!" accentProp={<Img ... />} />`

### VoxTornSplitScreen
- **Path**: `src/engine/vox/VoxTornSplitScreen.tsx`
- **Use for**: Dramatic contrast hook or duality beat (Wealth vs Slavery, Past vs Present, Threat vs Peace) — physically rips a second 35mm cinema plate across the left half of `<CinemaStage />` along a jagged torn-paper seam with dual torn-paper labels.
- **Reference**: `references/07-vox-torn-split-screen.jpg`
- **Example**: `<VoxTornSplitScreen from={0} to={8.6} ripAt={2.55} leftSrc="shots/shot-06.jpg" rightLabel="ثَرَاءُ أَصْبَهَانَ" leftLabel="سُوقُ الرَّقِيقِ!" />`

### VoxAccordionTimeline
- **Path**: `src/engine/vox/VoxAccordionTimeline.tsx`
- **Use for**: Mode-B full-screen archival Polaroid timeline where `<VoxCamera>` travels RTL across taped vintage photos/cutouts connected by crimson stitches (with optional animated counter) before pulling back for the grand reveal.
- **Reference**: `references/08-vox-accordion-timeline.jpg`
- **Example**: `<VoxAccordionTimeline from={30.5} env={tlEnv} headline="مَحَطَّاتُ الرِّحْلَةِ" counterTarget={3000} counterUnit="كِيلُومِتْر" stops={[...]} />`

### VoxWaxSealDossier
- **Path**: `src/engine/vox/VoxWaxSealDossier.tsx`
- **Use for**: Investigative proofs, 3 secret signs, treaties, or historical verification beats — opens a multi-column archival parchment dossier over blurred golden cinema and physically slams crimson/gold wax seal stamps (`VoxWaxSealStamp`) onto each verified column.
- **Reference**: `references/09-vox-wax-seal-dossier.jpg`
- **Example**: `<VoxWaxSealDossier from={93.6} env={dossierEnv} title="مَلَفُّ التَّحَقُّقِ" headerProp={<Img ... />} columns={[...]} />`

### VoxProStage / VoxProStrip / VoxStickerProp / VoxHandDrawnCircle / VoxHandDrawnArrow
- **Path**: `src/engine/vox/VoxProTactile.tsx`
- **Use for**: **VOX PRO v2 tactile motion standard** — wraps any Short or Long Video with live 6 fps `<CollageFilters />` boil (`#tornFibre`, `#stickerTorn`, `#markerEdge`, `#pencil`, `#crayon`, `#warp`, `#duoRed`) + `<FilmLook />` grain, hand-torn paper-fiber strips (`VoxProStrip`), thick torn-sticker cutout props (`VoxStickerProp`), and animated 12 fps waxy pencil circles/arrows (`VoxHandDrawnCircle`, `VoxHandDrawnArrow`). Pair with `<VoxCaptions tactile />` and physical transitions (`InkBlackout`, `SlantedSheet`, `TileMosaic`, `WhipBoard`, `CutCamera`).
- **Reference**: `references/10-vox-pro-tactile.jpg`
- **Example**: `<VoxProStage><CutCamera ...><VoxStickerProp src="props/chain.png" entrance="stamp" /><VoxHandDrawnCircle cx={960} cy={520} rx={220} ry={220} progress={p} /></CutCamera><VoxCaptions cues={cues} tactile /></VoxProStage>`

### VoxPaperSheet / VoxTornBanner / VoxChannelBadge
- **Path**: `src/engine/vox/VoxOverlays.tsx`
- **Use for**: Reusable vintage parchment card (`textures/paper-vintage.jpg` + subtle grid), torn-paper headline strip, and top channel pill badge.
- **Reference**: `references/01-vox-cinema-usayd.jpg`

### BezierTraveler
- **Path**: `src/engine/vox/SemanticMotion.tsx`
- **Use for**: Semantic journey motion — animates transparent cutout props (packets, caravans, letters) hopping along a drawn cubic Bezier route with stagger and subtle tilt.
- **Reference**: `references/02-collage-journey.jpg`
- **Example**: `<BezierTraveler fromFrame={30} durationFrames={45} p0={[180,900]} p1={[380,720]} p2={[680,1040]} p3={[900,820]} items={[...]} />`

### CauseRibbon
- **Path**: `src/engine/vox/SemanticMotion.tsx`
- **Use for**: Semantic cause→effect motion — grows a colored paper ribbon from origin to target, then springs a transparent cutout payload onto the tip.
- **Reference**: `references/03-collage-cause-ribbons.jpg`
- **Example**: `<CauseRibbon fromFrame={15} origin={[540,820]} control={[320,690]} target={[250,560]} color="#c84c38" payload={<Img ... />} />`

### SplitMergeGroup
- **Path**: `src/engine/vox/SemanticMotion.tsx`
- **Use for**: Semantic fragmentation/convergence — splits 1 element into N transparent cutouts (`mode="split"`) or merges N cutouts back into 1 (`mode="merge"`).
- **Reference**: `references/02-collage-journey.jpg`

### PathReveal
- **Path**: `src/engine/vox/PathReveal.tsx`
- **Use for**: Smooth SVG stroke reveal (`@remotion/paths`) for historical travel routes on `public/geo/hijaz-map.json` or custom SVG annotations.
- **Reference**: `references/01-vox-cinema-usayd.jpg`

### ArabicText
- **Path**: `src/engine/vox/ArabicText.tsx`
- **Use for**: Offline RTL Arabic typography (`face="amiri"` or `face="plex"`) using bundled local TTF fonts (`public/fonts/`), zero external network calls.
- **Reference**: `references/04-vox-captions-style.jpg`

### Timing Helpers (`findCueTime`, `secToFrame`, `shiftCuesAfterRange`)
- **Path**: `src/engine/vox/timing.ts`
- **Use for**: Anchor scene cuts, overlays, and SFX to spoken Arabic words inside `captions.json` (ignoring diacritics) so compositions survive TTS retakes cleanly.
- **Reference**: `src/engine/docs/API_CHEATSHEET.md`
- **Example**: `const hit = findCueTime(captions.cues, 'صدق سلمان'); const f = secToFrame(hit?.start ?? 42, fps);`

### CollageKit (`VoxCamera`, `SLAP`, `FilmLook`, `ColorField`, `Mark`, `transitions`, `map` / `regionProjection`, `voxbold`)
- **Path**: `src/engine/collage/`
- **Use for**: Keyframed camera zoom/pan (`VoxCamera`), snappy collage spring landings (`SLAP`), analog film grain (`FilmLook`), D3/TopoJSON historical maps (`LandMap` + `regionProjection(width, height, HEJAZ_LEVANT_BOX)`), physical transitions with `autoUnmount`/`until` (`transitions.tsx`), and ransom-note bold strips (`voxbold.tsx`).
- **Reference**: `references/02-collage-journey.jpg`, `references/03-collage-cause-ribbons.jpg`

### Bgm & SfxTrack
- **Path**: `src/engine/collage/audio.tsx` + `public/audio/catalog.json`
- **Use for**: Auto-ducking documentary music bed (`4` MP3 tracks) and frame-accurate sound design (`22` events × `3` variants = `60` WAV SFX).
- **Example**: `<Bgm src="audio/bgm/desert_history_calm.mp3" duck={voRanges} />` + `<SfxTrack cues={[{at: 12, event: 'mapFly'}]} />`

---

## 2. Production CLI Tools (`scripts/`)

| Script | Purpose | Quick Usage |
| :--- | :--- | :--- |
| `scripts/factory_cli.py` | 60-story queue (Short & Long), lock-protected state, artifact checkpoints, invalidation, progressive `next`, `doctor`, scoped commits | `python scripts/factory_cli.py next` |
| `scripts/preflight.py` | Read-only environment, FFmpeg/FFprobe, Chromium, Whisper cache, CTA, credential & episode asset preflight | `python scripts/preflight.py --episode 05-short-01` |
| `scripts/preview_stills.py` | Fast pre-render key-frame still contact sheet via `remotion still` (~15-30 s before full render) | `python scripts/preview_stills.py StarterShort out/stills.jpg --frames 0,60,120` |
| `scripts/tts_gemini.py` | Gemini TTS (`gemini-3.8-flash-tts` Mako/Puck, inline `[bracket]` cues, retry/backoff, SHA-256) | `python scripts/tts_gemini.py --script s.txt --out out.wav` |
| `scripts/align_whisper.py` | Word-level Arabic/FR/EN alignment (`faster-whisper` + FFmpeg PCM) | `python scripts/align_whisper.py --audio a.wav --out captions-raw.json --lang ar` |
| `scripts/sync_captions_text.py` | Maps exact vocalized Arabic source text + tashkil onto Whisper timings with `alignmentStats` drift diagnostics | `python scripts/sync_captions_text.py --raw captions-raw.json --script s.txt --out captions.json` |
| `scripts/cut_assets.py` | Transparent sprite-sheet cutter (+ exterior-only flood-fill `--bg-remove`, per-tile grid mode & proof cards) | `python scripts/cut_assets.py sheet.png --auto-grid 2x2 out/ --bg-remove auto` |
| `scripts/slice_grid.py` | Slices `2x2` / `MxN` cinema storyboard grids into `shot-01.jpg..NN.jpg` | `python scripts/slice_grid.py grid.jpg public/ep/shots --grid 2x2` |
| `scripts/generate_bgm.py` | Procedural 100% copyright-free ambient documentary BGM generator | `python scripts/generate_bgm.py --preset desert_history_calm --out bgm.mp3` |
| `scripts/master_audio.py` | Two-pass EBU R128 loudnorm (`-14 LUFS`, `-2.0 dBTP`) for YouTube | `python scripts/master_audio.py out/raw.mp4 out/final.mp4` |
| `scripts/review_sheet.py` | Generates clean tiled review contact sheet JPEG from any MP4 | `python scripts/review_sheet.py out/final.mp4 out/review.jpg` |
| `scripts/verify_video.py` | Checks resolution, fps, A/V sync delta, integrated LUFS, and true peak warnings | `python scripts/verify_video.py out/final.mp4 --out out/verification.json` |
| `scripts/ypp_audit.py` | Internal static pre-check (modern prose overlap, pre-TTS duration estimate, stuck transition & manuscript timing traps, VOX identity) | `python scripts/ypp_audit.py --script s.txt --source src.txt --tsx Ep.tsx --meta meta.json` |
| `scripts/upload_youtube.py` | YouTube Data API v3 resumable upload (`.env`-aware, private receipt guard, server-confirmed status/schedule) | `python scripts/upload_youtube.py --video out/final.mp4 --meta meta.json` |

---

## 3. Template for Newly Invented Tools / Components

Append new inventions in Section 1 (components) or Section 2 (CLI scripts) using this exact format so `factory_cli.py next` discovers them automatically:

```markdown
### <ComponentName>
- **Path**: `src/engine/vox/<FileName>.tsx`
- **Use for**: <1-sentence explanation of the storytelling beat this solves>
- **Reference**: `references/<NN>-<slug>.jpg`
- **Example**: `<ComponentName ... />`
```
