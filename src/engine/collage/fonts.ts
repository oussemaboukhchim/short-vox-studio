// Offline font profile for Linux rendering; no external font requests.
import {continueRender, delayRender, staticFile} from 'remotion';
export const FONT = {
 grotesk: 'DejaVu Sans', heroSerif: 'DejaVu Serif', heroSerifItalic: 'DejaVu Serif',
 titleSerif: 'DejaVu Serif', meta: 'DejaVu Sans', quirky: 'DejaVu Sans',
 mono: 'DejaVu Sans Mono', hand: 'DejaVu Serif', ransom: 'DejaVu Serif', annotation: 'DejaVu Sans',
};
export const VOX_FONT = {sans:'DejaVu Sans',serif:'DejaVu Serif',mono:FONT.mono,
 cjkSans:'Noto Sans CJK SC',cjkSerif:'Noto Serif CJK SC',cjkFangsong:'Zhuque Fangsong'};
export const VOX_FONT_TC = {sans:'Noto Sans CJK TC',serif:'Noto Serif CJK TC',kai:'Noto Serif CJK TC'};

/** Load a self-hosted font file from public/ (e.g. a pyftsubset .woff/.woff2) and block rendering until ready. */
export const loadLocalFont = (family: string, file: string, weight = '400') => {
  if (typeof document === 'undefined') return family;
  const handle = delayRender(`font ${family}`);
  const fmt = file.endsWith('.woff2') ? 'woff2' : file.endsWith('.woff') ? 'woff' : file.endsWith('.otf') ? 'opentype' : 'truetype';
  const face = new FontFace(family, `url(${staticFile(file)}) format('${fmt}')`, {weight});
  face
    .load()
    .then((f) => {
      (document.fonts as unknown as {add: (font: FontFace) => void}).add(f);
      continueRender(handle);
    })
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
  return family;
};
