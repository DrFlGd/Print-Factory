/**
 * Filament swatch cards and a fit-test card.
 *
 * Swatch: a card with the colour's name and details, engraved or raised, and a row of thin
 * windows along the bottom edge, each one step (a layer) thicker than the last, sunk from
 * the top so their undersides stay flat on the bed. Held to the light they show how the
 * colour lets light through at each thickness, which is what a lithophane or a lamp needs.
 *
 * Fit test: a card of round holes, each a little larger than the last, and a peg with a
 * grip. The number under the first hole the peg slides through by hand is the fit offset
 * for Settings. The card itself ignores the fit offset: it measures it.
 */
import type { BuildResult, Contour, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { bounds, roundedRect } from '@pf/shapes';
import { text as layoutText } from '@pf/text';

export interface Params {
  product: 'swatch' | 'fit';
  title: string;
  details: string;
  font: string;
  textStyle: 'engraved' | 'raised';
  width: number;
  height: number;
  thickness: number;
  corner: number;
  hole: boolean;
  steps: number;
  stepHeight: number;
  fitStart: number;
  fitStep: number;
  fitCount: number;
  bodyColor: RGB;
  textColor: RGB;
}

/** Margin round the card's contents. */
const MARGIN = 3;
/** Height of the band of layer windows. */
const BAND = 9;
const TEXT_DEPTH = 0.6;
const RING_HOLE = 5;
/** The fit-test peg's diameter. */
export const PEG = 10;
/**
 * Clearance each side at offset 0: a hand-sliding fit on a well-tuned printer, the fit the
 * generators' own clearances assume.
 */
export const FIT_BASE = 0.2;
const FIT_PITCH = 16;
const CHAMFER = 0.4;
const EPS = 0.01;

const fmt = (v: number) => String(Math.round(v * 100) / 100);
/** A window's thickness as printed above it: 0.2, 1.0, 0.12. */
export const thickness = (v: number) => (Math.round(v * 100) % 10 ? v.toFixed(2) : v.toFixed(1));
/** An offset as printed on the card: −0.1, 0, +0.1. */
export const signed = (v: number) => (Math.abs(v) < 1e-9 ? '0' : `${v < 0 ? '−' : '+'}${fmt(Math.abs(v))}`);

/** The offsets a fit-test card tries. */
export function offsets(p: Pick<Params, 'fitStart' | 'fitStep' | 'fitCount'>): number[] {
  return Array.from({ length: p.fitCount }, (_, i) => Math.round((p.fitStart + i * p.fitStep) * 1000) / 1000);
}

/** Contours moved so their ink box's (ax, ay) corner (0 left/bottom, 0.5 centre, 1 right/top) sits at (x, y), scaled by k. */
function place(ctx: ManifoldContext<Params>, contours: Contour[], x: number, y: number, ax: number, ay: number, k = 1): CrossSection {
  const b = bounds(contours);
  return ctx
    .cs(contours)
    .translate([-(b.minX + (b.maxX - b.minX) * ax), -(b.minY + (b.maxY - b.minY) * ay)])
    .scale([k, k])
    .translate([x, y]);
}

function chamferedHole(ctx: ManifoldContext<Params>, d: number, t: number, x: number, y: number): Manifold {
  const segs = ctx.draft ? 48 : 160;
  const r = d / 2;
  const c = Math.min(CHAMFER, t / 3);
  const shaft = ctx.Manifold.cylinder(t + 2, r, r, segs).translate([x, y, -1]);
  const bottom = ctx.Manifold.cylinder(c + 1, r + c + 1, r, segs).translate([x, y, -1]);
  const top = ctx.Manifold.cylinder(c + 1, r, r + c + 1, segs).translate([x, y, t - c]);
  return ctx.union([shaft, bottom, top]);
}

async function buildSwatch(ctx: ManifoldContext<Params>, note: (m: string, l?: Diagnostic['level']) => void): Promise<BuildResult> {
  const p = ctx.params;
  const W = p.width;
  const H = p.height;
  const T = p.thickness;
  let card = ctx.extrude([roundedRect(W, H, p.corner)], T);
  const engrave: Manifold[] = [];
  const raise: Manifold[] = [];
  const missing = new Set<string>();

  // Layer windows along the bottom edge, with their thickness above each.
  let textBottom = -H / 2 + MARGIN;
  if (p.steps > 0) {
    const x0 = -W / 2 + MARGIN + Math.min(p.corner, 4) * 0.5;
    const span = W - 2 * (x0 + W / 2);
    const each = span / p.steps;
    const y0 = -H / 2 + MARGIN;
    const capHeight = Math.min(2.4, each * 0.3);
    for (let k = 0; k < p.steps; k++) {
      const floor = (k + 1) * p.stepHeight;
      if (floor >= T - 0.2) break;
      const x = x0 + k * each;
      card = card.subtract(ctx.extrude([[x + 0.6, y0, x + each - 0.6, y0, x + each - 0.6, y0 + BAND, x + 0.6, y0 + BAND]], T, floor));
      const label = await layoutText(p.font, thickness(floor), { capHeight }, ctx.inputs);
      if (label.contours.length) engrave.push(ctx.extrude(place(ctx, label.contours, x + each / 2, y0 + BAND + 1.2, 0.5, 0), TEXT_DEPTH * 0.7 + EPS, T - TEXT_DEPTH * 0.7));
    }
    if (p.steps * p.stepHeight >= T - 0.2) note('The thickest windows would be as thick as the card; fewer are made.', 'warning');
    textBottom = y0 + BAND + 1.2 + capHeight + 2.5;
  }

  // Ring hole.
  const holeRoom = p.hole ? RING_HOLE + 4 : 0;
  if (p.hole) card = card.subtract(ctx.Manifold.cylinder(T + 2, RING_HOLE / 2, RING_HOLE / 2, ctx.draft ? 24 : 48).translate([W / 2 - MARGIN - RING_HOLE / 2 - 0.5, H / 2 - MARGIN - RING_HOLE / 2 - 0.5, -1]));

  // The name and details, top left, shrunk together to fit.
  const left = -W / 2 + MARGIN + 2;
  const top = H / 2 - MARGIN - 0.5;
  const room = { w: W - 2 * (MARGIN + 2), h: top - textBottom };
  const title = await layoutText(p.font, p.title.trim(), { capHeight: 7, align: 'left' }, ctx.inputs);
  const lines = p.details.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3);
  if (p.details.split(/\r?\n/).filter((l) => l.trim()).length > 3) note('Only the first three lines of details fit.', 'warning');
  const details = lines.length ? await layoutText(p.font, lines.join('\n'), { capHeight: 3, align: 'left', lineHeight: 1.5 }, ctx.inputs) : null;
  title.missing.forEach((c) => missing.add(c));
  details?.missing.forEach((c) => missing.add(c));
  const tb = bounds(title.contours);
  const db = details ? bounds(details.contours) : null;
  const gap = 2.5;
  const titleW = title.contours.length ? tb.maxX - tb.minX : 0;
  const titleH = title.contours.length ? tb.maxY - tb.minY : 0;
  const detW = db ? db.maxX - db.minX : 0;
  const detH = db ? db.maxY - db.minY : 0;
  const k = Math.min(1, (room.w - holeRoom) / Math.max(EPS, titleW), room.w / Math.max(EPS, detW), room.h / Math.max(EPS, titleH + (detH ? gap + detH : 0)));
  if (k < 0.55) note('The words are shrunk a lot to fit; shorten them or make the card larger.', 'warning');
  const sections: CrossSection[] = [];
  if (title.contours.length) sections.push(place(ctx, title.contours, left, top, 0, 1, k));
  if (details && db) sections.push(place(ctx, details.contours, left, top - (titleH + gap) * k, 0, 1, k));
  for (const s of sections) {
    if (p.textStyle === 'raised') raise.push(ctx.extrude(s, TEXT_DEPTH, T));
    else engrave.push(ctx.extrude(s, TEXT_DEPTH + EPS, T - TEXT_DEPTH));
  }
  if (missing.size) note(`No bundled font has ${[...missing].map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');

  if (engrave.length) card = card.subtract(ctx.union(engrave));
  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };
  add(card, 'Card', p.bodyColor);
  if (raise.length) add(ctx.union(raise), 'Words', p.textColor);
  if (p.steps > 0) note(`Windows from ${fmt(p.stepHeight)} mm to ${fmt(Math.min(p.steps, Math.floor((T - 0.2) / p.stepHeight)) * p.stepHeight)} mm thick. Print with your usual layer height and hold the card up to a light.`);
  return { parts, summary: `${fmt(W)} × ${fmt(H)} × ${fmt(T + (raise.length ? TEXT_DEPTH : 0))} mm` };
}

async function buildFit(ctx: ManifoldContext<Params>, note: (m: string, l?: Diagnostic['level']) => void): Promise<BuildResult> {
  const p = ctx.params;
  const T = p.thickness;
  const list = offsets(p);
  const W = list.length * FIT_PITCH + 6;
  const H = 36;
  let card = ctx.extrude([roundedRect(W, H, p.corner)], T);
  const engrave: Manifold[] = [];
  const holeY = 3;
  const x0 = -((list.length - 1) * FIT_PITCH) / 2;
  for (const [i, off] of list.entries()) {
    const x = x0 + i * FIT_PITCH;
    const c = FIT_BASE + off;
    card = card.subtract(chamferedHole(ctx, PEG + 2 * Math.max(0, c), T, x, holeY));
    const label = await layoutText(p.font, signed(off), { capHeight: 3 }, ctx.inputs);
    if (label.contours.length) engrave.push(ctx.extrude(place(ctx, label.contours, x, -H / 2 + 3, 0.5, 0), TEXT_DEPTH + EPS, T - TEXT_DEPTH));
  }
  const heading = await layoutText(p.font, 'FIT OFFSET', { capHeight: 2.6, letterSpacing: 0.4 }, ctx.inputs);
  if (heading.contours.length) engrave.push(ctx.extrude(place(ctx, heading.contours, 0, H / 2 - 2.5, 0.5, 1), TEXT_DEPTH + EPS, T - TEXT_DEPTH));
  if (p.hole) card = card.subtract(ctx.Manifold.cylinder(T + 2, RING_HOLE / 2, RING_HOLE / 2, 48).translate([W / 2 - MARGIN - RING_HOLE / 2, H / 2 - MARGIN - RING_HOLE / 2, -1]));
  card = card.subtract(ctx.union(engrave));
  if (list.some((o) => FIT_BASE + o < 0)) note('Some holes would be smaller than the peg; they are made exactly peg-sized.', 'warning');

  // The peg stands on its grip so its shaft is free of elephant's foot.
  const segs = ctx.draft ? 48 : 160;
  const grip = 2;
  const shaft = T + 3;
  const r = PEG / 2;
  const peg = ctx
    .union([
      ctx.Manifold.cylinder(grip, r + 3, r + 3, segs),
      ctx.Manifold.cylinder(shaft - 0.5, r, r, segs).translate([0, 0, grip - EPS]),
      ctx.Manifold.cylinder(0.5, r, r - 0.5, segs).translate([0, 0, grip + shaft - 0.5 - EPS]),
    ])
    .translate([W / 2 + r + 8, 0, 0]);

  const parts: Part[] = [];
  for (const [m, name] of [
    [card, 'Card'],
    [peg, 'Peg'],
  ] as const) {
    const part = ctx.part(m, name, p.bodyColor);
    if (part) parts.push(part);
  }
  note(`Push the peg through each hole from the top. The first one it slides through by hand, without forcing, gives your fit offset: enter its number in Settings, Fit offset.`);
  note(`Holes ${list.map((o) => `⌀${fmt(PEG + 2 * Math.max(0, FIT_BASE + o))}`).join(', ')} mm for a ⌀${PEG} mm peg.`);
  return { parts, summary: `${list.length} holes, ${signed(list[0]!)} to ${signed(list[list.length - 1]!)} mm` };
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const r = ctx.params.product === 'fit' ? await buildFit(ctx, note) : await buildSwatch(ctx, note);
  return { ...r, diagnostics };
}
