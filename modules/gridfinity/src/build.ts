/**
 * Gridfinity bins and baseplates, written from the system's published dimensions.
 *
 * The grid is 42 mm. A bin's footprint is 0.5 mm smaller than its squares (41.5 mm for one)
 * with 3.75 mm corners, and stands on one foot per square. A foot, from the bed up: a 45°
 * chamfer of 0.8 mm, 1.8 mm straight, then a 45° chamfer of 2.15 mm out to the full
 * footprint at 4.75 mm. The baseplate's sockets are the same profile cut into 42 mm squares
 * with 4 mm corners (2.15 chamfer, 1.8 straight, 0.7 chamfer: 4.65 mm deep), so a foot
 * drops in with 0.25 mm all round.
 *
 * Heights count in 7 mm units to the top of the walls; the stacking lip sits above, shaped
 * so the next bin's feet drop into it. Its rim is a 0.25 mm flat rather than a knife edge,
 * and dividers and label shelves stop 0.6 mm below the wall top so a stacked bin's feet
 * clear them.
 *
 * Profiles are lofted as convex hulls between rounded rectangles, so every frustum is exact
 * and the corners stay round as they shrink.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { Manifold, ManifoldContext } from '@pf/engine-manifold';
import { bounds, roundedRect, translate } from '@pf/shapes';
import { text as layoutText } from '@pf/text';

export interface Params {
  product: 'bin' | 'baseplate';
  sizeBy: 'grid' | 'drawer';
  gridX: number;
  gridY: number;
  drawerWidth: number;
  drawerDepth: number;
  heightUnits: number;
  lip: boolean;
  splitToBed: boolean;
  divX: number;
  divY: number;
  scoop: boolean;
  labelTab: boolean;
  labelDepth: number;
  wall: number;
  labelText: string;
  labelStyle: 'engraved' | 'inlay';
  font: string;
  holes: 'none' | 'magnets' | 'screws' | 'both';
  plateStyle: 'open' | 'solid' | 'magnets';
  bodyColor: RGB;
  textColor: RGB;
}

/** The grid pitch. */
export const PITCH = 42;
/** One height unit. */
export const UNIT = 7;
/** A bin is this much smaller than its squares. */
export const BIN_GAP = 0.5;
export const BIN_RADIUS = 3.75;
export const PLATE_RADIUS = 4;
/** Foot profile as (height, inset from the bin's footprint). */
export const FOOT: [number, number][] = [
  [0, 2.95],
  [0.8, 2.15],
  [2.6, 2.15],
  [4.75, 0],
];
export const FOOT_HEIGHT = 4.75;
/** Baseplate socket as (depth below the top, inset from the 42 mm square). */
export const SOCKET: [number, number][] = [
  [0, 0],
  [2.15, 2.15],
  [3.95, 2.15],
  [4.65, 2.85],
];
export const PLATE_HEIGHT = 4.65;
/**
 * Stacking lip as (height above the wall top, inset from the footprint): the foot's
 * profile with 0.25 mm clearance, topped by a 0.25 mm flat rim.
 */
export const LIP: [number, number][] = [
  [0, 2.7],
  [0.8, 1.9],
  [2.6, 1.9],
  [4.25, 0.25],
  [4.4, 0.25],
];
/** How far dividers and shelves stay below the top of a lipped bin's walls. */
export const LIP_CLEAR = 0.6;
export const LIP_HEIGHT = 4.4;
/** Holes on each square, from its centre. */
export const HOLE_OFFSET = 13;
export const MAGNET = { d: 6, h: 2.4 };
export const SCREW = { d: 3, h: 6 };
/** Plain floor under a bin's cavity, above the feet. */
const FLOOR = 1.2;
/** Gap between the pieces of a split baseplate. */
const PIECE_GAP = 6;
const EPS = 0.01;

const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** A rounded-rectangle slab, centred on (cx, cy), `inset` in from w × d with radius r. */
function slab(ctx: ManifoldContext<Params>, w: number, d: number, r: number, inset: number, z: number, cx = 0, cy = 0): Manifold {
  return ctx.extrude(translate([roundedRect(w - 2 * inset, d - 2 * inset, Math.max(0.05, r - inset))], cx, cy), EPS, z);
}

/**
 * The solid swept through (z, inset) stations: one convex hull per pair of neighbours.
 * Stations must rise in z.
 */
export function loft(ctx: ManifoldContext<Params>, w: number, d: number, r: number, stations: [number, number][], cx = 0, cy = 0): Manifold {
  const pieces: Manifold[] = [];
  for (let i = 0; i + 1 < stations.length; i++) {
    const [z0, i0] = stations[i]!;
    const [z1, i1] = stations[i + 1]!;
    if (z1 - z0 < EPS) continue;
    pieces.push(ctx.Manifold.hull([slab(ctx, w, d, r, i0, z0, cx, cy), slab(ctx, w, d, r, i1, z1 - EPS, cx, cy)]));
  }
  return ctx.union(pieces);
}

/** Stations clipped to start at `z` (interpolating the inset there). */
export function clipBelow(stations: [number, number][], z: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < stations.length; i++) {
    const [zi, ii] = stations[i]!;
    if (zi >= z) {
      if (!out.length && i > 0) {
        const [zp, ip] = stations[i - 1]!;
        out.push([z, ip + ((ii - ip) * (z - zp)) / (zi - zp)]);
      }
      out.push([zi, ii]);
    }
  }
  return out;
}

/** Centres of the squares of a gx × gy grid centred on the origin. */
export function cells(gx: number, gy: number): [number, number][] {
  const out: [number, number][] = [];
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) out.push([(i - (gx - 1) / 2) * PITCH, (j - (gy - 1) / 2) * PITCH]);
  return out;
}

function holeSpots(gx: number, gy: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [x, y] of cells(gx, gy)) for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push([x + sx * HOLE_OFFSET, y + sy * HOLE_OFFSET]);
  return out;
}

function cylinders(ctx: ManifoldContext<Params>, spots: [number, number][], d: number, h: number, z0: number): Manifold {
  const segs = ctx.draft ? 16 : 40;
  return ctx.union(spots.map(([x, y]) => ctx.Manifold.cylinder(h, d / 2, d / 2, segs).translate([x, y, z0])));
}

/** A box from its min and max corners. */
function box(ctx: ManifoldContext<Params>, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Manifold {
  return ctx.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
}

/** Bin geometry figures, shared with the tests. */
export function binSize(p: Pick<Params, 'gridX' | 'gridY' | 'heightUnits' | 'lip' | 'holes'>) {
  const w = p.gridX * PITCH - BIN_GAP;
  const d = p.gridY * PITCH - BIN_GAP;
  const top = p.heightUnits * UNIT;
  const screws = p.holes === 'screws' || p.holes === 'both';
  const floorTop = Math.max(FOOT_HEIGHT + FLOOR, screws ? SCREW.h + 0.8 : 0);
  return { w, d, top, floorTop, height: top + (p.lip ? LIP_HEIGHT : 0) };
}

async function buildBin(ctx: ManifoldContext<Params>, note: (m: string, l?: Diagnostic['level']) => void): Promise<BuildResult> {
  const p = ctx.params;
  const { w, d, top, floorTop, height } = binSize(p);
  const R = BIN_RADIUS;
  const wall = p.wall;
  const parts: Part[] = [];

  if (top - floorTop < 2) note(`At ${p.heightUnits}u the bin is only ${fmt(Math.max(0, top - floorTop))} mm deep inside.`, 'warning');

  // Outside: feet, then the walls up to the top of the lip.
  const feet = ctx.union(cells(p.gridX, p.gridY).map(([x, y]) => loft(ctx, PITCH - BIN_GAP, PITCH - BIN_GAP, R, FOOT, x, y)));
  const outer = ctx.extrude([roundedRect(w, d, R)], height - FOOT_HEIGHT + EPS, FOOT_HEIGHT - EPS);
  let body = feet.add(outer);

  // Inside: straight walls, then (with a lip) a 45° ledge in to the lip's socket.
  const lipStart = LIP[0]![1];
  const upper: [number, number][] = p.lip ? [[top - Math.max(0, lipStart - wall), wall], ...LIP.map(([z, i]) => [top + z, i] as [number, number])] : [[top, wall]];
  const stations: [number, number][] = floorTop < upper[0]![0] ? [[floorTop, wall], ...upper] : clipBelow(upper, floorTop);
  stations.push([height + 1, stations[stations.length - 1]![1]]);
  body = body.subtract(loft(ctx, w, d, R, stations));
  /** Top of dividers and shelves. */
  const inTop = p.lip ? top - LIP_CLEAR : top;

  // Compartments.
  const iw = w - 2 * wall;
  const id = d - 2 * wall;
  const t = wall;
  const cw = (iw - (p.divX - 1) * t) / p.divX;
  const cd = (id - (p.divY - 1) * t) / p.divY;
  if (cw < 5 || cd < 5) note('The compartments are under 5 mm wide; use fewer.', 'warning');
  const inside: Manifold[] = [];
  for (let k = 1; k < p.divX; k++) {
    const x = -iw / 2 + k * (cw + t) - t;
    inside.push(box(ctx, x, -id / 2 - EPS, floorTop - EPS, x + t, id / 2 + EPS, inTop));
  }
  for (let k = 1; k < p.divY; k++) {
    const y = -id / 2 + k * (cd + t) - t;
    inside.push(box(ctx, -iw / 2 - EPS, y, floorTop - EPS, iw / 2 + EPS, y + t, inTop));
  }
  /** Front and back of row j (0 = front). */
  const row = (j: number) => ({ front: -id / 2 + j * (cd + t), back: -id / 2 + j * (cd + t) + cd });
  /** Left and right of column i. */
  const col = (i: number) => ({ left: -iw / 2 + i * (cw + t), right: -iw / 2 + i * (cw + t) + cw });

  // Scoops: a quarter round filling the front of each row's floor.
  if (p.scoop) {
    const s = Math.min(Math.max(3, (top - floorTop) * 0.5), cd * 0.4, 20);
    const segs = ctx.draft ? 24 : 64;
    for (let j = 0; j < p.divY; j++) {
      const { front } = row(j);
      const block = box(ctx, -iw / 2 - EPS, front - EPS, floorTop - EPS, iw / 2 + EPS, front + s, floorTop + s);
      const round = ctx.Manifold.cylinder(iw + 1, s, s, segs, true)
        .rotate([0, 90, 0])
        .translate([0, front + s, floorTop + s]);
      inside.push(block.subtract(round));
    }
  }

  // Label shelves along the back of each row, 45° underneath.
  let names: Manifold | null = null;
  if (p.labelTab) {
    const depth = Math.min(p.labelDepth, cd * 0.6);
    const zt = inTop;
    const thick = 1;
    for (let j = 0; j < p.divY; j++) {
      const { back } = row(j);
      const shelf = ctx.Manifold.hull([
        box(ctx, -iw / 2 - EPS, back - depth, zt - thick, iw / 2 + EPS, back + EPS, zt),
        box(ctx, -iw / 2 - EPS, back - EPS, Math.max(floorTop, zt - thick - depth), iw / 2 + EPS, back + EPS, zt),
      ]);
      inside.push(shelf);
    }
    const lines = p.labelText.split(/\r?\n/).map((l) => l.trim());
    if (lines.some((l) => l)) {
      const cut: Manifold[] = [];
      const missing = new Set<string>();
      const capHeight = Math.min(depth * 0.45, 6);
      const textDepth = 0.6;
      let n = 0;
      for (let j = p.divY - 1; j >= 0; j--)
        for (let i = 0; i < p.divX; i++) {
          const line = lines[n++] ?? '';
          if (!line) continue;
          const layout = await layoutText(p.font, line, { capHeight, align: 'center' }, ctx.inputs);
          layout.missing.forEach((c) => missing.add(c));
          if (!layout.contours.length) continue;
          const b = bounds(layout.contours);
          const room = cw - 3;
          const k = Math.min(1, room / Math.max(EPS, b.maxX - b.minX));
          const { left, right } = col(i);
          const { back } = row(j);
          const cx = (left + right) / 2;
          const cy = back - depth / 2;
          const section = ctx.cs(layout.contours).translate([-(b.minX + b.maxX) / 2, -(b.minY + b.maxY) / 2]).scale([k, k]).translate([cx, cy]);
          cut.push(ctx.extrude(section, textDepth + EPS, zt - textDepth));
          if (k < 0.6) note(`“${line}” is squeezed to fit its compartment; shorten it to keep the letters printable.`, 'warning');
        }
      if (lines.filter((l) => l).length > p.divX * p.divY) note(`Only the first ${p.divX * p.divY} names fit, one per compartment.`, 'warning');
      if (missing.size) note(`No bundled font has ${[...missing].map((c) => `“${c}”`).join(' ')}; left out.`, 'warning');
      names = cut.length ? ctx.union(cut) : null;
    }
  }

  // Inside parts stay inside the walls and above the floor.
  const clip = ctx.extrude([roundedRect(w - EPS, d - EPS, R)], inTop - floorTop + 2 * EPS, floorTop - EPS);
  if (inside.length) body = body.add(ctx.union(inside).intersect(clip));

  // Holes underneath.
  const spots = holeSpots(p.gridX, p.gridY);
  if (p.holes === 'magnets' || p.holes === 'both') body = body.subtract(cylinders(ctx, spots, MAGNET.d + 2 * ctx.fit(0.25), MAGNET.h, -EPS));
  if (p.holes === 'screws' || p.holes === 'both') body = body.subtract(cylinders(ctx, spots, SCREW.d, SCREW.h, -EPS));

  if (names) {
    body = body.subtract(names);
    if (p.labelStyle === 'inlay') {
      const inlay = ctx.part(names, 'Names', p.textColor, { group: 'Bin' });
      if (inlay) parts.push(inlay);
    }
  }
  const part = ctx.part(body, 'Bin', p.bodyColor, { group: 'Bin' });
  if (part) parts.unshift(part);

  const compartments = p.divX * p.divY;
  note(
    `Inside: ${compartments > 1 ? `${compartments} compartments of ` : ''}${fmt(cw)} × ${fmt(cd)} mm, ${fmt(top - floorTop)} mm deep.`,
  );
  if (p.holes === 'magnets' || p.holes === 'both') note(`Magnet holes: ⌀${fmt(MAGNET.d + 2 * ctx.fit(0.25))} × ${MAGNET.h} mm for 6 × 2 mm discs; press them in or add a drop of glue.`);
  if (p.holes === 'both') note('Magnets and screws share a stepped hole: screw through the baseplate first, then press the magnet over the head.');
  return {
    parts,
    summary: `${p.gridX} × ${p.gridY} × ${p.heightUnits}u · ${fmt(w)} × ${fmt(d)} × ${fmt(height)} mm`,
    diagnostics: [],
  };
}

/** Where a length of `cells` squares (plus a border each side) is cut into pieces that fit `bed`. */
export function splitCells(count: number, border: number, bed: number): number[] {
  for (let pieces = 1; pieces <= count; pieces++) {
    const sizes: number[] = [];
    for (let i = 0; i < pieces; i++) sizes.push(Math.floor((count * (i + 1)) / pieces) - Math.floor((count * i) / pieces));
    const widths = sizes.map((n, i) => n * PITCH + (i === 0 ? border : 0) + (i === pieces - 1 ? border : 0));
    if (widths.every((x) => x <= bed)) return sizes;
  }
  return Array.from({ length: count }, () => 1);
}

/** Baseplate footprint: squares and the solid border round them. */
export function plateSize(p: Pick<Params, 'sizeBy' | 'gridX' | 'gridY' | 'drawerWidth' | 'drawerDepth'>) {
  if (p.sizeBy === 'drawer') {
    const W = p.drawerWidth - BIN_GAP;
    const D = p.drawerDepth - BIN_GAP;
    const gx = Math.max(1, Math.floor(W / PITCH));
    const gy = Math.max(1, Math.floor(D / PITCH));
    return { gx, gy, w: Math.max(W, gx * PITCH), d: Math.max(D, gy * PITCH) };
  }
  return { gx: p.gridX, gy: p.gridY, w: p.gridX * PITCH, d: p.gridY * PITCH };
}

function buildPlate(ctx: ManifoldContext<Params>, note: (m: string, l?: Diagnostic['level']) => void): BuildResult {
  const p = ctx.params;
  const { gx, gy, w, d } = plateSize(p);
  const floor = p.plateStyle === 'open' ? 0 : p.plateStyle === 'solid' ? 1.2 : MAGNET.h + 0.8;
  const height = floor + PLATE_HEIGHT;
  let plate = ctx.extrude([roundedRect(w, d, PLATE_RADIUS)], height);
  const stations = [...SOCKET].reverse().map(([depth, inset]) => [height - depth, inset] as [number, number]);
  if (p.plateStyle === 'open') stations.unshift([-1, stations[0]![1]]);
  stations.push([height + 1, 0]);
  plate = plate.subtract(ctx.union(cells(gx, gy).map(([x, y]) => loft(ctx, PITCH, PITCH, PLATE_RADIUS, stations, x, y))));
  if (p.plateStyle === 'magnets') plate = plate.subtract(cylinders(ctx, holeSpots(gx, gy), MAGNET.d + 2 * ctx.fit(0.25), MAGNET.h, floor - MAGNET.h));

  const parts: Part[] = [];
  const bed = ctx.printer.bed;
  const borderX = (w - gx * PITCH) / 2;
  const borderY = (d - gy * PITCH) / 2;
  const fits = w <= bed[0] && d <= bed[1];
  if (fits || !p.splitToBed) {
    const part = ctx.part(plate, 'Baseplate', p.bodyColor);
    if (part) parts.push(part);
    if (!fits) note(`At ${fmt(w)} × ${fmt(d)} mm the plate is larger than your ${bed[0]} × ${bed[1]} mm bed. Turn on Split to fit the bed.`, 'warning');
  } else {
    const xs = splitCells(gx, borderX, bed[0]);
    const ys = splitCells(gy, borderY, bed[1]);
    const cutsAt = (sizes: number[], border: number, total: number) => {
      const edges = [-total / 2 - 1];
      let at = -total / 2 + border;
      for (let i = 0; i + 1 < sizes.length; i++) edges.push((at += sizes[i]! * PITCH));
      edges.push(total / 2 + 1);
      return edges;
    };
    const ex = cutsAt(xs, borderX, w);
    const ey = cutsAt(ys, borderY, d);
    const nx = xs.length;
    const ny = ys.length;
    let n = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const piece = plate
          .intersect(box(ctx, ex[i]!, ey[j]!, -1, ex[i + 1]!, ey[j + 1]!, height + 1))
          .translate([(i - (nx - 1) / 2) * PIECE_GAP, (j - (ny - 1) / 2) * PIECE_GAP, 0]);
        const part = ctx.part(piece, `Piece ${++n}`, p.bodyColor, { group: `Piece ${n}` });
        if (part) parts.push(part);
      }
    note(`Split into ${n} pieces (${nx} × ${ny}) along the grid lines to fit your ${bed[0]} × ${bed[1]} mm bed; print them one by one and lay them side by side.`);
    if (xs.some((c, i) => c * PITCH + (i === 0 || i === xs.length - 1 ? borderX : 0) > bed[0]) || ys.some((c, i) => c * PITCH + (i === 0 || i === ys.length - 1 ? borderY : 0) > bed[1]))
      note('A piece is still larger than the bed: the border is too wide for one square. Make the drawer size a little smaller.', 'warning');
  }
  if (p.sizeBy === 'drawer') note(`${gx} × ${gy} squares, with a ${fmt(borderX)} mm border at the sides and ${fmt(borderY)} mm front and back.`);
  if (p.plateStyle === 'magnets') note(`Magnet pockets: ⌀${fmt(MAGNET.d + 2 * ctx.fit(0.25))} × ${MAGNET.h} mm for 6 × 2 mm discs, four to a square.`);
  return { parts, summary: `${gx} × ${gy} · ${fmt(w)} × ${fmt(d)} × ${fmt(height)} mm`, diagnostics: [] };
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const r = ctx.params.product === 'baseplate' ? buildPlate(ctx, note) : await buildBin(ctx, note);
  return { ...r, diagnostics };
}
