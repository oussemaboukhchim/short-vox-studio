"""Merge 8 rendered Remotion H.264 chapters, retaining exact 24 fps offsets."""
from pathlib import Path
from subprocess import run,check_output
import hashlib,json,sys
base=Path('out/abu/render')
d=json.loads(Path(__file__).with_name('timeline.json').read_text())
cmd=['ffmpeg','-nostdin','-v','error','-y']
audio=[];files=[];samples=0
for i,ch in enumerate(d['chapters']):
 p=base/('ch%02d.mp4'%(i+1))
 data=json.loads(p.with_suffix('.json').read_text())
 assert hashlib.sha256(p.read_bytes()).hexdigest()==data['sha256']
 assert data['from']==ch['frame']==samples//2000
 length=data['frames']*2000;samples+=length
 info=json.loads(check_output(['ffprobe','-v','error','-show_streams','-of','json',str(p)]))['streams']
 v=next(x for x in info if x['codec_type']=='video')
 a=next(x for x in info if x['codec_type']=='audio')
 assert int(v['nb_frames'])==data['frames'] and v['r_frame_rate']=='24/1'
 assert abs(float(a['duration'])-length/48000)<0.15
 files.append('file '+p.name+'\nduration %.9f'%(length/48000))
 audio.append('[%d:a]aresample=48000,apad,atrim=end_sample=%d,asetpts=PTS-STARTPTS[a%d]'%(i,length,i))
 cmd+=['-i',str(p)]
assert samples==d['frames']*2000
(base/'files.txt').write_text('\n'.join(files)+'\n')
run(cmd+['-filter_complex',';'.join(audio)+';'+''.join('[a%d]'%i for i in range(8))+'concat=n=8:v=0:a=1[m]','-map','[m]','-c:a','pcm_s24le',str(base/'mix.wav')],check=True)
run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','0','-i',str(base/'files.txt'),'-i',str(base/'mix.wav'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','pcm_s24le',str(base/'assembly.mov')],check=True)
master='out/abu/02-long-01.mp4'
run([sys.executable,'scripts/master_audio.py',str(base/'assembly.mov'),master],check=True)
run(['ffmpeg','-v','error','-xerror','-i',master,'-f','null','-'],check=True)
run([sys.executable,'scripts/verify_video.py','--profile','long',master,'--out','out/abu/verification.json'],check=True)
