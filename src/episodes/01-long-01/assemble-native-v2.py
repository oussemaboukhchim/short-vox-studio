"""Verify all chapter renders; copy video streams and master the locked FLAC once."""
from __future__ import annotations
import json, subprocess, hashlib
from pathlib import Path

out=Path('out/01-long-01/native-v2')
source=Path('public/generated/01-long-01/native/voice.flac')
offsets=[0,1125,4224,7058,11848,16026,20725,23885]
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
 return h.hexdigest()
def probe(p):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(p)]))
def run(args):subprocess.run(args,check=True)
assert sha(source)=='37ca1815ad81b36479a2ba16068ffd88271c56856988df1e5cc4441160388323'
chapters=[]
for i in range(1,8):
 p=out/f'ch{i:02d}.mp4';m=json.loads((out/f'ch{i:02d}.json').read_text())
 v=probe(p)['streams'];assert len(v)==1 and v[0]['codec_type']=='video'
 v=v[0]
 assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',1920,1080,'24/1',offsets[i]-offsets[i-1])
 assert m['sha256']==sha(p) and m['from']==offsets[i-1] and m['to']==offsets[i]-1
 chapters.append(m)
concat=out/'concat-native.txt'
concat.write_text('ffconcat version 1.0\n'+''.join(f"file '{m['file']}'\nduration {m['frames']/24:.9f}\n" for m in chapters))
joined=out/'native-video-only.mp4'
run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(concat),'-c:v','copy','-an','-movflags','+faststart',str(joined)])
v=probe(joined)['streams'][0]
assert int(v['nb_frames'])==23885 and (v['width'],v['height'])==(1920,1080) and abs(float(v['duration'])-23885/24)<.04
print('Native video assembled',v['nb_frames'],v['duration'],sha(joined),flush=True)
# The first -14 LUFS target measured -15.1 on this long narration.
# Use the separately verified calibrated target for this episode, without re-encoding its video.
target=-13.2
# First pass measures original lossless source, second pass directly encodes final AAC.
first=subprocess.run(['ffmpeg','-hide_banner','-i',str(source),'-af',f'loudnorm=I={target}:TP=-2:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
stats=json.loads(first[first.rindex('{'):first.rindex('}')+1])
af=f"loudnorm=I={target}:TP=-2:LRA=11:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true"
final=out/'Khalid-VOX-native-V2-final.mp4'
run(['ffmpeg','-v','error','-y','-i',str(joined),'-i',str(source),'-map','0:v:0','-map','1:a:0','-c:v','copy','-af',af,'-ar','48000','-c:a','aac','-b:a','256k','-movflags','+faststart',str(final)])
v,a=probe(final)['streams'];assert int(v['nb_frames'])==23885 and a['codec_name']=='aac' and int(a['sample_rate'])==48000
manifest={'composition_id':'KhalidDocumentaryV2','fps':24,'frames':23885,'source_audio_sha256':sha(source),'chapter_offsets':offsets,'chapters':chapters,'video_only_sha256':sha(joined),'final_sha256':sha(final),'final_bytes':final.stat().st_size,'video_duration':float(v['duration']),'audio_duration':float(a['duration']),'master_target_lufs':target,'master_stats':stats,'narration_provider':'original locked voice, no new TTS','music':'none'}
(out/'native-assembly-v2.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Final candidate',json.dumps({k:manifest[k] for k in ('final_sha256','final_bytes','video_duration','audio_duration')}),flush=True)
