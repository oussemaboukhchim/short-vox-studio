import {Audio, Freeze, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {VoxCaptions} from '../engine/vox/VoxCaptions';
import captions from './captions.json';

export const SHORT_CTA_FPS = 30;
const introFrames = 27;
const introSeconds = introFrames / SHORT_CTA_FPS;
const source = 'generated/short-cta/';

export const shortCtaDurationInFrames = (ending = false) =>
  captions.duration * SHORT_CTA_FPS - (ending ? introFrames : 0);

const endingCues = captions.cues
  .filter((cue) => cue.end > introSeconds)
  .map((cue) => ({
    start: Math.max(0, cue.start - introSeconds),
    end: cue.end - introSeconds,
    words: cue.words
      .filter((word) => word.end > introSeconds)
      .map((word) => ({
        ...word,
        start: Math.max(0, word.start - introSeconds),
        end: word.end - introSeconds,
      })),
  }));

const Presenter = ({trimBefore = 0}: {trimBefore?: number}) => (
  <OffthreadVideo
    muted
    src={staticFile(`${source}source-video.mp4`)}
    trimBefore={trimBefore}
    style={{width: '100%', height: '100%', objectFit: 'cover'}}
  />
);

// Mount inside the episode's VoxProStage at the start of the CTA voice.
export const ShortCta = ({
  ending = false,
  pictureDelayFrames,
}: {
  ending?: boolean;
  pictureDelayFrames?: number;
}) => {
  const motionStart = ending ? 0 : introFrames;
  const pictureStart = pictureDelayFrames ?? motionStart;
  const movingPictureStart = Math.max(pictureStart, motionStart);
  const heldFrames = movingPictureStart - pictureStart;

  return (
    <>
      {heldFrames > 0 && (
        <Sequence from={pictureStart} durationInFrames={heldFrames}>
          <Freeze frame={0}><Presenter /></Freeze>
        </Sequence>
      )}
      <Sequence from={movingPictureStart}>
        <Presenter trimBefore={movingPictureStart - motionStart} />
      </Sequence>
      <Audio src={staticFile(`${source}source-voice.m4a`)} trimBefore={ending ? introFrames : 0} />
      <VoxCaptions cues={ending ? endingCues : captions.cues} tactile top={1280} fontSize={59} />
    </>
  );
};
