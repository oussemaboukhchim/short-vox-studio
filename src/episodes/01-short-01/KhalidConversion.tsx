import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {VoxCamera} from '../../engine/collage/camera';
import {SlantedSheet} from '../../engine/collage/transitions';
import {CinemaStage, windowEnvelope, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';
import timings from './timings.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const durationInFrames = Math.ceil(captions.duration * fps);
const shot = (number: number) => `01-short-01/shots/shot-0${number}.jpg`;
const bag = '01-short-01/props/saddlebag.png';
const cta = {from: timings.cta - 0.15, to: timings.answer};
const companions = {from: timings.meeting - 0.18, to: timings.medina};
const paperStart = frameAt(companions.from) - 12;

type Plate = Omit<CinemaShotCut, 'to'>;
const plate = (from: number, src: string, s0: number, s1: number, x1 = 0): Plate =>
  ({from, src, s0, s1, x1});
const plates = [
  plate(0, shot(1), 1.06, 1.17, -12),
  plate(timings.hero, shot(1), 1.23, 1.13, 18),
  plate(timings.reflection, shot(2), 1.04, 1.15, 14),
  plate(timings.departure, shot(3), 1.06, 1.18, -13),
  plate(18.2, shot(3), 1.19, 1.09, 14),
  plate(timings.meeting, shot(4), 1.14, 1.07, 12),
  plate(timings.medina, shot(5), 1.04, 1.14),
  plate(timings.pledge, shot(6), 1.16, 1.08, -13),
  plate(timings.regret, shot(1), 1.16, 1.25, 12),
  plate(timings.cta, shot(2), 1.11, 1.05, -8),
  plate(timings.answer, shot(6), 1.08, 1.18, -8),
  plate(timings.return, shot(5), 1.15, 1.08, 6),
  plate(timings.loop, shot(1), 1.11, 1.06),
];
const cuts: CinemaShotCut[] = plates.map((current, index) => ({
  ...current, to: plates[index + 1]?.from ?? durationInFrames / fps,
}));

const Crossing = ({frame}: {frame: number}) => {
  const local = frame - frameAt(companions.from);
  const arrival = frameAt(timings.meeting + 0.65);
  const easeIn = interpolate(frame, [arrival, arrival + 17], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  return (
    <VoxPaperSheet style={{width: '100%', height: '100%', border: 0}}>
      <VoxCamera frame={local} fps={fps} drift={0}
        keys={[{at: 0, cx: 63, cy: 49, scale: 1.13}, {at: 115, cx: 50, cy: 50, scale: 1}]}>
        <Img src={staticFile(shot(3))} style={{
          position: 'absolute', top: 256, right: 140, width: 425, height: 685,
          objectFit: 'cover', border: '16px solid #fff1da', transform: 'rotate(8deg)',
          boxShadow: '6px 14px 30px #38210a65',
        }} />
        <Img src={staticFile(shot(4))} style={{
          position: 'absolute', top: 419, left: 109, width: 451, height: 712,
          objectFit: 'cover', border: '17px solid #f5e9cc', opacity: easeIn,
          transform: `translateX(${(easeIn - 1) * 70}px) rotate(-6deg)`,
          boxShadow: '6px 14px 30px #38210a65',
        }} />
        <VoxProStrip bg="#efd34b" enterFrame={arrival + 8} fontSize={59} rotate={-4}
          style={{position: 'absolute', top: 1020, left: 155}}>ثَلَاثَةٌ إِلَى الْمَدِينَةِ</VoxProStrip>
      </VoxCamera>
    </VoxPaperSheet>
  );
};

const KhalidConversion = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const ctaEnv = windowEnvelope(time, cta, 0.24, 0.23);
  const cinemaLight = windowEnvelope(time, {from: timings.answer, to: timings.return}, 3.6, 1.1);
  return (
    <VoxProStage filmGrain={0.055}>
      <CinemaStage cuts={cuts} overlayStrength={ctaEnv} dust={false} />
      <AbsoluteFill style={{
        background: 'linear-gradient(0deg, #100e0b8c, transparent 52%)',
        pointerEvents: 'none',
      }} />
      {cinemaLight > 0 && (
        <AbsoluteFill style={{
          background: 'radial-gradient(ellipse at 60% 62%, #ffc68160, transparent 62%)',
          mixBlendMode: 'screen', opacity: cinemaLight, pointerEvents: 'none',
        }} />
      )}
      {time >= companions.from && time < companions.to && <Crossing frame={frame} />}
      {frame >= paperStart && frame <= paperStart + 13 && (
        <SlantedSheet frame={frame} start={paperStart} color="#ebdcb9" />
      )}
      <VoxCtaCard from={cta.from} env={ctaEnv}
        eyebrow="خَالِدُ بْنُ الْوَلِيدِ" headline="رِحْلَةٌ إِلَى الْمَدِينَةِ"
        subline="تَابِعْ سِيَرَ الصَّحَابَةِ" buttonLabel="اشْتَرِكْ الآنَ"
        accentProp={<VoxStickerProp src={bag} height={136} enterFrame={frameAt(cta.from + 0.27)} />} />
      <VoxCaptions cues={captions.cues} hideRanges={[cta]} tactile top={1270} fontSize={60} />
      <NarrationTrack file="01-short-01/narration.flac" />
      <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-22} duckDb={-6}
        duck={[{from: 0, to: durationInFrames}]} fadeIn={10} fadeOut={16} />
      <SfxTrack cues={[
        {at: 0, event: 'titleHit', db: -29},
        {at: frameAt(timings.departure), event: 'slide', db: -30},
        {at: paperStart, event: 'pageTurn', db: -25},
        {at: frameAt(timings.meeting + 0.65), event: 'printLand', db: -24},
        {at: frameAt(timings.medina), event: 'payoff', db: -31},
        {at: frameAt(cta.from + 0.27), event: 'popIn', db: -29},
      ]} />
    </VoxProStage>
  );
};

export const khalidConversion = {
  id: 'KhalidConversion', component: KhalidConversion,
  width: 1080, height: 1920, fps, durationInFrames,
};
