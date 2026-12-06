import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => Math.round(seconds * fps);
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const ctaPictureDelay = 14;
const durationInFrames = ctaStart + ctaFrames;
const firstNight = 28.36;
const lastNight = {from: 38.74, to: 42.12};
const counsel = {from: 46.81, to: 56.92};
const testimony = {from: 65.32, to: ctaStart / fps};
const paper = 'textures/paper-vintage.jpg';
const shot = (index: number) => `05-short-01/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 2.75, src: shot(1), s0: 1.025, s1: 1.088, x1: -11},
  {from: 2.75, to: 5.82, src: shot(3), s0: 1.045, s1: 1.12, x1: 18},
  {from: 5.82, to: 10.44, src: shot(5), s0: 1.045, s1: 1.12, y1: -28},
  {from: 10.44, to: 15.23, src: shot(2), s0: 1.11, s1: 1.035, x0: 28},
  {from: 15.23, to: 18.4, src: shot(4), s0: 1.03, s1: 1.1, x1: 18},
  {from: 18.4, to: 22.62, src: shot(10), s0: 1.15, s1: 1.07, x0: -13},
  {from: 22.62, to: 25.29, src: shot(3), s0: 1.11, s1: 1.04, x0: -18},
  {from: 25.29, to: firstNight, src: shot(4), s0: 1.095, s1: 1.04, x0: 16},
  {from: firstNight, to: 32.38, src: shot(6), s0: 1.045, s1: 1.13, y1: -13},
  {from: 32.38, to: 34.84, src: shot(7), s0: 1.04, s1: 1.135, x1: 18},
  {from: 34.84, to: 37.87, src: shot(6), s0: 1.11, s1: 1.04, y0: 33},
  {from: 37.87, to: 43.22, src: shot(7), s0: 1.1, s1: 1.17, x0: -12, x1: -20},
  {from: 43.22, to: 45.36, src: shot(8), s0: 1.09, s1: 1.03, y0: 27},
  {from: 45.36, to: counsel.to, src: shot(9), s0: 1.1, s1: 1.045, x0: 17},
  {from: counsel.to, to: (ctaStart + ctaPictureDelay + 2) / fps, src: shot(10), s0: 1.025, s1: 1.105, y1: -10},
];

const DarkHours = ({time}: {time: number}) => {
  const age = time - lastNight.from;
  const progress = voxReveal(age, 0.05, 2.55);
  return (
    <AbsoluteFill style={{
      background: 'linear-gradient(128deg,#191d29e8,#211f27ed 51%,#523a28ec)',
      clipPath: 'polygon(0 0,100% 0,100% 79%,71% 87%,0 82%)',
    }}>
      <svg width={1080} height={1920} aria-hidden style={{position: 'absolute', inset: 0}}>
        <path d="M196 952 Q496 398 883 840" fill="none" stroke="#d5bc8a" strokeWidth={4} strokeDasharray="6 17" opacity={0.46}/>
        <PathReveal d="M196 952 Q496 398 883 840" progress={progress} stroke="#efcf85" strokeWidth={7} strokeLinecap="round"
          style={{filter: 'url(#pencil)'}}/>
        <circle cx={877} cy={833} r={17} fill="#f1c678" opacity={voxReveal(age, 2.15, 2.62)} />
        <path d="M230 946v114 M850 855v174" fill="none" stroke="#d4b88c" strokeWidth={2} opacity={0.58}/>
      </svg>
      <VoxStickerProp src="05-short-01/props/lamp.png" height={280} baseRotate={-5} enterFrame={at(lastNight.from + .11)}
        style={{position: 'absolute', top: 1090, left: 98}} />
      <ArabicText face="plex" style={{
        position: 'absolute', right: 128, top: 1110, fontSize: 78, color: '#f4dfaa', fontWeight: 600,
        opacity: voxReveal(age, 0.45, 1.28),
      }}>آخِرُ اللَّيْلِ</ArabicText>
    </AbsoluteFill>
  );
};

const rights = [
  {y: 580, at: 47.10, line: 'إِنَّ لِرَبِّكَ عَلَيْكَ حَقًّا،'},
  {y: 779, at: 49.44, line: 'وَلِنَفْسِكَ عَلَيْكَ حَقًّا،'},
  {y: 978, at: 51.70, line: 'وَلِأَهْلِكَ عَلَيْكَ حَقًّا،'},
];

const RightsBoard = ({time}: {time: number}) => (
  <AbsoluteFill style={{
    background: `linear-gradient(152deg,#e6c8967f,#f6e8c07d),url(${staticFile(paper)}) center / cover`,
    color: '#3f2b20',
  }}>
    <AbsoluteFill style={{
      background: 'linear-gradient(116deg,#4f3024,#854d35)',
      clipPath: 'polygon(0 0,100% 0,100% 18%,0 28%)',
    }} />
    <VoxStickerProp src="05-short-01/props/bread-tray.png" height={300} baseRotate={-12}
      enterFrame={at(counsel.from + .12)} style={{position: 'absolute', left: 86, top: 145}} />
    <ArabicText face="plex" style={{position: 'absolute', right: 133, top: 229,
      fontSize: 75, fontWeight: 600, color: '#f4e7c4'}}>كَلِمَاتُ سَلْمَانَ</ArabicText>
    <svg width={1080} height={1920} aria-hidden style={{position: 'absolute', inset: 0}}>
      <PathReveal d="M925 571 C934 706 906 813 924 913 S918 1110 890 1232"
        progress={voxReveal(time, 47.14, 54.08)} stroke="#8c3a29" strokeWidth={10} strokeLinecap="round"
        style={{filter: 'url(#pencil)'}} />
      {rights.map(row => <circle key={row.y} cx={922} cy={row.y + 41} r={13} fill="#a15d37" stroke="#eedcb1" strokeWidth={5}
        opacity={voxReveal(time, row.at, row.at + .37)} />)}
    </svg>
    {rights.map(row => (
      <div key={row.y} style={{position: 'absolute', right: 179, left: 122, top: row.y,
        opacity: voxReveal(time, row.at, row.at + .31)}} >
        <div style={{position: 'absolute', bottom: 8, right: 5, width: 295 * voxReveal(time, row.at + .37, row.at + 1.12),
          height: 38, background: '#e1b45b8f', filter: 'url(#markerEdge)', mixBlendMode: 'multiply'}} />
        <ArabicText style={{position: 'relative', fontSize: 81, fontWeight: 700, lineHeight: 1.4}}>{row.line}</ArabicText>
        <div style={{height: 1, background: '#a6825b', marginTop: 7}} />
      </div>
    ))}
    <div style={{position: 'absolute', left: 110, right: 128, top: 1295, padding: '19px 27px',
      background: '#ebd6a1', textAlign: 'center', filter: 'url(#tornFibre)', opacity: voxReveal(time, 54.14, 54.44)}} >
      <ArabicText style={{fontSize: 78, fontWeight: 700, color: '#6d3526'}}>فَأَعْطِ كُلَّ ذِي حَقٍّ حَقَّهُ</ArabicText>
    </div>
  </AbsoluteFill>
);

const SalmanSharesTheMeal = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const blackStart = at(firstNight) - 13;
  const sheetStart = at(counsel.from) - 13;
  const salman = windowEnvelope(time, {from: 11.04, to: 15.16}, 0.21, 0.22);
  const darkHours = windowEnvelope(time, lastNight, .23, .15);
  const finalWords = windowEnvelope(time, testimony, .29, .13);
  return (
    <VoxProStage filmGrain={0} filmVignette={0.24} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={darkHours * 0.45} />
      {time < 5.38 && (
        <VoxProStrip entrance="none" fontSize={69} rotate={-2} bg="#843c28" color="#f8e7ca"
          style={{position: 'absolute', left: 104, top: 138}}>حَتَّى تَأْكُلَ</VoxProStrip>
      )}
      {salman > 0 && (
        <div style={{position: 'absolute', top: 147, left: 85, right: 142, background: '#2a241ce8',
          borderRight: '7px solid #e0b260', color: '#f7e4c3', padding: '9px 24px 16px', opacity: salman}}>
          <ArabicText face="plex" style={{fontSize: 55, fontWeight: 600}}>سَلْمَانُ الْفَارِسِيُّ</ArabicText>
          <ArabicText style={{fontSize: 32}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}
      {frame >= blackStart && frame < at(firstNight) && <InkBlackout frame={frame} start={blackStart} dur={12} color="#20212a" />}
      {darkHours > 0 && <AbsoluteFill style={{opacity: darkHours}}><DarkHours time={time} /></AbsoluteFill>}
      {frame >= sheetStart && frame < at(counsel.from) && (
        <SlantedSheet frame={frame} start={sheetStart} color="#efdcaf"><RightsBoard time={time} /></SlantedSheet>
      )}
      {time >= counsel.from && time < counsel.to && <RightsBoard time={time} />}
      {finalWords > 0 && (
        <div style={{position: 'absolute', top: 812, left: 100, right: 134, opacity: finalWords,
          padding: '15px 26px 24px', background: '#e8d2a2', textAlign: 'center', color: '#4b2c20',
          filter: 'url(#tornFibre)'}}>
          <ArabicText style={{fontSize: 111, fontWeight: 700}}>صَدَقَ سَلْمَانُ</ArabicText>
          <ArabicText face="plex" style={{fontSize: 36}}>صَحِيحُ الْبُخَارِيِّ · ١٩٦٨</ArabicText>
        </div>
      )}
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('05-short-01/grain.png')})`,
        backgroundPosition: `${(frame * 19) % 128}px ${(frame * 43) % 128}px`,
        backgroundSize: '128px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[counsel, testimony, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile('05-short-01/narration.flac')} />
      <Sequence durationInFrames={at(27.93)} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-25} duckDb={-6} fadeIn={13} fadeOut={27}
          duck={[{from: 0, to: at(27.93)}]} />
      </Sequence>
      <Sequence from={at(firstNight)} durationInFrames={at(counsel.from - firstNight)} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-26} duckDb={-6} fadeIn={21} fadeOut={29}
          duck={[{from: 0, to: at(counsel.from - firstNight)}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.15), event: 'titleHit', db: -36},
        {at: at(2.75), event: 'slide', db: -37},
        {at: at(5.82), event: 'poseJump', db: -36},
        {at: at(10.44), event: 'printLand', db: -35},
        {at: at(15.23), event: 'slide', db: -38},
        {at: at(22.62), event: 'slide', db: -38},
        {at: at(25.29), event: 'shapePop', db: -39},
        {at: blackStart, event: 'inkBlackout', db: -36},
        {at: at(32.38), event: 'slide', db: -39},
        {at: at(34.84), event: 'slide', db: -39},
        {at: at(38.88), event: 'scribble', db: -36},
        {at: at(43.22), event: 'slide', db: -40},
        {at: sheetStart, event: 'pageTurn', db: -34},
        {at: at(49.52), event: 'scribble', db: -39},
        {at: at(51.81), event: 'scribble', db: -39},
        {at: at(54.22), event: 'highlight', db: -37},
        {at: at(56.94), event: 'pageTurn', db: -38},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const salmanSharesTheMeal = {
  id: 'SalmanSharesTheMeal',
  component: SalmanSharesTheMeal,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
