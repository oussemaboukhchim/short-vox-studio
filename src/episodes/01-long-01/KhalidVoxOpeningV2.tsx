import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {VoxProStage, VoxProStrip, VoxHandDrawnCircle} from '../../engine/vox/VoxProTactile';
import {CinemaStage, type CinemaShotCut, windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxCaptions, type VoxCaptionCue} from '../../engine/vox/VoxCaptions';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxCamera} from '../../engine/collage/camera';
import {InkBlackout, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import alignment from './alignment.json';

const fps=24;
const seconds=24.875;
const f=(t:number)=>Math.round(t*fps);
const asset=(n:number)=>`generated/01-long-01/opening-v2/shot-${String(n).padStart(2,'0')}.jpg`;
const cuts:CinemaShotCut[]=[
  {from:0,to:5.46,src:'generated/01-long-01/opening-v2/hero.png',s0:1.015,s1:1.075,x0:0,x1:13,y0:4,y1:23},
  {from:5.46,to:12,src:asset(2),s0:1.05,s1:1.24,x0:17,x1:-32},
  {from:12,to:15.52,src:asset(1),s0:1.30,s1:1.14,x0:-38,x1:-5},
  {from:15.52,to:18.84,src:asset(4),s0:1.03,s1:1.13,x0:-15,x1:22},
  {from:18.84,to:seconds,src:asset(3),s0:1.06,s1:1.15,x0:25,x1:-20},
];
// Word timing from the locked original master; these are script-aligned, not a new TTS take.
const words=alignment.slice(0,44).map(([text,start,end])=>({text:String(text),start:Number(start),end:Number(end)}));
const groups=[[0,2],[2,7],[7,9],[9,12],[12,15],[15,18],[18,20],[20,25],[25,27],[27,30],[30,33],[33,35],[35,39],[39,44]];
const cues:VoxCaptionCue[]=groups.map(([a,b])=>{const w=words.slice(a,b);return {start:w[0].start,end:w[w.length-1].end,words:w};});
const names=['زَيْدُ بْنُ حَارِثَةَ','جَعْفَرُ بْنُ أَبِي طَالِبٍ','عَبْدُ اللَّهِ بْنُ رَوَاحَةَ'];
const starts=[7.02,7.92,9.3];
const paperColor='#f5e9cc';
const red='#a53325';

export const KhalidVoxOpeningScene=({withAudio=true}:{withAudio?:boolean})=>{
  const frame=useCurrentFrame(),t=frame/fps;
  const boardEnv=windowEnvelope(t,{from:12,to:15.52},.25,.17);
  return <VoxProStage filmGrain={.055} filmVignette={.38}>
    <CinemaStage cuts={cuts} overlayStrength={Math.max(boardEnv*.42,t>=18.84?.27:0)} dust />
    <AbsoluteFill style={{background:'linear-gradient(0deg,#100905a0,transparent 33%,transparent 85%,#160b0550)',pointerEvents:'none'}}/>
    {t<3.9&&<>
      <VoxProStrip entrance="none" bg="#efd34b" fontSize={76} style={{position:'absolute',top:120,right:135}} rotate={-2}>الاسْمُ الرَّابِعُ؟</VoxProStrip>
      <VoxProStrip bg={paperColor} enterFrame={f(1.48)} fontSize={48} rotate={1} style={{position:'absolute',top:235,right:142}}>ثَلَاثَةُ أَسْمَاءٍ قَبْلَ مُؤْتَةَ</VoxProStrip>
    </>}
    {t>=3.9&&t<5.46&&<VoxProStrip enterFrame={f(3.9)} bg="#efd34b" fontSize={62} style={{position:'absolute',right:140,top:140}}>مُؤْتَةُ</VoxProStrip>}
    {t<5.46&&<ArabicText face="plex" style={{position:'absolute',top:720,right:115,color:'#fff3d5',fontSize:29,textShadow:'2px 3px 5px #241308'}}>تصوير تخيلي</ArabicText>}
    {t>=5.46&&t<12&&<>
      <VoxProStrip enterFrame={f(5.46)} fontSize={54} bg={red} color="#fff5d8" rotate={-1.3} style={{position:'absolute',left:100,top:102}}>حَامِلُو الرَّايَةِ الثَّلَاثَةُ</VoxProStrip>
      <div style={{position:'absolute',left:110,top:250,width:790,display:'flex',flexDirection:'column',gap:36,alignItems:'flex-end'}}>
      {names.map((name,i)=>{
        const active=t>=starts[i]&&t<(starts[i+1]??10.18);
        return <VoxProStrip key={name} enterFrame={f(starts[i])} entrance="stamp" rotate={i===1?1:-1.7} bg={active?'#efd34b':paperColor} fontSize={62} style={{opacity:t>=10.18?.72:1}}>{name}</VoxProStrip>;
      })}
      </div>
      {t>=10.18&&<VoxProStrip bg={red} color="#fff1d2" fontSize={49} enterFrame={f(10.18)} rotate={-2} style={{position:'absolute',left:330,top:710}}>اسْتُشْهِدَ الثَّلَاثَةُ</VoxProStrip>}
      <ArabicText face="plex" style={{position:'absolute',right:92,top:87,color:'#ffecd0',fontSize:29,textShadow:'2px 3px 6px #160b05'}}>صحيح البخاري · ٤٢٦٢</ArabicText>
    </>}
    {boardEnv>0&&<AbsoluteFill style={{opacity:boardEnv}}>
      <VoxCamera frame={frame-f(12)} fps={fps} keys={[{at:0,cx:50,cy:48,scale:1.05},{at:f(3.5),cx:50,cy:50,scale:1.15}]} drift={0}>
        <VoxPaperSheet style={{position:'absolute',left:260,top:145,width:1400,height:632,transform:'rotate(-1.6deg)',filter:'url(#tornFibre)'}}>
          <div style={{position:'relative',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'75px 95px',height:'100%',boxSizing:'border-box'}}>
            <div style={{display:'flex',flexDirection:'column',alignItems:'end',gap:21}}>
              {names.map((name,i)=><ArabicText key={name} style={{fontSize:51,color:'#35241a',padding:'2px 12px',borderBottom:'2px solid #9f8064'}}> {i+1}. {name}</ArabicText>)}
              <VoxProStrip enterFrame={f(13.5)} fontSize={48} bg="#efd34b">٤. مَنْ؟</VoxProStrip>
            </div>
            <Img src={staticFile(asset(2))} style={{width:560,height:348,objectFit:'cover',border:'14px solid #fff2d9',transform:'rotate(5deg)',boxShadow:'8px 12px 18px #4b2a2675'}}/>
          </div>
        </VoxPaperSheet>
        <VoxHandDrawnCircle cx={596} cy={651} rx={170} ry={65} color={red} strokeWidth={10} progress={interpolate(t,[13.55,14.3],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}/>
      </VoxCamera>
    </AbsoluteFill>}
    {t>=15.52&&t<18.84&&<>
      <VoxProStrip bg="#efd34b" fontSize={68} enterFrame={f(15.52)} rotate={-1.6} style={{position:'absolute',right:100,top:135}}>خَالِدُ بْنُ الْوَلِيدِ</VoxProStrip>
      <VoxProStrip fontSize={36} enterFrame={f(17.12)} rotate={1} style={{position:'absolute',right:100,top:242}}>رَضِيَ اللَّهُ عَنْهُ</VoxProStrip>
      <ArabicText face="plex" style={{position:'absolute',right:95,top:352,color:'#ffecd0',fontSize:27,textShadow:'3px 2px 5px #211007'}}>تصوير تخيلي · صحيح البخاري ٣٠٦٣</ArabicText>
    </>}
    {t>=18.84&&<>
      <VoxCamera fps={fps} frame={frame-f(18.84)} keys={[{at:0,cx:50,cy:49,scale:1},{at:f(6),cx:52,cy:50,scale:1.045}]} drift={0}>
        <div style={{position:'absolute',left:125,top:177,width:785,height:530,background:'#f5e9cc',padding:'18px 18px 75px',transform:'rotate(-4deg)',boxShadow:'12px 18px 32px #160d08bc',boxSizing:'border-box',filter:'url(#tornFibre)'}}>
          <Img src={staticFile(asset(4))} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
          <ArabicText style={{fontSize:35,textAlign:'center',marginTop:8,color:'#3c2719'}}>خَالِدُ بْنُ الْوَلِيدِ · تصوير تخيلي</ArabicText>
        </div>
        <VoxProStrip bg="#efd34b" fontSize={63} enterFrame={f(19.72)} style={{position:'absolute',right:115,top:232}} rotate={1.2}>حَامِلُ الرَّايَةِ</VoxProStrip>
        <VoxProStrip bg={red} color="#fff5d8" fontSize={54} enterFrame={f(22.44)} style={{position:'absolute',right:135,top:383}} rotate={-2}>فِي صَفِّ قُرَيْشٍ مِنْ قَبْلُ</VoxProStrip>
      </VoxCamera>
    </>}
    <SlantedSheet frame={frame} start={f(12)-6} color="#ebdcb9" autoUnmount/>
    <InkBlackout frame={frame} start={f(15.52)-5} dur={10} autoUnmount/>
    <VoxCaptions cues={cues} tactile top={858} fontSize={54}/>
    {withAudio&&<NarrationTrack file="generated/01-long-01/opening-v2/voice.wav"/>}
  </VoxProStage>;
};
export const khalidVoxOpeningV2={id:'KhalidVoxOpeningV2',component:KhalidVoxOpeningScene,width:1920,height:1080,fps,durationInFrames:f(seconds)};
