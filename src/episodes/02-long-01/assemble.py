from pathlib import Path
import json,wave,math,re,difflib
here=Path(__file__).parent
src=Path('out/abu')
pub=Path('public/generated/02-long-01')
plan=json.loads(Path('factory/stories/02/02-long-01-plan.json').read_text())
def norm(t):return [re.sub('[^ء-ي]','',s).translate(str.maketrans('آأإى','اااي')) for s in t]
def aligned(p,a):
 if not p.exists():return []
 b=[w for c in json.loads(p.read_text())['cues'] for w in c['words']]
 times=[]
 for op,i,j,k,l in difflib.SequenceMatcher(None,norm(a),norm([w['text'] for w in b]),autojunk=False).get_opcodes():
  if op=='equal':times.extend([w['start'] for w in b[k:l]])
  elif j>i:
   left=b[k]['start'] if k<len(b) else b[-1]['end']
   right=b[l]['start'] if l<len(b) else b[-1]['end']
   times.extend(left+(right-left)*z/(j-i) for z in range(j-i))
 return times
frames=0;chapters=[];cues=[];beats=[]
shots=[
'0 1 3 8 11 18 2 21 4 5',
'4 1 4 5 1 6 2 5 6 2 6 1',
'6 1 3 8 1 0 3 1 0 3 0 8',
'3 4 7 4 8 7 8 9 8 9 3 9',
'2 21 9 13 11 20 11 10',
'10 11 10 12 11 12 10 13',
'19 13 14 11 14 15 16 17 9 18',
'19 18 14 15 20 8 20 7 2 21 19 1 8 9 21']
with wave.open(str(pub/'voice.wav'),'wb') as out:
 out.setparams((1,2,24000,0,'NONE',''))
 for i,ch in enumerate(plan['chapters']):
  stem=src/ch['id'];a=stem.with_suffix('.txt').read_text().split()
  times=aligned(stem.with_suffix('.json'),a)
  if i==3 and times:
   for idx,ts in zip([k for k,x in enumerate(a) if x=='ما' and a[k+1]=='بي'],[[29.50,29.76,29.87,30.28,30.49,31.23,31.68,31.89,32.5],[36.86,37,37.2,37.6,37.7,38.51,38.88,39.1,39.7]]):
    times[idx:idx+9]=ts
  with wave.open(str(stem.with_suffix('.wav')),'rb') as w:
   n=w.getnframes();pcm=w.readframes(n)
  lead=60 if i else 0;start=(frames+lead)/24;end=start+n/24000
  chapters.append(dict(frame=frames,start=start,end=end,title=ch['title']))
  out.writeframes(b'\0\0'*(lead*1000)+pcm+b'\0\0'*(-n%1000))
  frames+=lead+math.ceil(n/1000)
  words=[]
  for j,x in enumerate(times):
   y=times[j+1] if j+1<len(times) else n/24000
   words.append(dict(text=a[j],start=start+x,end=start+y))
   if len(words)>=4 or j==len(times)-1 or re.search('[.؟]$',a[j]):
    cues.append(dict(start=words[0]['start'],end=words[-1]['end'],words=words));words=[]
  ids=shots[i].split()
  for j,num in enumerate(ids):
   pos=lambda k: start+(times[int(k*len(a)/len(ids))] if times and k<len(ids) else n/24000*k/len(ids))
   beats.append(dict(ch=i,index=j,src='generated/02-long-01/'+num+'.jpg',**{'from':pos(j) if j else chapters[-1]['frame']/24,'to':pos(j+1)}))
 out.writeframes(b'\0\0'*(13*24000));frames+=312
beats[-1]['to']=frames/24
print(frames,frames/24,len(cues))
(here/'timeline.json').write_text(json.dumps(dict(frames=frames,chapters=chapters,cues=cues,beats=beats),ensure_ascii=False,indent=1))
