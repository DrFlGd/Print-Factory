/**
 * Routes and terrain.
 *
 * Route map: the GPX track projected flat, simplified to a tenth of a millimetre, drawn as
 * a line of the given width (each segment the hull of its two end circles), raised on a
 * plate or standing alone; with "climb", each segment is the hull of two posts as tall as
 * the elevation there, so the line rises and falls with the hills.
 *
 * Elevation profile: distance across, elevation up, over a band for the words, lying flat
 * to print and stood up in a slotted foot.
 *
 * Terrain: a heightmap picture as a relief, cut into lowlands, hills and peaks at whole
 * layers for three colours.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { circle, roundedRect } from '@pf/shapes';
import { text as layoutText } from '@pf/text';
import type { Grey, PhotoInput } from './heightmap';
import { decodePhoto, sampleAt, sampleTerrain } from './heightmap';
import type { RouteInput } from './route';
import { climbLabel, distanceLabel, project, sampleRoute, simplify, stats } from './route';

export interface Params {
  product: 'map' | 'profile' | 'terrain';
  plate: 'rounded' | 'circle' | 'none';
  size: number;
  lineWidth: number;
  lineHeight: number;
  climb: number;
  markers: boolean;
  length: number;
  profileHeight: number;
  thickness: number;
  stand: boolean;
  reliefHeight: number;
  terrainBase: number;
  bands: boolean;
  hills: number;
  peaks: number;
  title: string;
  stats: boolean;
  units: 'km' | 'mi';
  font: string;
  plateColor: RGB;
  routeColor: RGB;
  lowColor: RGB;
  hillColor: RGB;
  peakColor: RGB;
}

type Note = (m: string, l?: Diagnostic['level']) => void;

const PLATE = 3;
const MARGIN = 10;
const WORDS_RAISE = 0.8;
/** Profile: the band under the climb that carries the words. */
const BAND = 12;
const fmt = (v: number) => String(Math.round(v * 10) / 10);

function routeOf(ctx: ManifoldContext<Params>, note: Note): RouteInput {
  const r = ctx.inputs.route as RouteInput | undefined;
  if (r && Array.isArray(r.points) && r.points.length >= 2) return r;
  note('Showing a sample loop: choose your GPX file in the Route panel.');
  return sampleRoute();
}

/** The words: title, and the distance and climb if asked, as one centred block. */
async function wordsOf(ctx: ManifoldContext<Params>, length: number, ascent: number, cap: number): Promise<CrossSection | null> {
  const p = ctx.params;
  const lines = [p.title.trim(), p.stats ? `${distanceLabel(length, p.units)} · ${climbLabel(ascent, p.units)}` : ''].filter(Boolean);
  if (!lines.length) return null;
  const t = await layoutText(p.font, lines.join('\n'), { capHeight: cap, align: 'center', lineHeight: 1.45 }, ctx.inputs);
  if (!t.contours.length) return null;
  return ctx.cs(t.contours);
}

function fitInto(s: CrossSection, w: number, h: number, cx: number, cy: number): CrossSection {
  const b = s.bounds();
  const k = Math.min(1, w / Math.max(1e-6, b.max[0] - b.min[0]), h / Math.max(1e-6, b.max[1] - b.min[1]));
  return s
    .translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2])
    .scale([k, k])
    .translate([cx, cy]);
}

async function buildMap(ctx: ManifoldContext<Params>, note: Note): Promise<BuildResult> {
  const p = ctx.params;
  const route = routeOf(ctx, note);
  const st = stats(route.points);
  const metres = project(route.points);
  const plate = p.plate !== 'none';
  const words = plate ? await wordsOf(ctx, st.length, st.ascent, Math.max(3, p.size * 0.035)) : null;
  const wb = words?.bounds();
  const wordsH = wb ? wb.max[1] - wb.min[1] : 0;

  // Scale the route into the plate, leaving a band for the words underneath.
  const xs = metres.map((m) => m[0]);
  const ys = metres.map((m) => m[1]);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const margin = plate ? MARGIN : p.lineWidth;
  const room = p.size - 2 * margin;
  const roundPlate = p.plate === 'circle';
  const band = wordsH ? wordsH + 6 : 0;
  const k = roundPlate ? (room - band) / Math.max(1e-6, Math.hypot(spanX, spanY)) : Math.min(room / Math.max(1e-6, spanX), (room - band) / Math.max(1e-6, spanY));
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  let xy = metres.map(([x, y]) => [(x - cx) * k, (y - cy) * k + band / 2] as [number, number]);
  const keep = simplify(xy, 0.1);
  xy = keep.map((i) => xy[i]!);
  const ele = keep.map((i) => route.points[i]![2]);
  const eRange = Math.max(1, st.maxEle - st.minEle);

  // The plate.
  const w = Math.abs(spanX * k) + 2 * margin;
  const h = Math.abs(spanY * k) + band + 2 * margin;
  const base = plate ? (roundPlate ? ctx.cs([circle(p.size / 2, 160)]) : ctx.cs([roundedRect(Math.max(w, 40), Math.max(h, 30), 6)])) : null;
  const z0 = plate ? PLATE : 0;

  // The line: hulls of circles (flat) or of posts (climbing).
  const r = p.lineWidth / 2;
  const segs = ctx.draft ? 10 : 16;
  const pieces: Manifold[] = [];
  const post = (i: number) => {
    const t = p.climb > 0 ? ((ele[i]! - st.minEle) / eRange) * p.climb : 0;
    return ctx.Manifold.cylinder(p.lineHeight + t, r, r, segs).translate([xy[i]![0], xy[i]![1], z0 - 0.01]);
  };
  if (p.climb > 0) {
    for (let i = 0; i + 1 < xy.length; i++) pieces.push(ctx.Manifold.hull([post(i), post(i + 1)]));
  } else {
    const flat: CrossSection[] = [];
    const dot = (i: number) => ctx.cs([circle(r, segs)]).translate(xy[i]!);
    for (let i = 0; i + 1 < xy.length; i++) flat.push(ctx.CrossSection.hull([dot(i), dot(i + 1)]));
    pieces.push(ctx.extrude(ctx.CrossSection.union(flat), p.lineHeight + 0.01, z0 - 0.01));
  }
  if (p.markers && xy.length > 1) {
    const [sx, sy] = xy[0]!;
    const [fx, fy] = xy[xy.length - 1]!;
    pieces.push(ctx.extrude([circle(r * 2.2, 32)], p.lineHeight + 0.01, z0 - 0.01).translate([sx, sy, 0]));
    const ring = ctx.cs([circle(r * 3.2, 40)]).subtract(ctx.cs([circle(r * 2, 40)]));
    pieces.push(ctx.extrude(ring, p.lineHeight + 0.01, z0 - 0.01).translate([fx, fy, 0]));
  }
  let line = ctx.union(pieces);

  const parts: Part[] = [];
  if (base) {
    const bb = base.bounds();
    if (words && wb) {
      const placed = fitInto(words, (bb.max[0] - bb.min[0]) * (roundPlate ? 0.62 : 0.9), wordsH, 0, Math.min(...xy.map((q) => q[1])) - r * 3.5 - wordsH / 2 - 2);
      line = line.add(ctx.extrude(placed, WORDS_RAISE + 0.01, z0 - 0.01));
    }
    const part = ctx.part(ctx.extrude(base, PLATE), 'Plate', p.plateColor);
    if (part) parts.push(part);
  }
  const routePart = ctx.part(line, 'Route', p.routeColor);
  if (routePart) parts.push(routePart);
  if (!plate && p.lineWidth < 2) note('A line under 2 mm wide is fragile on its own; make it wider or add a plate.', 'warning');
  note(`${route.name || 'Route'}: ${distanceLabel(st.length, p.units)}, ${climbLabel(st.ascent, p.units)}, ${route.points.length} points drawn with ${xy.length}.`);
  const all = partsSize(parts);
  return { parts, summary: `${fmt(all[0])} × ${fmt(all[1])} × ${fmt(all[2])} mm · 1 : ${Math.round(1000 / k).toLocaleString('en-GB')}` };
}

function partsSize(parts: Part[]): [number, number, number] {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts)
    for (let i = 0; i < part.positions.length; i += 3)
      for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a]!, part.positions[i + a]!);
        max[a] = Math.max(max[a]!, part.positions[i + a]!);
      }
  return [max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!];
}

async function buildProfile(ctx: ManifoldContext<Params>, note: Note): Promise<BuildResult> {
  const p = ctx.params;
  const route = routeOf(ctx, note);
  const st = stats(route.points);
  const L = p.length;
  const range = st.maxEle - st.minEle;
  const flat = range < 1;
  if (flat) note('The route is flat (or the GPX file has no elevation): the profile is a level bar.', 'warning');
  let pts = route.points.map((q, i) => [(st.along[i]! / Math.max(1, st.length)) * L, BAND + (flat ? p.profileHeight / 2 : ((q[2] - st.minEle) / range) * p.profileHeight)] as [number, number]);
  pts = simplify(pts, 0.05).map((i) => pts[i]!);
  const outline: number[] = [0, 0, L, 0];
  for (let i = pts.length - 1; i >= 0; i--) outline.push(pts[i]![0], pts[i]![1]);
  const shape = ctx.cs([outline]).translate([-L / 2, 0]);
  const T = p.thickness;
  const plaque = ctx.extrude(shape, T);

  const parts: Part[] = [];
  const part = ctx.part(plaque, 'Plaque', p.plateColor);
  if (part) parts.push(part);
  const words = await wordsOf(ctx, st.length, st.ascent, 3.2);
  if (words) {
    const placed = fitInto(words, L - 10, BAND - 3.5, 0, BAND / 2);
    const w = ctx.part(ctx.extrude(placed, WORDS_RAISE + 0.01, T - 0.01), 'Words', p.routeColor);
    if (w) parts.push(w);
  }
  if (p.stand) {
    // A foot with a slot the plaque stands in, beside it.
    const slot = T + 2 * ctx.fit(0.15);
    const footW = Math.min(L * 0.6, 80);
    const footD = Math.max(22, slot + 14);
    const foot = ctx.edged(ctx.cs([roundedRect(footW, footD, 4)]), 9, { top: 1.2, style: 'chamfer' }).subtract(ctx.Manifold.cube([footW - 12, slot, 7]).translate([-(footW - 12) / 2, -slot / 2, 3]));
    const s = ctx.part(foot.translate([0, -footD / 2 - 8, 0]), 'Stand', p.plateColor);
    if (s) parts.push(s);
  }
  note(`Print the plaque lying flat, then stand it in the foot.${p.stand ? '' : ' Without a foot, glue it to a block or hang it.'}`);
  note(`${distanceLabel(st.length, p.units)} across ${fmt(L)} mm; ${Math.round(range)} m of height across ${fmt(p.profileHeight)} mm.`);
  return { parts, summary: `${fmt(L)} × ${fmt(BAND + p.profileHeight)} × ${fmt(T)} mm plaque` };
}

/** A closed solid over a grid: top at height(i, j), bottom on the bed. */
export function heightfield(ctx: ManifoldContext<Params>, nx: number, ny: number, w: number, d: number, height: (i: number, j: number) => number): Manifold {
  const layer = nx * ny;
  const pos = new Float32Array(layer * 2 * 3);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = -w / 2 + (w * i) / (nx - 1);
      const y = -d / 2 + (d * j) / (ny - 1);
      const k = j * nx + i;
      pos.set([x, y, height(i, j)], k * 3);
      pos.set([x, y, 0], (layer + k) * 3);
    }
  const tris: number[] = [];
  const t = (i: number, j: number) => j * nx + i;
  const b = (i: number, j: number) => layer + j * nx + i;
  for (let j = 0; j + 1 < ny; j++)
    for (let i = 0; i + 1 < nx; i++) {
      tris.push(t(i, j), t(i + 1, j), t(i + 1, j + 1), t(i, j), t(i + 1, j + 1), t(i, j + 1));
      tris.push(b(i, j), b(i + 1, j + 1), b(i + 1, j), b(i, j), b(i, j + 1), b(i + 1, j + 1));
    }
  for (let i = 0; i + 1 < nx; i++) {
    tris.push(t(i, 0), b(i, 0), b(i + 1, 0), t(i, 0), b(i + 1, 0), t(i + 1, 0));
    tris.push(t(i, ny - 1), t(i + 1, ny - 1), b(i + 1, ny - 1), t(i, ny - 1), b(i + 1, ny - 1), b(i, ny - 1));
  }
  for (let j = 0; j + 1 < ny; j++) {
    tris.push(t(0, j), t(0, j + 1), b(0, j + 1), t(0, j), b(0, j + 1), b(0, j));
    tris.push(t(nx - 1, j), b(nx - 1, j), b(nx - 1, j + 1), t(nx - 1, j), b(nx - 1, j + 1), t(nx - 1, j + 1));
  }
  const m = ctx.Manifold.ofMesh(new ctx.wasm.Mesh({ numProp: 3, vertProperties: pos, triVerts: new Uint32Array(tris) }));
  if (m.status() !== 'NoError') throw new Error(`The relief did not close (${m.status()}).`);
  return m;
}

function buildTerrain(ctx: ManifoldContext<Params>, note: Note): BuildResult {
  const p = ctx.params;
  const own = decodePhoto(ctx.inputs.heightmap as PhotoInput | undefined);
  const g: Grey = own ?? sampleTerrain();
  if (!own) note('Showing sample hills: choose a heightmap picture in the Heightmap panel.');
  const long = Math.max(g.width, g.height);
  const W = (p.size * g.width) / long;
  const D = (p.size * g.height) / long;
  const spacing = Math.max(ctx.draft ? 1 : 0.5, p.size / 600);
  const nx = Math.max(2, Math.round(W / spacing) + 1);
  const ny = Math.max(2, Math.round(D / spacing) + 1);
  const relief = heightfield(ctx, nx, ny, W, D, (i, j) => p.terrainBase + (p.reliefHeight * sampleAt(g, i / (nx - 1), j / (ny - 1))) / 255);

  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };
  if (p.bands) {
    const layer = ctx.printer.layerHeight;
    const at = (pct: number) => Math.round((p.terrainBase + (p.reliefHeight * pct) / 100) / layer) * layer;
    const z1 = at(Math.min(p.hills, p.peaks));
    const z2 = Math.max(z1 + layer, at(Math.max(p.hills, p.peaks)));
    add(relief.trimByPlane([0, 0, -1], -z1), 'Lowlands', p.lowColor);
    add(relief.trimByPlane([0, 0, 1], z1).trimByPlane([0, 0, -1], -z2), 'Hills', p.hillColor);
    add(relief.trimByPlane([0, 0, 1], z2), 'Peaks', p.peakColor);
    note(`One nozzle: change filament at ${fmt(z1)} mm for the hills and ${fmt(z2)} mm for the peaks.`);
  } else add(relief, 'Terrain', p.lowColor);
  note('Heightmaps from map sites come as greyscale pictures: white is high. Export one around the area you want, then exaggerate the relief.');
  return { parts, summary: `${fmt(W)} × ${fmt(D)} × ${fmt(p.terrainBase + p.reliefHeight)} mm` };
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const diagnostics: Diagnostic[] = [];
  const note: Note = (message, level = 'info') => diagnostics.push({ level, message });
  const p = ctx.params;
  const r = p.product === 'terrain' ? buildTerrain(ctx, note) : p.product === 'profile' ? await buildProfile(ctx, note) : await buildMap(ctx, note);
  return { ...r, diagnostics };
}
