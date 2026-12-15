import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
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
const firstCall = speech('ارتفع الأذان').start;
const contrast = speech('وصاحب هذا الصوت').start;
const who = speech('فمن هو').start;
const bilal = speech('الصحابي بلال بن رباح').start;
const persecuted = speech('كانوا يعذبونه').start;
const firm = speech('فثبت على إسلامه').start;
const years = speech('ومضت السنون').start;
const entered = speech('ممن دخلوا الكعبة').start;
const attributed = speech('وفي أخبار فتح مكة').start;
const roof = speech('صعد على ظهر الكعبة').start;
const called = speech('وأذن').start;
const city = speech('في المدينة التي حاولوا').start;
const finalCall = speech('ارتفع صوته بالدعوة').start;
const ctaLead = 14;
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;
const paper = 'textures/paper-vintage.jpg';
const asset = (name: string) => `08-short-03/${name}`;
const shot = (id: number) => asset(`shots/shot-${String(id).padStart(2, '0')}.jpg`);

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: contrast, src: shot(1), s0: 1.035, s1: 1.12, x1: -11},
  {from: contrast, to: who, src: shot(2), s0: 1.08, s1: 1.15, x1: 11},
  {from: who, to: bilal, src: shot(7), s0: 1.14, s1: 1.08, x0: -13},
  {from: bilal, to: persecuted, src: shot(2), s0: 1.05, s1: 1.11, y1: -15},
  {from: persecuted, to: firm, src: shot(3), s0: 1.06, s1: 1.14, x1: -10},
  {from: firm, to: years, src: shot(2), s0: 1.11, s1: 1.16, y0: -9},
  {from: years, to: entered, src: shot(4), s0: 1.06, s1: 1.13, y1: -19},
  {from: entered, to: attributed, src: shot(5), s0: 1.09, s1: 1.045, x0: -16},
  {from: attributed, to: roof, src: shot(6), s0: 1.05, s1: 1.16, y1: 12},
  {from: roof, to: city, src: shot(7), s0: 1.095, s1: 1.045, x0: 15},
  {from: city, to: finalCall, src: shot(8), s0: 1.065, s1: 1.12, x1: -12},
  {from: finalCall, to: (ctaStart + ctaLead + 2) / fps, src: shot(1), s0: 1.04, s1: 1.14, x1: -11},
];

const EntryDiagram = ({time}: {time: number}) => {
  const draw = voxReveal(time, entered - .03, entered + .83);
  const path = 'M212 588 L558 513 L865 637 L515 729 Z M212 588 V1071 L515 1228 L865 1124 V637 M515 729 V1228';
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(148deg,#dfbe8fb8,#c1a580e8),url(${staticFile(paper)}) center / cover`,
      clipPath: 'polygon(0 0,100% 0,100% 68%,39% 72%,0 68%)',
    }}>
      <ArabicText face="plex" style={{position: 'absolute', top: 123, right: 137, fontSize: 64, fontWeight: 600, color: '#342b38'}}>
        دُخُولُ الْكَعْبَةِ
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 232, right: 139, fontSize: 43, color: '#683e41'}}>
        صَحِيحُ الْبُخَارِيِّ
      </ArabicText>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <path d="M211 588 558 513 865 637 515 729 Z" fill="#ddbc86" opacity={draw} />
        <path d="M212 588 L515 729 V1228 L212 1071Z" fill="#59505a" opacity={draw * .93} />
        <path d="M515 729 865 637 V1124 L515 1228Z" fill="#807169" opacity={draw} />
        <PathReveal d={path} progress={draw} stroke="#423a43" strokeWidth={12}
          strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
        <PathReveal d="M630 1015 Q677 1060 793 1023" progress={voxReveal(time, entered + .52, entered + 1.15)}
          stroke="#edcc92" strokeWidth={9} strokeLinecap="round" style={{filter: 'url(#pencil)'}} />
      </svg>
      <VoxStickerProp src="08-short-03/props/door.png" height={271} enterFrame={at(entered + .25)}
        baseRotate={-5} style={{position: 'absolute', top: 789, left: 349}} />
    </AbsoluteFill>
  );
};

const RooftopReport = ({time}: {time: number}) => {
  const reach = voxReveal(time, roof - .07, called + .13);
  const label = voxReveal(time, called - .12, called + .20);
  return (
    <AbsoluteFill style={{
      background: `linear-gradient(141deg,#302f3de5,#5a473ede),url(${staticFile(paper)}) center / cover`,
      clipPath: 'polygon(0 0,100% 0,100% 68%,76% 72%,0 70%)',
    }}>
      <ArabicText face="plex" style={{position: 'absolute', top: 125, right: 134, fontSize: 64, fontWeight: 600, color: '#f7e2bb'}}>
        أَخْبَارُ مَكَّةَ
      </ArabicText>
      <ArabicText face="plex" style={{position: 'absolute', top: 223, right: 137, fontSize: 40, color: '#dbb98a'}}>
        رِوَايَةُ الْأَذَانِ يَوْمَ الْفَتْحِ
      </ArabicText>
      <Img src={staticFile(shot(9))} style={{position: 'absolute', top: 442, left: 143, width: 798, height: 648,
        objectFit: 'cover', objectPosition: '50% 57%', border: '13px solid #eed3a8', boxShadow: '11px 16px 0 #211c2b91',
        transform: `rotate(-3deg) translateY(${33 * (1 - reach)}px)`}} />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden>
        <PathReveal d="M266 788 Q536 622 808 771" progress={reach} stroke="#ffebbb" strokeWidth={7} strokeLinecap="round" />
        <PathReveal d="M253 737 Q545 508 850 708" progress={reach} stroke="#ffebbb" opacity={.74} strokeWidth={6} strokeLinecap="round" />
        <PathReveal d="M231 665 Q542 412 887 627" progress={reach} stroke="#ffebbb" opacity={.44} strokeWidth={6} strokeLinecap="round" />
      </svg>
      <VoxStickerProp src="08-short-03/props/cloth.png" enterFrame={at(roof + .10)} height={144} baseRotate={-11}
        style={{position: 'absolute', top: 978, left: 133}} />
      <ArabicText style={{position: 'absolute', top: 1138, right: 139, color: '#faedc8', fontSize: 86, fontWeight: 700, opacity: label}}>
        فَوْقَ الْكَعْبَةِ
      </ArabicText>
    </AbsoluteFill>
  );
};

const BilalAtTheKaaba = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const opener = windowEnvelope(time, {from: .42, to: contrast}, .23, .24);
  const name = windowEnvelope(time, {from: bilal + .16, to: persecuted}, .22, .23);
  const old = windowEnvelope(time, {from: persecuted + .18, to: firm}, .22, .28);
  const sheet = at(entered) - 14;
  const iris = at(roof) - 15;
  const roofRange = {from: roof, to: city};

  return (
    <VoxProStage filmGrain={0} filmVignette={.22} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .12, pointerEvents: 'none'}} />
      {opener > 0 && <VoxProStrip bg="#8b4941" color="#f8ebc7" rotate={1.4} fontSize={63} entrance="none"
        style={{position: 'absolute', top: 118, right: 109, opacity: opener}}>يَوْمُ فَتْحِ مَكَّةَ</VoxProStrip>}
      {name > 0 && <div style={{position: 'absolute', top: 1030, right: 108, opacity: name, padding: '8px 22px 13px',
        background: '#323044e8', borderRight: '7px solid #daa268', color: '#f7e5bb'}}>
        <ArabicText face="plex" style={{fontSize: 63, fontWeight: 600}}>بِلَالُ بْنُ رَبَاحٍ</ArabicText>
        <ArabicText style={{fontSize: 36}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
      </div>}
      {old > 0 && <VoxProStrip bg="#efcea0" color="#443041" rotate={-1.6} fontSize={54} entrance="none"
        style={{position: 'absolute', top: 820, right: 117, opacity: old}}>مَكَّةُ قَبْلَ الْفَتْحِ</VoxProStrip>}
      <SlantedSheet frame={frame} start={sheet} until={at(entered)} color="#d9b887"><EntryDiagram time={time} /></SlantedSheet>
      {time >= entered && time < attributed && <EntryDiagram time={time} />}
      <DiscIris frame={frame} start={iris} dur={9} bands={['#322c3b', '#674b51', '#c19665', '#e2c79b']} autoUnmount />
      {time >= roofRange.from && time < roofRange.to && <RooftopReport time={time} />}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[{from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-25} duckDb={-7} fadeIn={18} fadeOut={39}
          duck={[{from: 0, to: ctaStart}]} mute={[{from: at(called) - 2, to: ctaStart}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.44), event: 'titleHit', db: -38},
        {at: at(firstCall), event: 'poseJump', db: -43},
        {at: at(contrast), event: 'slide', db: -38},
        {at: at(who), event: 'slide', db: -40},
        {at: at(bilal + .16), event: 'printLand', db: -42},
        {at: at(persecuted + .18), event: 'slide', db: -40},
        {at: at(firm), event: 'slide', db: -42},
        {at: at(years), event: 'slide', db: -39},
        {at: sheet, event: 'pageTurn', db: -36},
        {at: at(entered + .25), event: 'shapePop', db: -42},
        {at: at(entered + .54), event: 'scribble', db: -41},
        {at: at(attributed), event: 'slide', db: -40},
        {at: iris, event: 'inkBlackout', db: -40},
        {at: at(roof + .10), event: 'popIn', db: -43},
        {at: ctaStart - 4, event: 'slide', db: -43},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaLead} /></Sequence>
    </VoxProStage>
  );
};

export const bilalAtTheKaaba = {
  id: 'BilalAtTheKaaba',
  component: BilalAtTheKaaba,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
