import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findCueTime,
  frameToSec,
  getQuranVerseLines,
  normalizeArabicForMatch,
  quranMuteFrames,
  resolveWipeProgress,
  secToFrame,
  shiftCuesAfterRange,
} from '../src/engine/vox/timing.ts';

const sampleCues = [
  {
    start: 1.0,
    end: 3.2,
    words: [
      {text: 'فَقَالَ', start: 1.0, end: 1.5},
      {text: 'رَسُولُ', start: 1.5, end: 2.1},
      {text: 'اللَّهِ:', start: 2.1, end: 2.7},
      {text: '«صَدَقَ', start: 2.7, end: 3.0},
      {text: 'سَلْمَانُ».', start: 3.0, end: 3.2},
    ],
  },
  {
    start: 10.0,
    end: 12.0,
    words: [
      {text: 'وَعَادَ', start: 10.0, end: 11.0},
      {text: 'إِلَى', start: 11.0, end: 11.5},
      {text: 'غِفَارٍ.', start: 11.5, end: 12.0},
    ],
  },
];

test('normalizeArabicForMatch strips diacritics and normalizes hamza/alif/ta-marbuta', () => {
  assert.equal(normalizeArabicForMatch('إِلَى غِفَارٍ، وَأَنَّهُ صَدَقَ!'), 'الي غفار وانه صدق');
});

test('findCueTime locates multi-word Arabic phrase ignoring tashkil and punctuation', () => {
  const hit = findCueTime(sampleCues, 'صدق سلمان');
  assert.deepEqual(hit, {start: 2.7, end: 3.2});
  assert.equal(findCueTime(sampleCues, 'كلمة غير موجودة'), null);
});

test('secToFrame and frameToSec convert accurately', () => {
  assert.equal(secToFrame(1.5, 30), 45);
  assert.equal(frameToSec(45, 30), 1.5);
});

test('shiftCuesAfterRange shifts post-CTA cues and omits replaced range', () => {
  const shifted = shiftCuesAfterRange(sampleCues, 10.0, 2.5, {from: 4.0, to: 9.0});
  assert.equal(shifted.length, 2);
  assert.equal(shifted[0].start, 1.0);
  assert.equal(shifted[1].start, 12.5);
  assert.equal(shifted[1].words[2].end, 14.5);
});

test('resolveWipeProgress handles both relative and absolute manuscript timing (Sol incident regression)', () => {
  // At global time 45.0s for an overlay starting at 43.56s:
  // Relative offsets 0.5..2.5 -> clock=1.44 -> partially wiped (~0.47)
  const rel = resolveWipeProgress(45.0, 43.56, 0.5, 2.5, 'relative');
  assert.ok(rel > 0.3 && rel < 0.7, `expected mid-wipe, got ${rel}`);
  // Passing global 44.1..46.1 under relative mode stays invisible (0)!
  assert.equal(resolveWipeProgress(45.0, 43.56, 44.1, 46.1, 'relative'), 0);
  // Passing global 44.1..46.1 under explicit absolute mode wipes cleanly!
  const abs = resolveWipeProgress(45.0, 43.56, 44.1, 46.1, 'absolute');
  assert.ok(abs > 0.3 && abs < 0.7, `expected mid-wipe in absolute mode, got ${abs}`);
});

test('quranMuteFrames converts quranRanges into padded frame mute windows for <Bgm mute={...} />', () => {
  const frames = quranMuteFrames(
    [
      {
        ref: '31:15',
        surah: 31,
        ayahStart: 15,
        ayahEnd: 15,
        start: 10.45,
        end: 14.45,
        muteFrom: 10.0,
        muteTo: 15.05,
      },
    ],
    30,
    0.05,
  );
  assert.deepEqual(frames, [{from: 299, to: 453}]);
  assert.deepEqual(quranMuteFrames(undefined, 30), []);
});

test('getQuranVerseLines builds timed lines exclusively from API-synced captions cues', () => {
  const qRange = {
    ref: '31:15',
    surah: 31,
    ayahStart: 15,
    ayahEnd: 15,
    start: 10.0,
    end: 16.0,
    textUthmani: 'وَإِن جَٰهَدَاكَ ۖ وَصَاحِبْهُمَا',
  };
  const cues = [
    {
      start: 10.0,
      end: 12.5,
      isQuran: true,
      quranRef: '31:15',
      words: [
        {text: '﴿وَإِن', start: 10.0, end: 11.0},
        {text: 'جَٰهَدَاكَ', start: 11.0, end: 12.2},
        {text: 'ۖ', start: 12.2, end: 12.5},
      ],
    },
    {
      start: 12.5,
      end: 15.8,
      isQuran: true,
      quranRef: '31:15',
      words: [{text: 'وَصَاحِبْهُمَا﴾', start: 12.5, end: 15.8}],
    },
  ];
  const lines = getQuranVerseLines(cues, qRange, 6);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].text, '﴿وَإِن جَٰهَدَاكَ ۖ');
  assert.equal(lines[1].text, 'وَصَاحِبْهُمَا﴾');
  assert.equal(lines[0].start, 10.0);
  assert.equal(lines[1].end, 15.8);
});
