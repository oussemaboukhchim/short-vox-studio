import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {CinemaStage, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const durationInFrames = Math.ceil(captions.duration * fps);
const frameAt = (time: number) => Math.round(time * fps);
const shot = (index: number) => `01-short-03/shots/shot-0${index}.jpg`;
const cuts: CinemaShotCut[] = [
  {from: 0, to: 4.32, src: shot(1), s0: 1.025, s1: 1.10, x1: -12},
  {from: 4.32, to: 10.2, src: shot(5), s0: 1.13, s1: 1.045, x0: -15, x1: 12},
  {from: 10.2, to: 15.54, src: shot(2), s0: 1.035, s1: 1.13, x1: -18},
  {from: 15.54, to: 19.58, src: shot(3), s0: 1.14, s1: 1.025, x0: 24},
  {from: 19.58, to: 23.24, src: shot(4), s0: 1.055, s1: 1.10, y1: -12},
  {from: 23.24, to: 29.86, src: shot(1), s0: 1.13, s1: 1.035, x0: -18},
  {from: 29.86, to: 34.62, src: shot(5), s0: 1.02, s1: 1.12, x1: 12},
  {from: 34.62, to: 40.76, src: shot(3), s0: 1.11, s1: 1.04, x0: 16},
  {from: 40.76, to: durationInFrames / fps, src: shot(1), s0: 1.105, s1: 1.025},
];

const KhalidReturns = () => {
  const time = useCurrentFrame() / fps;
  const medinaOpacity = interpolate(time, [19.58, 19.88, 21.58, 21.85], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad),
  });
  return (
    <VoxProStage showFilmLook={false}>
      <CinemaStage cuts={cuts} dust={false} />
      {medinaOpacity > 0 && (
        <VoxProStrip entrance="none" fontSize={58} rotate={-2}
          style={{position: 'absolute', left: 126, top: 290, opacity: medinaOpacity}}>الْمَدِينَةُ</VoxProStrip>
      )}
      <VoxCaptions cues={captions.cues} tactile top={1308} fontSize={60} />
      <NarrationTrack file="01-short-03/narration.flac" />
      <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-26} duck={[{from: 0, to: durationInFrames}]} duckDb={-5} />
      <SfxTrack cues={[
        {at: frameAt(10.2), event: 'slide', db: -31},
        {at: frameAt(19.58), event: 'pageTurn', db: -31},
        {at: frameAt(23.24), event: 'payoff', db: -32},
      ]} />
    </VoxProStage>
  );
};

export const khalidReturns = {
  id: 'KhalidReturns', component: KhalidReturns, width: 1080, height: 1920, fps, durationInFrames,
};
