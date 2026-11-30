import {AbsoluteFill, Audio, Freeze, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxHandDrawnArrow, VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const storyFrames = Math.ceil(captions.duration * fps);
const ctaAt = frameAt(33.33);
const ctaDuration = shortCtaDurationInFrames();
const ctaEnds = ctaAt + ctaDuration;
const durationInFrames = storyFrames + ctaDuration;
const clockBeat = {from: 39.54, to: 41.94};
const waterBeat = {from: 50.76, to: 54.86};
const quoteBeat = {from: 60.42, to: 64.94};
const offset = ctaDuration / fps;
const shot = (index: number) => `02-short-03/shots/shot-${String(index).padStart(2, '0')}.jpg`;
const afterCta = (seconds: number) => frameAt(seconds) + ctaDuration;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 2.48, src: shot(1), s0: 1.025, s1: 1.105, x1: -13},
  {from: 2.48, to: 4.8, src: shot(6), s0: 1.11, s1: 1.025, x0: -19},
  {from: 4.8, to: 10.88, src: shot(7), s0: 1.035, s1: 1.12, y1: 24},
  {from: 10.88, to: 16.94, src: shot(2), s0: 1.02, s1: 1.12, x1: 14},
  {from: 16.94, to: 20.52, src: shot(5), s0: 1.04, s1: 1.13, y1: -20},
  {from: 20.52, to: 21.84, src: shot(2), s0: 1.16, s1: 1.2, x0: -37},
  {from: 21.84, to: 26.86, src: shot(3), s0: 1.08, s1: 1.18, x1: 25},
  {from: 26.86, to: 28.2, src: shot(7), s0: 1.15, s1: 1.07, y0: 44},
  {from: 28.2, to: 29.88, src: shot(6), s0: 1.02, s1: 1.1, y1: -14},
  {from: 29.88, to: 33.33, src: shot(4), s0: 1.065, s1: 1.13, x1: 15},
  {from: 33.33, to: clockBeat.from, src: shot(5), s0: 1.11, s1: 1.03, x0: -23},
  {from: clockBeat.from, to: 41.94, src: shot(6), s0: 1.105, s1: 1.15},
  {from: 41.94, to: 45.68, src: shot(5), s0: 1.025, s1: 1.1, y1: -23},
  {from: 45.68, to: waterBeat.from, src: shot(7), s0: 1.115, s1: 1.04, x0: 18, y0: 30},
  {from: waterBeat.from, to: waterBeat.to, src: shot(6), s0: 1.04, s1: 1.1, x1: -22},
  {from: waterBeat.to, to: 56.86, src: shot(7), s0: 1.1, s1: 1.035, y0: 14},
  {from: 56.86, to: 60.42, src: shot(5), s0: 1.03, s1: 1.105, x1: 18},
  {from: 60.42, to: 64.94, src: shot(4), s0: 1.035, s1: 1.105, y1: -19},
  {from: 64.94, to: storyFrames / fps, src: shot(1), s0: 1.115, s1: 1.025, x0: -18},
];

const shiftAfterCta = (time: number) => time + offset;
const timedCaptions = captions.cues.map((cue) => cue.start >= 33.33 ? {
  ...cue, start: shiftAfterCta(cue.start), end: shiftAfterCta(cue.end),
  words: cue.words.map((word) => ({...word, start: shiftAfterCta(word.start), end: shiftAfterCta(word.end)})),
} : cue);
const hideRanges = [
  {from: ctaAt / fps, to: ctaEnds / fps},
  {from: shiftAfterCta(clockBeat.from), to: shiftAfterCta(clockBeat.to)},
  {from: shiftAfterCta(quoteBeat.from), to: shiftAfterCta(quoteBeat.to)},
];

const ElapsedTimeBoard = ({seconds}: {seconds: number}) => {
  const age = seconds - clockBeat.from;
  const ink = voxReveal(age, 0.13, 2.2);
  const active = Math.ceil(ink * 30);
  const subtitle = voxReveal(age, 0.45, 0.76);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(143deg,#f5e9cea9,#c9ab7bb8), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
      color: '#2d2117',
    }}>
      <AbsoluteFill style={{
        background: 'linear-gradient(115deg, #282536 0%, #453645 53%, #674329 100%)',
        clipPath: 'polygon(35% 0,100% 0,100% 100%,65% 100%)',
        boxShadow: 'inset 0 -45px 130px #181014',
        opacity: 0.85,
      }} />
      <ArabicText face="plex" style={{
        position: 'absolute', top: 318, right: 119, color: '#f6e7d2', fontSize: 62, fontWeight: 600,
      }}>مَكَّةُ</ArabicText>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}} aria-hidden>
        <circle cx={515} cy={855} r={270} fill="#231b1a" stroke="#a86b44" strokeWidth="6" />
        {Array.from({length: 30}, (_, index) => {
          const a = (index / 30) * 2 * Math.PI - Math.PI / 2;
          const x1 = 515 + Math.cos(a) * 299;
          const y1 = 855 + Math.sin(a) * 299;
          const x2 = 515 + Math.cos(a) * 339;
          const y2 = 855 + Math.sin(a) * 339;
          return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} strokeLinecap="round"
            stroke={index < active ? '#efd34b' : '#aa8769'} strokeWidth={index % 5 === 0 ? 14 : 8} />;
        })}
      </svg>
      <ArabicText face="plex" style={{
        position: 'absolute', top: 600, left: 294, width: 441, textAlign: 'center',
        color: '#f6e8b9', fontSize: 365, fontWeight: 600, lineHeight: 1.24,
      }}>٣٠</ArabicText>
      <VoxProStrip entrance="none" bg="#f3e1b8" fontSize={81} rotate={-3}
        style={{position: 'absolute', top: 1261, right: 118, opacity: subtitle}}>
        بَيْنَ لَيْلَةٍ وَيَوْمٍ
      </VoxProStrip>
    </AbsoluteFill>
  );
};

const ZamzamVisuals = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const blackoutAt = frameAt(26.86) - 13;
  const sheetAt = frameAt(clockBeat.from) - 13;
  const sheetStart = frameAt(clockBeat.from);
  const board = frame >= sheetAt && seconds < clockBeat.to;
  const identity = windowEnvelope(seconds, {from: 10.88, to: 14.79}, 0.19, 0.3);
  const waterOpacity = windowEnvelope(seconds, waterBeat, 0.25, 0.28);

  return (
    <>
      <CinemaStage cuts={cuts} overlayStrength={waterOpacity * 0.34} dust={false} />
      {seconds < 2.48 && (
        <>
          <VoxProStrip entrance="none" rotate={-4} bg="#f6e8c7" fontSize={70}
            style={{position: 'absolute', left: 82, top: 182}}>٣٠ لَيْلَةً...</VoxProStrip>
          <VoxProStrip entrance="none" rotate={2} bg="#9e2f21" color="#fff4db" fontSize={64}
            style={{position: 'absolute', left: 103, top: 307}}>مَاءٌ فَقَطْ!</VoxProStrip>
          <VoxHandDrawnArrow width={1080} height={1920} strokeWidth={8} color="#e9b750"
            d="M240 1170 Q280 1227 367 1285 M323 1281 L367 1285 L337 1252"
            progress={voxReveal(seconds, 0.27, 0.96)} />
        </>
      )}
      {identity > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', top: 399, right: 94, padding: '9px 29px 14px',
          opacity: identity, borderRight: '7px solid #efd34b', color: '#f5e9ce',
          background: '#20170fe8', fontSize: 49, fontWeight: 600,
        }}>الصَّحَابِيُّ الْجَلِيلُ</ArabicText>
      )}
      {frame >= blackoutAt && frame < frameAt(26.86) && (
        <InkBlackout frame={frame} start={blackoutAt} dur={12} color="#211c1d" />
      )}
      {board && (frame < sheetStart ? (
        <SlantedSheet frame={frame} start={sheetAt} color="#e8cfa5">
          <ElapsedTimeBoard seconds={clockBeat.from} />
        </SlantedSheet>
      ) : <ElapsedTimeBoard seconds={seconds} />)}
      {waterOpacity > 0 && (
        <AbsoluteFill style={{opacity: waterOpacity, pointerEvents: 'none'}}>
          <VoxStickerProp src="02-short-03/props/water-bowl.png" height={470}
            enterFrame={frameAt(waterBeat.from)} baseRotate={-9}
            style={{position: 'absolute', left: 228, top: 597}} />
          <VoxProStrip entrance="none" bg="#efd34b" rotate={3} fontSize={79}
            style={{position: 'absolute', right: 114, top: 1132}}>مَاءُ زَمْزَمَ</VoxProStrip>
          <VoxHandDrawnArrow width={1080} height={1920} strokeWidth={10} color="#efd34b"
            d="M843 750 Q806 813 723 849 M753 813 L723 849 L765 850"
            progress={voxReveal(seconds, waterBeat.from + 0.2, waterBeat.from + 0.9)} />
        </AbsoluteFill>
      )}
      {seconds >= quoteBeat.from && seconds < quoteBeat.to && (
        <div style={{position: 'absolute', right: 115, top: 320, display: 'grid', justifyItems: 'end', gap: 19}}>
          <VoxProStrip entrance="none" rotate={-2} fontSize={75}>إِنَّهَا مُبَارَكَةٌ</VoxProStrip>
          {seconds >= 62.46 && <VoxProStrip entrance="none" rotate={2} bg="#f2da9f" fontSize={75}>
            إِنَّهَا طَعَامُ طُعْمٍ
          </VoxProStrip>}
        </div>
      )}
    </>
  );
};

const ZamzamThirtyNights = () => {
  const frame = useCurrentFrame();
  const storyFrame = frame < ctaAt ? frame : frame < ctaEnds ? ctaAt - 1 : frame - ctaDuration;
  const narration = staticFile('02-short-03/narration.flac');
  const musicAfter = afterCta(56.86) - ctaEnds;
  return (
    <VoxProStage filmGrain={0} filmVignette={0.28} boilHoldFrames={5}>
      <Freeze frame={storyFrame}><ZamzamVisuals /></Freeze>
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-03/grain.png')})`,
        backgroundPosition: `${(frame * 37) % 120}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={timedCaptions} tactile top={1450} fontSize={60} hideRanges={hideRanges} />
      <Sequence durationInFrames={ctaAt} layout="none">
        <Audio src={narration} trimAfter={ctaAt} />
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-24} duckDb={-5}
          fadeIn={9} fadeOut={28} duck={[{from: 0, to: ctaAt}]} />
      </Sequence>
      <Sequence from={ctaAt} durationInFrames={ctaDuration}>
        <ShortCta />
      </Sequence>
      <Sequence from={ctaEnds} layout="none">
        <Audio src={narration} trimBefore={ctaAt} />
      </Sequence>
      <Sequence from={ctaEnds} durationInFrames={musicAfter} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" startFrom={frameAt(28)} levelDb={-25} duckDb={-5}
          fadeIn={18} fadeOut={30} duck={[{from: 0, to: musicAfter}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: frameAt(0.05), event: 'titleHit', db: -27},
        {at: frameAt(0.32), event: 'scribble', db: -31},
        {at: frameAt(2.48), event: 'slide', db: -32},
        {at: frameAt(10.88), event: 'printLand', db: -32},
        {at: frameAt(21.84), event: 'slide', db: -29},
        {at: frameAt(26.5), event: 'inkBlackout', db: -27},
        {at: frameAt(28.2), event: 'payoff', db: -33},
        {at: frameAt(29.88), event: 'shapePop', db: -33},
        {at: afterCta(39.11), event: 'pageTurn', db: -26},
        {at: afterCta(39.83), event: 'poseJump', db: -31},
        {at: afterCta(40.88), event: 'poseJump', db: -33},
        {at: afterCta(41.94), event: 'slide', db: -32},
        {at: afterCta(50.76), event: 'shapePop', db: -30},
        {at: afterCta(51.18), event: 'scribble', db: -31},
        {at: afterCta(54.86), event: 'slide', db: -33},
      ]} />
    </VoxProStage>
  );
};

export const zamzamThirtyNights = {
  id: 'ZamzamThirtyNights', component: ZamzamThirtyNights, width: 1080, height: 1920, fps, durationInFrames,
};
