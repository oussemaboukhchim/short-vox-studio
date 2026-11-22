import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useVideoConfig} from 'remotion';

const clamp = {extrapolateLeft:'clamp', extrapolateRight:'clamp'} as const;
export const progress = (frame:number, start:number, end:number) =>
  interpolate(frame, [start,end], [0,1], clamp);

/** Frame-driven primitives remain deterministic in both Studio and rendered frames. */
export const PaperStage: React.FC<{tone?:'cream'|'navy';children?:React.ReactNode}> = ({tone='cream',children}) => {
  const dark=tone==='navy';
  return <AbsoluteFill style={{background:dark?'#1b2938':'#efe0bd',overflow:'hidden'}}>
    <Img src={staticFile('question/background.jpg')} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:dark?.12:.34,filter:dark?'grayscale(1)':'sepia(.5)'}}/>
    <svg width="1920" height="1080" style={{position:'absolute',inset:0}}>
      <defs><pattern id="explainer-dots" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill={dark?'#ead9ae':'#36271f'} opacity=".13"/></pattern></defs>
      <rect width="1920" height="1080" fill="url(#explainer-dots)"/>
      <circle cx={dark?350:1480} cy="400" r="560" fill={dark?'#2d4050':'#f8edcf'} opacity=".55"/>
      <path d={dark?'M0 790 L1920 520 L1920 1080 L0 1080Z':'M0 850 L1920 620 L1920 1080 L0 1080Z'} fill={dark?'#a83c2b':'#d3b485'} opacity=".58"/>
    </svg>
    {children}
  </AbsoluteFill>;
};

type CutoutProps = {src:string;x:number;y:number;width:number;frame:number;start?:number;fromX?:number;rotate?:number;scale?:number;drift?:number;opacity?:number;zIndex?:number};
/** Position and entrance are specified in composition coordinates and absolute frames. */
export const PaperCutout: React.FC<CutoutProps> = ({src,x,y,width,frame,start=0,fromX=0,rotate=0,scale=1,drift=0,opacity=1,zIndex=1}) => {
  const {fps}=useVideoConfig();
  const elapsed=frame-start;
  const entrance=spring({frame:Math.max(0,elapsed),fps,config:{damping:18,stiffness:110,mass:.8}});
  const alpha=elapsed<0?0:progress(elapsed,0,5)*opacity;
  return <Img src={staticFile(src)} style={{position:'absolute',left:x+(1-entrance)*fromX,top:y+Math.sin(elapsed*.035)*drift,width,opacity:alpha,zIndex,transform:`rotate(${rotate}deg) scale(${scale*(.94+.06*entrance)})`,transformOrigin:'50% 60%',filter:'drop-shadow(10px 13px 1px #2a1c174d)'}}/>;
};

export type SpokenWord={text:string;start:number;end:number};
export type SpeechCue=SpokenWord[];
/** Arabic words are kept intact; timing is in seconds from the supplied narration. */
export const SpeechTiles: React.FC<{frame:number;cues:SpeechCue[]}> = ({frame,cues}) => {
  const {fps}=useVideoConfig();
  const t=frame/fps;
  const cue=cues.find(group=>t>=group[0].start&&t<group[group.length-1].end);
  if(!cue)return null;
  const enter=progress(t-cue[0].start,0,.12);
  return <div lang="ar" dir="rtl" style={{position:'absolute',zIndex:30,left:125,right:125,bottom:65,display:'flex',justifyContent:'center',alignItems:'center',gap:3,transform:`translateY(${(1-enter)*12}px)`,opacity:enter,filter:'drop-shadow(4px 6px 0 #23191555)'}}>
    {cue.map((word,i)=><span key={i} style={{display:'inline-block',whiteSpace:'nowrap',padding:'0 15px 5px',fontFamily:'Factory Arabic, serif',fontSize:68,fontWeight:700,lineHeight:1.45,color:'#211b18',background:t>=word.start&&t<word.end?'#efc746':'#f4e7ca',transform:`rotate(${[.8,-.8,.4,-.4][i%4]}deg)`,clipPath:'polygon(1% 4%,25% 1%,55% 3%,80% 0%,99% 4%,100% 96%,70% 100%,40% 97%,0% 95%)'}}>{word.text}</span>)}
  </div>;
};

/** Compact in-frame subscribe button. `start` is an absolute composition frame. */
export const PaperSubscribeButton: React.FC<{frame:number;start:number}> = ({frame,start}) => {
  const {fps}=useVideoConfig();
  const elapsed=frame-start;
  if(elapsed<0)return null;
  const entrance=spring({frame:elapsed,fps,config:{damping:15,stiffness:140,mass:.55}});
  const click=progress(elapsed,34,39)*(1-progress(elapsed,43,49));
  const bellSwing=Math.sin(Math.max(0,elapsed-38)*.8)*8*click;
  return <div dir="rtl" lang="ar" style={{position:'absolute',zIndex:40,right:92,bottom:255,width:405,height:108,opacity:progress(elapsed,0,4),transform:`translate(${(1-entrance)*85}px,${(1-entrance)*12}px) scale(${.92+.08*entrance+.06*click})`,transformOrigin:'right center',filter:'drop-shadow(8px 10px 0 #171b2155)'}}>
    <div style={{position:'absolute',inset:0,background:'#e9c655',clipPath:'polygon(2% 7%,97% 1%,100% 92%,4% 100%)',transform:'rotate(-1deg)'}}/>
    <div style={{position:'absolute',inset:'7px 9px',background:'#9f3329',clipPath:'polygon(1% 5%,98% 0,100% 94%,0 100%)',display:'flex',alignItems:'center',justifyContent:'center',gap:15,color:'#fff1d4',fontFamily:'Factory Arabic,serif',fontSize:43,fontWeight:800}}>
      <span style={{whiteSpace:'nowrap'}}>اشترك في القناة</span>
      <svg width="55" height="60" viewBox="0 0 55 60" style={{flex:'none',transform:`rotate(${bellSwing}deg) scale(${1+.12*click})`,transformOrigin:'50% 25%'}} aria-hidden="true">
        <path d="M27 6 C16 6 13 16 13 26 L13 38 L7 45 L48 45 L42 38 L42 26 C42 16 38 6 27 6Z" fill="#f3cf55" stroke="#f7e8c8" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M22 50 C23 57 32 57 33 50" fill="none" stroke="#f7e8c8" strokeWidth="4" strokeLinecap="round"/>
        <path d="M3 17 L8 20 M51 17 L46 20" stroke="#f3cf55" strokeWidth="3" strokeLinecap="round" opacity={click}/>
      </svg>
    </div>
    <svg width="38" height="48" viewBox="0 0 38 48" style={{position:'absolute',right:69,top:51,opacity:progress(elapsed,23,28)*(1-progress(elapsed,51,57)),transform:`translateY(${(1-progress(elapsed,23,28))*18}px)`}} aria-hidden="true">
      <path d="M4 2 L4 32 L12 24 L19 42 L25 39 L18 21 L31 22 Z" fill="#f9eed5" stroke="#203044" strokeWidth="3" strokeLinejoin="round"/>
    </svg>
  </div>;
};
