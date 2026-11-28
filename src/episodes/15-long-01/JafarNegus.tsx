import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {VoxCamera} from '../../engine/collage/camera';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, windowEnvelope, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {BezierTraveler} from '../../engine/vox/SemanticMotion';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import {VoxManuscriptOverlay, VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import {VoxTornSplitScreen} from '../../engine/vox/VoxTornSplitScreen';
import captions from './captions.json';
import timing from './timing.json';

const fps = 24;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const storyEnd = captions.duration;
const durationInFrames = Math.ceil((storyEnd + 12) * fps);
const shot = (id: number) => `15-long-01/shots/shot-${String(id).padStart(2, '0')}.jpg`;
const prop = (name: string) => `15-long-01/props/${name}.png`;

type Plate = Omit<CinemaShotCut, 'to'>;
const plate = (from: number, src: string, s0: number, s1: number, x0 = 0, x1 = 0): Plate =>
  ({from, src, s0, s1, x0, x1});
const plates = [
  plate(0, shot(2), 1.04, 1.12),
  plate(timing.hero, shot(1), 1.06, 1.13, 7, -22),
  plate(12.02, shot(8), 1.08, 1.18, -10, 15),
  plate(17.3, shot(2), 1.10, 1.17, 8, -11),
  plate(timing.origin, shot(3), 1.05, 1.11, 24, -15),
  plate(timing.origin + 5.4, shot(9), 1.04, 1.12),
  plate(timing.crossing, shot(4), 1.06, 1.16, -24, 18),
  plate(timing.envoys, shot(6), 1.05, 1.12, 16, -22),
  plate(timing.gifts, shot(7), 1.06, 1.24, 25, -15),
  plate(48.15, shot(6), 1.13, 1.23, -24, 6),
  plate(timing.hearing, shot(5), 1.03, 1.13),
  plate(timing.firstAnswer, shot(8), 1.05, 1.12, 25, -8),
  plate(timing.prophet, shot(9), 1.08, 1.15, 15, -12),
  plate(timing.persecution, shot(4), 1.20, 1.28, -37, -18),
  plate(timing.recitation - 1.2, shot(9), 1.1, 1.04, 4, -6),
  plate(timing.tears, shot(10), 1.04, 1.16, -15, 14),
  plate(timing.return, shot(6), 1.20, 1.29, -30, -45),
  plate(98.45, shot(5), 1.15, 1.2, -12, 20),
  plate(timing.cta, shot(5), 1.12, 1.04),
  plate(timing.secondHearing, shot(11), 1.09, 1.16, 7, -17),
  plate(timing.secondHearing + 5.5, shot(5), 1.07, 1.15, -10, 14),
  plate(timing.blessing, shot(9), 1.12, 1.04, 14, 0),
  plate(timing.twig, shot(2), 1.1, 1.21, -20, 15),
  plate(timing.twig + 6.5, shot(10), 1.13, 1.05, 22, -14),
  plate(timing.safety, shot(12), 1.08, 1.16, -9, 10),
  plate(timing.returnedGifts, shot(7), 1.22, 1.08, 32, 11),
  plate(timing.epilogue, shot(12), 1.17, 1.06, 12, -15),
  plate(timing.epilogue + 6.6, shot(1), 1.14, 1.05, -25, 7),
  plate(timing.epilogue + 13.2, shot(11), 1.14, 1.05, 15, -8),
  plate(storyEnd, shot(12), 1.06, 1.13, -20, 14),
].sort((a, b) => a.from - b.from);

const cuts: CinemaShotCut[] = plates.map((current, index) => ({
  ...current, to: plates[index + 1]?.from ?? durationInFrames / fps,
}));

const journey = {from: timing.crossing, to: Math.min(timing.envoys, timing.crossing + 10)};
const cta = {from: timing.cta - 0.18, to: timing.secondHearing - 0.04};
const quote = {from: timing.quote - 0.12, to: timing.twig - 0.04};
const archives = {from: storyEnd, to: durationInFrames / fps};
const gift = {from: timing.gifts + 0.4, to: timing.hearing};
const twig = {from: timing.twig + 1.45, to: timing.twig + 10.5};
const inkStart = frameAt(timing.secondHearing) - 14;
const paperStart = frameAt(journey.from) - 12;

const JourneyBoard = ({frame}: {frame: number}) => {
  const local = frame - frameAt(journey.from);
  return (
    <VoxPaperSheet style={{width: '100%', height: '100%', border: 0}}>
      <VoxCamera frame={local} fps={fps} drift={0} keys={[
        {at: 0, cx: 59, cy: 47, scale: 1.08},
        {at: 80, cx: 54, cy: 48, scale: 1.04},
        {at: 156, cx: 50, cy: 50, scale: 1},
      ]}>
        <Img src={staticFile(shot(4))} style={{
          position: 'absolute', left: 168, top: 272, width: 475, height: 294,
          objectFit: 'cover', border: '15px solid #f5ebd2',
          transform: 'rotate(-7deg)', boxShadow: '10px 14px 28px #3a2a2255',
        }} />
        <div style={{position: 'absolute', top: 99, left: 695}}>
          <VoxProStrip enterFrame={frameAt(journey.from)} fontSize={68}>الْهِجْرَةُ إِلَى الْحَبَشَةِ</VoxProStrip>
        </div>
        <VoxProStrip bg="#efd34b" enterFrame={frameAt(journey.from + 0.25)}
          style={{position: 'absolute', right: 199, top: 502}}>مَكَّةُ</VoxProStrip>
        <VoxProStrip bg="#922e20" color="#fff3d8" enterFrame={frameAt(journey.from + 2.6)}
          style={{position: 'absolute', left: 282, top: 614}}>الْحَبَشَةُ</VoxProStrip>
        <BezierTraveler
          fromFrame={frameAt(journey.from + 0.55)}
          durationFrames={frameAt(3.5)}
          p0={[1450, 575]} p1={[1160, 620]} p2={[865, 399]} p3={[610, 579]}
          trailColor="#922e20" trailWidth={12}
          items={[<VoxStickerProp src={prop('boat')} height={142} enterFrame={frameAt(journey.from + 0.55)} />]}
        />
      </VoxCamera>
    </VoxPaperSheet>
  );
};

const JafarNegus = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const ctaEnv = windowEnvelope(time, cta, 0.24, 0.21);
  const quoteEnv = windowEnvelope(time, quote, 0.30, 0.22);
  const twigEnv = windowEnvelope(time, twig, 0.2, 0.25);
  const archiveOpacity = interpolate(time, [archives.from, archives.from + 0.4], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  return (
    <VoxProStage filmGrain={0.052} filmVignette={0.34}>
      <CinemaStage cuts={cuts} overlayStrength={Math.max(ctaEnv, quoteEnv, twigEnv * 0.47)} dust={false} />
      <AbsoluteFill style={{
        background: 'linear-gradient(0deg,#160f0a94,transparent 31%,transparent 85%,#160f0a44)',
        pointerEvents: 'none',
      }} />

      <VoxTornSplitScreen from={0.1} to={timing.hero - 0.1} ripAt={1.3}
        leftSrc={shot(7)} leftLabel="هَدَايَا قُرَيْشٍ" rightLabel="مَجْلِسُ النَّجَاشِيِّ" />

      {time >= timing.hero && time < timing.hero + 4.5 && (
        <VoxProStrip bg="#efd34b" enterFrame={frameAt(timing.hero)} fontSize={59}
          style={{position: 'absolute', top: 144, right: 132}}>جَعْفَرُ بْنُ أَبِي طَالِبٍ</VoxProStrip>
      )}

      {time >= journey.from && time < journey.to && <JourneyBoard frame={frame} />}

      {time >= gift.from && time < gift.to && (
        <VoxStickerProp src={prop('leather')} height={215} enterFrame={frameAt(gift.from)}
          style={{position: 'absolute', right: 285, top: 345}} entrance="stamp" />
      )}

      {time >= timing.recitation && time < timing.tears && (
        <VoxProStrip bg="#f5e9cc" enterFrame={frameAt(timing.recitation)} fontSize={74}
          style={{position: 'absolute', top: 340, left: 710}}>سُورَةُ مَرْيَمَ</VoxProStrip>
      )}

      <VoxCtaCard from={cta.from} env={ctaEnv} eyebrow="الْمَجْلِسُ الثَّانِي"
        headline="سُؤَالٌ عَنْ عِيسَى ابْنِ مَرْيَمَ"
        subline="تَابِعْ سِيَرَ الصَّحَابَةِ" buttonLabel="اشْتَرِكْ الآنَ"
        accentProp={<VoxStickerProp src={prop('arch')} height={80} enterFrame={frameAt(cta.from + 0.25)} />} />

      <VoxManuscriptOverlay {...quote} env={quoteEnv} speaker="جَعْفَرُ بْنُ أَبِي طَالِبٍ"
        lines={[
          {text: 'عِيسَى عَبْدُ اللَّهِ وَرَسُولُهُ', wipeFrom: 0.18, wipeTo: 2.85},
          {text: 'وَكَلِمَتُهُ أَلْقَاهَا إِلَى مَرْيَمَ', wipeFrom: 3.1, wipeTo: 5.62},
          {text: 'وَرُوحٌ مِنْهُ', wipeFrom: 5.8, wipeTo: 6.85},
        ]} />

      {twigEnv > 0 && (
        <AbsoluteFill style={{opacity: twigEnv, pointerEvents: 'none'}}>
          <VoxStickerProp src={prop('twig')} height={260} enterFrame={frameAt(twig.from)}
            style={{position: 'absolute', left: 430, top: 374}} />
          <VoxHandDrawnCircle cx={553} cy={510} rx={235} ry={152}
            progress={interpolate(time, [twig.from + 0.45, twig.from + 1.55], [0, 1], {
              extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
            })} />
        </AbsoluteFill>
      )}

      {archiveOpacity > 0 && (
        <AbsoluteFill style={{opacity: archiveOpacity, background: '#1e170ed9',
          display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
          <VoxPaperSheet style={{width: 1060, minHeight: 460, transform: 'rotate(-1deg)'}}>
            <div style={{padding: '62px 95px 70px', textAlign: 'right'}}>
              <VoxProStrip bg="#efd34b" enterFrame={frameAt(archives.from)} fontSize={64}>مَصَادِرُ الرِّوَايَةِ</VoxProStrip>
              <ArabicText style={{fontWeight: 700, fontSize: 57, color: '#27180e', marginTop: 35}}>
                سِيرَةُ ابْنِ هِشَامٍ · هِجْرَةُ الْحَبَشَةِ
              </ArabicText>
              <ArabicText style={{fontSize: 50, color: '#4d3020', marginTop: 15}}>
                مُسْنَدُ أَحْمَدَ · رِوَايَةُ أُمِّ سَلَمَةَ
              </ArabicText>
            </div>
          </VoxPaperSheet>
        </AbsoluteFill>
      )}

      {frame >= inkStart && frame <= inkStart + 14 && <InkBlackout frame={frame} start={inkStart} dur={14} />}
      {frame >= paperStart && frame <= paperStart + 13 && <SlantedSheet frame={frame} start={paperStart} color="#ebdcb9" />}
      <VoxCaptions cues={captions.cues} hideRanges={[cta, quote, archives]} tactile top={860} fontSize={56} />

      <NarrationTrack file="15-long-01/narration.flac" />
      <Sequence durationInFrames={frameAt(timing.secondHearing) + 16}>
        <Bgm src="audio/bgm/dramatic_tension_pulse.mp3" levelDb={-22} fadeIn={12} fadeOut={32}
          duck={[{from: 0, to: frameAt(timing.secondHearing) + 16}]} duckDb={-5} />
      </Sequence>
      <Sequence from={frameAt(timing.secondHearing)}>
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-20} fadeIn={24} fadeOut={75}
          duck={[{from: 0, to: frameAt(storyEnd - timing.secondHearing)}]} duckDb={-6} />
      </Sequence>
      <SfxTrack cues={[
        {at: 0, event: 'titleHit', db: -23},
        {at: frameAt(1.3), event: 'slide', db: -24},
        {at: frameAt(timing.hero), event: 'stamp', db: -27},
        {at: frameAt(timing.origin), event: 'whip', db: -31},
        {at: paperStart, event: 'slide', db: -24},
        {at: frameAt(journey.from + 0.55), event: 'mapFly', db: -24},
        {at: frameAt(journey.from + 2.6), event: 'popIn', db: -27},
        {at: frameAt(gift.from), event: 'stamp', db: -24},
        {at: frameAt(timing.hearing), event: 'titleHit', db: -26},
        {at: frameAt(timing.recitation), event: 'pageTurn', db: -27},
        {at: frameAt(cta.from + 0.25), event: 'popIn', db: -27},
        {at: inkStart, event: 'inkBlackout', db: -27},
        {at: frameAt(quote.from), event: 'pageTurn', db: -26},
        {at: frameAt(quote.from + 3.1), event: 'highlight', db: -31},
        {at: frameAt(twig.from + 0.45), event: 'scribble', db: -25},
        {at: frameAt(timing.safety), event: 'payoff', db: -25},
        {at: frameAt(timing.returnedGifts), event: 'slide', db: -29},
        {at: frameAt(archives.from), event: 'printLand', db: -29},
      ]} />
    </VoxProStage>
  );
};

export const jafarNegus = {
  id: 'JafarNegus', component: JafarNegus, width: 1920, height: 1080, fps, durationInFrames,
};
