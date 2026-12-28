// Execute from repo root. This renders the actual registered Remotion composition;
// no external film plates or substitute renderer. Each chapter is a resumable segment.
import {bundle} from '@remotion/bundler';
import {selectComposition, renderStill, renderMedia, openBrowser} from '@remotion/renderer';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const mode = process.argv[2] ?? 'qa';
const ids=[0,1125,4224,7058,11848,16026,20725,23885];
const out=path.resolve(process.env.VOX_OUTPUT_DIR??'out/01-long-01/native-v2');
fs.mkdirSync(out,{recursive:true});
const browserExecutable=process.env.VOX_CHROMIUM??'/usr/bin/chromium';
const concurrency=Number(process.env.VOX_CONCURRENCY??5);
const sha=(p)=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const probe=(p)=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',p],{encoding:'utf8'})).streams;
const bundleDir=await bundle({entryPoint:path.resolve('src/index.ts'),onProgress:p=>{if(p===100) console.log('Bundled studio');}});
const common={serveUrl:bundleDir,browserExecutable,logLevel:'warn'};
const composition=await selectComposition({...common,id:'KhalidDocumentaryV2'});
if(composition.durationInFrames!==23885||composition.width!==1920||composition.height!==1080||composition.fps!==24)throw Error('Unexpected composition');
if(mode==='qa'){
 const qa=path.join(out,'qa');fs.mkdirSync(qa,{recursive:true});
 const frames=[
  0, 58, 590, 650,1060,1127,2160,2880,4115,
  4225,4590,5190,6580,7059,8270,8796,10050,11735,
  11849,12240,13080,13820,14880,16027,17040,17400,18480,19260,20088,
  20726,21540,22560,23565,23765
 ];
 const browser=await openBrowser('chrome',{browserExecutable,logLevel:'warn'});
 try{
  for(const frame of frames){
   const file=path.join(qa,`frame-${String(frame).padStart(5,'0')}.jpg`);
   await renderStill({...common,composition,frame,output:file,imageFormat:'jpeg',jpegQuality:88,puppeteerInstance:browser});
   console.log('QA frame',frame,sha(file));
  }
 }finally{await browser.close({silent:true});}
 // Native opening handoff and adjacent chapter transition, with continuous original audio.
 for(const [name,range] of [['seam-opening',[528,719]],['seam-ch04-ch05',[11752,11943]]]){
  const seam=path.join(qa,name+'.mp4');
  await renderMedia({...common,composition,codec:'h264',outputLocation:seam,frameRange:range,concurrency,crf:22,jpegQuality:90,overwrite:true,onProgress:p=>{if(p.renderedFrames%48===0)console.log(name,p.renderedFrames);}});
  console.log('SEAM',name,JSON.stringify(probe(seam)),sha(seam));
 }
}else if(mode==='chapters'){
 for(let chapter=1;chapter<=7;chapter++){
  if(process.argv.length>3&&!process.argv.slice(3).map(Number).includes(chapter))continue;
  const name=`ch${String(chapter).padStart(2,'0')}`;
  const dest=path.join(out,name+'.mp4'),part=path.join(out,name+'.partial.mp4');
  const from=ids[chapter-1],to=ids[chapter]-1,expected=to-from+1;
  const valid=(p)=>{if(!fs.existsSync(p))return false;try{const s=probe(p).find(x=>x.codec_type==='video');return s.codec_name==='h264'&&s.width===1920&&s.height===1080&&s.r_frame_rate==='24/1'&&Number(s.nb_frames)===expected;}catch{return false;}};
  if(!valid(dest)){
   let last=0;console.log('START',name,from,to);
   await renderMedia({...common,composition,codec:'h264',outputLocation:part,frameRange:[from,to],muted:true,concurrency,crf:20,jpegQuality:93,overwrite:true,
     onProgress:p=>{if(p.renderedFrames-last>=240||p.renderedFrames===expected){last=p.renderedFrames;console.log(name,'rendered',p.renderedFrames,'/',expected);}}});
   if(!valid(part))throw Error('Invalid render: '+name);
   fs.renameSync(part,dest);
  }
  const info={chapter,from,to,frames:expected,fps:24,width:1920,height:1080,sha256:sha(dest),bytes:fs.statSync(dest).size,file:name+'.mp4',muted:true};
  fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(info,null,2)+'\n');
  console.log('COMPLETE',JSON.stringify(info));
 }
}else throw Error('Use qa or chapters');
