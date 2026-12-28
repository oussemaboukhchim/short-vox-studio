import {AbsoluteFill,Composition,registerRoot,staticFile,useCurrentFrame,interpolate} from 'remotion';
// Standalone opening reel, frames 0–363. Audio is muxed from the continuous master.
const Opening=()=>{
 const f=useCurrentFrame();
 const ramp=(start:number,len=16)=>interpolate(f,[start,start+len],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 const gold='#f2bd66', paper='#fff2d6';
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at 60% 35%,#234948,#0a2124 76%)',color:paper,fontFamily:'Plex',direction:'rtl'}}>
 <style>{`@font-face{font-family:Plex;src:url(${staticFile('fonts/IBMPlexSansArabic-SemiBold.ttf')})}`}</style>
 <svg width="1920" height="1080" style={{position:'absolute'}}>
 {Array.from({length:26},(_,i)=><path key={i} d={`M -80 ${i*20+420} Q 310 ${i*38-300+f*.2} 790 ${i*33+180} T 2100 ${i*28+40}`} fill="none" stroke="#a3beac" opacity=".09" strokeWidth="2"/>)}
 </svg>
 <div style={{position:'absolute',right:133,top:79,fontSize:39,color:gold}}>مُؤْتَة　 /　 رواية الراية</div>
 <div style={{position:'absolute',left:133,top:87,fontSize:31,direction:'ltr',letterSpacing:7}}>01　—　07</div>
 <div style={{position:'absolute',top:182,right:130,left:130,borderTop:'2px solid #c5c5a466'}}/>
 <div style={{opacity:1-ramp(229,12)}}>
 {['زيد بن حارثة','جعفر بن أبي طالب','عبد الله بن رواحة'].map((name,i)=>{
 const a=ramp([128,148,174][i],9), b=ramp([148,174,200][i],10);
 return <div key={name} style={{position:'absolute',right:188+i*540,top:180+55*ramp(i*10,26)+25*b,opacity:(.1+.9*ramp(i*10,26))*(1-.4*b),width:465,height:490,textAlign:'center',background:a>b?'linear-gradient(105deg,#ae7036,#e4b365,#b47e40)':'linear-gradient(105deg,#d8c6a8,#fbedd1,#cfbea0)',clipPath:'polygon(0 0,100% 0,100% 100%,50% 87%,0 100%)',color:'#132d2f'}}>
 <div style={{fontSize:88,marginTop:55}}>{['١','٢','٣'][i]}</div><div style={{fontSize:46}}>{name}</div><div style={{fontSize:30,marginTop:14}}>رضي الله عنه</div></div>})}
 <div style={{position:'absolute',top:840,width:'100%',textAlign:'center',fontSize:54}}>{f<194?'ترتيب الإمرة':'استُشهد الثلاثة'}</div></div>
 <div style={{position:'absolute',top:318,width:'100%',textAlign:'center',opacity:ramp(234,12)}}>
 <div style={{fontSize:63,color:gold}}>مَن حمل الراية بعد الثلاثة؟</div>
 <div style={{opacity:ramp(285,21),transform:'translateY('+32*(1-ramp(285,21))+'px)'}}><div style={{fontSize:138}}>خالد بن الوليد</div><div style={{fontSize:48}}>رَضِيَ اللَّهُ عَنْهُ</div></div></div>
 <div style={{position:'absolute',bottom:58,left:133,fontSize:30,color:'#bdc9bc'}}>صحيح البخاري　 /　 {f<234?'٤٢٦١':'٣٠٦٣'}</div>
 </AbsoluteFill>
};
registerRoot(()=> <Composition id="KhalidOpening" component={Opening} width={1920} height={1080} fps={24} durationInFrames={364}/>);
