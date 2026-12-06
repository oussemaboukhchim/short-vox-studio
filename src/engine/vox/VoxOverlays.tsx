import type {CSSProperties, ReactNode} from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText} from './ArabicText';
import {VOX_TORN_CLIP} from './VoxCaptions';
import {voxReveal} from './CinemaStage';
import {resolveWipeProgress} from './timing';

const DEFAULT_PAPER = 'textures/paper-vintage.jpg';

export const toArabicDigits = (n: number) => n.toString().replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

/** Tactile VOX parchment sheet card with vintage paper texture & subtle archival grid. */
export const VoxPaperSheet: React.FC<{
  children: ReactNode;
  style?: CSSProperties;
  paperSrc?: string;
}> = ({children, style, paperSrc = DEFAULT_PAPER}) => (
  <div
    style={{
      position: 'relative',
      background: '#ebdcb9',
      border: '3px solid #8a6c48',
      boxShadow: '12px 22px 46px rgba(14, 8, 2, 0.72), 0 0 0 1px rgba(255,235,180,0.35) inset',
      overflow: 'hidden',
      ...style,
    }}
  >
    <Img
      src={staticFile(paperSrc)}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        opacity: 0.45,
        filter: 'sepia(0.8) brightness(1.02)',
        pointerEvents: 'none',
      }}
    />
    <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <defs>
        <pattern id="vox-studio-grid" width="46" height="46" patternUnits="userSpaceOnUse">
          <path d="M 46 0 L 0 0 0 46" fill="none" stroke="#5c4836" strokeOpacity="0.14" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#vox-studio-grid)" />
    </svg>
    <div style={{position: 'relative', width: '100%', height: '100%', zIndex: 2}}>{children}</div>
  </div>
);

/** Torn-paper VOX headline strip. */
export const VoxTornBanner: React.FC<{
  children: ReactNode;
  bg?: string;
  color?: string;
  fontSize?: number;
  rotate?: number;
  rtl?: boolean;
  style?: CSSProperties;
}> = ({children, bg = '#f5e9cc', color = '#1b1511', fontSize = 58, rotate = -0.8, rtl = true, style}) => (
  <div
    style={{
      background: bg,
      padding: '4px 36px 10px',
      clipPath: VOX_TORN_CLIP,
      transform: `rotate(${rotate}deg)`,
      filter: 'drop-shadow(6px 8px 0 rgba(20,12,6,0.55))',
      display: 'inline-block',
      ...style,
    }}
  >
    {rtl ? (
      <ArabicText face="amiri" style={{fontSize, fontWeight: 700, color}}>
        {children}
      </ArabicText>
    ) : (
      <div style={{fontSize, fontWeight: 700, color, fontFamily: 'DejaVu Serif, Georgia, serif'}}>{children}</div>
    )}
  </div>
);

export type VoxManuscriptLine = {
  text: string;
  /**
   * Seconds when highlight wipe starts.
   * - When `wipeTiming="relative"` (default): seconds AFTER `from` (e.g. `0.25`).
   * - When `wipeTiming="absolute"`: global composition seconds (e.g. `43.8`).
   */
  wipeFrom: number;
  /**
   * Seconds when highlight wipe finishes.
   * - When `wipeTiming="relative"` (default): seconds AFTER `from` (e.g. `2.4`).
   * - When `wipeTiming="absolute"`: global composition seconds (e.g. `46.0`).
   */
  wipeTo: number;
};

/** Compute highlight progress [0..1] for a manuscript line under explicit relative or absolute timing. */
export function resolveManuscriptWipe(
  timeSec: number,
  fromSec: number,
  line: Pick<VoxManuscriptLine, 'wipeFrom' | 'wipeTo'>,
  wipeTiming: 'relative' | 'absolute' = 'relative',
): number {
  return resolveWipeProgress(timeSec, fromSec, line.wipeFrom, line.wipeTo, wipeTiming);
}

/**
 * Full-page VOX archival manuscript quote with sequential yellow multiply highlighter wipes.
 * - `from` and `to` are ALWAYS global composition seconds.
 * - `lines[].wipeFrom` / `wipeTo` are relative seconds after `from` by default, OR global composition
 *   seconds when `wipeTiming="absolute"` is passed.
 * - Remember to pass this window to `<VoxCaptions hideRanges={[...]} />` so subtitles do not duplicate the quote.
 */
export const VoxManuscriptOverlay: React.FC<{
  /** Global composition start time in seconds. */
  from: number;
  /** Global composition end time in seconds. */
  to: number;
  env: number;
  speaker: string;
  lines: readonly VoxManuscriptLine[];
  /** Unit origin for `lines[].wipeFrom` / `wipeTo`: `'relative'` (default, seconds after `from`) or `'absolute'` (global seconds). */
  wipeTiming?: 'relative' | 'absolute';
  rtl?: boolean;
}> = ({from, to, env, speaker, lines, wipeTiming = 'relative', rtl = true}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  if (env <= 0.01) return null;

  const globalTime = frame / fps;
  const t = globalTime - from;
  const dur = Math.max(0.5, to - from);
  const scale = 0.96 + 0.04 * env + 0.045 * voxReveal(t, 0, dur);
  const isPortrait = height > 1200;

  if (
    wipeTiming === 'relative' &&
    from > 5 &&
    lines.some((line) => line.wipeFrom >= dur && line.wipeFrom >= from)
  ) {
    console.warn(
      `[VoxManuscriptOverlay] Line wipeFrom (>= ${from}s) exceeds overlay duration (${dur.toFixed(2)}s) while wipeTiming="relative". ` +
        `Pass wipeTiming="absolute" for global seconds, or subtract from=${from}s for relative offsets.`,
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: isPortrait ? 390 : 120,
        left: isPortrait ? 64 : 220,
        right: isPortrait ? 64 : 220,
        height: isPortrait ? 980 : 840,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 22,
        opacity: env,
      }}
    >
      <VoxPaperSheet
        style={{
          width: '100%',
          height: '100%',
          transform: `scale(${scale}) rotate(-1.1deg) translateY(${(1 - env) * 32}px)`,
          borderRadius: 4,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            padding: '56px 48px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 26,
              border: '2px solid rgba(120, 92, 58, 0.34)',
              pointerEvents: 'none',
            }}
          />
          <VoxTornBanner bg="#9e2f21" color="#fff3d9" fontSize={isPortrait ? 40 : 34} rotate={0} rtl={rtl} style={{marginBottom: 30}}>
            {speaker}
          </VoxTornBanner>

          {lines.map((line, i) => {
            const wipe = resolveManuscriptWipe(globalTime, from, line, wipeTiming);
            return (
              <div key={i} style={{position: 'relative', display: 'inline-block', padding: '2px 20px 10px', margin: '12px 0'}}>
                <div
                  style={{
                    position: 'absolute',
                    inset: '16% 0 12% 0',
                    background: '#f2d03b',
                    transformOrigin: rtl ? '100% 50%' : '0% 50%',
                    transform: `scaleX(${wipe})`,
                    mixBlendMode: 'multiply',
                  }}
                />
                {rtl ? (
                  <ArabicText face="amiri" style={{position: 'relative', fontSize: isPortrait ? 66 : 54, fontWeight: 700, color: '#1a1410', lineHeight: 1.52}}>
                    {line.text}
                  </ArabicText>
                ) : (
                  <div style={{position: 'relative', fontSize: isPortrait ? 58 : 48, fontWeight: 700, color: '#1a1410', lineHeight: 1.4, fontFamily: 'DejaVu Serif, Georgia, serif'}}>
                    {line.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </VoxPaperSheet>
    </div>
  );
};

/** VOX two-bar comparison chart with multiply bars on archival parchment. */
export const VoxBarChartOverlay: React.FC<{
  from: number;
  env: number;
  title: string;
  bars: [
    {label: string; value: number; color?: string; borderColor?: string},
    {label: string; value: number; color?: string; borderColor?: string},
  ];
  arabicDigits?: boolean;
}> = ({from, env, title, bars, arabicDigits = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (env <= 0.01) return null;

  const t = frame / fps - from;
  const maxVal = Math.max(bars[0].value, bars[1].value, 1);
  const p1 = voxReveal(t, 0.15, 0.85);
  const p2 = voxReveal(t, 0.6, 2.1);
  const maxBarH = 420;
  const h1 = Math.round((bars[0].value / maxVal) * maxBarH * p1);
  const h2 = Math.round((bars[1].value / maxVal) * maxBarH * p2);
  const fmt = (n: number) => (arabicDigits ? toArabicDigits(Math.round(n)) : String(Math.round(n)));

  return (
    <div
      style={{
        position: 'absolute',
        top: 245,
        left: 64,
        right: 64,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
        zIndex: 20,
        opacity: env,
        transform: `translateY(${(1 - env) * 28}px) scale(${0.95 + 0.05 * env})`,
      }}
    >
      <VoxTornBanner fontSize={54} rotate={-0.7}>
        {title}
      </VoxTornBanner>

      <VoxPaperSheet style={{width: '100%', height: 730, borderRadius: 4, transform: 'rotate(0.5deg)'}}>
        <div style={{position: 'relative', width: '100%', height: '100%'}}>
          <svg width="100%" height="630" viewBox="0 0 946 630" style={{position: 'absolute', inset: 0}}>
            {[110, 250, 390].map((y) => (
              <line key={y} x1="90" y1={y} x2="856" y2={y} stroke="#4e3d2f" strokeOpacity="0.22" strokeWidth="2" strokeDasharray="8 8" />
            ))}
            <path d="M 90 70 V 555 H 856" fill="none" stroke="#221914" strokeWidth="6" strokeLinecap="square" />
          </svg>

          <div style={{position: 'absolute', right: 145, bottom: 175, width: 220, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <ArabicText face="amiri" style={{fontSize: 64, fontWeight: 700, color: '#9e2f21', marginBottom: 4, opacity: p1}}>
              {fmt(bars[0].value * p1)}
            </ArabicText>
            <div
              style={{
                width: 195,
                height: Math.max(8, h1),
                background: bars[0].color ?? '#c44b40',
                opacity: 0.85,
                mixBlendMode: 'multiply',
                borderTop: `5px solid ${bars[0].borderColor ?? '#7d221b'}`,
              }}
            />
          </div>

          <div style={{position: 'absolute', left: 155, bottom: 175, width: 240, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <ArabicText face="amiri" style={{fontSize: 78, fontWeight: 700, color: '#1d1612', marginBottom: 2, opacity: p2}}>
              {fmt(bars[1].value * p2)}
            </ArabicText>
            <div
              style={{
                width: 215,
                height: Math.max(8, h2),
                background: bars[1].color ?? '#e5b22b',
                opacity: 0.88,
                mixBlendMode: 'multiply',
                borderTop: `6px solid ${bars[1].borderColor ?? '#8a5e08'}`,
              }}
            />
          </div>

          <ArabicText face="amiri" style={{position: 'absolute', right: 120, bottom: 92, width: 270, textAlign: 'center', fontSize: 38, fontWeight: 700, color: '#221813'}}>
            {bars[0].label}
          </ArabicText>
          <ArabicText face="amiri" style={{position: 'absolute', left: 130, bottom: 92, width: 290, textAlign: 'center', fontSize: 38, fontWeight: 700, color: '#221813'}}>
            {bars[1].label}
          </ArabicText>
        </div>
      </VoxPaperSheet>
    </div>
  );
};

/** Torn-paper VOX top channel badge. */
export const VoxChannelBadge: React.FC<{
  label: string;
  opacity?: number;
  top?: number;
}> = ({label, opacity = 1, top = 102}) => {
  if (opacity <= 0.01) return null;
  return (
    <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 25, opacity}}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          direction: 'rtl',
          background: '#f5e9cc',
          padding: '4px 26px 8px',
          clipPath: VOX_TORN_CLIP,
          transform: 'rotate(-0.6deg)',
          filter: 'drop-shadow(4px 6px 0 rgba(25, 15, 10, 0.55))',
        }}
      >
        <span
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#9e2f21',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width={10} height={12} viewBox="0 0 13 15" fill="none">
            <path d="M2 1.5L11.5 7.5L2 13.5V1.5Z" fill="#fff3d9" />
          </svg>
        </span>
        <ArabicText face="amiri" style={{color: '#181716', fontSize: 34, fontWeight: 700, lineHeight: 1.35}}>
          {label}
        </ArabicText>
      </div>
    </div>
  );
};
