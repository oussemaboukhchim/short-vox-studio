import {AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, windowEnvelope, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import captions from './captions.json';

const fps = 30;
const durationInFrames = Math.ceil((captions.duration + 0.18) * fps);
const cta = {from: 27.58, to: 32.6};
const shot = (number: number) => `09-short-06/shots/shot-0${number}.jpg`;
const flag = '09-short-06/props/standard.png';

const cuts: CinemaShotCut[] = [
  {from: 0, to: 4.78, src: shot(1), s0: 1.04, s1: 1.13, y1: 18},
  {from: 4.78, to: 7.84, src: shot(3), s0: 1.03, s1: 1.15, x1: 24, rackFocus: true},
  {from: 7.84, to: 11.86, src: shot(2), s0: 1.17, s1: 1.05, x0: -42, x1: 15},
  {from: 11.86, to: 16.12, src: shot(2), s0: 1.38, s1: 1.49, x0: 82, x1: -65, shake: 3},
  {from: 16.12, to: 19.45, src: shot(1), s0: 1.37, s1: 1.2, y0: 94, y1: 35},
  {from: 19.45, to: 23.06, src: shot(2), s0: 1.08, s1: 1.19, x1: -20},
  {from: 23.06, to: 27.58, src: shot(3), s0: 1.16, s1: 1.28, x0: -40, x1: 24},
  {from: 27.58, to: 32.6, src: shot(1), s0: 1.06, s1: 1.13, y1: -25},
  {from: 32.6, to: 36.52, src: shot(3), s0: 1.27, s1: 1.05, x0: 38, x1: 0},
  {from: 36.52, to: 39.95, src: shot(1), s0: 1.15, s1: 1.36, y1: 94},
  {from: 39.95, to: 43.16, src: shot(4), s0: 1.24, s1: 1.06, y0: 110, y1: -20},
  {from: 43.16, to: durationInFrames / fps, src: shot(1), s0: 1.11, s1: 1.04, y0: 12},
];

const UhudStandard = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const ctaEnv = windowEnvelope(time, cta, 0.32, 0.25);
  const titleOpacity = 1 - interpolate(time, [4.25, 5.1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleRise = interpolate(frame, [0, 20], [30, 0], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const closingOpacity = interpolate(time, [43.16, 43.8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: '#241b16'}}>
      <CinemaStage cuts={cuts} overlayStrength={ctaEnv} dust={false} />
      <AbsoluteFill style={{
        background: 'linear-gradient(180deg, rgba(19,14,11,.64), transparent 37%, transparent 53%, rgba(17,13,11,.6))',
        pointerEvents: 'none',
      }} />

      {titleOpacity > 0 && (
        <div style={{
          position: 'absolute', top: 210, right: 95, left: 95, textAlign: 'right',
          opacity: titleOpacity, transform: `translateY(${titleRise}px)`,
        }}>
          <ArabicText face="plex" style={{color: '#f4c768', fontWeight: 600, fontSize: 38}}>قِصَصُ الصَّحَابَةِ</ArabicText>
          <div style={{width: 84, height: 4, backgroundColor: '#e6b85d', margin: '14px 0 10px auto'}} />
          <ArabicText style={{color: '#fff1d2', fontSize: 120, lineHeight: 1.23, textShadow: '0 4px 25px #180f09'}}>
            رَايَةُ أُحُدٍ
          </ArabicText>
          <ArabicText face="plex" style={{color: '#f3dec0', fontSize: 46, textShadow: '0 3px 20px #180f09'}}>
            مُصْعَبُ بْنُ عُمَيْرٍ
          </ArabicText>
        </div>
      )}

      {closingOpacity > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', left: 90, right: 90, top: 1570, textAlign: 'center',
          opacity: closingOpacity, color: '#f3dfbc', fontSize: 37, textShadow: '0 2px 10px #180f09',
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
      <VoxCaptions cues={captions.cues} hideRanges={[cta]} top={1270} fontSize={63} />

      <Audio src={staticFile('generated/09-short-06/narration.wav')} />
      <Bgm
        src="audio/bgm/dramatic_tension_pulse.mp3"
        levelDb={-17}
        duck={[{from: 0, to: Math.round(44.9 * fps)}]}
        duckDb={-7}
        fadeIn={10}
        fadeOut={24}
      />
      <SfxTrack cues={[
        {at: 0, event: 'titleHit', db: -19},
        {at: Math.round(11.86 * fps), event: 'whip', db: -22},
        {at: Math.round(cta.from * fps), event: 'pageTurn', db: -23},
        {at: Math.round(37.06 * fps), event: 'slam', db: -21},
        {at: Math.round(41.37 * fps), event: 'inkBlackout', db: -23},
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
