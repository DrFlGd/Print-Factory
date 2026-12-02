import type { BuildResult, Diagnostic, Part, RGB, Drawing } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { circle } from '@pf/shapes';
import { faceInk, mergeRegions } from './artwork';
import type { InkRegion } from './artwork';
import type { Ctx, Params, ColorFace } from './types';
import { faceParams } from './types';
import { barrelDecorations, continuousEdgeBands, faceDecorations } from './casino-style';
import { baseOutline, coinOutline, edgeCuts, fieldSection, grooveSolid, holeSection } from './outline';
import { fieldTexture, hasRimText, inscribedRadius, rimTextInner, rimTextRegions } from './face-extras';

export type { Params } from './types';

const disc = (ctx: Ctx, r: number) => ctx.cs([circle(Math.max(.1, r), 128)]);
const ring = (ctx: Ctx, r: number, width: number) => disc(ctx, r).subtract(disc(ctx, r - Math.max(.1, width)));
const rgb = (c: RGB): string => c.join(',');
const filaments = (n: number) => n === 1 ? 'one filament' : n + ' filament colours';

interface ColorSolid { solid: Manifold; color: RGB; name: string; group: string }

/**
 * Priority rule for the multicolor face:
 * artwork > rim lettering > suit/dice motifs > spots > inner dashes > decorative rings > solid band.
 * No two colors occupy the same XY face pixel or intersect as 3MF solids.
 */
function distinctColors(ctx: Ctx, details: InkRegion[]) {
  let covered = ctx.cs([]);
  const result: InkRegion[] = [];
  for (const item of [...details].reverse()) {
    const clean = item.section.subtract(covered);
    if (!clean.isEmpty()) result.unshift({ ...item, section: clean });
    covered = covered.add(item.section);
  }
  return mergeRegions(ctx, [...result].reverse());
}

/** How deep the recessed field sits below the raised rim on a slab `height` thick. */
const recessFor = (p: Params, height: number) => Math.max(0, Math.min(p.fieldRecess, height * .22));

/** The profiled slab: outline, chamfer or round, the recessed field and the barrel groove. */
function shell(ctx: Ctx, p: Params, height: number, recessTop: boolean, recessBottom: boolean): Manifold {
  // Profile the smooth outline, then cut reeds or notches through it, so the chamfer or
  // round runs cleanly into each flute as on a minted coin.
  const outline = baseOutline(ctx, p);
  const band = p.profile === 'flat' ? 0 : p.profile === 'bevel' ? .5 : .65;
  let body = band ? ctx.edged(outline, height, {
    top: Math.min(band, height * .18), bottom: Math.min(band, height * .18),
    style: p.profile === 'bevel' ? 'chamfer' : 'round',
  }) : ctx.extrude(outline, height);
  const recess = recessFor(p, height);
  const field = fieldSection(ctx, p);
  if (recess > 0 && !field.isEmpty()) {
    if (recessTop) body = body.subtract(ctx.extrude(field, recess + .02, height - recess));
    if (recessBottom) body = body.subtract(ctx.extrude(field, recess + .02, -.02));
  }
  const cuts = edgeCuts(ctx, p);
  if (!cuts.isEmpty()) body = body.subtract(ctx.extrude(cuts, height + .2, -.1));
  const groove = grooveSolid(ctx, p, height);
  if (groove) body = body.subtract(groove);
  return body;
}

/** The center artwork's radius for one face (inside rim text, the rim and the medallion). */
function artRadius(p: Params, face: ColorFace): number {
  const f = faceParams(p, face);
  let r = Math.min(p.centerFieldDiameter / 2 - p.safeMargin, inscribedRadius(p) - p.rimWidth - p.safeMargin);
  // Rim lettering frames the center: the artwork fills the space inside it.
  if (hasRimText(f)) r = rimTextInner(p) - .4;
  return Math.max(3.5, r);
}

/** Everything printed in color on one face, in that face's own coordinates, priority order. */
async function faceLayers(ctx: Ctx, p: Params, face: ColorFace, decor: InkRegion[], notes: Diagnostic[]): Promise<InkRegion[]> {
  const f = faceParams(p, face);
  const art = await faceInk(ctx, face, f, artRadius(p, face), notes, false);
  const rim = await rimTextRegions(ctx, p, face, f, notes);
  return [...decor, ...rim, ...art];
}

/** The field texture for a face, kept clear of that face's colored details and the hole. */
function textureFor(ctx: Ctx, p: Params, face: ColorFace, layers: InkRegion[], keepOut: CrossSection): CrossSection {
  if (p.fieldPattern === 'none' || (p.patternFaces !== 'both' && p.patternFaces !== face)) return ctx.cs([]);
  const f = faceParams(p, face);
  let radius = Math.min(p.centerFieldDiameter / 2, inscribedRadius(p) - p.rimWidth);
  if (hasRimText(f)) radius = Math.min(radius, rimTextInner(p));
  radius = Math.max(3, radius);
  const region = disc(ctx, radius).intersect(baseOutline(ctx, p).offset(-Math.max(.6, p.rimWidth * .5), 'Round', 2, 24));
  let tex = fieldTexture(ctx, p, region, radius);
  if (tex.isEmpty()) return tex;
  const busy = layers.length ? ctx.CrossSection.union(layers.map(l => l.section)) : ctx.cs([]);
  const clear = busy.add(keepOut);
  if (!clear.isEmpty()) tex = tex.subtract(clear.offset(.55, 'Round', 2, 12));
  return tex;
}

/**
 * Cuts one face's details into `body` and returns the color inserts.
 * `top` faces sit at z = height, bottom faces at z = 0; inside a raised rim the field
 * surface is lower (top) or higher (bottom) by the recess.
 */
function carveFace(ctx: Ctx, p: Params, opts: {
  body: Manifold; layers: InkRegion[]; texture: CrossSection; top: boolean; height: number;
  depth: number; recessed: boolean; prefix: string; group: string; exclude?: CrossSection;
}): { body: Manifold; inserts: ColorSolid[] } {
  const { top, height, depth, prefix, group } = opts;
  let body = opts.body;
  const mode = p.surface;
  const field = opts.recessed ? fieldSection(ctx, p) : ctx.cs([]);
  const recess = opts.recessed ? recessFor(p, height) : 0;
  const inserts: ColorSolid[] = [];
  /** Splits a section into the part on the rim and the part in the recessed field. */
  const zones = (section: CrossSection): { section: CrossSection; surface: number }[] => {
    const rimZ = top ? height : 0;
    if (recess <= 0 || field.isEmpty()) return [{ section, surface: rimZ }];
    return [
      { section: section.intersect(field), surface: top ? height - recess : recess },
      { section: section.subtract(field), surface: rimZ },
    ].filter(z => !z.section.isEmpty());
  };
  const pocket = (section: CrossSection, surface: number, d: number, extra = 0) =>
    top ? ctx.extrude(section, d + extra, surface - d) : ctx.extrude(section, d + extra, surface - extra);
  const emboss = mode === 'emboss';
  const anchor = mode === 'emboss' ? .13 : depth;
  for (const [i, part] of opts.layers.entries()) {
    const printable = opts.exclude && !opts.exclude.isEmpty() ? part.section.subtract(opts.exclude) : part.section;
    if (printable.isEmpty()) continue;
    let fitted = printable;
    if (mode === 'inlay' && p.insertClearance > 0) {
      const shrunk = fitted.offset(-p.insertClearance, 'Round', 2, 16);
      if (!shrunk.isEmpty()) fitted = shrunk;
    }
    const solids: Manifold[] = [];
    for (const zone of zones(printable)) {
      body = body.subtract(pocket(zone.section, zone.surface, anchor, mode === 'engrave' ? .02 : 0));
      if (mode === 'engrave') continue;
      const ink = fitted === printable ? zone.section : fitted.intersect(zone.section);
      if (ink.isEmpty()) continue;
      const h = emboss ? anchor + depth : anchor;
      solids.push(top
        ? ctx.extrude(ink, h, zone.surface - anchor)
        : ctx.extrude(ink, h, zone.surface - (emboss ? depth : 0)));
    }
    if (solids.length) inserts.push({ solid: ctx.union(solids), color: part.color, name: prefix + part.name + ' ' + (i + 1), group });
  }
  // Texture: shallow grooves in the body color, or a color inlay of its own.
  if (!opts.texture.isEmpty()) {
    const texDepth = Math.min(.45, depth);
    for (const zone of zones(opts.texture)) {
      if (p.patternFinish === 'color' && mode !== 'engrave') {
        body = body.subtract(pocket(zone.section, zone.surface, texDepth));
        inserts.push({ solid: pocket(zone.section, zone.surface, texDepth), color: p.patternColor, name: prefix + 'field pattern', group });
      } else {
        body = body.subtract(pocket(zone.section, zone.surface, texDepth, .02));
      }
    }
  }
  return { body, inserts };
}

/** Splits off the two-tone center and drills the hole through every solid. */
function finish(ctx: Ctx, p: Params, body: Manifold, colorParts: ColorSolid[], height: number, group: string, label: string, offsetX = 0): Part[] {
  const hole = holeSection(ctx, p);
  const drill = hole.isEmpty() ? null : ctx.extrude(hole, height + 6, -3);
  const cut = (m: Manifold) => drill ? m.subtract(drill) : m;
  const solids: ColorSolid[] = [];
  if (p.twoTone) {
    const r = Math.max(3, Math.min(p.twoToneDiameter / 2, inscribedRadius(p) - 1.2));
    const center = ctx.extrude(disc(ctx, r), height + 6, -3);
    const inner = body.intersect(center);
    body = body.subtract(center);
    solids.push({ solid: body, color: p.bodyColor, name: label, group });
    solids.push({ solid: inner, color: p.twoToneColor, name: label === 'Coin core' ? 'Centre core' : label + ' centre', group });
  } else solids.push({ solid: body, color: p.bodyColor, name: label, group });
  const all = [...solids, ...colorParts];
  // Raised artwork under a one-piece coin dips below z = 0: lift the whole group together.
  let minZ = Infinity;
  for (const x of all) if (!x.solid.isEmpty()) minZ = Math.min(minZ, x.solid.boundingBox().min[2]);
  const lift = Number.isFinite(minZ) && minZ < -1e-4 ? -minZ : 0;
  const parts: Part[] = [];
  for (const x of all) {
    const part = ctx.part(cut(x.solid).translate([offsetX, 0, lift]), x.name, x.color, { group: x.group });
    if (part) parts.push(part);
  }
  return parts;
}

/** Creates the coin and its flush-colored pieces in one shared 3MF object group. */
async function onePiece(ctx: Ctx, p: Params, notes: Diagnostic[]): Promise<Part[]> {
  const T = p.thickness, d = Math.min(p.artDepth, T * .32);
  const connected = continuousEdgeBands(ctx, p);
  const connectedXY = connected.length
    ? ctx.CrossSection.union(connected.map(x => x.section)) : ctx.cs([]);
  const border = faceDecorations(ctx, p).filter(x =>
    !connected.length || !x.name.includes('face spots'));
  const stripes = connected.length ? [] : barrelDecorations(ctx, p, T);
  const originalShell = shell(ctx, p, T, true, true);
  let body = originalShell;
  const colorParts: ColorSolid[] = [];
  // Each linked insert extends through the full profiled chip, including both
  // face bevels. Remove the same insert volume from the base exactly once.
  for (const band of connected) {
    const fitted = ctx.extrude(band.section, T + .04, -.02).intersect(originalShell);
    if (fitted.isEmpty()) continue;
    body = body.subtract(fitted);
    colorParts.push({ solid: fitted, color: band.color, name: band.name, group: 'coin' });
  }
  const keepOut = holeSection(ctx, p);
  const hole = keepOut.isEmpty() ? undefined : keepOut.offset(.8, 'Round', 2, 16);
  const exclude = hole ? (connected.length ? connectedXY.add(hole) : hole) : connected.length ? connectedXY : undefined;
  const flip = (r: InkRegion) => ({ ...r, section: r.section.scale([-1, 1]) });
  // The back face is designed as seen when the coin is turned over about its Y axis, so its
  // own coordinates are mirrored in X here.
  const layersA = distinctColors(ctx, await faceLayers(ctx, p, 'a', border, notes));
  const layersB = distinctColors(ctx, (await faceLayers(ctx, p, 'b', border, notes)).map(flip));
  const texA = textureFor(ctx, p, 'a', layersA, keepOut);
  const texB = textureFor(ctx, p, 'b', layersB.map(flip), keepOut.scale([-1, 1])).scale([-1, 1]);
  for (const [side, layers, texture] of [['a', layersA, texA], ['b', layersB, texB]] as const) {
    const out = carveFace(ctx, p, {
      body, layers, texture, top: side === 'a', height: T, depth: d, recessed: true,
      prefix: side === 'a' ? 'Front ' : 'Back ', group: 'coin', exclude,
    });
    body = out.body;
    colorParts.push(...out.inserts);
  }
  if (stripes.length) {
    // Clip insert patches to the shaped exterior so rounded/chamfered lips remain
    // printable. Each barrel patch is a distinct, correctly registered 3D body.
    for (const stripe of stripes) {
      const fitted = stripe.solid.intersect(originalShell);
      if (fitted.isEmpty()) continue;
      body = body.subtract(fitted);
      colorParts.push({ solid: fitted, color: stripe.color, name: stripe.name, group: 'coin' });
    }
  }
  if (p.surface === 'emboss') notes.push({ level: 'warning', message: 'The lower-face embossed design creates an overhang; enable supports or choose flush inlay / two printable halves for clean results.' });
  return finish(ctx, p, body, colorParts, T, 'coin', 'Coin core');
}

/**
 * Separately printable two face-up halves with a third alignment ring.
 * Both have backside grooves printed downward, joined with a separate ring
 * after printing. No underside artwork or unsupported floating insert.
 */
async function faceUpHalves(ctx: Ctx, p: Params, notes: Diagnostic[]): Promise<Part[]> {
  const R = inscribedRadius(p), T = p.thickness / 2, depth = Math.min(p.artDepth, T * .5);
  const connected = continuousEdgeBands(ctx, p);
  const connectedXY = connected.length ? ctx.CrossSection.union(connected.map(x => x.section)) : ctx.cs([]);
  const decorative = faceDecorations(ctx, p).filter(x => !connected.length || !x.name.includes('face spots'));
  const parts: Part[] = [];
  const gap = p.diameter + 12;
  const slotRadius = Math.min(R * .51, Math.max(4, p.diameter * .255)), slotWidth = 2.6;
  const socket = ring(ctx, slotRadius, slotWidth);
  const connector = ring(ctx, slotRadius - p.joinClearance, slotWidth - 2 * p.joinClearance);
  const socketDepth = .75;
  const keepOut = holeSection(ctx, p);
  const hole = keepOut.isEmpty() ? undefined : keepOut.offset(.8, 'Round', 2, 16);
  const exclude = hole ? (connected.length ? connectedXY.add(hole) : hole) : connected.length ? connectedXY : undefined;
  if (!keepOut.isEmpty() && !socket.intersect(keepOut.offset(1)).isEmpty()) notes.push({ level: 'warning', message: 'The hole cuts into the alignment ring groove; use a smaller hole or glue the halves without the ring.' });
  for (const face of ['a', 'b'] as const) {
    const offsetX = face === 'b' ? gap : 0;
    const full = shell(ctx, p, T, true, false);
    let core = full.subtract(ctx.extrude(socket, socketDepth));
    const group = face === 'a' ? 'front-half' : 'back-half';
    const colorParts: ColorSolid[] = [];
    // On both face-up halves the same band footprint runs from the printed
    // surface to the mating side, yielding registered assembled edge bands.
    for (const band of connected) {
      const insert = ctx.extrude(band.section, T + .04, -.02).intersect(full);
      if (insert.isEmpty()) continue;
      core = core.subtract(insert);
      colorParts.push({ solid: insert, color: band.color, name: (face === 'a' ? 'Front ' : 'Back ') + band.name, group });
    }
    const layers = distinctColors(ctx, await faceLayers(ctx, p, face, decorative, notes));
    const texture = textureFor(ctx, p, face, layers, keepOut);
    const out = carveFace(ctx, p, {
      body: core, layers: layers.map((l, i) => ({ ...l, name: 'ink ' + (i + 1) + ' ' + l.name })), texture, top: true, height: T,
      depth: Math.min(depth, T * .4), recessed: true,
      prefix: face === 'a' ? 'Front ' : 'Back ', group, exclude,
    });
    core = out.body;
    colorParts.push(...out.inserts);
    // Side inserts retain the same barrel motif on both print-up half-discs.
    for (const stripe of connected.length ? [] : barrelDecorations(ctx, p, T)) {
      const insert = stripe.solid.intersect(full);
      if (insert.isEmpty()) continue;
      core = core.subtract(insert);
      colorParts.push({ solid: insert, color: stripe.color, name: (face === 'a' ? 'Front ' : 'Back ') + stripe.name, group });
    }
    parts.push(...finish(ctx, p, core, colorParts, T, group, face === 'a' ? 'Front half' : 'Back half', offsetX));
  }
  const joiner = ctx.part(ctx.extrude(connector, 1.3).translate([gap * 2, 0, 0]), 'Alignment ring (glue into both backs)', p.bodyColor, { group: 'connector' });
  if (joiner) parts.push(joiner);
  notes.push({ level: 'info', message: 'Print both halves artwork-up with their flat backs on the bed. The separate alignment ring fits the two back-side sockets; glue the halves back to back. Allow ±0.2 mm clearance and test-fit before gluing.' });
  return parts;
}

const SHAPE_NAMES: Record<Params['shape'], (p: Params) => string> = {
  circle: () => 'round',
  polygon: (p) => Math.round(p.sides) + '-sided',
  scalloped: (p) => Math.round(p.lobes) + '-lobe scalloped',
};

/**
 * Casino details (edge spots and inserts, the inner dash ring and barrel patterns) belong
 * to poker chips; the other coin types leave them off so a challenge coin or token is not
 * a poker chip in disguise.
 */
export function effectiveParams(p: Params): Params {
  if (p.style === 'poker') return p;
  // The center medallion is a chip measurement too: other coins use the whole face.
  return { ...p, spotCount: 0, innerRingStyle: 'none', barrelPattern: 'none', edgeStripe: 'none', centerFieldDiameter: p.diameter };
}

export async function build(ctx: Ctx): Promise<BuildResult> {
  const p = effectiveParams(ctx.params);
  const notes: Diagnostic[] = [];
  if (p.diameter < 30 && p.style === 'poker') notes.push({ level: 'warning', message: 'This poker chip is smaller than a typical playable chip; consider a diameter of 39–40 mm.' });
  if (p.thickness < p.artDepth * 2 + .6) notes.push({ level: 'warning', message: 'Artwork pockets are deep relative to body thickness; reduce artwork depth for a durable centre.' });
  if (p.fieldRecess > 0 && p.fieldRecess > p.thickness * .22) notes.push({ level: 'info', message: 'The raised rim was limited to ' + (p.thickness * .22).toFixed(1) + ' mm so the centre stays strong.' });
  if (p.shape !== 'circle' && (p.spotCount > 0 || p.barrelPattern !== 'none'))
    notes.push({ level: 'info', message: 'Casino spots and barrel patterns are laid out on a circle; on polygon and scalloped coins they are trimmed to the edge.' });
  if (p.surface === 'engrave') notes.push({ level: 'info', message: 'Engraved mode uses only the body filament; accent colour settings do not affect the engraved areas.' });
  if (p.surface !== 'engrave') notes.push({ level: 'info', message: p.separateFaces
    ? 'Export 3MF to keep the colours (STL has none) and map each colour to a filament in your slicer.'
    : 'Export 3MF to keep the colours (STL has none). The back face prints against the bed, so use an AMS/MMU, or switch on two printable halves under Finish & printing.' });
  const parts = p.separateFaces ? await faceUpHalves(ctx, p, notes) : await onePiece(ctx, p, notes);
  const outline = ctx.contours(coinOutline(ctx, p));
  const hole = ctx.contours(holeSection(ctx, p));
  const drawing: Drawing = { layers: [{
    name: 'Coin perimeter', operation: 'cut', color: p.bodyColor, contours: [...outline, ...hole], polylines: [],
  }] };
  if (!parts.length) notes.push({ level: 'error', message: 'No solid was generated. Reduce artwork detail or try the default preset.' });
  const diagnostics = notes.filter((n, i) => notes.findIndex(m => m.message === n.message) === i);
  return {
    parts, drawing, diagnostics,
    summary: p.diameter + ' mm ' + SHAPE_NAMES[p.shape](p) + ' ' + p.style + (p.separateFaces ? ' · two separately printable halves' : ' · double-sided') +
      ' · ' + (p.surface === 'inlay' ? 'multicolour inlay' : p.surface === 'emboss' ? 'raised' : 'engraved') +
      ' · ' + filaments(new Set(parts.map(x => rgb(x.color))).size),
  };
}
