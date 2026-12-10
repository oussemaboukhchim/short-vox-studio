import {AbsoluteFill, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {PathReveal} from '../../engine/vox/PathReveal';
import {findCueTime, quranMuteFrames, secToFrame} from '../../engine/vox/timing';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxMushafExcerpt, type MushafAyahData} from '../../engine/vox/VoxMushafExcerpt';
import {VoxProStage, VoxProStrip, VoxStickerProp} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (time: number) => secToFrame(time, fps);
const speech = (phrase: string) => {
  const window = findCueTime(captions.cues, phrase);
  if (!window) throw new Error(`Missing aligned phrase: ${phrase}`);
  return window;
};

const quranRange = captions.quranRanges[0];
const mushafData = quranRange.mushaf as MushafAyahData;

const collapseHook = speech('فبقيت أياما').start;
const identity = speech('إنه الصحابي').start;
const motherPlan = speech('أرادت أمه').start;
const motherQuote = speech('زعمت أن الله').start;
const waiting = speech('امتنعت عن الطعام').start;
const fainted = speech('حتى غشي عليها').start;
const water = speech('فقام أخوه عمارة').start;
const stoodFirm = speech('فوقف سعد أمام أمه').start;
const hundredSouls = speech('لو كانت لك مائة نفس').start;
const sheAte = speech('فلما رأت صدق عزمه').start;
const closingLine = speech('لم يطعها في الشرك').start;

// Quran recitation window (from real Qari start through post-Ayah reverent pause)
const quote = {from: quranRange.start, to: quranRange.muteTo};
const ctaStart = Math.ceil(captions.duration * fps) + 8;
const ctaFrames = shortCtaDurationInFrames(true);
const ctaPictureDelay = 13;
const durationInFrames = ctaStart + ctaFrames;

const shot = (index: number) => `06-short-01/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: collapseHook, src: shot(1), s0: 1.025, s1: 1.11, x1: -15},
  {from: collapseHook, to: identity, src: shot(2), s0: 1.045, s1: 1.125, x1: 12},
  {from: identity, to: motherPlan, src: shot(3), s0: 1.09, s1: 1.038, x0: 23},
  {from: motherPlan, to: motherQuote, src: shot(4), s0: 1.045, s1: 1.11, y1: -16},
  {from: motherQuote, to: waiting, src: shot(1), s0: 1.11, s1: 1.18, x0: -27, x1: -22},
  {from: waiting, to: fainted, src: shot(5), s0: 1.045, s1: 1.11, x1: 12},
  {from: fainted, to: water, src: shot(6), s0: 1.13, s1: 1.04, y0: 28},
  {from: water, to: stoodFirm, src: shot(7), s0: 1.04, s1: 1.11, x1: -13},
  {from: stoodFirm, to: sheAte, src: shot(8), s0: 1.11, s1: 1.055, x0: -24},
  {from: sheAte, to: closingLine, src: shot(9), s0: 1.045, s1: 1.1, y1: -9},
  {from: closingLine, to: (ctaStart + ctaPictureDelay + 2) / fps, src: shot(3), s0: 1.04, s1: 1.1, x1: -14},
];

const PassageOfTime = ({time}: {time: number}) => {
  const ink = voxReveal(time, waiting + 0.16, fainted - 0.05);
  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg,#30251ae0,#2a2a42ed 71%,#59453bc9)',
        clipPath: 'polygon(0 3%,100% 0,100% 73%,72% 77%,0 73%)',
      }}
    >
      <svg width={1080} height={1920} aria-hidden style={{position: 'absolute', inset: 0}}>
        <path d="M241 893 Q476 393 887 792" fill="none" stroke="#f2e1b0" strokeWidth={3} strokeDasharray="8 18" opacity={0.38} />
        <PathReveal
          d="M241 893 Q476 393 887 792"
          progress={ink}
          stroke="#ecce90"
          strokeWidth={9}
          strokeLinecap="round"
          style={{filter: 'url(#pencil)'}}
        />
        <path d="M210 973H876" fill="none" stroke="#d9bc8d" strokeWidth={2} opacity={0.44} />
      </svg>
      <VoxStickerProp
        src="06-short-01/props/cup.png"
        height={303}
        baseRotate={-5}
        enterFrame={at(waiting + 0.14)}
        style={{position: 'absolute', top: 916, left: 405}}
      />
    </AbsoluteFill>
  );
};

const SaadAndHisMotherQuran = () => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const waitingOpacity = windowEnvelope(time, {from: waiting, to: fainted}, 0.21, 0.23);
  const revealName = windowEnvelope(time, {from: identity + 0.2, to: motherPlan - 0.2}, 0.21, 0.32);
  const inkStart = at(waiting) - 12;
  const sheetStart = at(quranRange.muteFrom) - 10;

  return (
    <VoxProStage filmGrain={0} filmVignette={0.23} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} dust={false} overlayStrength={waitingOpacity * 0.48} />

      {time >= 0.4 && time < Math.min(collapseHook, 5.2) && (
        <VoxProStrip
          entrance="none"
          fontSize={72}
          rotate={-2}
          bg="#813c31"
          color="#f9e7c1"
          style={{position: 'absolute', top: 130, left: 101}}
        >
          قَسَمُ أُمِّ سَعْدٍ
        </VoxProStrip>
      )}

      {revealName > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 180,
            right: 132,
            left: 118,
            opacity: revealName,
            background: '#272220ed',
            borderRight: '7px solid #e0b36e',
            padding: '11px 23px 18px',
            color: '#f7e7bf',
          }}
        >
          <ArabicText face="plex" style={{fontSize: 55, fontWeight: 600}}>
            سَعْدُ بْنُ أَبِي وَقَّاصٍ
          </ArabicText>
          <ArabicText style={{fontSize: 34}}>رَضِيَ اللَّهُ عَنْهُ</ArabicText>
        </div>
      )}

      <InkBlackout frame={frame} start={inkStart} dur={12} color="#292332" autoUnmount />

      {waitingOpacity > 0 && (
        <AbsoluteFill style={{opacity: waitingOpacity}}>
          <PassageOfTime time={time} />
        </AbsoluteFill>
      )}

      {/* Official Option 1 QCF V2 Madani Mushaf excerpt with millisecond word-by-word highlighting */}
      <SlantedSheet frame={frame} start={sheetStart} color="#efdfb7" until={at(quote.from)}>
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      </SlantedSheet>
      {time >= quote.from && time < quote.to && (
        <VoxMushafExcerpt data={mushafData} audioStartSec={quranRange.start} />
      )}

      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile('06-short-01/grain.png')})`,
          backgroundPosition: `${(frame * 17) % 128}px ${(frame * 39) % 128}px`,
          backgroundSize: '128px',
          mixBlendMode: 'overlay',
          opacity: 0.12,
          pointerEvents: 'none',
        }}
      />

      <VoxCaptions
        cues={captions.cues}
        tactile
        top={1460}
        fontSize={62}
        hideRanges={[quote, {from: ctaStart / fps, to: durationInFrames / fps}]}
      />

      <NarrationTrack file="06-short-01-quran/narration.flac" />

      {/* BGM is 100% silenced before, during, and immediately after Quran API recitation */}
      <Bgm
        src="audio/bgm/documentary_atelier.mp3"
        levelDb={-25}
        duckDb={-6}
        fadeIn={13}
        fadeOut={33}
        duck={[
          {from: 0, to: at(quranRange.muteFrom)},
          {from: at(closingLine), to: ctaStart},
        ]}
        mute={quranMuteFrames(captions.quranRanges, fps)}
      />

      {/* Zero SFX inside the Quran recitation window (60.31s..94.58s) */}
      <SfxTrack
        cues={[
          {at: at(0.4), event: 'titleHit', db: -35},
          {at: at(collapseHook), event: 'slide', db: -38},
          {at: at(identity), event: 'printLand', db: -35},
          {at: at(identity + 0.2), event: 'poseJump', db: -43},
          {at: at(motherPlan), event: 'slide', db: -38},
          {at: at(motherQuote), event: 'poseJump', db: -37},
          {at: inkStart, event: 'inkBlackout', db: -35},
          {at: at(waiting + 0.14), event: 'popIn', db: -41},
          {at: at(waiting + 0.21), event: 'scribble', db: -39},
          {at: at(fainted), event: 'slide', db: -39},
          {at: at(water), event: 'shapePop', db: -38},
          {at: at(stoodFirm), event: 'slide', db: -38},
          {at: at(hundredSouls), event: 'titleHit', db: -34},
          {at: at(sheAte), event: 'slide', db: -39},
          {at: sheetStart, event: 'pageTurn', db: -38},
          {at: at(closingLine), event: 'payoff', db: -36},
        ]}
      />

      <Sequence from={ctaStart} durationInFrames={ctaFrames}>
        <ShortCta ending pictureDelayFrames={ctaPictureDelay} />
      </Sequence>
    </VoxProStage>
  );
};

export const saadAndHisMotherQuran = {
  id: 'SaadAndHisMotherQuran',
  component: SaadAndHisMotherQuran,
  width: 1080,
  height: 1920,
  fps,
  durationInFrames,
};
