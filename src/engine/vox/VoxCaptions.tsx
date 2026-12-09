import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText, type ArabicFont} from './ArabicText';

export const VOX_TORN_CLIP =
  'polygon(1% 4%, 24% 1%, 55% 3%, 81% 0%, 99% 4%, 100% 96%, 75% 100%, 45% 97%, 20% 100%, 0% 95%)';

export type VoxCaptionWord = {
  text: string;
  start: number;
  end: number;
};

export type VoxCaptionCue = {
  start: number;
  end: number;
  dramatic?: boolean;
  /** True when this cue comes from a Quran API recitation segment (dignified styling, zero comic wobble). */
  isQuran?: boolean;
  quranRef?: string;
  surahNameAr?: string;
  words: VoxCaptionWord[];
};

export type TimeWindow = {
  from: number;
  to: number;
};

function findCurrentCue(cues: readonly VoxCaptionCue[], time: number): VoxCaptionCue | null {
  let lo = 0;
  let hi = cues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start <= time) lo = mid + 1;
    else hi = mid;
  }
  const cue = cues[lo - 1];
  if (!cue || time >= cue.end + 0.06) return null;
  return cue;
}

/**
 * Unified VOX torn-paper word-by-word captions.
 * - Active spoken word enlarges with a crisp spring punch and turns VOX yellow (#efd34b).
 * - Set `dramatic: true` on a single-word cue for a crimson center-screen punch.
 * - Pass `hideRanges` (e.g. full-page highlighted manuscript windows) to avoid duplicate text.
 */
export const VoxCaptions: React.FC<{
  cues: readonly VoxCaptionCue[];
  hideRanges?: readonly TimeWindow[];
  face?: ArabicFont;
  top?: number;
  dramaticTop?: number;
  fontSize?: number;
  dramaticFontSize?: number;
  rtl?: boolean;
  /** Enable VOX PRO v2 real SVG #tornFibre frayed edges + 12fps active-word stop-motion wobble (requires <VoxProStage /> or <CollageFilters />). */
  tactile?: boolean;
}> = ({
  cues,
  hideRanges = [],
  face = 'amiri',
  top,
  dramaticTop,
  fontSize,
  dramaticFontSize,
  rtl = true,
  tactile = false,
}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const time = frame / fps;
  const step12 = Math.floor(frame / 2);

  if (hideRanges.some((r) => time >= r.from && time < r.to)) {
    return null;
  }

  const cue = findCurrentCue(cues, time);
  if (!cue) return null;

  const isPortrait = height > 1200;
  // VOX PRO v2 tactile Shorts default to lower-third safe zone (1460); legacy non-tactile comps keep 1265.
  const resolvedTop = top ?? (isPortrait ? (tactile ? 1460 : 1265) : 865);
  const resolvedDramaticTop = dramaticTop ?? (isPortrait ? 840 : 440);
  const resolvedSize = fontSize ?? (isPortrait ? 68 : 56);
  const resolvedDramaticSize = dramaticFontSize ?? (isPortrait ? 136 : 112);

  const dramatic = Boolean(cue.dramatic) && !cue.isQuran;
  const isQuran = Boolean(cue.isQuran);
  const enter = isQuran
    ? interpolate(time - cue.start, [0, 0.14], [0.96, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(time - cue.start, [0, 0.08, 0.18], [0.78, 1.06, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      lang={rtl ? 'ar' : undefined}
      style={{
        position: 'absolute',
        left: isPortrait ? 52 : 120,
        right: isPortrait ? 52 : 120,
        top: dramatic ? resolvedDramaticTop : resolvedTop,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 6px',
        transform: `scale(${enter})`,
        filter: 'drop-shadow(6px 8px 0 rgba(25, 15, 10, 0.58))',
        zIndex: 30,
      }}
    >
      {cue.words.map((w, i) => {
        const active = time >= w.start && time < w.end + 0.04;
        const punch = active
          ? isQuran
            ? interpolate(time - w.start, [0, 0.12], [1.0, 1.04], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : interpolate(time - w.start, [0, 0.07, 0.16], [0.95, 1.19, 1.13], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
          : 1;

        const baseRot = isQuran ? 0 : [1.2, -1.2, 0.6, -0.8][i % 4];
        const wobble = !isQuran && tactile && active ? (step12 % 2 === 0 ? -1.3 : 1.0) : 0;
        const chipStyle: React.CSSProperties = {
          display: 'inline-block',
          whiteSpace: 'nowrap',
          padding: dramatic ? '8px 54px 18px' : isQuran ? '6px 24px 12px' : tactile ? '4px 22px 10px' : '0px 18px 8px',
          background: dramatic
            ? '#9e2f21'
            : isQuran
              ? active
                ? '#e6c567'
                : '#1c1813'
              : active
                ? '#efd34b'
                : '#f5e9cc',
          color: dramatic ? '#fff3d9' : isQuran ? (active ? '#17110d' : '#f7ecd3') : '#181716',
          border: isQuran ? '2px solid rgba(230, 197, 103, 0.55)' : undefined,
          borderRadius: isQuran ? 8 : undefined,
          fontSize: dramatic ? resolvedDramaticSize : resolvedSize,
          fontWeight: 700,
          lineHeight: isQuran ? 1.42 : tactile ? 1.28 : 1.48,
          transform: `rotate(${baseRot + wobble}deg) scale(${punch})`,
          zIndex: active ? 5 : 1,
          ...(isQuran
            ? {}
            : tactile
              ? {filter: dramatic ? 'url(#tornFibre) url(#warp)' : 'url(#tornFibre)'}
              : {clipPath: VOX_TORN_CLIP}),
        };

        return rtl ? (
          <ArabicText key={i} face={face} style={chipStyle}>
            {w.text}
          </ArabicText>
        ) : (
          <div key={i} style={{...chipStyle, fontFamily: 'DejaVu Serif, Georgia, serif'}}>
            {w.text}
          </div>
        );
      })}
    </div>
  );
};
