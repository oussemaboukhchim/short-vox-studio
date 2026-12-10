import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {secToFrame, findCueTime} from '../../engine/vox/timing';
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

const recognize = speech('وفيها أناس يعرفهم').start;
const told = speech('وحين قص رؤياه').start;
const named = speech('إنه الصحابي').start;
const asleep = speech('كان شابا ينام').start;
const dream = speech('وفي تلك الرؤيا').start;
const comparison = speech('فرآها كالبئر').start;
const seekRefuge = speech('أعوذ بالله من النار').start;
const reply = speech('ثم لقيهم ملك آخر').start;
const beCalm = speech('لم ترع').start;
const sister = speech('فحكى عبد الله رؤياه').start;
const hafsa = speech('لأخته حفصة').start;
const respect = speech('رضي الله عنها').start;
const passage = speech('فقصتها على رسول الله').start;
const praise = speech('نعم الرجل عبد الله');
const counsel = speech('لو كان يصلي من الليل');
const change = speech('فصار عبد الله يصلي').start;
const littleSleep = speech('ولا ينام منه إلا قليلا').start;

const wellRange = {from: comparison - .13, to: reply};
const quoteRange = {from: praise.start, to: change};
const ctaStart = Math.ceil(captions.duration * fps) + 9;
const ctaPictureDelay = 14;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;
const root = '07-short-01';
const parchment = 'textures/paper-vintage.jpg';
const shot = (number: number) => `${root}/shots/shot-${String(number).padStart(2, '0')}.jpg`;

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: recognize, src: shot(1), s0: 1.045, s1: 1.11, x1: -12},
  {from: recognize, to: told, src: shot(3), s0: 1.08, s1: 1.16, x1: 12, y1: 13},
  {from: told, to: named, src: shot(1), s0: 1.16, s1: 1.24, x0: -22, x1: -29},
  {from: named, to: asleep, src: shot(2), s0: 1.12, s1: 1.055, x0: -14},
  {from: asleep, to: comparison, src: shot(3), s0: 1.05, s1: 1.12, y1: -12},
  {from: comparison, to: sister, src: shot(4), s0: 1.12, s1: 1.045, x0: -18},
  {from: sister, to: hafsa, src: shot(6), s0: 1.04, s1: 1.11, y1: -13},
  {from: hafsa, to: respect, src: shot(7), s0: 1.045, s1: 1.095, x1: -15},
  {from: respect, to: passage, src: shot(8), s0: 1.07, s1: 1.12, x1: 21},
  {from: passage, to: littleSleep, src: shot(9), s0: 1.13, s1: 1.045, x0: -18},
  {from: littleSleep, to: (ctaStart + ctaPictureDelay) / fps, src: shot(5), s0: 1.08, s1: 1.16, y1: 13},
];

// The sketch only illustrates the well comparison in the narration.
const WellSketch = ({time}: {time: number}) => {
  const mouth = voxReveal(time, comparison, comparison + .7);
  const descent = voxReveal(time, comparison + .25, comparison + 1.23);
  const rim = 'M220 572 C220 470 860 470 860 572 C860 690 220 690 220 572Z';
  const wall = 'M220 581 L278 1114 Q530 1263 804 1114 L860 581';
  const ropelight = voxReveal(time, comparison + .57, seekRefuge + .40);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(162deg,#f1dfb7db,#ccb389e8 70%,#8d725ff0),url(${staticFile(parchment)}) center / cover`,
      clipPath: 'polygon(0 0,100% 0,100% 72%,61% 70%,0 74%)',
    }}>
      <ArabicText face="plex" style={{position: 'absolute', top: 189, right: 131, fontSize: 66, color: '#342f35', fontWeight: 600}}>
        كَالْبِئْرِ
      </ArabicText>
      <div style={{position: 'absolute', top: 329, left: 118, right: 125, height: 4, background: '#80604f63'}} />
      <svg width={1080} height={1920} aria-hidden style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="well-wall-light" x1="0%" y1="0%" x2="30%" y2="100%">
            <stop offset="0%" stopColor="#a78967" />
            <stop offset="100%" stopColor="#3b3740" />
          </linearGradient>
        </defs>
        <path d={wall + 'Z'} fill="url(#well-wall-light)" opacity={descent * .77} />
        <path d="M226 631Q541 758 850 631 M235 726Q541 853 843 726 M247 827Q541 954 831 827 M257 921Q541 1048 822 921 M270 1020Q541 1147 811 1020"
          stroke="#e7cf9b" opacity={descent * .44} strokeWidth={5} fill="none" />
        <ellipse cx={540} cy={572} rx={320} ry={92} fill="#272530" opacity={mouth} />
        <PathReveal d={rim} progress={mouth} stroke="#b48050" strokeWidth={21} style={{filter: 'url(#pencil)'}} />
        <PathReveal d={wall} progress={descent} stroke="#53424a" strokeWidth={12} style={{filter: 'url(#pencil)'}} />
        <PathReveal d="M442 582 C464 733 504 841 530 1030" progress={ropelight}
          stroke="#eac890" strokeWidth={10} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="07-short-01/props/rope.png" enterFrame={at(comparison + .24)} height={230}
        baseRotate={-12} style={{position: 'absolute', top: 388, left: 111}} />
    </AbsoluteFill>
  );
};

const QuotedCounsel = ({time}: {time: number}) => {
  const firstLine = voxReveal(time, praise.start - .05, praise.start + .31);
  const secondLine = voxReveal(time, counsel.start - .05, counsel.start + .32);
  const mark = voxReveal(time, counsel.start + .1, counsel.end);
  const relay = windowEnvelope(time, {from: passage, to: praise.start}, .38, .29);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(174deg,#eadac2ab,#cfaf79e0),url(${staticFile(parchment)}) center / cover`,
      color: '#292736',
    }}>
      <div style={{position: 'absolute', inset: '120px 105px 212px 108px', border: '2px solid #674b4580'}} />
      <div style={{position: 'absolute', top: 120, left: 108, right: 105, height: 266, background: '#29313c', borderBottom: '7px solid #ae8061'}} />
      <ArabicText face="plex" style={{position: 'absolute', top: 201, right: 158, fontSize: 58, color: '#fbefd3', fontWeight: 600}}>
        صَحِيحُ الْبُخَارِيِّ
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 288, right: 158, fontSize: 41, color: '#ecd1a1'}}>
        حَدِيثُ قِيَامِ اللَّيْلِ
      </ArabicText>
      <VoxStickerProp src="07-short-01/props/mat.png" height={169} enterFrame={at(passage + .1)}
        baseRotate={-17} style={{position: 'absolute', left: 153, top: 265}} />
      {relay > 0 && (
        <div style={{position: 'absolute', top: 629, left: 180, right: 180, textAlign: 'center', opacity: relay}}>
          <ArabicText style={{fontSize: 69, fontWeight: 700}}>رُؤْيَا عَبْدِ اللَّهِ</ArabicText>
          <svg width={720} height={155} aria-hidden>
            <PathReveal d="M360 24 V123" progress={voxReveal(time, passage + .2, passage + 1.1)}
              stroke="#906444" strokeWidth={5} strokeLinecap="round" />
            <path d="M343 111 L360 128 L377 111" fill="none" stroke="#906444" strokeWidth={5} />
          </svg>
          <ArabicText style={{fontSize: 67, color: '#433548'}}>رَوَتْهَا حَفْصَةُ</ArabicText>
        </div>
      )}
      <div style={{position: 'absolute', top: 611, left: 145, right: 145, textAlign: 'center', opacity: firstLine}}>
        <ArabicText style={{fontSize: 88, fontWeight: 700, lineHeight: 1.4}}>نِعْمَ الرَّجُلُ عَبْدُ اللَّهِ</ArabicText>
      </div>
      <div style={{position: 'absolute', top: 846, left: 135, right: 135, textAlign: 'center', opacity: secondLine}}>
        <div style={{position: 'absolute', top: 178, right: 91, width: 635 * mark, height: 48, background: '#eabf64',
          mixBlendMode: 'multiply', filter: 'url(#markerEdge)'}} />
        <ArabicText style={{fontSize: 83, fontWeight: 700, position: 'relative', lineHeight: 1.4}}>
          لَوْ كَانَ يُصَلِّي<br />مِنَ اللَّيْلِ
        </ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const IbnUmarNightPrayer = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const open = windowEnvelope(time, {from: .25, to: 4.9}, .27, .32);
  const name = windowEnvelope(time, {from: named + .32, to: asleep}, .27, .32);
  const well = windowEnvelope(time, wellRange, .23, .27);
  const calm = windowEnvelope(time, {from: beCalm, to: sister}, .18, .28);
  const inkStart = at(dream) - 10;
  const sheetStart = at(passage) - 14;

  return (
    <VoxProStage filmGrain={0} filmVignette={.24} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={well * .5} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('07-short-01/grain.png')})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {open > 0 && <VoxProStrip bg="#4f4c60" color="#fff0cc" rotate={1.4} fontSize={67} entrance="none"
        style={{position: 'absolute', right: 116, top: 131, opacity: open}}>رُؤْيَا غَيَّرَتْ لَيْلَهُ</VoxProStrip>}
      {name > 0 && <div style={{position: 'absolute', right: 104, top: 166, opacity: name, padding: '7px 20px 15px',
        background: '#272735e8', borderRight: '7px solid #cc965c', color: '#f9e4b4'}}>
        <ArabicText face="plex" style={{fontSize: 64, fontWeight: 600}}>عَبْدُ اللَّهِ بْنُ عُمَرَ</ArabicText>
        <ArabicText style={{fontSize: 37}}>رَضِيَ اللَّهُ عَنْهُمَا</ArabicText>
      </div>}
      {time >= sister && time < hafsa && (
        <AbsoluteFill style={{background: 'linear-gradient(152deg,#6c4c37,#2a2833 80%)'}}>
          <Img src={staticFile(shot(6))} style={{position: 'absolute', left: 75, top: 245, width: 930,
            border: '11px solid #dec49c', transform: `scale(${1 + .025 * voxReveal(time, sister, hafsa)})`}} />
        </AbsoluteFill>
      )}
      <InkBlackout frame={frame} start={inkStart} dur={10} color="#292739" autoUnmount />
      {well > 0 && <AbsoluteFill style={{opacity: well}}><WellSketch time={time} /></AbsoluteFill>}
      {calm > 0 && <VoxProStrip bg="#d9c195" color="#282632" fontSize={87} rotate={-2} entrance="none"
        style={{position: 'absolute', top: 295, right: 162, opacity: calm}}>لَمْ تُرَعْ</VoxProStrip>}
      <SlantedSheet frame={frame} start={sheetStart} until={at(passage)} color="#e2c599"><QuotedCounsel time={time} /></SlantedSheet>
      {time >= passage && time < change && <QuotedCounsel time={time} />}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[quoteRange, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile('07-short-01/narration.flac')} />
      <Sequence durationInFrames={at(passage)} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-25} duckDb={-7} fadeIn={14} fadeOut={38}
          duck={[{from: 0, to: at(passage)}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.32), event: 'titleHit', db: -34},
        {at: at(recognize), event: 'slide', db: -37},
        {at: at(told), event: 'slide', db: -40},
        {at: at(named + .26), event: 'printLand', db: -40},
        {at: at(asleep), event: 'slide', db: -41},
        {at: inkStart, event: 'inkBlackout', db: -35},
        {at: at(comparison), event: 'scribble', db: -37},
        {at: at(comparison + .24), event: 'popIn', db: -39},
        {at: at(reply), event: 'slide', db: -41},
        {at: at(beCalm), event: 'printLand', db: -41},
        {at: at(sister), event: 'slide', db: -38},
        {at: at(hafsa), event: 'slide', db: -39},
        {at: sheetStart, event: 'pageTurn', db: -36},
        {at: ctaStart - 2, event: 'slide', db: -42},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const ibnUmarNightPrayer = {
  id: 'IbnUmarNightPrayer',
  component: IbnUmarNightPrayer,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
