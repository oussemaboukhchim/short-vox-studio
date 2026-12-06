import type {CSSProperties} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type CinemaShotCut = {
  from: number;
  to: number;
  src: string; // path relative to public/ (passed to staticFile)
  s0: number;
  s1: number;
  x0?: number;
  x1?: number;
  y0?: number;
  y1?: number;
  shake?: number;
  rackFocus?: boolean;
};

export const voxReveal = (t: number, start: number, end: number) =>
  interpolate(t, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

export function windowEnvelope(time: number, win: {from: number; to: number}, fadeIn = 0.4, fadeOut = 0.4): number {
  if (time < win.from || time > win.to) return 0;
  const t = time - win.from;
  const dur = win.to - win.from;
  return voxReveal(t, 0, fadeIn) * (1 - voxReveal(t, dur - fadeOut, dur));
}

export const GoldenDustMotes: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const time = frame / fps;
  const seeds = [
    {x: 16, y: 24, r: 4.0, sx: 1.0, sy: -2.2, p: 0.2},
    {x: 38, y: 42, r: 3.0, sx: -0.8, sy: -1.7, p: 1.4},
    {x: 62, y: 20, r: 4.5, sx: 0.7, sy: -2.0, p: 2.7},
    {x: 82, y: 36, r: 3.2, sx: -1.1, sy: -2.4, p: 0.9},
    {x: 26, y: 68, r: 3.6, sx: 0.9, sy: -1.8, p: 3.5},
    {x: 72, y: 60, r: 2.8, sx: -0.7, sy: -2.1, p: 4.1},
  ];
  return (
    <svg width={width} height={height} style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8}}>
      {seeds.map((m, i) => {
        const cx = (((m.x + Math.sin(time * 0.45 + m.p) * 3.2 + time * m.sx * 0.35) % 100) + 100) % 100;
        const cy = (((m.y + time * m.sy * 0.5) % 100) + 100) % 100;
        const op = 0.13 + 0.14 * (0.5 + 0.5 * Math.sin(time * 1.3 + m.p));
        return <circle key={i} cx={`${cx}%`} cy={`${cy}%`} r={m.r} fill="#ffe8ae" opacity={op} />;
      })}
    </svg>
  );
};

/**
 * Continuous 35mm cinema backdrop with Ken Burns motion, optional rack focus & handheld shake.
 * When `overlayStrength` > 0 (e.g. a large VOX Map, Manuscript, or Bar Chart floats on top),
 * the live cinema shot smoothly blurs and dims behind a warm golden/amber veil.
 */
export const CinemaStage: React.FC<{
  cuts: readonly CinemaShotCut[];
  overlayStrength?: number;
  dust?: boolean;
}> = ({cuts, overlayStrength = 0, dust = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;

  // Active cut, falling back to the most recently started cut on tiny rounding gaps (never flashing the final shot).
  const cut =
    cuts.find((c) => time >= c.from && time < c.to) ??
    [...cuts].reverse().find((c) => time >= c.from) ??
    cuts[0];
  if (!cut) return null;

  const p = interpolate(time, [cut.from, cut.to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const scale = cut.s0 + (cut.s1 - cut.s0) * p;
  const x = (cut.x0 ?? 0) + ((cut.x1 ?? 0) - (cut.x0 ?? 0)) * p;
  const y = (cut.y0 ?? 0) + ((cut.y1 ?? 0) - (cut.y0 ?? 0)) * p;
  const sx = cut.shake ? Math.sin(time * 27) * cut.shake : 0;
  const sy = cut.shake ? Math.cos(time * 23) * cut.shake * 0.7 : 0;
  const rackBlur = cut.rackFocus
    ? interpolate(time - cut.from, [0, 0.35], [3.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    : 0;

  const bgBlur = rackBlur + overlayStrength * 11;
  const bgBright = 1 - overlayStrength * 0.56;
  const bgSepia = overlayStrength * 0.38;

  const imgStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: `translate(${x + sx}px, ${y + sy}px) scale(${scale + overlayStrength * 0.04})`,
    filter:
      bgBlur > 0.05 || overlayStrength > 0.01
        ? `blur(${bgBlur.toFixed(2)}px) brightness(${bgBright.toFixed(2)}) sepia(${bgSepia.toFixed(2)})`
        : undefined,
  };

  return (
    <AbsoluteFill style={{background: '#1c1412', overflow: 'hidden'}}>
      <Img src={staticFile(cut.src)} style={imgStyle} />

      {/* Warm golden/amber atmospheric veil behind floating VOX overlays */}
      {overlayStrength > 0.01 && (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(212, 160, 48, 0.24), rgba(38, 22, 6, 0.72) 78%), linear-gradient(180deg, rgba(44,26,8,0.45), rgba(22,13,4,0.62))',
            opacity: overlayStrength,
            pointerEvents: 'none',
            zIndex: 12,
          }}
        />
      )}

      {dust && <GoldenDustMotes />}

      {/* Subtle warm editorial vignette */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(28,16,12,0.12), transparent 28%, transparent 55%, rgba(19,10,8,0.42) 89%, rgba(19,10,8,0.2))',
          pointerEvents: 'none',
          zIndex: 11,
        }}
      />
    </AbsoluteFill>
  );
};
