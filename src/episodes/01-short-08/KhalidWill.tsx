import {AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const ctaStart = Math.ceil(captions.duration * fps);
const ctaDuration = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaDuration;
const revealName = 33.1;
const shot = (index: number) => `01-short-08/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 3.14, src: shot(1), s0: 1.045, s1: 1.135, x1: -17, y1: 22},
  {from: 3.14, to: 5.20, src: shot(2), s0: 1.05, s1: 1.14, y1: 24},
  {from: 5.20, to: 7.56, src: shot(4), s0: 1.12, s1: 1.045, x0: -17},
  {from: 7.56, to: 14.28, src: shot(1), s0: 1.25, s1: 1.1, x0: -66, y0: 38},
  {from: 14.28, to: 18.58, src: shot(7), s0: 1.13, s1: 1.045, x0: 24},
  {from: 18.58, to: 21.16, src: shot(3), s0: 1.045, s1: 1.145, x1: 16},
  {from: 21.16, to: 27.92, src: shot(2), s0: 1.155, s1: 1.065, y0: 37, y1: 16},
  {from: 27.92, to: revealName, src: shot(4), s0: 1.03, s1: 1.115, y1: -26},
  {from: revealName, to: 36.18, src: shot(4), s0: 1.32, s1: 1.18, x0: 72, y0: -52, y1: -25},
  {from: 36.18, to: 41.08, src: shot(1), s0: 1.16, s1: 1.02, x0: -32},
  {from: 41.08, to: 43.5, src: shot(5), s0: 1.13, s1: 1.045, x0: -25, y0: 22},
  {from: 43.5, to: (ctaStart + 15) / fps, src: shot(6), s0: 1.075, s1: 1.027, x0: 16},
];

const TestamentInk = ({time}: {time: number}) => {
  const opacity = windowEnvelope(time, {from: revealName, to: 36.18}, 0.24, 0.28);
  if (opacity === 0) return null;

  const localTime = time - revealName;
  const sweep = voxReveal(localTime, 0.28, 0.64);
  const trace = voxReveal(localTime, 0.49, 0.92);
  const drop = interpolate(localTime, [0, 0.24], [38, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{opacity, transform: `translateY(${drop}px) rotate(-5deg)`, pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: 122, top: 600, width: 810, height: 440,
        background: `linear-gradient(135deg, #f5e9ccd9 3%, #f3d89cc7 100%), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
        filter: 'url(#tornFibre)', boxShadow: '0 20px 68px #1b0d07',
      }}>
        <svg width="810" height="440" style={{position: 'absolute', inset: 0}} aria-hidden="true">
          <path d="M731 306 Q448 278 91 310 L98 362 Q474 326 727 356 Z" fill="#efd34b"
            style={{filter: 'url(#markerEdge)', transform: `scaleX(${sweep})`, transformOrigin: 'right center', mixBlendMode: 'multiply'}} />
          <path d="M688 349 Q480 373 221 362 Q167 361 123 353" pathLength={100}
            strokeDasharray="100" strokeDashoffset={100 * (1 - trace)} fill="none" stroke="#9e2f21"
            strokeWidth="11" strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
          <path d="M752 83 L752 349 M57 89 L57 347" stroke="#694a2b" strokeOpacity=".33" strokeWidth="2" />
        </svg>
        <ArabicText face="plex" style={{
          textAlign: 'center', color: '#754632', fontSize: 47, fontWeight: 600, marginTop: 45,
        }}>أَوْصَى إِلَى</ArabicText>
        <ArabicText style={{
          textAlign: 'center', color: '#21130c', fontSize: 119, fontWeight: 700, lineHeight: 1.5,
          marginTop: 17,
        }}>عُمَرَ بْنِ الْخَطَّابِ</ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const KhalidWill = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const teaser = windowEnvelope(time, {from: 5.2, to: 7.54}, 0.16, 0.24);
  const companion = windowEnvelope(time, {from: 10.3, to: 13.96}, 0.22, 0.27);
  const storyGrainOffset = (frame * 37) % 120;
  const inkBackground = windowEnvelope(time, {from: revealName, to: 36.18}, 0.25, 0.3) * 0.22;

  return (
    <VoxProStage filmGrain={0} filmVignette={0.29} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={inkBackground} />
      {teaser > 0 && (
        <VoxProStrip entrance="none" fontSize={76} rotate={-5} padding="6px 49px 12px"
          style={{position: 'absolute', right: 120, top: 463, opacity: teaser}}>
          الْوَصِيَّةُ
        </VoxProStrip>
      )}
      {companion > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', right: 104, top: 1050, padding: '10px 30px 16px',
          borderRight: '7px solid #efd34b', background: '#28180fe8', color: '#f5e9cc',
          fontSize: 48, fontWeight: 600, opacity: companion,
        }}>الصَّحَابِيُّ الْجَلِيلُ</ArabicText>
      )}
      <TestamentInk time={time} />
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('01-short-08/grain.png')})`,
        backgroundPosition: `${storyGrainOffset}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.13, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1308} fontSize={60}
        hideRanges={[{from: ctaStart / fps, to: durationInFrames / fps}]} />
      <NarrationTrack file="01-short-08/narration.flac" />
      <Sequence from={0} durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-22} duck={[{from: 0, to: ctaStart}]}
          duckDb={-6} fadeOut={33} />
        <SfxTrack cues={[
          {at: frameAt(0.2), event: 'titleHit', db: -28},
          {at: frameAt(5.2), event: 'slide', db: -25},
          {at: frameAt(14.28), event: 'slide', db: -29},
          {at: frameAt(27.92), event: 'pageTurn', db: -23},
          {at: frameAt(revealName), event: 'payoff', db: -25},
          {at: frameAt(revealName + 0.39), event: 'scribble', db: -25},
        ]} />
      </Sequence>
      <Sequence from={ctaStart} durationInFrames={ctaDuration}>
        <ShortCta ending pictureDelayFrames={15} />
      </Sequence>
    </VoxProStage>
  );
};

export const khalidWill = {
  id: 'KhalidWill', component: KhalidWill, width: 1080, height: 1920, fps, durationInFrames,
};
