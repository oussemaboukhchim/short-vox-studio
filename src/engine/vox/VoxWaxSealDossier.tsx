import type {ReactNode} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText} from './ArabicText';
import {VoxPaperSheet, VoxTornBanner} from './VoxOverlays';

export type DossierColumn = {
  badge: string;
  title: string;
  note: string;
  /** Seconds after `from` when this column reveals */
  openAt: number;
  /** Seconds after `from` when the wax seal slams onto this column */
  sealAt: number;
  sealLabel: string;
  goldSeal?: boolean;
};

/** Physical scalloped wax seal stamp with spring slam overshoot. */
export const VoxWaxSealStamp: React.FC<{progress: number; label: string; gold?: boolean; size?: number}> = ({
  progress,
  label,
  gold = false,
  size = 146,
}) => {
  if (progress <= 0.01) return null;
  const scale = interpolate(progress, [0, 0.7, 1], [2.4, 0.92, 1.0], {extrapolateRight: 'clamp'});
  const fill = gold ? '#d6a026' : '#9e241b';
  const ring = gold ? '#8c6006' : '#66120c';
  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        transform: `scale(${scale}) rotate(-8deg)`,
        opacity: Math.min(1, progress * 2),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        filter: 'drop-shadow(5px 9px 10px rgba(20, 8, 4, 0.52))',
      }}
    >
      <svg viewBox="0 0 140 140" width={size} height={size} style={{position: 'absolute', inset: 0}}>
        <path
          d="M70,4 C80,4 86,12 96,10 C106,8 114,18 122,26 C130,34 128,46 134,56 C139,66 135,76 132,86 C129,96 126,108 118,116 C110,124 98,124 88,130 C78,136 66,136 56,132 C46,128 34,126 26,118 C18,110 14,98 10,88 C6,78 6,66 10,56 C14,46 16,34 24,26 C32,18 44,12 54,8 C60,6 65,4 70,4 Z"
          fill={fill}
          stroke={ring}
          strokeWidth={4}
        />
        <circle cx="70" cy="70" r="50" fill="none" stroke="#f5e9cc" strokeWidth={2.5} strokeDasharray="6 4" opacity={0.72} />
      </svg>
      <ArabicText
        face="amiri"
        style={{position: 'relative', fontSize: Math.round(size * 0.22), fontWeight: 700, color: '#fff3d9', textAlign: 'center'}}
      >
        {label}
      </ArabicText>
    </div>
  );
};

/**
 * Reusable VOX Component: Archival Evidence / Case-File Dossier with Slamming Wax Seals.
 * Floats cleanly over a blurred golden <CinemaStage />. Ideal for proofs, tests, 3 clues, or treaties.
 */
export const VoxWaxSealDossier: React.FC<{
  from: number;
  env: number;
  title: string;
  columns: DossierColumn[];
  headerProp?: ReactNode;
}> = ({from, env, title, columns, headerProp}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (env <= 0.01) return null;

  const t = frame / fps - from;
  const isPortrait = height > width;

  return (
    <div
      style={{
        position: 'absolute',
        top: isPortrait ? 190 : 66,
        left: isPortrait ? 52 : 145,
        right: isPortrait ? 52 : 145,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 20,
        opacity: env,
        transform: `translateY(${(1 - env) * 24}px)`,
        zIndex: 20,
        pointerEvents: 'none',
      }}
    >
      <div style={{display: 'flex', flexDirection: 'row-reverse', alignItems: 'center', gap: 22}}>
        {headerProp}
        <VoxTornBanner bg="#efd34b" color="#1b1511" fontSize={isPortrait ? 44 : 48} rotate={-0.6}>
          {title}
        </VoxTornBanner>
      </div>

      <VoxPaperSheet style={{width: '100%', height: isPortrait ? 960 : 590, borderRadius: 6, transform: 'rotate(0.3deg)'}}>
        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row-reverse',
            width: '100%',
            height: '100%',
            padding: isPortrait ? '24px 26px' : '32px 36px',
            gap: isPortrait ? 18 : 28,
          }}
        >
          {columns.map((col, idx) => {
            const open = t >= col.openAt;
            const sealProg =
              t >= col.sealAt
                ? spring({frame: Math.round((t - col.sealAt) * fps), fps, config: {damping: 11, stiffness: 220}})
                : 0;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  border: open ? '3px solid #7d5f3e' : '2px dashed #bfa985',
                  background: open ? 'rgba(255, 248, 232, 0.72)' : 'rgba(220, 205, 175, 0.25)',
                  borderRadius: 6,
                  padding: isPortrait ? '16px 22px' : '24px 22px',
                  display: 'flex',
                  flexDirection: isPortrait ? 'row-reverse' : 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: open ? 1 : 0.35,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isPortrait ? 'flex-end' : 'center',
                    gap: 10,
                  }}
                >
                  <div style={{background: '#2b2016', padding: '4px 22px', borderRadius: 4}}>
                    <ArabicText face="plex" style={{fontSize: 22, fontWeight: 600, color: '#efd34b'}}>
                      {col.badge}
                    </ArabicText>
                  </div>
                  <ArabicText
                    face="amiri"
                    style={{
                      fontSize: isPortrait ? 38 : 42,
                      fontWeight: 700,
                      color: '#1b1511',
                      textAlign: isPortrait ? 'right' : 'center',
                    }}
                  >
                    {col.title}
                  </ArabicText>
                  <ArabicText
                    face="plex"
                    style={{
                      fontSize: isPortrait ? 22 : 24,
                      fontWeight: 600,
                      color: '#5c432b',
                      textAlign: isPortrait ? 'right' : 'center',
                      lineHeight: 1.45,
                      marginTop: 4,
                    }}
                  >
                    {col.note}
                  </ArabicText>
                </div>

                <div style={{height: isPortrait ? 130 : 155, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <VoxWaxSealStamp progress={sealProg} label={col.sealLabel} gold={col.goldSeal} size={isPortrait ? 124 : 146} />
                </div>
              </div>
            );
          })}
        </div>
      </VoxPaperSheet>
    </div>
  );
};
