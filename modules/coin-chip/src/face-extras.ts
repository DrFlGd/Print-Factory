/**
 * Face details beyond the center artwork: lettering that follows the rim (top and bottom
 * arcs, as on challenge coins and medals) and background textures for the field.
 */
import type { Contour, Diagnostic } from '@pf/core';
import type { CrossSection } from '@pf/engine-manifold';
import { circle, patternGeometry, rect, star } from '@pf/shapes';
import { text as fontText } from '@pf/text';
import type { InkRegion } from './artwork';
import type { ColorFace, Ctx, FaceParams, Params } from './types';

/** Radius of the largest circle inside the silhouette (before edge texture). */
export function inscribedRadius(p: Params): number {
  const R = p.diameter / 2;
  if (p.shape === 'polygon') {
    const n = Math.max(3, Math.round(p.sides));
    return R * Math.cos(Math.PI / n);
  }
  if (p.shape === 'scalloped') return R - Math.max(0.2, Math.min(p.lobeDepth, R * 0.2));
  return R;
}

/** Where the rim lettering's center line runs. */
export function rimTextRadius(p: Params): number {
  return Math.max(4, inscribedRadius(p) - Math.max(1, p.rimTextInset));
}

export function hasRimText(f: Pick<FaceParams, 'rimTop' | 'rimBottom'>): boolean {
  return Boolean(f.rimTop.trim() || f.rimBottom.trim());
}

/** The radius the center artwork has to stay within when a face has rim lettering. */
export function rimTextInner(p: Params): number {
  return rimTextRadius(p) - p.rimTextSize / 2 - (p.rimTextFrame ? 1.5 : 0.9);
}

function place(contours: Contour[], cx: number, angle: number, radius: number, rot: number): Contour[] {
  const c = Math.cos(rot), s = Math.sin(rot);
  const px = radius * Math.cos(angle), py = radius * Math.sin(angle);
  return contours.map((src) => {
    const out = new Array<number>(src.length);
    for (let i = 0; i < src.length; i += 2) {
      const x = src[i]! - cx, y = src[i + 1]!;
      out[i] = x * c - y * s + px;
      out[i + 1] = x * s + y * c + py;
    }
    return out;
  });
}

/**
 * One line of text bent round the rim. `top` reads left to right over the top with the
 * letters standing outward; the bottom line reads left to right along the bottom with the
 * letters standing towards the center, so both are upright when the coin is held normally.
 */
async function arcLine(ctx: Ctx, p: Params, value: string, top: boolean, maxSpan: number, notes: Diagnostic[], face: ColorFace): Promise<Contour[]> {
  const rC = rimTextRadius(p);
  let size = p.rimTextSize;
  let spacing = p.rimTextSpacing;
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = await fontText(p.rimFont, value.replace(/\s*\n\s*/g, ' ').slice(0, 60), {
      capHeight: size, align: 'center', letterSpacing: spacing, tolerance: 0.04,
    }, ctx.inputs);
    if (t.missing.length && attempt === 0) notes.push({ level: 'warning', message: `${face === 'a' ? 'Front' : 'Back'} rim text: this font has no ${t.missing.join(' ')}` });
    const rb = top ? rC - size / 2 : rC + size / 2;
    const first = t.glyphs[0], last = t.glyphs[t.glyphs.length - 1];
    if (!first || !last) return [];
    const width = last.x + last.advance - first.x;
    const span = width / rb;
    if (span > maxSpan && attempt < 2) {
      const k = maxSpan / span;
      size *= k;
      spacing *= k;
      if (attempt === 0) notes.push({ level: 'info', message: `${face === 'a' ? 'Front' : 'Back'} rim text was made smaller to fit round the coin.` });
      continue;
    }
    const out: Contour[] = [];
    for (const g of t.glyphs) {
      if (!g.contours.length) continue;
      const mid = g.x + g.advance / 2;
      const angle = top ? Math.PI / 2 - mid / rb : -Math.PI / 2 + mid / rb;
      out.push(...place(g.contours, mid, angle, rb, top ? angle - Math.PI / 2 : angle + Math.PI / 2));
    }
    return out;
  }
  return [];
}

function divider(ctx: Ctx, kind: Params['rimDivider'], size: number): CrossSection {
  if (kind === 'dot') return ctx.cs([circle(size * 0.28, 32)]);
  if (kind === 'diamond') return ctx.cs([rect(size * 0.45, size * 0.45)]).rotate(45);
  return ctx.cs([star(5, size * 0.48, size * 0.2)]);
}

/** Rim lettering, its dividers and frame lines for one face, in that face's coordinates. */
export async function rimTextRegions(ctx: Ctx, p: Params, face: ColorFace, f: FaceParams, notes: Diagnostic[]): Promise<InkRegion[]> {
  if (!hasRimText(f)) return [];
  const both = Boolean(f.rimTop.trim() && f.rimBottom.trim());
  const maxSpan = both ? (150 * Math.PI) / 180 : (300 * Math.PI) / 180;
  const contours: Contour[] = [];
  if (f.rimTop.trim()) contours.push(...await arcLine(ctx, p, f.rimTop, true, maxSpan, notes, face));
  if (f.rimBottom.trim()) contours.push(...await arcLine(ctx, p, f.rimBottom, false, maxSpan, notes, face));
  const out: InkRegion[] = [];
  let letters = contours.length ? ctx.cs(contours, 'NonZero') : ctx.cs([]);
  const rC = rimTextRadius(p);
  if (both && p.rimDivider !== 'none') {
    const mark = divider(ctx, p.rimDivider, p.rimTextSize);
    letters = letters.add(mark.translate([rC, 0])).add(mark.translate([-rC, 0]));
  }
  if (!letters.isEmpty()) out.push({ section: letters, color: p.rimTextColor, name: 'rim lettering' });
  if (p.rimTextFrame) {
    const gap = p.rimTextSize / 2 + 0.75;
    const line = 0.5;
    const ring = (r: number) => ctx.cs([circle(r + line / 2, 160)]).subtract(ctx.cs([circle(r - line / 2, 160)]));
    const outer = Math.min(rC + gap, inscribedRadius(p) - 0.55);
    out.push({ section: ring(outer).add(ring(rC - gap)), color: p.rimColor, name: 'rim text frame' });
  }
  return out;
}

/** A background texture filling `region` (sunburst rays, rings or a repeating pattern). */
export function fieldTexture(ctx: Ctx, p: Params, region: CrossSection, radius: number): CrossSection {
  if (p.fieldPattern === 'none' || region.isEmpty() || radius < 2) return ctx.cs([]);
  const size = Math.max(1, p.patternSize);
  if (p.fieldPattern === 'sunburst') {
    const n = Math.max(12, Math.round((2 * Math.PI * radius) / (size * 2)) * 2);
    const rays: Contour[] = [];
    for (let i = 0; i < n; i += 2) {
      const a0 = (i * 2 * Math.PI) / n, a1 = ((i + 1) * 2 * Math.PI) / n;
      const r = radius + 2;
      rays.push([0, 0, r * Math.cos(a0), r * Math.sin(a0), r * Math.cos((a0 + a1) / 2) * 1.01, r * Math.sin((a0 + a1) / 2) * 1.01, r * Math.cos(a1), r * Math.sin(a1)]);
    }
    return ctx.cs(rays).subtract(ctx.cs([circle(Math.min(radius * 0.18, 3), 48)])).intersect(region);
  }
  if (p.fieldPattern === 'rings') {
    const rings: CrossSection[] = [];
    for (let r = size * 0.75; r < radius + size; r += size) {
      rings.push(ctx.cs([circle(r + size * 0.25, 128)]).subtract(ctx.cs([circle(Math.max(0.01, r - size * 0.25), 128)])));
    }
    return ctx.CrossSection.union(rings).intersect(region);
  }
  const geo = patternGeometry(p.fieldPattern, radius + size, size);
  const web = Math.max(0.3, Math.min(0.7, size * 0.14));
  const cells: CrossSection[] = [];
  for (const cell of geo.cells) {
    // Skip cells wholly outside the field before any boolean work.
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < cell.add.length; i += 2) {
      const x = cell.add[i]!, y = cell.add[i + 1]!;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const dx = Math.max(0, x0, -x1), dy = Math.max(0, y0, -y1);
    if (Math.hypot(dx, dy) > radius) continue;
    let c = ctx.cs([cell.add]);
    if (cell.minus?.length) c = c.subtract(ctx.cs(cell.minus));
    const shrunk = c.offset(-web / 2, 'Round', 2, 12);
    if (!shrunk.isEmpty()) cells.push(shrunk);
  }
  return cells.length ? ctx.CrossSection.union(cells).intersect(region) : ctx.cs([]);
}
