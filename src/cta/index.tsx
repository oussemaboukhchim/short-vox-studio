import {Composition, registerRoot} from 'remotion';
import {VoxProStage} from '../engine/vox/VoxProTactile';
import {SHORT_CTA_FPS, ShortCta, shortCtaDurationInFrames} from './ShortCta';

const Preview = ({ending = false, pictureDelayFrames = 0}: {
  ending?: boolean;
  pictureDelayFrames?: number;
}) => (
  <VoxProStage showFilmLook={false}>
    <ShortCta ending={ending} pictureDelayFrames={pictureDelayFrames} />
  </VoxProStage>
);

const Root = () => (
  <>
    <Composition id="ReusableShortCta" component={Preview}
      width={1080} height={1920} fps={SHORT_CTA_FPS} durationInFrames={shortCtaDurationInFrames()} />
    <Composition id="ReusableShortCtaEnd" component={Preview} defaultProps={{ending: true}}
      width={1080} height={1920} fps={SHORT_CTA_FPS} durationInFrames={shortCtaDurationInFrames(true)} />
  </>
);

registerRoot(Root);
