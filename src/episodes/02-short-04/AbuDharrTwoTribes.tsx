import {AbsoluteFill, Audio, Freeze, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {CutCamera, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import atlas from '../../../public/geo/hijaz-map.json';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const storyFrames = Math.ceil(captions.duration * fps);
const ctaAt = frameAt(36.03);
const ctaDuration = shortCtaDurationInFrames();
const ctaEnd = ctaAt + ctaDuration;
const durationInFrames = storyFrames + ctaDuration;
const ctaSeconds = ctaAt / fps;
const shift = ctaDuration / fps;
const firstHalf = {from: 34.32, to: ctaSeconds};
const secondHalf = {from: 45.1, to: 46.86};
const mapBeat = {from: 38.56, to: 45.1};
const prayer = {from: 58.2, to: 62.58};
const aslam = 49.76;
const shot = (index: number) => `02-short-04/shots/shot-${String(index).padStart(2, '0')}.jpg`;
const after = (seconds: number) => frameAt(seconds) + ctaDuration;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 3.84, src: shot(1), s0: 1.028, s1: 1.11, x1: -15},
  {from: 3.84, to: 7.6, src: shot(2), s0: 1.02, s1: 1.085, y1: -18},
  {from: 7.6, to: 12.42, src: shot(5), s0: 1.13, s1: 1.055, x0: 28},
  {from: 12.42, to: 19.0, src: shot(1), s0: 1.16, s1: 1.085, x0: -30, y0: 27},
  {from: 19.0, to: 25.58, src: shot(2), s0: 1.17, s1: 1.10, x0: 39, y0: -32},
  {from: 25.58, to: 27.28, src: shot(1), s0: 1.055, s1: 1.12, x1: 18},
  {from: 27.28, to: 29.36, src: shot(3), s0: 1.035, s1: 1.12, x1: -12},
  {from: 29.36, to: 31.34, src: shot(4), s0: 1.035, s1: 1.105, x1: -15},
  {from: 31.34, to: firstHalf.from, src: shot(5), s0: 1.035, s1: 1.105, y1: -18},
  {from: firstHalf.from, to: ctaSeconds, src: shot(5), s0: 1.11, s1: 1.145},
  {from: ctaSeconds, to: mapBeat.from, src: shot(5), s0: 1.181, s1: 1.115, x0: 24},
  {from: mapBeat.from, to: 41.9, src: shot(6), s0: 1.145, s1: 1.075, y0: -34},
  {from: 41.9, to: secondHalf.from, src: shot(6), s0: 1.025, s1: 1.105, x1: -20},
  {from: secondHalf.from, to: secondHalf.to, src: shot(5), s0: 1.065, s1: 1.12},
  {from: secondHalf.to, to: aslam, src: shot(6), s0: 1.105, s1: 1.035, y0: 22},
  {from: aslam, to: 53.36, src: shot(7), s0: 1.03, s1: 1.125, x1: -19},
  {from: 53.36, to: 54.86, src: shot(7), s0: 1.16, s1: 1.09, x0: 28},
  {from: 54.86, to: prayer.to, src: shot(8), s0: 1.03, s1: 1.11, y1: -18},
  {from: prayer.to, to: storyFrames / fps, src: shot(1), s0: 1.14, s1: 1.028, x0: -22, y0: 21},
];

const offsetCaptions = captions.cues.map((cue) => cue.start >= 35.7 ? {
  ...cue,
  start: cue.start + shift, end: cue.end + shift,
  words: cue.words.map((word) => ({...word, start: word.start + shift, end: word.end + shift})),
} : cue);
const hideRanges = [
  {from: ctaSeconds, to: ctaEnd / fps},
  {from: firstHalf.from, to: ctaSeconds},
  {from: secondHalf.from + shift, to: 46.86 + shift},
  {from: prayer.from + shift, to: prayer.to + shift},
];

const HijazLocator = ({age}: {age: number}) => {
  const [mx, my] = atlas.mecca;
  const [yx, yy] = atlas.yathrib;
  const medina = voxReveal(age, 1.2, 2.35);
  const keyColor = '#934632';
  return (
    <div style={{
      position: 'absolute', top: 268, left: 81, width: 866, height: 1039,
      overflow: 'hidden', filter: 'url(#tornFibre)', transform: 'rotate(2deg)',
      background: '#e6d1a4', boxShadow: '0 12px 50px #23160dbb',
    }}>
      <svg width="866" height="1039" viewBox="800 145 360 432" style={{position: 'absolute', inset: 0}} aria-hidden>
        <rect x={800} y={145} width={360} height={432} fill="#447780" />
        <path d={atlas.land} fill="#d9bc86" stroke="#b48f62" strokeWidth={1.3} />
        <path d="M994 179 Q1045 254 1014 316 T1048 465 M1030 177 Q1098 248 1057 321 T1081 466"
          fill="none" opacity={0.32} stroke="#9b734c" strokeWidth={1.5} />
        <circle cx={mx} cy={my} r={5.6} fill="#282220" stroke="#f4e6c8" strokeWidth={1.6} />
        <path d={`M${mx} ${my} l35 15 h32`} fill="none" stroke="#39271e" strokeWidth={1.4} />
        <g opacity={medina}>
          <circle cx={yx} cy={yy} r={17} fill="none" stroke={keyColor} strokeWidth={2.4}
            strokeDasharray="5 3" />
          <circle cx={yx} cy={yy} r={6.7} fill={keyColor} stroke="#f4e6c8" strokeWidth={1.6} />
          <path d={`M${yx} ${yy} l36 -11 h25`} fill="none" stroke={keyColor} strokeWidth={1.8} />
        </g>
      </svg>
      <ArabicText face="plex" style={{
        position: 'absolute', top: 57, right: 68, fontSize: 56, color: '#3b2c20', fontWeight: 600,
      }}>الْحِجَازُ</ArabicText>
      <ArabicText style={{position: 'absolute', left: 528, top: 635, fontSize: 64, color: '#302820', fontWeight: 700}}>
        مَكَّةُ
      </ArabicText>
      <ArabicText style={{
        position: 'absolute', left: 476, top: 224, fontSize: 64, color: keyColor, fontWeight: 700, opacity: medina,
      }}>الْمَدِينَةُ</ArabicText>
      <ArabicText face="plex" style={{
        position: 'absolute', bottom: 42, right: 72, fontSize: 34, color: '#443428', fontWeight: 600,
      }}>مَوْقِعُ الْمَدِينَتَيْنِ</ArabicText>
    </div>
  );
};

const GhifarSeal = ({age, complete}: {age: number; complete: boolean}) => {
  const progress = voxReveal(age, 0.03, 0.66);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(154deg,#f3e3bdde,#bc9263b5), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
    }}>
      <AbsoluteFill style={{
        background: 'linear-gradient(138deg, transparent 36%, #77543d90 75%, #352118aa 100%)',
        pointerEvents: 'none',
      }} />
      <ArabicText face="plex" style={{
        position: 'absolute', top: 317, left: 125, right: 138, textAlign: 'center',
        fontSize: 91, fontWeight: 600, color: '#44291c',
      }}>غِفَارٌ</ArabicText>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}} aria-hidden>
        <circle cx={535} cy={845} r={266} fill="none" stroke="#493d43" strokeOpacity={0.44} strokeWidth={118} />
        <path d="M535 579 A266 266 0 0 1 535 1111" fill="none" stroke="#a13b29" strokeWidth={118}
          pathLength={1} strokeDasharray={1} strokeDashoffset={complete ? 0 : 1 - progress} />
        {complete && <path d="M535 1111 A266 266 0 0 1 535 579" fill="none" stroke="#a13b29" strokeWidth={118}
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - progress} />}
        <circle cx={535} cy={845} r={183} fill="#f5e5bf" stroke="#926045" strokeWidth={3} />
        <path d="M535 563 V1127" fill="none" stroke="#6f4d37" strokeWidth={3}
          strokeDasharray="6 9" opacity={complete ? 0.4 * (1 - progress) : 0.62} />
      </svg>
      <ArabicText style={{
        position: 'absolute', top: 752, left: 350, width: 369,
        textAlign: 'center', fontSize: complete ? 94 : 115, fontWeight: 700, color: '#58301f', lineHeight: 1.5,
      }}>{complete ? 'الْجَمِيعُ' : 'النِّصْفُ'}</ArabicText>
      <VoxProStrip entrance="none" rotate={-3} fontSize={73} bg="#f4de9f"
        style={{position: 'absolute', right: 125, top: 1259}}>
        {complete ? 'أَسْلَمَ بَقِيَّةُ غِفَارٍ' : 'فَأَسْلَمَ نِصْفُهَا!'}
      </VoxProStrip>
    </AbsoluteFill>
  );
};

const Story = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const showMap = seconds >= mapBeat.from && seconds < mapBeat.to;
  const strip = windowEnvelope(seconds, {from: 12.42, to: 16.9}, 0.17, 0.31);
  const unays = windowEnvelope(seconds, {from: 27.47, to: 29.36}, 0.16, 0.24);
  const tribe = windowEnvelope(seconds, {from: aslam + 0.28, to: 51.86}, 0.23, 0.34);
  const push = frameAt(aslam) - frame;
  const paperFrame = frameAt(firstHalf.from);
  const background = <CinemaStage cuts={cuts} dust={false} overlayStrength={showMap ? 0.32 : 0} />;
  return (
    <>
      {push <= 5 && push > 0
        ? <CutCamera t={14 - push} dur={14} origin="50% 40%">{background}</CutCamera>
        : background}
      {seconds < 3.84 && (
        <>
          <VoxProStrip entrance="none" rotate={-3} fontSize={65}
            style={{position: 'absolute', right: 125, top: 141}}>مِنْ رَجُلٍ</VoxProStrip>
          <VoxProStrip entrance="none" bg="#9e2f21" color="#fff2d4" rotate={2} fontSize={62}
            style={{position: 'absolute', right: 117, top: 253}}>إِلَى قَبِيلَتَيْنِ</VoxProStrip>
          <VoxHandDrawnCircle width={1080} height={1920} cx={332} cy={478} rx={144} ry={120}
            color="#edbf66" strokeWidth={10} progress={voxReveal(seconds, 0.31, 1.17)} />
        </>
      )}
      {strip > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', left: 106, top: 411, color: '#f7e8cc', background: '#2b1c17e8',
          borderRight: '7px solid #ebc745', padding: '9px 26px 14px', fontSize: 47, fontWeight: 600, opacity: strip,
        }}>الصَّحَابِيُّ الْجَلِيلُ</ArabicText>
      )}
      {unays > 0 && (
        <VoxProStrip entrance="none" fontSize={64} rotate={2}
          style={{position: 'absolute', right: 177, top: 991, opacity: unays}}>أُنَيْسٌ</VoxProStrip>
      )}
      {frame >= paperFrame - 12 && frame < paperFrame && (
        <SlantedSheet frame={frame} start={paperFrame - 12} color="#dbc19a">
          <GhifarSeal age={0} complete={false} />
        </SlantedSheet>
      )}
      {seconds >= firstHalf.from && seconds < firstHalf.to && <GhifarSeal age={seconds - firstHalf.from} complete={false} />}
      {showMap && <HijazLocator age={seconds - mapBeat.from} />}
      {seconds >= secondHalf.from && seconds < secondHalf.to && (
        <GhifarSeal age={seconds - secondHalf.from} complete />
      )}
      {tribe > 0 && (
        <VoxProStrip entrance="none" fontSize={78} rotate={-3} bg="#ebce8b"
          style={{position: 'absolute', left: 129, top: 387, opacity: tribe}}>قَبِيلَةُ أَسْلَمَ</VoxProStrip>
      )}
      {seconds >= prayer.from && seconds < prayer.to && (
        <div style={{position: 'absolute', top: 532, left: 101, right: 139, display: 'grid', gap: 33}}>
          <VoxProStrip entrance="none" rotate={-3} fontSize={77} style={{justifySelf: 'end'}}>
            غِفَارُ غَفَرَ اللَّهُ لَهَا
          </VoxProStrip>
          {seconds >= 60.58 && (
            <VoxProStrip entrance="none" rotate={2} bg="#ead3a0" fontSize={77} style={{justifySelf: 'start'}}>
              وَأَسْلَمُ سَالَمَهَا اللَّهُ
            </VoxProStrip>
          )}
        </div>
      )}
    </>
  );
};

const AbuDharrTwoTribes = () => {
  const frame = useCurrentFrame();
  const storyFrame = frame < ctaAt ? frame : frame < ctaEnd ? ctaAt - 1 : frame - ctaDuration;
  const narration = staticFile('02-short-04/narration.flac');
  const musicAfter = after(54.86) - ctaEnd;
  return (
    <VoxProStage filmGrain={0} filmVignette={0.27} boilHoldFrames={5}>
      <Freeze frame={storyFrame}><Story /></Freeze>
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-04/grain.png')})`,
        backgroundPosition: `${(frame * 37) % 120}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={offsetCaptions} tactile top={1460} fontSize={60} hideRanges={hideRanges} />
      <Sequence durationInFrames={ctaAt} layout="none">
        <Audio src={narration} trimAfter={ctaAt} />
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-5}
          fadeIn={8} fadeOut={27} duck={[{from: 0, to: ctaAt}]} />
      </Sequence>
      <Sequence from={ctaAt} durationInFrames={ctaDuration}>
        <ShortCta />
      </Sequence>
      <Sequence from={ctaEnd} layout="none">
        <Audio src={narration} trimBefore={ctaAt} />
      </Sequence>
      <Sequence from={ctaEnd} durationInFrames={musicAfter} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-5} startFrom={frameAt(24)}
          fadeIn={15} fadeOut={24} duck={[{from: 0, to: musicAfter}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: frameAt(0.08), event: 'titleHit', db: -28},
        {at: frameAt(0.36), event: 'scribble', db: -32},
        {at: frameAt(3.84), event: 'slide', db: -33},
        {at: frameAt(7.6), event: 'poseJump', db: -33},
        {at: frameAt(12.48), event: 'printLand', db: -34},
        {at: frameAt(19.0), event: 'slide', db: -32},
        {at: frameAt(25.58), event: 'pageTurn', db: -31},
        {at: frameAt(27.51), event: 'shapePop', db: -32},
        {at: frameAt(29.36), event: 'slide', db: -34},
        {at: frameAt(33.94), event: 'pageTurn', db: -27},
        {at: frameAt(34.63), event: 'highlight', db: -30},
        {at: after(38.56), event: 'mapFly', db: -31},
        {at: after(40.2), event: 'scribble', db: -31},
        {at: after(45.1), event: 'stamp', db: -30},
        {at: after(49.76), event: 'payoff', db: -31},
      ]} />
    </VoxProStage>
  );
};

export const abuDharrTwoTribes = {
  id: 'AbuDharrTwoTribes', component: AbuDharrTwoTribes, width: 1080, height: 1920, fps, durationInFrames,
};
