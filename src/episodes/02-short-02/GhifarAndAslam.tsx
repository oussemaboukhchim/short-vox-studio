import {AbsoluteFill, Sequence, interpolate, interpolateColors, staticFile, useCurrentFrame} from 'remotion';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const frameAt = (seconds: number) => Math.round(seconds * fps);
const durationInFrames = Math.ceil(captions.duration * fps);
const storyEnd = durationInFrames / fps;
const firstGroup = {from: 20.28, to: 23.52};
const secondGroup = {from: 30.62, to: 32.36};
const invocation = {from: 38.84, to: 43.82};
const aslamInvocation = 41.66;
const musicEnd = frameAt(35.8);
const shot = (index: number) => `02-short-02/shots/shot-${String(index).padStart(2, '0')}.jpg`;

const cuts: CinemaShotCut[] = [
  {from: 0, to: 2.7, src: shot(1), s0: 1.035, s1: 1.125, x1: -16, y1: 18},
  {from: 2.7, to: 7.5, src: shot(2), s0: 1.105, s1: 1.023, x0: 19, y0: 20},
  {from: 7.5, to: 10.64, src: shot(1), s0: 1.18, s1: 1.09, x0: -32, y0: -46, y1: -24},
  {from: 10.64, to: 15.38, src: shot(3), s0: 1.025, s1: 1.105, x1: 14},
  {from: 15.38, to: firstGroup.from, src: shot(4), s0: 1.11, s1: 1.035, x0: -19},
  {from: firstGroup.from, to: firstGroup.to, src: shot(5), s0: 1.145, s1: 1.055, x0: 32},
  {from: firstGroup.to, to: 26.56, src: shot(6), s0: 1.19, s1: 1.12, y0: 55, y1: 25},
  {from: 26.56, to: secondGroup.from, src: shot(6), s0: 1.025, s1: 1.09, x1: -14},
  {from: secondGroup.from, to: secondGroup.to, src: shot(4), s0: 1.18, s1: 1.13, x0: 42, x1: 18},
  {from: secondGroup.to, to: 35.8, src: shot(7), s0: 1.03, s1: 1.11, x1: 15},
  {from: 35.8, to: invocation.to, src: shot(8), s0: 1.035, s1: 1.12, y1: -22},
  {from: invocation.to, to: storyEnd, src: shot(1), s0: 1.13, s1: 1.035, x0: -20, y0: 25},
];

const EarthenLamp = ({frame, flame}: {frame: number; flame: number}) => {
  const burn = Math.floor(frame / 3);
  const sway = Math.sin(burn * 1.8) * 4;
  const pulse = 0.9 + Math.sin(burn * 1.3) * 0.08;
  return (
    <svg viewBox="0 0 300 232" style={{display: 'block', width: 254, margin: '4px auto 0'}} aria-hidden>
      <ellipse cx="160" cy="111" rx="93" ry="85" fill="#fbc858" opacity={flame * 0.17} />
      <ellipse cx="165" cy="123" rx="66" ry="64" fill="#f0a247" opacity={flame * 0.25} />
      <path d="M48 149 C70 169 113 177 136 174 C160 174 198 158 204 149
        C201 179 176 202 133 209 C98 210 57 196 48 149 Z"
        fill="#915236" stroke="#4f2a22" strokeWidth="3" />
      <path d="M48 150 C55 141 96 136 128 145 C149 149 162 145 178 139
        C202 127 230 134 237 143 C222 156 209 160 190 162 C168 169 87 185 48 150 Z"
        fill="#bb7752" stroke="#4f2a22" strokeWidth="3" />
      <path d="M76 155 Q128 171 171 151 M91 181 Q128 196 163 181"
        fill="none" stroke="#e0a476" strokeWidth="4" opacity=".55" filter="url(#pencil)" />
      <path d="M178 146 Q181 137 179 130" fill="none" stroke="#241513" strokeWidth="6" strokeLinecap="round" />
      <g opacity={flame} transform={`translate(${sway} 0) translate(181 145) scale(1 ${pulse}) translate(-181 -145)`}>
        <path d="M178 142 C151 130 164 103 183 82 C176 104 205 115 194 132 Q190 142 178 142 Z" fill="#ef9f42" />
        <path d="M180 140 C167 131 177 115 184 107 C182 119 192 129 187 136 Q184 141 180 140 Z" fill="#fff2a8" />
      </g>
    </svg>
  );
};

const GhifarGroups = ({frame, window, joined}: {
  frame: number;
  window: {from: number; to: number};
  joined: boolean;
}) => {
  const seconds = frame / fps;
  const opacity = windowEnvelope(seconds, window, 0.19, 0.24);
  if (!opacity) return null;

  const reveal = voxReveal(seconds, window.from, window.from + 0.35);
  const secondLight = joined ? voxReveal(seconds, window.from + 0.18, window.from + 0.72) : 0;
  return (
    <AbsoluteFill style={{opacity, pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', top: 380, left: 95, width: 835, height: 610,
        transform: `translateY(${24 - reveal * 24}px) rotate(-2deg)`,
        boxShadow: '14px 22px 38px #25140980',
      }}>
        <div style={{
          position: 'absolute', inset: 0, filter: 'url(#tornFibre)',
          background: `linear-gradient(155deg,#f7ecd5d6,#dfbd8fdd), url(${staticFile('textures/paper-vintage.jpg')}) center / cover`,
        }} />
        <ArabicText face="plex" style={{
          position: 'absolute', top: 40, right: 50, left: 50, textAlign: 'center',
          color: '#724232', fontSize: 62, fontWeight: 600,
        }}>غِفَارٌ</ArabicText>
        <div style={{
          position: 'absolute', top: 145, left: 39, right: 39, bottom: 65,
          display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr',
        }} dir="rtl">
          <div style={{background: '#e6c990'}}>
            <EarthenLamp frame={frame} flame={1} />
            <ArabicText style={{textAlign: 'center', color: '#412417', fontSize: 55, fontWeight: 700}}>
              نِصْفٌ أَسْلَمَ
            </ArabicText>
          </div>
          <div style={{
            background: interpolateColors(secondLight, [0, 1], ['#c5b5a6', '#e6c990']),
          }}>
            <EarthenLamp frame={frame + 11} flame={secondLight} />
            <ArabicText style={{textAlign: 'center', color: '#412417', fontSize: 55, fontWeight: 700}}>
              {joined ? 'أَسْلَمَ الْبَاقُونَ' : 'نِصْفٌ انْتَظَرَ'}
            </ArabicText>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Invocation = ({seconds}: {seconds: number}) => {
  if (seconds < invocation.from || seconds >= invocation.to) return null;

  const first = interpolate(seconds, [invocation.from, invocation.from + 0.19], [0.78, 1], {extrapolateRight: 'clamp'});
  const second = voxReveal(seconds, aslamInvocation - 0.08, aslamInvocation + 0.20);
  const lineStyle = {
    backgroundColor: '#f1e2b8',
    color: '#2c2017',
    fontSize: 72,
    fontWeight: 700,
    padding: '19px 36px 23px',
    filter: 'url(#tornFibre)',
    width: 'fit-content',
  } as const;
  return (
    <div style={{position: 'absolute', top: 248, right: 142, display: 'grid', justifyItems: 'end', gap: 20}}>
      <ArabicText style={{...lineStyle, transform: 'rotate(-2deg)', opacity: first}}>
        غِفَارُ غَفَرَ اللَّهُ لَهَا
      </ArabicText>
      <ArabicText style={{
        ...lineStyle, backgroundColor: '#f2d69a', opacity: second,
        transform: `translateY(${18 * (1 - second)}px) rotate(1deg)`, borderRight: '16px solid #9e2f21',
      }}>
        وَأَسْلَمُ سَالَمَهَا اللَّهُ
      </ArabicText>
    </div>
  );
};

const GhifarAndAslam = () => {
  const frame = useCurrentFrame();
  const seconds = frame / fps;
  const city = windowEnvelope(seconds, {from: 26.56, to: 30.35}, 0.24, 0.3);
  const group = seconds < firstGroup.to ? firstGroup : secondGroup;
  const overlay = 0.36 * windowEnvelope(seconds, group, 0.24, 0.22);

  return (
    <VoxProStage filmGrain={0} filmVignette={0.26} boilHoldFrames={5}>
      <CinemaStage cuts={cuts} overlayStrength={overlay} dust={false} />
      <GhifarGroups frame={frame} window={group} joined={group === secondGroup} />
      {city > 0 && (
        <VoxProStrip entrance="none" rotate={3} fontSize={60} padding="9px 36px 14px"
          style={{position: 'absolute', left: 152, top: 392, opacity: city}}>
          الْمَدِينَةُ
        </VoxProStrip>
      )}
      <Invocation seconds={seconds} />
      <AbsoluteFill style={{
        backgroundImage: `url(${staticFile('02-short-02/grain.png')})`,
        backgroundPosition: `${(frame * 37) % 120}px ${(frame * 53) % 120}px`,
        backgroundSize: '120px 120px', mixBlendMode: 'overlay', opacity: 0.12, pointerEvents: 'none',
      }} />
      <VoxCaptions cues={captions.cues} tactile top={1300} fontSize={60} hideRanges={[invocation]} />
      <NarrationTrack file="02-short-02/narration.flac" />
      <Sequence durationInFrames={musicEnd} layout="none">
        <Bgm src="audio/bgm/desert_history_calm.mp3" levelDb={-22} duckDb={-6}
          fadeIn={12} fadeOut={30} duck={[{from: 0, to: musicEnd}]} />
      </Sequence>
      <SfxTrack cues={[
        {at: frameAt(0.35), event: 'titleHit', db: -33},
        {at: frameAt(7.5), event: 'slide', db: -31},
        {at: frameAt(firstGroup.from), event: 'pageTurn', db: -28},
        {at: frameAt(26.56), event: 'slide', db: -33},
        {at: frameAt(secondGroup.from + 0.43), event: 'highlight', db: -30},
        {at: frameAt(32.36), event: 'payoff', db: -32},
      ]} />
    </VoxProStage>
  );
};

export const ghifarAndAslam = {
  id: 'GhifarAndAslam', component: GhifarAndAslam, width: 1080, height: 1920, fps, durationInFrames,
};
