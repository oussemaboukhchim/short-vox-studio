import {Audio, getStaticFiles, staticFile} from 'remotion';

export const NarrationTrack = ({file}: {file: string}) => {
  if (!getStaticFiles().some(({name}) => name === file)) {
    throw new Error(`Missing narration public/${file}. Restore the original recording before rendering this episode.`);
  }
  return <Audio src={staticFile(file)} />;
};
