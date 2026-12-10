import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicText} from './ArabicText';

export type MushafWord = {
  position: number;
  codeV2: string;
  textUthmani: string;
  lineNumber: number;
  pageNumber: number;
  isEnd?: boolean;
  start: number;
  end: number;
};

export type MushafLine = {
  lineNumber: number;
  words: MushafWord[];
};

export type MushafAyahData = {
  ref: string;
  surah: number;
  ayah: number;
  surahNameAr: string;
  surahNameEn?: string;
  pageNumber: number;
  fontFamily: string;
  fontFile: string;
  qari: string;
  qariName?: string;
  qariNameAr: string;
  durationSec: number;
  lines: MushafLine[];
};

const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

const loadedFonts = new Set<string>();

function useQcfPageFont(fontFamily: string, fontFile: string): boolean {
  const [ready, setReady] = useState(() => loadedFonts.has(fontFamily));

  useEffect(() => {
    if (loadedFonts.has(fontFamily)) {
      setReady(true);
      return;
    }
    const handle = delayRender(`Load QCF Mushaf font ${fontFamily}`);
    const face = new FontFace(fontFamily, `url(${staticFile(fontFile)}) format('woff2')`);
    face
      .load()
      .then((loaded) => {
        (document.fonts as unknown as {add: (font: FontFace) => void}).add(loaded);
        loadedFonts.add(fontFamily);
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error(`Failed to load QCF font ${fontFile}`, err);
        continueRender(handle);
      });
  }, [fontFamily, fontFile]);

  return ready;
}

/**
 * Authentic Madani Mushaf book-page excerpt with real King Fahd Complex (QCF V2) calligraphy
 * and millisecond-accurate word-by-word recitation highlighting.
 * ZERO AI-written Quran text: 100% driven by Quran.com API v4 glyphs & timings.
 */
export const VoxMushafExcerpt: React.FC<{
  data: MushafAyahData;
  /** Offset in seconds when the Qari audio starts inside this composition (default: 0). */
  audioStartSec?: number;
  /** Font size for QCF V2 Mushaf glyphs (auto-scaled if omitted). */
  glyphFontSize?: number;
}> = ({data, audioStartSec = 0, glyphFontSize}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const isLandscape = width > height;
  const ready = useQcfPageFont(data.fontFamily, data.fontFile);

  const timeSec = frame / fps;
  const localTime = timeSec - audioStartSec;
  const slowZoom = interpolate(frame, [0, durationInFrames], [1.0, 1.032], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cardEnter = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const maxWordsInAnyLine = Math.max(1, ...data.lines.map((l) => l.words.length));
  const resolvedGlyphSize =
    glyphFontSize ??
    (isLandscape
      ? maxWordsInAnyLine >= 9
        ? 58
        : maxWordsInAnyLine >= 7
          ? 68
          : 86
      : maxWordsInAnyLine >= 9
        ? 50
        : maxWordsInAnyLine >= 7
          ? 56
          : 64);

  if (!ready) return null;

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 50% 42%, #2b2119 0%, #15100c 72%, #0c0907 100%)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: isLandscape ? '64px 210px 72px' : '150px 56px 190px',
      }}
    >
      {/* Physical Mushaf page card with book-spine depth & archival paper */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transform: `scale(${slowZoom})`,
          opacity: cardEnter,
          borderRadius: 16,
          overflow: 'hidden',
          background: `radial-gradient(ellipse at 50% 45%, #fbf3df 0%, #f1e1be 68%, #e1ca9c 100%)`,
          boxShadow:
            '0 32px 80px rgba(0, 0, 0, 0.72), inset -26px 0 38px rgba(74, 48, 22, 0.16), inset 10px 0 24px rgba(74, 48, 22, 0.08)',
        }}
      >
        {/* Subtle aged paper fiber texture */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${staticFile('textures/paper-vintage.jpg')})`,
            backgroundSize: 'cover',
            opacity: 0.24,
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
          }}
        />

        {/* Classic double ornamental Mushaf border */}
        <div
          style={{
            position: 'absolute',
            inset: 28,
            border: '3px solid #966f3b',
            borderRadius: 10,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 38,
            border: '1.5px solid rgba(150, 111, 59, 0.55)',
            borderRadius: 6,
            pointerEvents: 'none',
          }}
        />

        {/* Top Mushaf running header: Surah name (right) & Page/Ayah (left) */}
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            top: 66,
            left: 74,
            right: 74,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 22,
            borderBottom: '1.5px solid rgba(150, 111, 59, 0.45)',
          }}
        >
          <ArabicText
            face="amiri"
            style={{
              fontSize: 48,
              fontWeight: 700,
              color: '#3b2615',
            }}
          >
            {data.surahNameAr}
          </ArabicText>
          <ArabicText
            face="plex"
            style={{
              fontSize: 32,
              fontWeight: 600,
              color: '#6b4c28',
            }}
          >
            {`صَـفْحَةُ ${toArabicDigits(data.pageNumber)}  •  الْآيَةُ ${toArabicDigits(data.ayah)}`}
          </ArabicText>
        </div>

        {/* Exact Madani Mushaf lines rendered in official King Fahd Complex QCF V2 font */}
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            top: 205,
            bottom: 200,
            left: 64,
            right: 64,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 44,
          }}
        >
          {data.lines.map((line) => (
            <div
              key={line.lineNumber}
              style={{
                display: 'flex',
                flexDirection: 'row',
                flexWrap: 'nowrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 3,
                padding: '6px 6px',
                borderBottom: '1px dashed rgba(150, 111, 59, 0.16)',
              }}
            >
              {line.words.map((w) => {
                const isActive = !w.isEnd && localTime >= w.start && localTime <= w.end;
                const isPast = !w.isEnd && localTime > w.end;
                const isVerseEndGlow = w.isEnd && localTime >= data.durationSec - 0.6;
                const activeScale = isActive
                  ? interpolate(localTime - w.start, [0, 0.08], [1.0, 1.06], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    })
                  : 1;

                return (
                  <span
                    key={w.position}
                    style={{
                      fontFamily: `'${data.fontFamily}', serif`,
                      fontSize: resolvedGlyphSize,
                      lineHeight: 1.85,
                      color: w.isEnd
                        ? '#8c5e24'
                        : isActive
                          ? '#120a04'
                          : isPast
                            ? '#2e1f13'
                            : '#3a2a1d',
                      backgroundColor: isActive
                        ? 'rgba(232, 184, 62, 0.62)'
                        : isPast
                          ? 'rgba(232, 184, 62, 0.17)'
                          : isVerseEndGlow
                            ? 'rgba(232, 184, 62, 0.28)'
                            : 'transparent',
                      borderRadius: 8,
                      padding: '0 3px',
                      transform: `scale(${activeScale})`,
                      display: 'inline-block',
                      boxShadow: isActive ? '0 3px 14px rgba(196, 138, 28, 0.35)' : 'none',
                    }}
                  >
                    {w.codeV2}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Qari attribution & Mushaf page footer */}
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            bottom: 62,
            left: 74,
            right: 74,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 20,
            borderTop: '1.5px solid rgba(150, 111, 59, 0.45)',
          }}
        >
          <ArabicText
            face="plex"
            style={{
              fontSize: 30,
              fontWeight: 600,
              color: '#5a3e21',
            }}
          >
            {`تِلَاوَةُ الشَّيْخِ ${data.qariNameAr}`}
          </ArabicText>
          <ArabicText
            face="plex"
            style={{
              fontSize: 26,
              color: '#7e5c34',
            }}
          >
            مُصْحَفُ الْمَدِينَةِ النَّبَوِيَّةِ
          </ArabicText>
        </div>
      </div>
    </AbsoluteFill>
  );
};
