/**
 * The coin's silhouette: round, polygon or scalloped, with an optional edge texture
 * (reeded ridges, finger notches or a barrel groove), a hole, and the raised rim that
 * frames a recessed field. Everything is a 2D section in mm centerd on the origin.
 */
import type { Contour } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { circle, pointAlong, rect, regularPolygon } from '@pf/shapes';
import type { Ctx, Params } from './types';

/** Polar outline sampled at `n` points, starting at the top. */
function polar(n: number, r: (theta: number) => number): Contour {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.PI / 2 + (i * 2 * Math.PI) / n;
    const rr = r(t);
    out.push(rr * Math.cos(t), rr * Math.sin(t));
  }
  return out;
}

/** The plain silhouette with no edge texture: used for borders that follow the shape. */
export function baseOutline(ctx: Ctx, p: Params): CrossSection {
  const R = p.diameter / 2;
  if (p.shape === 'polygon') {
    const sides = Math.max(3, Math.round(p.sides));
    const corner = Math.max(0, Math.min(p.cornerRadius, R * 0.4));
    // Even polygons sit on a flat (like most coins); odd ones point up.
    const poly = ctx.cs([regularPolygon(sides, R, 90 + (sides % 2 === 0 ? 180 / sides : 0))]);
    return corner > 0.05 ? poly.offset(-corner, 'Round', 2, 24).offset(corner, 'Round', 2, 24) : poly;
  }
  if (p.shape === 'scalloped') {
    const lobes = Math.max(4, Math.round(p.lobes));
    const depth = Math.max(0.2, Math.min(p.lobeDepth, R * 0.2));
    return ctx.cs([polar(Math.max(256, lobes * 24), (t) => R - depth + depth * Math.abs(Math.cos((lobes * (t - Math.PI / 2)) / 2)))]);
  }
  return ctx.cs([circle(R, 160)]);
}

/** The reeds or notches cut into the edge, as one section (empty for a smooth edge). */
export function edgeCuts(ctx: Ctx, p: Params): CrossSection {
  if (p.edgeTexture !== 'reeded' && p.edgeTexture !== 'notched') return ctx.cs([]);
  const loop = ctx.contours(baseOutline(ctx, p)).sort((a, b) => b.length - a.length)[0];
  if (!loop) return ctx.cs([]);
  const reeded = p.edgeTexture === 'reeded';
  const count = Math.max(reeded ? 24 : 3, Math.round(p.edgeCount));
  const r = Math.max(0.15, Math.min(p.edgeDepth, p.diameter * 0.08));
  const cuts: Contour[] = [];
  for (let i = 0; i < count; i++) {
    const at = pointAlong(loop, (i + 0.5) / count);
    // pointAlong's normal points outwards: a reed's center sits a little outside the edge
    // so it is a shallow flute, a notch's center sits on the edge.
    const out = reeded ? r * 0.35 : 0;
    const c = circle(r * (reeded ? 1.35 : 1), reeded ? 12 : 32);
    for (let k = 0; k < c.length; k += 2) { c[k]! += at.x + at.nx * out; c[k + 1]! += at.y + at.ny * out; }
    cuts.push(c);
  }
  return ctx.cs(cuts, 'NonZero');
}

/** The outline as printed: the base shape less its reeds or notches. */
export function coinOutline(ctx: Ctx, p: Params): CrossSection {
  const base = baseOutline(ctx, p);
  const cuts = edgeCuts(ctx, p);
  return cuts.isEmpty() ? base : base.subtract(cuts);
}

/** The hole through the coin, or an empty section. */
export function holeSection(ctx: Ctx, p: Params): CrossSection {
  const R = p.diameter / 2;
  const s = Math.max(1.5, Math.min(p.holeSize, p.diameter * 0.45));
  if (p.hole === 'round') return ctx.cs([circle(s / 2, 64)]);
  if (p.hole === 'square') return ctx.cs([rect(s, s)]);
  if (p.hole === 'keyring') {
    const d = Math.min(s, R * 0.4);
    return ctx.cs([circle(d / 2, 48)]).translate([0, R - Math.max(2.2, p.rimWidth * 0.6) - d / 2]);
  }
  return ctx.cs([]);
}

/** Inside the raised rim: the recessed field, or empty when the face is flat. */
export function fieldSection(ctx: Ctx, p: Params): CrossSection {
  if (p.fieldRecess <= 0) return ctx.cs([]);
  const rim = Math.max(1, Math.min(p.rimWidth, p.diameter * 0.3));
  return baseOutline(ctx, p).offset(-rim, 'Round', 2, 24);
}

/** A thin band that follows the silhouette `inset` mm in from the edge. */
export function outlineBand(ctx: Ctx, p: Params, inset: number, width: number): CrossSection {
  const base = baseOutline(ctx, p);
  const outer = base.offset(-Math.max(0, inset), 'Round', 2, 24);
  return outer.subtract(outer.offset(-Math.max(0.2, width), 'Round', 2, 24));
}

/** The groove around the barrel (`edgeTexture: grooved`) as a solid to subtract. */
export function grooveSolid(ctx: Ctx, p: Params, height: number, z0 = 0): Manifold | null {
  if (p.edgeTexture !== 'grooved') return null;
  const depth = Math.max(0.2, Math.min(p.edgeDepth, 1.2));
  const width = Math.max(0.4, Math.min(height * 0.4, depth * 1.6));
  const outline = coinOutline(ctx, p);
  const band = outline.offset(1, 'Round', 2, 24).subtract(outline.offset(-depth, 'Round', 2, 24));
  return ctx.extrude(band, width, z0 + (height - width) / 2);
}
