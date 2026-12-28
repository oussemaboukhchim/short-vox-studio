"""Build the 24fps locked documentary voice edit from verified B and C takes."""
import hashlib, json, wave, subprocess
from pathlib import Path
import numpy as np
d=Path('public/generated/01-long-01/v2')
e=Path('src/episodes/01-long-01')
order='r11 c21 c22 c31 c32 c41 c42 c43 c51 c52 c53 c61 c62 c63 c71 c72'.split()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(n):
 with wave.open(str(d/(n+'.wav'))) as h:
  assert (h.getnchannels(),h.getframerate(),h.getsampwidth())==(1,24000,2)
  return np.frombuffer(h.readframes(h.getnframes()),dtype='<i2').copy()
pcm=bytearray(); segments=[]
for i,n in enumerate(order):
 trim={'c52':11.48,'c61':14.52}.get(n,0)
 x=read(n)[round(trim*24000):]
 if n=='c72':
  # Preserve the sentence. Replace the mispronounced tribal name from the same voice.
  a=x[:round(10.85*24000)]; b=read('c61')[round(20.82*24000):round(21.46*24000)]
  a[-120:]=(a[-120:]*np.linspace(1,0,120)).astype('<i2')
  b[:120]=(b[:120]*np.linspace(0,1,120)).astype('<i2')
  x=np.concatenate((a,b,x[round(11.48*24000):]))
  with wave.open(str(d/'check72.wav'),'wb') as f:
   f.setparams((1,2,24000,0,'NONE',''));f.writeframes(x.tobytes())
 x[:96]=(x[:96]*np.linspace(0,1,96)).astype('<i2')
 x[-96:]=(x[-96:]*np.linspace(1,0,96)).astype('<i2')
 pad=(-len(x))%1000+(312000 if i==15 else 24000 if order[i+1][1]!=n[1] else 9000)
 segments.append(dict(take=n,chapter=int(n[1]),offset_frame=len(pcm)//2000,source_trim_s=trim,samples=len(x),pad_samples=pad,sha256=sha(d/(n+'.wav'))))
 pcm.extend(x.tobytes());pcm.extend(b'\0\0'*pad)
out=d/'voice.flac'
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-',str(out)],input=pcm,check=True)
meta=dict(fps=24,frames=len(pcm)//2000,rate=24000,segments=segments,sha256=sha(out),pcm_sha256=hashlib.sha256(pcm).hexdigest())
(e/'voice.json').write_text(json.dumps(meta,indent=2)+'\n')
print(len(pcm)/48000,[(s['take'],s['offset_frame']) for s in segments])
