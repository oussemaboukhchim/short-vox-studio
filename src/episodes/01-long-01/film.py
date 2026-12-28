"""24 fps chapter renderer. Compile plate animation into seven independently decodable video streams."""
import av,sys,json,numpy as np, math,time,hashlib
from PIL import Image
from pathlib import Path
from fractions import Fraction
E=Path('src/episodes/01-long-01');P=Path('public/generated/01-long-01');O=Path('out/01-long-01/v2')
shots=json.loads((E/'shots.json').read_text());clock=json.loads((E/'voice.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def image(p):return av.VideoFrame.from_image(Image.open(p)).reformat(format='yuv420p').to_ndarray()
def planes(yuv):
 yield yuv[:1080]
 yield yuv[1080:1350].reshape(540,960)
 yield yuv[1350:].reshape(540,960)
def ease(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
def wipe(yuv,prev,t,tile):
 # A slanted leaf crossing a chapter or alternating rectangular tiles.
 for i,(dst,src) in enumerate(zip(planes(yuv),planes(prev))):
  h,w=dst.shape;s=1 if i==0 else 2
  for j in range(0,h,(108 if tile else 6)//s):
   edge=int(w*(1-t*1.36+(.32*((j*s//108)%2) if tile else .34*j/h)))
   if edge<=0:continue
   dst[j:j+(108 if tile else 6)//s,:edge]=src[j:j+(108 if tile else 6)//s,:edge]
   dst[j:j+(108 if tile else 6)//s,edge:edge+10//s]=[189,82,154][i]
def animate(a,last,s,k,j):
 t=k/s['frames'];kind=s['motif'];dst=a.copy();Y=dst[:1080]
 # Sequential reveal of the evidence and the second part of a comparison.
 if kind in ['one','two','three','match','triple','ranks','chain','pair','ink','end']:
  if kind=='pair':regions=[(87,236,881,853,.32)]
  elif kind=='ink':regions=[(145,618,1775,833,.21)]
  elif kind=='end':regions=[(130,534,1780,981,.09)]
  else:regions=[(752,368,1167,721,.13),(192,368,607,721,.25)]
  for l,u,r,b,start in regions:
   if t<start+.085:
    stop=int(l+(r-l)*(1-ease((t-start)/.085)))
    for i,pl in enumerate(planes(dst)):
     z=2 if i else 1;pl[u//z:b//z,l//z:stop//z]=pl[150//z,70//z]
 elif kind in ('route','reverse','fork'):
  pts=[(230,853),(380,640),(391,486),(544,402),(710,244)]
  if kind=='reverse':pts=pts[::-1]
  if kind=='fork':pts=[(230,853),(380,640),(612,594),(754,375),(710,244)]
  z=3.999*ease((t-.08)/.79);n=int(z);q=z-n
  x,y=[round((1-q)*u+q*v) for u,v in zip(pts[n],pts[n+1])]
  for dy in range(-14,15):
   w=int(math.sqrt(196-dy*dy));Y[y+dy,x-w:x+w+1]=235
 elif kind in ('banner','ridge','road','city','door','valley','night','dust','dunes'):
  # Slow passing dust and starlight over the landscape, kept out of typography.
  for h in range(85):
   x=round((h*237.45+120*t*(1+h%4)+j*87)%810)
   y=round(148+((h*329.7+j*81)%759)+17*math.sin(t*5+h))
   if x>3 and x<800:Y[y:y+2,x:x+3]=int(165+50*math.sin(t*8+h))
  if t<.28:
   end=int(1020+807*(1-ease((t-.1)/.18)))
   for i,pl in enumerate(planes(dst)):
    z=2 if i else 1;pl[682//z:822//z,1020//z:end//z]=pl[150//z,70//z]
 elif kind=='nine':
  for h in range(9):
   if t<.07+h*.055:
    x=187+81*h
    for i,pl in enumerate(planes(dst)):
     z=2 if i else 1;pl[335//z:865//z,(x-40)//z:(x+41)//z]=pl[150//z,70//z]
 elif kind in ('book','folio'):
  for r in range(3):
   y=365+31*((r+j)%10)
   Y[y:y+4,228:228+int(211*ease((t-.11-r*.145)/.2))]=93
 elif kind in ('shield','sword','mail','coins','bowl','table','knot'):
  x=np.arange(860);y=465+np.rint((x-440)*.38).astype(int)
  for b in range(3):
   if t<.63:
    z=y+int(920*ease(t/.63))-438+b
    ok=(z>202)&(z<862)&(x>161)&(Y[z.clip(0,1079),x]>114)
    Y[z[ok],x[ok]]=222
 if last is not None and k<13:
  if j%4==0 or s['motif']=='end':
   # Dissolve the print without fading through black.
   w=k/13
   return av.VideoFrame.from_image(Image.blend(last[1],last[2],w)).reformat(format='yuv420p')
  wipe(dst,last[0],ease(k/13),j%4==2)
 return av.VideoFrame.from_ndarray(dst,format='yuv420p')
def encode(ch):
 file=P/f'ch{ch}.mp4';temp=O/f'part{ch}.mp4'
 out=av.open(str(temp),'w');st=out.add_stream('libx264',rate=24);st.width=1920;st.height=1080;st.pix_fmt='yuv420p'
 st.options={'crf':'18','preset':'veryfast','threads':'4','g':'96','bf':'2'}
 count=0
 def write(f):
  nonlocal count
  f.pts=count;f.time_base=Fraction(1,24)
  for packet in st.encode(f):out.mux(packet)
  count+=1
 if ch==1:
  with av.open(str(O/'intro.mp4')) as intro:
   for f in intro.decode(video=0):write(f)
  assert count==456
 prev=None
 for j,s in enumerate(shots):
  if s['chapter']!=ch:continue
  p=Path('public')/s['plate'];a=image(p);im=Image.open(p).convert('RGB')
  last=(*prev,im) if prev else None
  for k in range(s['frames']):write(animate(a,last,s,k,j))
  prev=(a,im)
  print(ch,j,count,flush=True)
 for packet in st.encode():out.mux(packet)
 out.close()
 assert count==sum(s['frames'] for s in shots if s['chapter']==ch)+(456 if ch==1 else 0)
 temp.replace(file)
 return dict(chapter=ch,path=str(file),frames=count,sha256=sha(file))
if __name__=='__main__':
 for n in sys.argv[1:]:
  res=encode(int(n));(O/f'{n}.json').write_text(json.dumps(res))
