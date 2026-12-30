import {AbsoluteFill,Img,staticFile,useCurrentFrame} from 'remotion';
import {VoxProStage,VoxProStrip,VoxHandDrawnCircle} from '../../engine/vox/VoxProTactile';
import {CinemaStage,windowEnvelope} from '../../engine/vox/CinemaStage';
import {VoxPaperSheet} from '../../engine/vox/VoxOverlays';
import {ArabicText} from '../../engine/vox/ArabicText';
import {VoxCaptions} from '../../engine/vox/VoxCaptions';
import {VoxCamera} from '../../engine/collage/camera';
import {SfxTrack} from '../../engine/collage/audio';
import {SlantedSheet,InkBlackout} from '../../engine/collage/transitions';
import {NarrationTrack} from '../../engine/vox/NarrationTrack';
import geo from '../../../public/geo/hijaz-map.json';
import data from './timeline.json';
const {cues,beats,chapters,frames}=data;
const shot=(n:number)=>'generated/02-long-01/'+n+'.jpg';
const photos=[shot(0),shot(1),shot(2),shot(3),shot(4),shot(5),shot(6),shot(7),shot(8),shot(9),shot(10),shot(11),shot(12),shot(13),shot(14),shot(15),shot(16),shot(17),shot(18),shot(19),shot(20),shot(21)];
const cuts=beats.map((b,i)=>({...b,src:photos[Number(b.src.split('/').pop()?.split('.')[0])],s0:i%2?1.18:1.05,s1:i%2?1.05:1.19,x0:i%3?32:-39,x1:i%3?-28:36,y0:13,y1:-13}));
const cream='#fff1d4',red='#98291b',yellow='#ffda55';
const notes:Record<string,string[]>={
'0.1':['مكة','غريب يتحرّى الخبر'],'0.5':['الرَّبَذَة','سؤال زيد بن وهب'],'0.6':['صحيح مسلم ٢٤٧٣','قبل اللقاء بثلاث سنين'],
'1.2':['جواب أبي ذر','ما شفيتني مما أردت'],'1.6':['ضيافة عليّ','الليلة الأولى'],'1.9':['مكة','اليوم الثالث'],
'2.3':['صحيح البخاري ٣٨٦١','ارجع إلى قومك فأخبرهم'],'2.10':['عاد في الغد','وحماه العباس'],
'3.2':['صحيح مسلم ٢٤٧٣','أُنَيْس أخو أبي ذر'],'3.6':['غفار','أسلم نصفهم'],'3.9':['بعد الهجرة','قبيلة أَسْلَم'],'3.11':['صحيح مسلم ٢٤٧٣','غِفار غفر الله لها'],
'4.0':['سنن الترمذي','أصدق من أبي ذر'],'4.4':['الذهب والفضة','متى يكون المال كنزًا؟'],
'5.1':['راوي الخبر','الأحنف بن قيس'],'5.5':['صحيح البخاري ١٤٠٨','ثلاثة دنانير'],
'6.0':['الرَّبَذَة','ما أنزلك منزلك هذا؟'],'6.3':['صحيح البخاري ١٤٠٦','نزلت فينا وفيهم'],'6.5':['الكنز','من يشمله الوعيد؟'],
'7.1':['صحيح البخاري ١٤٠٦','لسمعت وأطعت'],'7.4':['صحيح مسلم ١٨٢٥','وإنها أمانة'],'7.6':['من الوصايا السبع','حب المساكين والدنو منهم'],'7.10':['الرَّبَذَة','٣٢ هـ']
};
const pairs:Record<string,[number,string]>={
'0.3':[0,'من مكة إلى غفار'],'1.3':[4,'الرحلة الثانية'],'1.7':[2,'بين المسجد وبيت عليّ'],'2.8':[3,'العباس يذكّرهم بطريقهم'],'3.4':[4,'أُنَيْس وأمّه'],'3.8':[8,'غفار والمدينة'],'4.3':[11,'المال في أيدي الناس'],'5.4':[12,'مثل أُحُد ذهبًا'],'6.6':[15,'كتاب إلى عثمان'],'7.7':[20,'النظر إلى من هو دونك'],'7.12':[1,'من مكة إلى غفار']
};
const Film=()=>{
 const frame=useCurrentFrame(),t=frame/24;
 const b=beats.find(x=>x.to>t)??beats[beats.length-1],ch=chapters[b.ch];
 const key=b.ch+'.'+b.index,caption=notes[key],pair=pairs[key],env=windowEnvelope(t,b,.42,.44);
 const map=['0.2','2.7','3.7','6.8'].includes(key);
 const end=frame>=frames-312,heading=frame<152||t<ch.start+.65;
 const u=(t-b.from)/(b.to-b.from);
 const label=(s:string,y:number,size:number,color:string,right=120)=><VoxProStrip entrance="none" bg={color} color={color===red?cream:'#211607'} rotate={color===red?-2:1} fontSize={size} style={{position:'absolute',right,top:y}}>{s}</VoxProStrip>;
 return <AbsoluteFill><VoxProStage showFilmLook={heading||Math.abs(frame-chapters[1].frame)<100||end} filmGrain={.045} filmVignette={.34}>
 <CinemaStage cuts={cuts} overlayStrength={end?.65:heading?.08:map?.55:pair?.25:0} dust/>
 <AbsoluteFill style={{zIndex:20}}>
 {heading&&<AbsoluteFill style={{opacity:Math.min(1,(frame<152?152-frame:(ch.start+.65-t)*24)/10)}}>
 {label(frame<152?'أبو ذر الغفاري':'الفصل '+(b.ch+1),frame<152?85:310,frame<152?95:52,yellow)}
 {label(ch.title,frame<152?242:425,frame<152?66:96,red)}</AbsoluteFill>}
 {!heading&&!end&&<AbsoluteFill style={{opacity:env}}>
 {caption&&<VoxPaperSheet style={{position:'absolute',right:102,top:115,width:865,height:305,transform:'rotate(-2deg) translateY('+((1-env)*70)+'px)',filter:'url(#tornFibre)'}}>
 {label(caption[0],28,43,red,45)}
 <div style={{position:'absolute',right:48,top:153,height:67,width:745*Math.min(1,u*2.6),background:yellow}}/>
 <ArabicText style={{position:'absolute',right:59,top:128,fontSize:caption[1].length>20?56:68,color:'#26180f'}}>{caption[1]}</ArabicText>
 </VoxPaperSheet>}
 {pair&&<><VoxPaperSheet style={{position:'absolute',left:95,top:110,width:865,height:566,transform:'rotate('+(-6+u*5)+'deg) translateX('+((env-1)*350)+'px)',filter:'url(#tornFibre)'}}>
 <Img src={staticFile('generated/02-long-01/'+pair[0]+'.jpg')} style={{width:810,height:455,margin:27}}/>
 </VoxPaperSheet>{label(pair[1],610,57,yellow,960)}</>}
 {map&&<><VoxPaperSheet style={{position:'absolute',left:110,top:80,width:1020,height:734,transform:'rotate(-2deg)',overflow:'hidden',filter:'url(#tornFibre)'}}>
 <VoxCamera frame={Math.round((t-b.from)*24)} fps={24} drift={.006}><svg width="1020" height="734" viewBox="770 190 360 260" style={{background:'#37585a',opacity:.87}}><path d={geo.land} fill="#ebd5a9"/>
 <path d={b.ch===6?'M948 282 L977 294':b.ch===3?'M936 320 Q940 300 948 282':'M957 411 Q923 330 949 214'} fill="none" stroke={red} strokeWidth="3" pathLength={1} strokeDasharray="1" strokeDashoffset={1-Math.min(1,u*1.7)}/>
 <circle cx="957" cy="411" r="5" fill={red}/><circle cx="948" cy="282" r="5" fill={red}/></svg><VoxHandDrawnCircle width={1020} height={734} cx={525} cy={622} rx={60} ry={43} progress={Math.min(1,u*4)} strokeWidth={7}/></VoxCamera>
 {label('مكة',580,41,cream,240)}{label('المدينة',210,41,cream,195)}
 </VoxPaperSheet>{label(['طريق الشام','','تجارة قريش','غفار والمدينة','','','نحو الرَّبَذَة'][b.ch],320,68,yellow)}{label('مسار تقريبي',458,42,cream)}</>}
 </AbsoluteFill>}
 {end&&<>{label('أبو ذر الغفاري',180,82,yellow)}{label('صحيح البخاري  ·  صحيح مسلم  ·  سنن الترمذي',365,54,cream)}{label('مسند أحمد  ·  سير أعلام النبلاء',500,54,cream)}{label('مشاهد تمثيلية وصوت مولّدان بالذكاء الاصطناعي',705,41,red)}</>}
 {!end&&<VoxCaptions cues={cues} tactile top={858} fontSize={54}/>}
 {chapters.slice(1).map(({frame:c})=>Math.abs(frame-c)<17?c===chapters[4].frame?<InkBlackout key={c} frame={frame} start={c-6} dur={14} autoUnmount/>:<SlantedSheet key={c} frame={frame} start={c-6} color={cream} dur={14} autoUnmount/>:null)}
 </AbsoluteFill></VoxProStage><SfxTrack cues={[
{at:chapters[1].frame,event:'pageTurn',db:-32},
{at:chapters[2].frame,event:'pageTurn',db:-32},
{at:chapters[3].frame,event:'pageTurn',db:-32},
{at:chapters[4].frame,event:'pageTurn',db:-32},
{at:chapters[5].frame,event:'pageTurn',db:-32},
{at:chapters[6].frame,event:'pageTurn',db:-32},
{at:chapters[7].frame,event:'pageTurn',db:-32},
{at:Math.round(beats.find(b=>b.ch===0&&b.index===2)!.from*24),event:'highlight',db:-33},
{at:Math.round(beats.find(b=>b.ch===1&&b.index===3)!.from*24),event:'slide',db:-33},
{at:Math.round(beats.find(b=>b.ch===2&&b.index===7)!.from*24),event:'highlight',db:-33},
{at:Math.round(beats.find(b=>b.ch===3&&b.index===4)!.from*24),event:'slide',db:-33},
{at:Math.round(beats.find(b=>b.ch===4&&b.index===4)!.from*24),event:'highlight',db:-33},
{at:Math.round(beats.find(b=>b.ch===5&&b.index===4)!.from*24),event:'slide',db:-33},
{at:Math.round(beats.find(b=>b.ch===6&&b.index===6)!.from*24),event:'slide',db:-33},
{at:Math.round(beats.find(b=>b.ch===7&&b.index===7)!.from*24),event:'slide',db:-33}
]}/><NarrationTrack file="generated/02-long-01/voice.wav"/></AbsoluteFill>
};
export const abuDoc={id:'AbuDharrLong',component:Film,width:1920,height:1080,fps:24,durationInFrames:frames};
