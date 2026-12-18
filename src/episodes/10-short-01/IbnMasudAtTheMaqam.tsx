import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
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
const at = (time: number) => secToFrame(time, fps);
const speech = (phrase: string) => {
  const timing = findCueTime(captions.cues, phrase);
  if (!timing) throw new Error(`Missing aligned cue: ${phrase}`);
  return timing.start;
};
const volunteer = speech('فتقدم الرجل');
const mecca = speech('في مكة');
const meeting = speech('أراد الصحابة');
const name = speech('فقال عبد الله');
const answer = speech('أنا');
const source = speech('وفي خبر ابن إسحاق');
const fear = speech('لما خافوا عليه');
const leaveMe = speech('دعوني');
const dawn = speech('وفي الضحى');
const seated = speech('وقريش جلوس');
const stood = speech('قام عند المقام');
const rose = speech('فقاموا إليه');
const continued = speech('وهو يواصل القراءة');
const returned = speech('ثم رجع');
const question = speech('هل تراجع');
const offer = speech('ولئن شئتم');
const tomorrow = speech('غدا');

const quranRange = captions.quranRanges[0];
const mushafData = quranRange.mushaf as MushafAyahData;
const quranWindow = {from: quranRange.muteFrom, to: quranRange.muteTo};
const ctaStart = Math.ceil(captions.duration * fps) + 7;
const ctaFrames = shortCtaDurationInFrames(true);
const pictureDelay = 14;
const durationInFrames = ctaStart + ctaFrames;
const asset = (name: string) => `10-short-01/${name}`;
const shot = (id: number) => asset(`shots/shot-${String(id).padStart(2, '0')}.jpg`);

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: volunteer, src: shot(1), s0: 1.02, s1: 1.10, x1: -11},
  {from: volunteer, to: mecca, src: shot(2), s0: 1.08, s1: 1.135, y1: -15},
  {from: mecca, to: meeting, src: shot(8), s0: 1.09, s1: 1.035, y0: 20},
  {from: meeting, to: name, src: shot(6), s0: 1.035, s1: 1.13, x1: 17},
  {from: name, to: source, src: shot(2), s0: 1.06, s1: 1.14, y1: -18},
  {from: source, to: leaveMe, src: shot(6), s0: 1.08, s1: 1.14, x1: 19},
  {from: leaveMe, to: dawn, src: shot(3), s0: 1.04, s1: 1.1, x1: -12},
  {from: dawn, to: seated, src: shot(8), s0: 1.08, s1: 1.13, x1: -9},
  {from: seated, to: stood, src: shot(7), s0: 1.04, s1: 1.11, x1: 12},
  {from: stood, to: rose, src: shot(4), s0: 1.025, s1: 1.12, x1: -12},
  {from: rose, to: continued, src: shot(9), s0: 1.06, s1: 1.11, x1: 16},
  {from: continued, to: returned, src: shot(4), s0: 1.085, s1: 1.13, x1: 6},
  {from: returned, to: question, src: shot(5), s0: 1.04, s1: 1.13, x1: -12},
  {from: question, to: offer, src: shot(6), s0: 1.07, s1: 1.135, y1: -18},
  {from: offer, to: (ctaStart + pictureDelay + 1) / fps, src: shot(5), s0: 1.10, s1: 1.042, x0: 12},
];

const MeetingNote = ({time}: {time: number}) => {
  const ink = voxReveal(time, fear - .3, fear + .35);
  return (
    <VoxPaperSheet style={{position: 'absolute', top: 220, left: 83, right: 99, height: 960, transform: 'rotate(-1.2deg)'}}>
      <Img src={staticFile(shot(2))} style={{position: 'absolute', left: 49, top: 60, width: 795, height: 618,
        objectFit: 'cover', objectPosition: '50% 39%', border: '7px solid #e7c89a', filter: 'saturate(.77)'}} />
      <VoxHandDrawnCircle width={1080} height={1920} cx={481} cy={391} rx={187} ry={230}
        color="#ffda8c" strokeWidth={7} progress={ink} />
      <svg width={890} height={960} aria-hidden style={{position: 'absolute', inset: 0}}>
        <PathReveal d="M393 585 Q363 689 237 738 L213 759" progress={ink} stroke="#8d4538"
          strokeWidth={7} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <ArabicText face="plex" style={{position: 'absolute', top: 728, right: 57, fontSize: 57, fontWeight: 600, color: '#392e30'}}>
        تَطَوَّعَ فَخَافُوا عَلَيْهِ
      </ArabicText>
      <ArabicText style={{position: 'absolute', top: 831, right: 57, fontSize: 41, color: '#704536'}}>
        سِيرَةُ ابْنِ إِسْحَاقَ
      </ArabicText>
    </VoxPaperSheet>
  );
};

const IbnMasudAtTheMaqam = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const opener = windowEnvelope(time, {from: .38, to: volunteer + .4}, .18, .17);
  const introduction = windowEnvelope(time, {from: name + .22, to: source}, .22, .24);
  const note = windowEnvelope(time, {from: source, to: leaveMe}, .22, .2);
  const quranEntry = at(quranWindow.from) - 10;
  const afterQuran = at(quranWindow.to);
  const reprise = windowEnvelope(time, {from: tomorrow - .12, to: ctaStart / fps}, .18, .12);
  return (
    <VoxProStage filmGrain={0} filmVignette={.21} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} overlayStrength={note * .6} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 37) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {opener > 0 && <VoxProStrip entrance="none" fontSize={55} bg="#733a34" color="#fff0c7" rotate={-1}
        style={{position: 'absolute', top: 96, left: 109, opacity: opener}}>مَكَّةُ قَبْلَ الْهِجْرَةِ</VoxProStrip>}
      {introduction > 0 && (
        <div style={{position: 'absolute', right: 108, top: 1055, opacity: introduction, background: '#302b3aee',
          borderRight: '7px solid #c69262', padding: '8px 19px 13px'}}>
          <ArabicText face="plex" style={{fontSize: 55, fontWeight: 600, color: '#fff0c7'}}>عَبْدُ اللَّهِ بْنُ مَسْعُودٍ</ArabicText>
          <ArabicText style={{fontSize: 36, color: '#eac392'}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}
      <InkBlackout frame={frame} start={at(source) - 8} dur={8} color="#342933" autoUnmount />
      {note > 0 && <AbsoluteFill style={{opacity: note}}><MeetingNote time={time} /></AbsoluteFill>}
      <SlantedSheet frame={frame} start={quranEntry} color="#b39064" until={at(quranWindow.from)}>
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} glyphFontSize={86} />
      </SlantedSheet>
      {time >= quranWindow.from && time < quranWindow.to && (
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} glyphFontSize={86} />
      )}
      {reprise > 0 && <VoxProStrip entrance="none" fontSize={72} bg="#f0d49b" color="#513128" rotate={-1.8}
        style={{position: 'absolute', top: 163, right: 143, opacity: reprise}}>غَدًا؟</VoxProStrip>}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={61}
        hideRanges={[quranWindow, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-26} duckDb={-8} fadeIn={17} fadeOut={38}
          duck={[{from: 0, to: ctaStart}]} mute={quranMuteFrames(captions.quranRanges, fps)} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.4), event: 'titleHit', db: -36},
        {at: at(volunteer), event: 'slide', db: -41},
        {at: at(mecca), event: 'slide', db: -43},
        {at: at(meeting), event: 'slide', db: -44},
        {at: at(name + .2), event: 'printLand', db: -41},
        {at: at(answer), event: 'poseJump', db: -46},
        {at: at(source) - 8, event: 'inkBlackout', db: -40},
        {at: at(fear), event: 'scribble', db: -41},
        {at: at(leaveMe), event: 'slide', db: -43},
        {at: at(dawn), event: 'slide', db: -41},
        {at: at(seated), event: 'slide', db: -44},
        {at: at(stood), event: 'printLand', db: -45},
        {at: at(continued), event: 'slide', db: -44},
        {at: Math.max(afterQuran + 1, at(returned)), event: 'slide', db: -42},
        {at: at(offer), event: 'highlight', db: -44},
        {at: at(tomorrow), event: 'payoff', db: -42},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={pictureDelay} /></Sequence>
    </VoxProStage>
  );
};
export const ibnMasudAtTheMaqam = {id: 'IbnMasudAtTheMaqam', component: IbnMasudAtTheMaqam, width: 1080, height: 1920, fps, durationInFrames};
