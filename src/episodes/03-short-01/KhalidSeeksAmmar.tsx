import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => Math.round(seconds * fps);
const ctaStart = Math.ceil(captions.duration * fps) + 11;
const ctaFrames = shortCtaDurationInFrames(true);
const durationInFrames = ctaStart + ctaFrames;
const quote = {from: 22.42, to: 31.28};
const meeting = 40.58;
const ctaPictureDelay = 12;
const paperTexture = 'textures/paper-vintage.jpg';
const shot = (index: number) => `03-short-01/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 1.55, src: shot(1), s0: 1.04, s1: 1.113, x1: -17},
  {from: 1.55, to: 4.87, src: shot(6), s0: 1.11, s1: 1.045, x0: 20, y1: -15},
  {from: 4.87, to: 8.54, src: shot(7), s0: 1.095, s1: 1.045, x0: 37},
  {from: 8.54, to: 13, src: shot(4), s0: 1.04, s1: 1.13, y1: 15},
  {from: 13, to: 16.76, src: shot(2), s0: 1.043, s1: 1.1, x1: -16},
  {from: 16.76, to: 18.11, src: shot(3), s0: 1.055, s1: 1.145, x1: 17},
  {from: 18.11, to: 19.67, src: shot(1), s0: 1.135, s1: 1.2, x0: -16, x1: -36},
  {from: 19.67, to: quote.to, src: shot(5), s0: 1.04, s1: 1.105},
  {from: quote.to, to: 32.12, src: shot(6), s0: 1.07, s1: 1.13, y1: -20},
  {from: 32.12, to: 34.76, src: shot(7), s0: 1.045, s1: 1.14, x1: 19, y1: 21},
  {from: 34.76, to: 37.98, src: shot(6), s0: 1.135, s1: 1.08, y0: -32},
  {from: 37.98, to: meeting, src: shot(8), s0: 1.09, s1: 1.041, x0: 33},
  {from: meeting, to: (ctaStart + ctaPictureDelay + 2) / fps, src: shot(9), s0: 1.035, s1: 1.1, x1: 12},
];

const lines = [
  {lead: 'مَنْ عَادَى عَمَّارًا،', answer: 'عَادَاهُ اللَّهُ', leadAt: 25.58, answerAt: 27.15, bottom: 850},
  {lead: 'وَمَنْ أَبْغَضَ عَمَّارًا،', answer: 'أَبْغَضَهُ اللَّهُ', leadAt: 28.10, answerAt: 29.88, bottom: 1206},
];

const PropheticWords = ({time}: {time: number}) => (
  <AbsoluteFill style={{
    background: `linear-gradient(104deg,#dec29672,#fff0c982), url(${staticFile(paperTexture)}) center / cover`,
    color: '#251911', overflow: 'hidden',
  }}>
    <AbsoluteFill style={{
      background: 'linear-gradient(66deg, #301e19, #594237)',
      clipPath: 'polygon(0 0,100% 0,100% 28%,75% 24%,0 31%)',
    }} />
    <Img src={staticFile(shot(5))} style={{
      position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '47% 32%',
      opacity: 0.55, clipPath: 'polygon(0 0,100% 0,100% 28%,75% 24%,0 31%)',
    }} />
    <div style={{
      position: 'absolute', top: 306, right: 92, left: 74, borderTop: '1px solid #e8cca3',
      padding: '16px 0 0', color: '#f6e7c8', textShadow: '1px 3px 9px #20130c',
    }}>
      <ArabicText face="plex" style={{fontSize: 53, fontWeight: 600}}>مِنْ كَلَامِ رَسُولِ اللَّهِ ﷺ</ArabicText>
    </div>
    {lines.map(({lead, answer, leadAt, answerAt, bottom}) => (
      <div key={leadAt} style={{position: 'absolute', top: bottom - 250, left: 83, right: 113, textAlign: 'center'}}>
        <ArabicText style={{fontSize: 88, fontWeight: 700, lineHeight: 1.3,
          opacity: voxReveal(time, leadAt - 0.06, leadAt + 0.22)}}>{lead}</ArabicText>
        <div style={{
          position: 'absolute', right: 216, bottom: 9, height: 46, width: 472 * voxReveal(time, answerAt, answerAt + 0.56),
          background: '#e7bb53', filter: 'url(#markerEdge)', mixBlendMode: 'multiply',
        }} />
        <ArabicText style={{
          position: 'relative', fontWeight: 700, fontSize: 105, color: '#672d22', lineHeight: 1.3,
          opacity: voxReveal(time, answerAt - 0.01, answerAt + 0.25),
        }}>{answer}</ArabicText>
        <div style={{height: 1, background: '#a5825f', marginTop: 41,
          opacity: 0.65 * voxReveal(time, answerAt, answerAt + 0.52)}} />
      </div>
    ))}
    <ArabicText face="plex" style={{
      position: 'absolute', top: 1467, right: 111, fontSize: 43, fontWeight: 600, color: '#5f4631',
    }}>مُسْنَدُ أَحْمَدَ · ١٦٨١٤</ArabicText>
  </AbsoluteFill>
);

const NameCard = ({name, opacity}: {name: string; opacity: number}) => (
  <div style={{
    position: 'absolute', top: 184, left: 124, right: 139, borderRight: '7px solid #d0a653',
    background: '#251911ed', color: '#f3e2c1', padding: '10px 24px 16px', opacity,
  }}>
    <ArabicText face="plex" style={{fontSize: 55, fontWeight: 600}}>{name}</ArabicText>
    <ArabicText style={{fontSize: 33}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
  </div>
);

const KhalidSeeksAmmar = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const slantStart = at(quote.from) - 13;
  const inkStart = at(quote.to) - 13;
  const ammarCard = windowEnvelope(time, {from: 9.05, to: 12.93}, 0.21, 0.22);
  const khalidCard = windowEnvelope(time, {from: 14.27, to: 16.74}, 0.2, 0.22);
  const reconciliation = windowEnvelope(time, {from: 35.42, to: 38}, 0.27, 0.24);
  return (
    <VoxProStage filmGrain={0} filmVignette={0.24} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={reconciliation * 0.32} />
      {time < 4.18 && (
        <VoxProStrip entrance="none" rotate={2} bg="#863b2b" color="#faebcb" fontSize={67}
          style={{position: 'absolute', left: 98, top: 136}}>مَاذَا سَمِعَ خَالِدٌ؟</VoxProStrip>
      )}
      {ammarCard > 0 && <NameCard name="عَمَّارُ بْنُ يَاسِرٍ" opacity={ammarCard} />}
      {khalidCard > 0 && <NameCard name="خَالِدُ بْنُ الْوَلِيدِ" opacity={khalidCard} />}
      {frame >= slantStart && frame < at(quote.from) && (
        <SlantedSheet frame={frame} start={slantStart} color="#e9d7b4"><PropheticWords time={time} /></SlantedSheet>
      )}
      {time >= quote.from && time < quote.to && <PropheticWords time={time} />}
      {frame >= inkStart && frame < at(quote.to) && <InkBlackout frame={frame} start={inkStart} dur={12} color="#352119" />}
      {reconciliation > 0 && (
        <div style={{position: 'absolute', top: 1141, left: 83, right: 118, opacity: reconciliation, textAlign: 'center'}}>
          <div style={{
            position: 'absolute', bottom: 10, right: 190, width: 440 * voxReveal(time, 36.63, 37.46), height: 35,
            background: '#d7aa47', filter: 'url(#markerEdge)', transform: 'rotate(-3deg)',
          }} />
          <ArabicText style={{position: 'relative', fontSize: 108, color: '#ffeed1', fontWeight: 700,
            textShadow: '1px 5px 18px #312017'}}>رِضَا عَمَّارٍ</ArabicText>
        </div>
      )}
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('03-short-01/grain.png')})`,
        backgroundPosition: `${(frame * 19) % 128}px ${(frame * 43) % 128}px`,
        backgroundSize: '128px', mixBlendMode: 'overlay', opacity: 0.13, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={62}
        hideRanges={[quote, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile('03-short-01/narration.flac')} />
      <Sequence durationInFrames={at(19.58)} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-6} fadeIn={15} fadeOut={24}
          duck={[{from: 0, to: at(19.58)}]} />
      </Sequence>
      <Sequence from={at(31.02)} durationInFrames={ctaStart - at(31.02)} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-24} duckDb={-6} fadeIn={20} fadeOut={33}
          duck={[{from: 0, to: ctaStart - at(31.02)}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(0.13), event: 'titleHit', db: -33},
        {at: at(1.55), event: 'slide', db: -36},
        {at: at(4.87), event: 'poseJump', db: -35},
        {at: at(8.54), event: 'printLand', db: -35},
        {at: at(13), event: 'slide', db: -36},
        {at: at(14.27), event: 'printLand', db: -38},
        {at: at(16.76), event: 'poseJump', db: -37},
        {at: at(18.11), event: 'slide', db: -37},
        {at: at(19.67), event: 'slide', db: -40},
        {at: slantStart, event: 'pageTurn', db: -37},
        {at: inkStart, event: 'inkBlackout', db: -37},
        {at: at(32.12), event: 'slide', db: -39},
        {at: at(37.37), event: 'scribble', db: -38},
        {at: at(37.98), event: 'slide', db: -38},
        {at: at(meeting), event: 'payoff', db: -37},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const khalidSeeksAmmar = {
  id: 'KhalidSeeksAmmar',
  component: KhalidSeeksAmmar,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
