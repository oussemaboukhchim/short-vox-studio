from pathlib import Path
import json,subprocess,hashlib,numpy as np
root=Path('out/abu')
tl=json.loads(Path(__file__).with_name('timeline.json').read_text())
p=root/'02-long-01.mp4'
def run(cmd):
 return subprocess.check_output(['ffmpeg','-v','error','-nostdin','-y',*cmd])
def clip(path,t,n):
 return np.frombuffer(run(['-ss',str(t),'-i',str(path),'-t',str(n),'-vn','-ar','8000','-ac','1','-f','f32le','-']),dtype=np.float32)
q=root/'proof'
q.mkdir(exist_ok=True)
results=[]
for i,c in enumerate(tl['chapters']):
 t=c['start']+11
 a=clip(root/'render/mix.wav',t,3)
 b=clip(p,t-.125,3.25)
 corr=np.correlate(b,a,'valid')
 j=int(np.argmax(corr))
 score=float(corr[j]/np.linalg.norm(a)/np.linalg.norm(b[j:j+len(a)]))
 print(i+1,j-1000,score,flush=True)
 results.append(dict(ch=i+1,seconds=t,lag_ms=(j-1000)/8,correlation=score))
 assert abs(j-1000)<1600 and score>.90
 for typ,ts in [('start',c['frame']/24+1.45 if i else 0),('middle',(c['start']+c['end'])/2),('end',c['end']-1)]:
  run(['-ss',str(ts),'-i',str(p),'-frames:v','1','-q:v','2',str(q/('ch%d-%s.jpg'%(i+1,typ)))])
run(['-ss','900','-i',str(p),'-frames:v','1','-q:v','2',str(q/'credits.jpg')])
(q/'qa.json').write_text(json.dumps(dict(sha256=hashlib.sha256(p.read_bytes()).hexdigest(),audio_alignment=results,stills={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in q.glob('*.jpg')}),indent=2))
