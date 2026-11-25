import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {VoxTornBanner} from './VoxOverlays';

const LEFT_RIP_CLIP =
  'polygon(0% 0%, 55% 0%, 53.5% 11%, 54.8% 23%, 51.5% 36%, 52.8% 49%, 49.5% 63%, 50.8% 76%, 47.5% 89%, 49% 100%, 0% 100%)';
const SEAM_STRIP =
  'polygon(54.4% 0%, 56.3% 0%, 54.8% 11%, 56.1% 23%, 52.8% 36%, 54.1% 49%, 50.8% 63%, 52.1% 76%, 48.8% 89%, 50.3% 100%, 48.3% 100%, 46.8% 89%, 50.1% 76%, 48.8% 63%, 52.1% 49%, 50.8% 36%, 54.1% 23%, 52.8% 11%)';

/**
 * Reusable VOX Component: Diagonal Torn-Paper Dual-Cinema Split Screen.
 * Runs over an active <CinemaStage /> (showing the right-side world) and physically rips
 * a second 35mm footage plate (`leftSrc`) across the left half with a jagged cream paper edge.
 */
export const VoxTornSplitScreen: React.FC<{
  from: number;
  to: number;
  ripAt: number;
  leftSrc: string;
  rightLabel?: string;
  leftLabel?: string;
  rightBg?: string;
  leftBg?: string;
}> = ({
  from,
  to,
  ripAt,
  leftSrc,
  rightLabel,
  leftLabel,
  rightBg = '#efd34b',
  leftBg = '#9e2f21',
}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const time = frame / fps;
  if (time < from || time > to + 0.1) return null;

  const isPortrait = height > width;
  const fadeIn = interpolate(time, [from, from + 0.3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(time, [to - 0.65, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const opacity = Math.min(fadeIn, fadeOut);
  if (opacity <= 0.01) return null;

  const ripSpring =
    time >= ripAt ? spring({frame: Math.round((time - ripAt) * fps), fps, config: {damping: 14, stiffness: 135}}) : 0;
  const stampR = spring({
    frame: Math.max(0, Math.round((time - from - 0.3) * fps)),
    fps,
    config: {damping: 13, stiffness: 170},
  });
  const stampL =
    time >= ripAt + 0.22
      ? spring({frame: Math.round((time - ripAt - 0.22) * fps), fps, config: {damping: 12, stiffness: 180}})
      : 0;

  const badgeFont = isPortrait ? 38 : 44;
  const sidePad = isPortrait ? 44 : 84;
  const topPad = isPortrait ? 180 : 86;

  return (
    <AbsoluteFill style={{opacity, zIndex: 18, pointerEvents: 'none'}}>
      {rightLabel && (
        <div
          style={{
            position: 'absolute',
            right: sidePad,
            top: topPad,
            transform: `scale(${0.8 + 0.2 * stampR}) rotate(1.4deg)`,
            opacity: stampR,
            zIndex: 4,
          }}
        >
          <VoxTornBanner bg={rightBg} color="#1b1511" fontSize={badgeFont} rotate={0}>
            {rightLabel}
          </VoxTornBanner>
        </div>
      )}

      {ripSpring > 0.01 && (
        <AbsoluteFill style={{transform: `translateX(${(1 - ripSpring) * -(width * 0.56)}px)`}}>
          <AbsoluteFill style={{clipPath: LEFT_RIP_CLIP, overflow: 'hidden'}}>
            <Img
              src={staticFile(leftSrc)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${1.05 + 0.08 * Math.min(1, (time - ripAt) / Math.max(1, to - ripAt))})`,
                filter: 'contrast(1.08) saturate(0.92)',
              }}
            />
            <AbsoluteFill
              style={{
                background: 'linear-gradient(180deg, rgba(16,8,4,0.32) 0%, transparent 35%, rgba(12,6,2,0.72) 100%)',
              }}
            />
          </AbsoluteFill>

          <AbsoluteFill
            style={{
              clipPath: SEAM_STRIP,
              background: '#f5e9cc',
              filter: 'drop-shadow(10px 0 18px rgba(0,0,0,0.75))',
            }}
          />

          {leftLabel && (
            <div
              style={{
                position: 'absolute',
                left: sidePad,
                top: topPad,
                transform: `scale(${0.8 + 0.2 * stampL}) rotate(-1.8deg)`,
                opacity: stampL,
                zIndex: 6,
              }}
            >
              <VoxTornBanner bg={leftBg} color="#fff3d9" fontSize={badgeFont} rotate={0}>
                {leftLabel}
              </VoxTornBanner>
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
