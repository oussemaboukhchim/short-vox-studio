"""Check final MP4 decode, chapter frames, and correlation to locked narration."""
import hashlib,io,json,subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw

out=Path('out/01-long-01/native-v2')
p=out/'Khalid-VOX-native-V2-final.mp4';src=Path('public/generated/01-long-01/native/voice.flac')
qa=out/'final-qa';qa.mkdir(exist_ok=True)
offsets=[0,1125,4224,7058,11848,16026,20725,23885]
# Full decode, including audio; preserve errors explicitly.
run=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(p),'-vf','blackdetect=d=0.15:pix_th=0.05:pic_th=0.98','-f','null','-'],capture_output=True,text=True,check=True)
black=[line.strip() for line in run.stderr.splitlines() if 'black_start:' in line]
(qa/'decode.txt').write_text('\n'.join(black)+'\n')
frames=[]
for start,end in zip(offsets,offsets[1:]):
 frames.extend([start+12,(start+end)//2,end-12])
canvas=Image.new('RGB',(1536,311*7),'#21180e');d=ImageDraw.Draw(canvas)
for i,n in enumerate(frames):
 data=subprocess.check_output(['ffmpeg','-v','error','-ss',f'{n/24:.6f}','-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','mjpeg','-'])
 im=Image.open(io.BytesIO(data));im.save(qa/f'encoded-frame-{n:05d}.jpg',quality=93);im.thumbnail((512,288))
 x=i%3*512;y=i//3*311;canvas.paste(im,(x,y));d.text((x+9,y+289),f'Ch {i//3+1} | {n/24:.2f}s',fill='white')
canvas.save(qa/'final-review.jpg',quality=92)
def audio_samples(q):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(q),'-vn','-f','s16le','-ac','1','-ar','8000','-']),dtype='<i2').astype(np.float64)
a,b=audio_samples(src),audio_samples(p);n=min(len(a),len(b))
corr=float(np.corrcoef(a[:n],b[:n])[0,1]);print('audio correlation',corr,flush=True)
per=[]
for s,e in zip(offsets,offsets[1:]):
 ix=round(s/24*8000);iy=min(n,round(e/24*8000))
 per.append(float(np.corrcoef(a[ix:iy],b[ix:iy])[0,1]))
# Global correlation is not invariant to time-varying loudness mastering.
# Test local voiced windows (same nominal sample indices) plus chapter-level correlation;
# a shift or lost passage would fail multiple windows even with normalized gains.
local=[]
for pos in range(0,n-8000,8000):
 u,v=a[pos:pos+8000],b[pos:pos+8000]
 if np.sqrt(np.mean(u*u))<100:continue
 local.append(float(np.corrcoef(u,v)[0,1]))
local_stats={'windows':len(local),'minimum':float(np.min(local)),'p05':float(np.percentile(local,5)),'median':float(np.median(local)),'mean':float(np.mean(local))}
assert corr>.94 and min(per)>.94 and local_stats['median']>.97 and local_stats['p05']>.93 and local_stats['minimum']>.9,(corr,per,local_stats)

r={'full_decode_pass':True,'black_intervals':black,'encoded_frames':frames,'frame_count':len(frames),'audio_correlation':corr,'audio_per_chapter_correlation':per,'voiced_one_second_windows':local_stats,'source_samples_8k':len(a),'encoded_samples_8k':len(b)}
(qa/'final-qc.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
