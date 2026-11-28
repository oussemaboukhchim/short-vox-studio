import {AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {CinemaStage, type CinemaShotCut} from '../../engine/vox/CinemaStage';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import {VoxThreeStage} from '../../engine/vox/VoxThreeStage';
import captions from './captions.json';
import t from './timings.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const durationInFrames = Math.ceil(captions.duration * fps);
const stop = durationInFrames / fps;
const shot = (number: number) => `01-short-02/shots/shot-0${number}.jpg`;
const cuts: CinemaShotCut[] = [
  {from: 0, to: t.hero, src: shot(1), s0: 1, s1: 1.07, x1: -8},
  {from: t.hero, to: t.context, src: shot(4), s0: 1.06, s1: 1.11, x1: -8},
  {from: t.context, to: t.approach, src: shot(2), s0: 1.075, s1: 1.035, y1: -10},
  {from: t.approach, to: t.exchange, src: shot(3), s0: 1.02, s1: 1.1, x1: 13},
  {from: t.exchange, to: t.experience, src: shot(4), s0: 1.04, s1: 1.115, x1: -14},
  {from: t.experience, to: t.consult, src: shot(3), s0: 1.21, s1: 1.11, x0: 28, x1: 9},
  {from: t.consult, to: t.answer, src: shot(5), s0: 1.10, s1: 1.02},
  {from: t.answer, to: t.reflection, src: shot(6), s0: 1.03, s1: 1.10, x1: 7},
  {from: t.reflection, to: t.loop, src: shot(4), s0: 1.12, s1: 1.025, x0: -14},
  {from: t.loop, to: stop, src: shot(1), s0: 1.045, s1: 1},
];

// The diagram opens from the two figures to the men consulted. Positions are symbolic.
const Assembly = () => {
  const frame = useCurrentFrame();
  const {durationInFrames: length} = useVideoConfig();
  const reveal = interpolate(frame, [0, Math.max(2, length - 9)], [0, 1], {
    extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic),
  });

  return (
    <>
      <ambientLight intensity={1.45} />
      <directionalLight position={[-3, 5, 4]} intensity={2.1} color="#fff2ca" />
      <group position={[0, 0.28, 0]} rotation={[0.74, -0.12 + reveal * 0.24, -0.05]} scale={1.2 - reveal * 0.33}>
        <mesh position={[0, -0.48, 0]}>
          <cylinderGeometry args={[1.65, 1.68, 0.1, 48]} />
          <meshStandardMaterial color="#927358" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.1, 0.65]}>
          <cylinderGeometry args={[0.025, 0.025, 1.42, 10]} />
          <meshStandardMaterial color="#53382c" />
        </mesh>
        <mesh position={[0.25, 0.61, 0.65]}>
          <boxGeometry args={[0.52, 0.32, 0.035]} />
          <meshStandardMaterial color="#f6e5b7" roughness={0.94} />
        </mesh>
        {[-0.51, 0.51].map((x) => (
          <mesh key={x} position={[x, -0.16, 0.55]}>
            <cylinderGeometry args={[0.135, 0.20, 0.52, 14]} />
            <meshStandardMaterial color={x < 0 ? '#4e382d' : '#b5793e'} roughness={0.98} />
          </mesh>
        ))}
        {Array.from({length: 8}, (_, i) => {
          const angle = Math.PI * (0.12 + 0.76 * i / 7);
          const visibility = interpolate(reveal, [0.08 + i * 0.04, 0.44 + i * 0.04], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });
          return (
            <mesh key={i} position={[1.32 * Math.cos(angle), -0.42 + visibility * 0.205, -1.35 * Math.sin(angle)]} scale={[1, visibility, 1]}>
              <cylinderGeometry args={[0.09, 0.145, 0.41, 12]} />
              <meshStandardMaterial color="#ecd6a7" roughness={0.96} />
            </mesh>
          );
        })}
      </group>
    </>
  );
};

const labels = [
  {from: t.badr, to: t.experience, text: 'سَابِقَةُ ثَابِتٍ', bg: '#f5e9cc'},
  {from: t.experience, to: t.consult, text: 'خِبْرَةُ خَالِدٍ', bg: '#efd34b'},
];

const MutaBanner = () => {
  const assemblyStart = Math.min(t.consult + 0.7, t.answer - 0.6);
  const assemblyFrames = frameAt(t.answer) - frameAt(assemblyStart);
  return (
    <VoxProStage showFilmLook={false}>
      <CinemaStage cuts={cuts} dust={false} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, #16100b90, transparent 44%), radial-gradient(ellipse 82% 72% at 50% 47%, transparent 62%, #16100b44)', pointerEvents: 'none'}} />
      {labels.map(({from, to, text, bg}) => (
        <Sequence key={text} from={frameAt(from)} durationInFrames={frameAt(to) - frameAt(from)}>
          <VoxProStrip bg={bg} enterFrame={0} entrance="pop" fontSize={50} rotate={-3}
            style={{position: 'absolute', top: 272, left: 140}}>{text}</VoxProStrip>
        </Sequence>
      ))}
      {assemblyFrames > 0 && (
        <Sequence from={frameAt(assemblyStart)} durationInFrames={assemblyFrames}>
          <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 44%, #72513a, #291c16 78%)'}} />
          <VoxThreeStage camera={{position: [0, 0, 7.9], fov: 42}}><Assembly /></VoxThreeStage>
        </Sequence>
      )}
      <NarrationTrack file="01-short-02/narration.flac" />
      <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-26} duck={[{from: 0, to: durationInFrames}]} duckDb={-7} />
      <SfxTrack cues={[
        {at: frameAt(t.context), event: 'slide', db: -31},
        {at: frameAt(t.approach), event: 'slide', db: -25},
        {at: frameAt(t.badr), event: 'highlight', db: -27},
        {at: frameAt(t.experience), event: 'highlight', db: -27},
        {at: frameAt(assemblyStart), event: 'pageTurn', db: -31},
        {at: frameAt(t.answer), event: 'payoff', db: -27},
      ]} />
      <VoxCaptions cues={captions.cues} tactile top={1300} fontSize={60} />
    </VoxProStage>
  );
};

export const mutaBanner = {
  id: 'MutaBanner', component: MutaBanner, width: 1080, height: 1920, fps, durationInFrames,
};
