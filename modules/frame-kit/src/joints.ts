/**
 * How the pieces lock at the corners.
 *
 * Snap and glue pegs: the top and bottom pieces carry a peg at each end that runs straight up
 * or down (along y) into a socket in the side piece, along the side's own length. All four
 * pegs of a piece point the same way, so the top and bottom slide on to the sides in one
 * straight push. The pieces print on their outer edge, so on the top and bottom pieces the
 * pegs stand upright, and in the sides the sockets run level with a flat bridge over them.
 *
 * A snap peg is split down its middle into two prongs with a barb on each; the prongs flex
 * inwards on the way in and spring out into a wider pocket at the end of the socket.
 *
 * Butterfly keys: a bow-tie pocket across each joint in the back, and a key printed flat to
 * press into it with glue.
 */
import type { Diagnostic } from '@pf/core';
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { poleOf } from '@pf/shapes';
import type { Dims } from './dims';
import { faceMin, sectionPolygon } from './profile';
import type { Side } from './pieces';
import { rot } from './pieces';
import type { Ctx } from './types';

export interface PegSpec {
  kind: 'snap' | 'pegs';
  /** Centre in the cross-section: out from the sight edge, up from the back. */
  s: number;
  z: number;
  /** Half extents across: along s (c) and along z (b); the barb; length; clearance. */
  hc: number;
  hb: number;
  barb: number;
  slot: number;
  length: number;
  clr: number;
}

export interface KeySpec {
  /** Distance out from the sight edge of the key's middle, its length, end and waist widths, depth. */
  s: number;
  length: number;
  end: number;
  waist: number;
  depth: number;
  clr: number;
}

const WALL = 1.4;

/** Works out the pegs for this cross-section, or null if none fit (with a note). */
export function pegSpec(ctx: Ctx, d: Dims, notes: Diagnostic[]): PegSpec | null {
  const p = ctx.params;
  if (p.joint !== 'snap' && p.joint !== 'pegs') return null;
  const poly = sectionPolygon(d.face, d.W, d.rw, d.rd);
  const safe = ctx.cs([poly.flat()]).offset(-(WALL + d.surface + 0.4), 'Miter', 2);
  const contours = ctx.contours(safe);
  if (!contours.length) {
    notes.push({ level: 'warning', message: 'The moulding is too slim for corner pegs; the corners are plain mitres. Make it wider or deeper for pegs.' });
    return null;
  }
  const pole = poleOf(contours, 0.1);
  const clr = Math.max(0, p.fit);
  const r = pole.radius;
  let kind: 'snap' | 'pegs' = p.joint;
  const slot = 1.3;
  const barb = 0.45;
  let hb = kind === 'snap' ? slot / 2 + 1.7 : 2.2;
  let reach = hb + (kind === 'snap' ? barb : 0) + clr;
  if (kind === 'snap' && r < Math.hypot(reach, 1.6 + clr)) {
    notes.push({ level: 'info', message: 'The moulding is too slim for snap pegs, so the corners have plain pegs to glue.' });
    kind = 'pegs';
    hb = 2.0;
    reach = hb + clr;
  }
  if (r < Math.hypot(Math.min(reach, 1.6), 1.4 + clr)) {
    notes.push({ level: 'warning', message: 'The moulding is too slim for corner pegs; the corners are plain mitres. Make it wider or deeper for pegs.' });
    return null;
  }
  if (r < Math.hypot(reach, 1.5 + clr)) {
    hb = Math.max(1.4, Math.sqrt(Math.max(0, r * r - (1.5 + clr) ** 2)) - clr);
    reach = hb + clr;
  }
  const hc = Math.max(1.4, Math.min(2.6, Math.sqrt(Math.max(0, r * r - reach * reach)) - clr));
  const length = Math.max(8, Math.min(14, 0.45 * d.W + 4));
  return { kind, s: pole.x, z: pole.y, hc, hb, barb: kind === 'snap' ? barb : 0, slot: kind === 'snap' ? slot : 0, length, clr };
}

/**
 * The peg (or its socket when `socket`) drawn in (a, b): a along the peg from where its
 * centre line meets the mitre, b across it along z.
 */
function pegOutline(ctx: Ctx, g: PegSpec, socket: boolean): CrossSection {
  const root = -(g.hc + 1.6);
  if (socket) {
    const end = g.length + 0.6;
    let cs = ctx.cs([[root - 1, -(g.hb + g.clr), end, -(g.hb + g.clr), end, g.hb + g.clr, root - 1, g.hb + g.clr]]);
    if (g.kind === 'snap') {
      const a0 = g.length - 4 - g.clr;
      const w = g.hb + g.barb + g.clr;
      cs = cs.add(ctx.cs([[a0, -w, end, -w, end, w, a0, w]]));
    }
    return cs;
  }
  const L = g.length;
  const ch = 0.6;
  let cs = ctx.cs([[root, -g.hb, L - ch, -g.hb, L, -g.hb + ch, L, g.hb - ch, L - ch, g.hb, root, g.hb]]);
  if (g.kind === 'snap') {
    const aS = g.hc + 1.8;
    cs = cs.subtract(ctx.cs([[aS, -g.slot / 2, L + 1, -g.slot / 2, L + 1, g.slot / 2, aS, g.slot / 2]]));
    // Barbs: a 45° catch towards the root, a long ramp to the tip.
    const aR = L - 4;
    const top = g.hb + g.barb;
    const tip = L - 0.6;
    cs = cs.add(ctx.cs([[aR, g.hb - 0.01, tip, g.hb - 0.01, aR + g.barb + 0.4, top, aR + g.barb, top]]));
    cs = cs.add(ctx.cs([[aR, -g.hb + 0.01, aR + g.barb, -top, aR + g.barb + 0.4, -top, tip, -g.hb + 0.01]]));
  }
  return cs;
}

/**
 * The peg or socket solid at one corner, in front view. `sx`, `sy` are the corner's signs; the
 * peg leaves the top or bottom piece (y side `sy`) towards the middle.
 */
export function pegSolid(ctx: Ctx, d: Dims, g: PegSpec, sx: number, sy: number, socket: boolean): Manifold {
  const cs = pegOutline(ctx, g, socket);
  const t = 2 * (g.hc + (socket ? g.clr : 0));
  const m = ctx.extrude(cs, t);
  const x0 = sx * (d.sight[0] / 2 + g.s);
  const y0 = sy * (d.sight[1] / 2 + g.s);
  const dir = -sy;
  // (a, b, e) → x = x0 ± (e − t/2), y = y0 + dir·a, z = g.z + b; the sign keeps it right-handed.
  return m.warp((v) => {
    const a = v[0];
    const b = v[1];
    const e = v[2] - t / 2;
    v[0] = x0 + (dir > 0 ? e : -e);
    v[1] = y0 + dir * a;
    v[2] = g.z + b;
  });
}

/** Which corners a piece's ends sit at: [sx, sy] pairs. */
export function cornersOf(side: Side): [number, number][] {
  switch (side) {
    case 'top':
      return [
        [-1, 1],
        [1, 1],
      ];
    case 'bottom':
      return [
        [-1, -1],
        [1, -1],
      ];
    case 'left':
      return [
        [-1, 1],
        [-1, -1],
      ];
    case 'right':
      return [
        [1, 1],
        [1, -1],
      ];
  }
}

/** Butterfly keys: sized to sit in the back face across each mitre. */
export function keySpec(ctx: Ctx, d: Dims, notes: Diagnostic[]): KeySpec | null {
  const p = ctx.params;
  if (p.joint !== 'keys') return null;
  const band = d.W - d.rw;
  const back = faceMin(d.face, d.rw, d.W) - d.surface;
  const depth = Math.max(2, Math.min(6, 0.45 * back));
  if (band < 7 || back < 5) {
    notes.push({ level: 'warning', message: 'The back of the moulding is too narrow for butterfly keys; the corners are plain mitres.' });
    return null;
  }
  const length = Math.min(26, 1.35 * band);
  const end = Math.min(11, 0.5 * band);
  return { s: d.rw + band / 2, length, end, waist: 0.5 * end, depth, clr: Math.max(0, p.fit) };
}

/** A bow-tie in front view at corner (sx, sy), across the mitre; grown by `grow`. */
export function keyShape(ctx: Ctx, d: Dims, k: KeySpec, sx: number, sy: number, grow: number, scale = 1): CrossSection {
  const L = (k.length * scale) / 2;
  const e = (k.end * scale) / 2;
  const w = (k.waist * scale) / 2;
  // Drawn along x (across the mitre), centred, then turned onto the corner's mitre normal.
  let cs = ctx.cs([[-L, -e, 0, -w, L, -e, L, e, 0, w, -L, e]]);
  if (grow) cs = cs.offset(grow, 'Miter', 2);
  // The mitre at (sx, sy) runs along (sx, sy); its normal is (sx, -sy).
  const ang = (Math.atan2(-sy, sx) * 180) / Math.PI;
  const cx = sx * (d.sight[0] / 2 + k.s);
  const cy = sy * (d.sight[1] / 2 + k.s);
  return cs.rotate(ang).translate([cx, cy]);
}

/** The key itself, printed flat. */
export function keyPart(ctx: Ctx, k: KeySpec, scale = 1): Manifold {
  const L = (k.length * scale) / 2;
  const e = (k.end * scale) / 2;
  const w = (k.waist * scale) / 2;
  const cs = ctx.cs([[-L, -e, 0, -w, L, -e, L, e, 0, w, -L, e]]).offset(-k.clr / 2, 'Miter', 2);
  return ctx.edged(cs, k.depth - 0.3, { top: 0.4, style: 'chamfer' });
}

/** Makes a key fit inside the back face at every corner; returns the scale that does. */
export function keyScale(ctx: Ctx, d: Dims, k: KeySpec): number {
  const backFace = ctx.cs([[-d.outer[0] / 2 + 1.2, -d.outer[1] / 2 + 1.2, d.outer[0] / 2 - 1.2, -d.outer[1] / 2 + 1.2, d.outer[0] / 2 - 1.2, d.outer[1] / 2 - 1.2, -d.outer[0] / 2 + 1.2, d.outer[1] / 2 - 1.2]]).subtract(
    ctx.cs([[-d.open[0] / 2 - 1.2, -d.open[1] / 2 - 1.2, d.open[0] / 2 + 1.2, -d.open[1] / 2 - 1.2, d.open[0] / 2 + 1.2, d.open[1] / 2 + 1.2, -d.open[0] / 2 - 1.2, d.open[1] / 2 + 1.2]]),
  );
  let scale = 1;
  for (let i = 0; i < 8; i++) {
    const s = keyShape(ctx, d, k, 1, 1, k.clr / 2, scale);
    if (s.subtract(backFace).area() < 1e-3) return scale;
    scale *= 0.88;
  }
  return scale;
}

export { rot };
