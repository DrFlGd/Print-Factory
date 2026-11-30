import type { BuildResult, Diagnostic, Part, RGB, Drawing } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { circle } from '@pf/shapes';
import { faceInk, mergeRegions } from './artwork';
import type { Ctx, Params, ColorFace } from './types';
import { faceParams } from './types';
import { barrelDecorations, continuousEdgeBands, faceDecorations } from './casino-style';

export type { Params } from './types';

const disc = (ctx: Ctx, r: number) => ctx.cs([circle(Math.max(.1, r), 128)]);
const ring = (ctx: Ctx, r: number, width: number) => disc(ctx, r).subtract(disc(ctx, r - Math.max(.1, width)));
const rgb = (c: RGB): string => c.join(',');

/**
 * Priority rule for the multicolor face:
 * artwork > suit/dice motifs > spots > inner dashes > decorative rings > solid band.
 * No two colors occupy the same XY face pixel or intersect as 3MF solids.
 */
function distinctColors(ctx: Ctx, details: { section: CrossSection; color: RGB; name: string }[]) {
  let covered = ctx.cs([]);
  const result: typeof details = [];
  for (const item of [...details].reverse()) {
    const clean = item.section.subtract(covered);
    if (!clean.isEmpty()) result.unshift({ ...item, section: clean });
    covered = covered.add(item.section);
  }
  return mergeRegions(ctx, [...result].reverse());
}

function shapeFace(ctx: Ctx, p: Params, height: number): Manifold {
  const rad = p.diameter / 2, band = p.profile === 'flat' ? 0 : p.profile === 'bevel' ? .5 : .65;
  return band ? ctx.edged(disc(ctx, rad), height, {
    top: Math.min(band, height * .18), bottom: Math.min(band, height * .18),
    style: p.profile === 'bevel' ? 'chamfer' : 'round',
  }) : ctx.extrude(disc(ctx, rad), height);
}

function pocketSolid(ctx: Ctx, section: CrossSection, z0: number, depth: number): Manifold {
  return ctx.extrude(section, depth, z0);
}

/** Creates the coin and its flush-colored pieces in one shared 3MF object group. */
async function onePiece(ctx: Ctx, p: Params, notes: Diagnostic[]): Promise<Part[]> {
  const R = p.diameter / 2, T = p.thickness, d = Math.min(p.artDepth, T * .32);
  const usableR = Math.max(3.5, Math.min(p.centerFieldDiameter / 2 - p.safeMargin, R - p.rimWidth - p.safeMargin));
  const A = await faceInk(ctx, 'a', faceParams(p, 'a'), usableR, notes, false);
  const B = await faceInk(ctx, 'b', faceParams(p, 'b'), usableR, notes, true);
  const connected = continuousEdgeBands(ctx, p);
  const connectedXY = connected.length
    ? ctx.CrossSection.union(connected.map(x => x.section)) : ctx.cs([]);
  const border = faceDecorations(ctx, p).filter(x =>
    !connected.length || !x.name.includes('face spots'));
  const stripes = connected.length ? [] : barrelDecorations(ctx, p, T);
  const originalShell = shapeFace(ctx, p, T);
  let body = originalShell;
  const colorParts: { solid: Manifold; color: RGB; name: string; group: string }[] = [];
  const mode = p.surface;
  // Each linked insert extends through the full profiled chip, including both
  // face bevels. Remove the same insert volume from the base exactly once.
  for (const band of connected) {
    const fitted = ctx.extrude(band.section, T + .04, -.02).intersect(originalShell);
    if (fitted.isEmpty()) continue;
    body = body.subtract(fitted);
    colorParts.push({ solid: fitted, color: band.color, name: band.name, group: 'coin' });
  }
  const addDetails = (details: ReturnType<typeof faceDecorations>, side: ColorFace) => {
    const isTop = side === 'a';
    const depth = mode === 'engrave' ? d : mode === 'inlay' ? d : .13;
    const z0 = isTop ? T - depth : 0;
    // Same-depth, separate bodies give the slicer true filament slots, without
    // coplanar overlapped solids. The body is carved by exactly the insert mesh.
    for (const [i, part] of details.entries()) {
      const printable = connected.length ? part.section.subtract(connectedXY) : part.section;
      if (printable.isEmpty()) continue;
      let section = printable;
      if (mode === 'inlay' && p.insertClearance > 0) {
        const shrunken = section.offset(-p.insertClearance, 'Round', 2, 16);
        if (!shrunken.isEmpty()) section = shrunken;
      }
      const carve = pocketSolid(ctx, printable, z0, depth);
      body = body.subtract(carve);
      if (mode !== 'engrave' && !section.isEmpty()) {
        const height = mode === 'emboss' ? depth + d : depth;
        const insert = pocketSolid(ctx, section, isTop ? z0 : (mode === 'emboss' ? -d : z0), height);
        colorParts.push({ solid: insert, color: part.color, name: (isTop ? 'Front ' : 'Back ') + part.name + ' ' + (i + 1), group: 'coin' });
      }
    }
  };
  // Keep faces separate: both use the same physical polygon plane, but upper and
  // lower details have different Z and are fully supported by their carved pockets.
  const mergedA = distinctColors(ctx, [...border, ...A]);
  const mergedB = distinctColors(ctx, [...border.map(x => ({ ...x, section: x.section.scale([-1, 1]) })), ...B]);
  addDetails(mergedA, 'a');
  addDetails(mergedB, 'b');

  if (stripes.length) {
    // Clip insert patches to the shaped exterior so rounded/chamfered lips remain
    // printable. Each barrel patch is a distinct, correctly registered 3D body.
    const original = originalShell;
    for (const stripe of stripes) {
      const fitted = stripe.solid.intersect(original);
      if (fitted.isEmpty()) continue;
      body = body.subtract(fitted);
      colorParts.push({ solid: fitted, color: stripe.color, name: stripe.name, group: 'coin' });
    }
  }
  // Since a two-faced coin can have negative Z for embossed bottom markings,
  // shift the whole assembled group above the bed together.
  const lift = mode === 'emboss' ? d : 0;
  const parts: Part[] = [];
  const base = ctx.part(body.translate([0, 0, lift]), 'Coin core', p.bodyColor, { group: 'coin' });
  if (base) parts.push(base);
  for (const x of colorParts) {
    const part = ctx.part(x.solid.translate([0, 0, lift]), x.name, x.color, { group: x.group });
    if (part) parts.push(part);
  }
  if (mode === 'emboss') notes.push({ level: 'warning', message: 'The lower-face embossed design creates an overhang; enable supports or choose flush inlay / two printable halves for clean results.' });
  if (mode === 'inlay') notes.push({ level: 'info', message: '3MF contains separate filament-color volumes on both faces. For the bottom face, use AMS/MMU or print separate face-up halves. 0 mm clearance is best for multi-material printing.' });
  return parts;
}

/**
 * Separately printable two face-up halves with a third alignment ring.
 * Both have backside grooves printed downward, joined with a separate ring
 * after printing. No underside artwork or unsupported floating insert.
 */
async function faceUpHalves(ctx: Ctx, p: Params, notes: Diagnostic[]): Promise<Part[]> {
  const R = p.diameter / 2, T = p.thickness / 2, depth = Math.min(p.artDepth, T * .5);
  const safeR = Math.max(3.5, Math.min(p.centerFieldDiameter / 2 - p.safeMargin, R - p.rimWidth - p.safeMargin));
  const connected = continuousEdgeBands(ctx, p);
  const connectedXY = connected.length ? ctx.CrossSection.union(connected.map(x => x.section)) : ctx.cs([]);
  const decorative = faceDecorations(ctx, p).filter(x => !connected.length || !x.name.includes('face spots'));
  const parts: Part[] = [];
  const gap = p.diameter + 12;
  const slotRadius = R * .51, slotWidth = 2.6;
  const socket = ring(ctx, slotRadius, slotWidth);
  const connector = ring(ctx, slotRadius - p.joinClearance, slotWidth - 2 * p.joinClearance);
  const socketDepth = .75;
  for (const face of ['a', 'b'] as const) {
    const offsetX = face === 'b' ? gap : 0;
    let core = shapeFace(ctx, p, T);
    core = core.subtract(ctx.extrude(socket, socketDepth));
    const artwork = await faceInk(ctx, face, faceParams(p, face), safeR, notes, false);
    const group = face === 'a' ? 'front-half' : 'back-half';
    // On both face-up halves the same band footprint runs from the printed
    // surface to the mating side, yielding registered assembled edge bands.
    if (connected.length) {
      const shell = shapeFace(ctx, p, T);
      for (const band of connected) {
        const insert = ctx.extrude(band.section, T + .04, -.02).intersect(shell);
        if (insert.isEmpty()) continue;
        core = core.subtract(insert);
        const part = ctx.part(insert.translate([offsetX, 0, 0]),
          (face === 'a' ? 'Front' : 'Back') + ' ' + band.name, band.color, { group });
        if (part) parts.push(part);
      }
    }
    const colorPieces = distinctColors(ctx, [...decorative, ...artwork]);
    for (const [i, piece] of colorPieces.entries()) {
      const recess = Math.min(depth, T * .4);
      const z0 = T - recess;
      const printable = connected.length ? piece.section.subtract(connectedXY) : piece.section;
      if (printable.isEmpty()) continue;
      core = core.subtract(ctx.extrude(printable, recess, z0));
      if (p.surface !== 'engrave') {
        const shrunk = p.insertClearance ? printable.offset(-p.insertClearance, 'Round', 2, 16) : printable;
        if (shrunk.isEmpty()) continue;
        const height = recess + (p.surface === 'emboss' ? depth : 0);
        const insert = ctx.part(ctx.extrude(shrunk, height, z0).translate([offsetX, 0, 0]), (face === 'a' ? 'Front' : 'Back') + ' ink ' + (i + 1), piece.color, { group });
        if (insert) parts.push(insert);
      }
    }
    // Side inserts retain the same barrel motif on both print-up half-discs.
    for (const stripe of connected.length ? [] : barrelDecorations(ctx, p, T)) {
      const insert = stripe.solid.intersect(shapeFace(ctx, p, T));
      if (insert.isEmpty()) continue;
      core = core.subtract(insert);
      const part = ctx.part(insert.translate([offsetX, 0, 0]), (face === 'a' ? 'Front' : 'Back') + ' ' + stripe.name, stripe.color, { group });
      if (part) parts.push(part);
    }
    const base = ctx.part(core.translate([offsetX, 0, 0]), face === 'a' ? 'Front half' : 'Back half', p.bodyColor, { group });
    if (base) parts.unshift(base);
  }
  const joiner = ctx.part(ctx.extrude(connector, 1.3).translate([gap * 2, 0, 0]), 'Alignment ring (glue into both backs)', p.bodyColor, { group: 'connector' });
  if (joiner) parts.push(joiner);
  notes.push({ level: 'info', message: 'Print both halves artwork-up with their flat backs on the bed. The separate alignment ring fits the two back-side sockets; glue the halves back to back. Allow ±0.2 mm clearance and test-fit before gluing.' });
  return parts;
}

export async function build(ctx: Ctx): Promise<BuildResult> {
  const p = ctx.params;
  const notes: Diagnostic[] = [];
  if (p.diameter < 30 && p.style === 'poker') notes.push({ level: 'warning', message: 'This poker chip is smaller than a typical playable chip; consider a diameter of 39–40 mm.' });
  if (p.thickness < p.artDepth * 2 + .6) notes.push({ level: 'warning', message: 'Artwork pockets are deep relative to body thickness; reduce artwork depth for a durable center.' });
  if (p.surface === 'engrave') notes.push({ level: 'info', message: 'Engraved mode uses only the body filament; accent color settings do not affect the engraved areas.' });
  if (p.surface !== 'engrave') notes.push({ level: 'info', message: 'For multicolor slicer import, export the 3MF file, not STL (which has no colors). In Bambu Studio choose the intended filament mapping in the 3MF color-import dialog.' });
  const parts = p.separateFaces ? await faceUpHalves(ctx, p, notes) : await onePiece(ctx, p, notes);
  const R = p.diameter / 2;
  const drawing: Drawing = { layers: [{
    name: 'Coin perimeter', operation: 'cut', color: p.bodyColor, contours: [circle(R, 128)], polylines: [],
  }] };
  if (!parts.length) notes.push({ level: 'error', message: 'No solid was generated. Reduce artwork detail or try the default preset.' });
  return {
    parts, drawing, diagnostics: notes,
    summary: p.diameter + ' mm ' + p.style + (p.separateFaces ? ' · two separately printable halves' : ' · double-sided') +
      ' · ' + (p.surface === 'inlay' ? 'multicolor inlay' : p.surface === 'emboss' ? 'raised' : 'engraved') +
      ' · ' + new Set(parts.map(x => rgb(x.color))).size + ' filament colors',
  };
}
