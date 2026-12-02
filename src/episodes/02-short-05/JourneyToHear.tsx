import {AbsoluteFill, Audio, Freeze, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {CutCamera, TileMosaic} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxHandDrawnArrow, VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import atlas from '../../../public/geo/hijaz-map.json';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const storyFrames = Math.ceil(captions.duration * fps);
const ctaAt = frameAt(38.9);
const resumeNarrationAt = frameAt(40.2);
const ctaDuration = shortCtaDurationInFrames();
const ctaEnd = ctaAt + ctaDuration;
const storyDelayFrames = ctaEnd - resumeNarrationAt;
const durationInFrames = storyFrames + storyDelayFrames;
const storyDelay = storyDelayFrames / fps;
const firstJourney = {from: 26.98, to: 29.46};
const secondJourney = {from: 45.48, to: 48.02};
const closing = {from: 59.29, to: 62.64};
const supplies = {from: 43.78, to: secondJourney.from};
const after = (seconds: number) => frameAt(seconds) + storyDelayFrames;
const shot = (index: number) => `02-short-05/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 3.04, src: shot(1), s0: 1.035, s1: 1.12, x1: -16},
  {from: 3.04, to: 5.84, src: shot(3), s0: 1.12, s1: 1.035, y0: 22},
  {from: 5.84, to: 8.92, src: shot(2), s0: 1.04, s1: 1.11, x1: 11},
  {from: 8.92, to: 12.5, src: shot(1), s0: 1.19, s1: 1.23, x0: -26, y0: 39},
  {from: 12.5, to: 17.06, src: shot(5), s0: 1.14, s1: 1.045, y0: 27},
  {from: 17.06, to: 21.36, src: shot(3), s0: 1.19, s1: 1.1, x0: -39},
  {from: 21.36, to: firstJourney.from, src: shot(6), s0: 1.06, s1: 1.135, x1: -18},
  {from: firstJourney.from, to: firstJourney.to, src: shot(6), s0: 1.13, s1: 1.035, x0: 17},
  {from: firstJourney.to, to: 31.24, src: shot(3), s0: 1.04, s1: 1.075},
  {from: 31.24, to: 35.84, src: shot(2), s0: 1.145, s1: 1.06, x0: 25},
  {from: 35.84, to: 39.68, src: shot(5), s0: 1.03, s1: 1.105, y1: 21},
  {from: 39.68, to: supplies.from, src: shot(1), s0: 1.15, s1: 1.045, x0: -23},
  {from: supplies.from, to: supplies.to, src: shot(4), s0: 1.04, s1: 1.125, y1: -22},
  {from: secondJourney.from, to: secondJourney.to, src: shot(4), s0: 1.1, s1: 1.07},
  {from: secondJourney.to, to: 52.3, src: shot(7), s0: 1.02, s1: 1.105, y1: -18},
  {from: 52.3, to: closing.from, src: shot(8), s0: 1.025, s1: 1.105, x1: 19},
  {from: closing.from, to: closing.to, src: shot(8), s0: 1.1, s1: 1.05, x0: 14},
  {from: closing.to, to: storyFrames / fps, src: shot(1), s0: 1.13, s1: 1.035, x0: -13, y0: 21},
];

const timedCaptions = captions.cues.map((cue) => cue.start >= 39.68 ? {
  ...cue,
  start: cue.start + storyDelay,
  end: cue.end + storyDelay,
  words: cue.words.map((word) => ({...word, start: word.start + storyDelay, end: word.end + storyDelay})),
} : cue);
const hideRanges = [
  {from: ctaAt / fps, to: ctaEnd / fps},
  firstJourney,
  {from: secondJourney.from + storyDelay, to: secondJourney.to + storyDelay},
  {from: closing.from + storyDelay, to: closing.to + storyDelay},
];

const JourneyBoard = ({age, second}: {age: number; second: boolean}) => {
  const [mx, my] = atlas.mecca;
  const draw = voxReveal(age, 0.18, 1.26);
  const newThread = second ? draw : 0;
  const firstThread = second ? 1 : draw;
  const lineStyle = {fill: 'none', pathLength: 1, strokeDasharray: 1, strokeLinecap: 'round'} as const;
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(135deg,#e9d3a8c9,#d3a971a6), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
    }}>
      <ArabicText face="plex" style={{
        position: 'absolute', top: 220, right: 116, color: '#4c352a', fontSize: 45, fontWeight: 600,
      }}>إِلَى مَكَّةَ</ArabicText>
      <div style={{
        position: 'absolute', top: 348, left: 96, width: 848, height: 560,
        filter: 'url(#tornFibre)', border: '9px solid #f9e9c7', transform: 'rotate(-4deg)',
      }}>
        <svg width="100%" height="100%" viewBox="819 279 300 196" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <rect x={819} y={279} width={300} height={196} fill="#4e7878" />
          <path d={atlas.land} fill="#d8ba81" stroke="#ab7248" strokeWidth={1.05} />
          <circle cx={mx} cy={my} r={13.5} fill="none" stroke="#9e2f21" strokeWidth={2.35}
            strokeDasharray="3 2" />
          <circle cx={mx} cy={my} r={5.75} fill="#9e2f21" stroke="#f5e7c5" strokeWidth={1.5} />
        </svg>
        <ArabicText style={{
          position: 'absolute', bottom: 98, left: 439, fontSize: 75,
          fontWeight: 700, color: '#572d23', textShadow: '1px 1px 0 #ffeac6',
        }}>مَكَّةُ</ArabicText>
      </div>
      <ArabicText face="plex" style={{
        position: 'absolute', top: 966, left: 101, right: 153, color: '#584232',
        fontSize: 38, fontWeight: 600, textAlign: 'right',
      }}>تَعَاقُبُ الرِّحْلَتَيْنِ</ArabicText>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M730 1102 C615 1056 477 1153 271 1102" stroke="#aa8c6c" strokeWidth={5} fill="none" strokeDasharray="4 9" />
        <path d="M730 1240 C605 1287 476 1192 271 1240" stroke="#aa8c6c" strokeWidth={5} fill="none" strokeDasharray="4 9" />
        <path d="M730 1102 C615 1056 477 1153 271 1102" {...lineStyle} stroke="#8e4e38" strokeWidth={12}
          strokeDashoffset={1 - firstThread} />
        <path d="M730 1240 C605 1287 476 1192 271 1240" {...lineStyle} stroke="#354c48" strokeWidth={12}
          strokeDashoffset={1 - newThread} />
        <path d="M305 1084 L270 1102 L307 1129 M302 1217 L270 1240 L305 1262"
          strokeWidth={8} strokeLinecap="round" fill="none" stroke="#644533" />
      </svg>
      <VoxProStrip entrance="none" rotate={-2} fontSize={55} padding="8px 31px 13px"
        style={{position: 'absolute', right: 128, top: 1048}}>أَخُوهُ</VoxProStrip>
      <VoxProStrip entrance="none" rotate={2} fontSize={55} bg={second ? '#efd34b' : '#e1ceac'}
        padding="8px 31px 13px" style={{position: 'absolute', right: 128, top: 1190}}>أَبُو ذَرٍّ</VoxProStrip>
    </AbsoluteFill>
  );
};

const MapBeat = ({frame, window, second}: {frame: number; window: {from: number; to: number}; second: boolean}) => {
  const age = frame / fps - window.from;
  const start = frameAt(window.from);
  const panel = (
    <JourneyBoard age={age} second={second} />
  );
  return (
    <>
      {frame < start + 11 ? <TileMosaic frame={frame} start={start} dur={11} cols={7} rows={10} seed="journeys">{panel}</TileMosaic> : panel}
      {age >= 0.13 && (
        <VoxProStrip entrance="none" rotate={-2} fontSize={61} bg="#f1dfb8"
          style={{position: 'absolute', top: 1438, right: 128}}>
          {second ? 'وَانْطَلَقَ بِنَفْسِهِ إِلَى مَكَّةَ.' : 'فَذَهَبَ أَخُوهُ إِلَى مَكَّةَ،'}
        </VoxProStrip>
      )}
    </>
  );
};

const Story = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const honor = windowEnvelope(seconds, {from: 12.5, to: 16.7}, 0.18, 0.26);
  const bundle = windowEnvelope(seconds, supplies, 0.24, 0.27);
  const push = frameAt(supplies.from) - frame;
  const cinema = <CinemaStage cuts={cuts} dust={false} overlayStrength={bundle * 0.30} />;

  return (
    <>
      {push > 0 && push <= 5 ? (
        <CutCamera t={14 - push} dur={14} origin="52% 46%">{cinema}</CutCamera>
      ) : cinema}
      {seconds < 3.04 && (
        <>
          <VoxProStrip entrance="none" rotate={-4} fontSize={62}
            style={{position: 'absolute', left: 84, top: 167}}>أَرْسَلَ أَخَاهُ...</VoxProStrip>
          <VoxProStrip entrance="none" bg="#9e2f21" color="#fff1d7" rotate={2} fontSize={61}
            style={{position: 'absolute', left: 100, top: 280}}>ثُمَّ ذَهَبَ بِنَفْسِهِ!</VoxProStrip>
          <VoxHandDrawnArrow width={1080} height={1920} color="#e9ba61" strokeWidth={9}
            d="M258 1115 Q302 1171 409 1160 M372 1137 L409 1160 L369 1188"
            progress={voxReveal(seconds, 0.34, 1.04)} />
        </>
      )}
      {honor > 0 && (
        <ArabicText face="plex" style={{
          position: 'absolute', right: 129, top: 465, color: '#f7e9cc', background: '#271914ea',
          borderRight: '7px solid #efd34b', padding: '8px 27px 14px', opacity: honor, fontWeight: 600, fontSize: 48,
        }}>الصَّحَابِيُّ الْجَلِيلُ</ArabicText>
      )}
      {seconds >= firstJourney.from && seconds < firstJourney.to && (
        <MapBeat frame={frame} window={firstJourney} second={false} />
      )}
      {bundle > 0 && (
        <AbsoluteFill style={{opacity: bundle}}>
          <VoxStickerProp src="02-short-05/props/waterskin.png" height={520} baseRotate={-9} enterFrame={frameAt(supplies.from)}
            style={{position: 'absolute', top: 652, left: 278}} />
          <VoxProStrip entrance="none" fontSize={66} bg="#efd34b" rotate={3}
            style={{position: 'absolute', right: 132, top: 1135}}>زَادُ السَّفَرِ</VoxProStrip>
        </AbsoluteFill>
      )}
      {seconds >= secondJourney.from && seconds < secondJourney.to && (
        <MapBeat frame={frame} window={secondJourney} second />
      )}
      {seconds >= closing.from && seconds < closing.to && (
        <div style={{position: 'absolute', top: 462, left: 105, right: 134, display: 'grid', justifyItems: 'end', gap: 27}}>
          <VoxProStrip entrance="none" fontSize={75} rotate={-3}>
            رِحْلَةٌ بَدَأَتْ بِخَبَرٍ،
          </VoxProStrip>
          {seconds >= 60.92 && <VoxProStrip entrance="none" fontSize={75} bg="#efd34b" rotate={2}>
            وَانْتَهَتْ بِالْإِيمَانِ.
          </VoxProStrip>}
        </div>
      )}
    </>
  );
};

const JourneyToHear = () => {
  const frame = useCurrentFrame();
  const storyFrame = frame < ctaAt ? frame : frame < ctaEnd ? ctaAt - 1 : frame - storyDelayFrames;
  const narration = staticFile('02-short-05/narration.flac');
  const musicAfter = after(52.3) - ctaEnd;

  return (
    <VoxProStage filmGrain={0} filmVignette={0.26} boilHoldFrames={5}>
      <Freeze frame={storyFrame}><Story /></Freeze>
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-05/grain.png')})`,
        backgroundPosition: `${(frame * 37) % 120}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={timedCaptions} tactile top={1460} fontSize={60} hideRanges={hideRanges} />
      <Sequence durationInFrames={ctaAt} layout="none">
        <Audio src={narration} trimAfter={ctaAt} />
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-5}
          fadeIn={10} fadeOut={29} duck={[{from: 0, to: ctaAt}]} />
      </Sequence>
      <Sequence from={ctaAt} durationInFrames={ctaDuration}>
        <ShortCta />
      </Sequence>
      <Sequence from={ctaEnd} layout="none">
        <Audio src={narration} trimBefore={resumeNarrationAt} />
      </Sequence>
      <Sequence from={ctaEnd} durationInFrames={musicAfter} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-24} duckDb={-6}
          fadeIn={15} fadeOut={27} duck={[{from: 0, to: musicAfter}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: frameAt(0.08), event: 'titleHit', db: -29},
        {at: frameAt(0.38), event: 'scribble', db: -33},
        {at: frameAt(3.04), event: 'slide', db: -33},
        {at: frameAt(8.92), event: 'poseJump', db: -34},
        {at: frameAt(12.56), event: 'printLand', db: -34},
        {at: frameAt(21.36), event: 'pageTurn', db: -33},
        {at: frameAt(26.98), event: 'mosaic', db: -31},
        {at: frameAt(27.6), event: 'scribble', db: -34},
        {at: frameAt(31.24), event: 'slide', db: -33},
        {at: after(43.78), event: 'shapePop', db: -29},
        {at: after(44.14), event: 'slide', db: -33},
        {at: after(45.48), event: 'mosaic', db: -31},
        {at: after(46.18), event: 'highlight', db: -32},
        {at: after(48.02), event: 'slide', db: -33},
        {at: after(59.29), event: 'payoff', db: -34},
      ]} />
    </VoxProStage>
  );
};

export const journeyToHear = {
  id: 'JourneyToHear', component: JourneyToHear, width: 1080, height: 1920, fps, durationInFrames,
};
