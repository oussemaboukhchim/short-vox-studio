import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {VoxCamera} from '../../engine/collage/camera';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {CinemaStage, windowEnvelope, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {CauseRibbon} from '../../engine/vox/SemanticMotion';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import {VoxWaxSealDossier, type DossierColumn} from '../../engine/vox/VoxWaxSealDossier';
import captions from './captions.json';

const fps = 30;
const toFrame = (seconds: number) => Math.round(seconds * fps);
const durationInFrames = Math.ceil(captions.duration * fps);
const shot = (number: number) => `09-short-02/shots/shot-${String(number).padStart(2, '0')}.jpg`;
const latch = '09-short-02/props/door-latch.png';

const dossier = {from: 20.45, to: 31.1};
const confinement = {from: 47.0, to: 52.7};
const cta = {from: 52.82, to: 56.7};
const collage = {from: 57.0, to: 62.6};
const loop = 70.09;
const revelation = 29.58;
const inkStart = toFrame(confinement.from) - 16;
const paperStart = toFrame(collage.from) - 12;

const cutStarts = [
  [0, 1, 1.06, 1.18, 12, -20],
  [4.3, 1, 1.20, 1.09, -20, 10],
  [8.4, 2, 1.08, 1.17, 20, -17],
  [13.1, 1, 1.16, 1.27, 8, -25],
  [16.1, 2, 1.18, 1.12, -15, 12],
  [19.4, 3, 1.06, 1.15, 14, -9],
  [24.3, 3, 1.24, 1.13, -35, -5],
  [28.48, 4, 1.07, 1.15, 9, 20],
  [31.1, 5, 1.05, 1.16, 10, -13],
  [34.4, 5, 1.26, 1.33, -65, -33],
  [38.4, 2, 1.15, 1.27, 21, -10],
  [42.4, 1, 1.21, 1.12, -26, 6],
  [47.0, 6, 1.09, 1.22, 20, -16],
  [50.2, 6, 1.19, 1.12, -15, 17],
  [56.85, 7, 1.14, 1.06, -10, 4],
  [62.58, 7, 1.25, 1.12, -32, 16],
  [65.08, 8, 1.06, 1.17, 10, -20],
  [loop, 1, 1.11, 1.06, 10, 12],
];

const cuts: CinemaShotCut[] = cutStarts.map(([from, number, s0, s1, x0, x1], index) => ({
  from,
  to: cutStarts[index + 1]?.[0] ?? durationInFrames / fps,
  src: shot(number), s0, s1, x0, x1,
}));

const dossierColumns: DossierColumn[] = [
  {badge: 'الْمَكَانُ', title: 'دَارُ الْأَرْقَمِ', note: 'رَآهُ يَدْخُلُ خُفْيَةً', openAt: 1.45, sealAt: 3.48, sealLabel: 'شَاهَدَ'},
  {badge: 'الْخَبَرُ', title: 'سِرُّ إِسْلَامِهِ', note: 'أَخْبَرَ أُمَّ مُصْعَبٍ', openAt: revelation - dossier.from, sealAt: revelation - dossier.from + 0.46, sealLabel: 'انْكَشَفَ', goldSeal: true},
];

const MusabAbyssinia = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const ctaEnv = windowEnvelope(time, cta, 0.24, 0.23);
  const dossierEnv = windowEnvelope(time, dossier, 0.34, 0.25);
  const collageEnv = windowEnvelope(time, collage, 0.24, 0.20);
  const locked = time >= confinement.from && time < confinement.to;
  const circle = interpolate(time, [confinement.from + 0.55, confinement.from + 1.38], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  return (
    <VoxProStage filmGrain={0.06}>
      <CinemaStage cuts={cuts} overlayStrength={Math.max(ctaEnv, dossierEnv, collageEnv * 0.6)} dust={false} />
      <AbsoluteFill style={{
        background: 'linear-gradient(180deg, #170f0b55, transparent 35%, transparent 52%, #21120bbb)',
        pointerEvents: 'none',
      }} />

      {time < 4.3 && (
        <VoxProStrip bg="#efd34b" fontSize={72} rotate={-2} style={{position: 'absolute', top: 106, right: 106}}>
          سِرُّ مُصْعَبٍ
        </VoxProStrip>
      )}

      <VoxWaxSealDossier from={dossier.from} env={dossierEnv} title="كَيْفَ انْكَشَفَ السِّرُّ؟" columns={dossierColumns} />

      {locked && (
        <>
          <VoxStickerProp src={latch} height={320} enterFrame={toFrame(confinement.from)} entrance="stamp"
            style={{position: 'absolute', top: 740, left: 343}} />
          <VoxHandDrawnCircle width={1080} height={1920} cx={549} cy={891} rx={242} ry={191} progress={circle} />
          <VoxProStrip bg="#952c22" color="#fff2d8" fontSize={60} rotate={3} enterFrame={toFrame(confinement.from + 1.1)}
            style={{position: 'absolute', top: 488, right: 123}}>
            أَحْكَمَتِ الْبَابَ
          </VoxProStrip>
        </>
      )}

      <VoxCtaCard
        from={cta.from}
        env={ctaEnv}
        eyebrow="سِيرَةُ مُصْعَبِ بْنِ عُمَيْرٍ"
        headline="مِنَ الْحَبْسِ إِلَى الْهِجْرَةِ"
        subline="تَابِعْ سِيَرَ الصَّحَابَةِ"
        buttonLabel="اشْتَرِكْ الآنَ"
        accentProp={<VoxStickerProp src={latch} height={150} enterFrame={toFrame(cta.from + 0.35)} />}
      />

      {collageEnv > 0 && (
        <AbsoluteFill style={{opacity: collageEnv}}>
          <VoxPaperSheet style={{width: '100%', height: '100%'}}>
            <VoxCamera frame={frame - toFrame(collage.from)} fps={fps} drift={0}
              keys={[
                {at: 0, cx: 61, cy: 47, scale: 1.16},
                {at: 48, cx: 60, cy: 48, scale: 1.12},
                {at: 128, cx: 50, cy: 50, scale: 1},
              ]}>
              <Img src={staticFile(shot(7))} style={{
                position: 'absolute', top: 285, right: 128, width: 420, height: 575, objectFit: 'cover',
                border: '18px solid #f9f0d7', transform: 'rotate(6deg)', boxShadow: '5px 14px 22px #39282055',
              }} />
              <VoxProStrip enterFrame={toFrame(collage.from)} rotate={6} style={{position: 'absolute', top: 717, right: 255}}>
                مَكَّةُ
              </VoxProStrip>
              <CauseRibbon
                fromFrame={toFrame(collage.from + 0.75)}
                origin={[705, 842]} control={[583, 1075]} target={[290, 1091]}
                color="#9a3022" strokeWidth={18} growFrames={48}
                payload={
                  <VoxProStrip bg="#efd34b" rotate={-5} entrance="none">الْحَبَشَةُ</VoxProStrip>
                }
              />
            </VoxCamera>
          </VoxPaperSheet>
        </AbsoluteFill>
      )}

      {frame >= inkStart && frame <= inkStart + 16 && (
        <InkBlackout frame={frame} start={inkStart} dur={16} color="#1e120c" />
      )}
      {frame >= paperStart && frame <= paperStart + 13 && (
        <SlantedSheet frame={frame} start={paperStart} color="#e1c296" />
      )}

      <VoxCaptions cues={captions.cues} hideRanges={[cta]} tactile top={1270} fontSize={62} />

      <NarrationTrack file="09-short-02/narration.flac" />
      <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-19} loop
        duck={[{from: 0, to: durationInFrames}]} duckDb={-7} fadeIn={12} fadeOut={20} />
      <SfxTrack cues={[
        {at: 0, event: 'titleHit', db: -21},
        {at: toFrame(dossier.from), event: 'pageTurn', db: -25},
        {at: toFrame(dossier.from + 3.48), event: 'seal', db: -22},
        {at: toFrame(revelation + 0.46), event: 'seal', db: -22},
        {at: toFrame(confinement.from), event: 'slam', db: -18},
        {at: toFrame(confinement.from + 0.6), event: 'scribble', db: -25},
        {at: toFrame(cta.from + 0.35), event: 'popIn', db: -24},
        {at: toFrame(collage.from), event: 'slide', db: -23},
        {at: toFrame(collage.from + 0.75), event: 'mapFly', db: -24},
        {at: toFrame(collage.to), event: 'payoff', db: -23},
      ]} />
    </VoxProStage>
  );
};

export const musabAbyssinia = {
  id: 'MusabAbyssinia',
  component: MusabAbyssinia,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
