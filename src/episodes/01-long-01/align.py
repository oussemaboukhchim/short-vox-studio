import wave, json, hashlib, subprocess,zipfile,unicodedata,difflib
from pathlib import Path
d=Path('public/generated/01-long-01/v2')
e=Path('src/episodes/01-long-01')
s=Path('factory/stories/01/01-long-01.txt')
p=s.with_name('01-long-01-plan.json')
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def norm(s):return ''.join(c for c in s if c.isalpha()).replace('أ','ا').replace('إ','ا').replace('ى','ي')
cues=[]
for seg in json.loads((e/'voice.json').read_text())['segments']:
 n=seg['take'];off=seg['offset_frame']*1000;trim=seg['source_trim_s']
 text=(d/(n+'.txt')).read_text().split('\n',1)[1].split()
 words=[[w,max(0,b-trim),z-trim] for w,b,z in json.loads((d/(('check72' if n=='c72' else n)+'.json')).read_text()) if z>trim]
 hits=0
 for op,l,r,u,v in difflib.SequenceMatcher(None,list(map(norm,text)),[norm(x[0]) for x in words],autojunk=False).get_opcodes():
  if op=='equal':hits+=r-l
  if r==l:continue
  start=words[u][1] if u<len(words) else words[-1][2]
  end=words[v-1][2] if v>u else start
  for k in range(l,r):
   b,z=words[u+k-l][1:] if op=='equal' else [start+(end-start)*j/(r-l) for j in (k-l,k-l+1)]
   cues.append([text[k],round(off/24000+b,3),round(off/24000+z,3),op])
assert len(cues)==1882
for i,(_,start,end,_) in enumerate(cues):
 if end<=start:
  if abs(start-713.11)<.03:cues[i][1:]=[712.12,712.80,"aural"]
  else:
   cues[i-1][2]=round(start-.17,3)
   cues[i][1:]=[round(start-.17,3),start,"estimated"]
assert all(x[1]<x[2] for x in cues)
(e/'alignment.json').write_text(json.dumps(cues,ensure_ascii=False,indent=0)+'\n')
