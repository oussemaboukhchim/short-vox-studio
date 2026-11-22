import type {ReactNode} from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText} from './ArabicText';
import {VoxPaperSheet, VoxTornBanner} from './VoxOverlays';
import {voxReveal} from './CinemaStage';

export type ScalePanConfig = {
  label: string;
  accentColor?: string;
  payload: ReactNode;
};

/**
 * Creative Reusable VOX Component: Animated Archival Balance Scale.
 * Floats cleanly over a blurred golden <CinemaStage />.
 * Phase 1: Right pan drops & pulls the beam down (worldly temptation / first choice).
 * Phase 2 (`tipAt` sec): Left pan drops & decisively tips the beam the opposite way with spring physics.
 */
export const VoxBalanceScale: React.FC<{
  from: number;
  env: number;
  title: string;
  rightPan: ScalePanConfig;
  leftPan: ScalePanConfig;
  rightDropAt?: number;
  leftDropAt?: number;
  tipAt?: number;
  initialTiltDeg?: number;
  finalTiltDeg?: number;
}> = ({
  from,
  env,
  title,
  rightPan,
  leftPan,
  rightDropAt = 0.45,
  leftDropAt = 1.65,
  tipAt = 1.9,
  initialTiltDeg = 11,
  finalTiltDeg = -13,
}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  if (env <= 0.01) return null;

  const t = frame / fps - from;
  const isPortrait = height > 1200;

  const rightDrop =
    t >= rightDropAt
      ? spring({frame: Math.round((t - rightDropAt) * fps), fps, config: {damping: 12, stiffness: 200}})
      : 0;
  const leftDrop =
    t >= leftDropAt
      ? spring({frame: Math.round((t - leftDropAt) * fps), fps, config: {damping: 11, stiffness: 210}})
      : 0;
  const tipSpring =
    t >= tipAt
      ? spring({frame: Math.round((t - tipAt) * fps), fps, config: {damping: 10, stiffness: 125, mass: 1.1}})
      : 0;

  // Beam tilts right when right pan lands, then decisively tips left on `tipAt`
  const tiltDeg = initialTiltDeg * rightDrop + (finalTiltDeg - initialTiltDeg) * tipSpring;
  const rad = (tiltDeg * Math.PI) / 180;

  // Beam geometry inside SVG viewBox 0 0 920 640
  const pivotX = 460;
  const pivotY = 175;
  const halfBeam = 265;
  const leftX = pivotX - Math.cos(rad) * halfBeam;
  const leftY = pivotY - Math.sin(rad) * halfBeam;
  const rightX = pivotX + Math.cos(rad) * halfBeam;
  const rightY = pivotY + Math.sin(rad) * halfBeam;

  const cordLen = 170;
  const leftPanY = leftY + cordLen;
  const rightPanY = rightY + cordLen;

  const glow = voxReveal(t, tipAt + 0.15, tipAt + 0.85);

  return (
    <div
      style={{
        position: 'absolute',
        top: isPortrait ? 235 : 85,
        left: isPortrait ? 64 : 220,
        right: isPortrait ? 64 : 220,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 22,
        zIndex: 21,
        opacity: env,
        transform: `translateY(${(1 - env) * 26}px) scale(${0.95 + 0.05 * env})`,
      }}
    >
      <VoxTornBanner bg="#f5e9cc" color="#1b1511" fontSize={isPortrait ? 56 : 46} rotate={-0.7}>
        {title}
      </VoxTornBanner>

      <VoxPaperSheet style={{width: '100%', height: isPortrait ? 730 : 620, borderRadius: 4, transform: 'rotate(0.5deg)'}}>
        <div style={{position: 'relative', width: '100%', height: '100%'}}>
          {/* Subtle golden aura behind the winning pan */}
          {glow > 0.01 && (
            <div
              style={{
                position: 'absolute',
                left: `${(leftX / 920) * 100}%`,
                top: `${((leftPanY - 55) / 640) * 100}%`,
                width: 310,
                height: 310,
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(239,211,75,0.52), rgba(239,211,75,0) 70%)',
                opacity: glow,
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Engraved Brass & Ink Balance Scale SVG */}
          <svg viewBox="0 0 920 640" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
            {/* Pedestal base */}
            <path d="M 330 560 L 365 520 H 555 L 590 560 Z" fill="#2c2118" stroke="#6b5034" strokeWidth={3} />
            <rect x="300" y="560" width="320" height="22" rx="4" fill="#1e1610" />
            {/* Central brass pillar */}
            <path d="M 446 520 L 452 175 H 468 L 474 520 Z" fill="#5e4326" stroke="#1e1610" strokeWidth={3} />
            <circle cx={pivotX} cy={pivotY - 30} r={16} fill="#d6a536" stroke="#1e1610" strokeWidth={3} />

            {/* Tilting beam */}
            <line x1={leftX} y1={leftY} x2={rightX} y2={rightY} stroke="#1e1610" strokeWidth={14} strokeLinecap="round" />
            <line x1={leftX} y1={leftY} x2={rightX} y2={rightY} stroke="#d6a536" strokeWidth={6} strokeLinecap="round" />
            <circle cx={pivotX} cy={pivotY} r={14} fill="#9e2f21" stroke="#f5e9cc" strokeWidth={4} />

            {/* Left pan cords + tray */}
            <line x1={leftX} y1={leftY} x2={leftX - 102} y2={leftPanY} stroke="#3c2d20" strokeWidth={3.5} />
            <line x1={leftX} y1={leftY} x2={leftX + 102} y2={leftPanY} stroke="#3c2d20" strokeWidth={3.5} />
            <path
              d={`M ${leftX - 118} ${leftPanY} Q ${leftX} ${leftPanY + 38} ${leftX + 118} ${leftPanY} Z`}
              fill={leftPan.accentColor ?? '#d6a536'}
              stroke="#1e1610"
              strokeWidth={4}
            />

            {/* Right pan cords + tray */}
            <line x1={rightX} y1={rightY} x2={rightX - 102} y2={rightPanY} stroke="#3c2d20" strokeWidth={3.5} />
            <line x1={rightX} y1={rightY} x2={rightX + 102} y2={rightPanY} stroke="#3c2d20" strokeWidth={3.5} />
            <path
              d={`M ${rightX - 118} ${rightPanY} Q ${rightX} ${rightPanY + 38} ${rightX + 118} ${rightPanY} Z`}
              fill={rightPan.accentColor ?? '#9e2f21'}
              stroke="#1e1610"
              strokeWidth={4}
            />
          </svg>

          {/* Left Pan Cutout Payload (hangs cleanly above the tray and moves with the beam) */}
          {leftDrop > 0.01 && (
            <div
              style={{
                position: 'absolute',
                left: `${(leftX / 920) * 100}%`,
                top: `${((leftPanY - 76 - (1 - leftDrop) * 130) / 640) * 100}%`,
                transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * leftDrop})`,
                opacity: Math.min(1, leftDrop * 1.5),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {leftPan.payload}
            </div>
          )}

          {/* Right Pan Cutout Payload */}
          {rightDrop > 0.01 && (
            <div
              style={{
                position: 'absolute',
                left: `${(rightX / 920) * 100}%`,
                top: `${((rightPanY - 76 - (1 - rightDrop) * 130) / 640) * 100}%`,
                transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * rightDrop})`,
                opacity: Math.min(1, rightDrop * 1.5),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {rightPan.payload}
            </div>
          )}

          {/* Pan Labels */}
          <div
            style={{
              position: 'absolute',
              left: `${(leftX / 920) * 100}%`,
              top: `${((leftPanY + 62) / 640) * 100}%`,
              transform: 'translate(-50%, 0)',
              background: '#efd34b',
              padding: '2px 20px 6px',
              border: '2px solid #1e1610',
              opacity: leftDrop,
            }}
          >
            <ArabicText face="amiri" style={{fontSize: 38, fontWeight: 700, color: '#1b1511', whiteSpace: 'nowrap'}}>
              {leftPan.label}
            </ArabicText>
          </div>

          <div
            style={{
              position: 'absolute',
              left: `${(rightX / 920) * 100}%`,
              top: `${((rightPanY + 62) / 640) * 100}%`,
              transform: 'translate(-50%, 0)',
              background: '#f5e9cc',
              padding: '2px 20px 6px',
              border: '2px solid #8a6c48',
              opacity: rightDrop,
            }}
          >
            <ArabicText face="amiri" style={{fontSize: 36, fontWeight: 700, color: '#3b2b20', whiteSpace: 'nowrap'}}>
              {rightPan.label}
            </ArabicText>
          </div>
        </div>
      </VoxPaperSheet>
    </div>
  );
};
