import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {DiscIris, SlantedSheet} from '../../engine/collage/transitions';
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
const stone = speech('صخرة على صدره').start;
const question = speech('فماذا قال').start;
const identity = speech('الصحابي بلال بن رباح').start;
const setting = speech('كان من المستضعفين').start;
const account = speech('ويروي ابن إسحاق').start;
const heat = speech('حين يشتد الحر').start;
const reply = speech('وكان جواب بلال').start;
const ahad = speech('أحد أحد');
const secondAhad = captions.cues.flatMap(cue => cue.words).filter(word =>
  word.text.replace(/[«»،.]/g, '') === 'أَحَدٌ',
)[1]?.start ?? (ahad.start + ahad.end) / 2;
const saw = speech('ثم رآه أبو بكر').start;
const freed = speech('وأعتقه').start;
const umar = speech('وكان عمر بن الخطاب').start;
const abuBakr = speech('أبو بكر سيدنا');
const honoured = speech('وأعتق سيدنا');

const relief = {from: ahad.start - .22, to: saw};
const citation = {from: abuBakr.start, to: honoured.end + .16};
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const pictureDelay = 15;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;
const paper = 'textures/paper-vintage.jpg';
const asset = (name: string) => `08-short-01/${name}`;
const shot = (i: number) => asset(`shots/shot-${String(i).padStart(2, '0')}.jpg`);

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: question, src: shot(1), s0: 1.045, s1: 1.14, x1: -14},
  {from: question, to: identity, src: shot(4), s0: 1.06, s1: 1.14, x1: 16},
  {from: identity, to: setting, src: shot(2), s0: 1.10, s1: 1.045, y0: 19},
  {from: setting, to: account, src: shot(5), s0: 1.045, s1: 1.13, x1: -20},
  {from: account, to: heat, src: shot(2), s0: 1.14, s1: 1.22, x1: -16},
  {from: heat, to: reply, src: shot(3), s0: 1.07, s1: 1.16, y1: -16},
  {from: reply, to: saw, src: shot(6), s0: 1.07, s1: 1.13, x1: 13},
  {from: saw, to: freed, src: shot(7), s0: 1.08, s1: 1.04, y0: -14},
  {from: freed, to: umar, src: shot(8), s0: 1.04, s1: 1.10, x1: -11},
  {from: umar, to: (ctaStart + pictureDelay + 2) / fps, src: shot(9), s0: 1.045, s1: 1.10, x1: -12},
];

const Relief = ({time}: {time: number}) => {
  const first = voxReveal(time, ahad.start - .04, ahad.start + .17);
  const repeat = voxReveal(time, secondAhad - .03, secondAhad + .17);
  const rise = voxReveal(time, relief.from, ahad.end);
  const arch = 'M112 985 Q476 553 897 370';
  return (
    <AbsoluteFill style={{background: 'linear-gradient(132deg,#25282f 10%,#393641 69%,#8d684c 100%)'}}>
      <AbsoluteFill style={{
        background: `linear-gradient(144deg,#a6764eb0,#dfb272b0),url(${staticFile(paper)}) center / cover`,
        clipPath: `polygon(0 ${24 - 9 * rise}%,100% 15%,100% 58%,0 78%)`,
        transform: `translateY(${30 * (1 - rise)}px)`,
      }} />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d={arch} fill="none" stroke="#fbe3b48c" strokeWidth={4} strokeDasharray="7 15" />
        <PathReveal d={arch} progress={rise} stroke="#f5d396" strokeWidth={10}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="08-short-01/props/basalt.png" enterFrame={at(relief.from)} height={425}
        baseRotate={-15} style={{position: 'absolute', top: 810 + 29 * rise, left: 95 - 23 * rise}} />
      <div style={{position: 'absolute', top: 432, right: 162, opacity: first, transform: `translateY(${35 * (1 - first)}px)`}}>
        <ArabicText style={{fontSize: 177, fontWeight: 700, color: '#29262d'}}>أَحَدٌ</ArabicText>
      </div>
      <div style={{position: 'absolute', top: 826, right: 153, opacity: repeat, background: '#32313b', padding: '0 39px 9px', transform: `translateY(${36 * (1 - repeat)}px)`}}>
        <ArabicText style={{fontSize: 181, fontWeight: 700, color: '#fff1cb', textShadow: '0 6px 9px #302d34bc'}}>أَحَدٌ</ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const UmarQuote = ({time}: {time: number}) => {
  const first = voxReveal(time, abuBakr.start - .04, abuBakr.start + .3);
  const second = voxReveal(time, honoured.start - .04, honoured.start + .27);
  const stroke = voxReveal(time, honoured.start + .1, honoured.end);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(139deg,#e2c19aab,#efdbb5dd),url(${staticFile(paper)}) center / cover`,
      color: '#292530',
    }}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M0 0 H1080 V401 Q717 329 0 455Z" fill="#343644" />
        <path d="M95 522H968 M109 1396H965" stroke="#7c5c4e" opacity={.55} strokeWidth={3} />
        <PathReveal d="M895 1192 Q556 1231 184 1173" progress={stroke} stroke="#735345" strokeWidth={8}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="08-short-01/props/wool.png" enterFrame={at(citation.from + .08)} height={206}
        baseRotate={-12} style={{position: 'absolute', top: 267, left: 111}} />
      <ArabicText face="plex" style={{position: 'absolute', top: 189, right: 171, fontSize: 67, color: '#f8e8bd', fontWeight: 600}}>
        صَحِيحُ الْبُخَارِيِّ
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 299, right: 171, fontSize: 44, color: '#f3cc90'}}>
        قَوْلُ عُمَرَ رَضِيَ اللَّهُ عَنْهُ
      </ArabicText>
      <ArabicText style={{position: 'absolute', top: 655, right: 130, left: 128, textAlign: 'center', fontWeight: 700,
        fontSize: 97, opacity: first}}>أَبُو بَكْرٍ سَيِّدُنَا</ArabicText>
      <div style={{position: 'absolute', top: 1003, right: 147, width: 540 * stroke, height: 50,
        background: '#d59a49', filter: 'url(#markerEdge)', mixBlendMode: 'multiply', opacity: second * .7}} />
      <ArabicText style={{position: 'absolute', top: 875, right: 130, left: 128, textAlign: 'center', fontWeight: 700,
        fontSize: 111, opacity: second}}>وَأَعْتَقَ سَيِّدَنَا</ArabicText>
    </AbsoluteFill>
  );
};

const BilalStoodFirm = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const intro = windowEnvelope(time, {from: .36, to: question}, .21, .27);
  const name = windowEnvelope(time, {from: identity + .16, to: setting}, .24, .27);
  const freedLabel = windowEnvelope(time, {from: freed + .14, to: umar}, .24, .25);
  const iris = at(relief.from) - 15;
  const sheet = at(citation.from) - 14;

  return (
    <VoxProStage filmGrain={0} filmVignette={.23} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {intro > 0 && <VoxProStrip bg="#854c40" color="#fff0cf" fontSize={61} rotate={-1.3} entrance="none"
        style={{position: 'absolute', top: 121, right: 114, opacity: intro}}>فِي حَرِّ مَكَّةَ</VoxProStrip>}
      {name > 0 && <div style={{position: 'absolute', top: 800, right: 120, opacity: name, padding: '7px 22px 15px',
        background: '#2f303bed', borderRight: '7px solid #e0ad70', color: '#f6e6c4'}}>
        <ArabicText face="plex" style={{fontSize: 61, fontWeight: 600}}>بِلَالُ بْنُ رَبَاحٍ</ArabicText>
        <ArabicText style={{fontSize: 35}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
      </div>}
      <DiscIris frame={frame} start={iris} dur={9} bands={['#312c37', '#594451', '#b58960', '#e7c08c']} autoUnmount />
      {time >= relief.from && time < relief.to && <Relief time={time} />}
      {freedLabel > 0 && <VoxProStrip bg="#efdab1" color="#37313a" fontSize={76} rotate={1.4} entrance="none"
        style={{position: 'absolute', top: 815, right: 115, opacity: freedLabel}}>أَعْتَقَهُ أَبُو بَكْرٍ</VoxProStrip>}
      <SlantedSheet frame={frame} start={sheet} until={at(citation.from)} color="#edd2a7"><UmarQuote time={time} /></SlantedSheet>
      {time >= citation.from && time < citation.to && <UmarQuote time={time} />}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[{from: ahad.start, to: ahad.end + .1}, {from: abuBakr.start, to: citation.to},
          {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-25} duckDb={-7} fadeIn={16} fadeOut={34}
          duck={[{from: 0, to: ctaStart}]} mute={[{from: at(ahad.start) - 3, to: at(ahad.end + .08)},
            {from: at(abuBakr.start) - 3, to: ctaStart}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.38), event: 'titleHit', db: -37},
        {at: at(stone), event: 'poseJump', db: -43},
        {at: at(question), event: 'slide', db: -38},
        {at: at(identity), event: 'printLand', db: -41},
        {at: at(setting), event: 'slide', db: -40},
        {at: at(account), event: 'slide', db: -39},
        {at: at(heat), event: 'slide', db: -40},
        {at: at(reply), event: 'poseJump', db: -42},
        {at: iris, event: 'inkBlackout', db: -39},
        {at: at(relief.from), event: 'printLand', db: -44},
        {at: at(saw), event: 'slide', db: -37},
        {at: at(freed), event: 'printLand', db: -41},
        {at: sheet, event: 'pageTurn', db: -39},
        {at: at(citation.from - .07), event: 'shapePop', db: -43},
        {at: ctaStart - 5, event: 'slide', db: -43},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={pictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const bilalStoodFirm = {
  id: 'BilalStoodFirm',
  component: BilalStoodFirm,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
