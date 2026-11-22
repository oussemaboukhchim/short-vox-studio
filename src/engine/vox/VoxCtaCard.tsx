import type {ReactNode} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText} from './ArabicText';
import {VoxPaperSheet, VoxTornBanner} from './VoxOverlays';
import {VOX_TORN_CLIP} from './VoxCaptions';

/**
 * Reusable YPP-safe VOX Animated CTA Card (unique per Short!).
 * Floats cleanly over a blurred golden <CinemaStage />.
 * Always pass this window into <VoxCaptions hideRanges={[...]} /> to avoid duplicate captions.
 */
export const VoxCtaCard: React.FC<{
  from: number;
  env: number;
  eyebrow?: string;
  headline: string;
  subline?: string;
  buttonLabel?: string;
  accentProp?: ReactNode;
}> = ({
  from,
  env,
  eyebrow = 'لَا تَفُتْكَ الْقِصَّةُ الْكَامِلَةُ',
  headline,
  subline = 'قِصَصُ الصَّحَابَةِ بِأُسْلُوبٍ وَثَائِقِيٍّ مُمْتِعٍ',
  buttonLabel = 'اشْتَرِكْ فِي الْقَنَاةِ الْآنَ',
  accentProp,
}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  if (env <= 0.01) return null;

  const t = Math.max(0, frame / fps - from);
  const isPortrait = height > 1200;

  const cardPop = spring({frame: Math.round(t * fps), fps, config: {damping: 12, stiffness: 190}});
  const btnPop =
    t >= 0.65 ? spring({frame: Math.round((t - 0.65) * fps), fps, config: {damping: 10, stiffness: 260}}) : 0;
  const clickPulse = t >= 1.55 ? 1 + 0.07 * Math.sin(Math.min(1, (t - 1.55) / 0.35) * Math.PI) : 1;
  const bellSwing = t >= 1.6 ? Math.sin((t - 1.6) * 22) * Math.exp(-(t - 1.6) * 2.4) * 18 : 0;
  const cursorOpacity = interpolate(t, [1.15, 1.35, 2.35, 2.65], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorX = interpolate(t, [1.15, 1.55], [140, 26], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cursorY = interpolate(t, [1.15, 1.55], [90, 18], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <div
      style={{
        position: 'absolute',
        top: isPortrait ? 430 : 140,
        left: isPortrait ? 64 : 240,
        right: isPortrait ? 64 : 240,
        height: isPortrait ? 860 : 760,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 24,
        opacity: env,
      }}
    >
      <VoxPaperSheet
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 6,
          transform: `scale(${0.9 + 0.1 * cardPop}) rotate(-0.9deg) translateY(${(1 - env) * 30}px)`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            padding: '50px 44px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 24,
              border: '2px dashed rgba(138, 108, 72, 0.45)',
              pointerEvents: 'none',
            }}
          />

          <VoxTornBanner bg="#efd34b" color="#1b1511" fontSize={isPortrait ? 38 : 32} rotate={-1.1}>
            {eyebrow}
          </VoxTornBanner>

          {accentProp && (
            <div
              style={{
                transform: `scale(${0.8 + 0.2 * cardPop}) rotate(${Math.sin(t * 2.5) * 2.5}deg)`,
              }}
            >
              {accentProp}
            </div>
          )}

          <ArabicText
            face="amiri"
            style={{
              fontSize: isPortrait ? 62 : 52,
              fontWeight: 700,
              color: '#1a1410',
              textAlign: 'center',
              lineHeight: 1.45,
              maxWidth: '92%',
            }}
          >
            {headline}
          </ArabicText>

          {subline && (
            <ArabicText
              face="plex"
              style={{
                fontSize: isPortrait ? 32 : 28,
                fontWeight: 600,
                color: '#5a432d',
                textAlign: 'center',
              }}
            >
              {subline}
            </ArabicText>
          )}

          {/* Animated VOX Crimson Subscribe Button + Ringing Bell */}
          <div style={{position: 'relative', marginTop: 8}}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 18,
                direction: 'rtl',
                background: '#9e2f21',
                padding: '10px 44px 16px',
                clipPath: VOX_TORN_CLIP,
                transform: `scale(${btnPop * clickPulse}) rotate(-0.8deg)`,
                filter: 'drop-shadow(7px 9px 0 rgba(24, 14, 8, 0.55))',
              }}
            >
              <svg
                width={38}
                height={38}
                viewBox="0 0 24 24"
                fill="none"
                style={{transform: `rotate(${bellSwing}deg)`, transformOrigin: '50% 15%'}}
              >
                <path
                  d="M12 3a6 6 0 0 0-6 6v4.2L4.3 15.6A1 1 0 0 0 5.1 17h13.8a1 1 0 0 0 .8-1.4L18 13.2V9a6 6 0 0 0-6-6Z"
                  fill="#efd34b"
                />
                <path d="M9.8 18.5a2.4 2.4 0 0 0 4.4 0" stroke="#fff3d9" strokeWidth={2.2} strokeLinecap="round" />
              </svg>
              <ArabicText face="amiri" style={{fontSize: isPortrait ? 46 : 38, fontWeight: 700, color: '#fff3d9'}}>
                {buttonLabel}
              </ArabicText>
            </div>

            {/* Subtle editorial pointer cursor clicking the button */}
            {cursorOpacity > 0.01 && (
              <svg
                width={52}
                height={52}
                viewBox="0 0 32 32"
                style={{
                  position: 'absolute',
                  right: -20 - cursorX,
                  bottom: -24 - cursorY,
                  opacity: cursorOpacity,
                  filter: 'drop-shadow(3px 4px 2px rgba(0,0,0,0.45))',
                }}
              >
                <path d="M6 4 L24 14 L16 17 L13 26 Z" fill="#fff3d9" stroke="#181410" strokeWidth={2.2} strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>
      </VoxPaperSheet>
    </div>
  );
};
