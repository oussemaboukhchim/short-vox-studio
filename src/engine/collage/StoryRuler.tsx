// Generalized from YearRuler in the upstream biographies: a line, advancing ink, ticks and a moving dot.
import React from 'react';
import {useVideoConfig} from 'remotion';
export const StoryRuler:React.FC<{frame:number;seconds:number;dark?:boolean;font?:string}>=({frame,seconds,dark=false,font="DejaVu Sans Mono"})=>{
 const {width:W,height:H,fps}=useVideoConfig();const p=Math.min(1,frame/(seconds*fps-1));
 const x0=W*.08,x1=W*.92,y=H*.805,ink=dark?'#DDD6C8':'#38352D';
 return <svg width={W} height={H} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
  <line x1={x0} x2={x1} y1={y} y2={y} stroke={ink} strokeWidth={3} opacity={.45}/>
  {[0,5,10,15,20,25,30].filter(s=>s<=seconds).map(s=><g key={s}><line x1={x0+s/seconds*(x1-x0)} x2={x0+s/seconds*(x1-x0)} y1={y-7} y2={y+7} stroke={ink} strokeWidth={3}/><text x={x0+s/seconds*(x1-x0)} y={y+39} fill={ink} fontFamily={font} fontSize={23} textAnchor="middle">{s}s</text></g>)}
  <line x1={x0} x2={x0+p*(x1-x0)} y1={y} y2={y} stroke={dark?'#FFF200':'#B72E25'} strokeWidth={7}/>
  <circle cx={x0+p*(x1-x0)} cy={y} r={10} fill={dark?'#FFF200':'#B72E25'} stroke={dark?'#141C24':'#EEE7D7'} strokeWidth={3}/>
 </svg>;
};
