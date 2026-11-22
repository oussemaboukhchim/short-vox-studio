import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episode} from '../../Root';
import {
  ArabicText,
  BezierTraveler,
  Bgm,
  CauseRibbon,
  SfxTrack,
  VoxCaptions,
  VoxChannelBadge,
  VoxManuscriptOverlay,
  VoxTornBanner,
  windowEnvelope,
  type VoxCaptionCue,
} from '../../engine';

const fps = 30;
const durationInFrames = 180; // 6.0s smoke test
const [width, height] = [1080, 1920];

const QUOTE_WIN = {from: 3.1, to: 5.7};

const demoCues: VoxCaptionCue[] = [
  {
    start: 0.15,
    end: 1.55,
    words: [
      {text: 'رِسَالَةٌ', start: 0.15, end: 0.65},
      {text: 'وَاحِدَةٌ', start: 0.65, end: 1.1},
      {text: 'تُغَيِّرُ', start: 1.1, end: 1.55},
    ],
  },
  {
    start: 1.6,
    end: 2.95,
    words: [
      {text: 'مَسَارَ', start: 1.6, end: 2.2},
      {text: 'التَّارِيخِ', start: 2.2, end: 2.95},
    ],
  },
  {
    start: 5.72,
    end: 6.0,
    dramatic: true,
    words: [{text: 'أَنْصَفْتَ!', start: 5.72, end: 6.0}],
  },
];

const PaperChip: React.FC<{label: string; bg?: string}> = ({label, bg = '#efd34b'}) => (
  <div
    style={{
      background: bg,
      border: '3px solid #2b2016',
      borderRadius: 6,
      padding: '10px 22px',
      boxShadow: '6px 8px 0 rgba(20,12,6,0.45)',
    }}
  >
    <ArabicText face="amiri" style={{fontSize: 40, fontWeight: 700, color: '#1a1410'}}>
      {label}
    </ArabicText>
  </div>
);

const StarterShortComp: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps: currentFps} = useVideoConfig();
  const time = frame / currentFps;
  const quoteEnv = windowEnvelope(time, QUOTE_WIN, 0.35, 0.3);

  return (
    <AbsoluteFill style={{background: '#201812', overflow: 'hidden'}}>
      {/* Tactile paper canvas that softly blurs & golden-darkens when the manuscript overlay opens */}
      <Img
        src={staticFile('textures/paper-vintage.jpg')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: `sepia(0.45) brightness(${(0.92 - quoteEnv * 0.45).toFixed(2)}) blur(${(quoteEnv * 9).toFixed(1)}px)`,
          transform: `scale(${1.02 + quoteEnv * 0.04})`,
        }}
      />

      {quoteEnv > 0.01 && (
        <AbsoluteFill
          style={{
            background: 'radial-gradient(circle at 50% 42%, rgba(212,160,48,0.22), rgba(28,16,6,0.72) 80%)',
            opacity: quoteEnv,
            zIndex: 12,
          }}
        />
      )}

      {/* Act 1 (0-3.1s): Semantic transparent-cutout motion (CauseRibbons + BezierTraveler) */}
      <div style={{position: 'absolute', inset: 0, opacity: 1 - quoteEnv, zIndex: 10}}>
        <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
          <VoxTornBanner bg="#efd34b" color="#1a1410" fontSize={62}>
            سَفِيرُ الْإِسْلَامِ
          </VoxTornBanner>
        </div>

        <CauseRibbon
          fromFrame={10}
          growFrames={16}
          origin={[540, 820]}
          control={[320, 690]}
          target={[250, 560]}
          color="#c84c38"
          payload={<PaperChip label="الْحِكْمَةُ" bg="#f5e9cc" />}
        />
        <CauseRibbon
          fromFrame={20}
          growFrames={16}
          origin={[540, 820]}
          control={[760, 690]}
          target={[830, 560]}
          color="#d9a528"
          payload={<PaperChip label="الرِّفْقُ" bg="#f5e9cc" />}
        />

        <BezierTraveler
          fromFrame={36}
          durationFrames={44}
          p0={[180, 1020]}
          p1={[380, 860]}
          p2={[690, 1140]}
          p3={[900, 960]}
          trailColor="#9e2f21"
          items={[<PaperChip key="1" label="مَكَّةُ" />, <PaperChip key="2" label="يَثْرِبُ" bg="#f5e9cc" />]}
        />
      </div>

      {/* Act 2 (3.1-5.7s): Full-page VOX Archival Manuscript -> Bottom captions auto-hidden! */}
      <VoxManuscriptOverlay
        from={QUOTE_WIN.from}
        to={QUOTE_WIN.to}
        env={quoteEnv}
        speaker="مِثَالُ مَخْطُوطَةٍ وَثَائِقِيَّةٍ"
        lines={[
          {text: '«أَوَلَا تَجْلِسُ فَتَسْتَمِعَ؟', wipeFrom: 0.25, wipeTo: 1.1},
          {text: 'فَإِنْ رَضِيتَ أَمْرَنَا قَبِلْتَهُ»', wipeFrom: 1.15, wipeTo: 2.1},
        ]}
      />

      <VoxChannelBadge label="SHORT VOX STUDIO" />
      <VoxCaptions cues={demoCues} hideRanges={[QUOTE_WIN]} />

      <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-8} fadeIn={6} fadeOut={18} />
      <SfxTrack
        cues={[
          {at: 4, event: 'titleHit'},
          {at: 21, event: 'popIn'},
          {at: 31, event: 'popIn'},
          {at: 36, event: 'mapFly'},
          {at: 93, event: 'pageTurn'},
          {at: 102, event: 'highlight'},
          {at: 130, event: 'highlight'},
          {at: 171, event: 'slam'},
        ]}
      />
    </AbsoluteFill>
  );
};

export const starterShort: Episode = {
  id: 'StarterShort',
  component: StarterShortComp,
  width,
  height,
  fps,
  durationInFrames,
};
