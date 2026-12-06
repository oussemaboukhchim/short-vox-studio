import type {VoxCaptionCue, VoxCaptionWord} from './VoxCaptions';

const AR_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
const NON_WORD_RE = /[^\u0621-\u064A0-9a-zA-Z\s]+/g;

/** Strip Arabic diacritics/punctuation and normalize hamza/alif/ta-marbuta for robust phrase lookup. */
export function normalizeArabicForMatch(text: string): string {
  return text
    .replace(AR_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(NON_WORD_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Explicit unit helper: convert global seconds to nearest frame index. */
export const secToFrame = (seconds: number, fps: number): number => Math.round(seconds * fps);

/** Explicit unit helper: convert frame index to global seconds. */
export const frameToSec = (frame: number, fps: number): number => frame / fps;

/** Pure clamped cubic ease-in-out reveal progress [0..1] (mirrors voxReveal without Remotion runtime dependency). */
export function resolveWipeProgress(
  timeSec: number,
  fromSec: number,
  wipeFrom: number,
  wipeTo: number,
  wipeTiming: 'relative' | 'absolute' = 'relative',
): number {
  const clock = wipeTiming === 'absolute' ? timeSec : timeSec - fromSec;
  if (wipeTo <= wipeFrom) return clock >= wipeFrom ? 1 : 0;
  const u = Math.max(0, Math.min(1, (clock - wipeFrom) / (wipeTo - wipeFrom)));
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

/**
 * Find the spoken `[start, end]` window (in seconds) of a word or multi-word Arabic phrase
 * inside aligned `captions.json` cues, ignoring tashkil and punctuation.
 * Anchoring scene cuts, overlays, and SFX to spoken phrases keeps timings resilient across TTS re-takes.
 */
export function findCueTime(
  cues: readonly VoxCaptionCue[],
  phrase: string,
  occurrence = 0,
): {start: number; end: number} | null {
  const needleTokens = normalizeArabicForMatch(phrase).split(' ').filter(Boolean);
  if (needleTokens.length === 0) return null;

  const flatWords: Array<{norm: string; word: VoxCaptionWord}> = [];
  for (const cue of cues) {
    for (const word of cue.words) {
      const norm = normalizeArabicForMatch(word.text);
      if (norm) flatWords.push({norm, word});
    }
  }

  let seen = 0;
  for (let i = 0; i <= flatWords.length - needleTokens.length; i++) {
    let matched = true;
    for (let k = 0; k < needleTokens.length; k++) {
      if (flatWords[i + k].norm !== needleTokens[k]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      if (seen === occurrence) {
        return {
          start: flatWords[i].word.start,
          end: flatWords[i + needleTokens.length - 1].word.end,
        };
      }
      seen++;
    }
  }
  return null;
}

/**
 * Shift all caption cues starting at or after `splitAtSec` by `shiftSec` seconds
 * (e.g., when inserting a mid-roll `<ShortCta />` between Part 1 and Part 2 of a narration).
 */
export function shiftCuesAfterRange(
  cues: readonly VoxCaptionCue[],
  splitAtSec: number,
  shiftSec: number,
  omitRange?: {from: number; to: number},
): VoxCaptionCue[] {
  const round3 = (v: number) => Number(v.toFixed(3));
  return cues
    .filter((cue) => !omitRange || cue.end <= omitRange.from || cue.start >= omitRange.to)
    .map((cue) =>
      cue.start >= splitAtSec
        ? {
            ...cue,
            start: round3(cue.start + shiftSec),
            end: round3(cue.end + shiftSec),
            words: cue.words.map((w) => ({
              ...w,
              start: round3(w.start + shiftSec),
              end: round3(w.end + shiftSec),
            })),
          }
        : cue,
    );
}
