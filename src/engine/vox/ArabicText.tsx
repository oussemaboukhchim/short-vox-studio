import {useEffect, useState, type ComponentPropsWithoutRef} from 'react';
import {staticFile, useDelayRender} from 'remotion';

const fonts = {
  amiri: {family: 'Short VOX Amiri', files: [['Amiri-Regular.ttf', '400']]},
  plex: {
    family: 'Short VOX Plex Arabic',
    files: [
      ['IBMPlexSansArabic-Regular.ttf', '400'],
      ['IBMPlexSansArabic-SemiBold.ttf', '600'],
    ],
  },
} as const;

export type ArabicFont = keyof typeof fonts;
const fontPromises: Partial<Record<ArabicFont, Promise<void>>> = {};

function loadFont(face: ArabicFont) {
  const {family, files} = fonts[face];
  fontPromises[face] ??= Promise.all(
    files.map(async ([file, weight]) => {
      const font = new FontFace(family, `url(${staticFile(`fonts/${file}`)})`, {weight});
      (document.fonts as unknown as {add: (f: FontFace) => void}).add(await font.load());
    }),
  ).then(() => undefined);
  return fontPromises[face];
}

export const ArabicText = ({
  face = 'amiri',
  style,
  ...props
}: ComponentPropsWithoutRef<'div'> & {face?: ArabicFont}) => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender('Load local Arabic font'));

  useEffect(() => {
    loadFont(face).then(() => continueRender(handle), cancelRender);
  }, [face, handle, continueRender, cancelRender]);

  return <div {...props} lang="ar" dir="rtl" style={{fontFamily: fonts[face].family, lineHeight: 1.4, ...style}} />;
};
