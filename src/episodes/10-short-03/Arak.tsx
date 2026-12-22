import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {DiscIris, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage, type CinemaShotCut, voxReveal, windowEnvelope} from '../../engine/vox/CinemaStage';
import {PathReveal} from '../../engine/vox/PathReveal';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {VoxHandDrawnCircle, VoxProStage, VoxProStrip} from '../../engine/vox/VoxProTactile';
import captions from './captions.json';

const fps = 30;
const at = (t:number) => Math.round(t*fps);
const cta = Math.ceil(captions.duration*fps)+18;
const durationInFrames = cta+shortCtaDurationInFrames(true);
const stills = ['shot-01.jpg', 'shot-02.jpg', 'shot-03.jpg', 'shot-04.jpg', 'shot-05.jpg', 'shot-06.jpg', 'shot-07.jpg', 'shot-08.jpg', 'shot-09.jpg'];
const shot = (n:number) => '10-short-03/shots/'+stills[n-1];
const scenes = [
  [0,1,1.02,1.16],[2.1,7,1.22,1.03],[3.85,1,1.38,1.19],[5.65,7,1.03,1.16],
  [7.8,8,1.24,1.02],[10.87,2,1.02,1.11],[13.8,4,1.23,1.03],[17.8,1,1.06,1.21],
  [19.7,3,1.02,1.14],[20.97,9,1.18,1.02],[24.1,3,1.27,1.05],[26.4,4,1.04,1.17],
  [28.45,5,1.05,1.15],[31.45,7,1.04,1.23],[34.95,9,1.2,1.03],[37.2,7,1.25,1.02],
  [39.15,5,1.23,1.04],[42.55,4,1.02,1.12],[44.8,8,1.31,1.03],[49.88,8,1.03,1.12],
];
const cuts:CinemaShotCut[]=scenes.map(([from,n,s0,s1],j)=>({from,to:scenes[j+1]?.[0]??(cta+15)/fps,
  src:shot(n),s0,s1,x1:j%2?10:-10,shake:j===0?3:0}));
const gold='#ffd481';
const Witness=({progress}:{progress:number})=><AbsoluteFill style={{opacity:progress}}>
  <div style={{position:'absolute',top:392,left:185,width:710,height:710,overflow:'hidden',borderRadius:'50%',
    boxShadow:'0 18px 45px #141416bb',border:'12px solid #f3e3bd'}}>
    <Img src={staticFile("10-short-03/shots/"+stills[5])} style={{width:1850,position:'absolute',right:-38,top:-824}}/>
  </div>
  <VoxHandDrawnCircle cx={540} cy={749} rx={380} ry={377} progress={progress} color={gold} strokeWidth={6}/>
</AbsoluteFill>;

// A ridge line joins two photographic fragments, then the mountain fills the frame.
const Ridge=({time}:{time:number})=>{
  const move=voxReveal(time,42.55,44.87);
  return <AbsoluteFill style={{background:'#1c2831',overflow:'hidden'}}>
    {[5,8].map((id,j)=><div key={id} style={{position:'absolute',left:64,top:j?900:220,width:952,height:670,
      transform:'rotate('+(j?-3:2)+'deg) translateY('+((j?-52:28)*move)+'px)',padding:14,background:'#f5eacd',boxShadow:'0 24px 40px #0008'}}>
      <Img src={staticFile(shot(id))} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:j?'50% 38%':'50% 46%'}}/>
    </div>)}
    <svg width={1080} height={1920} style={{position:'absolute'}}>
      <PathReveal d="M55 953 L210 915 345 882 407 898 495 835 534 865 670 784 769 800 981 681" progress={voxReveal(time,41,43.98)} stroke={gold} strokeWidth={10} strokeLinecap="round"/>
    </svg>
  </AbsoluteFill>;
};
const Arak=()=>{
  const frame=useCurrentFrame(), t=frame/fps;
  const win=(from:number,to:number)=>windowEnvelope(t,{from,to},.19,.18);
  const witness=win(3.84,7.72)+win(31.47,32.9);
  const final=t>=49.9;
  const panel=final?win(49.9,cta/fps):win(35.23,37.19);
  return <VoxProStage filmGrain={.055} filmVignette={.26} boilHoldFrames={5}>
    <CinemaStage cuts={cuts} overlayStrength={panel*.42+witness*.53}/>
    {witness>0&&<Witness progress={witness}/>}
    {win(7.85,10.8)>0&&<AbsoluteFill style={{opacity:win(7.85,10.8)}}>
      <VoxProStrip bg="#182d38" color={gold} fontSize={72} rotate={-4} style={{position:'absolute',right:160,top:396}}>جَبَلُ أُحُدٍ</VoxProStrip>
      <svg width={1080} height={1920}><PathReveal d="M785 542 Q816 734 623 819 L662 765 M623 819 L710 824" progress={voxReveal(t,8.45,9.79)} stroke={gold} strokeWidth={9}/></svg>
    </AbsoluteFill>}
    {win(20.98,23.87)>0&&<AbsoluteFill style={{opacity:win(20.98,23.87)}}>
      <VoxHandDrawnCircle cx={502} cy={824} rx={246} ry={179} progress={voxReveal(t,21,21.8)} color={gold} strokeWidth={8}/>
      <VoxProStrip bg="#f5e2bc" color="#263641" rotate={3} fontSize={57} style={{position:'absolute',left:280,top:1020}}>سِوَاكُ الأَرَاكِ</VoxProStrip>
    </AbsoluteFill>}
    {t>=40.83&&t<44.8&&<Ridge time={t}/>}
    <DiscIris frame={frame} start={at(10.87)-14} dur={8} autoUnmount bands={['#222e38','#c79960','#f0dfb2','#2d463e']}/>
    <SlantedSheet frame={frame} start={at(40.83)-14} autoUnmount color="#1c2831"/>
    {panel>0&&<AbsoluteFill style={{opacity:panel}}>
      <VoxPaperSheet style={{position:'absolute',left:87,right:87,top:final?310:582,height:final?1050:545,transform:'rotate(-1.3deg)'}}>
        <Img src={staticFile(shot(final?8:7))} style={{position:'absolute',top:34,left:36,width:834,height:final?349:196,objectFit:'cover',objectPosition:'50% 38%'}}/>
        <ArabicText face="amiri" style={{position:'absolute',top:final?426:269,width:'100%',textAlign:'center',lineHeight:1.66,fontSize:final?78:95,color:'#192f3e',fontWeight:700}}>
          {final?<span>«وَالَّذِي نَفْسِي بِيَدِهِ،<br/><span style={{opacity:voxReveal(t,51.85,52.28)}}>لَهُمَا أَثْقَلُ فِي الْمِيزَانِ</span><br/><span style={{color:'#9a4525',opacity:voxReveal(t,53.78,54.21)}}>مِنْ أُحُدٍ»</span></span>:'«مِمَّ تَضْحَكُونَ؟»'}
        </ArabicText>
        <ArabicText face="plex" style={{position:'absolute',bottom:47,width:'100%',textAlign:'center',fontSize:40,color:'#795238'}}>مسند أحمد  ·  ٣٩٩١</ArabicText>
      </VoxPaperSheet>
    </AbsoluteFill>}
    <VoxCaptions cues={captions.cues} tactile top={1460} fontSize={61} hideRanges={[{from:35.35,to:37.16},{from:49.96,to:durationInFrames/fps}]}/>
    <Audio src={staticFile('10-short-03/narration.flac')}/>
    <Sequence durationInFrames={cta} layout="none">
      <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-26} duckDb={-7} fadeIn={12} fadeOut={35} duck={[{from:0,to:cta}]} mute={[{from:at(32.95),to:at(40.8)},{from:at(47),to:cta}]}/>
    </Sequence>
    <SfxTrack cues={[
      {at:4,event:'titleHit',db:-38},{at:at(2),event:'slide',db:-38},
      {at:at(3.91),event:'shapePop',db:-38},{at:at(7.85),event:'printLand',db:-39},
      {at:at(8.54),event:'scribble',db:-41},{at:at(10.46),event:'inkBlackout',db:-40},
      {at:at(13.8),event:'poseJump',db:-43},{at:at(17.8),event:'slide',db:-41},
      {at:at(19.7),event:'poseJump',db:-43},{at:at(21.1),event:'scribble',db:-42},
      {at:at(24.1),event:'slide',db:-44},{at:at(26.4),event:'slide',db:-43},
      {at:at(28.45),event:'printLand',db:-42},{at:at(31.5),event:'shapePop',db:-44},
      {at:at(40.42),event:'slide',db:-40},{at:at(41.2),event:'scribble',db:-42},
      {at:at(44.8),event:'titleHit',db:-39},
    ]}/>
    <Sequence from={cta} durationInFrames={shortCtaDurationInFrames(true)}><ShortCta ending pictureDelayFrames={13}/></Sequence>
  </VoxProStage>;
};
export const arak={id:'Arak',component:Arak,width:1080,height:1920,fps,durationInFrames};
