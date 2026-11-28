import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, windowEnvelope, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {BezierTraveler, type Point2D} from '../../engine/vox/SemanticMotion';
import {VoxAccordionTimeline, type AccordionTimelineStop} from '../../engine/vox/VoxAccordionTimeline';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import {VoxManuscriptOverlay} from '../../engine/vox/VoxOverlays';
import {VoxTornSplitScreen} from '../../engine/vox/VoxTornSplitScreen';
import captions from './captions.json';

const fps = 30;
const toFrame = (seconds: number) => Math.round(seconds * fps);
const durationInFrames = Math.ceil((captions.duration + 0.18) * fps);
const flag = '09-short-06/props/standard-transfer.png';
const shot = (number: number) => `09-short-06/shots/shot-0${number}.jpg`;

const split = {from: 0.08, to: 4.72, ripAt: 0.69};
const timeline = {from: 7.7, to: 16.12};
const cta = {from: 27.58, to: 32.6};
const archive = {from: 39.6, to: 43.12};

const transfers = [
  {
    from: 23.03, to: 27.57, moveAt: 24.89, arriveAt: 26.46,
    p0: [735, 900], p1: [625, 785], p2: [439, 738], p3: [345, 880],
  },
  {
    from: 32.6, to: 38.64, moveAt: 33.8, arriveAt: 35.38,
    p0: [345, 880], p1: [401, 854], p2: [498, 735], p3: [530, 824],
  },
] satisfies Array<{
  from: number; to: number; moveAt: number; arriveAt: number;
  p0: Point2D; p1: Point2D; p2: Point2D; p3: Point2D;
}>;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 4.78, src: shot(1), s0: 1.05, s1: 1.12, y1: 12},
  {from: 4.78, to: 7.7, src: shot(5), s0: 1.16, s1: 1.04, x0: 35},
  {from: 7.7, to: 11.86, src: shot(6), s0: 1.17, s1: 1.05, x0: -42, x1: 15},
  {from: 11.86, to: 16.12, src: shot(2), s0: 1.38, s1: 1.49, x0: 82, x1: -65, shake: 3},
  {from: 16.12, to: 19.45, src: shot(5), s0: 1.37, s1: 1.2, y0: 94, y1: 35},
  {from: 19.45, to: 23.03, src: shot(6), s0: 1.08, s1: 1.19, x1: -20},
  {from: 23.03, to: 27.58, src: shot(3), s0: 1.16, s1: 1.28, x0: -40, x1: 24},
  {from: 27.58, to: 32.6, src: shot(1), s0: 1.06, s1: 1.13, y1: -25},
  {from: 32.6, to: 36.52, src: shot(7), s0: 1.27, s1: 1.05, x0: 38, x1: 0},
  {from: 36.52, to: 39.6, src: shot(7), s0: 1.25, s1: 1.44, y1: 55},
  {from: 39.6, to: 43.12, src: shot(8), s0: 1.24, s1: 1.06, y0: 100, y1: -12},
  {from: 43.12, to: durationInFrames / fps, src: shot(1), s0: 1.11, s1: 1.04, y0: 12},
];

const stops: AccordionTimelineStop[] = [
  {title: 'مَوْقِعُ الرُّمَاةِ', subtitle: 'أَعْلَى الْجَبَلِ', stamp: '١', activateAt: 0, imgSrc: shot(6), rotate: -5},
  {title: 'عَوْدَةُ الْفُرْسَانِ', subtitle: 'تَغَيُّرُ سَيْرِ الْمَعْرَكَةِ', stamp: '٢', activateAt: 4.16, imgSrc: shot(2), rotate: 5},
];

const UhudStandard = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const ctaEnv = windowEnvelope(time, cta, 0.32, 0.25);
  const timelineEnv = windowEnvelope(time, timeline, 0.42, 0.4);
  const archiveEnv = windowEnvelope(time, archive, 0.36, 0.35);
  const transfer = transfers.find(({from, to}) => from <= time && time < to);
  const transferEnv = transfer ? windowEnvelope(time, transfer, 0.28, 0.28) : 0;
  const titleEnv = windowEnvelope(time, {from: 4.72, to: 7.7}, 0.38, 0.32);
  const closingOpacity = interpolate(time, [43.16, 43.8], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const flagDrop = interpolate(time, [37.8, 38.46], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{backgroundColor: '#241b16'}}>
      <CinemaStage
        cuts={cuts}
        overlayStrength={Math.max(ctaEnv, timelineEnv, archiveEnv, transferEnv * 0.58)}
        dust={false}
      />
      <AbsoluteFill style={{
        background: 'linear-gradient(180deg, rgba(19,14,11,.55), transparent 40%, transparent 53%, rgba(17,13,11,.58))',
        pointerEvents: 'none',
      }} />

      <VoxTornSplitScreen
        {...split}
        leftSrc={shot(2)}
        leftLabel="اضْطِرَابُ الصُّفُوفِ"
        rightLabel="الرَّايَةُ مَرْفُوعَةٌ"
      />

      {titleEnv > 0 && (
        <div style={{
          position: 'absolute', top: 216, right: 88, left: 88, textAlign: 'right',
          opacity: titleEnv, transform: `translateY(${(1 - titleEnv) * 24}px)`,
        }}>
          <ArabicText style={{color: '#fff1d2', fontSize: 120, lineHeight: 1.23, textShadow: '0 4px 25px #180f09'}}>
            رَايَةُ أُحُدٍ
          </ArabicText>
          <ArabicText face="plex" style={{color: '#f3dec0', fontSize: 46, textShadow: '0 3px 20px #180f09'}}>
            مُصْعَبُ بْنُ عُمَيْرٍ
          </ArabicText>
        </div>
      )}

      <VoxAccordionTimeline
        from={timeline.from}
        env={timelineEnv}
        headline="تَحَوُّلُ الْمَعْرَكَةِ"
        stops={stops}
        pullbackAt={6.85}
      />

      {transfer && (
        <AbsoluteFill style={{opacity: transferEnv, transform: `rotate(${flagDrop * -19}deg) translateY(${flagDrop * 115}px)`}}>
          <div style={{
            position: 'absolute', left: transfer.p0[0], top: transfer.p0[1],
            opacity: interpolate(frame, [toFrame(transfer.moveAt) + 2, toFrame(transfer.moveAt) + 5], [1, 0], {
              extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
            }),
            transform: 'translate(-50%, -50%)',
          }}>
            <Img src={staticFile(flag)} style={{height: 440, filter: 'drop-shadow(0 16px 13px #29150e)'}} />
          </div>
          <BezierTraveler
            fromFrame={toFrame(transfer.moveAt)}
            durationFrames={toFrame(transfer.arriveAt - transfer.moveAt)}
            p0={transfer.p0}
            p1={transfer.p1}
            p2={transfer.p2}
            p3={transfer.p3}
            trailColor="#dbab57"
            trailWidth={7}
            tiltDeg={15}
            items={[<Img src={staticFile(flag)} style={{height: 440, filter: 'drop-shadow(0 16px 13px #29150e)'}} />]}
          />
        </AbsoluteFill>
      )}

      <VoxManuscriptOverlay
        {...archive}
        env={archiveEnv}
        speaker="مِنْ رِوَايَةِ ابْنِ سَعْدٍ"
        lines={[
          {text: '«وَوَقَعَ مُصْعَبٌ،', wipeFrom: 0.35, wipeTo: 1.65},
          {text: 'وَسَقَطَ اللِّوَاءُ».', wipeFrom: 1.74, wipeTo: 2.95},
        ]}
      />

      {closingOpacity > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', left: 88, right: 88, top: 1495, textAlign: 'center',
          opacity: closingOpacity, color: '#fff1d2', fontSize: 38, textShadow: '0 3px 10px #160c05',
        }}>
          رِجَالٌ حَوْلَ الرَّسُولِ · خَالِدٌ مُحَمَّدٌ خَالِدٌ
        </ArabicText>
      )}

      <VoxCtaCard
        from={cta.from}
        env={ctaEnv}
        eyebrow="رَايَةُ أُحُدٍ"
        headline="تَابِعْ بَقِيَّةَ قِصَصِ الصَّحَابَةِ"
        subline="مُصْعَبُ بْنُ عُمَيْرٍ"
        buttonLabel="اشْتَرِكْ الآنَ"
        accentProp={<Img src={staticFile(flag)} style={{height: 135, width: 'auto'}} />}
      />
      <VoxCaptions cues={captions.cues} hideRanges={[cta, archive]} top={1270} fontSize={63} />

      <NarrationTrack file="09-short-06/narration.flac" />
      <Bgm
        src="audio/bgm/dramatic_tension_pulse.mp3"
        levelDb={-17}
        duck={[{from: 0, to: toFrame(44.9)}]}
        duckDb={-7}
        fadeIn={10}
        fadeOut={24}
      />
      <SfxTrack cues={[
        {at: 0, event: 'titleHit', db: -19},
        {at: toFrame(split.ripAt), event: 'slide', db: -20},
        {at: toFrame(timeline.from), event: 'printLand', db: -22},
        {at: toFrame(11.86), event: 'whip', db: -23},
        ...transfers.map(({moveAt}) => ({at: toFrame(moveAt), event: 'mapFly' as const, db: -22})),
        {at: toFrame(cta.from), event: 'pageTurn', db: -23},
        {at: toFrame(37.06), event: 'slam', db: -21},
        {at: toFrame(archive.from), event: 'pageTurn', db: -19},
        {at: toFrame(41.34), event: 'highlight', db: -22},
      ]} />
    </AbsoluteFill>
  );
};

export const uhudStandard = {
  id: 'UhudStandard',
  component: UhudStandard,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
