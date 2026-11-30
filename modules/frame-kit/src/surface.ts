/**
 * Puts the pattern, words and graphics on a piece's face. Every operation follows the face as
 * it is, profile and texture included:
 *
 * - a colour inlay is the skin `depth` deep under the face (the body less itself moved down);
 * - raised art is the body moved up, less the body;
 * - carving removes the skin;
 * - a separate inlay is cut as a pocket with a flat floor, and the piece that fills it is the
 *   pocket's column up to the face plus the raise, so its top follows the face.
 */
import type { RGB } from '@pf/core';
import { sameColor } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import type { ArtItem } from './art';
import type { Dims } from './dims';
import type { Ctx } from './types';

export interface ColourPart {
  name: string;
  color: RGB;
  m: Manifold;
}

const TOP = 80;

const column = (ctx: Ctx, cs: CrossSection, z0 = -2, z1 = TOP) => ctx.extrude(cs, z1 - z0, z0);

/** The skin of `body` within `cs`, `d` deep (measured straight down from the face). */
export function skin(ctx: Ctx, body: Manifold, cs: CrossSection, d: number): Manifold {
  const br = body.intersect(column(ctx, cs));
  if (br.isEmpty()) return br;
  // The copy moved down is cut a hair wider, so the two never share the column's walls (shared
  // walls leave zero-thickness sheets reaching right down to the back).
  return br.subtract(body.intersect(column(ctx, cs.offset(0.02, 'Miter', 2))).translate([0, 0, -d]));
}

/** Material standing `r` above the face of `body` within `cs`. */
export function proud(ctx: Ctx, body: Manifold, cs: CrossSection, r: number): Manifold {
  const col = column(ctx, cs);
  const up = body.translate([0, 0, r]).intersect(col);
  if (up.isEmpty()) return up;
  return up.subtract(body);
}

export interface Dressing {
  body: Manifold;
  parts: ColourPart[];
}

/**
 * Dresses one piece. `pattern` is already clipped to the face and cleared round the art;
 * `floors` gives each separate inlay's pocket floor (worked out over the whole frame).
 */
export function dress(ctx: Ctx, d: Dims, body: Manifold, prefix: string, pattern: CrossSection | null, items: ArtItem[], floors: Map<string, number>): Dressing {
  const p = ctx.params;
  const parts: ColourPart[] = [];
  const base = body;
  let out = body;
  const artCols = items.map((it) => it.cs);
  const artAll = artCols.length ? ctx.CrossSection.union(artCols) : null;

  if (pattern && !pattern.isEmpty()) {
    let pat = pattern;
    // The art wins where it overlaps the pattern.
    if (artAll) pat = pat.subtract(artAll.offset(0.3, 'Round', 2, 12));
    if (p.patternStyle === 'color' || p.patternStyle === 'carved') {
      const s = skin(ctx, base, pat, Math.max(0.2, p.patternDepth));
      if (!s.isEmpty()) {
        out = out.subtract(s);
        if (p.patternStyle === 'color') parts.push({ name: `${prefix} pattern`, color: p.patternColor, m: s });
      }
    } else {
      const r = proud(ctx, base, pat, Math.max(0.2, p.patternDepth));
      if (!r.isEmpty()) {
        if (sameColor(p.patternColor, p.frameColor)) out = out.add(r);
        else parts.push({ name: `${prefix} pattern`, color: p.patternColor, m: r });
      }
    }
  }

  if (items.length) {
    const style = p.artStyle;
    if (style === 'separate') {
      for (const it of items) {
        const floor = floors.get(it.key);
        if (floor === undefined) continue;
        const pocket = column(ctx, it.cs.offset(Math.max(0, p.fit) / 2, 'Round', 2, 12), floor, TOP);
        out = out.subtract(pocket);
        for (const q of parts) q.m = q.m.subtract(pocket);
      }
    } else {
      // One part per colour.
      const byColour: { color: RGB; names: string[]; cs: CrossSection[] }[] = [];
      for (const it of items) {
        const g = byColour.find((b) => sameColor(b.color, it.color));
        if (g) {
          g.names.push(it.name);
          g.cs.push(it.cs);
        } else byColour.push({ color: it.color, names: [it.name], cs: [it.cs] });
      }
      for (const g of byColour) {
        const cs = ctx.CrossSection.union(g.cs);
        if (style === 'raised') {
          const r = proud(ctx, base, cs, Math.max(0.2, p.artRaise));
          if (!r.isEmpty()) {
            if (sameColor(g.color, p.frameColor)) out = out.add(r);
            else parts.push({ name: `${prefix} ${g.names.join(', ').toLowerCase()}`, color: g.color, m: r });
          }
        } else {
          const s = skin(ctx, base, cs, Math.max(0.2, p.artDepth));
          if (s.isEmpty()) continue;
          out = out.subtract(s);
          if (style === 'inlay') parts.push({ name: `${prefix} ${g.names.join(', ').toLowerCase()}`, color: g.color, m: s });
        }
      }
    }
  }
  return { body: out, parts: parts.filter((q) => !q.m.isEmpty()) };
}

/** A separate inlay's pocket floor: the lowest point of the face under it, less the depth. */
export function inlayFloor(ctx: Ctx, bodies: Manifold[], it: ArtItem, depth: number): number | undefined {
  let floor = Infinity;
  for (const b of bodies) {
    const s = skin(ctx, b, it.cs, depth);
    if (s.isEmpty()) continue;
    floor = Math.min(floor, s.boundingBox().min[2]);
  }
  return Number.isFinite(floor) ? floor : undefined;
}

/** The piece that fills a separate inlay's pocket, standing `raise` above the face, in place. */
export function inlayPiece(ctx: Ctx, bodies: Manifold[], it: ArtItem, floor: number, raise: number): Manifold {
  const p = ctx.params;
  const cs = it.cs.offset(-Math.max(0, p.fit) / 2, 'Round', 2, 12);
  const col = column(ctx, cs, floor, TOP);
  const pieces = bodies.map((b) => b.translate([0, 0, raise]).add(b).intersect(col));
  return ctx.union(pieces);
}
