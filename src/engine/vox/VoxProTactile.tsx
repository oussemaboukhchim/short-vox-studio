import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CollageFilters} from '../collage/filters';
import {POP, STAMP, table} from '../collage/motion';
import {FilmLook} from '../collage/voxbold';
import {ArabicText} from './ArabicText';

/**
 * VOX PRO v2 Stage Wrapper:
 * Automatically mounts <CollageFilters /> with a live 6 fps organic SVG turbulence boil seed
 * (#tornFibre, #stickerTorn, #markerEdge, #pencil, #crayon, #warp, #duoRed, #sepiaWarm)
 * plus optional analog <FilmLook /> grain & vignette unifying 35 mm cinema and paper collage planes.
 */
export const VoxProStage: React.FC<{
  children: React.ReactNode;
  boilHoldFrames?: number;
  filmGrain?: number;
  filmVignette?: number;
  showFilmLook?: boolean;
  background?: string;
}> = ({
  children,
  boilHoldFrames = 4,
  filmGrain = 0.09,
  filmVignette = 0.44,
  showFilmLook = true,
  background = '#120b07',
}) => {
  const frame = useCurrentFrame();
  const boilSeed = (Math.floor(frame / Math.max(1, boilHoldFrames)) % 12) + 1;
  return (
    <AbsoluteFill style={{background, overflow: 'hidden'}}>
      <CollageFilters scale={1} seed={boilSeed} />
      {children}
      {showFilmLook && <FilmLook frame={frame} grain={filmGrain} vignette={filmVignette} />}
    </AbsoluteFill>
  );
};

/**
 * VOX PRO v2 Organic Torn Paper Strip:
 * Uses SVG #tornFibre (real frayed paper-fibre edges instead of geometric CSS triangles),
 * optional #warp boil, and stepped 12 fps POP/STAMP entrance.
 */
export const VoxProStrip: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  fontSize?: number;
  rotate?: number;
  enterFrame?: number;
  entrance?: 'pop' | 'stamp' | 'none';
  boil?: boolean;
  padding?: string;
  style?: React.CSSProperties;
}> = ({
  children,
  bg = '#f5ecd7',
  color = '#17110d',
  fontSize = 48,
  rotate = -1.2,
  enterFrame = 0,
  entrance = 'pop',
  boil = false,
  padding = '10px 42px 16px',
  style,
}) => {
  const frame = useCurrentFrame();
  const step12 = Math.floor((frame - enterFrame) / 2);
  const scale =
    entrance === 'none'
      ? 1
      : entrance === 'stamp'
        ? table(STAMP, Math.floor((frame - enterFrame) * 1.1))
        : table(POP, step12);
  if (scale <= 0.01) return null;

  return (
    <div
      style={{
        display: 'inline-block',
        transform: `rotate(${rotate}deg) scale(${scale})`,
        filter: 'drop-shadow(8px 12px 0 rgba(14, 8, 4, 0.72)) drop-shadow(0 18px 24px rgba(0,0,0,0.42))',
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          background: bg,
          padding,
          filter: boil ? 'url(#tornFibre) url(#warp)' : 'url(#tornFibre)',
        }}
      >
        <ArabicText face="amiri" style={{fontSize, fontWeight: 700, color, lineHeight: 1.24, whiteSpace: 'nowrap'}}>
          {children}
        </ArabicText>
      </div>
    </div>
  );
};

/**
 * VOX PRO v2 Sticker Cutout Prop:
 * Wraps a transparent cutout PNG with a thick hand-torn white paper sticker border (#stickerTorn),
 * 12 fps POP/STAMP slam entrance, and subtle stop-motion hand wobble.
 */
export const VoxStickerProp: React.FC<{
  src: string;
  height?: number;
  enterFrame?: number;
  entrance?: 'pop' | 'stamp';
  baseRotate?: number;
  wobbleDeg?: number;
  style?: React.CSSProperties;
}> = ({src, height = 240, enterFrame = 0, entrance = 'pop', baseRotate = -3.5, wobbleDeg = 1.2, style}) => {
  const frame = useCurrentFrame();
  const step12 = Math.floor(frame / 2);
  const localStep = Math.floor((frame - enterFrame) / 2);
  const scale = entrance === 'stamp' ? table(STAMP, Math.floor((frame - enterFrame) * 1.1)) : table(POP, localStep);
  if (scale <= 0.01) return null;

  const rot = baseRotate + (step12 % 2 === 0 ? -wobbleDeg * 0.5 : wobbleDeg * 0.5);
  return (
    <div
      style={{
        display: 'inline-block',
        transform: `scale(${scale}) rotate(${rot}deg)`,
        filter: 'url(#stickerTorn) drop-shadow(12px 18px 14px rgba(0,0,0,0.68))',
        ...style,
      }}
    >
      <Img src={staticFile(src)} style={{height, width: 'auto'}} />
    </div>
  );
};

/**
 * VOX PRO v2 Hand-Drawn Waxy Pencil Circle (#pencil filter, draws live over 35 mm cinema or maps).
 */
export const VoxHandDrawnCircle: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  progress: number;
  color?: string;
  strokeWidth?: number;
  width?: number;
  height?: number;
}> = ({cx, cy, rx, ry, progress, color = '#d6281c', strokeWidth = 11, width, height}) => {
  const cfg = useVideoConfig();
  const w = width ?? cfg.width;
  const h = height ?? cfg.height;
  if (progress <= 0.01) return null;
  const d = `M ${cx - rx} ${cy - ry * 0.25} C ${cx - rx * 0.9} ${cy - ry * 1.15}, ${cx + rx * 0.95} ${cy - ry * 1.1}, ${cx + rx} ${cy} C ${cx + rx * 0.95} ${cy + ry * 1.12}, ${cx - rx * 0.95} ${cy + ry * 1.08}, ${cx - rx * 0.88} ${cy - ry * 0.05}`;
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 25}}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 * (1 - Math.min(1, progress))}
        style={{filter: 'url(#pencil)'}}
      />
    </svg>
  );
};

/**
 * VOX PRO v2 Hand-Drawn Rough Crayon Arrow (#crayon filter, points dynamically to focal details).
 */
export const VoxHandDrawnArrow: React.FC<{
  d: string;
  progress: number;
  color?: string;
  strokeWidth?: number;
  width?: number;
  height?: number;
}> = ({d, progress, color = '#efd34b', strokeWidth = 9, width, height}) => {
  const cfg = useVideoConfig();
  const w = width ?? cfg.width;
  const h = height ?? cfg.height;
  if (progress <= 0.01) return null;
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 25}}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 * (1 - Math.min(1, progress))}
        style={{filter: 'url(#crayon)'}}
      />
    </svg>
  );
};
