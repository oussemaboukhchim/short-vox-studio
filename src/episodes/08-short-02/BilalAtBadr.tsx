import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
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
const at = (time: number) => secToFrame(time, fps);
const speech = (phrase: string) => {
  const cue = findCueTime(captions.cues, phrase);
  if (!cue) throw new Error(`Missing caption anchor: ${phrase}`);
  return cue;
};
const protection = speech('يحاول حماية رجل').start;
const recognition = speech('فلمحه صحابي').start;
const identity = speech('بلال بن رباح').start;
const question = speech('فمن كان الرجل').start;
const umayya = speech('كان أمية بن خلف').start;
const mecca = speech('يعذب بلالا في مكة').start;
const agreement = speech('اتفاق مكتوب').start;
const reciprocal = speech('يحمي فيه كل').start;
const later = speech('ويروي عبد الرحمن').start;
const saw = speech('فرآه بلال').start;
const ansar = speech('مجلس من الأنصار').start;
const quote = speech('أمية بن خلف لا نجوت إن نجا أمية');
const quoteClose = speech('لا نجوت إن نجا أمية').start;
const followed = speech('فتبعهم فريق').start;
const again = speech('وحاول عبد الرحمن حمايته').start;
const outcome = speech('لكن أمية قتل يوم بدر').start;

const paper = 'textures/paper-vintage.jpg';
const asset = (name: string) => `08-short-02/${name}`;
const shot = (index: number) => asset(`shots/shot-${String(index).padStart(2, '0')}.jpg`);
const pictureLead = 15;
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: protection, src: shot(1), s0: 1.04, s1: 1.09, x1: -11},
  {from: protection, to: recognition, src: shot(2), s0: 1.11, s1: 1.15, y1: -15},
  {from: recognition, to: question, src: shot(8), s0: 1.04, s1: 1.11, x1: 10},
  {from: question, to: mecca, src: shot(3), s0: 1.08, s1: 1.16, x1: -16},
  {from: mecca, to: agreement, src: shot(4), s0: 1.045, s1: 1.10, x1: -11},
  {from: agreement, to: later, src: shot(5), s0: 1.04, s1: 1.09},
  {from: later, to: saw, src: shot(6), s0: 1.09, s1: 1.04, x0: -12},
  {from: saw, to: ansar, src: shot(1), s0: 1.10, s1: 1.17, x1: 11},
  {from: ansar, to: followed, src: shot(7), s0: 1.045, s1: 1.13, x1: -11},
  {from: followed, to: again, src: shot(9), s0: 1.12, s1: 1.05, y0: 11},
  {from: again, to: outcome, src: shot(2), s0: 1.11, s1: 1.17, y1: -10},
  {from: outcome, to: (ctaStart + pictureLead + 2) / fps, src: shot(8), s0: 1.075, s1: 1.12, x1: -11},
];

const Correspondence = ({time}: {time: number}) => {
  const reach = voxReveal(time, reciprocal - .03, later - .29);
  const unfold = voxReveal(time, agreement, agreement + .67);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(137deg,#3d394bbb 24%,#5d4249dd),url(${staticFile(paper)}) center / cover`,
      clipPath: 'polygon(0 0,100% 0,100% 68%,64% 71%,0 67%)',
    }}>
      <ArabicText face="plex" style={{position: 'absolute', top: 141, right: 137, fontSize: 71, fontWeight: 600, color: '#fae9bf'}}>
        اتِّفَاقٌ مَكْتُوبٌ
      </ArabicText>
      <div style={{position: 'absolute', top: 281, right: 128, left: 131, height: 5, background: '#e4c38770'}} />
      <div style={{position: 'absolute', top: 524, left: 110, width: 340, height: 225, background: '#dfb77b',
        transform: `rotate(-6deg) translateX(${-44 * (1 - unfold)}px)`, opacity: unfold,
        boxShadow: '10px 15px 0 #29233091', textAlign: 'center', color: '#392b37'}}>
        <ArabicText style={{fontSize: 108, fontWeight: 700, marginTop: 30}}>الْمَدِينَةُ</ArabicText>
      </div>
      <div style={{position: 'absolute', right: 108, top: 903, width: 317, height: 210, background: '#ead4a3',
        transform: `rotate(4deg) translateX(${44 * (1 - unfold)}px)`, opacity: unfold,
        boxShadow: '10px 15px 0 #29233091', textAlign: 'center', color: '#392b37'}}>
        <ArabicText style={{fontSize: 110, marginTop: 27, fontWeight: 700}}>مَكَّةُ</ArabicText>
      </div>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M457 650 C702 621 750 700 811 877 M636 955 C439 940 355 874 315 771" stroke="#edce94"
          strokeWidth={4} strokeDasharray="7 16" fill="none" opacity={unfold * .68} />
        <PathReveal d="M457 650 C702 621 750 700 811 877" progress={reach} stroke="#f5dba5"
          strokeWidth={9} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
        <PathReveal d="M636 955 C439 940 355 874 315 771" progress={reach} stroke="#f1b96d"
          strokeWidth={9} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="08-short-02/props/letter.png" height={247} enterFrame={at(agreement + .14)}
        baseRotate={-13} style={{position: 'absolute', left: 429, top: 704 - 19 * reach}} />
    </AbsoluteFill>
  );
};

const SpokenRecord = ({time}: {time: number}) => {
  const first = voxReveal(time, quote.start - .06, quote.start + .28);
  const second = voxReveal(time, quoteClose - .06, quoteClose + .28);
  const shade = voxReveal(time, quoteClose + .10, quote.end);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(143deg,#edd3a8ae,#c6a584df),url(${staticFile(paper)}) center / cover`,
      color: '#2e2632',
    }}>
      <div style={{position: 'absolute', top: 96, left: 98, right: 102, height: 279,
        background: '#343143', borderBottom: '8px solid #a05d4d'}} />
      <ArabicText face="plex" style={{position: 'absolute', top: 165, right: 153, fontSize: 62, color: '#f7e6bb', fontWeight: 600}}>
        صَحِيحُ الْبُخَارِيِّ
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 263, right: 153, fontSize: 46, color: '#edc989'}}>
        رِوَايَةُ عَبْدِ الرَّحْمَنِ
      </ArabicText>
      <Img src={staticFile(shot(8))} style={{
        position: 'absolute', left: 147, top: 465, width: 253, height: 298, objectFit: 'cover', objectPosition: '50% 32%',
        border: '13px solid #f7e4bf', transform: `rotate(-5deg) translateY(${27 * (1 - first)}px)`,
        boxShadow: '10px 13px 0 #5e44545c', opacity: first,
      }} />
      <VoxStickerProp src="08-short-02/props/wool.png" height={146} enterFrame={at(quote.start + .14)}
        baseRotate={-11} style={{position: 'absolute', right: 187, top: 504}} />
      <ArabicText style={{position: 'absolute', top: 834, right: 127, left: 128, opacity: first, fontSize: 94, fontWeight: 700, textAlign: 'center'}}>
        أُمَيَّةُ بْنُ خَلَفٍ
      </ArabicText>
      <div style={{position: 'absolute', top: 1113, right: 230, height: 41, width: 468 * shade, background: '#dfa854',
        mixBlendMode: 'multiply', filter: 'url(#markerEdge)', opacity: second * .65}} />
      <ArabicText style={{position: 'absolute', top: 1030, right: 135, left: 130, opacity: second, fontSize: 91, fontWeight: 700, textAlign: 'center'}}>
        لَا نَجَوْتُ إِنْ نَجَا أُمَيَّةُ
      </ArabicText>
      <div style={{position: 'absolute', top: 1340, left: 132, right: 134, height: 2, background: '#7959458f'}} />
    </AbsoluteFill>
  );
};

const BilalAtBadr = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const intro = windowEnvelope(time, {from: .34, to: recognition}, .24, .26);
  const name = windowEnvelope(time, {from: identity + .14, to: question}, .24, .25);
  const old = windowEnvelope(time, {from: mecca + .16, to: agreement}, .23, .28);
  const sheet = at(agreement) - 14;
  const ink = at(quote.start) - 13;
  const quoteRange = {from: quote.start - .02, to: followed};

  return (
    <VoxProStage filmGrain={0} filmVignette={.22} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {intro > 0 && <VoxProStrip bg="#944f40" color="#f8e8c6" rotate={-1.6} fontSize={63} entrance="none"
        style={{position: 'absolute', top: 122, right: 110, opacity: intro}}>يَوْمُ بَدْرٍ</VoxProStrip>}
      {name > 0 && <div style={{position: 'absolute', top: 1161, right: 110, opacity: name, padding: '8px 22px 14px',
        background: '#332f42e8', borderRight: '7px solid #ddb477', color: '#f7e5bd'}}>
        <ArabicText face="plex" style={{fontSize: 61, fontWeight: 600}}>بِلَالُ بْنُ رَبَاحٍ</ArabicText>
        <ArabicText style={{fontSize: 34}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
      </div>}
      {old > 0 && <VoxProStrip fontSize={54} bg="#e7c59a" color="#452d3a" rotate={1.7} entrance="none"
        style={{position: 'absolute', top: 892, right: 124, opacity: old}}>فِي مَكَّةَ قَبْلَ بَدْرٍ</VoxProStrip>}
      <SlantedSheet frame={frame} start={sheet} until={at(agreement)} color="#453b4b"><Correspondence time={time} /></SlantedSheet>
      {time >= agreement && time < later && <Correspondence time={time} />}
      <InkBlackout frame={frame} start={ink} dur={13} color="#342a38" autoUnmount />
      {time >= quoteRange.from && time < quoteRange.to && <SpokenRecord time={time} />}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62} hideRanges={[
        quoteRange, {from: ctaStart / fps, to: durationInFrames / fps},
      ]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-25} duckDb={-7} fadeIn={17} fadeOut={39}
          duck={[{from: 0, to: ctaStart}]} mute={[{from: at(quote.start) - 3, to: at(quote.end) + 2}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.35), event: 'titleHit', db: -38},
        {at: at(protection), event: 'slide', db: -39},
        {at: at(recognition), event: 'printLand', db: -39},
        {at: at(identity + .14), event: 'poseJump', db: -43},
        {at: at(question), event: 'slide', db: -39},
        {at: at(umayya), event: 'poseJump', db: -43},
        {at: at(mecca), event: 'slide', db: -40},
        {at: sheet, event: 'pageTurn', db: -35},
        {at: at(agreement + .14), event: 'popIn', db: -42},
        {at: at(reciprocal), event: 'scribble', db: -40},
        {at: at(later), event: 'slide', db: -40},
        {at: at(saw), event: 'printLand', db: -39},
        {at: ink, event: 'inkBlackout', db: -38},
        {at: at(followed), event: 'slide', db: -42},
        {at: at(outcome), event: 'slide', db: -43},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={pictureLead} /></Sequence>
    </VoxProStage>
  );
};

export const bilalAtBadr = {
  id: 'BilalAtBadr',
  component: BilalAtBadr,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
