/**
 * Side-specific artwork from font glyphs, Tabler pictograms, SVG geometry or the
 * shared Prepare Image tracer. All coordinates are mm, centerd in the usable face.
 * Separate regions retain their true filament colours for multibody 3MF.
 */
import type { Diagnostic, RGB } from '@pf/core';
import type { CrossSection } from '@pf/engine-manifold';
import { parseSvg } from '@pf/shapes';
import { symbolShapes } from '@pf/symbols';
import { COIN_THUMB_ID, coinThumbSvg } from './thumb-art';
import { text as fontText } from '@pf/text';
import type { Ctx, ColorFace, FaceParams, PreparedArt } from './types';

export interface InkRegion {
  section: CrossSection;
  color: RGB;
  name: string;
}
const blank = (ctx: Ctx) => ctx.cs([]);
const rgb = (c: RGB) => c.join(',');

function fit(ctx: Ctx, section: CrossSection, width: number, height: number, x: number, y: number): CrossSection {
  if (section.isEmpty()) return section;
  const b = section.bounds();
  const w = Math.max(.01, b.max[0] - b.min[0]);
  const h = Math.max(.01, b.max[1] - b.min[1]);
  const k = Math.min(width / w, height / h);
  return section.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale([k, k]).translate([x, y]);
}
function transform(section: CrossSection, p: FaceParams, isBackOfOnePiece: boolean): CrossSection {
  let q = section;
  if (p.mirror) q = q.scale([-1, 1]);
  q = q.rotate(p.rotation).translate([p.offsetX, p.offsetY]);
  // Looking at the bottom face turns the coin over about its Y axis.
  // Mirror the local X geometry so wording reads correctly *after* flipping.
  if (isBackOfOnePiece) q = q.scale([-1, 1]);
  return q;
}
export function mergeRegions(ctx: Ctx, regions: InkRegion[]): InkRegion[] {
  const grouped = new Map<string, InkRegion>();
  for (const ink of regions) {
    if (ink.section.isEmpty()) continue;
    const key = rgb(ink.color);
    const prior = grouped.get(key);
    if (prior) prior.section = prior.section.add(ink.section);
    else grouped.set(key, { ...ink });
  }
  return [...grouped.values()];
}
function photoRegions(ctx: Ctx, image: PreparedArt, color: RGB, native: boolean): InkRegion[] {
  return image.regions.map((reg, i) => ({
    section: ctx.cs(reg.contours, 'EvenOdd'),
    color: native ? reg.color : color,
    name: 'photo colour ' + (i + 1),
  }));
}
function svgRegions(ctx: Ctx, markup: string, color: RGB): InkRegion[] {
  const doc = parseSvg(markup, .12);
  return doc.shapes.map((s, i) => ({
    section: ctx.cs(s.contours, s.fillRule === 'evenodd' ? 'EvenOdd' : 'NonZero'),
    color, name: 'SVG vector ' + (i + 1),
  }));
}
export async function faceInk(
  ctx: Ctx, face: ColorFace, p: FaceParams, radius: number, notes: Diagnostic[],
  backOfOnePiece: boolean,
): Promise<InkRegion[]> {
  const mixed = p.source === 'mixed';
  const wantsText = p.source === 'text' || mixed;
  const wantsGraphic = p.source === 'symbol' || p.source === 'svg' || p.source === 'picture' || mixed;
  const size = Math.max(5, radius * 2);
  const safe = ctx.cs([Array.from({ length: 128 }, (_, i) => {
    const a = i * Math.PI * 2 / 128;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  }).flat()]);
  const out: InkRegion[] = [];
  if (wantsText && p.text.trim()) {
    const t = await fontText(p.font, p.text.slice(0, 85), {
      capHeight: 10, align: 'center', lineHeight: 1.1, tolerance: .08,
    }, ctx.inputs);
    if (t.missing.length) notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': unsupported font glyphs: ' + t.missing.join(', ') });
    if (t.contours.length) {
      let section = ctx.cs(t.contours, 'NonZero');
      const cy = mixed ? -radius * .40 : 0;
      section = fit(ctx, section, size * (mixed ? .77 : .90) * p.textScale / 100,
        size * (mixed ? .28 : .60) * p.textScale / 100, 0, cy);
      // Keep the whole text block inside the round face: a wide word's corners would
      // otherwise be clipped off by the edge of the usable circle.
      const b = section.bounds();
      const hw = (b.max[0] - b.min[0]) / 2, hh = (b.max[1] - b.min[1]) / 2;
      const reach = (k: number) => Math.hypot(k * hw, Math.abs(cy) + k * hh);
      if (reach(1) > radius * .97) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (reach(mid) > radius * .97) hi = mid; else lo = mid; }
        section = section.translate([0, -cy]).scale([lo, lo]).translate([0, cy]);
      }
      out.push({ section, color: p.textColor, name: 'lettering' });
    }
  }

  if (wantsGraphic) {
    const graphic: InkRegion[] = [];
    let image = ctx.inputs[face + 'Image'] as PreparedArt | undefined;
    if (mixed) {
      // Mixed mode automatically uses an imported image when present, otherwise
      // the selected built-in symbol. Each face has its own independent input.
      if (!image?.regions?.length) image = undefined;
    }
    if ((p.source === 'picture' || mixed) && image?.regions?.length) {
      graphic.push(...photoRegions(ctx, image, p.artColor, p.nativeColors));
    } else if ((p.source === 'svg' || mixed) && typeof ctx.inputs[face + 'Svg'] === 'string' && (ctx.inputs[face + 'Svg'] as string).trim()) {
      try { graphic.push(...svgRegions(ctx, ctx.inputs[face + 'Svg'] as string, p.artColor)); }
      catch (err) { notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': could not parse SVG: ' + String(err) }); }
    } else if (p.source === 'symbol' || mixed) {
      if (p.symbol === COIN_THUMB_ID) {
        graphic.push(...svgRegions(ctx, coinThumbSvg, p.artColor).map(g => ({ ...g, name: g.name.replace('SVG vector', 'icon') })));
      } else {
        const shapes = await symbolShapes(p.symbol, 100, ctx.inputs);
        graphic.push(...shapes.map((sh, i) => ({
          section: ctx.cs(sh.contours, sh.fillRule),
          color: p.artColor, name: 'icon ' + (i + 1),
        })));
        if (!shapes.length) notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': no icon found; select another.' });
      }
    } else if (p.source === 'svg') notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': choose a vector SVG file in the artwork panel.' });
    else if (p.source === 'picture') notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': choose and trace a picture in the artwork panel.' });
    // Every imported graphic region shares a coordinate system. Compute one bounding
    // rectangle across all regions so colors retain perfect registration.
    if (graphic.length) {
      const complete = ctx.CrossSection.union(graphic.map(g => g.section));
      if (!complete.isEmpty()) {
        const b = complete.bounds();
        const w = Math.max(.01, b.max[0] - b.min[0]), h = Math.max(.01, b.max[1] - b.min[1]);
        const maxW = size * (mixed ? .54 : .83) * p.artScale / 100;
        const maxH = size * (mixed ? .40 : .83) * p.artScale / 100;
        const scale = Math.min(maxW / w, maxH / h);
        const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
        for (const g of graphic) {
          g.section = g.section.translate([-cx, -cy]).scale([scale, scale]).translate([0, mixed ? radius * .32 : 0]);
          out.push(g);
        }
      }
    }
  }
  const transformed = mergeRegions(ctx, out.map(g => ({
    ...g, section: transform(g.section, p, backOfOnePiece).intersect(safe),
  })));
  const areas = transformed.map(g => g.section.area()).filter(v => v > .0001);
  if (areas.some(a => a < .7)) notes.push({ level: 'warning', message: 'Side ' + face.toUpperCase() + ': tiny artwork islands may print poorly. Increase artwork size or simplify the vector.' });
  return transformed.filter(g => g.section.area() > .001);
}
