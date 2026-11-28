import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import capData from './captions-with-cta.json';
import type {Episode} from '../../Root';
import {
  ArabicText,
  Bgm,
  CauseRibbon,
  CinemaStage,
  SfxTrack,
  VOX_TORN_CLIP,
  VoxBalanceScale,
  VoxCaptions,
  VoxChannelBadge,
  VoxCtaCard,
  VoxManuscriptOverlay,
  windowEnvelope,
  type CinemaShotCut,
  type VoxCaptionCue,
} from '../../engine';

const fps = 30;
const DURATION_SECONDS = Math.ceil(capData.duration * 10) / 10; // 123.2s
const durationInFrames = Math.round(DURATION_SECONDS * fps);
const [width, height] = [1080, 1920];

const CTA_START = capData.split; // 71.58s
const CTA_DUR = capData.ctaDuration; // 6.857s
const CTA_END = CTA_START + CTA_DUR;
const sh = (t: number) => (t >= CTA_START ? t + CTA_DUR : t);

// VOX Editorial, Cutout & CTA Windows (live cinema shot stays alive, blurred & golden-darkened underneath!)
const LUXURY_RIBBON_WIN = {from: 14.2, to: 19.3};
const LOCK_POP_WIN = {from: 52.1, to: 55.3};
const SCALE_WINDOW = {from: 60.4, to: 71.4};
const CTA_WINDOW = {from: CTA_START, to: CTA_END}; // Unique VOX mid-roll CTA -> bottom captions hidden!
const QUOTE_WINDOW = {from: sh(85.4), to: sh(96.2)}; // Full-page manuscript -> bottom captions hidden!

const shot = (n: number) => `09-short-04/shots/shot-0${n}.jpg`;
const prop = (name: string) => staticFile(`09-short-04/props/${name}`);

const cuts: CinemaShotCut[] = [
  // HOOK (0.00 - 13.50)
  {from: 0.0, to: 3.22, src: shot(5), s0: 1.0, s1: 1.09, y0: 0, y1: -10},
  {from: 3.22, to: 6.16, src: shot(4), s0: 1.04, s1: 1.12, x0: 14, x1: -14},
  {from: 6.16, to: 10.36, src: shot(5), s0: 1.06, s1: 1.16, shake: 1.8},
  {from: 10.36, to: 13.5, src: shot(6), s0: 1.0, s1: 1.08, y0: 8, y1: -8, rackFocus: true},

  // LUXURY IN MECCA (13.50 - 21.80) - blurs slightly golden while CauseRibbons show perfume + silk!
  {from: 13.5, to: 21.8, src: shot(1), s0: 1.0, s1: 1.11, x0: -10, x1: 12},

  // FEARING ONLY KHUNAS (21.80 - 32.00)
  {from: 21.8, to: 26.88, src: shot(4), s0: 1.02, s1: 1.1, x0: -18, x1: 10, rackFocus: true},
  {from: 26.88, to: 32.0, src: shot(7), s0: 1.0, s1: 1.1, y0: 14, y1: -12},

  // SECRET ISLAM -> EXPOSED (32.00 - 42.30)
  {from: 32.0, to: 38.16, src: shot(2), s0: 1.0, s1: 1.09, x0: 8, x1: -12, rackFocus: true},
  {from: 38.16, to: 42.3, src: shot(4), s0: 1.08, s1: 1.16, shake: 1.5},

  // RECITING QURAN -> HER HAND DROPS BEFORE LIGHT (42.30 - 52.00)
  {from: 42.3, to: 45.6, src: shot(6), s0: 1.02, s1: 1.1, y0: 6, y1: -8},
  {from: 45.6, to: 48.2, src: shot(5), s0: 1.05, s1: 1.13, shake: 1.6},
  {from: 48.2, to: 52.0, src: shot(6), s0: 1.0, s1: 1.11, y0: 8, y1: -12, rackFocus: true},

  // IMPRISONMENT (iron lock cutout!) -> ESCAPE TO ABYSSINIA (52.00 - 60.00)
  {from: 52.0, to: 55.6, src: shot(2), s0: 1.04, s1: 1.14, x0: -8, x1: 8},
  {from: 55.6, to: 60.0, src: shot(3), s0: 1.0, s1: 1.1, y0: 10, y1: -12},

  // RETURN & CHOICE: VoxBalanceScale floats over blurred golden shot(1) -> shot(4) (60.00 - CTA_START)
  {from: 60.0, to: 66.0, src: shot(1), s0: 1.02, s1: 1.1, x0: 10, x1: -10},
  {from: 66.0, to: CTA_START, src: shot(4), s0: 1.04, s1: 1.12, x0: -12, x1: 12},

  // MID-ROLL YPP-SAFE VOX CTA CARD floating over blurred golden shot(4) (CTA_START - CTA_END)
  {from: CTA_START, to: CTA_END, src: shot(4), s0: 1.02, s1: 1.08, y0: 4, y1: -6},

  // TEARFUL FAREWELL & "I AM NO LONGER YOUR MOTHER!"
  {from: CTA_END, to: sh(75.02), src: shot(4), s0: 1.0, s1: 1.08, y0: 6, y1: -8},
  {from: sh(75.02), to: sh(77.0), src: shot(6), s0: 1.05, s1: 1.11},
  {from: sh(77.0), to: sh(83.0), src: shot(5), s0: 1.03, s1: 1.17, shake: 2.0, rackFocus: true},
  {from: sh(83.0), to: sh(85.4), src: shot(6), s0: 1.0, s1: 1.07, y0: 8, y1: -4},

  // FULL-PAGE VOX MANUSCRIPT QUOTE over blurred golden shot(6)
  {from: sh(85.4), to: sh(96.2), src: shot(6), s0: 1.03, s1: 1.12, y0: 6, y1: -10},

  // MOTHER'S OATH BY THE STARS
  {from: sh(96.2), to: sh(103.8), src: shot(7), s0: 1.02, s1: 1.14, y0: 12, y1: -16, shake: 1.5, rackFocus: true},

  // WALKING OUT IN COARSE WOOL -> SEAMLESS LOOP BACK TO FRAME 0
  {from: sh(103.8), to: sh(113.5), src: shot(8), s0: 1.0, s1: 1.12, y0: 14, y1: -14},
  {from: sh(113.5), to: DURATION_SECONDS, src: shot(5), s0: 1.09, s1: 1.0, y0: -10, y1: 0},
];

const CutoutCard: React.FC<{imgSrc: string; label: string; imgH?: number}> = ({imgSrc, label, imgH = 210}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
    <Img
      src={imgSrc}
      style={{
        height: imgH,
        width: 'auto',
        filter: 'drop-shadow(8px 14px 18px rgba(12,6,2,0.68))',
      }}
    />
    <div
      style={{
        background: '#f5e9cc',
        padding: '2px 22px 6px',
        clipPath: VOX_TORN_CLIP,
        filter: 'drop-shadow(4px 6px 0 rgba(20,12,6,0.55))',
      }}
    >
      <ArabicText face="amiri" style={{fontSize: 34, fontWeight: 700, color: '#1b1511', whiteSpace: 'nowrap'}}>
        {label}
      </ArabicText>
    </div>
  </div>
);

const LockCutoutPop: React.FC<{time: number; env: number}> = ({time, env}) => {
  const {fps: f} = useVideoConfig();
  if (env <= 0.01) return null;
  const pop = spring({
    frame: Math.max(0, Math.round((time - LOCK_POP_WIN.from) * f)),
    fps: f,
    config: {damping: 11, stiffness: 240, mass: 0.8},
  });
  return (
    <div
      style={{
        position: 'absolute',
        top: 300,
        left: '50%',
        transform: `translate(-50%, 0) scale(${0.65 + 0.35 * pop}) rotate(${-5 + 3 * pop}deg)`,
        opacity: env,
        zIndex: 22,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Img
        src={prop('iron-lock.png')}
        style={{
          height: 310,
          width: 'auto',
          filter: 'drop-shadow(10px 18px 24px rgba(10,5,2,0.75))',
        }}
      />
      <div
        style={{
          background: '#9e2f21',
          padding: '2px 28px 8px',
          clipPath: VOX_TORN_CLIP,
          filter: 'drop-shadow(5px 7px 0 rgba(16,8,4,0.65))',
        }}
      >
        <ArabicText face="amiri" style={{fontSize: 40, fontWeight: 700, color: '#fff3d9'}}>
          حَبَسَتْهُ فِي دَارِهَا
        </ArabicText>
      </div>
    </div>
  );
};

const ShortMusabMotherComp: React.FC = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;

  const ribbonEnv = windowEnvelope(time, LUXURY_RIBBON_WIN, 0.35, 0.45);
  const lockEnv = windowEnvelope(time, LOCK_POP_WIN, 0.25, 0.35);
  const scaleEnv = windowEnvelope(time, SCALE_WINDOW, 0.42, 0.35);
  const ctaEnv = windowEnvelope(time, CTA_WINDOW, 0.35, 0.38);
  const quoteEnv = windowEnvelope(time, QUOTE_WINDOW, 0.42, 0.38);

  // Live cinema backdrop smoothly blurs & golden-darkens behind large VOX overlays & CTA card
  const overlayStrength = Math.max(scaleEnv, ctaEnv, quoteEnv, ribbonEnv * 0.55, lockEnv * 0.45);

  const cues = capData.cues as VoxCaptionCue[];
  const duckRanges = [{from: 0, to: durationInFrames}];

  return (
    <AbsoluteFill style={{background: '#1c1412', overflow: 'hidden'}}>
      {/* Mode 1: Continuous 35mm cinema backbone with automatic golden blur behind VOX overlays */}
      <CinemaStage cuts={cuts} overlayStrength={overlayStrength} />

      {/* Mode 2A (14.2s - 19.3s): Semantic CauseRibbons + Transparent Cutouts (Perfume + Silk) */}
      {ribbonEnv > 0.01 && (
        <div style={{position: 'absolute', inset: 0, opacity: ribbonEnv, zIndex: 20, pointerEvents: 'none'}}>
          <CauseRibbon
            fromFrame={Math.round(14.35 * fps)}
            growFrames={16}
            origin={[540, 880]}
            control={[290, 700]}
            target={[275, 535]}
            color="#d6a536"
            strokeWidth={14}
            payload={<CutoutCard imgSrc={prop('perfume-flask.png')} label="أَعْطَرُ أَهْلِ مَكَّةَ" imgH={235} />}
          />
          <CauseRibbon
            fromFrame={Math.round(15.4 * fps)}
            growFrames={16}
            origin={[540, 880]}
            control={[790, 700]}
            target={[805, 535]}
            color="#9e2f21"
            strokeWidth={14}
            payload={<CutoutCard imgSrc={prop('silk-cloak.png')} label="التَّرَفُ وَالْحَرِيرُ" imgH={215} />}
          />
        </div>
      )}

      {/* Mode 2B (52.1s - 55.3s): Transparent Cutout Iron Lock SLAP */}
      <LockCutoutPop time={time} env={lockEnv} />

      {/* Mode 2C (60.4s - 71.4s): Reusable Creative Component — Animated VOX Balance Scale */}
      <VoxBalanceScale
        from={SCALE_WINDOW.from}
        env={scaleEnv}
        title="بَيْنَ النَّعِيمِ وَالثَّبَاتِ"
        rightDropAt={0.65}
        leftDropAt={5.6}
        tipAt={5.85}
        rightPan={{
          label: 'النَّعِيمُ وَالْحَرِيرُ',
          accentColor: '#9e2f21',
          payload: (
            <div style={{display: 'flex', alignItems: 'flex-end'}}>
              <Img src={prop('silk-cloak.png')} style={{height: 128, width: 'auto', filter: 'drop-shadow(4px 8px 10px rgba(0,0,0,0.4))'}} />
              <Img src={prop('perfume-flask.png')} style={{height: 145, width: 'auto', marginLeft: -18, filter: 'drop-shadow(4px 8px 10px rgba(0,0,0,0.4))'}} />
            </div>
          ),
        }}
        leftPan={{
          label: 'الْإِيمَانُ وَالثَّبَاتُ',
          accentColor: '#d6a536',
          payload: (
            <Img src={prop('faith-lamp.png')} style={{height: 145, width: 'auto', filter: 'drop-shadow(4px 8px 12px rgba(0,0,0,0.45))'}} />
          ),
        }}
      />

      {/* Mid-Roll YPP-Safe Unique VOX CTA Card (71.58s - 78.44s) -> Bottom captions auto-hidden! */}
      <VoxCtaCard
        from={CTA_WINDOW.from}
        env={ctaEnv}
        eyebrow="قَبْلَ كَلِمَةِ الْوَدَاعِ الْمُؤَثِّرَةِ..."
        headline="اشْتَرِكْ فِي الْقَنَاةِ لِتُشَاهِدَ قِصَّةَ مُصْعَبٍ كَامِلَةً!"
        subline="سِلْسِلَةُ رِجَالٍ حَوْلَ الرَّسُولِ بِأُسْلُوبٍ وَثَائِقِيٍّ"
        buttonLabel="اشْتَرِكِ الْآنَ"
        accentProp={
          <Img
            src={prop('faith-lamp.png')}
            style={{height: 165, width: 'auto', filter: 'drop-shadow(6px 12px 14px rgba(14,8,2,0.42))'}}
          />
        }
      />

      {/* Mode 3: Full-Page Archival VOX Manuscript Quote -> Bottom captions auto-hidden! */}
      <VoxManuscriptOverlay
        from={QUOTE_WINDOW.from}
        to={QUOTE_WINDOW.to}
        env={quoteEnv}
        speaker="مُصْعَبُ بْنُ عُمَيْرٍ رَضِيَ اللَّهُ عَنْهُ"
        lines={[
          {text: '«يَا أُمَّهْ، إِنِّي لَكِ نَاصِحٌ وَعَلَيْكِ شَفُوقٌ،', wipeFrom: 0.1, wipeTo: 4.8},
          {text: 'فَاشْهَدِي بِأَنَّهُ لَا إِلَهَ إِلَّا اللَّهُ،', wipeFrom: 4.9, wipeTo: 8.1},
          {text: 'وَأَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ.»', wipeFrom: 8.15, wipeTo: 10.4},
        ]}
      />

      <VoxChannelBadge label="القِصَّةُ كَامِلَةٌ فِي القَنَاةِ" opacity={1 - ctaEnv} />

      {/* Unified VOX Torn-Paper Captions (automatically hidden during CTA card & full-page manuscript!) */}
      <VoxCaptions cues={cues} hideRanges={[CTA_WINDOW, QUOTE_WINDOW]} dramaticFontSize={96} />

      {/* Audio Layers: Spliced Mako Narration + Looped Ducked Documentary BGM + Frame-Accurate SFX */}
      <NarrationTrack file="generated/09-short-04/narration-with-cta.wav" />
      <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-12} duck={duckRanges} duckDb={-8} fadeIn={12} fadeOut={30} />
      <SfxTrack
        cues={[
          {at: 2, event: 'titleHit', db: -14},
          {at: Math.round(8.54 * fps), event: 'slam', db: -12},
          {at: Math.round(14.35 * fps), event: 'shapePop', db: -18},
          {at: Math.round(14.9 * fps), event: 'popIn', db: -15},
          {at: Math.round(15.4 * fps), event: 'shapePop', db: -18},
          {at: Math.round(15.95 * fps), event: 'popIn', db: -15},
          {at: Math.round(38.16 * fps), event: 'whip', db: -15},
          {at: Math.round(52.15 * fps), event: 'stamp', db: -11},
          {at: Math.round(55.6 * fps), event: 'mapFly', db: -18},
          {at: Math.round(60.45 * fps), event: 'pageTurn', db: -16},
          {at: Math.round(61.1 * fps), event: 'stamp', db: -12},
          {at: Math.round(66.25 * fps), event: 'slam', db: -11},
          {at: Math.round(66.6 * fps), event: 'payoff', db: -15},
          // CTA Card SFX (pageTurn + subscribe click stamp + bell payoff)
          {at: Math.round(CTA_START * fps), event: 'pageTurn', db: -15},
          {at: Math.round((CTA_START + 1.55) * fps), event: 'stamp', db: -12},
          {at: Math.round((CTA_START + 1.7) * fps), event: 'payoff', db: -13},
          // Climax & Finale (shifted cleanly by +CTA_DUR)
          {at: Math.round(sh(81.32) * fps), event: 'slam', db: -10},
          {at: Math.round(sh(85.45) * fps), event: 'pageTurn', db: -16},
          {at: Math.round(sh(85.8) * fps), event: 'highlight', db: -20},
          {at: Math.round(sh(90.35) * fps), event: 'highlight', db: -20},
          {at: Math.round(sh(93.6) * fps), event: 'highlight', db: -20},
          {at: Math.round(sh(96.4) * fps), event: 'titleHit', db: -13},
          {at: Math.round(sh(103.8) * fps), event: 'payoff', db: -16},
        ]}
      />
    </AbsoluteFill>
  );
};

export const shortMusabMother: Episode = {
  id: 'Short0904MusabMother',
  component: ShortMusabMotherComp,
  width,
  height,
  fps,
  durationInFrames,
};
