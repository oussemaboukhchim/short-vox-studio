import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {VoxProStage, VoxProStrip, VoxHandDrawnCircle} from '../../engine/vox/VoxProTactile';
import {CinemaStage, type CinemaShotCut, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions, type VoxCaptionCue} from '../../engine/vox/VoxCaptions';
import {VoxPaperSheet,VoxManuscriptOverlay} from '../../engine/vox/VoxOverlays';
import {VoxTornSplitScreen} from '../../engine/vox/VoxTornSplitScreen';
import {VoxCamera} from '../../engine/collage/camera';
import {SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import {KhalidVoxOpeningScene} from './KhalidVoxOpeningV2';
import beatsData from './vox-beats-v2.json';
import alignment from './alignment.json';

type Beat={from:number;to:number;src:string;kind:string;title?:string;sub?:string;source?:string;second?:string;rows?:string[];lines?:string[]};
const beats:Beat[]=beatsData;
const fps=24;
const totalFrames=23885;
const f=(t:number)=>Math.round(t*fps);
const duration=totalFrames/fps;
const red='#a33426',cream='#f5e9cc',yellow='#efd34b',ink='#2d2016';
const chapterFrames=[1125,4224,7058,11848,16026,20725];
const chapterNum=(t:number)=>chapterFrames.filter(x=>f(t)>=x).length+1;
const cutSet:CinemaShotCut[]=beats.map((b,i)=>({
  from:b.from,to:b.to,src:b.src,
  s0:i%4===0?1.14:1.04,s1:i%4===0?1.055:1.15,
  x0:i%2===0?-15:16,x1:i%2===0?22:-20,y0:6,y1:-8
}));
const all=alignment.map(([text,start,end])=>({text:String(text),start:Number(start),end:Number(end)}));
const cues:VoxCaptionCue[]=[];
let j=44;
while(j<all.length){
  let k=j+1;
  while(k<all.length && k-j<5 && all[k].start-all[k-1].end<0.6 && all[k].end-all[j].start<3.0 && !/[.؟،؛»]$/.test(all[k-1].text))k++;
  const words=all.slice(j,k);
  cues.push({start:words[0].start,end:words[words.length-1].end,words});
  j=k;
}
const hidden=[{from:364.16,to:370.62},{from:399.75,to:402.86},{from:709.07,to:712.8},{from:835,to:842.01},{from:982.15,to:duration}];
const size=(t:string|undefined,max=64,min=36)=>Math.max(min,Math.min(max,Math.round(1320/Math.max(8,(t??'').length))));
const rowAt=(b:Beat,i:number)=>{
 const explicit:Record<string,number[]>={'184':[184,190.4,194.7],'300.62':[303.7,309.8,313.3],'529.47':[538,542.4,545.3],'409.65':[409.65,413.1,416.37]};
 return explicit[String(b.from)]?.[i]??(b.from+.45+i*Math.min(4,(b.to-b.from-.8)/Math.max(1,b.rows?.length??1)));
};
const Source=({b}: {b:Beat})=>b.source?<ArabicText face="plex" style={{position:'absolute',right:92,bottom:42,fontSize:29,color:'#f9eedf',textShadow:'2px 3px 7px #160d05',zIndex:34}}>{b.source}</ArabicText>:null;
const Strip=({b,sub=false,side='right',top=100}:{b:Beat;sub?:boolean;side?:'left'|'right';top?:number})=>{
 const text=sub?b.sub:b.title;if(!text)return null;
 return <VoxProStrip bg={sub?cream:yellow} fontSize={size(text,sub?48:70,sub?32:44)} rotate={sub?1.4:-1.5} enterFrame={f(b.from+(sub?2.0:0.12))} style={{position:'absolute',[side]:115,top,zIndex:20}}>{text}</VoxProStrip>;
};
const Photo=({b,side='left'}:{b:Beat;side?:'left'|'right'})=>{
 const frame=useCurrentFrame(), t=frame/fps;
 const local=frame-f(b.from);
 const env=windowEnvelope(t,b,.4,.22);
 const sizePx=side==='left'?870:840;
 return <AbsoluteFill style={{opacity:env}}>
  <VoxCamera frame={local} fps={fps} drift={.0025} keys={[{at:0,cx:50,cy:48,scale:1.01},{at:f(b.to-b.from),cx:side==='left'?48:52,cy:50,scale:1.045}]}>
    <div style={{position:'absolute',[side]:130,top:174,width:sizePx,height:570,padding:'18px 18px 72px',background:cream,transform:`rotate(${side==='left'?-4:3}deg)`,boxShadow:'16px 23px 35px #180d08b0',boxSizing:'border-box',filter:'url(#tornFibre)'}}>
      <Img src={staticFile(b.second??b.src)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
      <ArabicText style={{fontSize:33,color:ink,textAlign:'center',marginTop:8}}>تَصْوِيرٌ تَخَيُّلِيٌّ</ArabicText>
    </div>
    <Strip b={b} side={side==='left'?'right':'left'} top={236}/>
    <Strip b={b} sub side={side==='left'?'right':'left'} top={390}/>
  </VoxCamera>
 </AbsoluteFill>;
};
const Paper=({b}:{b:Beat})=>{
 const frame=useCurrentFrame(),t=frame/fps;
 const env=windowEnvelope(t,b,.45,.25);
 const local=frame-f(b.from);
 const rows=b.rows??[];
 const isCompare=b.kind==='compare',chain=b.kind==='chain';
 const tilt=b.kind==='paper'?-1.7:0.7;
 return <AbsoluteFill style={{opacity:env,display:'flex',alignItems:'center',justifyContent:'center'}}>
  <VoxCamera frame={local} fps={fps} drift={.0018} keys={[{at:0,cx:50,cy:48,scale:1.02},{at:f(b.to-b.from),cx:50,cy:50,scale:1.06}]}>
   <VoxPaperSheet style={{position:'absolute',left:215,top:127,width:1490,height:650,transform:`rotate(${tilt}deg)`,filter:'url(#tornFibre)'}}>
    <div style={{position:'relative',height:'100%',padding:'51px 64px',boxSizing:'border-box',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:22}}>
      <VoxProStrip bg={red} color="#fff1d9" fontSize={size(b.title,56,37)} rotate={-1} enterFrame={f(b.from+.15)}>{b.title}</VoxProStrip>
      {rows.length===0&&<div style={{display:'flex',alignItems:'center',gap:46,justifyContent:'center',width:'100%',marginTop:15}}>
        <div style={{width:660,background:'#fff4dc',padding:13,transform:'rotate(3.5deg)',boxShadow:'8px 12px 20px #4c342675'}}>
         <Img src={staticFile(b.second??b.src)} style={{width:660,height:353,objectFit:'cover'}}/>
        </div>
        <ArabicText style={{color:ink,fontSize:size(b.sub,53,38),lineHeight:1.8,maxWidth:600,textAlign:'center',fontWeight:700}}>{b.sub}</ArabicText>
      </div>}
      {chain&&<div style={{display:'flex',flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:15,marginTop:50}}>
        {rows.map((r,i)=><div key={r} style={{display:'flex',alignItems:'center',gap:16,flexDirection:'row-reverse'}}>
          <VoxProStrip bg={i===0?yellow:cream} rotate={i%2===0?-1:1} fontSize={44} enterFrame={f(rowAt(b,i))}>{r}</VoxProStrip>
          {i<rows.length-1&&t>=rowAt(b,i+1)&&<div style={{width:80,height:7,background:red,transform:'rotate(-1deg)'}}/>}
        </div>)}
      </div>}
      {!chain&&rows.map((r,i)=>{
        if(isCompare){
          const a=r.split(' | ');
          return <div key={r} style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:40,width:'94%',direction:'rtl'}}>
            {a.map((v,k)=><VoxProStrip key={v+k} enterFrame={f(rowAt(b,i))} bg={k===0?cream:yellow} rotate={k===0?1:-1} fontSize={size(v,48,31)} padding="10px 25px" style={{textAlign:'center'}}>{v}</VoxProStrip>)}
          </div>;
        }
        return <VoxProStrip key={r} bg={i===1?yellow:cream} rotate={i%2===0?-1.5:1} fontSize={size(r,51,36)} enterFrame={f(rowAt(b,i))} entrance="stamp">{r}</VoxProStrip>;
      })}
    </div>
   </VoxPaperSheet>
  </VoxCamera>
 </AbsoluteFill>;
};
const NameCards=({b}:{b:Beat})=>{
 const frame=useCurrentFrame(),t=frame/fps;
 const rows=b.rows??[];
 return <AbsoluteFill>
  <VoxProStrip bg={red} color="#fff1d9" fontSize={58} rotate={-1.4} enterFrame={f(b.from+.15)} style={{position:'absolute',left:120,top:104}}>{b.title}</VoxProStrip>
  <div style={{position:'absolute',left:120,top:235,width:835,display:'flex',flexDirection:'column',alignItems:'flex-end',gap:40}}>
   {rows.map((r,i)=>{
    const active=t>=rowAt(b,i)&&t<(i+1<rows.length?rowAt(b,i+1):b.to);
    return <VoxProStrip key={r} bg={active?yellow:cream} rotate={i%2===0?-1.4:1.2} fontSize={size(r,65,45)} enterFrame={f(rowAt(b,i))} entrance="stamp">{r}</VoxProStrip>;
   })}
  </div>
 </AbsoluteFill>;
};
const QuoteCard=({b}:{b:Beat})=>{
 const frame=useCurrentFrame(),t=frame/fps;
 const env=windowEnvelope(t,b,.28,.25),ls=b.lines??[];
 const h=ls.length===1?380:470,span=Math.max(.5,(b.to-b.from-.55)/Math.max(1,ls.length));
 return <AbsoluteFill style={{opacity:env,display:'flex',alignItems:'center',justifyContent:'center'}}>
  <VoxPaperSheet style={{position:'absolute',left:275,top:245,width:1370,height:h,transform:`rotate(-1.1deg) scale(${.98+.04*env+.03*Math.min(1,(t-b.from)/(b.to-b.from))})`,filter:'url(#tornFibre)'}}>
   <div style={{position:'relative',height:'100%',boxSizing:'border-box',padding:'40px 55px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:23}}>
    <VoxProStrip bg={red} color="#fff1d9" fontSize={43} rotate={-1} enterFrame={f(b.from+.05)}>{b.title??'الرِّوَايَةُ'}</VoxProStrip>
    {ls.map((text,i)=>{
      const start=b.from+.23+i*span;
      const progress=interpolate(t,[start,start+span],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
      return <div key={i} style={{position:'relative',padding:'0 18px 6px'}}>
        <div style={{position:'absolute',left:0,right:0,top:'20%',bottom:'12%',background:yellow,mixBlendMode:'multiply',transformOrigin:'right center',transform:`scaleX(${progress})`}}/>
        <ArabicText style={{position:'relative',fontSize:size(text,94,60),fontWeight:700,lineHeight:1.45,color:'#24190f'}}>{text}</ArabicText>
      </div>;
    })}
   </div>
  </VoxPaperSheet>
 </AbsoluteFill>;
};
const End=({b}:{b:Beat})=><AbsoluteFill style={{background:'linear-gradient(0deg,#130b05b5,#1f140b25)'}}>
 <VoxProStrip bg={yellow} fontSize={77} enterFrame={f(b.from)} style={{position:'absolute',top:160,right:115}}>خَالِدُ بْنُ الْوَلِيدِ</VoxProStrip>
 <VoxProStrip fontSize={44} enterFrame={f(b.from+1.1)} style={{position:'absolute',top:285,right:125}}>رَضِيَ اللَّهُ عَنْهُ</VoxProStrip>
 <div style={{position:'absolute',right:110,top:480,background:'#1c130cbd',padding:'27px 40px',maxWidth:860}}>
  <ArabicText style={{fontSize:43,color:cream,textAlign:'right'}}>المصادر: صحيح البخاري وصحيح مسلم</ArabicText>
  <ArabicText face="plex" style={{fontSize:29,color:'#f7e6cb',textAlign:'right',marginTop:15}}>المراجع التفصيلية في وصف الفيديو · تصوير تاريخي تخيلي</ArabicText>
 </div>
</AbsoluteFill>;

const KhalidDocumentaryV2=()=>{
 const frame=useCurrentFrame(),t=frame/fps;
 const active=beats.find(x=>t>=x.from&&t<x.to)??beats[beats.length-1];
 const idx=beats.indexOf(active);
 const b=active;
 const quote=b.kind==='quote';
 const board=['paper','compare','chain'].includes(b.kind);
 const env=windowEnvelope(t,b,.3,.3);
 const chapter=b.kind==='chapter';
 return <AbsoluteFill>
   {frame<597?<KhalidVoxOpeningScene withAudio={false}/>:<VoxProStage filmGrain={.055} filmVignette={.38}>
      <CinemaStage cuts={cutSet} overlayStrength={quote?env*.36:board?env*.48:b.kind==='photo'?env*.16:b.kind==='cards'?env*.12:0} dust/>
      <AbsoluteFill style={{background:'linear-gradient(0deg,#10090598,transparent 31%,transparent 85%,#160b0530)',pointerEvents:'none'}}/>
      {(b.kind==='label'||chapter)&&<>
       <Strip b={b} side={idx%4===1?'left':'right'} top={chapter?165:114}/>
       <Strip b={b} sub side={idx%4===1?'left':'right'} top={chapter?300:242}/>
       {chapter&&<ArabicText face="plex" style={{position:'absolute',right:110,top:95,color:'#f7e9ce',fontSize:30,textShadow:'2px 2px 5px #27140b'}}>الفصل {chapterNum(t)} · من سِيَرِ الصَّحَابَةِ</ArabicText>}
      </>}
      {b.kind==='photo'&&<Photo b={b} side={idx%2===0?'left':'right'}/>}
      {board&&<Paper b={b}/>}
      {b.kind==='cards'&&<NameCards b={b}/>}
      {b.kind==='split'&&b.second&&<VoxTornSplitScreen from={b.from} to={b.to} ripAt={b.from+.6} leftSrc={b.second} leftLabel={b.title} rightLabel={b.sub}/>}
      {quote&&<QuoteCard b={b}/>}
      {b.kind==='end'&&<End b={b}/>}
      <VoxCaptions cues={cues} hideRanges={hidden} tactile top={858} fontSize={54}/>
      <Source b={b}/>
      {chapterFrames.map(c=>Math.abs(frame-c)<17?<SlantedSheet key={c} frame={frame} start={c-6} color={cream} dur={14} autoUnmount/>:null)}
   </VoxProStage>}
   <NarrationTrack file="generated/01-long-01/native/voice.flac"/>
 </AbsoluteFill>;
};
export const khalidDocumentaryV2={id:'KhalidDocumentaryV2',component:KhalidDocumentaryV2,width:1920,height:1080,fps,durationInFrames:totalFrames};
