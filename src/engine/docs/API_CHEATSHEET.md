# Short VOX Studio — Remotion Engine API Cheatsheet

> **Exact TypeScript/JSX contracts** for Technical Producers & Composers. Read this when coding `<Episode>.tsx` to avoid typecheck retries, stuck transitions, and timing mismatches. All exports come from `'../../engine'` (except `ShortCta` from `'../../cta/ShortCta'`).

---

## 1. Timing Origin Contract (READ FIRST — Prevents #1 Montage Bug!)

| Component | Window Props (Global Seconds) | Inner Event Props | Unit Origin of Inner Props |
| :--- | :--- | :--- | :--- |
| `<CinemaStage cuts={...} />` | `cut.from`, `cut.to` (global sec) | — | Global sec |
| `<VoxCaptions />` | `cue.start`, `cue.end`, `hideRanges[{from,to}]` | `word.start`, `word.end` | Global sec |
| `<VoxManuscriptOverlay />` | `from`, `to` (global sec) | `lines[].wipeFrom`, `wipeTo` | **Relative sec after `from`** by default; pass **`wipeTiming="absolute"`** for global sec! |
| `<VoxTornSplitScreen />` | `from`, `to` (global sec) | `ripAt` | **Global sec** |
| `<VoxBalanceScale />` | `from` (global sec) | `rightDropAt`, `leftDropAt`, `tipAt` | **Relative sec after `from`** |
| `<VoxWaxSealDossier />` | `from` (global sec) | `columns[].openAt`, `sealAt` | **Relative sec after `from`** |
| `<VoxAccordionTimeline />` | `from` (global sec) | `stops[].activateAt`, `pullbackAt` | **Relative sec after `from`** |
| `<VoxProStrip />` / `<VoxStickerProp />` | `enterFrame` | — | **Frame index** (integer) |
| `<InkBlackout />` / `<SlantedSheet />` / `<DiscIris />` / `<TileMosaic />` | `frame`, `start`, `dur`, `until` | — | **Frame index** (integer) |
| `<Bgm />` / `<SfxTrack />` | `duck[{from,to}]`, `cues[{at}]` | — | **Frame index** (integer) |

### Phrase-Anchored Timing Helpers (`src/engine/vox/timing.ts`)
Avoid brittle hardcoded seconds that break if TTS is re-synthesized:
```tsx
import {findCueTime, secToFrame, frameToSec, shiftCuesAfterRange} from '../../engine';

const climax = findCueTime(captions.cues, 'صدق سلمان'); // ignores tashkil & punctuation -> {start, end} | null
const climaxFrame = secToFrame(climax?.start ?? 42.0, fps);
const shiftedCues = shiftCuesAfterRange(rawCues, 56.8, 2.18, {from: 49.1, to: 56.8});
```

---

## 2. Stage, Cinema, Captions & CTA

```tsx
import {
  VoxProStage, CinemaStage, VoxCaptions, NarrationTrack,
  windowEnvelope, voxReveal, type CinemaShotCut, type VoxCaptionCue,
} from '../../engine';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';

// 1. Mandatory root wrapper (never pass showFilmLook={false})
<VoxProStage boilHoldFrames={4} filmGrain={0.09} filmVignette={0.44}>
  {/* 2. Continuous 35mm backdrop; overlayStrength (0..1) blurs & golden-darkens behind overlays */}
  <CinemaStage cuts={cuts} overlayStrength={quoteEnv} dust />

  {/* 3. Unified VOX PRO v2 subtitles (portrait tactile defaults to top=1460; keep 1420..1480 on Shorts) */}
  <VoxCaptions
    cues={captions.cues as VoxCaptionCue[]}
    tactile
    top={1460}
    hideRanges={[QUOTE_WIN, CTA_WIN]}
  />

  {/* 4. Layered Short CTA: ending=false -> 300f (10.0s mid-roll); ending=true -> 273f (9.1s ending) */}
  <Sequence from={ctaStart} durationInFrames={shortCtaDurationInFrames(true)}>
    <ShortCta ending pictureDelayFrames={15} />
  </Sequence>

  {/* 5. Checked narration loader (throws if public/<file> is missing) */}
  <NarrationTrack file="05-short-01/narration.flac" />
</VoxProStage>
```

---

## 3. Physical VOX Transitions (`src/engine/collage/transitions.tsx`)

> **CRITICAL LIFECYCLE RULE**: Always pass **`autoUnmount`** (or `until={endFrame}`) on self-closing overlay transitions (`<InkBlackout />`, `<SlantedSheet />`, `<DiscIris />`) so they unmount cleanly after finishing and never stay covering the screen!

```tsx
import {InkBlackout, SlantedSheet, TileMosaic, WhipBoard, CutCamera, DiscIris} from '../../engine';

// Overlay wipe (no children) -> MUST pass autoUnmount (or until={endFrame})
<InkBlackout frame={frame} start={300} dur={14} color="#090706" autoUnmount />
<SlantedSheet frame={frame} start={380} color="#f5e9cc" autoUnmount />
<DiscIris frame={frame} start={420} dur={11} autoUnmount />

// Scene reveal wrapper (WITH children) -> stays mounted while revealing children (or pass until={endFrame})
<SlantedSheet frame={frame} start={380} until={620} color="#ebdcb9">
  <NextScene />
</SlantedSheet>

// Tile-mosaic swap: render Scene A underneath, wrap Scene B inside TileMosaic
<TileMosaic frame={frame} start={450} dur={10} cols={8} rows={6} seed="swap1">
  <SceneB />
</TileMosaic>

// CutCamera wrapper (t = frame relative to shot start, dur = shot length in frames)
<CutCamera t={localFrame} dur={shotFrames} fromScale={1.06} fromX={-3}>
  <SceneContent />
</CutCamera>

// WhipBoard wrapper (step = drawing index at 12fps, steps = total drawings in shot)
<WhipBoard step={Math.floor(localFrame / 2)} steps={Math.floor(shotFrames / 2)} dirIn={-1} dirOut={-1}>
  <BoardContent />
</WhipBoard>
```

---

## 4. Tactile Overlays, Cutouts & Annotations

```tsx
import {
  ArabicText, VoxProStrip, VoxStickerProp,
  VoxHandDrawnCircle, VoxHandDrawnArrow,
  VoxManuscriptOverlay, VoxPaperSheet, VoxTornBanner,
} from '../../engine';

// Torn-paper Arabic headline strip
<VoxProStrip bg="#9e2f21" color="#fff3d9" fontSize={54} rotate={-1.5} enterFrame={0} entrance="pop">
  مَاذَا حَدَثَ؟
</VoxProStrip>

// Transparent cutout PNG with torn white sticker border (src relative to public/)
<VoxStickerProp src="05-short-01/props/bowl.png" height={260} enterFrame={90} entrance="stamp" baseRotate={-4} />

// Waxy pencil circle & crayon arrow (width/height default automatically to composition width/height!)
<VoxHandDrawnCircle cx={540} cy={680} rx={200} ry={200} progress={p} color="#d6281c" strokeWidth={11} />
<VoxHandDrawnArrow d="M 820 520 Q 740 600 660 660 M 690 630 L 660 660 L 700 665" progress={p} color="#efd34b" />

// Archival manuscript quote (explicit wipeTiming avoids global vs relative confusion!)
<VoxManuscriptOverlay
  from={43.56}
  to={52.66}
  env={quoteEnv}
  wipeTiming="absolute"
  speaker="رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ"
  lines={[
    {text: '«إِنَّ لِرَبِّكَ عَلَيْكَ حَقًّا', wipeFrom: 44.1, wipeTo: 46.2},
    {text: 'فَأَعْطِ كُلَّ ذِي حَقٍّ حَقَّهُ»', wipeFrom: 49.0, wipeTo: 51.8},
  ]}
/>
```

---

## 5. Audio: `<Bgm />` & `<SfxTrack />` (`src/engine/collage/audio.tsx`)

```tsx
import {Bgm, SfxTrack, type SfxCue, type DuckRange} from '../../engine';

// BGM uses levelDb (NOT baseVolume) and duck ranges in FRAMES (not seconds!)
const voDuck: DuckRange[] = [{from: 0, to: ctaStart}];
<Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-14} duck={voDuck} duckDb={-8} fadeIn={6} fadeOut={24} />

// SfxTrack cues use {at (frame), event (SfxEvent), db?, variant?} — NOT {frame, gain}!
const sfxCues: SfxCue[] = [
  {at: 0, event: 'titleHit', db: -12},
  {at: 180, event: 'scribble', db: -18},
  {at: 380, event: 'pageTurn', db: -16},
  {at: 420, event: 'highlight', db: -20},
];
<SfxTrack cues={sfxCues} />

// Quran API recitation Adab (Official Option 1 QCF V2 Madani Mushaf Standard):
// 1. NEVER type or hardcode Quranic text in TSX — always render <VoxMushafExcerpt /> from captions.quranRanges[].mushaf!
// 2. Completely silence BGM during Quran ranges via quranMuteFrames(...) and hide <VoxCaptions> during the Mushaf window.
import {VoxMushafExcerpt, type MushafAyahData, quranMuteFrames} from '../../engine';
const quranRange = captions.quranRanges[0];
<VoxMushafExcerpt data={quranRange.mushaf as MushafAyahData} audioStartSec={quranRange.start} />
<Bgm
  src="audio/bgm/documentary_atelier.mp3"
  levelDb={-10}
  mute={quranMuteFrames(captions.quranRanges, fps)}
/>
```
All 22 valid `SfxEvent` names (`public/audio/catalog.json`): `popIn`, `shapePop`, `slam`, `stamp`, `whip`, `slide`, `poseJump`, `typeOn`, `scribble`, `mosaic`, `inkBlackout`, `glitch`, `payoff`, `pump`, `burst`, `highlight`, `pageTurn`, `printLand`, `typewriter`, `mapFly`, `titleHit`, `seal`.

---

## 6. Spatial 3D, D3 Historical Maps & Semantic Motion

```tsx
import {
  VoxThreeStage, LandMap, MapRoute, regionProjection, HEJAZ_LEVANT_BOX,
  PathReveal, VoxCamera, BezierTraveler, CauseRibbon, SplitMergeGroup,
} from '../../engine';

// Historical Arabia / Levant / Persia / Abyssinia D3 map (no borders, Natural Earth 50m)
const proj = regionProjection(width, height, HEJAZ_LEVANT_BOX);
<LandMap
  frame={frame}
  fps={fps}
  projection={proj}
  keys={[{at: 0, lon: 39.8, lat: 21.4, scale: 1.2}, {at: 90, lon: 39.6, lat: 24.5, scale: 2.0}]}
  points={[{lon: 39.8, lat: 21.4, label: 'مَكَّةُ'}, {lon: 39.6, lat: 24.5, label: 'الْمَدِينَةُ'}]}
>
  {(project) => <MapRoute project={project} from={[39.8, 21.4]} to={[39.6, 24.5]} progress={routeP} />}
</LandMap>

// Transparent 3D WebGL stage (use --gl=swangle in headless render if GPU unavailable)
<Sequence from={startFrame} durationInFrames={90}>
  <VoxThreeStage camera={{position: [0, 0, 7], fov: 40}}>
    <ambientLight intensity={0.8} />
    {/* frame-driven R3F meshes using useCurrentFrame() */}
  </VoxThreeStage>
</Sequence>

// Semantic cutout motion
<BezierTraveler fromFrame={30} durationFrames={45} p0={[180,900]} p1={[380,720]} p2={[680,1040]} p3={[900,820]} items={[...]} />
<CauseRibbon fromFrame={15} origin={[540,820]} control={[320,690]} target={[250,560]} color="#9e2f21" payload={...} />
<SplitMergeGroup fromFrame={40} mode="split" center={[540,900]} pieces={[{offset: [-220,-120], node: ...}]} />
```

---

## 7. Fast Pre-Render Still Check (15–30 s before full 5–8 min render!)

```bash
python scripts/preview_stills.py <CompositionId> out/<slug>-stills.jpg --times 0,2.5,13.5,34.5,45.0,65.0 --fps 30
```
Inspect `out/<slug>-stills.jpg` via vision BEFORE running `npx remotion render`!
