import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {LandMap, regionProjection} from '../../engine/collage/map';
import {DiscIris, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {findCueTime, secToFrame} from '../../engine/vox/timing';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxManuscriptOverlay} from '../../engine/vox/VoxOverlays';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (time: number) => secToFrame(time, fps);
const speech = (phrase: string) => {
  const cue = findCueTime(captions.cues, phrase);
  if (!cue) throw new Error(`Missing caption anchor: ${phrase}`);
  return cue;
};

const question = speech('فماذا سمعوا').start;
const bilal = speech('بلال بن رباح').start;
const loss = speech('ثم توفي').start;
const days = speech('ومضت الأيام').start;
const caliphate = speech('وفي خلافة عمر').start;
const arrived = speech('قدم عمر الشام').start;
const aslam = speech('وكان أسلم معه').start;
const witness = speech('فروى لنا').start;
const called = speech('أذن بلال').start;
const heard = speech('وما إن سمع الناس').start;
const remembered = speech('حتى ذكروا النبي').start;
const aslamSaid = speech('قال أسلم').start;
const quote = {
  from: speech('فلم أر يوما').start,
  to: speech('باكيا منه').end,
};
const payoff = speech('لكن صوت بلال').start;
const ctaStart = Math.ceil(captions.duration * fps) + 7;
const ctaFrames = shortCtaDurationInFrames(true);
const ctaPictureDelay = 12;
const durationInFrames = ctaStart + ctaFrames;
const asset = (name: string) => `08-short-04/${name}`;
const shot = (id: number) => asset(`shots/shot-${String(id).padStart(2, '0')}.jpg`);

const cuts: readonly CinemaShotCut[] = [
  {from: 0, to: question, src: shot(1), s0: 1.035, s1: 1.12, x1: -10},
  {from: question, to: bilal, src: shot(6), s0: 1.10, s1: 1.04, y1: -15},
  {from: bilal, to: loss, src: shot(2), s0: 1.045, s1: 1.12, x1: 16},
  {from: loss, to: days, src: shot(5), s0: 1.08, s1: 1.14, x1: 3},
  {from: days, to: caliphate, src: shot(9), s0: 1.12, s1: 1.06, x1: 16},
  {from: caliphate, to: aslam, src: shot(8), s0: 1.045, s1: 1.09},
  {from: aslam, to: witness, src: shot(6), s0: 1.04, s1: 1.1, x1: -12},
  {from: witness, to: called, src: shot(4), s0: 1.07, s1: 1.11, y1: -13},
  {from: called, to: heard, src: shot(3), s0: 1.03, s1: 1.13, x1: -12},
  {from: heard, to: remembered, src: shot(4), s0: 1.12, s1: 1.045, y1: -18},
  {from: remembered, to: aslamSaid, src: shot(7), s0: 1.04, s1: 1.14, x1: -9},
  {from: aslamSaid, to: quote.to, src: shot(8), s0: 1.08, s1: 1.145, x1: -13},
  {from: quote.to, to: payoff, src: shot(1), s0: 1.08, s1: 1.11, x1: 5},
  {from: payoff, to: (ctaStart + ctaPictureDelay + 1) / fps, src: shot(5), s0: 1.12, s1: 1.045, x1: 16},
];

const regionBox: [[number, number], [number, number]] = [[28, 19], [49, 40]];
const projection = regionProjection(1080, 1920, regionBox);
const mapPalette = {water: '#343f46', land: '#77675b', border: '#dcbe96', ink: '#f3d3a0'};
const sham: [number, number] = [36.0, 33.0];

const ShamMap = ({frame}: {frame: number}) => {
  const time = frame / fps;
  const focus = voxReveal(time, arrived - .45, arrived + .20);
  return (
    <AbsoluteFill style={{clipPath: 'polygon(0 0, 100% 0, 100% 66%, 72% 70%, 0 67%)'}}>
      <LandMap frame={frame - at(caliphate)} fps={fps} projection={projection} palette={mapPalette}
        keys={[{at: 0, lon: 37.4, lat: 27.5, scale: 1.00},
          {at: at(arrived - caliphate), lon: 36.0, lat: 29.0, scale: 1.16}]}
        pointsAt={Math.max(0, at(arrived - caliphate) - 11)}
        points={[{lon: sham[0], lat: sham[1], label: 'الشَّامُ', dx: 1.65, dy: -2.25, size: 1.02}]}>
        {(project) => {
          const [x, y] = project(...sham);
          return <VoxHandDrawnCircle width={1080} height={1920} cx={x} cy={y} rx={86} ry={64}
            progress={focus} color="#f0cd84" strokeWidth={7} />;
        }}
      </LandMap>
      <AbsoluteFill style={{background: 'linear-gradient(147deg, #211b33be 0%, transparent 44%)'}} />
      <ArabicText face="plex" style={{position: 'absolute', right: 139, top: 139, color: '#fff0ce', fontSize: 59, fontWeight: 600}}>
        فِي خِلَافَةِ عُمَرَ
      </ArabicText>
      <div style={{position: 'absolute', top: 266, right: 141, width: 205, height: 5, background: '#e7ac68', filter: 'url(#markerEdge)'}} />
    </AbsoluteFill>
  );
};

const BilalInAlSham = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const opener = windowEnvelope(time, {from: .28, to: question}, .18, .17);
  const introduction = windowEnvelope(time, {from: bilal + .20, to: loss}, .24, .24);
  const quoteEnv = windowEnvelope(time, quote, .38, .38);
  const mapEntry = at(caliphate) - 12;
  const returnToScene = at(aslam) - 4;
  const quoteTransition = at(quote.from) - 8;
  return (
    <VoxProStage filmGrain={0} filmVignette={.24} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} overlayStrength={quoteEnv * .42} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile(asset('grain.png'))})`,
        backgroundPosition: `${(frame * 13) % 128}px ${(frame * 29) % 128}px`, backgroundSize: '128px',
        mixBlendMode: 'overlay', opacity: .14, pointerEvents: 'none'}} />
      {opener > 0 && (
        <VoxProStrip bg="#483739" color="#fff1d0" fontSize={55} rotate={1} entrance="none"
          style={{position: 'absolute', top: 100, right: 113, opacity: opener}}>أَذَانٌ فِي الشَّامِ</VoxProStrip>
      )}
      {introduction > 0 && (
        <div style={{position: 'absolute', top: 1063, left: 88, maxWidth: 400, opacity: introduction,
          borderRight: '6px solid #c68b58', padding: '7px 18px 10px', background: '#352b35ed'}}>
          <ArabicText face="plex" style={{fontSize: 52, fontWeight: 600, color: '#fff0cb'}}>بِلَالُ بْنُ رَبَاحٍ</ArabicText>
          <ArabicText style={{fontSize: 34, color: '#efcca4'}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}
      <SlantedSheet frame={frame} start={mapEntry} color="#ccaf87" autoUnmount />
      {frame >= at(caliphate) && frame < at(aslam) && <ShamMap frame={frame} />}
      <DiscIris frame={frame} start={returnToScene} dur={9} bands={['#232932', '#4c494f', '#b29066', '#ddd0ad']} autoUnmount />
      <SlantedSheet frame={frame} start={quoteTransition} color="#e5d3af" autoUnmount />
      <VoxManuscriptOverlay from={quote.from} to={quote.to} env={quoteEnv} wipeTiming="absolute"
        speaker="أَسْلَمُ شَاهِدُ الْيَوْمِ"
        lines={[
          {text: '«فَلَمْ أَرَ يَوْمًا أَكْثَرَ', wipeFrom: quote.from + .10, wipeTo: speech('أكثر باكيا').start},
          {text: 'بَاكِيًا مِنْهُ»', wipeFrom: speech('باكيا منه').start, wipeTo: quote.to - .16},
        ]} />
      {quoteEnv > 0 && (
        <ArabicText face="plex" style={{position: 'absolute', left: 208, right: 208, top: 1430, zIndex: 21, textAlign: 'center',
          padding: '7px 12px', background: '#292126e8', fontSize: 44, color: '#fff1d6', opacity: quoteEnv}}>
          التَّارِيخُ الْأَوْسَطُ لِلْبُخَارِيِّ
        </ArabicText>
      )}
      <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={61}
        hideRanges={[quote, {from: ctaStart / fps, to: durationInFrames / fps}]} />
      <Audio src={staticFile(asset('narration.flac'))} />
      <Sequence durationInFrames={ctaStart} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-26} duckDb={-7} fadeIn={20} fadeOut={40}
          duck={[{from: 0, to: ctaStart}]} mute={[{from: at(called) - 5, to: ctaStart}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: at(.30), event: 'titleHit', db: -37},
        {at: at(question), event: 'slide', db: -42},
        {at: at(bilal + .22), event: 'printLand', db: -39},
        {at: at(loss), event: 'slide', db: -43},
        {at: at(days), event: 'pageTurn', db: -41},
        {at: mapEntry, event: 'pageTurn', db: -37},
        {at: at(arrived), event: 'scribble', db: -41},
        {at: returnToScene, event: 'inkBlackout', db: -41},
        {at: at(witness), event: 'slide', db: -43},
        {at: at(heard), event: 'slide', db: -44},
        {at: quoteTransition, event: 'pageTurn', db: -40},
        {at: at(quote.from + .1), event: 'highlight', db: -44},
        {at: at(payoff), event: 'payoff', db: -45},
        {at: ctaStart - 5, event: 'slide', db: -45},
      ]} />
      <Sequence from={ctaStart} durationInFrames={ctaFrames}><ShortCta ending pictureDelayFrames={ctaPictureDelay} /></Sequence>
    </VoxProStage>
  );
};

export const bilalInAlSham = {id: 'BilalInAlSham', component: BilalInAlSham, width: 1080, height: 1920, fps, durationInFrames};
