/**
 * Colour layer art: a picture whose brightness is height, printed in filaments stacked from
 * dark to light. Where the relief is thin only the dark first colour shows; where it stands
 * tall the lighter colours cover it, and thin layers of one over another blend between them.
 *
 * The relief is one mesh built directly over a grid of samples (far too many for
 * booleans), then cut into a slab per colour at heights rounded to whole layers. Those are
 * separate parts for a multi-colour printer; the notes give the same heights as colour
 * changes for a printer with one nozzle.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { Manifold, ManifoldContext } from '@pf/engine-manifold';
import type { Grey, PhotoInput } from './photo';
import { decodePhoto, sampleAt, sunset } from './photo';

export interface Params {
  width: number;
  base: number;
  frame: number;
  relief: number;
  gamma: number;
  contrast: number;
  invert: boolean;
  detail: 'draft' | 'normal' | 'fine';
  colours: number;
  start2: number;
  start3: number;
  start4: number;
  color1: RGB;
  color2: RGB;
  color3: RGB;
  color4: RGB;
}

export const SPACING: Record<Params['detail'], number> = { draft: 0.8, normal: 0.4, fine: 0.25 };
/** Most samples on the longer side, whatever the detail. */
const MAX_SAMPLES = 900;
const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** Brightness 0…255 to 0…1 of the relief, through contrast, midtones and invert. */
export function toner(p: Pick<Params, 'gamma' | 'contrast' | 'invert'>): (grey: number) => number {
  return (grey) => {
    let t = grey / 255;
    if (p.invert) t = 1 - t;
    t = Math.max(0, Math.min(1, (t - 0.5) * p.contrast + 0.5));
    return Math.pow(t, p.gamma);
  };
}

/** Where each colour starts, mm from the bed, rounded to whole layers; the first starts at 0. */
export function bandStarts(p: Pick<Params, 'base' | 'relief' | 'colours' | 'start2' | 'start3' | 'start4'>, layer: number): number[] {
  const starts = [0];
  const pct = [p.start2, p.start3, p.start4].slice(0, p.colours - 1);
  let prev = 0;
  for (const s of pct) {
    let z = Math.round((p.base + (p.relief * s) / 100) / layer) * layer;
    z = Math.max(z, prev + layer);
    starts.push(Math.round(z * 1000) / 1000);
    prev = z;
  }
  return starts;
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
  // Walls, each facing out.
  for (let i = 0; i + 1 < nx; i++) {
    tris.push(t(i, 0), b(i, 0), b(i + 1, 0), t(i, 0), b(i + 1, 0), t(i + 1, 0));
    tris.push(t(i, ny - 1), t(i + 1, ny - 1), b(i + 1, ny - 1), t(i, ny - 1), b(i + 1, ny - 1), b(i, ny - 1));
  }
  for (let j = 0; j + 1 < ny; j++) {
    tris.push(t(0, j), t(0, j + 1), b(0, j + 1), t(0, j), b(0, j + 1), b(0, j));
    tris.push(t(nx - 1, j), b(nx - 1, j), b(nx - 1, j + 1), t(nx - 1, j), b(nx - 1, j + 1), t(nx - 1, j + 1));
  }
  const mesh = new ctx.wasm.Mesh({ numProp: 3, vertProperties: pos, triVerts: new Uint32Array(tris) });
  const m = ctx.Manifold.ofMesh(mesh);
  if (m.status() !== 'NoError') throw new Error(`The relief did not close (${m.status()}).`);
  return m;
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const own = decodePhoto(ctx.inputs.photo as PhotoInput | undefined);
  const g: Grey = own ?? sunset();
  if (!own) note('Showing a sample sunset: choose a photo in the Photo panel.');

  // The grid: the picture's shape at the chosen spacing.
  const W = p.width;
  const D = (W * g.height) / g.width;
  const spacing = Math.max(SPACING[ctx.draft ? 'draft' : p.detail], Math.max(W, D) / MAX_SAMPLES);
  const nx = Math.max(2, Math.round(W / spacing) + 1);
  const ny = Math.max(2, Math.round(D / spacing) + 1);
  const tone = toner(p);
  const fw = Math.max(0, p.frame);
  const top = p.base + p.relief;
  const height = (i: number, j: number) => {
    const x = (W * i) / (nx - 1);
    const y = (D * j) / (ny - 1);
    if (fw > 0 && (x < fw || x > W - fw || y < fw || y > D - fw)) return top;
    return p.base + p.relief * tone(sampleAt(g, i / (nx - 1), j / (ny - 1)));
  };
  const relief = heightfield(ctx, nx, ny, W, D, height);

  // A slab per colour, cut at whole layers.
  const layer = ctx.printer.layerHeight;
  const starts = bandStarts(p, layer);
  const colours = [p.color1, p.color2, p.color3, p.color4];
  const parts: Part[] = [];
  starts.forEach((z0, k) => {
    const z1 = starts[k + 1];
    let slab = z0 > 0 ? relief.trimByPlane([0, 0, 1], z0) : relief;
    if (z1 !== undefined) slab = slab.trimByPlane([0, 0, -1], -z1);
    const part = ctx.part(slab, `Colour ${k + 1}`, colours[k]!);
    if (part) parts.push(part);
  });
  if (parts.length < starts.length) note('A colour starts above the tallest part of the picture and is left out: lower its start or raise the relief.', 'warning');
  if (starts.at(-1)! >= top) note('The last colour starts at the very top; nothing of it would show.', 'warning');

  const changes = starts.slice(1).map((z, k) => `${fmt(z)} mm (colour ${k + 2})`);
  note(`One nozzle: print in colour 1 and change filament at ${changes.join(', ')}. With a multi-colour printer, each colour is its own part.`);
  note(`Print flat at ${fmt(layer)} mm layers, 100 % infill so no infill pattern shows through, and the picture facing up.`);
  if (p.base < 2 * layer) note('The base is under two layers and may print with gaps.', 'warning');
  return { parts, diagnostics, summary: `${fmt(W)} × ${fmt(D)} × ${fmt(top)} mm · ${nx} × ${ny} samples` };
}
