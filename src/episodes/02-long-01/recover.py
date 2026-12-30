"""Execute from studio root: python src/episodes/02-long-01/recover.py C|D|ch01 ..."""
from pathlib import Path
import hashlib,json,zipfile,sys,subprocess
root=Path('src/episodes/02-long-01')
part=sys.argv[1]
out=Path('out/abu/render')
timeline=Path('out/abu/test-timeline.json') if part=='C' else root/'timeline.json'
tl=json.loads(timeline.read_text())
m=dict(id='02-long-01',part=part,base='d7b6082f896dc06c2cb04dc4cee42e5048f5126d',frames=tl['frames'],fps=24,duration=tl['frames']/24,chapters=tl['chapters'],width=1920,height=1080,codec='h264',voice='Mako gemini-3.8-flash-tts',files={},segments=[])
files=[]
if part in ['C','D']:
 files=[*root.glob('*.*'),Path('src/Root.tsx'),*Path('public/generated/02-long-01').glob('*'),*Path('factory/stories/02').glob('02-long-01*'),*Path('out/abu').glob('ch*.json'),*Path('public/audio/sfx/synth').glob('*.wav'),Path('out/abu/audit.json')]
 if part=='C':
  for i,name in enumerate(['left','right']):
   x=out/(name+'.mp4')
   f=tl['chapters'][1]['frame']+(i-1)*96
   m['segments'].append(dict(path=str(x),start_frame=f,end_frame_inclusive=f+95,offset=f/24,duration=4))
   files.append(x)
 else:files.extend((out/'qa').glob('*.jpg'))
else:
 for name in sys.argv[1:]:
  x=out/(name+'.mp4')
  info=json.loads(x.with_suffix('.json').read_text())
  m['segments'].append(dict(path=str(x),offset=info['from']/24,duration=info['frames']/24,**info))
  files.extend([x,x.with_suffix('.json')])
dest=Path('/workspace/02-long-01-'+part+'.zip')
with zipfile.ZipFile(dest,'w',8,compresslevel=2) as z:
 for p in files:
  actual=timeline if p==root/'timeline.json' else p
  z.write(actual,p);m['files'][str(p)]=hashlib.sha256(actual.read_bytes()).hexdigest()
 z.writestr('manifest.json',json.dumps(m,ensure_ascii=False,indent=2))
print(len(files),dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
