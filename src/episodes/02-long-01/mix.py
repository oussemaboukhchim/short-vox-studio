"""Lossless chapter-independent VOX mix. Use Remotion frame offsets at 48 kHz."""
from pathlib import Path
import json,subprocess
src=Path(__file__).parent
d=json.loads((src/'timeline.json').read_text())
cues=[(c['frame'],'pageTurn',-32) for c in d['chapters'][1:]]
for ch,index in enumerate((2,3,7,4,4,4,6,7)):
 beat=next(b for b in d['beats'] if b['ch']==ch and b['index']==index)
 cues.append((int(.5+24*beat['from']),'marker' if ch in (0,2,4) else 'paper',-33))
cmd=['ffmpeg','-nostdin','-y','-v','error','-i','public/generated/02-long-01/voice.wav']
filters=['[0:a]aresample=48000,aformat=channel_layouts=mono[a0]']
for i,(frame,event,db) in enumerate(cues,1):
 cmd+=['-i',f'public/audio/sfx/synth/{event}_{frame%3+1}.wav']
 filters.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=mono,volume={db}dB,adelay={frame*2000}S:all=1[a{i}]')
filters.append(''.join(f'[a{i}]' for i in range(16))+'amix=inputs=16:duration=first:normalize=0[m]')
subprocess.run(cmd+['-filter_complex',';'.join(filters),'-map','[m]','-c:a','pcm_s24le','out/abu/render/mix.wav'],check=True)
