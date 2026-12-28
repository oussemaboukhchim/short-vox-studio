"""Original documentary print illustrations, 1920 × 1080. Run from repository root."""
from PIL import Image,ImageDraw,ImageFont,ImageOps
from pathlib import Path
import math as m,random,json,functools
import numpy as np
e=Path('src/episodes/01-long-01'); out=Path('public/generated/01-long-01/plates')
out.mkdir(exist_ok=True)
v=json.loads((e/'voice.json').read_text())
segments={a['take']:a for a in v['segments']}
chapters=json.loads(Path('factory/stories/01/01-long-01-plan.json').read_text())['chapters']
W=1920;H=1080
ink='#102b30'; sea='#215058'; teal='#36706c'; gold='#f5be66'; ivory='#fff1d6'; red='#bd5435'; wheat='#d99a61'; pale='#ead4aa'
@functools.lru_cache(None)
def font(sz,b):return ImageFont.truetype('public/fonts/'+('Amiri-Regular' if b else 'IBMPlexSansArabic-SemiBold')+'.ttf',sz)
def label(x,y,s,sz,c=ivory,maxw=1500,b=False,anchor='mm'):
 while D.textlength(s,font=font(sz,b))>maxw:sz-=2
 D.text((x,y),s,c,font(sz,b),anchor=anchor,direction='rtl')
def circle(x,y,r,c,line=None,w=2):D.ellipse((x-r,y-r,x+r,y+r),c,line,w)
def rect(x,y,w,h,c):D.rectangle((x,y,x+w,y+h),c)
def line(pts,c,w=3):D.line(pts,c,w,joint='curve')
def poly(pts,c):D.polygon(pts,c)
def arab(s):return str(s).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))
def flag(x,y,s):
 def p(u,v):return (x+u*s,y+v*s)
 line([p(0,460),p(0,-50)],'#52352a',max(2,int(15*s)))
 line([p(3,430),p(3,-50)],gold,max(1,int(4*s)))
 poly([p(-15,-40),p(0,-90),p(15,-40),p(0,-14)],gold)
 for j in range(165):
  pts=[p(-k,j+26*m.sin(k/60+seed*.3)+k*.04) for k in range(380)]
  line(pts,('#98452e' if j%6==0 else '#cb5e39') if j not in (9,10,152,153) else gold, max(2,int(2*s)))
 for k in range(10,360,5):
  if m.sin(k/60+seed*.3)>.3:
   z=26*m.sin(k/60+seed*.3)+k*.04
   line([p(-k,z+15),p(-k,z+149)],'#df7846',2)
def terrain(k):
 night=k=='night'
 bg=['#193949','#47717a','#32626a','#224a54','#163844','#0d2631'] if night else ['#edc48b','#d89963','#b96d49','#844b3d','#3c4342','#153439']
 rect(0,0,W,H,bg[0]);sx=r.randint(310,690);sy=r.randint(260,400)
 circle(sx,sy,158,ivory if night else '#ffe5a3')
 for j in range(7):circle(sx,sy,174+j*17,None,bg[1] if night else '#f4d49e',1)
 if night:
  for j in range(240):circle(r.randrange(W),r.randrange(480),r.choice([1,2]),ivory)
 for j in range(1,6):
  phase=r.random()*7
  pts=[(x,420+j*98+90*m.sin(x/265+phase)+30*m.cos(x/86+j)+r.uniform(-12,12)) for x in range(-10,1940,10)]
  poly(pts+[(W,H),(0,H)],bg[j]);line(pts,'#db9965' if not night else '#548188',3)
  for x,y in pts:
   if r.random()<.65:line([(x,y+5),(x-28,y+r.randint(25,72))],bg[j-1],1)
 if k in ('city','door'):
  for j in range(42):
   x=r.randint(0,900);y=460+j*11+r.randint(-64,64);w=r.randint(60,170);h=r.randint(95,170)
   rect(x,y,w,h,'#bc754e');rect(x+w*.6,y,w*.4,h,'#693f35');rect(x-4,y-6,w+9,9,pale)
   for xx in range(x+12,x+w-12,30):rect(xx,y+20,10,18,ink)
   rect(x+23,y+h-54,23,55,ink)
 if k=='door':
  rect(0,130,810,950,'#854b35');rect(45,170,712,920,wheat)
  rect(128,222,544,858,ink)
  for x in range(140,666,44):
   rect(x,236,40,844,'#683f32' if x<400 else '#472e2b')
   for y in (298,550,889):circle(x+22,y,6,gold)
  for x in (340,460):circle(x,605,29,None,gold,8)
 if k in ('banner','ridge'):flag(720,325,1.45 if k=='banner' else .8)
 if k in ('road','dust','valley'):
  for i in range(230):
   a=i/230;x=530+135*m.sin(a*7)-320*a*a;y=680+400*a
   line([(x-a*131,y),(x+a*131,y)],'#d49963',3)
  if k=='dust':
   for i in range(3400):circle(r.gauss(443,183),r.gauss(535,72),r.randint(1,4),pale)
 # right-hand caption field in the shadow of the foreground ridge
 poly([(810,H),(917,846),(995,729),(1084,525),(1230,433),(1306,319),(1550,236),(1730,118),(W,88),(W,H)],ink)
 label(1420,605,title,92,ivory,805,True); label(1420,747,sub,52,gold,770)
def geometry():
 for j in range(28):
  line([(x,650+j*16+72*m.sin(x/219+j*.07+seed*.33)+34*m.sin(x/72+j*.12)) for x in range(0,1930,10)],sea,1)
 for j in range(4):circle(510,530,275+j*36,None,sea,2)
def mapart(k):
 for j in range(15):
  pts=[(490+(320-j*16+45*m.sin(5*a+seed))*m.cos(a),550+(362-j*18+40*m.sin(4*a))*m.sin(a)) for a in [i*.02 for i in range(316)]]
  line(pts,teal,2)
 path=[(230,853),(380,640),(391,486),(544,402),(710,244)]
 if k=='reverse':path=path[::-1]
 line(path,gold,7)
 if k=='fork':line([(380,640),(612,594),(754,375),(710,244)],ivory,7)
 for x,y in (path[0],path[-1]):circle(x,y,18,gold,ink,5)
 label(485,956,'رسم توضيحي للمسار',30,pale,660)
def shield(k):
 for j in range(16):
  for i in range(14):
   x=240+i*40+(j%2)*20;y=226+j*41
   if (x-515)**2+(y-530)**2<325**2:
    circle(x,y,26,None,'#81958d',8);D.arc((x-26,y-26,x+26,y+26),190,320,pale,4)
 if k=='mail':return
 for rad,col in [(270,ink),(264,gold),(257,'#8b5239'),(243,'#683d32'),(218,'#ae6744'),(202,'#8b5239')]:circle(500,551,rad,col)
 for i in range(36):
  a=i*m.pi/18;x=500+232*m.cos(a);y=551+232*m.sin(a);circle(x,y,6,pale)
 for i in range(12):
  a=i*m.pi/6;poly([(500+68*m.cos(a-.2),551+68*m.sin(a-.2)),(500+186*m.cos(a),551+186*m.sin(a)),(500+68*m.cos(a+.2),551+68*m.sin(a+.2))],wheat)
 circle(500,551,76,ink,gold,11);circle(493,543,52,wheat)
def sword(x,y,s):
 def p(a,b):return x+a*s,y+b*s
 poly([p(-36,0),p(-32,-510),p(0,-622),p(32,-510),p(36,0)],ivory)
 poly([p(0,0),p(0,-622),p(32,-510),p(36,0)],'#95aa9c')
 line([p(0,-510),p(0,-16)],teal,3)
 line([p(0,0),p(0,150)],red,int(32*s))
 for j in range(9):line([p(-15,j*14+6),p(15,j*14+13)],wheat,4)
 line([p(-109,9),p(0,-2),p(109,9)],gold,int(21*s));circle(*p(0,150),int(27*s),gold)
def objectart(k):
 geometry()
 if k in ('route','fork','reverse'):mapart(k)
 if k in ('shield','mail'):shield(k)
 if k=='sword':sword(510,775,.94)
 if k=='nine':
  for i in range(9):sword(187+i*81,692+60*m.sin(i*.65),.43)
 if k=='knot':
  for j in (-1,1):
   for i in range(12):
    pts=[(510+298*m.sin(a)+i*2-12,536+j*(147*m.sin(a*2)+i*2-12)) for a in [l*.015 for l in range(420)]]
    line(pts,[gold,wheat,red][i%3],3)
  for i in range(6):line([(467+i*16,476),(454+i*16,590)],pale if i%2 else wheat,15)
 if k in ('folio','book'):
  for j in range(5):
   x=211-j*7;y=297-j*9
   poly([(x,y),(x+315,y+35),(x+630,y),(x+630,y+494),(x+315,y+551),(x,y+494)],pale if j==4 else '#be9567')
   line([(x,y+494),(x+315,y+551),(x+630,y+494)],ink,3)
  line([(x+315,y+35),(x+315,y+551)],wheat,6)
  for q in (0,1):
   for j in range(13):
    xx=x+43+315*q;yy=y+82+j*31+q*18
    line([(xx,yy),(xx+r.randint(144,233),yy+(-1 if q else 1)*22)],red if j in (0,7) else '#967654',5)
  poly([(608,271),(656,267),(656,551),(631,524),(608,551)],red)
 if k in ('table','bowl','coins'):
  for i in range(8):line([(162,225+90*i),(868,225+90*i)],sea,3)
  for x,y,rad in ([(370,432,176),(708,634,152),(373,766,91)] if k=='table' else [(514,551,284)]):
   for size,c in [(1,wheat),(.93,red),(.89,gold),(.84,'#683c31')]:circle(x,y,rad*size,c)
   for j in range(50):
    a=r.random()*6.28;b=r.random()*rad*.68;X=x+b*m.sin(a);Y=y+b*m.cos(a)
    if k=='coins':circle(X,Y,39,gold,ink,3);circle(X,Y,30,None,red,3)
    else:D.ellipse((X-rad*.073,Y-rad*.12,X+rad*.073,Y+rad*.12),r.choice(['#8b462b','#bd6a39','#602e26']),wheat,2)
 label(1390,455,title,98,ivory,835,True)
 line([(1295,570),(1485,570)],gold,5)
 label(1390,665,sub,53,pale,840)
def diagram(k):
 if k in ('one','two','three','match','triple','ranks','chain'):
  labs=['زيد','جعفر','عبد الله بن رواحة']
  if k=='chain':labs=['أنس بن مالك','حميد بن هلال','أيوب']
  if k=='ranks':labs=['جناح','بطن الوادي','جناح']
  label(960,255,title,82,ivory,1530,True)
  line([(372,535),(1548,535)],gold,5)
  for j,l in enumerate(labs):
   x=1520-j*560;hot=k in ('chain','ranks','match','triple') or k==['one','two','three'][j]
   if k=='ranks':
    for i in range(5):
     for q in range(3):circle(x+(i-2)*39,420+q*39,11,gold if j==1 else pale)
    label(x,634,l,50)
   else:
    poly([(x-204,375),(x+204,375),(x+204,711),(x,651),(x-204,711)],gold if hot else teal)
    label(x,449,arab(j+1),52,ink if hot else pale)
    label(x,557,l,46,ink if hot else ivory,365)
    if k!='chain' or j==0:label(x,618,'رضي الله عنه',26,ink if hot else ivory)
  label(960,835,sub,53,pale)
 elif k=='pair':
  for j,t in enumerate([title,sub]):
   x=1398-j*876
   circle(x,543,317,None,sea,4);circle(x,543,331,None,teal,1)
   label(x,519,t,80,gold if j==0 else ivory,723,True)
  line([(960,367),(960,724)],wheat,3)
 elif k=='end':
  label(960,291,title,96,gold,1620,True);label(960,439,sub,67)
  label(960,618,'صحيح البخاري',42,gold);label(960,702,'١٤٦٨   ·   ٢٧٣١   ·   ٣٠٦٣   ·   ٤٢٦١   ·   ٤٢٦٢   ·   ٤٢٦٤   ·   ٤٢٦٦   ·   ٤٣٣٩',43)
  label(960,820,'صحيح مسلم   ·   ١٧٨٠',44);label(960,954,'سرد صوتي مولَّد بالذكاء الاصطناعي',31,pale)
 else:
  for j in range(4):line([(280,293+j*9),(1640,293+j*9)],teal,2)
  label(960,496,title,139,gold,1560,True);label(960,706,sub,65,ivory,1460)
rows=[]
for seed,row in enumerate((e/'shots.txt').read_text().splitlines()):
 n,t,k,ref,words=row.split(' ',4);title,sub=words.split('|');ch=int(n[1]);f=segments[n]['offset_frame']+round(float(t)*24)
 r=random.Random(seed);im=Image.new('RGB',(W,H),ink);D=ImageDraw.Draw(im)
 if k in 'ridge banner road city door dust night dunes valley'.split():terrain(k)
 elif k in 'one two three match triple chain pair ranks ink end'.split():diagram(k)
 else:objectart(k)
 rect(0,0,W,123,ink);rect(0,106,W,2,teal)
 label(1790,53,chapters[ch-1]['title'],40,ivory,1030,False,'rm')
 for i in range(7):rect(125+i*57,53,49,7,gold if i<ch else teal)
 if ref!='0':
  rect(0,990,W,90,ink)
  src='صحيح مسلم  ١٧٨٠' if ref=='1780' else ('البخاري ٢٧٣١   ·   مسلم ١٧٨٠' if ref=='2731+1780' else 'صحيح البخاري  '+arab(ref.replace('+','   ·   ')))
  label(123,1032,src,34,pale,1100,False,'lm')
  label(1790,1032,arab(ch)+'   /   ٧',34,gold,300,False,'rm')
 # Subtle paper grain shared by foreground and etched ground.
 a=np.asarray(im);noise=np.random.default_rng(seed).integers(-4,5,(H,W,1),dtype=np.int16)
 im=Image.fromarray(np.clip(a+noise,0,255).astype('uint8'))
 path=out/f'{seed:03d}.jpg'; im.save(path,quality=93,subsampling=0)
 rows.append(dict(frame=f,chapter=ch,plate=str(path.relative_to('public')),motif=k,source=ref))
for i,x in enumerate(rows):x['frames']=(rows[i+1]['frame'] if i+1<len(rows) else v['frames'])-x['frame']
assert min(x['frames'] for x in rows)>45
(e/'shots.json').write_text(json.dumps(rows,indent=2)+'\n')
