import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {VoxProStage, VoxThreeStage} from '../../engine';

const layers = [
  {color: '#9e2f21', offset: -1, depth: -0.8},
  {color: '#efd34b', offset: 0, depth: 0},
  {color: '#f5e9cc', offset: 1, depth: 0.8},
];

const PaperLayers = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const reveal = interpolate(frame, [0, durationInFrames - 1], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[-3, 5, 4]} intensity={2} color="#fff4db" />
      <group rotation={[0.18 + reveal * 0.24, -0.2 + reveal * 0.8, -0.12]}>
        {layers.map(({color, offset, depth}) => (
          <group key={color} position={[offset * reveal * 0.43, offset * reveal * 0.55, depth * (0.1 + reveal)]}>
            <mesh>
              <boxGeometry args={[1.76, 2.34, 0.075]} />
              <meshStandardMaterial color={color} roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.59, 0.04]}>
              <planeGeometry args={[1.14, 0.07]} />
              <meshStandardMaterial color="#3e2b22" roughness={1} />
            </mesh>
            <mesh position={[-0.24, 0.35, 0.04]}>
              <planeGeometry args={[0.66, 0.045]} />
              <meshStandardMaterial color="#3e2b22" roughness={1} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};

const VoxThreeDemo = () => (
  <VoxProStage background="#35251e">
    <VoxThreeStage camera={{position: [0, 0, 8.6], fov: 40}}>
      <PaperLayers />
    </VoxThreeStage>
  </VoxProStage>
);

export const voxThreeDemo = {
  id: 'VoxThreeDemo',
  component: VoxThreeDemo,
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 60,
};
