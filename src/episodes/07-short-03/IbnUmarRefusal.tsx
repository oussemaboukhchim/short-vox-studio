import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {findCueTime, secToFrame} from '../../engine/vox/timing';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => secToFrame(seconds, fps);
const anchor = (phrase: string) => {
  const cue = findCueTime(captions.cues, phrase);
  if (!cue) throw new Error(`Missing caption anchor: ${phrase}`);
  return cue.start;
};
const threatHook = anchor('هددوه بالقتل');
const question = anchor('فبماذا أجابهم');
const report = anchor('يروي الحسن');
const identity = anchor('الصحابي عبد الله بن عمر');
const setting = anchor('بعد مقتل عثمان');
const request = anchor('طلبوا منه');
const answer = anchor('فقال لهم');
const oath = anchor('إني والله');
const condition = anchor('لا يهراق في سببي');
const pressure = anchor('فتوعدوه');
const mat = anchor('على فراشه');
const risk = anchor('وحين هددوا حياته');
const sameReply = anchor('أعاد عليهم جوابه');
const end = anchor('ألا يراق بسببه');

const paper = 'textures/paper-vintage.jpg';
const asset = (file: string) => `07-short-03/${file}`;
const shot = (number: number) => asset(`shots/shot-${String(number).padStart(2, '0')}.jpg`);
const ctaPictureDelay = 14;
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: threatHook, src: shot(1), s0: 1.045, s1: 1.12, x1: -15},
  {from: threatHook, to: question, src: shot(3), s0: 1.11, s1: 1.16, x0: 16},
  {from: question, to: report, src: shot(4), s0: 1.05, s1: 1.13, x1: 10},
  {from: report, to: identity, src: shot(2), s0: 1.12, s1: 1.045, y0: -13},
  {from: identity, to: request, src: shot(4), s0: 1.04, s1: 1.09, x0: -16},
  {from: request, to: answer, src: shot(5), s0: 1.045, s1: 1.16, y1: -20},
  {from: answer, to: pressure, src: shot(7), s0: 1.15, s1: 1.05, x0: -17},
  {from: pressure, to: mat, src: shot(6), s0: 1.04, s1: 1.16, x1: 13},
  {from: mat, to: risk, src: shot(8), s0: 1.12, s1: 1.05, y0: -15},
  {from: risk, to: sameReply, src: shot(7), s0: 1.09, s1: 1.17, x1: 13},
  {from: sameReply, to: end, src: shot(9), s0: 1.05, s1: 1.13, x1: -14},
  {from: end, to: (ctaStart + ctaPictureDelay + 2) / fps, src: shot(4), s0: 1.11, s1: 1.15, y1: -13},
];

const AllegianceGraphic = ({time}: {time: number}) => {
  const reach = voxReveal(time, request + .12, answer - .1);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(122deg,#3e2f38c8,#493445ed),url(${staticFile(paper)}) center / cover`,
      clipPath: 'polygon(0 0,89% 0,100% 47%,96% 64%,0 66%)',
    }}>
      <div style={{position: 'absolute', top: 153, left: 103, right: 159, height: 265,
        borderBlock: '3px solid #d1b58989', transform: 'rotate(-1deg)'}} />
      <ArabicText style={{position: 'absolute', top: 204, right: 174, fontSize: 98, fontWeight: 700, color: '#f5e2b6'}}>
        عَرْضُ الْبَيْعَةِ
      </ArabicText>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M224 966 Q502 1008 735 783" stroke="#ebca8b" strokeWidth={4} strokeDasharray="8 16" opacity={.45} fill="none" />
        <PathReveal d="M224 966 Q502 1008 735 783" progress={reach} stroke="#edcf9e"
          strokeWidth={12} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
        <path d="M774 662V962" stroke="#efcb84" strokeWidth={7} opacity={reach * .82} />
      </svg>
      <VoxStickerProp src="07-short-03/props/hand.png" enterFrame={at(request + .10)} height={370}
        baseRotate={-9} style={{position: 'absolute', top: 529, left: 153 + 115 * reach}} />
    </AbsoluteFill>
  );
};

const HistoricalQuote = ({time}: {time: number}) => {
  const first = voxReveal(time, oath - .10, oath + .24);
  const second = voxReveal(time, condition - .08, condition + .32);
  const ink = voxReveal(time, condition + .2, pressure - .12);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(145deg,#f6e1b29f,#b98e64db),url(${staticFile(paper)}) center / cover`,
      color: '#2c2430',
    }}>
      <div style={{position: 'absolute', top: 101, left: 81, right: 95, height: 322,
        background: '#343541', clipPath: 'polygon(0 0,100% 0,100% 92%,12% 100%,0 93%)'}} />
      <ArabicText face="plex" style={{position: 'absolute', top: 184, right: 144, fontSize: 62, color: '#f0d9b1', fontWeight: 600}}>
        الطَّبَقَاتُ الْكُبْرَى
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 279, right: 144, fontSize: 45, color: '#e0b888'}}>
        رِوَايَةُ الْحَسَنِ
      </ArabicText>
      <div style={{position: 'absolute', inset: '514px 128px 335px 111px', borderBlock: '2px solid #7b58466e'}} />
      <div style={{position: 'absolute', top: 630, right: 138, left: 128, opacity: first, textAlign: 'center'}}>
        <ArabicText style={{fontSize: 79, lineHeight: 1.5, fontWeight: 700}}>إِنِّي وَاللَّهِ لَئِنِ اسْتَطَعْتُ</ArabicText>
      </div>
      <div style={{position: 'absolute', top: 855, left: 128, right: 138, opacity: second, textAlign: 'center'}}>
        <div style={{position: 'absolute', top: 188, right: 114, width: 510 * ink, height: 43, background: '#dfae51',
          filter: 'url(#markerEdge)', mixBlendMode: 'multiply'}} />
        <ArabicText style={{position: 'relative', fontSize: 94, lineHeight: 1.48, fontWeight: 700}}>
          لَا يُهْرَاقُ فِي سَبَبِي<br />مِحْجَمَةٌ مِنْ دَمٍ
        </ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const ThreatInsert = ({time}: {time: number}) => {
  const reveal = voxReveal(time, mat + .08, risk + .4);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(135deg,#2d293a00 30%,#442c3cf3 100%)'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <PathReveal d="M832 390 Q748 542 876 732 Q884 820 724 884" progress={reveal} stroke="#f4c177"
          strokeWidth={8} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="07-short-03/props/mat.png" enterFrame={at(mat + .11)} height={173}
        baseRotate={-13} style={{position: 'absolute', right: 115, top: 871}} />
    </AbsoluteFill>
  );
};

const IbnUmarRefusal = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const intro = windowEnvelope(time, {from: .34, to: threatHook}, .26, .24);
  const name = windowEnvelope(time, {from: identity + .24, to: setting}, .21, .25);
  const insert = windowEnvelope(time, {from: mat, to: sameReply}, .24, .24);
  const unchanged = windowEnvelope(time, {from: sameReply + .24, to: captions.duration + .16}, .22, .24);
  const offerWipe = at(request) - 13;
  const threatWipe = at(pressure) - 10;
  const quoteRange = {from: oath, to: pressure};

  return (
    <VoxProStage filmGrain={0} filmVignette={.23} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={insert * .12} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {intro > 0 && <VoxProStrip bg="#90483c" color="#f9edca" fontSize={62} rotate={-1.5} entrance="none"
        style={{position: 'absolute', top: 123, left: 115, opacity: intro}}>عَرْضُ الْخِلَافَةِ</VoxProStrip>}
      {name > 0 && <div style={{position: 'absolute', top: 149, right: 132, opacity: name, padding: '13px 21px 14px',
        background: '#342e3ceb', borderRight: '7px solid #e1a866', color: '#f8e4bc'}}>
        <ArabicText face="plex" style={{fontSize: 61, fontWeight: 600}}>عَبْدُ اللَّهِ بْنُ عُمَرَ</ArabicText>
        <ArabicText style={{fontSize: 37}}>رَضِيَ اللَّهُ عَنْهُمَا</ArabicText>
      </div>}
      <SlantedSheet frame={frame} start={offerWipe} until={at(request)} color="#3e2f38"><AllegianceGraphic time={time} /></SlantedSheet>
      {time >= request && time < answer && <AllegianceGraphic time={time} />}
      {time >= answer && time < pressure && <HistoricalQuote time={time} />}
      <InkBlackout frame={frame} start={threatWipe} dur={10} color="#402c39" autoUnmount />
      {insert > 0 && <AbsoluteFill style={{opacity: insert}}><ThreatInsert time={time} /></AbsoluteFill>}
      {unchanged > 0 && <VoxProStrip bg="#e7c99c" color="#342432" fontSize={69} rotate={2} entrance="none"
        style={{position: 'absolute', top: 158, left: 105, opacity: unchanged}}>بَقِيَ الْجَوَابُ</VoxProStrip>}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[quoteRange, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-25} duckDb={-7} fadeIn={16} fadeOut={36}
          duck={[{from: 0, to: ctaStart}]} mute={[{from: at(oath), to: at(pressure) - 5}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.36), event: 'titleHit', db: -36},
        {at: at(threatHook), event: 'slide', db: -37},
        {at: at(question), event: 'slide', db: -40},
        {at: at(report), event: 'printLand', db: -40},
        {at: at(identity + .24), event: 'poseJump', db: -43},
        {at: offerWipe, event: 'pageTurn', db: -36},
        {at: at(request + .10), event: 'popIn', db: -39},
        {at: at(request + .41), event: 'scribble', db: -41},
        {at: at(answer), event: 'slide', db: -38},
        {at: threatWipe, event: 'inkBlackout', db: -38},
        {at: at(mat), event: 'slide', db: -41},
        {at: at(mat + .11), event: 'shapePop', db: -42},
        {at: at(risk), event: 'slide', db: -40},
        {at: at(sameReply + .24), event: 'printLand', db: -40},
        {at: at(end), event: 'slide', db: -42},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const ibnUmarRefusal = {
  id: 'IbnUmarRefusal',
  component: IbnUmarRefusal,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
