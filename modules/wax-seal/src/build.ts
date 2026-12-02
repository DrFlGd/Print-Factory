/**
 * Wax seals and stamps.
 *
 * Printed standing on the handle with the face on top, so the design comes out crisp. The
 * design is mirrored, since an impression is the mirror image of the face. It is cut into
 * the face (the usual wax seal: the design stands up in the wax) or raised from it (an ink
 * stamp). The handle widens at 45° to the face, so nothing overhangs.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { circle, roundedRect } from '@pf/shapes';
import { symbolShapes } from '@pf/symbols';
import { text as layoutText } from '@pf/text';

export interface Params {
  product: 'seal' | 'stamp';
  design: 'monogram' | 'symbol' | 'words';
  letters: string;
  words: string;
  symbol: string;
  font: string;
  border: 'none' | 'ring' | 'double' | 'dots';
  diameter: number;
  width: number;
  height: number;
  relief: 'cut' | 'raised';
  depth: number;
  handle: 'turned' | 'knob' | 'none';
  handleLength: number;
  bodyColor: RGB;
  faceColor: RGB;
}

/** The face plate's thickness, and a head-only face's (it holds the dowel). */
export const FACE = 4;
export const HEAD_ONLY = 10;
const DOWEL = { d: 6.3, depth: 8 };
const LINE = 0.9;
const fmt = (v: number) => String(Math.round(v * 10) / 10);

/** Sections scaled to fit a w × h box and centred on the origin. */
function fitBox(s: CrossSection, w: number, h: number): CrossSection {
  const b = s.bounds();
  const sw = b.max[0] - b.min[0];
  const sh = b.max[1] - b.min[1];
  const k = Math.min(w / Math.max(sw, 1e-6), h / Math.max(sh, 1e-6));
  return s.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale([k, k]);
}

/** The largest box of a given shape that fits inside a circle of radius r. */
function boxInCircle(aspect: number, r: number): { w: number; h: number } {
  const h = (2 * r) / Math.sqrt(1 + aspect * aspect);
  return { w: h * aspect, h };
}

async function designOf(ctx: ManifoldContext<Params>, note: (m: string, l?: Diagnostic['level']) => void, area: { round: boolean; w: number; h: number }): Promise<CrossSection | null> {
  const p = ctx.params;
  let s: CrossSection | null = null;
  if (p.design === 'symbol') {
    const shapes = await symbolShapes(p.symbol, 10, ctx.inputs);
    if (shapes.length) s = ctx.CrossSection.union(shapes.map((x) => ctx.cs(x.contours, x.fillRule)));
  } else {
    const value = p.design === 'monogram' ? p.letters.trim().slice(0, 3) : p.words.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 4).join('\n');
    if (p.design === 'words' && p.words.split(/\r?\n/).filter((l) => l.trim()).length > 4) note('Only the first four lines fit.', 'warning');
    const t = await layoutText(p.font, value, { capHeight: 10, align: 'center', lineHeight: 1.25 }, ctx.inputs);
    if (t.missing.length) note(`No bundled font has ${t.missing.map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');
    if (t.contours.length) s = ctx.cs(t.contours);
  }
  if (!s || s.isEmpty()) return null;
  const b = s.bounds();
  const aspect = (b.max[0] - b.min[0]) / Math.max(b.max[1] - b.min[1], 1e-6);
  const box = area.round ? boxInCircle(aspect, area.w / 2) : { w: area.w, h: area.h };
  return fitBox(s, box.w, box.h);
}

/** The border's lines, inside an outline of radius r (round) or w × h. */
function borderOf(ctx: ManifoldContext<Params>, p: Params, outline: CrossSection, round: boolean, r: number): CrossSection | null {
  if (p.border === 'none') return null;
  const ring = (inset: number) => ctx.offset(outline, -inset).subtract(ctx.offset(outline, -inset - LINE));
  if (p.border === 'ring') return ring(1.2);
  if (p.border === 'double') return ring(1.2).add(ring(1.2 + LINE + 0.9));
  // Dots: round faces get a circle of dots; rectangular ones a ring.
  if (!round) return ring(1.2);
  const rr = r - 1.2 - 0.6;
  const n = Math.max(8, Math.floor((2 * Math.PI * rr) / 1.7));
  return ctx.CrossSection.union(Array.from({ length: n }, (_, i) => ctx.cs([circle(0.55, 16)]).translate([rr * Math.cos((2 * Math.PI * i) / n), rr * Math.sin((2 * Math.PI * i) / n)])));
}

/** A turned handle's profile as (radius, height), from the bed to the neck. */
function turnedProfile(L: number): number[] {
  const pts: [number, number][] = [
    [0, 0],
    [9.5, 0],
    [10.5, 1],
    [10.5, 0.06 * L],
    [7.5, 0.3 * L],
    [6, 0.5 * L],
    [8.5, 0.72 * L],
    [6.5, 0.9 * L],
    [6.5, L],
    [0, L],
  ];
  return pts.flat();
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const seal = p.product === 'seal';
  const segs = ctx.draft ? 64 : 160;

  // The face's outline and the area left for the design.
  const R = p.diameter / 2;
  const outline = seal ? ctx.cs([circle(R, segs)]) : ctx.cs([roundedRect(p.width, p.height, 2)]);
  const ob = outline.bounds();
  const halfDiag = Math.hypot(ob.max[0], ob.max[1]);
  const rim = p.border === 'none' ? 1.5 : p.border === 'double' ? 1.2 + 2 * LINE + 0.9 + 1.2 : 1.2 + LINE + 1.2;
  const area = seal ? { round: true, w: 2 * (R - rim), h: 2 * (R - rim) } : { round: false, w: p.width - 2 * rim, h: p.height - 2 * rim };
  const design = await designOf(ctx, note, area);
  if (!design) note('Nothing on the face yet: add letters, words or a symbol.', 'warning');
  const border = borderOf(ctx, p, outline, seal, R);
  let pattern = ctx.CrossSection.union([design, border].filter((x): x is CrossSection => !!x));
  // An impression is the mirror image of the face.
  pattern = pattern.mirror([1, 0]);

  // Strokes under a nozzle's width: a seventh of the design (serifs pass, hairlines do not).
  if (design) {
    const thin = design.subtract(ctx.offset(ctx.offset(design, -0.2), 0.2)).area();
    if (thin > design.area() * 0.15) note('Some strokes are under 0.4 mm and may not print or press cleanly: make the face larger or use a bolder font.', 'warning');
  }

  // Heights: handle (with its 45° flare), then the face plate, design on top.
  const headOnly = p.handle === 'none';
  const plate = headOnly ? HEAD_ONLY : FACE;
  const neck = 6.5;
  const flare = Math.max(0, (seal ? R : halfDiag) - neck);
  const L = headOnly ? 0 : p.handle === 'knob' ? Math.max(18, Math.min(p.handleLength, 40)) : p.handleLength;
  const z0 = headOnly ? 0 : L + flare;

  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };

  if (!headOnly) {
    const body =
      p.handle === 'turned'
        ? ctx.cs([turnedProfile(L)]).revolve(segs)
        : ctx.edged(ctx.cs([circle(9, segs)]), L, { bottom: 1, style: 'chamfer' }).add(ctx.extrude([circle(neck, segs)], 0.6, L - 0.5));
    // A thin slice of each end, hulled: the 45° flare from the neck to the face.
    const flared = ctx.Manifold.hull([ctx.extrude([circle(neck, segs)], 0.01, L - 0.01), ctx.extrude(outline, 0.01, z0 - 0.01)]);
    add(body.add(flared), 'Handle', p.bodyColor);
  }

  let face = ctx.extrude(outline, plate, z0);
  const top = z0 + plate;
  if (p.relief === 'cut') face = face.subtract(ctx.extrude(pattern.intersect(ctx.offset(outline, -0.3)), p.depth + 0.01, top - p.depth));
  else face = face.add(ctx.extrude(pattern.intersect(outline), p.depth, top - 0.01));
  if (headOnly) face = face.subtract(ctx.Manifold.cylinder(DOWEL.depth + 0.01, DOWEL.d / 2, DOWEL.d / 2, 48).translate([0, 0, -0.01]));
  add(face, 'Face', p.faceColor);

  if (p.relief === 'cut') note('Cut in: the design stands up in the wax. Chill the seal for a minute (or dip it in iced water) so it lifts off cleanly.');
  else note('Raised: ink it on a pad, or press it into clay or soap for a sunken design.');
  if (headOnly) note(`Head only: a ⌀${DOWEL.d} mm hole, ${DOWEL.depth} mm deep, takes a 6 mm dowel or a shop-bought handle.`);
  note('Print at a fine layer height (0.12 mm) for crisp letters.');
  const size = seal ? `⌀${fmt(p.diameter)} mm` : `${fmt(p.width)} × ${fmt(p.height)} mm`;
  return { parts, diagnostics, summary: `${size} face · ${fmt(top + (p.relief === 'raised' ? p.depth : 0))} mm tall` };
}
