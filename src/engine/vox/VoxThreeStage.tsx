import {ThreeCanvas} from '@remotion/three';
import type {ComponentProps, ReactNode} from 'react';
import {useVideoConfig} from 'remotion';

type Camera = ComponentProps<typeof ThreeCanvas>['camera'];

export const VoxThreeStage = ({children, camera}: {
  children: ReactNode;
  camera?: Camera;
}) => {
  const {width, height} = useVideoConfig();

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={camera ?? {position: [0, 0, 7], fov: 40}}
      gl={{alpha: true}}
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      {children}
    </ThreeCanvas>
  );
};
