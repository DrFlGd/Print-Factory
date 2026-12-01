/**
 * Tactile signs: raised capitals with uncontracted braille below, an optional pictogram on
 * top, or braille alone on a small label.
 *
 * Layout, top to bottom: pictogram, the lines of raised letters, then the braille, at least
 * 9.5 mm under the letters. Left alignment starts each braille line under the start of the
 * words. Dots are domes: spherical caps of the given base diameter and height, standing on
 * the plate's face. Letters, pictogram and dots are one part in the second colour.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { bounds, roundedRect } from '@pf/shapes';
import { symbolShapes } from '@pf/symbols';
import { text as layoutText } from '@pf/text';
import type { CapitalSigns } from './braille';
import { dotsOf, toBraille, toUnicode } from './braille';

export interface Params {
  product: 'sign' | 'label';
  text: string;
  upper: boolean;
  font: string;
  capHeight: number;
  align: 'left' | 'center';
  brailleFrom: 'text' | 'custom';
  brailleText: string;
  capitalSigns: CapitalSigns;
  dotDiameter: number;
  dotHeight: number;
  dotSpacing: number;
  cellSpacing: number;
  lineSpacing: number;
  symbol: string;
  symbolSize: number;
  thickness: number;
  raise: number;
  margin: number;
  corner: number;
  mount: 'none' | 'screws' | 'hang';
  plateColor: RGB;
  textColor: RGB;
}

/** Space between the raised letters and the braille. */
export const BRAILLE_GAP = 9.5;
const PICTOGRAM_GAP = 8;
const SCREW = { d: 4, head: 8.5 };
const HANG = 5;
/** Room the screw or hanging holes take beside the content. */
const HOLE_ROOM = 10;
const EPS = 0.01;

const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** Centres of every dot, laid out from (x0, y0) as the top-left dot of the first cell. */
export function dotCentres(lines: string[][], p: Pick<Params, 'dotSpacing' | 'cellSpacing' | 'lineSpacing'>, x0 = 0, y0 = 0): [number, number][] {
  const out: [number, number][] = [];
  lines.forEach((cells, li) =>
    cells.forEach((cell, ci) => {
      for (const [col, row] of dotsOf(cell)) out.push([x0 + ci * p.cellSpacing + col * p.dotSpacing, y0 - li * p.lineSpacing - row * p.dotSpacing]);
    }),
  );
  return out;
}

/** Width and height of a block of braille, from the outer edges of its dots. */
export function brailleSize(lines: string[][], p: Pick<Params, 'dotSpacing' | 'cellSpacing' | 'lineSpacing' | 'dotDiameter'>): { w: number; h: number } {
  const cells = Math.max(0, ...lines.map((l) => l.length));
  if (!cells) return { w: 0, h: 0 };
  return { w: (cells - 1) * p.cellSpacing + p.dotSpacing + p.dotDiameter, h: (lines.length - 1) * p.lineSpacing + 2 * p.dotSpacing + p.dotDiameter };
}

function dome(ctx: ManifoldContext<Params>, d: number, h: number, segs: number): Manifold {
  const a = d / 2;
  const R = (a * a + h * h) / (2 * h);
  return ctx.Manifold.sphere(R, segs).translate([0, 0, h - R]).trimByPlane([0, 0, 1], 0);
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const sign = p.product === 'sign';
  const T = p.thickness;

  // Braille.
  const source = p.brailleFrom === 'custom' ? p.brailleText : p.text;
  const braille = toBraille(source, p.capitalSigns);
  const lines = braille.lines.filter((l) => l.length);
  if (braille.missing.length) note(`No braille here for ${braille.missing.map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');
  const bs = brailleSize(lines, p);

  // Raised letters.
  let letters: CrossSection | null = null;
  let lb = { w: 0, h: 0, minX: 0, maxY: 0 };
  if (sign && p.text.trim()) {
    const words = p.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n');
    const t = await layoutText(p.font, p.upper ? words.toUpperCase() : words, { capHeight: p.capHeight, align: p.align === 'center' ? 'center' : 'left', lineHeight: 1.35 }, ctx.inputs);
    if (t.missing.length) note(`No bundled font has ${t.missing.map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');
    if (t.contours.length) {
      const b = bounds(t.contours);
      letters = ctx.cs(t.contours);
      lb = { w: b.maxX - b.minX, h: b.maxY - b.minY, minX: b.minX, maxY: b.maxY };
      letters = letters.translate([-(b.minX + b.maxX) / 2, -b.maxY]);
    }
  }

  // Pictogram.
  let picture: CrossSection | null = null;
  if (sign && p.symbol) {
    const shapes = await symbolShapes(p.symbol, p.symbolSize, ctx.inputs);
    if (shapes.length) picture = ctx.CrossSection.union(shapes.map((s) => ctx.cs(s.contours, s.fillRule)));
  }
  const ps = picture ? picture.bounds() : null;
  const picH = ps ? ps.max[1] - ps.min[1] : 0;
  const picW = ps ? ps.max[0] - ps.min[0] : 0;

  // Stack the blocks: their heights and widths decide the plate.
  const contentW = Math.max(lb.w, bs.w, picW);
  const blocks: number[] = [];
  if (picture) blocks.push(picH);
  if (letters) blocks.push(lb.h);
  if (lines.length) blocks.push(bs.h);
  const gaps = (picture && (letters || lines.length) ? PICTOGRAM_GAP : 0) + (letters && lines.length ? BRAILLE_GAP : 0);
  const contentH = blocks.reduce((a, b) => a + b, 0) + gaps;
  if (!contentH) note('Nothing to make: write some words.', 'error');

  const sideRoom = p.mount === 'screws' ? HOLE_ROOM : 0;
  const leftRoom = p.mount === 'hang' ? HOLE_ROOM : sideRoom;
  const W = contentW + 2 * p.margin + leftRoom + sideRoom;
  const H = contentH + 2 * p.margin;
  /** The content's left edge and top. */
  const cx = -W / 2 + p.margin + leftRoom + contentW / 2;
  const left = cx - contentW / 2;
  let y = H / 2 - p.margin;

  const raised: Manifold[] = [];
  if (picture && ps) {
    raised.push(ctx.extrude(picture.translate([cx - (ps.min[0] + ps.max[0]) / 2, y - ps.max[1]]), p.raise, T - EPS));
    y -= picH + PICTOGRAM_GAP;
  }
  if (letters) {
    const x = p.align === 'center' ? cx : left + lb.w / 2;
    raised.push(ctx.extrude(letters.translate([x, y]), p.raise, T - EPS));
    y -= lb.h + BRAILLE_GAP;
  }
  const segs = ctx.draft ? 10 : 20;
  const one = dome(ctx, p.dotDiameter, p.dotHeight, segs);
  if (lines.length) {
    const r = p.dotDiameter / 2;
    const rows = lines.map((cells) => {
      const w = brailleSize([cells], p).w;
      return p.align === 'center' && sign ? cx - w / 2 + r : left + r;
    });
    const dots: Manifold[] = [];
    lines.forEach((cells, li) => {
      for (const [x, yy] of dotCentres([cells], p, rows[li]!, y - r - li * p.lineSpacing)) dots.push(one.translate([x, yy, T]));
    });
    raised.push(ctx.union(dots));
  }

  let plate = ctx.extrude([roundedRect(W, H, Math.min(p.corner, W / 2, H / 2))], T);
  if (p.mount === 'screws') {
    const hx = W / 2 - p.margin / 2 - HOLE_ROOM / 2;
    for (const x of [-hx, hx]) {
      const shaft = ctx.Manifold.cylinder(T + 2, SCREW.d / 2, SCREW.d / 2, 32).translate([x, 0, -1]);
      const sink = Math.min((SCREW.head - SCREW.d) / 2, T - 0.6);
      const cone = ctx.Manifold.cylinder(sink + EPS, SCREW.d / 2, SCREW.d / 2 + sink + EPS, 32).translate([x, 0, T - sink]);
      plate = plate.subtract(shaft.add(cone));
    }
  } else if (p.mount === 'hang') {
    plate = plate.subtract(ctx.Manifold.cylinder(T + 2, HANG / 2, HANG / 2, 32).translate([-W / 2 + p.margin / 2 + HOLE_ROOM / 2, 0, -1]));
  }

  const parts: Part[] = [];
  const plateP = ctx.part(plate, sign ? 'Plate' : 'Label', p.plateColor);
  if (plateP) parts.push(plateP);
  const top = raised.length ? ctx.part(ctx.union(raised), sign ? 'Letters and dots' : 'Dots', p.textColor) : null;
  if (top) parts.push(top);

  if (lines.length) note(`Braille: ${toUnicode(lines)}`);
  note('Uncontracted braille. Contracted (Grade 2) braille is shorter and is what many signs must use in public buildings; have a braille reader check the sign before it goes up.');
  note('Print flat, face up, with a fine layer height (0.12 mm or less) so the dots come out round.');
  if (sign && p.capHeight < 16) note('Letters under 16 mm are hard to read by touch.', 'warning');
  return { parts, diagnostics, summary: `${fmt(W)} × ${fmt(H)} × ${fmt(T + Math.max(sign && (letters || picture) ? p.raise : 0, lines.length ? p.dotHeight : 0))} mm` };
}
