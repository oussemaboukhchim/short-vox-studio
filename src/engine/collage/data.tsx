// Extracted from SousekiL's TaipeiPoll2026 example (MIT): same paper edge, halftone and stepped timing.
import React from 'react';
import {useVideoConfig} from 'remotion';
import {FONT} from './fonts';
import {SLAP,HeadlineStrip,VOX_COLLAGE as C} from './collagekit';
const countUp=(step:number,target:number,n=8,digits=1)=>{
 const p=Math.max(0,Math.min(1,step/n));return (target*(1-(1-p)**3)).toFixed(digits);
};
const dotScreen=(H:number)=>({backgroundImage:'radial-gradient(circle, rgba(0,0,0,.22) 30%, transparent 33%)',backgroundSize:`${H*.0075}px ${H*.0075}px`});
/** big number on a torn chip (Libre Franklin; one font for the whole element) */
export const PaperNumber: React.FC<{step: number; value: number; suffix?: string; digits?: number; x: number; y: number; size: number; bg: string; fg: string; rot?: number; prefix?: string; font?: string}> = ({step, value, suffix = '%', digits = 1, x, y, size, bg, fg, rot = -2, prefix = '', font = FONT.grotesk}) => {
  const {height: H} = useVideoConfig();
  if (step < 0) return null;
  const fs = (size / 100) * H;
  return (
    <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, transform: `rotate(${rot}deg) scale(${SLAP[Math.min(step, 3)]})`, transformOrigin: '0 50%', filter: `drop-shadow(0 ${H * 0.006}px ${H * 0.007}px rgba(0,0,0,.4))`}}>
      <div style={{position: 'absolute', inset: 0, background: bg, clipPath: 'polygon(1% 4%, 98% 0%, 100% 96%, 0% 100%)'}} />
      <div style={{position: 'relative', padding: `${fs * 0.04}px ${fs * 0.16}px`, fontFamily: font, fontWeight: 800, fontSize: fs, lineHeight: 1.0, color: fg, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
        {prefix}
        {countUp(step, value, 8, digits)}
        {suffix}
      </div>
    </div>
  );
};

/** one candidate's bar: a printed paper strip that grows on the clock, number chip riding its end */
export const PaperBar: React.FC<{step: number; name: string; pct: number; color: string; y: number; scale?: number; onDark?: boolean; digits?: number; displayValue?: number; suffix?: string; valueSize?: number; font?: string}> = ({step, name, pct, color, y, scale = 1.1, onDark = false, digits = 1, displayValue = pct, suffix = '%', valueSize = 4.6, font = FONT.grotesk}) => {
  const {height: H} = useVideoConfig();
  if (step < 0) return null;
  const grow = 1 - (1 - Math.min(1, step / 7)) ** 3;
  const w = pct * scale * grow;
  return (
    <>
      <HeadlineStrip text={name} step={step} sizePctH={3.2} x={8} y={y} bg={onDark ? C.paper : C.ink} fg={onDark ? C.ink : C.paper} rot={-2} font={font} />
      <div style={{position: 'absolute', left: '8%', top: `${y + 5}%`, width: `${w}%`, height: '6.4%', filter: `url(#torn) drop-shadow(0 ${H * 0.006}px ${H * 0.007}px rgba(0,0,0,.4))`}}>
        <div style={{position: 'absolute', inset: 0, background: color}} />
        <div style={{position: 'absolute', inset: 0, ...dotScreen(H)}} />
      </div>
      <PaperNumber step={step - 2} value={displayValue} suffix={suffix} font={font} digits={digits} x={8 + w + 2} y={y + 5.6} size={valueSize} bg={onDark ? C.yellow : C.paper} fg={C.ink} />
    </>
  );
};


/** paper card: torn sticker edge + shadow */
export const PaperCard: React.FC<{x: number; y: number; w: number; h: number; rot?: number; step: number; color?: string; children?: React.ReactNode}> = ({x, y, w, h, rot = 0, step, color = C.paper, children}) => {
  const {height: H} = useVideoConfig();
  if (step < 0) return null;
  return (
    <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, transform: `rotate(${rot}deg) scale(${SLAP[Math.min(step, 3)]})`, filter: `url(#stickerTorn) drop-shadow(0 ${H * 0.007}px ${H * 0.009}px rgba(0,0,0,.4))`}}>
      <div style={{position: 'absolute', inset: 0, background: color}} />
      {children}
    </div>
  );
};


export type PaperSegment = {label: string; pct: number; color: string};
/** split bar: 蔣 (blue) left · grey middle · 沈 (green) right, labels inside each segment */
export const PaperSplitBar: React.FC<{step: number; segs: PaperSegment[]; x: number; y: number; w: number; h: number; font?: string}> = ({step, segs, x, y, w, h, font=FONT.grotesk}) => {
  const {height: H} = useVideoConfig();
  if (step < 0) return null;
  const total = segs.reduce((a, b) => a + b.pct, 0);
  const shown = Math.min(segs.length, Math.floor(step / 2) + 1);
  return (
    <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, display: 'flex', filter: `url(#torn) drop-shadow(0 ${H * 0.005}px ${H * 0.006}px rgba(0,0,0,.35))`}}>
      {segs.map((sg, i) => (
        <div key={i} style={{position: 'relative', width: `${(sg.pct / total) * 100}%`, height: '100%', opacity: i < shown ? 1 : 0}}>
          <div style={{position: 'absolute', inset: 0, background: sg.color}} />
          <div style={{position: 'absolute', inset: 0, ...dotScreen(H)}} />
          {sg.label ? (
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontWeight: 900, fontSize: H * h * 0.0055, color: C.paper, whiteSpace: 'nowrap'}}>{sg.label}</div>
          ) : null}
        </div>
      ))}
    </div>
  );
};
