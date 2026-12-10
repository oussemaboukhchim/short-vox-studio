import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, windowEnvelope} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {findCueTime, quranMuteFrames, secToFrame} from '../../engine/vox/timing';
import {VoxBalanceScale} from '../../engine/vox/VoxBalanceScale';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCtaCard} from '../../engine/vox/VoxCtaCard';
import {VoxMushafExcerpt, type MushafAyahData} from '../../engine/vox/VoxMushafExcerpt';
import {VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import {VoxTornSplitScreen} from '../../engine/vox/VoxTornSplitScreen';
import captions from './captions.json';

const fps = 24;
const at = (time: number) => secToFrame(time, fps);
const speech = (phrase: string) => {
  const w = findCueTime(captions.cues, phrase);
  if (!w) throw new Error(`Missing aligned phrase: ${phrase}`);
  return w;
};

const quranRange = captions.quranRanges[0];
const mushafData = quranRange.mushaf as MushafAyahData;

// Anchored beats from Whisper-synced Arabic narration
const fodderHook = speech('أربعة آلاف درهم في المساء').start;
const whoIsHe = speech('من هذا الرجل').start;
const identity = speech('إنه الصحابي الجليل').start;
const boyhood = speech('بدأت صلته برسول الله').start;
const footprints = speech('يتحرى آثار النبي').start;
const dream = speech('وفي شبابه رأى ابن عمر').start;
const hafsa = speech('فلما قصت أخته حفصة').start;
const weepingIntro = speech('وكان رقيق القلب').start;
const afterQuran = speech('فجعل يرددها ودموعه').start;
const generosity = speech('أما جوده وزهده').start;
const homeVal = speech('وحين دخل ميمون بن مهران').start;
const fitnah = speech('وحين اشتدت الفتن').start;
const marwan = speech('وبعد سنين عرضها عليه مروان').start;
const epilogue = speech('عاش عبد الله بن عمر').start;
const lesson = speech('فالرفعة الحقيقية ليست').start;

const quranWindow = {from: quranRange.muteFrom, to: quranRange.muteTo};
const scaleWindow = {from: generosity + 1.5, to: fitnah - 0.6};
const ctaWindow = {from: afterQuran + 0.5, to: generosity - 0.2};
const archiveStart = captions.duration + 0.6;
const archiveEnd = archiveStart + 6.0;
const durationInFrames = Math.ceil(archiveEnd * fps);

const shot = (n: number) => `07-long-01/shots/shot-${String(n).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: fodderHook, src: shot(1), s0: 1.02, s1: 1.09, x1: -18},
  {from: fodderHook, to: identity, src: shot(2), s0: 1.04, s1: 1.1, x1: 16},
  {from: identity, to: footprints, src: shot(1), s0: 1.08, s1: 1.03, x0: -14},
  {from: footprints, to: dream, src: shot(3), s0: 1.02, s1: 1.09, x1: 18},
  {from: dream, to: hafsa, src: shot(5), s0: 1.03, s1: 1.09, y1: -12},
  {from: hafsa, to: weepingIntro, src: shot(4), s0: 1.04, s1: 1.1, x1: -14},
  {from: weepingIntro, to: afterQuran, src: shot(6), s0: 1.03, s1: 1.09, x1: 10},
  {from: afterQuran, to: generosity, src: shot(4), s0: 1.08, s1: 1.03, x0: 12},
  {from: generosity, to: homeVal, src: shot(7), s0: 1.03, s1: 1.09, x1: -16},
  {from: homeVal, to: fitnah, src: shot(8), s0: 1.04, s1: 1.1, x1: 14},
  {from: fitnah, to: marwan, src: shot(9), s0: 1.03, s1: 1.1, x1: -16},
  {from: marwan, to: epilogue, src: shot(10), s0: 1.04, s1: 1.1, y1: -10},
  {from: epilogue, to: lesson, src: shot(11), s0: 1.02, s1: 1.08, x1: 16},
  {from: lesson, to: archiveEnd + 0.5, src: shot(12), s0: 1.03, s1: 1.09, x1: -14},
];

const ArchiveEndCard = ({time}: {time: number}) => {
  const opacity = interpolate(time, [archiveStart, archiveStart + 0.5], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `radial-gradient(circle at 50% 45%, #2a2018 0%, #140f0b 78%, #0a0705 100%)`,
        justifyContent: 'center',
        alignItems: 'center',
        padding: '90px 160px',
      }}
    >
      <div
        dir="rtl"
        style={{
          width: '100%',
          background: '#f5e9cc',
          border: '4px solid #966f3b',
          borderRadius: 14,
          padding: '54px 72px',
          boxShadow: '0 28px 80px rgba(0,0,0,0.75)',
          color: '#1b140e',
        }}
      >
        <ArabicText face="plex" style={{fontSize: 48, fontWeight: 700, color: '#813c31', marginBottom: 24}}>
          الْمَصَادِرُ التَّارِيخِيَّةُ الْكَلَاسِيكِيَّةُ
        </ArabicText>
        <ArabicText face="amiri" style={{fontSize: 38, lineHeight: 1.75}}>
          • صَحِيحُ الْبُخَارِيِّ (١١٢١، ١١٥٦) وَصَحِيحُ مُسْلِمٍ (٢٤٧٩) — رُؤْيَا ابْنِ عُمَرَ وَقِيَامُ اللَّيْلِ.
        </ArabicText>
        <ArabicText face="amiri" style={{fontSize: 38, lineHeight: 1.75}}>
          • سِيَرُ أَعْلَامِ النُّبَلَاءِ لِلْإِمَامِ الذَّهَبِيِّ (ج٣ ص٢١٢، ص٢٢٦) — زُهْدُهُ وَجُودُهُ وَمَوْقِفُهُ مِنَ الْفِتَنِ.
        </ArabicText>
        <ArabicText face="amiri" style={{fontSize: 38, lineHeight: 1.75}}>
          • الْقُرْآنُ الْكَرِيمُ — سُورَةُ الْمُطَفِّفِينَ (الْآيَةُ ٦) بِتِلَاوَةِ الشَّيْخِ مِشَارِي الْعَفَاسِي.
        </ArabicText>
      </div>
    </AbsoluteFill>
  );
};

const IbnUmarLong = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;

  const scaleEnv = windowEnvelope(time, scaleWindow, 0.45, 0.45);
  const ctaEnv = windowEnvelope(time, ctaWindow, 0.35, 0.35);
  const nameEnv = windowEnvelope(time, {from: identity, to: boyhood - 0.3}, 0.25, 0.35);
  const inkFitnah = at(fitnah) - 8;
  const sheetQuran = at(quranWindow.from) - 8;

  return (
    <VoxProStage filmGrain={0.04} filmVignette={0.22} boilHoldFrames={4}>
      <CinemaStage cuts={cuts} overlayStrength={Math.max(scaleEnv * 0.72, ctaEnv * 0.65)} />

      {/* Opening Paradox Split Screen (Refusing Caliphate vs Buying Fodder on Credit) */}
      <VoxTornSplitScreen
        from={0}
        to={whoIsHe - 0.2}
        ripAt={fodderHook}
        leftSrc={shot(2)}
        rightLabel="رَفَضَ الْخِلَافَةَ"
        leftLabel="اسْتَدَانَ الْعَلَفَ!"
      />

      {time >= 0.4 && time < fodderHook - 0.2 && (
        <VoxProStrip
          entrance="pop"
          enterFrame={8}
          fontSize={56}
          rotate={-1.5}
          bg="#9e2f21"
          color="#fff3d9"
          style={{position: 'absolute', top: 72, left: 96}}
        >
          عَبْدُ اللَّهِ بْنُ عُمَرَ
        </VoxProStrip>
      )}

      {nameEnv > 0 && (
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            top: 88,
            right: 110,
            opacity: nameEnv,
            background: '#1e1915eb',
            borderRight: '7px solid #e0b36e',
            padding: '16px 34px 20px',
            color: '#f7e7bf',
          }}
        >
          <ArabicText face="plex" style={{fontSize: 52, fontWeight: 700}}>
            عَبْدُ اللَّهِ بْنُ عُمَرَ بْنِ الْخَطَّابِ
          </ArabicText>
          <ArabicText style={{fontSize: 34}}>رَضِيَ اللَّهُ عَنْهُمَا • الْمُثَابِرُ الْأَوَّابُ</ArabicText>
        </div>
      )}

      {/* Night lamp cutout prop during the dream & night prayer beat */}
      {time >= hafsa && time < weepingIntro - 0.3 && (
        <VoxStickerProp
          src="07-long-01/props/lamp.png"
          height={240}
          baseRotate={-4}
          enterFrame={at(hafsa + 0.3)}
          entrance="pop"
          style={{position: 'absolute', top: 110, left: 120}}
        />
      )}

      {/* Official Option 1 QCF V2 Madani Mushaf Excerpt for [QURAN:83:6] */}
      <SlantedSheet frame={frame} start={sheetQuran} color="#efdfb7" until={at(quranWindow.from)}>
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      </SlantedSheet>
      {time >= quranWindow.from && time < quranWindow.to && (
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      )}

      {/* Mid-roll VOX CTA Card (16:9 Long Video standard) */}
      {ctaEnv > 0 && (
        <VoxCtaCard
          from={ctaWindow.from}
          env={ctaEnv}
          headline="اشْتَرِكْ فِي الْقَنَاةِ لِمَزِيدٍ مِنْ قِصَصِ الصَّحَابَةِ"
          accentProp={
            <Img src={staticFile('07-long-01/props/lamp.png')} style={{height: 180, objectFit: 'contain'}} />
          }
        />
      )}

      {/* Balance Scale: 4,000 Dirhams + Cloak Given Away vs < 100 Dirham Ascetic Home */}
      {scaleEnv > 0 && (
        <VoxBalanceScale
          from={scaleWindow.from}
          env={scaleEnv}
          title="مِيزَانُ الزُّهْدِ وَالْجُودِ"
          rightPan={{
            label: '٤٠٠٠ دِرْهَمٍ لِلْفُقَرَاءِ',
            payload: (
              <Img src={staticFile('07-long-01/props/dirhams.png')} style={{height: 155, objectFit: 'contain'}} />
            ),
          }}
          leftPan={{
            label: 'بَيْتٌ بِأَقَلَّ مِنْ ١٠٠ دِرْهَمٍ',
            payload: (
              <Img src={staticFile('07-long-01/props/cloak.png')} style={{height: 155, objectFit: 'contain'}} />
            ),
          }}
        />
      )}

      <InkBlackout frame={frame} start={inkFitnah} dur={10} color="#1a1518" autoUnmount />

      {/* Archival Sources End Card */}
      {time >= archiveStart && <ArchiveEndCard time={time} />}

      {/* Unified VOX tactile Arabic captions (hidden during Mushaf, CTA, and Archive End Card) */}
      <VoxCaptions
        cues={captions.cues}
        tactile
        top={865}
        fontSize={54}
        hideRanges={[quranWindow, ctaWindow, {from: archiveStart, to: archiveEnd + 1}]}
      />

      <NarrationTrack file="07-long-01/narration.flac" />

      {/* BGM auto-ducked + 100% muted before, during, and immediately after [QURAN:83:6] */}
      <Bgm
        src="audio/bgm/documentary_atelier.mp3"
        levelDb={-24}
        duckDb={-6}
        fadeIn={12}
        fadeOut={36}
        duck={[{from: 0, to: at(archiveStart)}]}
        mute={quranMuteFrames(captions.quranRanges, fps)}
      />

      {/* 18 purposeful SFX cues — ZERO SFX inside Quran window (101.85s..110.84s) */}
      <SfxTrack
        cues={[
          {at: at(0.35), event: 'titleHit', db: -32},
          {at: at(fodderHook), event: 'whip', db: -34},
          {at: at(identity), event: 'printLand', db: -34},
          {at: at(boyhood), event: 'slide', db: -36},
          {at: at(footprints), event: 'pageTurn', db: -36},
          {at: at(dream), event: 'slide', db: -36},
          {at: at(hafsa), event: 'popIn', db: -38},
          {at: at(weepingIntro), event: 'slide', db: -38},
          {at: sheetQuran, event: 'pageTurn', db: -36},
          {at: at(afterQuran), event: 'slide', db: -38},
          {at: at(ctaWindow.from), event: 'popIn', db: -36},
          {at: at(generosity), event: 'slide', db: -36},
          {at: at(scaleWindow.from), event: 'stamp', db: -34},
          {at: at(homeVal), event: 'poseJump', db: -38},
          {at: inkFitnah, event: 'inkBlackout', db: -34},
          {at: at(marwan), event: 'slam', db: -34},
          {at: at(epilogue), event: 'slide', db: -36},
          {at: at(archiveStart), event: 'payoff', db: -34},
        ]}
      />
    </VoxProStage>
  );
};

export const ibnUmarLong = {
  id: 'IbnUmarLong',
  component: IbnUmarLong,
  width: 1920,
  height: 1080,
  fps,
  durationInFrames,
};
