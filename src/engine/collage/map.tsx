// Vox map board (Natural Earth land, public domain via world-atlas, d3-geo projection).
// Stripped basemap, labels set by the episode. By default NO modern political borders are drawn.
// Use `regionProjection(width, height, HEJAZ_LEVANT_BOX)` for Arabian/Levant/Persia/Abyssinia historical maps.
import React, {useMemo} from 'react';
import {geoConicEqualArea, geoPath, geoInterpolate, type GeoProjection} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Topology, GeometryCollection} from 'topojson-specification';
import landTopo from 'world-atlas/land-50m.json';
import riversChina from './data/rivers-china-50m.json';
import {interpolate, useVideoConfig} from 'remotion';
import {EASE} from './motion';
import {VOX} from './tokens';
import {camAt, camTransform, type CamKey} from './camera';

export type MapPoint = {lon: number; lat: number; label?: string; sub?: string; dx?: number; dy?: number; size?: number};

/** Great-circle overlay for LandMap. The optional sprite follows the same path and progress. */
export const MapRoute: React.FC<{
  project:(lon:number,lat:number)=>[number,number];
  from:[number,number];to:[number,number];progress:number;
  color?:string;markerSrc?:string;markerWidth?:number;
}> = ({project,from,to,progress,color='#FFF200',markerSrc,markerWidth=124}) => {
  const route=geoInterpolate(from,to);
  const p=Math.max(0,Math.min(1,progress));
  const screen=(t:number)=>{const q=route(t);return project(q[0],q[1]);};
  const d=Array.from({length:65},(_,i)=>{const q=screen(i/64);return `${i?'L':'M'}${q[0]},${q[1]}`;}).join(' ');
  const pos=screen(p),a=screen(Math.max(0,p-.01)),b=screen(Math.min(1,p+.01));
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90;
  return <g>
    <path d={d} stroke={color} strokeWidth={9} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} strokeLinecap="round"/>
    {markerSrc&&p>0?<image href={markerSrc} x={-markerWidth/2} y={-markerWidth*.3} width={markerWidth} height={markerWidth*.6} transform={`translate(${pos[0]},${pos[1]}) rotate(${angle})`}/>:null}
  </g>;
};

/** Default historical lon/lat bounding box covering Arabia, Hejaz, Sham, Iraq, Persia & Abyssinia. */
export const HEJAZ_LEVANT_BOX: [[number, number], [number, number]] = [
  [30, 12],
  [56, 39],
];

/** Generic equal-area conic projection centered automatically on any lon/lat bounding box `[[minLon, minLat], [maxLon, maxLat]]`. */
export const regionProjection = (
  width: number,
  height: number,
  box: [[number, number], [number, number]] = HEJAZ_LEVANT_BOX,
): GeoProjection => {
  const centerLon = (box[0][0] + box[1][0]) / 2;
  const latSpan = Math.max(1, box[1][1] - box[0][1]);
  const p1 = box[0][1] + latSpan * 0.25;
  const p2 = box[0][1] + latSpan * 0.75;
  return geoConicEqualArea()
    .parallels([p1, p2])
    .rotate([-centerLon, 0])
    .fitExtent(
      [
        [0, 0],
        [width, height],
      ],
      {
        type: 'Feature',
        properties: {},
        geometry: {type: 'MultiPoint', coordinates: [box[0], box[1], [box[0][0], box[1][1]], [box[1][0], box[0][1]]]},
      },
    );
};

/** China-centred equal-area conic (parallels 25°/47°), fitted to a lon/lat box. */
export const chinaProjection = (width: number, height: number, box: [[number, number], [number, number]] = [[73, 18], [135, 54]]): GeoProjection =>
  geoConicEqualArea()
    .parallels([25, 47])
    .rotate([-105, 0])
    .fitExtent(
      [
        [0, 0],
        [width, height],
      ],
      {
        type: 'Feature',
        properties: {},
        geometry: {type: 'MultiPoint', coordinates: [box[0], box[1], [box[0][0], box[1][1]], [box[1][0], box[0][1]]]},
      },
    );

/**
 * Land-only map with camera keys in lon/lat. Strokes stay the same width while zooming (non-scaling-stroke).
 * `children(project)` can draw extra overlays (routes, labels) in screen px of the unzoomed map.
 */
export const LandMap: React.FC<{
  frame: number;
  fps: number;
  keys: Array<{at: number; lon: number; lat: number; scale: number}>;
  points?: MapPoint[];
  pointsAt?: number;
  drift?: number;
  labelFont?: string;
  /** draw the Yellow River and Yangtze (Natural Earth 50m centerlines) for orientation */
  rivers?: boolean;
  box?: [[number, number], [number, number]];
  projection?: GeoProjection;
  palette?: Partial<Pick<typeof VOX,'land'|'water'|'border'|'ink'>>;
  labelColor?: string;
  children?: (project: (lon: number, lat: number) => [number, number]) => React.ReactNode;
}> = ({frame, fps, keys, points = [], pointsAt = 0, drift = 0.006, labelFont, rivers = false, box, projection: customProjection, palette, labelColor, children}) => {
  const {width, height} = useVideoConfig();
  const colors={...VOX,...palette};
  const {land, project, d, riverD} = useMemo(() => {
    const topo = landTopo as unknown as Topology<{land: GeometryCollection}>;
    const landFc = feature(topo, topo.objects.land);
    const projection = customProjection ?? chinaProjection(width, height, box);
    const path = geoPath(projection);
    const riverD = path(riversChina as unknown as GeoJSON.FeatureCollection) ?? '';
    return {land: landFc, project: (lon: number, lat: number) => projection([lon, lat]) as [number, number], d: path(landFc) ?? '', riverD};
  }, [width, height, box, customProjection]);
  void land;
  const camKeys: CamKey[] = keys.map((k) => {
    const [x, y] = project(k.lon, k.lat);
    return {at: k.at, cx: (x / width) * 100, cy: (y / height) * 100, scale: k.scale};
  });
  const k = camAt(frame, camKeys);
  const s = k.scale * (1 + (drift * Math.max(0, frame)) / fps);
  const dot = height * 0.005;
  const showPts = frame >= pointsAt;
  const ptOpacity = Math.min(1, Math.max(0, (frame - pointsAt) / Math.round((6 * fps) / 30)));
  return (
    <div style={{position: 'absolute', inset: 0, background: colors.water, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', transform: camTransform(k.cx, k.cy, s)}}>
        <svg width={width} height={height} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <path d={d} fill={colors.land} stroke={colors.border} strokeOpacity={0.55} strokeWidth={height * 0.0012} vectorEffect="non-scaling-stroke" />
          {rivers ? <path d={riverD} fill="none" stroke="#8FA8B0" strokeWidth={height * 0.0035} strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
          {children ? children(project) : null}
        </svg>
      </div>
      {/* labels and dots are drawn in screen space so their size never scales with the zoom */}
      {showPts
        ? points.map((p, i) => {
            const [x, y] = project(p.lon, p.lat);
            const sx = 50 - s * k.cx + (s * x * 100) / width;
            const sy = 50 - s * k.cy + (s * y * 100) / height;
            return (
              <div key={i} style={{position: 'absolute', left: `${sx}%`, top: `${sy}%`, opacity: ptOpacity}}>
                <div style={{position: 'absolute', width: dot * 2 * (p.size ?? 1), height: dot * 2 * (p.size ?? 1), borderRadius: '50%', background: colors.ink, transform: 'translate(-50%,-50%)'}} />
                {p.label ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: (p.dx ?? 1.2) * dot * 2,
                      top: (p.dy ?? -1.6) * dot * 2,
                      fontFamily: labelFont,
                      fontWeight: 700,
                      fontSize: height * 0.03,
                      letterSpacing: '0.08em',
                      color: labelColor ?? colors.ink,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.label}
                    {p.sub ? <div style={{fontWeight: 400, fontSize: height * 0.02, letterSpacing: '0.04em', color: 'rgba(20,20,20,.7)', marginTop: height * 0.004}}>{p.sub}</div> : null}
                  </div>
                ) : null}
              </div>
            );
          })
        : null}
    </div>
  );
};

/**
 * Dark relief map (Vox Atlas look, measured: slate #1c2128–#2d343c land on near-black water, saturated
 * flat fills for regions). Relief is simulated: fractal noise lit as a height map, clipped to land.
 * `focus` draws a schematic (not a border claim) translucent disc around a place.
 */
export const DarkReliefMap: React.FC<{
  frame: number;
  fps: number;
  keys: Array<{at: number; lon: number; lat: number; scale: number}>;
  drift?: number;
  rivers?: boolean;
  riverGlow?: string;
  focus?: {lon: number; lat: number; radiusPctH: number; color: string; at: number};
  box?: [[number, number], [number, number]];
  children?: (screen: (lon: number, lat: number) => [number, number]) => React.ReactNode;
}> = ({frame, fps, keys, drift = 0.01, rivers = true, riverGlow = '#7FB3C9', focus, box, children}) => {
  const {width, height} = useVideoConfig();
  const {project, d, riverD} = useMemo(() => {
    const topo = landTopo as unknown as Topology<{land: GeometryCollection}>;
    const landFc = feature(topo, topo.objects.land);
    const projection = chinaProjection(width, height, box);
    const path = geoPath(projection);
    return {
      project: (lon: number, lat: number) => projection([lon, lat]) as [number, number],
      d: path(landFc) ?? '',
      riverD: path(riversChina as unknown as GeoJSON.FeatureCollection) ?? '',
    };
  }, [width, height, box]);
  const camKeys: CamKey[] = keys.map((k) => {
    const [x, y] = project(k.lon, k.lat);
    return {at: k.at, cx: (x / width) * 100, cy: (y / height) * 100, scale: k.scale};
  });
  const k = camAt(frame, camKeys);
  const s = k.scale * (1 + (drift * Math.max(0, frame)) / fps);
  // screen-space (% of frame) position of a lon/lat under the current camera
  const screen = (lon: number, lat: number): [number, number] => {
    const [x, y] = project(lon, lat);
    return [50 - s * k.cx + (s * x * 100) / width, 50 - s * k.cy + (s * y * 100) / height];
  };
  const fr = focus ? interpolate(frame, [focus.at, focus.at + Math.round((10 * fps) / 24)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.voxCamera}) : 0;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#0b0e11', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', transform: camTransform(k.cx, k.cy, s)}}>
        <svg width={width} height={height} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <clipPath id="landClip">
              <path d={d} />
            </clipPath>
            <filter id="relief" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency={0.011} numOctaves={5} seed={11} result="h" />
              <feDiffuseLighting in="h" surfaceScale={5} lightingColor="#ffffff" result="lit">
                <feDistantLight azimuth={315} elevation={38} />
              </feDiffuseLighting>
              <feComponentTransfer in="lit" result="dim">
                <feFuncR type="linear" slope={0.32} intercept={0.04} />
                <feFuncG type="linear" slope={0.34} intercept={0.05} />
                <feFuncB type="linear" slope={0.37} intercept={0.06} />
              </feComponentTransfer>
            </filter>
            <filter id="riverGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={height * 0.004} result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g clipPath="url(#landClip)">
            <rect width={width} height={height} fill="#2d343c" />
            <rect width={width} height={height} filter="url(#relief)" style={{mixBlendMode: 'soft-light'}} opacity={0.85} />
          </g>
          <path d={d} fill="none" stroke="rgba(242,242,242,.28)" strokeWidth={height * 0.0012} vectorEffect="non-scaling-stroke" />
          {rivers ? (
            <path d={riverD} fill="none" stroke={riverGlow} strokeWidth={height * 0.0032} strokeLinecap="round" vectorEffect="non-scaling-stroke" filter="url(#riverGlow)" />
          ) : null}
        </svg>
      </div>
      {focus && fr > 0
        ? (() => {
            const [fx, fy] = screen(focus.lon, focus.lat);
            const r = (focus.radiusPctH / 100) * height * s * fr;
            return (
              <div
                style={{
                  position: 'absolute',
                  left: `${fx}%`,
                  top: `${fy}%`,
                  width: r * 2,
                  height: r * 2,
                  marginLeft: -r,
                  marginTop: -r,
                  borderRadius: '50%',
                  background: focus.color,
                  opacity: 0.72,
                  border: `${height * 0.003}px dashed rgba(242,242,242,.8)`,
                }}
              />
            );
          })()
        : null}
      {children ? children(screen) : null}
    </div>
  );
};
