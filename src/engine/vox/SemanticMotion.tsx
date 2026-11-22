import type {ReactNode} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type Point2D = readonly [number, number];

function cubicPoint(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, u: number): [number, number] {
  const m = 1 - u;
  return [
    m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
    m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1],
  ];
}

/**
 * Semantic Motion Pattern 1: TRAVEL ALONG A ROUTE (inspired by MessageJourneyCollage).
 * Moves N transparent cutouts (packets, caravans, letters) along a cubic Bezier path
 * with optional drawn trail and staggered arrival.
 */
export const BezierTraveler: React.FC<{
  fromFrame: number;
  durationFrames: number;
  p0: Point2D;
  p1: Point2D;
  p2: Point2D;
  p3: Point2D;
  items: ReactNode[];
  staggerFrames?: number;
  trailColor?: string;
  trailWidth?: number;
  tiltDeg?: number;
}> = ({
  fromFrame,
  durationFrames,
  p0,
  p1,
  p2,
  p3,
  items,
  staggerFrames = 8,
  trailColor = '#efd34b',
  trailWidth = 8,
  tiltDeg = 6,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const leadProgress = interpolate(frame, [fromFrame, fromFrame + durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  if (frame < fromFrame) return null;

  const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <path
          d={d}
          fill="none"
          stroke={trailColor}
          strokeWidth={trailWidth}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - leadProgress)}
        />
      </svg>
      {items.map((node, i) => {
        const u = interpolate(frame, [fromFrame + i * staggerFrames, fromFrame + durationFrames + i * staggerFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        });
        if (u <= 0.001) return null;
        const [x, y] = cubicPoint(p0, p1, p2, p3, u);
        const hop = Math.sin(u * Math.PI * 3) * -10;
        const rot = Math.sin(u * Math.PI * 2 + i) * tiltDeg;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y + hop,
              transform: `translate(-50%, -50%) rotate(${rot}deg)`,
            }}
          >
            {node}
          </div>
        );
      })}
    </div>
  );
};

/**
 * Semantic Motion Pattern 2: CAUSE -> EFFECT RIBBON + SLAP TARGET (inspired by QuestionCollage).
 * Grows a tactile colored ribbon from `origin` to `target`, then pops the transparent cutout
 * payload onto the tip with a snappy VOX spring.
 */
export const CauseRibbon: React.FC<{
  fromFrame: number;
  growFrames?: number;
  origin: Point2D;
  control: Point2D;
  target: Point2D;
  color: string;
  strokeWidth?: number;
  payload: ReactNode;
}> = ({fromFrame, growFrames = 16, origin, control, target, color, strokeWidth = 18, payload}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (frame < fromFrame) return null;

  const grow = interpolate(frame, [fromFrame, fromFrame + growFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const popFrame = fromFrame + Math.round(growFrames * 0.72);
  const pop =
    frame >= popFrame
      ? spring({
          frame: frame - popFrame,
          fps,
          config: {damping: 11, stiffness: 260, mass: 0.7},
        })
      : 0;

  const d = `M ${origin[0]} ${origin[1]} Q ${control[0]} ${control[1]} ${target[0]} ${target[1]}`;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <path
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - grow)}
        />
      </svg>
      {pop > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: target[0],
            top: target[1],
            transform: `translate(-50%, -50%) scale(${pop})`,
            opacity: Math.min(1, pop * 1.4),
          }}
        >
          {payload}
        </div>
      )}
    </div>
  );
};

/**
 * Semantic Motion Pattern 3: SPLIT OR MERGE (1 whole -> N pieces, or N pieces -> 1 whole).
 */
export const SplitMergeGroup: React.FC<{
  fromFrame: number;
  durationFrames?: number;
  mode: 'split' | 'merge';
  center: Point2D;
  pieces: Array<{offset: Point2D; rotate?: number; node: ReactNode}>;
}> = ({fromFrame, durationFrames = 18, mode, center, pieces}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < fromFrame) return null;

  const p = spring({
    frame: frame - fromFrame,
    fps,
    durationInFrames: durationFrames,
    config: {damping: 13, stiffness: 180},
  });
  const factor = mode === 'split' ? p : 1 - p;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {pieces.map((item, i) => {
        const x = center[0] + item.offset[0] * factor;
        const y = center[1] + item.offset[1] * factor;
        const rot = (item.rotate ?? 0) * factor;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${0.65 + 0.35 * p})`,
              opacity: Math.min(1, p * 2),
            }}
          >
            {item.node}
          </div>
        );
      })}
    </div>
  );
};
