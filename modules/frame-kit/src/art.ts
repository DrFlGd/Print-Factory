/**
 * What goes on the face, as 2D regions in front view (x right, y up, mm): the words and
 * graphics, each placed on a side or a corner, and a repeating pattern over the whole face.
 */
import type { Contour, Diagnostic, RGB } from '@pf/core';
import type { CrossSection } from '@pf/engine-manifold';
import type { Contour as C } from '@pf/shapes';
import { bounds, circle, patternGeometry, rect, rotate, translate } from '@pf/shapes';
import { symbolShapes } from '@pf/symbols';
import { text as layoutText } from '@pf/text';
import type { Dims } from './dims';
import { placement } from './dims';
import type { Ctx, Place } from './types';

export { anchor, placement } from './dims';

export interface ArtItem {
  key: string;
  name: string;
  kind: 'text' | 'graphic';
  cs: CrossSection;
  color: RGB;
  /** Centre and rotation it was placed at, and its size before turning (for the layout panel). */
  at: [number, number];
  angle: number;
  size: [number, number];
}

/** The face area art may go on: inside the outer edge and outside the sight edge, with a margin. */
export function faceArea(ctx: Ctx, d: Dims, margin = 0.8): CrossSection {
  const outer = ctx.cs([rect(d.outer[0] - 2 * margin, d.outer[1] - 2 * margin)]);
  const sight = ctx.cs([rect(d.sight[0] + 2 * margin, d.sight[1] + 2 * margin)]);
  return outer.subtract(sight);
}

export async function artItems(ctx: Ctx, d: Dims, notes: Diagnostic[]): Promise<ArtItem[]> {
  const p = ctx.params;
  const out: ArtItem[] = [];
  const texts = [
    [p.text1, p.text1Font, p.text1Size, p.text1Place, p.text1Offset, p.text1Angle, p.text1Color],
    [p.text2, p.text2Font, p.text2Size, p.text2Place, p.text2Offset, p.text2Angle, p.text2Color],
    [p.text3, p.text3Font, p.text3Size, p.text3Place, p.text3Offset, p.text3Angle, p.text3Color],
  ] as const;
  for (let i = 0; i < texts.length; i++) {
    const [value, font, size, place, offset, turn, color] = texts[i]!;
    if (!value.trim()) continue;
    const t = await layoutText(font, value.trim(), { capHeight: Math.max(1, size), align: 'center' }, ctx.inputs);
    if (t.missing.length) notes.push({ level: 'warning', message: `Text ${i + 1}: no font has ${t.missing.map((c) => `“${c}”`).join(' ')}.` });
    if (!t.contours.length) continue;
    const b = t.bounds;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const local = translate(t.contours, -(b.minX + b.maxX) / 2, -(b.minY + b.maxY) / 2);
    out.push(place2(ctx, d, `text${i + 1}`, `Text ${i + 1}`, 'text', local, 'NonZero', [w, h], place, offset, turn, color));
  }
  const arts = [
    [p.art1, p.art1Size, p.art1Place, p.art1Offset, p.art1Angle, p.art1Color],
    [p.art2, p.art2Size, p.art2Place, p.art2Offset, p.art2Angle, p.art2Color],
    [p.art3, p.art3Size, p.art3Place, p.art3Offset, p.art3Angle, p.art3Color],
  ] as const;
  for (let i = 0; i < arts.length; i++) {
    const [id, size, place, offset, turn, color] = arts[i]!;
    if (!id) continue;
    const shapes = await symbolShapes(id, Math.max(1, size), ctx.inputs);
    if (!shapes.length) {
      notes.push({ level: 'warning', message: `Graphic ${i + 1}: that picture could not be read.` });
      continue;
    }
    let cs: CrossSection | null = null;
    const all: C[] = [];
    for (const s of shapes) {
      const one = ctx.cs(s.contours, s.fillRule);
      cs = cs ? cs.add(one) : one;
      all.push(...s.contours);
    }
    const b = bounds(all);
    const item = place2(ctx, d, `art${i + 1}`, `Graphic ${i + 1}`, 'graphic', [], 'NonZero', [b.maxX - b.minX, b.maxY - b.minY], place, offset, turn, color);
    const at = item.at;
    item.cs = cs!.rotate(item.angle).translate([at[0], at[1]]);
    out.push(item);
  }
  // Warn about art that runs off the face.
  const area = faceArea(ctx, d, 0.5);
  for (const it of out) {
    const a = it.cs.area();
    const off = it.cs.subtract(area).area();
    if (a > 0 && off / a > 0.02) notes.push({ level: 'warning', message: `${it.name} runs off the face; only the part on the face is made. Make it smaller or move it.` });
  }
  return out;
}

function place2(ctx: Ctx, d: Dims, key: string, name: string, kind: 'text' | 'graphic', local: Contour[], rule: 'NonZero' | 'EvenOdd', size: [number, number], place: Place, offset: readonly number[] | number[], turn: number, color: readonly number[]): ArtItem {
  const { at, angle } = placement(d, place, [...offset], turn);
  const cs = local.length ? ctx.cs(translate(rotate(local, angle), at[0], at[1]), rule) : ctx.CrossSection.union([]);
  return { key, name, kind, cs, color: [color[0]!, color[1]!, color[2]!], at, angle, size };
}

/** The repeating pattern over the whole face, or null. */
export async function patternRegion(ctx: Ctx, d: Dims): Promise<CrossSection | null> {
  const p = ctx.params;
  if (p.pattern === 'none') return null;
  const s = Math.max(3, p.patternSize);
  const R = (p.patternAngle ? Math.hypot(d.outer[0], d.outer[1]) : Math.max(d.outer[0], d.outer[1])) / 2 + s * 2;
  const web = Math.max(0.2, p.patternWeb);
  let cs: CrossSection;
  switch (p.pattern) {
    case 'symbols': {
      const shapes = await symbolShapes(p.patternSymbol || 'tabler:flower', s * 0.62, ctx.inputs);
      if (!shapes.length) return null;
      let one: CrossSection | null = null;
      for (const sh of shapes) {
        const c = ctx.cs(sh.contours, sh.fillRule);
        one = one ? one.add(c) : c;
      }
      const parts: CrossSection[] = [];
      const n = Math.ceil(R / s) + 1;
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const x = (i + (j & 1 ? 0.5 : 0)) * s;
          const y = j * s * 0.87;
          if (Math.abs(x) > R || Math.abs(y) > R) continue;
          const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
          const turn = ((h - Math.floor(h)) - 0.5) * 70;
          parts.push(one!.rotate(turn).translate([x, y]));
        }
      cs = ctx.CrossSection.union(parts);
      break;
    }
    case 'dots': {
      const parts: Contour[] = [];
      const n = Math.ceil(R / s) + 1;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) parts.push(translate([circle(s * 0.24, 32)], (i + (j & 1 ? 0.5 : 0)) * s, j * s * 0.87)[0]!);
      cs = ctx.cs(parts);
      break;
    }
    case 'stripes': {
      const parts: Contour[] = [];
      const n = Math.ceil(R / s) + 1;
      for (let i = -n; i <= n; i++) parts.push(translate([rect(Math.max(0.4, s / 2 - web / 2), 2 * R)], i * s, 0)[0]!);
      cs = ctx.cs(parts);
      break;
    }
    case 'checks': {
      const parts: Contour[] = [];
      const c = s / 2;
      const n = Math.ceil(R / c) + 1;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if ((i + j) & 1) parts.push(translate([rect(c + 0.02, c + 0.02)], (i + 0.5) * c, (j + 0.5) * c)[0]!);
      cs = ctx.cs(parts);
      break;
    }
    case 'chevron': {
      const parts: Contour[] = [];
      const n = Math.ceil(R / s) + 1;
      const w = Math.max(0.4, s / 2 - web / 2);
      for (let j = -n; j <= n; j++) {
        const top: number[] = [];
        const bottom: number[] = [];
        for (let i = -n * 2; i <= n * 2; i++) {
          const x = (i * s) / 2;
          const y = j * s + (i & 1 ? s / 2 : 0);
          top.push(x, y + w / 2);
          bottom.push(x, y - w / 2);
        }
        // Along the lower edge left to right, back along the upper edge: one zigzag band.
        const band = [...bottom];
        for (let k = top.length - 2; k >= 0; k -= 2) band.push(top[k]!, top[k + 1]!);
        parts.push(band);
      }
      cs = ctx.cs(parts, 'NonZero');
      break;
    }
    default: {
      const g = patternGeometry(p.pattern, R, s);
      const cells: CrossSection[] = [];
      // Only cells that touch the face (when unturned, the face is easy to test).
      const [ow, oh] = d.outer;
      const [sw, sh] = d.sight;
      for (const c of g.cells) {
        if (!p.patternAngle) {
          const b = bounds([c.add]);
          if (b.maxX < -ow / 2 || b.minX > ow / 2 || b.maxY < -oh / 2 || b.minY > oh / 2) continue;
          if (b.minX > -sw / 2 && b.maxX < sw / 2 && b.minY > -sh / 2 && b.maxY < sh / 2) continue;
        }
        let one = ctx.cs([c.add]);
        if (c.minus?.length) one = one.subtract(ctx.cs(c.minus));
        // Each cell shrinks on its own, leaving the web between neighbours.
        const shrunk = one.offset(-web / 2, 'Round', 2, 16);
        if (!shrunk.isEmpty()) cells.push(shrunk);
      }
      cs = ctx.CrossSection.union(cells);
    }
  }
  if (p.patternAngle) cs = cs.rotate(p.patternAngle);
  return cs;
}
