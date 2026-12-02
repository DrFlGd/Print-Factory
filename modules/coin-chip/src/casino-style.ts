/**
 * Casino-style chip face layouts and true radial barrel inserts.
 * Regions are expressed in XY for flush color inlay on both faces.
 * Barrel inserts are cut into the cylindrical side (not painted on its top).
 */
import type { RGB } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { circle, rect, star } from '@pf/shapes';
import type { Ctx, Params } from './types';
import { baseOutline, outlineBand } from './outline';
import { inscribedRadius } from './face-extras';

export interface Detail { section: CrossSection; color: RGB; name: string }
export interface BarrelDetail { solid: Manifold; color: RGB; name: string }
const circleAt = (ctx: Ctx, r: number, x = 0, y = 0) =>
  ctx.cs([circle(Math.max(.1, r), 48)]).translate([x, y]);
const disk = (ctx: Ctx, r: number) => ctx.cs([circle(Math.max(.1, r), 128)]);
const ring = (ctx: Ctx, outer: number, width: number) =>
  disk(ctx, outer).subtract(disk(ctx, outer - Math.max(.1, width)));
const rectangle = (ctx: Ctx, w: number, h: number, radius = 0) => {
  const corner = Math.min(Math.max(0, radius), w * .49, h * .49);
  return corner < .01 ? ctx.cs([rect(w, h)])
    : ctx.cs([rect(w - 2 * corner, h - 2 * corner)]).offset(corner, 'Round', 2, 12);
};
const placeRadial = (area: CrossSection, radius: number, angle: number) =>
  area.rotate(angle * 180 / Math.PI - 90).translate([radius * Math.cos(angle), radius * Math.sin(angle)]);
const rectSpot = (ctx: Ctx, radial: number, tangential: number, corner: number) =>
  rectangle(ctx, tangential, radial, corner);

function motif(ctx: Ctx, kind: string, size: number, number = 1): CrossSection {
  const r = size * .5;
  const c = (x: number, y: number, rr: number) => circleAt(ctx, rr, x, y);
  if (kind === 'diamond') return ctx.cs([rect(size * .72, size * .72)]).rotate(45);
  if (kind === 'club') return ctx.CrossSection.union([
    c(-r * .45, .0, r * .5), c(r * .45, 0, r * .5), c(0, r * .54, r * .5),
    ctx.cs([[0, -r * .3, -r * .28, -r, r * .28, -r]]),
  ]);
  if (kind === 'heart') return ctx.CrossSection.union([
    c(-r * .43, r * .23, r * .5), c(r * .43, r * .23, r * .5),
    ctx.cs([[-r * .9, r * .30, r * .9, r * .30, 0, -r]]),
  ]);
  if (kind === 'spade') return motif(ctx, 'heart', size).rotate(180)
    .add(ctx.cs([rect(r * .25, r * .65)]).translate([0, -r * .65]));
  if (kind === 'dice') {
    const face = rectangle(ctx, size * .95, size * .95, size * .12);
    const dot = size * .095, dx = size * .25;
    const layout: [number, number][] = [
      [0, 0], [-dx, dx], [dx, -dx], [-dx, -dx], [dx, dx], [0, dx], [0, -dx],
    ];
    const dots = ctx.CrossSection.union(layout.slice(0, Math.min(7, Math.max(1, number))).map(([x,y]) => c(x, y, dot)));
    return face.subtract(dots);
  }
  return ctx.cs([star(5, r, r * .46)]);
}

/** Continuous casino inserts: a single XY footprint extruded through the full chip
 * and intersected with the beveled/rounded outer shell. The same insert is
 * exposed on the front, barrel and reverse with exactly matching angles.
 */
export function continuousEdgeBands(ctx: Ctx, p: Params): Detail[] {
  if (p.edgeInsertMode !== 'through' || p.surface !== 'inlay' ||
      p.spotCount <= 0 || p.spotWidth <= 0 || p.spotLength <= 0) return [];
  const R = p.diameter / 2;
  const n = Math.max(1, Math.round(p.spotCount));
  const inner = Math.max(1, inscribedRadius(p) - Math.min(p.spotLength, p.outerBandWidth));
  const mid = (R + inner) / 2;
  const pitch = 2 * Math.PI / n;
  const halfAngle = Math.min(pitch * .43, p.spotWidth / (2 * mid));
  const result: Detail[] = [];
  for (let i = 0; i < n; i++) {
    const center = (i * 360 / n + p.spotRotationOffset) * Math.PI / 180;
    const points: number[] = [];
    // Extend past the exterior so the bevel is covered all the way to the
    // barrel; the final intersection with the profiled core clips it.
    for (let j = 0; j <= 12; j++) {
      const a = center - halfAngle + 2 * halfAngle * j / 12;
      points.push((R + 1) * Math.cos(a), (R + 1) * Math.sin(a));
    }
    for (let j = 12; j >= 0; j--) {
      const a = center - halfAngle + 2 * halfAngle * j / 12;
      points.push(inner * Math.cos(a), inner * Math.sin(a));
    }
    result.push({
      section: ctx.cs([points]),
      color: p.alternateSpots && i % 2 ? p.alternateSpotColor : p.spotColor,
      name: 'continuous casino edge insert ' + (i + 1),
    });
  }
  return result;
}

export function faceDecorations(ctx: Ctx, p: Params): Detail[] {
  // R is the radius of the largest circle in the silhouette: decorations placed on a circle
  // stay inside polygon and scalloped coins too. Lines that follow the edge use the shape.
  const R = inscribedRadius(p);
  const outerWidth = Math.min(p.outerBandWidth, R * .48);
  const innerWidth = Math.min(p.innerBandWidth, outerWidth);
  const centerRadius = Math.min(Math.max(4, p.centerFieldDiameter / 2), R - 1);
  const shape = baseOutline(ctx, p);
  const out: Detail[] = [];
  if (p.faceBandStyle !== 'none') {
    const band = shape.offset(-.28, 'Round', 2, 24).subtract(disk(ctx, Math.min(centerRadius, R - .78)));
    if (p.faceBandStyle === 'solid') out.push({ section: band, color: p.bandColor, name: 'coloured outer face band' });
    else {
      const chunks: CrossSection[] = [];
      const n = Math.max(4, Math.round(p.spotCount || 8));
      const alt: CrossSection[] = [];
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * i / n;
        const pts: number[] = [0, 0];
        for (let j = 0; j <= 8; j++) {
          const ang = a - Math.PI / n + 2 * Math.PI * j / (n * 8);
          pts.push((p.diameter / 2 + 1) * Math.cos(ang), (p.diameter / 2 + 1) * Math.sin(ang));
        }
        (i % 2 ? alt : chunks).push(ctx.cs([pts]).intersect(band));
      }
      if (chunks.length) out.push({ section: ctx.CrossSection.union(chunks), color: p.bandColor, name: 'outer face segments' });
      if (alt.length) out.push({ section: ctx.CrossSection.union(alt), color: p.bandAltColor, name: 'alternate face segments' });
    }
  }

  if (p.border !== 'none') {
    const decorations: CrossSection[] = [outlineBand(ctx, p, .9, .7)];
    if (p.border === 'double') decorations.push(outlineBand(ctx, p, Math.min(R - centerRadius - .35, outerWidth), .5));
    if (p.border === 'rope') {
      const beads = Array.from({ length: 44 }, (_, i) => {
        const a = 2 * Math.PI * i / 44;
        return cSpot(ctx, .6, (R - outerWidth / 2) * Math.cos(a), (R - outerWidth / 2) * Math.sin(a));
      });
      decorations.push(ctx.CrossSection.union(beads));
    }
    if (p.border === 'stars' || p.border === 'laurel') {
      const count = p.border === 'stars' ? 12 : 32;
      const motifs: CrossSection[] = [];
      for (let i = 0; i < count; i++) {
        const a = 2 * Math.PI * i / count;
        const glyph = p.border === 'stars' ? motif(ctx, 'star', 2.6) : rectangle(ctx, .9, 2.4, .4);
        motifs.push(placeRadial(glyph, R - outerWidth / 2, a));
      }
      decorations.push(ctx.CrossSection.union(motifs));
    }
    out.push({ section: ctx.CrossSection.union(decorations), color: p.rimColor, name: 'decorative rim' });
  }

  if (p.spotCount > 0 && p.spotLength > 0 && p.spotWidth > 0) {
    const blocksA: CrossSection[] = [], blocksB: CrossSection[] = [];
    const radius = R - Math.max(1, outerWidth / 2);
    for (let i = 0; i < p.spotCount; i++) {
      const a = (i * 360 / p.spotCount + p.spotRotationOffset) * Math.PI / 180;
      const block = rectSpot(ctx, p.spotLength, p.spotWidth, p.spotCornerRadius);
      (p.alternateSpots && i % 2 ? blocksB : blocksA).push(placeRadial(block, radius, a));
    }
    const circleClip = shape.offset(-.2, 'Round', 2, 24).subtract(disk(ctx, Math.max(1, R - outerWidth + .1)));
    if (blocksA.length) out.push({ section: ctx.CrossSection.union(blocksA).intersect(circleClip), color: p.spotColor, name: 'casino face spots' });
    if (blocksB.length) out.push({ section: ctx.CrossSection.union(blocksB).intersect(circleClip), color: p.alternateSpotColor, name: 'alternate face spots' });
  }

  if (p.innerRingStyle === 'dashed' && p.innerDashCount > 0) {
    const dashR = Math.max(centerRadius + .5, R - outerWidth - innerWidth * .5);
    const pieces: CrossSection[] = [];
    for (let i = 0; i < p.innerDashCount; i++) {
      const a = (i + .5) * 2 * Math.PI / p.innerDashCount;
      pieces.push(placeRadial(rectSpot(ctx, p.innerDashLength, p.innerDashWidth, p.innerDashCornerRadius), dashR, a));
    }
    out.push({ section: ctx.CrossSection.union(pieces).intersect(disk(ctx, R - .4)), color: p.innerDashColor, name: 'segmented inner ring' });
  } else if (p.innerRingStyle === 'solid') {
    out.push({ section: ring(ctx, Math.max(centerRadius + .8, R - outerWidth), .55), color: p.innerDashColor, name: 'inner accent ring' });
  }

  if (p.rimSymbolType !== 'none' && p.rimSymbolCount > 0) {
    const icons: CrossSection[] = [];
    const radius = R - outerWidth / 2;
    for (let i = 0; i < p.rimSymbolCount; i++) {
      const a = (i * 360 / p.rimSymbolCount + p.rimSymbolOffset) * Math.PI / 180;
      const kinds = ['club', 'diamond', 'heart', 'spade'];
      const kind = p.rimSymbolType === 'suits' ? kinds[i % 4]! : p.rimSymbolType;
      icons.push(placeRadial(motif(ctx, kind, p.rimSymbolSize, i % 6 + 1), radius, a));
    }
    const allowable = ring(ctx, R - .4, outerWidth - .3);
    out.push({ section: ctx.CrossSection.union(icons).intersect(allowable), color: p.rimSymbolColor, name: 'repeated ' + p.rimSymbolType + ' motifs' });
  }
  return out.filter(d => !d.section.isEmpty());
}
function cSpot(ctx: Ctx, radius: number, x: number, y: number) {
  return circleAt(ctx, radius, x, y);
}

/** Flat arc patches carved into the *cylindrical* side, arranged by height. */
export function barrelDecorations(ctx: Ctx, p: Params, totalThickness: number, zOrigin = 0): BarrelDetail[] {
  // Old projects used edgeStripe/stripeCount/stripeWidth/stripeColor and only
  // placed them on poker chips; preserve that behavior exactly.
  if (p.barrelPattern === 'legacy' && p.style !== 'poker') return [];
  const pattern = p.barrelPattern === 'legacy' ?
    (p.edgeStripe === 'none' ? 'none' : 'classic') : p.barrelPattern;
  if (pattern === 'none') return [];
  const R = p.diameter / 2;
  const activeWidth = p.barrelPattern === 'legacy' ? p.stripeWidth * (p.edgeStripe === 'thin' ? .38 : 1) : p.barrelPatternWidth;
  const activeColor = p.barrelPattern === 'legacy' ? p.stripeColor : p.barrelPatternColor;
  const n = Math.max(4, Math.round(p.barrelPattern === 'legacy' ? p.stripeCount : p.barrelSegmentCount));
  const count = pattern === 'denomination' ? Math.max(4, Math.round(n / 2)) : n;
  const rows = pattern === 'apache' ? 4 : pattern === 'segmented' ? 2 : 1;
  const patchHeight = Math.max(.25, Math.min(totalThickness * .8 / rows, p.barrelPatternHeight / rows));
  const baseZ = zOrigin + (totalThickness - patchHeight * rows) / 2;
  const parts: BarrelDetail[] = [];
  const radialDepth = .9;
  for (let row = 0; row < rows; row++) {
    const aParts: CrossSection[] = [], bParts: CrossSection[] = [];
    for (let i = 0; i < count; i++) {
      if (pattern === 'alternating' && i % 2 !== 0) continue;
      const pitch = 2 * Math.PI / count;
      const a = (i + (pattern === 'apache' ? row * .5 : 0)) * pitch + p.barrelPatternOffset * Math.PI / 180;
      const radial = Math.min(.45, (pattern === 'apache' ? p.barrelPatternWidth * .45 :
        pattern === 'segmented' ? activeWidth * .6 : activeWidth) / (2 * R));
      const span = pattern === 'alternating' ? Math.min(pitch * .46, radial) : Math.min(pitch * .42, radial);
      const pts: number[] = [];
      for (let j = 0; j <= 6; j++) {
        const theta = a - span + 2 * span * j / 6;
        pts.push((R + .16) * Math.cos(theta), (R + .16) * Math.sin(theta));
      }
      for (let j = 6; j >= 0; j--) {
        const theta = a - span + 2 * span * j / 6;
        pts.push((R - radialDepth) * Math.cos(theta), (R - radialDepth) * Math.sin(theta));
      }
      (pattern === 'apache' && (i + row) % 2 ? bParts : aParts).push(ctx.cs([pts]));
    }
    const z = baseZ + row * patchHeight;
    const to3d = (sections: CrossSection[]) =>
      ctx.extrude(ctx.CrossSection.union(sections), patchHeight + .012, z - .006);
    if (aParts.length) parts.push({ solid: to3d(aParts), color: activeColor, name: 'barrel row ' + (row + 1) });
    if (bParts.length) parts.push({ solid: to3d(bParts), color: p.barrelAltColor, name: 'barrel alternate row ' + (row + 1) });
  }
  return parts;
}
