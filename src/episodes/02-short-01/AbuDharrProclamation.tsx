import {AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {CutCamera} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const ctaStart = Math.ceil(captions.duration * fps);
const ctaDelay = 15;
const ctaDuration = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaDuration;
const shot = (index: number) => `02-short-01/shots/shot-${String(index).padStart(2, '0')}.jpg`;
const proclamation = {from: 17.54, to: 22.82};
const trade = {from: 28.57, to: 33.07};
const musicResume = 25.96;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 4.64, src: shot(1), s0: 1.025, s1: 1.115, x1: 22, y1: 18},
  {from: 4.64, to: 8.04, src: shot(2), s0: 1.09, s1: 1.02, x0: 13},
  {from: 8.04, to: 13.08, src: shot(3), s0: 1.035, s1: 1.11, y1: -32},
  {from: 13.08, to: proclamation.from, src: shot(1), s0: 1.14, s1: 1.025, x0: -40},
  {from: proclamation.from, to: proclamation.to, src: shot(2), s0: 1.145, s1: 1.187, x0: 32, x1: 39, y1: 26},
  {from: proclamation.to, to: musicResume, src: shot(4), s0: 1.105, s1: 1.025, x0: -13, y0: 23},
  {from: musicResume, to: trade.from, src: shot(5), s0: 1.095, s1: 1.03, x0: 19},
  {from: trade.from, to: trade.to, src: shot(6), s0: 1.03, s1: 1.105, x1: -20},
  {from: trade.to, to: 34.44, src: shot(5), s0: 1.15, s1: 1.19, x0: -25, x1: -33, y0: 17},
  {from: 34.44, to: 38.28, src: shot(7), s0: 1.035, s1: 1.12, x1: 15},
  {from: 38.28, to: (ctaStart + ctaDelay) / fps, src: shot(8), s0: 1.11, s1: 1.025, x0: -19},
];

const road = 'M693 639 C671 546 544 543 527 464 C510 393 347 426 306 338 C262 248 160 212 130 120';

const TradePassage = ({seconds, duration}: {seconds: number; duration: number}) => {
  const rollout = voxReveal(seconds, 0, 0.44);
  const line = voxReveal(seconds, 0.15, 2.3);
  const destination = voxReveal(seconds, 1.6, 2.2);
  const crossing = voxReveal(seconds, 2.72, 3.18);
  const leave = voxReveal(seconds, duration - 0.32, duration);
  const sheetTop = interpolate(rollout, [0, 1], [458, 318]);
  const plotStyle = {position: 'absolute', color: '#392618', fontSize: 53, fontWeight: 600} as const;

  return (
    <AbsoluteFill style={{opacity: rollout * (1 - leave), pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: 102, top: sheetTop, width: 840, height: 795,
        transform: 'rotate(4deg)',
        filter: 'drop-shadow(0 20px 36px #261409ca)',
      }}>
        <div style={{
          position: 'absolute', inset: 0, filter: 'url(#tornFibre)',
          background: `linear-gradient(145deg,#f6e7c6f2,#dabc82d9), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
        }} />
        <svg width="840" height="795" style={{position: 'absolute', inset: 0}} aria-hidden>
          <g fill="none" stroke="#73573d" strokeWidth={2.3} opacity={0.34}>
            <path d="M35 346 Q164 266 211 384 T334 507 T452 615 Q501 687 532 750" />
            <path d="M39 367 Q163 295 189 404 T306 523 T432 635 Q474 692 501 753" />
            <path d="M44 390 Q150 322 174 423 T290 557 T407 659 Q449 706 475 759" />
            <path d="M434 97 Q594 123 601 265 T741 385 Q802 410 819 471" />
            <path d="M471 90 Q625 122 632 258 T763 369 Q798 381 821 427" />
          </g>
          <path d={road} fill="none" stroke="#826d4a" strokeWidth={4} strokeDasharray="4 12" opacity={0.67} />
          <path d={road} fill="none" stroke="#902d20" strokeWidth={12}
            strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
          <path d="M480 490 Q531 446 579 450 L594 488 Q539 523 496 539 Z"
            fill="#efd34b" opacity={crossing * 0.8} style={{filter: 'url(#markerEdge)', mixBlendMode: 'multiply'}} />
          <circle cx={693} cy={639} r={14} fill="#8d2c21" stroke="#f4e1a8" strokeWidth={4} />
          <circle cx={527} cy={464} r={16} fill="#8d2c21" stroke="#f4e1a8" strokeWidth={4} opacity={crossing} />
          <circle cx={130} cy={120} r={14} fill="#8d2c21" stroke="#f4e1a8" strokeWidth={4} opacity={destination} />
        </svg>
        <ArabicText face="plex" style={{...plotStyle, right: 74, bottom: 52}}>مَكَّةُ</ArabicText>
        <ArabicText face="plex" style={{...plotStyle, color: '#8f2d21', right: 92, top: 334, opacity: crossing}}>دِيَارُ غِفَارٍ</ArabicText>
        <ArabicText face="plex" style={{...plotStyle, left: 55, top: 142, opacity: destination}}>الشَّامُ</ArabicText>
        <ArabicText face="plex" style={{
          position: 'absolute', right: 63, top: 64, color: '#4e3b27', fontSize: 35, fontWeight: 600,
        }}>طَرِيقُ التِّجَارَةِ</ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const AbuDharrProclamation = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const town = windowEnvelope(seconds, {from: 8.28, to: 10.58}, 0.21, 0.26);
  const tradeVeil = 0.31 * windowEnvelope(seconds, trade, 0.38, 0.3);
  const crowdCut = frameAt(proclamation.to);
  const preCutPush = frame >= crowdCut - 5 && frame < crowdCut;
  const background = <CinemaStage cuts={cuts} overlayStrength={tradeVeil} dust={false} />;
  const grainOffsetX = (frame * 37) % 120;
  const grainOffsetY = (frame * 53) % 120;

  return (
    <VoxProStage filmGrain={0} filmVignette={0.27} boilHoldFrames={5}>
      {preCutPush ? (
        <CutCamera t={frame - (crowdCut - 15)} dur={15} origin="48% 42%">{background}</CutCamera>
      ) : background}
      {town > 0 && (
        <VoxProStrip entrance="none" fontSize={64} rotate={-3} padding="4px 39px 12px"
          style={{position: 'absolute', left: 121, top: 431, opacity: town}}>
          مَكَّةُ
        </VoxProStrip>
      )}
      {seconds >= trade.from && seconds < trade.to && (
        <TradePassage seconds={seconds - trade.from} duration={trade.to - trade.from} />
      )}
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-01/grain.png')})`,
        backgroundPosition: `${grainOffsetX}px ${grainOffsetY}px`, backgroundSize: '120px 120px',
        mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1308} fontSize={61}
        hideRanges={[{from: ctaStart / fps, to: durationInFrames / fps}]} />
      <NarrationTrack file="02-short-01/narration.flac" />
      <Sequence durationInFrames={frameAt(proclamation.from) - 5} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-5} fadeIn={5} fadeOut={16}
          duck={[{from: 0, to: frameAt(proclamation.from)}]} />
      </Sequence>
      <Sequence from={frameAt(musicResume)} durationInFrames={ctaStart - frameAt(musicResume)} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-22} duckDb={-5} fadeIn={18} fadeOut={30}
          startFrom={frameAt(17)} duck={[{from: 0, to: ctaStart - frameAt(musicResume)}]} />
      </Sequence>
      <Sequence durationInFrames={ctaStart} layout="none">
        <SfxTrack cues={[
          {at: frameAt(1.66), event: 'titleHit', db: -30},
          {at: frameAt(8.28), event: 'slide', db: -28},
          {at: crowdCut, event: 'slide', db: -26},
          {at: frameAt(trade.from), event: 'pageTurn', db: -25},
          {at: frameAt(trade.from + 1.16), event: 'highlight', db: -29},
          {at: frameAt(34.44), event: 'payoff', db: -29},
        ]} />
      </Sequence>
      <Sequence from={ctaStart} durationInFrames={ctaDuration}>
        <ShortCta ending pictureDelayFrames={ctaDelay} />
      </Sequence>
    </VoxProStage>
  );
};

export const abuDharrProclamation = {
  id: 'AbuDharrProclamation', component: AbuDharrProclamation,
  width: 1080, height: 1920, fps, durationInFrames,
};
