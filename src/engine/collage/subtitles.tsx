import React, {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadLocalFont} from './fonts';

export type CaptionWord = {index: number; text: string; start: number; end: number};
export type CaptionCue = {
  start: number; end: number; text: string; words: CaptionWord[]; hidden: boolean;
  placement: {x: number; y: number; width: number; font_size: number};
};
export type CaptionData = {version: number; script: string; cues: CaptionCue[]};
export type EpisodeTimeline = {
  fps: number; frames: number; audio_duration_seconds: number;
  anchors: Array<{source: number; target: number}>;
};

// Generated JSON is loaded from public/, keeping caches out of source control.
// Missing or invalid data aborts rendering rather than silently omitting subtitles.
export function useJsonAsset<T>(file: string): T | null {
  const [handle] = useState(() => delayRender(`Load ${file}`));
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    let active = true;
    fetch(staticFile(file))
      .then((response) => {
        if (!response.ok) throw new Error(`${file}: HTTP ${response.status}; run ./factory voice first`);
        return response.json() as Promise<T>;
      })
      .then((value) => {if (active) {setData(value); continueRender(handle);}})
      .catch((error: Error) => {if (active) cancelRender(error);});
    return () => {active = false;};
  }, [file, handle]);
  return data;
}

export function sourceFrameAt(frame: number, anchors: EpisodeTimeline['anchors']): number {
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (frame <= b.target) return a.source + Math.max(0, (frame - a.target) / (b.target - a.target)) * (b.source - a.source);
  }
  return anchors[anchors.length - 1].source;
}

export function targetFrameAt(frame: number, anchors: EpisodeTimeline['anchors']): number {
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (frame <= b.source) return Math.round(a.target + Math.max(0, (frame - a.source) / (b.source - a.source)) * (b.target - a.target));
  }
  return anchors[anchors.length - 1].target;
}

export const PaperSubtitles: React.FC<{data: CaptionData}> = ({data}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const time = frame / fps;
  useEffect(() => {loadLocalFont('Factory Caption', 'fonts/DejaVuSans.ttf');}, []);
  const cue = data.cues.find((item) => !item.hidden && time >= item.start && time < item.end);
  if (!cue) return null;
  const {x, y, width: boxWidth, font_size} = cue.placement;
  if (cue.words.length < 2 || cue.words.length > 5) throw new Error('Caption groups must contain 2–5 words');
  // Conservative default Shorts safe area; inspect each scene for object collisions.
  if (x < 64 || y < 160 || x + boxWidth > width - 180 || y + 240 > height - 360) {
    throw new Error('Caption placement leaves the configured Shorts safe area');
  }
  return <div style={{position: 'absolute', left: x, top: y, width: boxWidth,
    filter: 'drop-shadow(4px 7px 2px #231b1530)', pointerEvents: 'none'}}>
    <div style={{padding: '15px 20px 18px', background: '#f5e6c5', color: '#20262b',
      clipPath: 'polygon(1% 4%, 20% 0%, 44% 3%, 71% 0%, 99% 5%, 100% 94%, 76% 100%, 48% 97%, 23% 100%, 0% 95%)',
      fontFamily: 'Factory Caption, DejaVu Sans', fontSize: font_size, fontWeight: 700,
      lineHeight: 1.12, letterSpacing: '-1px', transform: 'rotate(-1.2deg)',
      overflowWrap: 'normal', whiteSpace: 'normal'}}>
      {cue.words.map((word, i) => <React.Fragment key={word.index}>
        {i > 0 ? ' ' : null}<span style={{color: time >= word.start && time < word.end ? '#9d2419' : '#20262b'}}>{word.text}</span>
      </React.Fragment>)}
    </div>
  </div>;
};

export const EpisodeSubtitles: React.FC<{episode: string}> = ({episode}) => {
  const data = useJsonAsset<CaptionData>(`generated/${episode}/captions.json`);
  if (!data) return null;
  if (data.version !== 1 || !Array.isArray(data.cues)) throw new Error('Invalid caption JSON');
  return <PaperSubtitles data={data}/>;
};
