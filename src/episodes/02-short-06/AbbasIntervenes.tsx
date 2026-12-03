import {AbsoluteFill, Audio, Freeze, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxHandDrawnArrow, VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => Math.round(seconds * fps);
const storyFrames = Math.ceil(captions.duration * fps);
const ctaAt = at(47.2);
const ctaDuration = shortCtaDurationInFrames();
const ctaEnd = ctaAt + ctaDuration;
const delay = ctaDuration / fps;
const after = (seconds: number) => at(seconds) + ctaDuration;
const durationInFrames = storyFrames + ctaDuration;
const trade = {from: 58.6, to: 63.76};
const tradeAnswer = 60.96;
const crowdBreak = 39.54;
const shot = (index: number) => `02-short-06/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 3.06, src: shot(1), s0: 1.035, s1: 1.117, x1: -18},
  {from: 3.06, to: 5.72, src: shot(4), s0: 1.035, s1: 1.105, x1: -19},
  {from: 5.72, to: 10.02, src: shot(5), s0: 1.028, s1: 1.12, y1: 19},
  {from: 10.02, to: 12.7, src: shot(8), s0: 1.132, s1: 1.035, x0: 25},
  {from: 12.7, to: 14.82, src: shot(2), s0: 1.025, s1: 1.11, y1: -20},
  {from: 14.82, to: 18.32, src: shot(3), s0: 1.02, s1: 1.085, x1: 10},
  {from: 18.32, to: 22.74, src: shot(2), s0: 1.11, s1: 1.03, x0: 20},
  {from: 22.74, to: 25.935, src: shot(2), s0: 1.15, s1: 1.21, y0: -35},
  {from: 25.935, to: 33.74, src: shot(3), s0: 1.085, s1: 1.17, x1: -17},
  {from: 33.74, to: crowdBreak, src: shot(4), s0: 1.025, s1: 1.14, x1: 23},
  {from: crowdBreak, to: 41.88, src: shot(5), s0: 1.055, s1: 1.135, x1: -11},
  {from: 41.88, to: 44.86, src: shot(2), s0: 1.08, s1: 1.135, y1: -22},
  {from: 44.86, to: 48.06, src: shot(1), s0: 1.18, s1: 1.07, x0: -23},
  {from: 48.06, to: 50.64, src: shot(8), s0: 1.035, s1: 1.11, y1: 19},
  {from: 50.64, to: 55.68, src: shot(5), s0: 1.04, s1: 1.16, x1: 19},
  {from: 55.68, to: trade.from, src: shot(6), s0: 1.13, s1: 1.025, x0: -19},
  {from: trade.from, to: trade.to, src: shot(6), s0: 1.025, s1: 1.115},
  {from: trade.to, to: 65.34, src: shot(8), s0: 1.11, s1: 1.04, x0: 21},
  {from: 65.34, to: 71.5, src: shot(7), s0: 1.035, s1: 1.11, y1: 21},
  {from: 71.5, to: 76.84, src: shot(7), s0: 1.19, s1: 1.095, x0: 24},
  {from: 76.84, to: storyFrames / fps, src: shot(1), s0: 1.115, s1: 1.035, x0: -19},
];

const shiftedCaptions = captions.cues.map((cue) => cue.start >= 47.0 ? {
  ...cue, start: cue.start + delay, end: cue.end + delay,
  words: cue.words.map((word) => ({...word, start: word.start + delay, end: word.end + delay})),
} : cue);
const hideRanges = [
  {from: ctaAt / fps, to: ctaEnd / fps},
  {from: trade.from + delay, to: trade.to + delay},
];

const roadNodes = [
  {label: 'مَكَّةُ', x: 779, y: 1216, left: 598, top: 1255, at: 0.09},
  {label: 'دِيَارُ غِفَارٍ', x: 657, y: 926, left: 642, top: 815, at: 0.72},
  {label: 'الشَّامُ', x: 266, y: 528, left: 120, top: 396, at: 1.48},
];

const TradeThread = ({seconds, frame}: {seconds: number; frame: number}) => {
  const age = seconds - trade.from;
  const strand = voxReveal(age, 0, 1.79);
  const claim = voxReveal(age, 0.15, 0.52);
  const throughGhifar = voxReveal(age, 1.6, 2.05);
  const road = 'M779 1216 C730 1136 796 1043 657 926 C565 850 438 861 386 725 Q325 649 266 528';
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(146deg,#e7ceb0bb,#c99b68b5), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
    }}>
      <AbsoluteFill style={{
        background: 'linear-gradient(141deg,#324449 0%,#354b4f 42%,#51423b 100%)',
        clipPath: 'polygon(0 0,41% 0,64% 100%,0 100%)',
      }} />
      <ArabicText face="plex" style={{
        position: 'absolute', right: 132, top: 246, color: '#4d2e22', fontSize: 54, fontWeight: 600,
      }}>طَرِيقُ التِّجَارَةِ</ArabicText>
      <ArabicText face="plex" style={{
        position: 'absolute', right: 136, top: 333, color: '#6a5141', fontSize: 29, fontWeight: 600,
      }}>رَسْمٌ تَوْضِيحِيٌّ</ArabicText>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d={road} fill="none" stroke="#f4e1aa" strokeWidth={29} strokeOpacity={0.43} strokeLinecap="round" />
        <path d={road} fill="none" stroke="#883c2a" strokeWidth={23} strokeLinecap="round"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - strand} />
        <path d={road} fill="none" stroke="#c98955" strokeWidth={8} strokeLinecap="round"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - strand} transform="translate(-4 -2)" />
        <path d="M609 927 Q657 882 707 931 Q674 979 627 968 Z" fill="#efd34b" opacity={throughGhifar * 0.74}
          style={{filter: 'url(#markerEdge)'}} />
        {roadNodes.map((node) => (
          <circle key={node.label} cx={node.x} cy={node.y} r={18} fill="#873d2b" stroke="#f9e6bd" strokeWidth={7}
            opacity={voxReveal(age, node.at, node.at + 0.33)} />
        ))}
      </svg>
      <VoxStickerProp src="02-short-06/props/trade-pannier.png" height={240} enterFrame={at(trade.from + 0.2)}
        baseRotate={-11} style={{position: 'absolute', left: 123, top: 786}} />
      {roadNodes.map((node, index) => (
        <VoxProStrip key={node.label} entrance="none" rotate={index === 1 ? 2 : -3} bg={index === 1 ? '#edd693' : '#f3e6c5'}
          fontSize={61} padding="8px 29px 13px"
          style={{position: 'absolute', left: node.left, top: node.top, opacity: voxReveal(age, node.at, node.at + 0.33)}}>
          {node.label}
        </VoxProStrip>
      ))}
      <ArabicText style={{
        position: 'absolute', top: 1461, left: 68, right: 132, textAlign: 'center', padding: '13px 25px 18px',
        background: '#f1e0b9', color: '#322318', fontSize: 53, fontWeight: 700, opacity: claim,
        filter: 'url(#tornFibre)',
      }}>
        {seconds < tradeAnswer ? 'فَطَرِيقُ تِجَارَةِ قُرَيْشٍ' : 'كَانَ يَمُرُّ بِدِيَارِ قَوْمِ أَبِي ذَرٍّ!'}
      </ArabicText>
    </AbsoluteFill>
  );
};

const Honorific = ({name, opacity, left, top}: {
  name: string;
  opacity: number;
  left: number;
  top: number;
}) => (
  <div style={{
    position: 'absolute', left, top, width: 385, padding: '8px 19px 15px',
    background: '#251b16e8', color: '#f6e3b9', borderRight: '7px solid #efd34b', opacity,
  }}>
    <ArabicText face="plex" style={{fontSize: 46, fontWeight: 600}}>{name}</ArabicText>
    <ArabicText style={{fontSize: 33}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
  </div>
);

const Story = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const blackout = at(crowdBreak) - 12;
  const sheet = at(trade.from) - 13;
  const abuDharr = windowEnvelope(seconds, {from: 12.7, to: 17.3}, 0.2, 0.27);
  const abbas = windowEnvelope(seconds, {from: crowdBreak, to: 41.88}, 0.16, 0.23);
  const nextDay = windowEnvelope(seconds, {from: 65.34, to: 67.37}, 0.19, 0.27);

  return (
    <>
      <CinemaStage cuts={cuts} dust={false} />
      {seconds < 3.06 && (
        <>
          <VoxProStrip entrance="none" bg="#9e2f21" color="#fff2d4" rotate={-3} fontSize={68}
            style={{position: 'absolute', left: 92, top: 126}}>أَنْقَذَهُ بِكَلِمَاتٍ!</VoxProStrip>
          <VoxHandDrawnArrow width={1080} height={1920} strokeWidth={9} color="#efd079"
            progress={voxReveal(seconds, 0.27, 0.97)} d="M527 354 Q439 325 371 382 M407 374 L371 382 L387 345" />
        </>
      )}
      {abuDharr > 0 && <Honorific name="الصَّحَابِيُّ أَبُو ذَرٍّ" opacity={abuDharr} left={89} top={240} />}
      {abbas > 0 && <Honorific name="الْعَبَّاسُ" opacity={abbas} left={94} top={186} />}
      {frame >= blackout && frame < at(crowdBreak) && (
        <InkBlackout frame={frame} start={blackout} dur={11} color="#271e1d" />
      )}
      {frame >= sheet && frame < at(trade.from) && (
        <SlantedSheet frame={frame} start={sheet} color="#e0c598">
          <TradeThread seconds={trade.from} frame={frame} />
        </SlantedSheet>
      )}
      {seconds >= trade.from && seconds < trade.to && <TradeThread seconds={seconds} frame={frame} />}
      {nextDay > 0 && (
        <VoxProStrip entrance="none" rotate={2} bg="#f2e0b4" fontSize={63}
          style={{position: 'absolute', left: 111, top: 243, opacity: nextDay}}>الْيَوْمُ التَّالِي</VoxProStrip>
      )}
    </>
  );
};

const AbbasIntervenes = () => {
  const frame = useCurrentFrame();
  const storyFrame = frame < ctaAt ? frame : frame < ctaEnd ? ctaAt - 1 : frame - ctaDuration;
  const narration = staticFile('02-short-06/narration.flac');
  const musicUntilQuestion = after(50.64) - ctaEnd;
  const endMusic = after(76.84) - after(63.76);

  return (
    <VoxProStage filmGrain={0} filmVignette={0.25} boilHoldFrames={5}>
      <Freeze frame={storyFrame}><Story /></Freeze>
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-06/grain.png')})`,
        backgroundPosition: `${(frame * 37) % 120}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={shiftedCaptions} tactile top={1460} fontSize={60} hideRanges={hideRanges} />
      <Sequence durationInFrames={ctaAt} layout="none">
        <Audio src={narration} trimAfter={ctaAt} />
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-5}
          fadeIn={10} fadeOut={24} duck={[{from: 0, to: ctaAt}]} />
      </Sequence>
      <Sequence from={ctaAt} durationInFrames={ctaDuration}>
        <ShortCta />
      </Sequence>
      <Sequence from={ctaEnd} layout="none">
        <Audio src={narration} trimBefore={ctaAt} />
      </Sequence>
      <Sequence from={ctaEnd} durationInFrames={musicUntilQuestion} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" startFrom={at(39)} levelDb={-25} duckDb={-6}
          fadeIn={9} fadeOut={20} duck={[{from: 0, to: musicUntilQuestion}]} />
      </Sequence>
      <Sequence from={after(63.76)} durationInFrames={endMusic} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-25} duckDb={-5}
          fadeIn={16} fadeOut={27} duck={[{from: 0, to: endMusic}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(0.09), event: 'titleHit', db: -29},
        {at: at(0.34), event: 'scribble', db: -33},
        {at: at(3.06), event: 'slide', db: -34},
        {at: at(5.72), event: 'poseJump', db: -34},
        {at: at(12.7), event: 'printLand', db: -33},
        {at: at(22.74), event: 'pageTurn', db: -33},
        {at: at(33.74), event: 'slide', db: -32},
        {at: at(crowdBreak) - 11, event: 'inkBlackout', db: -28},
        {at: at(44.86), event: 'poseJump', db: -33},
        {at: after(50.64), event: 'shapePop', db: -34},
        {at: after(55.68), event: 'slide', db: -33},
        {at: after(trade.from) - 13, event: 'pageTurn', db: -28},
        {at: after(trade.from + 0.29), event: 'shapePop', db: -31},
        {at: after(trade.from + 1.69), event: 'highlight', db: -32},
        {at: after(65.34), event: 'payoff', db: -31},
        {at: after(76.84), event: 'slide', db: -35},
      ]} />
    </VoxProStage>
  );
};

export const abbasIntervenes = {
  id: 'AbbasIntervenes', component: AbbasIntervenes, width: 1080, height: 1920, fps, durationInFrames,
};
