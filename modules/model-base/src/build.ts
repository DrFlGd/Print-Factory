/**
 * A display base for a model you load.
 *
 * The model is scaled, turned, centred and stood on the base. Its footprint (its outline
 * seen from above) and the name plate in front of it decide the base's size when it fits
 * the model. Standing on the base, model and base are two parts that meet on the top face;
 * printed apart, the base gets a socket the shape of the model's foot (its slice just above
 * the bottom, grown by the clearance) and the model lies beside it.
 */
import type { BuildResult, Contour, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import type { StoredMesh } from '@pf/mesh';
import { isStoredMesh, meshSolid } from '@pf/mesh';
import { circle, regularPolygon } from '@pf/shapes';
import { text as layoutText } from '@pf/text';

export interface Params {
  modelScale: number;
  turn: number;
  place: 'together' | 'separate';
  socketDepth: number;
  socketClearance: number;
  shape: 'circle' | 'oval' | 'square' | 'hexagon';
  sizeBy: 'auto' | 'fixed';
  margin: number;
  width: number;
  depth: number;
  height: number;
  edge: 'square' | 'chamfer' | 'round' | 'stepped';
  edgeSize: number;
  text: string;
  font: string;
  textSize: number;
  textStyle: 'raised' | 'engraved';
  magnets: number;
  magnetDiameter: number;
  magnetHeight: number;
  baseColor: RGB;
  modelColor: RGB;
  textColor: RGB;
}

const TEXT_RAISE = 0.8;
const TEXT_DEPTH = 0.6;
const GAP = 8;
const fmt = (v: number) => String(Math.round(v * 10) / 10);

/** A chess pawn to stand in until a model is loaded, 32 mm tall. */
export function samplePawn(ctx: ManifoldContext<Params>): Manifold {
  // Profile as (radius, height), revolved round Z.
  const profile = [0, 0, 11, 0, 11, 2.5, 9, 4, 6.5, 6, 5, 16, 7.5, 18, 7.5, 19.5, 4.5, 21, 0, 21];
  const body = ctx.cs([profile]).revolve(ctx.draft ? 32 : 96);
  const head = ctx.Manifold.sphere(6.5, ctx.draft ? 24 : 64).translate([0, 0, 25.5]);
  return body.add(head);
}

/** The base's outline for a half-width a and half-depth b. */
function outlineOf(ctx: ManifoldContext<Params>, shape: Params['shape'], a: number, b: number): CrossSection {
  const segs = ctx.draft ? 64 : 160;
  if (shape === 'circle') return ctx.cs([circle(a, segs)]);
  if (shape === 'oval') return ctx.cs([circle(1, segs)]).scale([a, b]);
  if (shape === 'hexagon') return ctx.cs([regularPolygon(6, a / Math.cos(Math.PI / 6))]).rotate(30);
  const r = Math.min(a, b) * 0.12;
  return ctx.offset(ctx.cs([[-a + r, -b + r, a - r, -b + r, a - r, b - r, -a + r, b - r]]), r);
}

/**
 * Half-sizes that hold every point with a margin: for a circle or hexagon the farthest
 * point from the centre, for an oval the ellipse through the farthest points' box scaled.
 */
export function fitSize(shape: Params['shape'], points: [number, number][], margin: number): { a: number; b: number } {
  if (!points.length) return { a: margin, b: margin };
  if (shape === 'circle' || shape === 'hexagon') {
    const r = Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
    return { a: r + margin, b: r + margin };
  }
  const ax = Math.max(...points.map(([x]) => Math.abs(x)), 1e-6);
  const by = Math.max(...points.map(([, y]) => Math.abs(y)), 1e-6);
  if (shape === 'square') return { a: ax + margin, b: by + margin };
  // The smallest ellipse with these proportions through the farthest point, grown by the margin.
  const k = Math.max(...points.map(([x, y]) => Math.hypot(x / ax, y / by)), 1);
  return { a: ax * k + margin, b: by * k + margin };
}

function base(ctx: ManifoldContext<Params>, p: Params, outline: CrossSection): Manifold {
  const H = p.height;
  const e = Math.min(p.edgeSize, H * 0.6);
  if (p.edge === 'chamfer' || p.edge === 'round') return ctx.edged(outline, H, { top: e, style: p.edge === 'round' ? 'round' : 'chamfer' });
  if (p.edge === 'stepped') {
    const lower = H * 0.45;
    return ctx.extrude(outline, lower + 0.01).add(ctx.extrude(ctx.offset(outline, -e), H - lower, lower));
  }
  return ctx.extrude(outline, H);
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const stored = ctx.inputs.model;
  const H = p.height;

  // The model, scaled, turned, centred over the origin and standing on z = 0.
  let model = isStoredMesh(stored) ? meshSolid(ctx as unknown as ManifoldContext<unknown>, stored as StoredMesh) : samplePawn(ctx);
  if (!isStoredMesh(stored)) note('Showing a sample pawn: choose your own STL, 3MF or OBJ in the 3D model panel.');
  const k = p.modelScale / 100;
  model = model.scale([k, k, k]).rotate([0, 0, p.turn]);
  let mb = model.boundingBox();
  model = model.translate([-(mb.min[0] + mb.max[0]) / 2, -(mb.min[1] + mb.max[1]) / 2, -mb.min[2]]);
  mb = model.boundingBox();
  const modelH = mb.max[2] - mb.min[2];
  const footprint = model.project();
  const hull: Contour[] = ctx.contours(footprint.hull());

  // The name plate's letters, in front of the model.
  let letters: CrossSection | null = null;
  let band = 0;
  let lw = 0;
  if (p.text.trim()) {
    const t = await layoutText(p.font, p.text.trim(), { capHeight: p.textSize, align: 'center' }, ctx.inputs);
    if (t.missing.length) note(`No bundled font has ${t.missing.map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');
    if (t.contours.length) {
      letters = ctx.cs(t.contours);
      const b = letters.bounds();
      lw = b.max[0] - b.min[0];
      band = b.max[1] - b.min[1];
      letters = letters.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]);
    }
  }

  // Lay out: the model behind, the letters in front, the pair centred.
  const fy0 = mb.min[1];
  const gap = 3;
  const textY = letters ? fy0 - gap - band / 2 : 0;
  const shift = letters ? -(textY - band / 2 + mb.max[1]) / 2 : 0;
  const points: [number, number][] = [];
  for (const c of hull) for (let i = 0; i < c.length; i += 2) points.push([c[i]!, c[i + 1]! + shift]);
  if (letters) for (const sx of [-1, 1]) for (const sy of [-1, 1]) points.push([(sx * lw) / 2, textY + shift + (sy * band) / 2]);

  let a: number;
  let b: number;
  if (p.sizeBy === 'fixed') {
    a = p.width / 2;
    b = p.shape === 'oval' || p.shape === 'square' ? p.depth / 2 : a;
  } else {
    const inset = p.edge === 'square' ? 0 : Math.min(p.edgeSize, H * 0.6);
    ({ a, b } = fitSize(p.shape, points, p.margin + inset));
  }
  const outline = outlineOf(ctx, p.shape, a, b);
  let body = base(ctx, p, outline);

  // Does everything fit on the flat top?
  const top = p.edge === 'square' ? outline : ctx.offset(outline, -Math.min(p.edgeSize, H * 0.6));
  const used = ctx.cs(hull).translate([0, shift]).add(letters ? letters.translate([0, textY + shift]) : ctx.CrossSection.union([]));
  if (used.subtract(top).area() > 1) note('The model or the name runs off the top of the base. Make the base larger.', 'warning');

  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };

  // Name plate.
  let raised: Manifold | null = null;
  if (letters) {
    const placed = letters.translate([0, textY + shift]);
    if (p.textStyle === 'raised') raised = ctx.extrude(placed, TEXT_RAISE, H - 0.01);
    else body = body.subtract(ctx.extrude(placed, TEXT_DEPTH + 0.01, H - TEXT_DEPTH));
  }

  // Magnets from underneath.
  if (p.magnets > 0) {
    const d = p.magnetDiameter + 2 * ctx.fit(0.1);
    const depth = p.magnetHeight + 0.2;
    if (depth > H - 0.8) note(`The base is too thin for ${fmt(p.magnetHeight)} mm magnets; make it at least ${fmt(depth + 0.8)} mm tall.`, 'warning');
    const ring = Math.min(a, b) * 0.55;
    const spots: [number, number][] = p.magnets === 1 ? [[0, 0]] : Array.from({ length: p.magnets }, (_, i) => {
      const t = Math.PI / 2 + (2 * Math.PI * i) / p.magnets + (p.magnets === 4 ? Math.PI / 4 : 0);
      return [ring * Math.cos(t), ring * Math.sin(t)] as [number, number];
    });
    body = body.subtract(ctx.union(spots.map(([x, y]) => ctx.Manifold.cylinder(depth + 0.01, d / 2, d / 2, 48).translate([x, y, -0.01]))));
  }

  // The model: on the base, or beside it with a socket for its foot.
  if (p.place === 'separate') {
    const foot = model.slice(Math.min(0.2, modelH / 2));
    const socket = ctx.offset(foot, ctx.fit(p.socketClearance));
    const depth = Math.min(p.socketDepth, H - 1);
    body = body.subtract(ctx.extrude(socket.translate([0, shift]), depth + 1, H - depth));
    add(body, 'Base', p.baseColor);
    if (raised) add(raised, 'Name', p.textColor);
    add(model.translate([a + (mb.max[0] - mb.min[0]) / 2 + GAP, 0, 0]), 'Model', p.modelColor);
    note(`Socket ${fmt(depth)} mm deep, ${fmt(ctx.fit(p.socketClearance))} mm larger than the model's foot all round: glue the model in.`);
  } else {
    add(body, 'Base', p.baseColor);
    if (raised) add(raised, 'Name', p.textColor);
    add(model.translate([0, shift, H]), 'Model', p.modelColor);
  }

  const W = 2 * a;
  const D = 2 * b;
  return { parts, diagnostics, summary: `Base ${fmt(W)} × ${fmt(D)} × ${fmt(H)} mm · model ${fmt(mb.max[0] - mb.min[0])} × ${fmt(mb.max[1] - mb.min[1])} × ${fmt(modelH)} mm` };
}
