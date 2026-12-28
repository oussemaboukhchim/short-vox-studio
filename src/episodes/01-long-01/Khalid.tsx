import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile} from 'remotion';
import timing from './voice.json';
// Each chapter stream is muted. The narration is continuous across frame boundaries.
const parts=timing.segments.filter((s,i)=>!i||s.chapter!==timing.segments[i-1].chapter);
const Khalid=()=> <AbsoluteFill style={{backgroundColor:'#102b30'}}>
 {parts.map(({chapter,offset_frame},i)=>
   <Sequence key={chapter} from={offset_frame} durationInFrames={(parts[i+1]?.offset_frame??timing.frames)-offset_frame}>
    <OffthreadVideo muted src={staticFile('generated/01-long-01/ch'+chapter+'.mp4')}/>
   </Sequence>)}
 <Audio src={staticFile('generated/01-long-01/v2/voice.flac')}/>
</AbsoluteFill>;
export const khalidDocumentary={id:'KhalidDocumentary',component:Khalid,width:1920,height:1080,fps:24,durationInFrames:timing.frames};
