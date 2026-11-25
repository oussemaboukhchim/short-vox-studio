import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {VoxCamera, type CamKey} from '../collage/camera';
import {ArabicText} from './ArabicText';
import {voxReveal} from './CinemaStage';
import {VoxTornBanner} from './VoxOverlays';

export type AccordionTimelineStop = {
  title: string;
  subtitle: string;
  stamp: string;
  /** Seconds after `from` when this station activates & camera glides to it */
  activateAt: number;
  imgSrc?: string;
  propSrc?: string;
  rotate?: number;
};

/**
 * Reusable VOX Mode-B Component: Camera-Panning Polaroid Archival Timeline.
 * Stages up to 4 taped vintage Polaroid stations on warm archival paper while <VoxCamera>
 * travels RTL across each milestone before pulling back for the grand reveal.
 */
export const VoxAccordionTimeline: React.FC<{
  from: number;
  env: number;
  headline: string;
  stops: AccordionTimelineStop[];
  /** Optional animated counter badge (e.g. "+3,000 كيلومتر") */
  counterTarget?: number;
  counterUnit?: string;
  pullbackAt?: number;
}> = ({from, env, headline, stops, counterTarget, counterUnit = '', pullbackAt = 11.5}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (env <= 0.01) return null;

  const t = Math.max(0, frame / fps - from);
  const localFrame = Math.round(t * fps);
  const count = Math.max(1, stops.length);

  // Distribute Polaroids evenly right-to-left (Arabic RTL progression!)
  const marginX = width * 0.16;
  const spanX = width - marginX * 2;
  const xs = stops.map((_, i) => (count === 1 ? width * 0.5 : width - marginX - (i / (count - 1)) * spanX));
  const cy = height * 0.46;

  // Build smooth <VoxCamera> keyframes visiting each station then pulling back to 100%
  const camKeys: CamKey[] = [
    {at: 0, cx: (xs[0] / width) * 100, cy: 48, scale: 1.48},
    ...stops.slice(1).map((st, idx) => ({
      at: Math.round(st.activateAt * fps),
      cx: (xs[idx + 1] / width) * 100,
      cy: 48,
      scale: 1.46,
    })),
    {at: Math.round(pullbackAt * fps), cx: 50, cy: 48, scale: 1.0},
  ];

  const lastActivate = stops[stops.length - 1]?.activateAt ?? 8;
  const stitchProg = voxReveal(t, 0.3, Math.max(1.5, lastActivate + 1.0));
  const curCounter =
    counterTarget !== undefined
      ? Math.round(interpolate(t, [0.4, Math.max(2, lastActivate + 0.8)], [0, counterTarget], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))
      : null;

  const cardW = Math.min(350, Math.round((width - 220) / count - 44));
  const stitchD =
    xs.length >= 2
      ? xs
          .map((x, i) => {
            if (i === 0) return `M ${x} ${cy}`;
            const prev = xs[i - 1];
            const midX = (prev + x) / 2;
            const ctrlY = cy + (i % 2 === 1 ? -120 : 120);
            return `Q ${midX} ${ctrlY} ${x} ${cy}`;
          })
          .join(' ')
      : '';

  return (
    <AbsoluteFill style={{opacity: env, background: '#ece0c4', zIndex: 20, overflow: 'hidden'}}>
      <VoxCamera frame={localFrame} fps={fps} keys={camKeys} drift={0}>
        <AbsoluteFill style={{background: '#efe3c8'}}>
          <Img
            src={staticFile('textures/paper-vintage.jpg')}
            style={{width: '100%', height: '100%', objectFit: 'cover', opacity: 0.42, mixBlendMode: 'multiply'}}
          />

          <svg width={width} height={height} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
            <defs>
              <pattern id="vox-acc-dots" width="22" height="22" patternUnits="userSpaceOnUse">
                <circle cx="11" cy="11" r="1.6" fill="#8c7250" opacity="0.22" />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#vox-acc-dots)" />
            {stitchD && (
              <path
                d={stitchD}
                fill="none"
                stroke="#9e2f21"
                strokeWidth={8}
                strokeDasharray="18 12"
                pathLength={100}
                strokeDashoffset={100 * (1 - stitchProg)}
              />
            )}
          </svg>

          <div
            style={{
              position: 'absolute',
              top: 64,
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              gap: 24,
              direction: 'rtl',
            }}
          >
            <VoxTornBanner bg="#1e1510" color="#f5e9cc" fontSize={46} rotate={-0.6}>
              {headline}
            </VoxTornBanner>
            {curCounter !== null && (
              <VoxTornBanner bg="#efd34b" color="#1b1511" fontSize={44} rotate={0.9}>
                +{curCounter.toLocaleString('en-US')} {counterUnit}
              </VoxTornBanner>
            )}
          </div>

          {stops.map((st, i) => {
            const active = t >= st.activateAt;
            const rot = st.rotate ?? (i % 2 === 0 ? 1.9 : -1.9);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: xs[i],
                  top: cy,
                  width: cardW,
                  transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${active ? 1.05 : 0.94})`,
                  opacity: active ? 1 : 0.42,
                  background: '#faf2df',
                  padding: '16px 16px 26px',
                  boxShadow: active
                    ? '12px 18px 0 rgba(24,14,6,0.28), 0 24px 48px rgba(24,14,6,0.38)'
                    : '6px 10px 0 rgba(24,14,6,0.18)',
                  border: active ? '3px solid #9e2f21' : '2px solid #9c8360',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: -16,
                    left: '50%',
                    transform: 'translateX(-50%) rotate(-2deg)',
                    width: 112,
                    height: 28,
                    background: 'rgba(239, 211, 75, 0.78)',
                    border: '1px solid rgba(120, 90, 30, 0.25)',
                  }}
                />
                <div
                  style={{
                    width: '100%',
                    height: 205,
                    background: '#e5d5b3',
                    overflow: 'hidden',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1.5px solid #bda67e',
                  }}
                >
                  {st.imgSrc && (
                    <Img
                      src={staticFile(st.imgSrc)}
                      style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(0.24) contrast(1.06)'}}
                    />
                  )}
                  {st.propSrc && (
                    <Img
                      src={staticFile(st.propSrc)}
                      style={{height: 155, width: 'auto', filter: 'drop-shadow(4px 8px 10px rgba(20,10,4,0.4))'}}
                    />
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: '#9e2f21',
                      color: '#fff3d9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 26,
                      fontWeight: 700,
                      border: '2px solid #f5e9cc',
                    }}
                  >
                    {st.stamp}
                  </div>
                </div>
                <ArabicText
                  face="amiri"
                  style={{fontSize: 40, fontWeight: 700, color: '#1b140f', textAlign: 'center', marginTop: 12}}
                >
                  {st.title}
                </ArabicText>
                <ArabicText face="plex" style={{fontSize: 21, fontWeight: 600, color: '#7a251b', textAlign: 'center'}}>
                  {st.subtitle}
                </ArabicText>
              </div>
            );
          })}
        </AbsoluteFill>
      </VoxCamera>
    </AbsoluteFill>
  );
};
