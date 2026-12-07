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
const speech = (phrase: string) => {
  const window = findCueTime(captions.cues, phrase);
  if (!window) throw new Error(`Missing aligned phrase: ${phrase}`);
  return window;
};
const question = speech('فكيف يثبت على دينه').start;
const identity = speech('هذا ما واجهه الصحابي').start;
const questionEnd = speech('ويبر أمه').end;
const mother = speech('ذكّرته أمه بوصية').start;
const insist = speech('وقالت له إنها أمه').start;
const waiting = speech('ومضت على ما أقسمت عليه').start;
const fainted = speech('حتى غشي عليها').start;
const water = speech('فقام أخ لسعد فسقاها').start;
const heldFirm = speech('وبقي سعد على إسلامه').start;
const answer = speech('وجاء الجواب في القرآن').start;
const quote = {from: speech('وإن جاهداك').start, to: captions.duration + 0.24};
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const ctaPictureDelay = 13;
const durationInFrames = ctaStart + ctaFrames;
const paper = 'textures/paper-vintage.jpg';
const shot = (index: number) => `06-short-01/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: question, src: shot(1), s0: 1.025, s1: 1.11, x1: -15},
  {from: question, to: identity, src: shot(2), s0: 1.045, s1: 1.125, x1: 12},
  {from: identity, to: mother, src: shot(3), s0: 1.09, s1: 1.038, x0: 23},
  {from: mother, to: insist, src: shot(4), s0: 1.045, s1: 1.11, y1: -16},
  {from: insist, to: waiting, src: shot(1), s0: 1.11, s1: 1.18, x0: -27, x1: -22},
  {from: waiting, to: fainted, src: shot(5), s0: 1.045, s1: 1.11, x1: 12},
  {from: fainted, to: water, src: shot(6), s0: 1.13, s1: 1.04, y0: 28},
  {from: water, to: heldFirm, src: shot(7), s0: 1.04, s1: 1.11, x1: -13},
  {from: heldFirm, to: answer, src: shot(8), s0: 1.11, s1: 1.055, x0: -24},
  {from: answer, to: (ctaStart + ctaPictureDelay + 2) / fps, src: shot(9), s0: 1.045, s1: 1.1, y1: -9},
];

const verseLines = [
  {text: 'وَإِنْ جَاهَدَاكَ عَلَى أَنْ تُشْرِكَ بِي', window: speech('وإن جاهداك على أن تشرك بي')},
  {text: 'مَا لَيْسَ لَكَ بِهِ عِلْمٌ', window: speech('ما ليس لك به علم')},
  {text: 'فَلَا تُطِعْهُمَا', window: speech('فلا تطعهما')},
  {text: 'وَصَاحِبْهُمَا فِي الدُّنْيَا مَعْرُوفًا', window: speech('وصاحبهما في الدنيا معروفا')},
];

const PassageOfTime = ({time}: {time: number}) => {
  const ink = voxReveal(time, waiting + 0.16, fainted - 0.05);
  return (
    <AbsoluteFill style={{
      background: 'linear-gradient(135deg,#30251ae0,#2a2a42ed 71%,#59453bc9)',
      clipPath: 'polygon(0 3%,100% 0,100% 73%,72% 77%,0 73%)',
    }}>
      <svg width={1080} height={1920} aria-hidden style={{position: 'absolute', inset: 0}}>
        <path d="M241 893 Q476 393 887 792" fill="none" stroke="#f2e1b0" strokeWidth={3} strokeDasharray="8 18" opacity={.38} />
        <PathReveal d="M241 893 Q476 393 887 792" progress={ink} stroke="#ecce90" strokeWidth={9}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
        <path d="M210 973H876" fill="none" stroke="#d9bc8d" strokeWidth={2} opacity={0.44} />
      </svg>
      <VoxStickerProp src="06-short-01/props/cup.png" height={303} baseRotate={-5}
        enterFrame={at(waiting + .14)} style={{position: 'absolute', top: 916, left: 405}} />
    </AbsoluteFill>
  );
};

const VerseBoard = ({time}: {time: number}) => (
  <AbsoluteFill style={{
    background: `linear-gradient(140deg,#f3e3bb95,#d7b17f70),url(${staticFile(paper)}) center / cover`,
    color: '#2f211b',
  }}>
    <AbsoluteFill style={{
      background: 'linear-gradient(104deg,#24283a,#454255)',
      clipPath: 'polygon(0 0,100% 0,100% 21%,27% 24%,0 21%)',
    }} />
    <VoxStickerProp src="06-short-01/props/indigo-cloth.png" height={248} baseRotate={-12} enterFrame={at(quote.from + 0.08)}
      style={{position: 'absolute', left: 90, top: 157}} />
    <ArabicText face="plex" style={{
      position: 'absolute', top: 202, right: 123, fontSize: 73, fontWeight: 600, color: '#f1e3c5',
    }}>سُورَةُ لُقْمَانَ</ArabicText>
    <ArabicText face="plex" style={{
      position: 'absolute', top: 311, right: 123, fontSize: 46, color: '#e8d5ad',
    }}>الْآيَةُ ١٥</ArabicText>
    <div style={{position: 'absolute', inset: '499px 109px 349px 88px', borderBlock: '1px solid #ad8767'}} />
    {verseLines.map(({text, window}, index) => {
      const visible = voxReveal(time, window.start - .08, window.start + .24);
      const emphasis = index >= 2 ? voxReveal(time, window.start + .18, window.end) : 0;
      return (
        <div key={text} style={{
          position: 'absolute', top: [621, 800, 993, 1241][index], right: 111, left: 90, opacity: visible, textAlign: 'center',
        }}>
          <div style={{
            position: 'absolute', right: index === 2 ? 215 : 70, bottom: 13, width: (index === 2 ? 407 : 695) * emphasis,
            height: 42, background: '#e4ba52c4', filter: 'url(#markerEdge)', mixBlendMode: 'multiply',
          }} />
          <ArabicText style={{
            position: 'relative', fontSize: index === 2 ? 105 : 77, fontWeight: 700, lineHeight: 1.4,
            color: index === 3 ? '#403343' : '#2f211b',
          }}>{text}</ArabicText>
        </div>
      );
    })}
  </AbsoluteFill>
);

const SaadAndHisMother = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const waitingOpacity = windowEnvelope(time, {from: waiting, to: fainted}, .21, .23);
  const revealName = windowEnvelope(time, {from: identity + .38, to: mother - .2}, .21, .32);
  const inkStart = at(waiting) - 12;
  const sheetStart = at(quote.from) - 13;
  return (
    <VoxProStage filmGrain={0} filmVignette={0.23} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={waitingOpacity * 0.48} />
      {time >= .4 && time < Math.min(questionEnd, 5.1) && (
        <VoxProStrip entrance="none" fontSize={72} rotate={-2} bg="#813c31" color="#f9e7c1"
          style={{position: 'absolute', top: 130, left: 101}}>قَسَمُ أُمِّ سَعْدٍ</VoxProStrip>
      )}
      {revealName > 0 && (
        <div style={{
          position: 'absolute', top: 180, right: 132, left: 118, opacity: revealName,
          background: '#272220ed', borderRight: '7px solid #e0b36e', padding: '11px 23px 18px', color: '#f7e7bf',
        }}>
          <ArabicText face="plex" style={{fontSize: 55, fontWeight: 600}}>سَعْدُ بْنُ أَبِي وَقَّاصٍ</ArabicText>
          <ArabicText style={{fontSize: 34}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}
      <InkBlackout frame={frame} start={inkStart} dur={12} color="#292332" autoUnmount />
      {waitingOpacity > 0 && <AbsoluteFill style={{opacity: waitingOpacity}}><PassageOfTime time={time} /></AbsoluteFill>}
      <SlantedSheet frame={frame} start={sheetStart} color="#efdfb7" until={at(quote.from)}>
        <VerseBoard time={time} />
      </SlantedSheet>
      {time >= quote.from && time < quote.to && <VerseBoard time={time} />}
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('06-short-01/grain.png')})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[quote, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile('06-short-01/narration.flac')} />
      <Sequence durationInFrames={at(answer)} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-25} duckDb={-6} fadeIn={13} fadeOut={33}
          duck={[{from: 0, to: at(answer)}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.40), event: 'titleHit', db: -35},
        {at: at(question), event: 'slide', db: -38},
        {at: at(identity), event: 'printLand', db: -35},
        {at: at(identity + .38), event: 'poseJump', db: -43},
        {at: at(mother), event: 'slide', db: -38},
        {at: at(insist), event: 'poseJump', db: -37},
        {at: inkStart, event: 'inkBlackout', db: -35},
        {at: at(waiting + .14), event: 'popIn', db: -41},
        {at: at(waiting + .21), event: 'scribble', db: -39},
        {at: at(fainted), event: 'slide', db: -39},
        {at: at(water), event: 'shapePop', db: -38},
        {at: at(heldFirm), event: 'slide', db: -39},
        {at: sheetStart, event: 'pageTurn', db: -38},
        {at: at(quote.from - .04), event: 'printLand', db: -42},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const saadAndHisMother = {
  id: 'SaadAndHisMother',
  component: SaadAndHisMother,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
