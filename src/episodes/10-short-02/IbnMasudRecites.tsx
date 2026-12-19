import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {DiscIris, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {findCueTime, quranMuteFrames, secToFrame} from '../../engine/vox/timing';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxMushafExcerpt, type MushafAyahData} from '../../engine/vox/VoxMushafExcerpt';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => secToFrame(seconds, fps);
const spoken = (phrase: string) => {
  const cue = findCueTime(captions.cues, phrase);
  if (!cue) throw new Error(`Missing aligned phrase: ${phrase}`);
  return cue;
};
const repeatedQuestion = spoken('وعليك أنزل').start;
const name = spoken('عبد الله بن مسعود').start;
const requestSetup = spoken('حين قال له').start;
const readToMe = spoken('اقرأ علي').start;
const replySetup = spoken('فأجابه النبي').start;
const reply = {from: spoken('فإني أحب').start, to: spoken('من غيري').end};
const listen = spoken('أسمعه').start;
const recites = spoken('فقرأ ابن مسعود').start;
const reaches = spoken('حتى بلغ').start;
const stopSetup = spoken('فقال له رسول الله').start;
const stop = {from: spoken('حسبك الآن').start, to: spoken('حسبك الآن').end};
const turned = spoken('فالتفت ابن مسعود').start;
const tears = spoken('فإذا عينا النبي').start;

const quranRange = captions.quranRanges[0];
const mushafData = quranRange.mushaf as MushafAyahData;
const quranWindow = {from: quranRange.muteFrom, to: quranRange.muteTo};
const ctaStart = Math.ceil(captions.duration * fps) + 17;
const ctaFrames = shortCtaDurationInFrames(true);
const ctaPictureDelay = 13;
const durationInFrames = ctaStart + ctaFrames;
const asset = (name: string) => `10-short-02/${name}`;
const shot = (id: number) => asset(`shots/shot-${String(id).padStart(2, '0')}.jpg`);

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: name, src: shot(1), s0: 1.03, s1: 1.12, x1: -12},
  {from: name, to: requestSetup, src: shot(2), s0: 1.045, s1: 1.10, y1: -16},
  {from: requestSetup, to: readToMe, src: shot(6), s0: 1.065, s1: 1.12, y1: -12},
  {from: readToMe, to: replySetup, src: shot(3), s0: 1.085, s1: 1.04, x0: 14},
  {from: replySetup, to: recites, src: shot(9), s0: 1.04, s1: 1.115, x1: 12},
  {from: recites, to: reaches, src: shot(4), s0: 1.04, s1: 1.11, x1: -11},
  {from: reaches, to: stopSetup, src: shot(7), s0: 1.035, s1: 1.10, x1: 15},
  {from: stopSetup, to: turned, src: shot(8), s0: 1.06, s1: 1.10, x1: 11},
  {from: turned, to: tears, src: shot(5), s0: 1.02, s1: 1.085, y1: -13},
  {from: tears, to: (ctaStart + ctaPictureDelay + 1) / fps, src: shot(5), s0: 1.085, s1: 1.13, x1: -5},
];

const ReplyInsert = ({time}: {time: number}) => {
  const letterbox = voxReveal(time, reply.from, reply.from + .42);
  const line = voxReveal(time, listen - .08, listen + .34);
  return (
    <VoxPaperSheet style={{position: 'absolute', top: 312, left: 104, right: 109, height: 944,
      transform: `rotate(${.9 + (1 - letterbox) * 1.7}deg) translateY(${(1 - letterbox) * 22}px)`}}>
      <Img src={staticFile(shot(9))} style={{position: 'absolute', top: 45, left: 43, right: 43, width: 781, height: 295,
        objectFit: 'cover', objectPosition: 'center 44%', filter: 'saturate(.68)'}} />
      <ArabicText face="amiri" style={{position: 'absolute', top: 391, left: 48, right: 48, textAlign: 'center',
        fontWeight: 700, fontSize: 73, color: '#352a32', lineHeight: 1.53}}>
        «فَإِنِّي أُحِبُّ أَنْ أَسْمَعَهُ<br />مِنْ غَيْرِي»
      </ArabicText>
      <svg width={876} height={944} aria-hidden style={{position: 'absolute', inset: 0}}>
        <PathReveal d="M664 519 Q593 532 494 521" progress={line} stroke="#a07254" strokeWidth={7}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <ArabicText face="plex" style={{position: 'absolute', top: 761, right: 64, fontSize: 47, fontWeight: 600, color: '#6e493e'}}>
        صَحِيحُ الْبُخَارِيِّ
      </ArabicText>
    </VoxPaperSheet>
  );
};

const StopType = ({time}: {time: number}) => {
  const opacity = windowEnvelope(time, stop, .20, .28);
  const circle = voxReveal(time, stop.from + .12, stop.to - .16);
  if (!opacity) return null;
  return (
    <AbsoluteFill style={{opacity, background: 'linear-gradient(90deg,#1d1729c9,#1d172945)'}}>
      <ArabicText face="amiri" style={{position: 'absolute', left: 109, right: 109, top: 695,
        fontSize: 130, fontWeight: 700, color: '#fcdfaa', textAlign: 'center', textShadow: '0 3px 10px #211b29'}}>
        حَسْبُكَ الْآنَ
      </ArabicText>
      <VoxHandDrawnCircle cx={542} cy={800} rx={344} ry={151} progress={circle} color="#e5af7d" strokeWidth={7} />
    </AbsoluteFill>
  );
};

const IbnMasudRecites = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const introduction = windowEnvelope(time, {from: name + .16, to: requestSetup}, .16, .20);
  const replyOpacity = windowEnvelope(time, reply, .25, .20);
  const replyTransition = at(reply.from) - 9;
  const mushafTransition = at(quranWindow.from) - 10;
  return (
    <VoxProStage filmGrain={0} filmVignette={.21} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} overlayStrength={replyOpacity * .58} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${frame * 19 % 128}px ${frame * 41 % 128}px`, backgroundSize: '128px',
        opacity: .12, mixBlendMode: 'overlay', pointerEvents: 'none'}} />
      {introduction > 0 && <VoxProStrip entrance="none" fontSize={57} bg="#333546" color="#f7dfaf" rotate={1.1}
        style={{position: 'absolute', top: 1044, right: 112, opacity: introduction}}>عَبْدُ اللَّهِ بْنُ مَسْعُودٍ</VoxProStrip>}
      <DiscIris frame={frame} start={replyTransition} dur={9} autoUnmount bands={['#2c2935', '#74534a', '#bf946d', '#e9c99d']} />
      {replyOpacity > 0 && <AbsoluteFill style={{opacity: replyOpacity}}><ReplyInsert time={time} /></AbsoluteFill>}
      <SlantedSheet frame={frame} start={mushafTransition} color="#b89065" until={at(quranWindow.from)}>
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      </SlantedSheet>
      {time >= quranWindow.from && time < quranWindow.to && (
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      )}
      <StopType time={time} />
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={61}
        hideRanges={[reply, quranWindow, stop, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-28} duckDb={-8} fadeIn={18} fadeOut={40}
          duck={[{from: 0, to: ctaStart}]}
          mute={[...quranMuteFrames(captions.quranRanges, fps), {from: at(quranWindow.to), to: ctaStart}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.22), event: 'titleHit', db: -42},
        {at: at(repeatedQuestion), event: 'poseJump', db: -46},
        {at: at(name), event: 'printLand', db: -42},
        {at: at(requestSetup), event: 'slide', db: -45},
        {at: at(readToMe), event: 'shapePop', db: -46},
        {at: at(replySetup), event: 'slide', db: -45},
        {at: replyTransition, event: 'inkBlackout', db: -44},
        {at: at(reply.from + .19), event: 'printLand', db: -42},
        {at: at(listen), event: 'scribble', db: -47},
        {at: at(recites), event: 'slide', db: -45},
        {at: at(reaches), event: 'slide', db: -47},
        {at: at(stop.from + .12), event: 'scribble', db: -45},
        {at: at(turned), event: 'slide', db: -47},
        {at: ctaStart - 5, event: 'slide', db: -47},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const ibnMasudRecites = {id: 'IbnMasudRecites', component: IbnMasudRecites, width: 1080, height: 1920, fps, durationInFrames};
