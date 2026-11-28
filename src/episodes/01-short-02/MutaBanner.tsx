import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import capData from './captions.json';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {
  ArabicText,
  Bgm,
  CutCamera,
  GoldenDustMotes,
  InkBlackout,
  POP,
  SfxTrack,
  SlantedSheet,
  TileMosaic,
  VoxCaptions,
  VoxHandDrawnArrow,
  VoxHandDrawnCircle,
  VoxProStage,
  VoxProStrip,
  VoxStickerProp,
  VoxThreeStage,
  WhipBoard,
  table,
  voxReveal,
  type VoxCaptionCue,
} from '../../engine';

export const MUTA_FPS = 30;
const CTA_START_FRAME = 1470; // 49.00s — exact pause right after Thabit's oath ("لَكَ!")
const CTA_DUR_FRAMES = shortCtaDurationInFrames(false); // 300 frames (10.00s full mid-roll ShortCta)
const PART2_START_FRAME = CTA_START_FRAME + CTA_DUR_FRAMES; // 1770 (59.00s)
const PART2_WAV_START_S = 56.82; // 56.82s in narration-master.wav ("أَجْمَعَ الْمُسْلِمُونَ...")
const PART2_SHIFT_S = PART2_START_FRAME / MUTA_FPS - PART2_WAV_START_S; // +2.18s
export const MUTA_FRAMES = 2712; // 90.40s @ 30fps (exact match for Part 1 + 10s ShortCta + Part 2)

const sec = (s: number) => Math.round(s * MUTA_FPS);
const shot = (n: number) => `01-short-02/shots/shot-${String(n).padStart(2, '0')}.jpg`;
const prop = (name: string) => `01-short-02/props/${name}`;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ── ACT 1A (0.00s -> 9.40s): Rule-Compliant Mu'ta Refusal Hook + #pencil Shield Wall + #crayon Refusal Arrow ── */
const Act1ARefusalHook: React.FC = () => {
  const frame = useCurrentFrame(); // 0..282
  const step12 = Math.floor(frame / 2.5);
  const shieldCircle = interpolate(step12, [18, 30], [0, 1], clamp); // ~1.5s..2.5s
  const refusalArrow = interpolate(step12, [54, 68], [0, 1], clamp); // ~4.5s..5.7s
  const duoFlash = frame >= sec(7.25) && frame < sec(7.75); // "فَتَرْفُضَ أَخْذَهُ!"
  const shake1 = frame >= sec(2.2) && frame < sec(2.5) ? Math.sin(frame * 3.8) * 10 : 0;
  const shake2 = frame >= sec(7.25) && frame < sec(7.75) ? Math.sin(frame * 4.4) * 15 : 0;
  const tiltY = interpolate(frame, [0, 282], [-1.8, 1.0], clamp);

  return (
    <CutCamera t={frame} dur={282} fromScale={1.18} fromX={2.5} settleFrames={15} push>
      <AbsoluteFill style={{background: '#120b07', perspective: 1400, overflow: 'hidden'}}>
        <AbsoluteFill
          style={{
            transform: `translateX(${shake1 + shake2}px) rotateY(${tiltY}deg) scale(${interpolate(frame, [0, 282], [1.03, 1.14])})`,
          }}
        >
          <Img
            src={staticFile(shot(1))}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: duoFlash ? 'url(#duoRed) contrast(1.22)' : 'contrast(1.06) saturate(1.06)',
            }}
          />
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(180deg, rgba(16,10,5,0.20) 0%, transparent 18%, transparent 72%, rgba(10,6,3,0.74) 100%)',
            }}
          />
        </AbsoluteFill>

        <GoldenDustMotes />

        {/* Strictly over the Byzantine bronze shields on the left — zero overlap with Khalid's face */}
        <VoxHandDrawnCircle
          cx={235}
          cy={735}
          rx={205}
          ry={102}
          progress={shieldCircle}
          color="#d6281c"
          strokeWidth={11}
          width={1080}
          height={1920}
        />

        {/* Golden crayon arrow pointing directly to the offered banner & Khalid's open refusing palm */}
        <VoxHandDrawnArrow
          d="M 220 1320 Q 345 1175 565 1120 M 520 1094 L 570 1120 L 530 1158"
          progress={refusalArrow}
          color="#efd34b"
          strokeWidth={10}
          width={1080}
          height={1920}
        />

        {/* Top Safe-Zone Strips (inside clean top pale sky, right margin clear of Shorts UI) */}
        <div
          style={{
            position: 'absolute',
            top: 112,
            left: 56,
            right: 128,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 16,
            zIndex: 25,
          }}
        >
          <VoxProStrip bg="#efd34b" color="#17110d" fontSize={44} rotate={1.2} enterFrame={5} padding="14px 36px 18px">
            غَزْوَةُ مُؤْتَةَ — أَرْضُ الشَّامِ
          </VoxProStrip>
          <VoxProStrip
            bg="#b82518"
            color="#fff4dc"
            fontSize={52}
            rotate={-1.8}
            enterFrame={sec(2.2)}
            entrance="stamp"
            boil
            padding="16px 40px 20px"
          >
            ٢٠٠,٠٠٠ مُقَاتِلٍ!
          </VoxProStrip>
        </div>

        {/* #stickerTorn Banner prop pops on the top-left when "فَيُرْفَعَ اللِّوَاءُ" hits */}
        {frame >= sec(4.8) && (
          <div style={{position: 'absolute', left: 52, top: 270, zIndex: 24}}>
            <VoxStickerProp src={prop('banner.png')} height={210} enterFrame={sec(4.8)} entrance="pop" baseRotate={-7} />
          </div>
        )}
      </AbsoluteFill>
    </CutCamera>
  );
};

/* ── ACT 1B (9.40s -> 14.90s): 3D-Tilted Archival Desk — Immediate Clear Sahabi Identity ── */
const Act1BSahabiIdentityDesk: React.FC = () => {
  const frame = useCurrentFrame(); // 0..165
  const step12 = Math.floor(frame / 2.5);
  const photoScale = table(POP, step12 - 2);
  const hlProg = interpolate(step12, [18, 34], [0, 1], clamp); // 11.5s ("إِنَّهُ خَالِدُ بْنُ الْوَلِيدِ")
  const underProg = interpolate(step12, [30, 44], [0, 1], clamp);

  return (
    <AbsoluteFill style={{background: '#21160e', perspective: 1350, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transform: `rotateX(${interpolate(frame, [0, 165], [10, 3], clamp)}deg) rotateY(${interpolate(frame, [0, 165], [-4, 2.5], clamp)}deg) scale(${interpolate(frame, [0, 165], [1.05, 1.12], clamp)})`,
          transformOrigin: '50% 45%',
          background: '#efe2c4',
        }}
      >
        <Img
          src={staticFile('textures/paper-vintage.jpg')}
          style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.48, mixBlendMode: 'multiply'}}
        />
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: 0.22}}>
          <defs>
            <pattern id="muta-desk-dots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="9" cy="9" r="1.9" fill="#6e5332" />
            </pattern>
          </defs>
          <rect width={1080} height={1920} fill="url(#muta-desk-dots)" />
        </svg>

        {/* Taped Polaroid Portrait of Khalid (upper center) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            width: 570,
            marginLeft: -285,
            background: '#faf2df',
            padding: '20px 20px 38px',
            transform: `rotate(${step12 % 2 === 0 ? -2.4 : -1.9}deg) scale(${photoScale})`,
            filter: 'url(#tornFibre) drop-shadow(18px 24px 26px rgba(20,10,4,0.44))',
          }}
        >
          <Img src={staticFile(shot(1))} style={{width: '100%', height: 590, objectFit: 'cover', objectPosition: '50% 34%'}} />
          <ArabicText face="plex" style={{fontSize: 28, fontWeight: 600, color: '#6b2218', textAlign: 'center', marginTop: 12}}>
            الصَّحَابِيُّ الْجَلِيلُ — رَضِيَ اللَّهُ عَنْهُ
          </ArabicText>
        </div>

        {/* #stickerTorn Engraved Damascus Sword Prop floating beside Polaroid */}
        <div style={{position: 'absolute', left: 56, top: 615, zIndex: 20}}>
          <VoxStickerProp src={prop('sword.png')} height={260} enterFrame={sec(2.0)} entrance="stamp" baseRotate={-12} />
        </div>

        {/* Name Highlight Block (middle-lower above caption zone) */}
        <div
          style={{
            position: 'absolute',
            top: 890,
            left: 60,
            right: 60,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            zIndex: 22,
          }}
        >
          <div style={{position: 'relative', display: 'inline-block', padding: '6px 26px', transform: 'rotate(1.1deg)'}}>
            <div
              style={{
                position: 'absolute',
                inset: '14% -8px 8% -8px',
                background: '#efd34b',
                transformOrigin: '100% 50%',
                transform: `scaleX(${hlProg})`,
                mixBlendMode: 'multiply',
                filter: 'url(#markerEdge)',
              }}
            />
            <ArabicText face="amiri" style={{position: 'relative', fontSize: 96, fontWeight: 700, color: '#17110d', lineHeight: 1.25}}>
              خَالِدُ بْنُ الْوَلِيدِ
            </ArabicText>
            <svg width={640} height={38} style={{position: 'absolute', left: 0, bottom: -18, overflow: 'visible'}}>
              <path
                d="M 620 10 Q 320 2 18 16 M 595 24 Q 300 16 40 28"
                fill="none"
                stroke="#c82b1c"
                strokeWidth={8}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - underProg)}
                style={{filter: 'url(#pencil)'}}
              />
            </svg>
          </div>

          <VoxProStrip bg="#9e2f21" color="#fff4dc" fontSize={44} rotate={-1.0} enterFrame={sec(3.6)} entrance="pop" padding="14px 40px 18px">
            رَضِيَ اللَّهُ عَنْهُ
          </VoxProStrip>
        </div>
      </AbsoluteFill>

      {frame < 15 && <SlantedSheet frame={frame} start={0} color="#f5e9cc" />}
      <InkBlackout frame={frame} start={148} dur={14} color="#0c0805" />
    </AbsoluteFill>
  );
};

/* ── ACT 2A (14.90s -> 21.90s): TileMosaic -> Khalid Riding Modestly as a Regular Soldier ── */
const Act2ARegularSoldier: React.FC = () => {
  const frame = useCurrentFrame(); // 0..210
  return (
    <TileMosaic frame={frame} start={0} dur={10} cols={6} rows={10} seed="soldier-mosaic">
      <AbsoluteFill style={{background: '#120b06', overflow: 'hidden'}}>
        <Img
          src={staticFile(shot(2))}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${interpolate(frame, [0, 210], [1.04, 1.15])})`,
          }}
        />
        <AbsoluteFill
          style={{background: 'linear-gradient(180deg, rgba(14,8,4,0.34) 0%, transparent 25%, transparent 72%, rgba(10,5,2,0.82) 100%)'}}
        />
        <div style={{position: 'absolute', top: 120, right: 110, zIndex: 22}}>
          <VoxProStrip bg="#f5ecd7" color="#17110d" fontSize={44} rotate={1.4} enterFrame={sec(2.0)} padding="14px 36px 18px">
            جُنْدِيٌّ عَادِيٌّ فِي الصُّفُوفِ
          </VoxProStrip>
        </div>
        <div style={{position: 'absolute', left: 54, top: 270, zIndex: 22}}>
          <VoxStickerProp src={prop('shield.png')} height={185} enterFrame={sec(2.4)} entrance="pop" baseRotate={-6} />
        </div>
      </AbsoluteFill>
    </TileMosaic>
  );
};

/* ── ACT 2B (21.90s -> 28.40s): WhipBoard -> Solitary Twilight Banner + Bespoke 3 Fallen Martyrs Ledger ── */
const Act2BFallenCommanders: React.FC = () => {
  const frame = useCurrentFrame(); // 0..195
  const {fps} = useVideoConfig();
  const t = frame / fps; // local from 21.90s
  const step12 = Math.floor(frame / 2.5);

  const martyrs = [
    {num: '١', name: 'زَيْدُ بْنُ حَارِثَةَ', at: 0.2}, // 22.1s
    {num: '٢', name: 'جَعْفَرُ بْنُ أَبِي طَالِبٍ', at: 1.8}, // 23.7s
    {num: '٣', name: 'عَبْدُ اللَّهِ بْنُ رَوَاحَةَ', at: 3.3}, // 25.2s
  ];

  return (
    <WhipBoard step={step12} steps={78} dirIn={1} dirOut={-1}>
      <AbsoluteFill style={{background: '#120b06', overflow: 'hidden'}}>
        <Img
          src={staticFile(shot(3))}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${interpolate(frame, [0, 195], [1.03, 1.14])})`,
            filter: 'contrast(1.08) brightness(0.92)',
          }}
        />
        <AbsoluteFill
          style={{background: 'linear-gradient(180deg, rgba(16,8,4,0.44) 0%, rgba(14,8,4,0.16) 45%, rgba(10,5,2,0.85) 100%)'}}
        />
        <GoldenDustMotes />

        {/* Bespoke Vertical #tornFibre Martyrs Honor Chips (upper-right safe zone, zero copy-paste component!) */}
        <div
          style={{
            position: 'absolute',
            top: 118,
            left: 56,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 20,
            zIndex: 25,
          }}
        >
          <VoxProStrip bg="#9e2f21" color="#fff4dc" fontSize={38} rotate={-0.8} enterFrame={2} padding="12px 34px 16px">
            الشُّهَدَاءُ الْقَادَةُ الثَّلَاثَةُ — رَضِيَ اللَّهُ عَنْهُمْ
          </VoxProStrip>

          {martyrs.map((m, idx) => {
            const enterF = sec(m.at);
            const hl = voxReveal(t, m.at + 0.1, m.at + 0.7);
            if (frame < enterF) return null;
            const sc = table(POP, Math.floor((frame - enterF) / 2.5));
            return (
              <div
                key={m.num}
                style={{
                  transform: `scale(${sc}) rotate(${idx % 2 === 0 ? 1.1 : -1.0}deg)`,
                  filter: 'drop-shadow(8px 10px 0 rgba(14,8,4,0.68))',
                }}
              >
                <div
                  style={{
                    background: '#f5ecd7',
                    padding: '12px 32px 16px',
                    filter: 'url(#tornFibre)',
                    display: 'flex',
                    flexDirection: 'row-reverse',
                    alignItems: 'center',
                    gap: 16,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: '#9e2f21',
                      color: '#fff4dc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 26,
                      fontWeight: 700,
                    }}
                  >
                    {m.num}
                  </div>
                  <div style={{position: 'relative', display: 'inline-block', padding: '0 8px'}}>
                    <div
                      style={{
                        position: 'absolute',
                        inset: '14% -4px 8% -4px',
                        background: '#efd34b',
                        transformOrigin: '100% 50%',
                        transform: `scaleX(${hl})`,
                        mixBlendMode: 'multiply',
                        filter: 'url(#markerEdge)',
                      }}
                    />
                    <ArabicText face="amiri" style={{position: 'relative', fontSize: 44, fontWeight: 700, color: '#17110d'}}>
                      {m.name}
                    </ArabicText>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </WhipBoard>
  );
};

/* ── ACT 3 (28.40s -> 49.90s): CutCamera -> Noble Exchange (Thabit ibn Aqram <-> Khalid, +27f bridge into ShortCta) ── */
const Act3NobleExchange: React.FC = () => {
  const frame = useCurrentFrame(); // 0..645
  const thabit1 = sec(4.2); // 32.6s ("خُذِ اللِّوَاءَ يَا أَبَا سُلَيْمَانَ!")
  const khalidReply = sec(9.5); // 37.9s ("لَا آخُذُ اللِّوَاءَ، أَنْتَ أَحَقُّ بِهِ؛ لَكَ سِنٌّ وَقَدْ شَهِدْتَ بَدْراً!")
  const thabit2 = sec(15.3); // 43.7s ("خُذْهُ، فَأَنْتَ أَدْرَى بِالْقِتَالِ مِنِّي...")

  const arrow1 = interpolate(Math.floor((frame - thabit1) / 2.5), [0, 8], [0, 1], clamp);
  const arrow2 = interpolate(Math.floor((frame - khalidReply) / 2.5), [0, 8], [0, 1], clamp);

  return (
    <CutCamera t={frame} dur={645} fromScale={1.14} fromX={-2} settleFrames={14} push>
      <AbsoluteFill style={{background: '#120b06', overflow: 'hidden'}}>
        <Img
          src={staticFile(shot(4))}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${interpolate(frame, [0, 645], [1.02, 1.13])})`,
          }}
        />
        <AbsoluteFill
          style={{background: 'linear-gradient(180deg, rgba(16,9,4,0.42) 0%, transparent 28%, transparent 72%, rgba(10,5,2,0.84) 100%)'}}
        />

        {/* Thabit Speech Callout (Upper Left — above silver-bearded Thabit on left) */}
        {frame >= thabit1 && frame < thabit2 && (
          <>
            <div style={{position: 'absolute', top: 120, left: 48, zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10}}>
              <VoxProStrip bg="#9e2f21" color="#fff4dc" fontSize={30} rotate={-1.0} enterFrame={thabit1} padding="8px 26px 12px">
                ثَابِتُ بْنُ أَقْرَمَ
              </VoxProStrip>
              <VoxProStrip bg="#efd34b" color="#17110d" fontSize={44} rotate={-1.5} enterFrame={thabit1 + 4} entrance="stamp" padding="14px 36px 18px">
                «خُذِ اللِّوَاءَ يَا أَبَا سُلَيْمَانَ!»
              </VoxProStrip>
            </div>
            <VoxHandDrawnArrow
              d="M 270 305 Q 240 410 215 510 M 192 470 L 214 516 L 244 476"
              progress={arrow1}
              color="#efd34b"
              strokeWidth={8}
              width={1080}
              height={1920}
            />
          </>
        )}

        {/* Khalid Humble Refusal Callout (Upper Right — above Khalid on right) */}
        {frame >= khalidReply && frame < thabit2 && (
          <>
            <div style={{position: 'absolute', top: 345, right: 100, zIndex: 26, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10}}>
              <VoxProStrip bg="#f5ecd7" color="#17110d" fontSize={30} rotate={1.0} enterFrame={khalidReply} padding="8px 26px 12px">
                خَالِدُ بْنُ الْوَلِيدِ رَضِيَ اللَّهُ عَنْهُ
              </VoxProStrip>
              <VoxProStrip bg="#1a120d" color="#f5e9cc" fontSize={42} rotate={1.4} enterFrame={khalidReply + 4} entrance="pop" padding="14px 36px 18px">
                «أَنْتَ أَحَقُّ بِهِ.. شَهِدْتَ بَدْراً!»
              </VoxProStrip>
            </div>
            <VoxHandDrawnArrow
              d="M 790 520 Q 815 615 780 690 M 752 652 L 778 696 L 808 662"
              progress={arrow2}
              color="#f5e9cc"
              strokeWidth={8}
              width={1080}
              height={1920}
            />
          </>
        )}

        {/* Thabit Final Decisive Oath Stamp */}
        {frame >= thabit2 && (
          <div style={{position: 'absolute', top: 138, left: 48, right: 110, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, zIndex: 27}}>
            <VoxProStrip bg="#efd34b" color="#17110d" fontSize={38} rotate={-1.0} enterFrame={thabit2} padding="12px 32px 16px">
              ثَابِتُ بْنُ أَقْرَمَ:
            </VoxProStrip>
            <VoxProStrip bg="#b82518" color="#fff4dc" fontSize={46} rotate={1.2} enterFrame={thabit2 + 6} entrance="stamp" boil padding="16px 40px 20px">
              «وَوَاللَّهِ مَا أَخَذْتُهُ إِلَّا لَكَ!»
            </VoxProStrip>
          </div>
        )}
      </AbsoluteFill>
    </CutCamera>
  );
};

/* ── MID-ROLL VOX CTA (49.20s -> 56.90s): Cliffhanger Invitation (No Other Video Mentioned!) ── */
const ActMidRollCta: React.FC = () => {
  const frame = useCurrentFrame(); // 0..231
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const step12 = Math.floor(frame / 2.5);
  const pop = spring({frame: Math.max(0, frame - 6), fps, config: {damping: 14, stiffness: 155}});
  const hlProg = interpolate(step12, [18, 40], [0, 1], clamp);
  const sealPulse = 1 + Math.sin(t * 5.2) * 0.045;

  return (
    <AbsoluteFill style={{background: '#120b06', perspective: 1400, overflow: 'hidden'}}>
      <Img
        src={staticFile(shot(4))}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${1.08 + 0.06 * (t / 7.7)})`,
          filter: 'blur(13px) brightness(0.38) sepia(0.38)',
        }}
      />
      <GoldenDustMotes />

      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 64px', zIndex: 20}}>
        <div
          style={{
            width: '100%',
            padding: '54px 44px',
            background: '#f5ebd4',
            transform: `rotateX(${interpolate(frame, [0, 231], [7, 1], clamp)}deg) rotate(-0.9deg) scale(${0.92 + 0.08 * pop})`,
            filter: 'url(#tornFibre) drop-shadow(18px 26px 30px rgba(0,0,0,0.72))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 32,
          }}
        >
          <VoxProStrip bg="#efd34b" color="#17110d" fontSize={40} rotate={0.8} enterFrame={5} padding="14px 34px 18px">
            إِنْ هَزَّكَ تَوَاضُعُ الصَّحَابَةِ
          </VoxProStrip>

          <div
            style={{
              width: 270,
              height: 270,
              borderRadius: '50%',
              border: '6px dashed #efd34b',
              background: '#b82518',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transform: `scale(${sealPulse})`,
              boxShadow: '0 20px 44px rgba(0,0,0,0.48)',
            }}
          >
            <VoxStickerProp src={prop('banner.png')} height={124} enterFrame={8} entrance="pop" baseRotate={-4} wobbleDeg={0.8} />
            <ArabicText face="amiri" style={{fontSize: 40, fontWeight: 700, color: '#fff3d9'}}>
              اشْتَرِكْ فِي الْقَنَاةِ
            </ArabicText>
          </div>

          <div style={{position: 'relative', display: 'inline-block', padding: '4px 14px', textAlign: 'center'}}>
            <div
              style={{
                position: 'absolute',
                inset: '14% -6px 8% -6px',
                background: '#efd34b',
                transformOrigin: '100% 50%',
                transform: `scaleX(${hlProg})`,
                mixBlendMode: 'multiply',
                filter: 'url(#markerEdge)',
              }}
            />
            <ArabicText face="amiri" style={{position: 'relative', fontSize: 54, fontWeight: 700, color: '#17110d', lineHeight: 1.3}}>
              صَلِّ عَلَى النَّبِيِّ ﷺ فِي التَّعْلِيقَاتِ
            </ArabicText>
          </div>

          <VoxProStrip bg="#1e1510" color="#f5e9cc" fontSize={40} rotate={-0.6} enterFrame={sec(4.6)} entrance="pop" padding="14px 36px 18px">
            لِتَرَى كَيْفَ انْقَلَبَتِ الْمَعْرَكَةُ!
          </VoxProStrip>
        </div>
      </div>

      {frame < 15 && <SlantedSheet frame={frame} start={0} color="#f5e9cc" />}
      <InkBlackout frame={frame} start={215} dur={14} color="#0c0805" />
    </AbsoluteFill>
  );
};

/* ── BESPOKE THREE.JS 3D SCENE: Mu'ta Tactical Flank-Swap & Roman Wall Breach (<VoxThreeStage />) ── */
const MutaTacticalBreach3D: React.FC = () => {
  const frame = useCurrentFrame(); // 0..276 (9.2 seconds @ 30fps)
  const swapT = interpolate(frame, [10, 102], [0, 1], {easing: Easing.inOut(Easing.cubic), ...clamp});
  const breachT = interpolate(frame, [110, 232], [0, 1], {easing: Easing.inOut(Easing.cubic), ...clamp});
  const orbitT = interpolate(frame, [0, 275], [0, 1], {easing: Easing.inOut(Easing.quad), ...clamp});

  // 10 massive crimson Roman blocks forming an intimidating 2-row Byzantine wall
  const romanBlocks = [
    {id: 'r0', x: -1.85, y: 1.15, push: -0.55},
    {id: 'r1', x: -1.10, y: 1.15, push: -0.95},
    {id: 'r2', x: -0.36, y: 1.15, push: -1.35},
    {id: 'r3', x: 0.36, y: 1.15, push: 1.35},
    {id: 'r4', x: 1.10, y: 1.15, push: 0.95},
    {id: 'r5', x: 1.85, y: 1.15, push: 0.55},
    {id: 'r6', x: -1.48, y: 0.52, push: -0.90},
    {id: 'r7', x: -0.52, y: 0.52, push: -1.45},
    {id: 'r8', x: 0.52, y: 0.52, push: 1.45},
    {id: 'r9', x: 1.48, y: 0.52, push: 0.90},
  ];

  // 5 agile golden-ivory Muslim tactical blocks executing Khalid's flank swap + decisive wedge breakthrough
  const muslimUnits = [
    {id: 'm-center', x0: 0, y0: -0.95, x1: 0, y1: -0.78, x2: 0, y2: 1.72, color: '#efd34b', h: 0.36},
    {id: 'm-left', x0: -1.05, y0: -1.10, x1: 0.95, y1: -0.95, x2: 0.45, y2: 1.25, color: '#faf0d7', h: 0.28},
    {id: 'm-right', x0: 1.05, y0: -1.10, x1: -0.95, y1: -0.95, x2: -0.45, y2: 1.25, color: '#faf0d7', h: 0.28},
    {id: 'm-rear-l', x0: -0.58, y0: -1.68, x1: -0.58, y1: -0.62, x2: -0.28, y2: 0.65, color: '#e5be48', h: 0.26},
    {id: 'm-rear-r', x0: 0.58, y0: -1.68, x1: 0.58, y1: -0.62, x2: 0.28, y2: 0.65, color: '#e5be48', h: 0.26},
  ];

  const boardRotX = interpolate(orbitT, [0, 1], [-0.52, -0.78]);
  const boardRotZ = interpolate(orbitT, [0, 1], [-0.08, 0.14]);

  return (
    <>
      <ambientLight intensity={1.15} color="#fff5e0" />
      <directionalLight position={[-3.5, 5.5, 5.5]} intensity={2.1} color="#fff0cf" />
      <directionalLight position={[4, -2, 3]} intensity={0.65} color="#d98a4a" />

      <group position={[0, 0.15, 0]} rotation={[boardRotX, 0, boardRotZ]}>
        {/* 3D Extruded Topographic Desert War-Table Slab */}
        <mesh position={[0, 0, -0.18]}>
          <boxGeometry args={[5.1, 4.7, 0.24]} />
          <meshStandardMaterial color="#e0cda6" roughness={0.92} />
        </mesh>
        {/* Subtle Tactical Elevation Ridge Lines */}
        <mesh position={[0, 0.85, -0.05]}>
          <boxGeometry args={[4.6, 0.05, 0.04]} />
          <meshStandardMaterial color="#b3986d" roughness={1} />
        </mesh>
        <mesh position={[0, -0.25, -0.05]}>
          <boxGeometry args={[4.6, 0.04, 0.04]} />
          <meshStandardMaterial color="#b3986d" roughness={1} />
        </mesh>

        {/* Luminous Golden Breach Corridor Opening Through the Center */}
        {breachT > 0.02 && (
          <mesh position={[0, 0.35 + breachT * 0.45, -0.03]}>
            <boxGeometry args={[0.92 * breachT + 0.18, 2.85 * breachT, 0.05]} />
            <meshStandardMaterial color="#efd34b" emissive="#d99f1c" emissiveIntensity={0.45} roughness={0.5} />
          </mesh>
        )}

        {/* Massive Crimson Roman Shield-Wall Blocks (physically split apart during breachT!) */}
        {romanBlocks.map((r) => {
          const x = r.x + r.push * breachT;
          const rotZ = (r.push > 0 ? -0.24 : 0.24) * breachT;
          return (
            <mesh key={r.id} position={[x, r.y, 0.16]} rotation={[0, 0, rotZ]}>
              <boxGeometry args={[0.62, 0.42, 0.34]} />
              <meshStandardMaterial color="#9e2f21" roughness={0.72} metalness={0.12} />
            </mesh>
          );
        })}

        {/* Agile Golden-Ivory Muslim Units: Flank Swap (swapT) -> Wedge Breakthrough (breachT) */}
        {muslimUnits.map((u) => {
          const midX = interpolate(swapT, [0, 1], [u.x0, u.x1]);
          const midY = interpolate(swapT, [0, 1], [u.y0, u.y1]);
          const liftZ = Math.sin(swapT * Math.PI) * (u.id === 'm-left' ? 0.45 : u.id === 'm-right' ? 0.22 : 0.08);
          const x = interpolate(breachT, [0, 1], [midX, u.x2]);
          const y = interpolate(breachT, [0, 1], [midY, u.y2]);
          const z = u.h * 0.5 + liftZ + breachT * 0.08;
          return (
            <mesh key={u.id} position={[x, y, z]}>
              <boxGeometry args={[0.46, 0.36, u.h]} />
              <meshStandardMaterial color={u.color} roughness={0.55} metalness={0.22} />
            </mesh>
          );
        })}
      </group>
    </>
  );
};

/* ── ACT 4 (56.90s -> 69.60s): Heroic Command Horseback -> Bespoke Three.js 3D Tactical Breach! ── */
const Act4CommandAndThreeBreach: React.FC = () => {
  const frame = useCurrentFrame(); // 0..381
  const tableStart = sec(3.5); // 60.4s ("فَأَعَادَ خَالِدٌ رَضِيَ اللَّهُ عَنْهُ تَرْتِيبَ الصُّفُوفِ...")
  const breachLabelAt = sec(6.8); // 63.7s ("وَشَقَّ ثَغْرَةً وَاسِعَةً فِي صُفُوفِ الرُّومِ")

  return (
    <AbsoluteFill style={{background: '#160f0a', overflow: 'hidden'}}>
      {frame < tableStart ? (
        <CutCamera t={frame} dur={tableStart} fromScale={1.16} fromX={2} settleFrames={12} push>
          <Img
            src={staticFile(shot(5))}
            style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(frame, [0, tableStart], [1.03, 1.14])})`}}
          />
          <AbsoluteFill
            style={{background: 'linear-gradient(180deg, rgba(16,9,4,0.34) 0%, transparent 28%, transparent 72%, rgba(10,5,2,0.82) 100%)'}}
          />
          <div style={{position: 'absolute', top: 120, right: 110, zIndex: 24}}>
            <VoxProStrip bg="#efd34b" color="#17110d" fontSize={44} rotate={1.2} enterFrame={6} entrance="stamp" padding="14px 36px 18px">
              أَجْمَعَ الْمُسْلِمُونَ عَلَى إِمَارَتِهِ!
            </VoxProStrip>
          </div>
        </CutCamera>
      ) : (
        <AbsoluteFill style={{background: '#efe2c4', overflow: 'hidden'}}>
          <Img
            src={staticFile('textures/paper-vintage.jpg')}
            style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45, mixBlendMode: 'multiply'}}
          />
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: 0.20}}>
            <defs>
              <pattern id="tactical-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#856a46" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={1080} height={1920} fill="url(#tactical-grid)" />
          </svg>

          {/* Real 3D Three.js Topographic War-Table Canvas */}
          <Sequence from={tableStart} durationInFrames={381 - tableStart}>
            <VoxThreeStage camera={{position: [0, 0, 11.6], fov: 38}}>
              <MutaTacticalBreach3D />
            </VoxThreeStage>
          </Sequence>

          {/* 2D #tornFibre Tactical Legend & Phase Strips Layered Cleanly Above 3D Canvas */}
          <div
            style={{
              position: 'absolute',
              top: 105,
              left: 56,
              right: 110,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              zIndex: 25,
            }}
          >
            <VoxProStrip bg="#1a120d" color="#f5e9cc" fontSize={42} rotate={-0.8} enterFrame={tableStart + 6} padding="14px 36px 18px">
              خُطَّةُ خَالِدٍ التَّكْتِيكِيَّةُ — مُؤْتَةُ
            </VoxProStrip>

            {frame < breachLabelAt ? (
              <VoxProStrip bg="#efd34b" color="#17110d" fontSize={40} rotate={1.1} enterFrame={tableStart + 14} padding="14px 34px 18px">
                إِعَادَةُ تَرْتِيبِ الصُّفُوفِ وَتَبْدِيلُ الْمَيْمَنَةِ
              </VoxProStrip>
            ) : (
              <VoxProStrip bg="#b82518" color="#fff4dc" fontSize={44} rotate={-1.2} enterFrame={breachLabelAt} entrance="stamp" boil padding="16px 38px 20px">
                شَقَّ ثَغْرَةً وَأَنْقَذَ الْجَيْشَ كُلَّهُ!
              </VoxProStrip>
            )}

            {/* Crisp Mini Legend cleanly below top strips & above the 3D battle table (zero overlap with bottom captions!) */}
            <div style={{display: 'flex', justifyContent: 'center', gap: 22, marginTop: 6}}>
              <div style={{background: '#9e2f21', padding: '8px 24px 12px', filter: 'url(#tornFibre)'}}>
                <ArabicText face="plex" style={{fontSize: 25, fontWeight: 600, color: '#fff4dc'}}>
                  ■ صُفُوفُ الرُّومِ (٢٠٠,٠٠٠)
                </ArabicText>
              </div>
              <div style={{background: '#efd34b', padding: '8px 24px 12px', filter: 'url(#tornFibre)'}}>
                <ArabicText face="plex" style={{fontSize: 25, fontWeight: 600, color: '#17110d'}}>
                  ■ جَيْشُ الْمُسْلِمِينَ
                </ArabicText>
              </div>
            </div>
          </div>

          {frame < tableStart + 15 && <SlantedSheet frame={frame - tableStart} start={0} color="#f5e9cc" />}
          <InkBlackout frame={frame} start={365} dur={14} color="#0c0805" />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ── ACT 5 (69.60s -> 88.20s): Pure Medina Sunlight Prophetic Honor (ZERO people!) + Seamless Loop Back to Mu'ta ── */
const Act5PropheticClimaxAndLoop: React.FC = () => {
  const frame = useCurrentFrame(); // 0..558
  const {fps} = useVideoConfig();
  const t = frame / fps; // local from 69.60s
  const hadithAt = sec(4.5); // 74.1s ("ثُمَّ أَخَذَ الرَّايَةَ سَيْفٌ مِنْ سُيُوفِ اللَّهِ، فَفَتَحَ اللَّهُ عَلَى يَدَيْهِ!")
  const finaleAt = sec(10.2); // 79.8s ("رَفَضَ الْقِيَادَةَ تَوَاضُعاً لِإِخْوَانِهِ...")
  const loopShotAt = sec(15.6); // 85.2s ("وَلِتَعْرِفَ عَظَمَةَ تِلْكَ اللَّحْظَةِ،") -> mirrors Shot 1 cleanly!

  const hl1 = voxReveal(t, 4.7, 6.9);
  const hl2 = voxReveal(t, 7.1, 9.6);
  const plaquePop = spring({frame: Math.max(0, frame - hadithAt), fps, config: {damping: 14, stiffness: 150}});

  return (
    <AbsoluteFill style={{background: '#120b06', overflow: 'hidden'}}>
      {frame < finaleAt ? (
        <>
          {/* Pure Architectural 7th-Century Medina Mosque Sunlight — ZERO faces/silhouettes! */}
          <Img
            src={staticFile(shot(6))}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${interpolate(frame, [0, finaleAt], [1.03, 1.13])})`,
              filter: frame >= hadithAt ? 'blur(7px) brightness(0.62) sepia(0.24)' : 'contrast(1.06)',
            }}
          />
          <GoldenDustMotes />

          {frame < hadithAt && (
            <div style={{position: 'absolute', top: 135, left: 60, right: 100, display: 'flex', justifyContent: 'center', zIndex: 22}}>
              <VoxProStrip bg="#f5ecd7" color="#17110d" fontSize={44} rotate={-0.8} enterFrame={10} padding="14px 38px 18px">
                الْمَدِينَةُ الْمُنَوَّرَةُ — مَسْجِدُ رَسُولِ اللَّهِ ﷺ
              </VoxProStrip>
            </div>
          )}

          {/* Bespoke Floating Hadith Archival Plaque (ZERO duplicate captions — hidden during 74.1..79.8s!) */}
          {frame >= hadithAt && (
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 62px', zIndex: 25}}>
              <div
                style={{
                  width: '100%',
                  background: '#f5ebd4',
                  padding: '48px 44px 44px',
                  transform: `scale(${0.92 + 0.08 * plaquePop}) rotate(-0.8deg)`,
                  filter: 'url(#tornFibre) drop-shadow(18px 26px 32px rgba(0,0,0,0.72))',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 24,
                }}
              >
                <VoxStickerProp src={prop('sword.png')} height={180} enterFrame={hadithAt + 4} entrance="stamp" baseRotate={-8} />

                <VoxProStrip bg="#9e2f21" color="#fff4dc" fontSize={34} rotate={0.6} entrance="none" padding="10px 30px 14px">
                  قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ
                </VoxProStrip>

                <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center'}}>
                  <div style={{position: 'relative', display: 'inline-block', padding: '2px 12px'}}>
                    <div
                      style={{
                        position: 'absolute',
                        inset: '14% -6px 8% -6px',
                        background: '#efd34b',
                        transformOrigin: '100% 50%',
                        transform: `scaleX(${hl1})`,
                        mixBlendMode: 'multiply',
                        filter: 'url(#markerEdge)',
                      }}
                    />
                    <ArabicText face="amiri" style={{position: 'relative', fontSize: 56, fontWeight: 700, color: '#17110d', lineHeight: 1.35}}>
                      «ثُمَّ أَخَذَ الرَّايَةَ سَيْفٌ مِنْ سُيُوفِ اللَّهِ،
                    </ArabicText>
                  </div>

                  <div style={{position: 'relative', display: 'inline-block', padding: '2px 12px'}}>
                    <div
                      style={{
                        position: 'absolute',
                        inset: '14% -6px 8% -6px',
                        background: '#efd34b',
                        transformOrigin: '100% 50%',
                        transform: `scaleX(${hl2})`,
                        mixBlendMode: 'multiply',
                        filter: 'url(#markerEdge)',
                      }}
                    />
                    <ArabicText face="amiri" style={{position: 'relative', fontSize: 58, fontWeight: 700, color: '#9e2f21', lineHeight: 1.35}}>
                      فَفَتَحَ اللَّهُ عَلَى يَدَيْهِ»
                    </ArabicText>
                  </div>
                </div>

                <ArabicText face="plex" style={{fontSize: 26, fontWeight: 600, color: '#5c432b', marginTop: 4}}>
                  صَحِيحُ الْبُخَارِيِّ (٤٢٦٢) • سِيرَةُ ابْنِ هِشَامٍ • ابْنُ سَعْدٍ
                </ArabicText>
              </div>
            </div>
          )}
        </>
      ) : frame < loopShotAt ? (
        <CutCamera t={frame - finaleAt} dur={loopShotAt - finaleAt} fromScale={1.14} settleFrames={12} push>
          <Img
            src={staticFile(shot(5))}
            style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(frame - finaleAt, [0, loopShotAt - finaleAt], [1.04, 1.15])})`}}
          />
          <GoldenDustMotes />
          <div style={{position: 'absolute', top: 120, right: 110, zIndex: 22}}>
            <VoxProStrip bg="#efd34b" color="#17110d" fontSize={48} rotate={-1.2} enterFrame={finaleAt + 12} entrance="stamp" padding="14px 40px 18px">
              سَيْفُ اللَّهِ الْمَسْلُولُ!
            </VoxProStrip>
          </div>
        </CutCamera>
      ) : (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img
            src={staticFile(shot(1))}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${interpolate(frame - loopShotAt, [0, 558 - loopShotAt], [1.10, 1.03], clamp)})`,
            }}
          />
          <GoldenDustMotes />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ── MAIN COMPOSITION: 01-short-02 (خالد بن الوليد رضي الله عنه — راية مؤتة) ── */
const MutaBannerComp: React.FC = () => {
  // Keep Part 1 cues (< 49.0s) intact, omit old custom CTA lines, and shift Part 2 cues (>= 56.8s) to align after ShortCta!
  const rawCues = capData.cues as VoxCaptionCue[];
  const cues: VoxCaptionCue[] = rawCues
    .filter((c) => c.end <= 49.1 || c.start >= 56.8)
    .map((c) =>
      c.start >= 56.8
        ? {
            ...c,
            start: Number((c.start + PART2_SHIFT_S).toFixed(3)),
            end: Number((c.end + PART2_SHIFT_S).toFixed(3)),
            words: c.words.map((w) => ({
              ...w,
              start: Number((w.start + PART2_SHIFT_S).toFixed(3)),
              end: Number((w.end + PART2_SHIFT_S).toFixed(3)),
            })),
          }
        : c,
    );

  const turnFrame = PART2_START_FRAME; // 1770 (59.00s)
  const act4End = PART2_START_FRAME + 381; // 2151 (71.70s)

  return (
    <VoxProStage boilHoldFrames={5} filmGrain={0.09} filmVignette={0.40}>
      <Sequence from={0} durationInFrames={282}>
        <Act1ARefusalHook />
      </Sequence>
      <Sequence from={282} durationInFrames={165}>
        <Act1BSahabiIdentityDesk />
      </Sequence>
      <Sequence from={447} durationInFrames={210}>
        <Act2ARegularSoldier />
      </Sequence>
      <Sequence from={657} durationInFrames={195}>
        <Act2BFallenCommanders />
      </Sequence>
      {/* Extended +27 frames into ShortCta so Shot 4 holds cleanly during "قبل أن نكمل أصدقائي" before presenter cuts in */}
      <Sequence from={852} durationInFrames={645}>
        <Act3NobleExchange />
      </Sequence>
      {/* Official Reusable Layered Short CTA (presenter video + voice + timed VoxCaptions from src/cta/ShortCta.tsx) */}
      <Sequence from={CTA_START_FRAME} durationInFrames={CTA_DUR_FRAMES}>
        <ShortCta />
      </Sequence>
      <Sequence from={PART2_START_FRAME} durationInFrames={381}>
        <Act4CommandAndThreeBreach />
      </Sequence>
      <Sequence from={act4End} durationInFrames={MUTA_FRAMES - act4End}>
        <Act5PropheticClimaxAndLoop />
      </Sequence>

      {/* Unified VOX PRO v2 Tactile Subtitles (hidden during ShortCta window & Full Hadith Plaque!) */}
      <VoxCaptions
        cues={cues}
        tactile
        hideRanges={[
          {from: 49.0, to: 59.05},
          {from: 76.2, to: 81.9},
        ]}
        top={1460}
        fontSize={52}
        dramaticTop={840}
        dramaticFontSize={112}
      />

      {/* Audio: Mastered Gemini Mako Narration paused cleanly across the 10s ShortCta window */}
      <Sequence from={0} durationInFrames={CTA_START_FRAME}>
        <Audio src={staticFile('generated/01-short-02/narration-master.wav')} trimAfter={CTA_START_FRAME} />
      </Sequence>
      <Sequence from={PART2_START_FRAME} durationInFrames={MUTA_FRAMES - PART2_START_FRAME}>
        <Audio src={staticFile('generated/01-short-02/narration-master.wav')} trimBefore={sec(PART2_WAV_START_S)} />
      </Sequence>

      <Sequence from={0} durationInFrames={turnFrame + 24}>
        <Bgm
          src="audio/bgm/dramatic_tension_pulse.mp3"
          levelDb={-13}
          duck={[
            {from: 0, to: CTA_START_FRAME},
            {from: CTA_START_FRAME, to: turnFrame + 24},
          ]}
          duckDb={-9}
          fadeIn={8}
          fadeOut={24}
        />
      </Sequence>
      <Sequence from={turnFrame} durationInFrames={MUTA_FRAMES - turnFrame}>
        <Bgm
          src="audio/bgm/desert_history_calm.mp3"
          levelDb={-12}
          duck={[{from: 0, to: MUTA_FRAMES - turnFrame}]}
          duckDb={-8}
          fadeIn={18}
          fadeOut={36}
        />
      </Sequence>

      <SfxTrack
        cues={[
          {at: 2, event: 'titleHit', db: -12},
          {at: sec(1.6), event: 'scribble', db: -15},
          {at: sec(2.2), event: 'slam', db: -10},
          {at: sec(4.8), event: 'popIn', db: -13},
          {at: sec(7.25), event: 'stamp', db: -10},
          {at: 282, event: 'pageTurn', db: -12},
          {at: sec(11.4), event: 'stamp', db: -12},
          {at: sec(11.6), event: 'highlight', db: -15},
          {at: 432, event: 'inkBlackout', db: -12},
          {at: 447, event: 'mosaic', db: -12},
          {at: 657, event: 'whip', db: -11},
          {at: sec(22.1), event: 'popIn', db: -13},
          {at: sec(23.7), event: 'popIn', db: -13},
          {at: sec(25.2), event: 'popIn', db: -13},
          {at: 852, event: 'titleHit', db: -12},
          {at: sec(32.6), event: 'stamp', db: -12},
          {at: sec(37.9), event: 'popIn', db: -13},
          {at: sec(43.7), event: 'slam', db: -10},
          {at: PART2_START_FRAME, event: 'whip', db: -11},
          {at: PART2_START_FRAME + 105, event: 'pageTurn', db: -12},
          {at: PART2_START_FRAME + sec(6.8), event: 'slam', db: -10},
          {at: PART2_START_FRAME + sec(7.1), event: 'burst', db: -12},
          {at: act4End - 16, event: 'inkBlackout', db: -12},
          {at: act4End + sec(4.5), event: 'pageTurn', db: -12},
          {at: act4End + sec(4.7), event: 'stamp', db: -11},
          {at: act4End + sec(5.0), event: 'highlight', db: -16},
          {at: act4End + sec(7.5), event: 'payoff', db: -12},
          {at: act4End + sec(10.6), event: 'stamp', db: -11},
        ]}
      />
    </VoxProStage>
  );
};

export const mutaBanner = {
  id: 'KhalidMutaBanner',
  component: MutaBannerComp,
  width: 1080,
  height: 1920,
  fps: MUTA_FPS,
  durationInFrames: MUTA_FRAMES,
};
