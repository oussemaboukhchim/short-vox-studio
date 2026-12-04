import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoMercator, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-50m.json';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (seconds: number) => Math.round(seconds * fps);
const verse = {from: 28.83, to: 37.46};
const letter = {from: 48.8, to: 55.99};
const offer = {from: 64.58, to: 68.68};
const ctaStart = Math.ceil(captions.duration * fps) + 12;
const ctaFrames = shortCtaDurationInFrames(true);
const narration = '02-short-07/narration.flac';
const paper = 'textures/paper-vintage.jpg';
const shot = (index: number) => `02-short-07/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 2.8, src: shot(1), s0: 1.035, s1: 1.105, x1: -27},
  {from: 2.8, to: 6.9, src: shot(2), s0: 1.04, s1: 1.14, x1: 14},
  {from: 6.9, to: 12.7, src: shot(1), s0: 1.095, s1: 1.18, x0: -34, x1: -64, y1: 17},
  {from: 12.7, to: 18.61, src: shot(9), s0: 1.15, s1: 1.06, x0: -20},
  {from: 18.61, to: 21.36, src: shot(3), s0: 1.145, s1: 1.04, y0: 39, x1: 12},
  {from: 21.36, to: verse.from, src: shot(7), s0: 1.025, s1: 1.125, x1: 11},
  {from: verse.from, to: verse.to, src: shot(7), s0: 1.125, s1: 1.135},
  {from: verse.to, to: 42.19, src: shot(7), s0: 1.14, s1: 1.045, x0: -16},
  {from: 42.19, to: 46.52, src: shot(3), s0: 1.075, s1: 1.155, y1: -17},
  {from: 46.52, to: letter.from, src: shot(6), s0: 1.045, s1: 1.115, y1: 16},
  {from: letter.from, to: letter.to, src: shot(8), s0: 1.03, s1: 1.145, x1: 24},
  {from: letter.to, to: 60.13, src: shot(4), s0: 1.11, s1: 1.045, x0: -22},
  {from: 60.13, to: 69.43, src: shot(5), s0: 1.045, s1: 1.16, x1: 23},
  {from: 69.43, to: 71.78, src: shot(8), s0: 1.155, s1: 1.045, x0: 12},
  {from: 71.78, to: 76.64, src: shot(9), s0: 1.09, s1: 1.15, x1: 21},
  {from: 76.64, to: 79.9, src: shot(2), s0: 1.115, s1: 1.045, x0: 15},
  {from: 79.9, to: (ctaStart + 18) / fps, src: shot(9), s0: 1.035, s1: 1.1, x1: -13},
];

const projection = geoMercator().scale(2550).center([40.0, 30.2]).translate([522, 908]);
const landPath = geoPath(projection)(feature(world as never, world.objects.land as never)) ?? '';
const sham = projection([36.29, 33.51])!;
const medina = projection([39.61, 24.47])!;
const rab = projection([41.30, 24.68])!;
const northRoute = `M${sham[0]} ${sham[1]} C ${sham[0] - 52} 855, 402 979, ${medina[0]} ${medina[1]}`;
const localRoute = `M${medina[0]} ${medina[1]} Q ${medina[0] + 36} ${medina[1] - 42}, ${rab[0]} ${rab[1]}`;

const TravelBoard = ({time}: {time: number}) => {
  const age = time - letter.from;
  const toMedina = voxReveal(age, 0.75, 4.6);
  return (
    <AbsoluteFill style={{background: `linear-gradient(147deg,#e4cd9c33,#c0865033),url(${staticFile(paper)}) center / cover`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}} aria-hidden="true">
        <defs>
          <pattern id="rabada-map-grid" width={96} height={96} patternUnits="userSpaceOnUse">
            <path d="M0 96V0H96" fill="none" stroke="#e9d7ae" strokeOpacity={0.17} strokeWidth={2} />
          </pattern>
          <clipPath id="rabada-map-ink"><path d="M55 337 996 298 973 1394 76 1356Z" /></clipPath>
        </defs>
        <g clipPath="url(#rabada-map-ink)">
          <rect width={1080} height={1920} fill="#2a4d50" />
          <path d={landPath} fill="#c6af7e" stroke="#e6ca93" strokeWidth={2.6} />
          <rect width={1080} height={1920} fill="url(#rabada-map-grid)" />
          <path d={northRoute} fill="none" stroke="#805846" strokeWidth={6} strokeDasharray="5 15" />
          <PathReveal d={northRoute} progress={toMedina} stroke="#8e2f24" strokeWidth={12} strokeLinecap="round" />
          <path d={localRoute} fill="none" stroke="#675c46" strokeWidth={4} strokeDasharray="4 12" opacity={0.7} />
          {[sham, medina].map(([x, y]) => <circle key={x} cx={x} cy={y} r={15} fill="#872c21" stroke="#f8e4b5" strokeWidth={5} />)}
          <circle cx={rab[0]} cy={rab[1]} r={9} fill="#67614c" stroke="#f8e4b5" strokeWidth={4} />
        </g>
      </svg>
      <ArabicText face="plex" style={{position: 'absolute', top: 172, right: 121, color: '#4b2b22', fontSize: 70, fontWeight: 600}}>
        مِنَ الشَّامِ إِلَى الْمَدِينَةِ
      </ArabicText>
      <VoxProStrip entrance="none" bg="#f3e6c5" rotate={-3} fontSize={55}
        style={{position: 'absolute', left: sham[0] - 160, top: sham[1] - 112}}>الشَّامُ</VoxProStrip>
      <VoxProStrip entrance="none" bg="#efd889" rotate={2} fontSize={57}
        style={{position: 'absolute', left: medina[0] - 180, top: medina[1] + 34, opacity: voxReveal(age, 2.5, 2.88)}}>الْمَدِينَةُ</VoxProStrip>
      <ArabicText face="plex" style={{position: 'absolute', left: rab[0] + 20, top: rab[1] - 65, color: '#594330', fontSize: 39,
        opacity: voxReveal(age, 4.01, 4.46)}}>الرَّبَذَةُ</ArabicText>
      <VoxHandDrawnCircle width={1080} height={1920} cx={medina[0]} cy={medina[1]} rx={32} ry={26}
        strokeWidth={7} color="#efd34b" progress={voxReveal(age, 4.4, 5.11)} />
    </AbsoluteFill>
  );
};

const verseLines = [
  {text: 'وَالَّذِينَ يَكْنِزُونَ الذَّهَبَ وَالْفِضَّةَ', start: 30.0, end: 33.51},
  {text: 'وَلَا يُنْفِقُونَهَا فِي سَبِيلِ اللَّهِ', start: 33.51, end: 36.41},
];
const VerseLeaf = ({time}: {time: number}) => (
  <AbsoluteFill style={{
    background: `linear-gradient(112deg,#f0dfbac0,#ead2a289),url(${staticFile(paper)}) center / cover`,
    border: '26px solid #3c2e29',
  }}>
    <div style={{position: 'absolute', top: 445, bottom: 461, left: 74, right: 102, borderBlock: '2px solid #996e48'}} />
    <ArabicText face="plex" style={{position: 'absolute', top: 515, left: 98, right: 126, textAlign: 'center', color: '#8e3425',
      fontSize: 51, fontWeight: 600}}>سُورَةُ التَّوْبَةِ · ٣٤</ArabicText>
    {verseLines.map((line, index) => (
      <div key={line.start} style={{position: 'absolute', top: 697 + index * 149, left: 56, right: 91}}>
        <div style={{position: 'absolute', bottom: 15, right: 98, height: 47, width: 640 * voxReveal(time, line.start, line.end),
          background: '#e8bc56a8', filter: 'url(#markerEdge)', mixBlendMode: 'multiply'}} />
        <ArabicText style={{position: 'relative', textAlign: 'center', color: '#2f211b', fontSize: 73, fontWeight: 700, lineHeight: 1.4}}>
          {line.text}
        </ArabicText>
      </div>
    ))}
  </AbsoluteFill>
);

const AbuDharrAtRabadha = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const revealIdentity = windowEnvelope(time, {from: 10.92, to: 18.58}, 0.23, 0.18);
  const ink = at(18.61) - 12;
  const page = at(verse.from) - 14;
  const quote = windowEnvelope(time, offer, 0.2, 0.21);
  return (
    <VoxProStage filmVignette={0.21} filmGrain={0} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={quote * 0.52} />
      {time < 2.8 && (
        <VoxProStrip entrance="none" bg="#722f28" color="#faebc5" fontSize={57} rotate={2}
          style={{position: 'absolute', top: 132, left: 118}}>لِمَاذَا غَادَرَ الْمَدِينَةَ؟</VoxProStrip>
      )}
      {revealIdentity > 0 && time < 18.61 && (
        <div style={{position: 'absolute', left: 99, top: 151, padding: '5px 28px 13px', borderBottom: '5px solid #dca960',
          background: '#251b14ed', color: '#faebc8', opacity: revealIdentity}}>
          <ArabicText face="plex" style={{fontWeight: 600, fontSize: 53}}>الصَّحَابِيُّ أَبُو ذَرٍّ الْغِفَارِيُّ</ArabicText>
          <ArabicText style={{fontSize: 33}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}
      {frame >= ink && frame < at(18.61) && <InkBlackout frame={frame} start={ink} dur={11} color="#2e251f" />}
      {frame >= page && frame < at(verse.from) && (
        <SlantedSheet frame={frame} start={page} color="#eedbb0"><VerseLeaf time={time} /></SlantedSheet>
      )}
      {time >= verse.from && time < verse.to && <VerseLeaf time={time} />}
      {time >= letter.from && time < letter.to && <TravelBoard time={time} />}
      {quote > 0 && (
        <div style={{position: 'absolute', top: 1112, left: 69, right: 113, padding: '28px 19px 31px', background: '#f5e6b9',
          filter: 'url(#tornFibre)', textAlign: 'center', color: '#33231a', opacity: quote}}>
          <ArabicText face="plex" style={{fontSize: 34, color: '#843528'}}>عُثْمَانُ رَضِيَ اللَّهُ عَنْهُ</ArabicText>
          <ArabicText style={{marginTop: 15, fontSize: 70, fontWeight: 700}}>«إِنْ شِئْتَ تَنَحَّيْتَ،</ArabicText>
          {time >= 66.29 && <ArabicText style={{fontSize: 70, fontWeight: 700}}>فَكُنْتَ قَرِيبًا»</ArabicText>}
        </div>
      )}
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-07/grain.png')})`,
        backgroundPosition: `${(frame * 17) % 128}px ${(frame * 41) % 128}px`,
        backgroundSize: '128px 128px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={61}
        hideRanges={[verse, offer, {from: ctaStart / fps, to: (ctaStart + ctaFrames) / fps}]} />
      <Audio src={staticFile(narration)} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-24} duckDb={-6} fadeIn={12} fadeOut={42}
          duck={[{from: 0, to: at(27.88)}, {from: at(28.5), to: at(37.6)}, {from: at(37.68), to: at(86.78)}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(0.12), event: 'titleHit', db: -30},
        {at: at(2.8), event: 'slide', db: -37},
        {at: at(6.9), event: 'poseJump', db: -37},
        {at: at(10.91), event: 'printLand', db: -34},
        {at: ink, event: 'inkBlackout', db: -32},
        {at: at(21.36), event: 'slide', db: -37},
        {at: page, event: 'pageTurn', db: -32},
        {at: at(37.46), event: 'slide', db: -33},
        {at: at(42.19), event: 'poseJump', db: -34},
        {at: at(46.52), event: 'pageTurn', db: -36},
        {at: at(letter.from), event: 'mapFly', db: -32},
        {at: at(53.2), event: 'scribble', db: -36},
        {at: at(letter.to), event: 'whip', db: -35},
        {at: at(60.13), event: 'slide', db: -36},
        {at: at(69.43), event: 'slide', db: -36},
        {at: at(71.78), event: 'payoff', db: -34},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={14} /></Sequence>
    </VoxProStage>
  );
};

export const abuDharrAtRabadha = {
  id: 'AbuDharrAtRabadha',
  component: AbuDharrAtRabadha,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames: ctaStart + ctaFrames,
};
