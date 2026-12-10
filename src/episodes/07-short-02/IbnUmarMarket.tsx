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
const at = (time: number) => secToFrame(time, fps);
const word = (phrase: string) => {
  const cue = findCueTime(captions.cues, phrase);
  if (!cue) throw new Error(`Missing caption anchor: ${phrase}`);
  return cue.start;
};
const morning = word('وفي الصباح');
const credit = word('علفا بدرهم');
const ask = word('فأين ذهب ماله');
const witness = word('هكذا روى');
const identity = word('الصحابي عبد الله بن عمر');
const heard = word('قد سمع من جار');
const saw = word('فلما رآه');
const household = word('ذهب يسأل');
const distributed = word('وزع المال');
const tookCloth = word('ثم خرج والقطيفة');
const gaveCloth = word('وعاد وقد أعطاها');
const marketAgain = word('فرجع أيوب');
const finalContrast = word('رجل يوزع الآلاف');
const lastPurchase = word('ثم يطلب علفا بدرهم');
const lead = 15;
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;
const paper = 'textures/paper-vintage.jpg';
const shot = (i: number) => `07-short-02/shots/shot-${String(i).padStart(2, '0')}.jpg`;

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: morning, src: shot(1), s0: 1.035, s1: 1.12, x1: -14},
  {from: morning, to: ask, src: shot(1), s0: 1.13, s1: 1.18, x0: -12, x1: 15},
  {from: ask, to: identity, src: shot(3), s0: 1.05, s1: 1.17, x1: 14},
  {from: identity, to: heard, src: shot(1), s0: 1.16, s1: 1.21, x0: 29, x1: 45},
  {from: heard, to: saw, src: shot(6), s0: 1.12, s1: 1.04, y0: -19},
  {from: saw, to: household, src: shot(3), s0: 1.11, s1: 1.05, x0: 21},
  {from: household, to: distributed, src: shot(4), s0: 1.05, s1: 1.12, x1: -12},
  {from: distributed, to: tookCloth, src: shot(7), s0: 1.12, s1: 1.05, y0: 17},
  {from: tookCloth, to: gaveCloth, src: shot(8), s0: 1.07, s1: 1.12, x1: -13},
  {from: gaveCloth, to: marketAgain, src: shot(9), s0: 1.04, s1: 1.11, x1: 13},
  {from: marketAgain, to: finalContrast, src: shot(5), s0: 1.04, s1: 1.11, x1: 12},
  {from: finalContrast, to: lastPurchase, src: shot(7), s0: 1.055, s1: 1.13, x1: -17},
  {from: lastPurchase, to: (ctaStart + lead + 2) / fps, src: shot(1), s0: 1.12, s1: 1.18, x0: -13},
];

const MarketNote = ({time}: {time: number}) => {
  const amount = voxReveal(time, credit - .10, credit + .36);
  const thread = voxReveal(time, credit + .12, credit + 1.12);
  const mark = voxReveal(time, credit + .03, credit + .65);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(158deg,#e7cca3ad,#d4b383ef),url(${staticFile(paper)}) center / cover`,
      color: '#282833', clipPath: 'polygon(0 0,100% 0,100% 68%,67% 73%,0 67%)',
    }}>
      <div style={{position: 'absolute', top: 170, left: 96, right: 106, height: 225,
        borderTop: '6px solid #a94c3e', borderBottom: '2px solid #83664f', transform: 'rotate(-2deg)'}} />
      <ArabicText face="plex" style={{position: 'absolute', top: 192, right: 146, fontSize: 55, color: '#413742'}}>
        بِالْأَمْسِ
      </ArabicText>
      <ArabicText style={{position: 'absolute', top: 302, right: 146, fontSize: 89, fontWeight: 700}}>
        آلَافُ الدَّرَاهِمِ
      </ArabicText>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M304 410 C233 534 251 645 395 708" stroke="#423342" opacity={.22} strokeDasharray="7 15" strokeWidth={5} fill="none" />
        <PathReveal d="M304 410 C233 534 251 645 395 708" progress={thread} stroke="#74434a"
          strokeWidth={10} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <div style={{position: 'absolute', top: 714, left: 132, right: 105, height: 388, background: '#363444',
        transform: `rotate(3deg) translateX(${90 * (1 - amount)}px)`, opacity: amount, color: '#f7eac8',
        boxShadow: '9px 18px 0 #503e3a55', borderTop: '5px solid #d3a05b'}}>
        <ArabicText face="plex" style={{position: 'absolute', top: 30, right: 55, fontSize: 53}}>فِي السُّوقِ</ArabicText>
        <div style={{position: 'absolute', top: 208, right: 49, width: 391 * mark, height: 39,
          background: '#9b6545', filter: 'url(#markerEdge)'}} />
        <ArabicText style={{position: 'absolute', top: 123, right: 51, fontSize: 88, fontWeight: 700}}>دِرْهَمٌ وَاحِدٌ</ArabicText>
        <ArabicText face="plex" style={{position: 'absolute', top: 278, right: 56, fontSize: 54, color: '#f1cb80'}}>
          ثَمَنُ الْعَلَفِ
        </ArabicText>
      </div>
      <VoxStickerProp src="07-short-02/props/coin.png" height={163} enterFrame={at(credit + .1)} baseRotate={-13}
        style={{position: 'absolute', left: 175, top: 798}} />
      <VoxStickerProp src="07-short-02/props/feed.png" height={233} enterFrame={at(credit + .36)} baseRotate={-12}
        style={{position: 'absolute', left: 112, top: 980}} />
    </AbsoluteFill>
  );
};

const ClothThread = ({time}: {time: number}) => {
  const unfold = voxReveal(time, tookCloth, gaveCloth);
  const away = voxReveal(time, gaveCloth, gaveCloth + .66);
  return (
    <div style={{
      position: 'absolute', top: 890, left: 87, right: 101, height: 448, color: '#342939',
      background: `linear-gradient(175deg,#e9cfa6be,#f1decaf5),url(${staticFile(paper)}) center / cover`,
      clipPath: 'polygon(0 6%,100% 0,98% 100%,0 95%)', transform: 'rotate(-1.4deg)',
    }}>
      <ArabicText face="plex" style={{position: 'absolute', top: 61, right: 63, fontSize: 52, fontWeight: 600}}>
        الْقَطِيفَةُ
      </ArabicText>
      <svg width={892} height={448} style={{position: 'absolute', inset: 0}} aria-hidden>
        <PathReveal d="M705 241 Q520 177 214 321" progress={unfold} stroke="#963c40" strokeWidth={9}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="07-short-02/props/cloth.png" height={184} enterFrame={at(tookCloth + .12)}
        baseRotate={-10} style={{position: 'absolute', top: 137 - 18 * away, left: 520 - 410 * unfold, opacity: 1 - .88 * away}} />
      <ArabicText style={{position: 'absolute', top: 323, left: 73, fontSize: 65, fontWeight: 700, opacity: away}}>
        أَعْطَاهَا
      </ArabicText>
    </div>
  );
};

const IbnUmarMarket = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const open = windowEnvelope(time, {from: .45, to: morning + .45}, .27, .25);
  const name = windowEnvelope(time, {from: identity + .22, to: heard}, .24, .3);
  const cloth = windowEnvelope(time, {from: tookCloth, to: marketAgain}, .2, .22);
  const end = windowEnvelope(time, {from: lastPurchase + .17, to: captions.duration + .18}, .20, .23);
  const slideStart = at(credit) - 13;
  const inkStart = at(distributed) - 12;

  return (
    <VoxProStage filmGrain={0} filmVignette={.24} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={cloth * .13} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('07-short-02/grain.png')})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {open > 0 && <VoxProStrip bg="#934e36" color="#fff4d5" rotate={1.2} fontSize={63} entrance="none"
        style={{position: 'absolute', right: 128, top: 117, opacity: open}}>أَيْنَ ذَهَبَ الْمَالُ؟</VoxProStrip>}
      <SlantedSheet frame={frame} start={slideStart} until={at(credit)} color="#d9b483"><MarketNote time={time} /></SlantedSheet>
      {time >= credit && time < ask && <MarketNote time={time} />}
      {name > 0 && <div style={{position: 'absolute', right: 102, top: 128, opacity: name, padding: '8px 23px 14px',
        background: '#343044e8', borderRight: '7px solid #d2a568', color: '#f9e5ba'}}>
        <ArabicText face="plex" style={{fontSize: 61, fontWeight: 600}}>عَبْدُ اللَّهِ بْنُ عُمَرَ</ArabicText>
        <ArabicText style={{fontSize: 35}}>رَضِيَ اللَّهُ عَنْهُمَا</ArabicText>
      </div>}
      <InkBlackout frame={frame} start={inkStart} dur={12} color="#382c3b" autoUnmount />
      {cloth > 0 && <AbsoluteFill style={{opacity: cloth, pointerEvents: 'none'}}><ClothThread time={time} /></AbsoluteFill>}
      {end > 0 && <VoxProStrip bg="#efe1bd" color="#3d303d" rotate={-2} fontSize={63} entrance="none"
        style={{position: 'absolute', right: 138, top: 124, opacity: end}}>دِرْهَمٌ إِلَى أَجَلٍ</VoxProStrip>}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[{from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile('07-short-02/narration.flac')} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-7} fadeIn={16} fadeOut={41}
          duck={[{from: 0, to: ctaStart}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.47), event: 'titleHit', db: -37},
        {at: at(morning), event: 'slide', db: -39},
        {at: slideStart, event: 'pageTurn', db: -35},
        {at: at(credit + .1), event: 'shapePop', db: -38},
        {at: at(credit + .36), event: 'popIn', db: -39},
        {at: at(ask), event: 'slide', db: -41},
        {at: at(witness + .16), event: 'poseJump', db: -43},
        {at: at(identity), event: 'printLand', db: -41},
        {at: at(heard), event: 'slide', db: -40},
        {at: at(household), event: 'slide', db: -40},
        {at: inkStart, event: 'inkBlackout', db: -36},
        {at: at(tookCloth + .12), event: 'scribble', db: -39},
        {at: at(gaveCloth), event: 'slide', db: -39},
        {at: at(marketAgain), event: 'slide', db: -40},
        {at: at(lastPurchase + .17), event: 'printLand', db: -40},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={lead} /></Sequence>
    </VoxProStage>
  );
};

export const ibnUmarMarket = {
  id: 'IbnUmarMarket',
  component: IbnUmarMarket,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
