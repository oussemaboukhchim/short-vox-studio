import {PathReveal} from '../../engine/vox/PathReveal';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ShortCta, shortCtaDurationInFrames} from '../../cta/ShortCta';
import {Bgm, SfxTrack} from '../../engine/collage/audio';
import {DiscIris, SlantedSheet} from '../../engine/collage/transitions';
import {ArabicText} from '../../engine/vox/ArabicText';
import {CinemaStage} from '../../engine/vox/CinemaStage';
import {findCueTime} from '../../engine/vox/timing';
import {VoxCaptions, type VoxCaptionCue} from '../../engine/vox/VoxCaptions';
import {VoxProStage, VoxProStrip, VoxHandDrawnCircle} from '../../engine/vox/VoxProTactile';

type Props = {cues: VoxCaptionCue[]; duration: number; narration: string};
const at = (s:number) => Math.round(s*30);
export const riqaFrames = (duration:number) => Math.ceil(duration*30)+12+shortCtaDurationInFrames(true);
const indigo='#142938', linen='#f6e6c4', gold='#ffda61';
export const Riqa = ({cues,duration,narration}:Props) => {
  const frame=useCurrentFrame(), t=frame/30, cta=Math.ceil(duration*30)+12;
  const when=(phrase:string)=>{
    const match=findCueTime(cues,phrase);
    if (!match) throw Error('Check alignment: '+phrase);
    return match.start;
  };
  const who=when('إنه الصحابي'), saddle=when('خرج في'), road=when('تخيل أنك');
  const six=when('ستة رجال'), ride=when('تركب'), walk=when('هكذا كان');
  const wrap=when('فجعلوا'), name=when('ومن هذه'), end=when('هنا انتهى');
  const ask=when('ما كنت'), explain=when('ويفسر'), last=when('ذكر لنا');
  const shots=['shot-01.jpg','shot-02.jpg','shot-03.jpg','shot-04.jpg','shot-05.jpg','shot-06.jpg','shot-07.jpg'];
  const scenes=[[0,1],[when('فلما'),4],[who,5],[saddle,2],[road,3],[six,2],[walk,7],[when('تقرحت'),1],[wrap,1],[name,6],[end,4],[ask,4],[last,6],[when('فكأنه'),1]];
  const cuts=scenes.map(([from,n],i)=>({from,to:scenes[i+1]?.[0]??cta/30,
    src:'11-short-01/shots/'+shots[n-1],s0:i%2?1.21:1.03,s1:i%2?1.04:1.2,x1:i%2?-12:12}));
  const chart=t>=six&&t<walk, quote=t>=ask&&t<last;
  const progress=Math.max(0,Math.min(1,(t-ride)/(walk-ride)));
  const turn=Math.floor(progress*6)%6;
  const line=t<explain?'مَا كُنْتُ أَصْنَعُ بِأَنْ أَذْكُرَهُ؟':'كَأَنَّهُ كَرِهَ أَنْ يَكُونَ شَيْءٌ مِنْ عَمَلِهِ أَفْشَاهُ';
  const reveal=Math.min(1,Math.max(0,(t-(t<explain?ask:explain))*3));
  return <VoxProStage filmGrain={0.05} filmVignette={0.24} boilHoldFrames={5}>
    <CinemaStage cuts={cuts} overlayStrength={(chart || quote) ? .65 : 0}/>
    {t<when('فلما')&&<VoxHandDrawnCircle cx={510} cy={865} rx={229} ry={194} progress={Math.min(1,t*2.2)} color={gold} strokeWidth={7}/>}
    {t<who&&<VoxProStrip enterFrame={-12} bg={indigo} color={gold} fontSize={68} rotate={-3} style={{position:'absolute',top:270,right:140}}>لِمَ كَرِهَ أَنْ يَرْوِيَهَا؟</VoxProStrip>}
    {t>=who&&t<saddle&&<VoxProStrip bg={linen} color={indigo} fontSize={63} style={{position:'absolute',top:1120,right:150}}>أبو موسى الأشعري رضي الله عنه</VoxProStrip>}
    {chart&&<AbsoluteFill>
      <svg width={1080} height={1920}>
        <circle cx={515} cy={825} r={326} fill="none" stroke={linen} strokeWidth={5} strokeDasharray="8 13"/>
        <PathReveal d="M515 499 A326 326 0 1 1 514 499" progress={progress} stroke={gold} strokeWidth={10}/>
        {Array.from({length:6},(_,i)=>{
          const angle=i*Math.PI/3;
          return <g key={i} transform={'translate('+(515+326*Math.sin(angle))+' '+(825-326*Math.cos(angle))+') scale('+Math.min(1,Math.max(0,(t-six-i*.1)*5))+')'}>
            <circle r={78} fill={i===turn?gold:linen} stroke={indigo} strokeWidth={6}/>
            <circle cy={-22} r={19} fill={indigo}/><path d="M-39 38 Q-35 -14 0 4 Q35 -14 39 38Z" fill={indigo}/>
          </g>;
        })}
      </svg>
      <VoxProStrip bg={indigo} color={gold} fontSize={63} rotate={2} style={{position:'absolute',top:740,left:319}}>بعير واحد</VoxProStrip>
    </AbsoluteFill>}
    {t>=name&&t<end&&<VoxProStrip bg={linen} color={indigo} fontSize={86} rotate={-4} style={{position:'absolute',top:550,right:200}}>ذَاتُ الرِّقَاعِ</VoxProStrip>}
    {quote&&<div style={{position:'absolute',top:550,left:100,width:820,background:linen,padding:64,boxSizing:'border-box',filter:'url(#tornFibre)',transform:'rotate(-2deg)',clipPath:'inset(0 0 0 '+((1-reveal)*100)+'%)'}}>
      <ArabicText style={{fontSize:48,color:'#922f22'}}>{t<explain?'أبو موسى رضي الله عنه':'تعليق الراوي'}</ArabicText>
      <ArabicText style={{fontSize:78,lineHeight:1.6,color:indigo}}>{line}</ArabicText>
      <ArabicText style={{fontSize:38,color:'#6c4c2c'}}>صحيح البخاري ٤١٢٨</ArabicText>
    </div>}
    <SlantedSheet frame={frame} start={at(six)-14} color={indigo} autoUnmount/>
    <DiscIris frame={frame} start={at(walk)-9} bands={[gold,linen,indigo]} autoUnmount/>
    <SlantedSheet frame={frame} start={at(ask)-14} color={linen} autoUnmount/>
    <VoxCaptions cues={cues} tactile top={1460} fontSize={61} hideRanges={[{from:ask,to:last},{from:cta/30,to:riqaFrames(duration)/30}]}/>
    <Audio src={staticFile(narration)}/>
    <Sequence durationInFrames={cta} layout="none">
      <Bgm src="audio/bgm/documentary_atelier.mp3" levelDb={-28} duckDb={-6} fadeIn={12} fadeOut={35} duck={[{from:0,to:cta}]} mute={[{from:at(ask),to:cta}]}/>
    </Sequence>
    <SfxTrack cues={[
      {at:2,event:'titleHit',db:-34},{at:at(who),event:'printLand',db:-36},
      {at:at(saddle),event:'slide',db:-39},{at:at(road),event:'shapePop',db:-39},
      {at:at(six)-8,event:'slide',db:-36},{at:at(six+.35),event:'scribble',db:-40},
      {at:at(ride),event:'shapePop',db:-38},{at:at(when('ثم تنزل')),event:'poseJump',db:-39},
      {at:at(walk)-6,event:'slide',db:-39},{at:at(wrap),event:'scribble',db:-40},
      {at:at(name),event:'printLand',db:-36},{at:at(end),event:'slide',db:-40},
      {at:at(ask)-10,event:'slide',db:-39},{at:at(explain),event:'printLand',db:-42}
    ]}/>
    <Sequence from={cta} durationInFrames={shortCtaDurationInFrames(true)}><ShortCta ending pictureDelayFrames={13}/></Sequence>
  </VoxProStage>;
};
