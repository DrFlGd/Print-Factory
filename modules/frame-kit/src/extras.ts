/**
 * Everything that is not a frame piece: the back plate and the tabs that hold it, the
 * kickstand fin and its socket, the mat, the hanging slot.
 *
 * All drawn in place in front view (back on z = 0, face towards +z).
 */
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import { rect, roundedRect, translate } from '@pf/shapes';
import { text as layoutText } from '@pf/text';
import type { Dims } from './dims';
import { FIT } from './dims';
import { faceMin } from './profile';
import type { Side } from './pieces';
import { sideSpan, TURN } from './pieces';
import type { Ctx } from './types';

/** Where the retainer tabs go along each side (x along the top piece before turning). */
export function tabPositions(d: Dims, side: Side): number[] {
  const { L } = sideSpan(d, side);
  if (L < 70) return [0];
  return L < 150 ? [-L / 4, L / 4] : [-L / 3, 0, L / 3];
}

/** The slots the tabs slide into, in the rabbet wall of one piece. */
export function tabSlots(ctx: Ctx, d: Dims, side: Side): Manifold | null {
  if (!d.z.tab) return null;
  const { D } = sideSpan(d, side);
  const [t0, t1] = d.z.tab;
  const w = FIT.tabLength + 0.6;
  const y0 = D + d.rw - 0.3;
  const y1 = D + d.rw + FIT.tabDepth + 0.3;
  const slots = tabPositions(d, side).map((x) => ctx.extrude(ctx.cs([[x - w / 2, y0, x + w / 2, y0, x + w / 2, y1, x - w / 2, y1]]), t1 - t0 + FIT.tabClear + 0.05, t0 - FIT.tabClear));
  return ctx.union(slots).rotate([0, 0, TURN[side]]);
}

/** One retainer tab, flat on the bed: a tongue for the slot and a pad over the back plate. */
export function tabPart(ctx: Ctx): Manifold {
  const L = FIT.tabLength;
  const reach = FIT.tabDepth + 7;
  const body = ctx.cs([roundedRect(L, reach, 1.2)]).subtract(ctx.cs(translate([roundedRect(4, 1.6, 0.8)], 0, -reach / 2 + 3)));
  return ctx.edged(body, FIT.tab, { top: 0.3, style: 'chamfer' });
}

/** The tabs in place on the back plate, for the assembled preview. */
export function tabsInPlace(ctx: Ctx, d: Dims, sides: Side[]): Manifold | null {
  if (!d.z.tab) return null;
  const one = tabPart(ctx);
  const reach = FIT.tabDepth + 7;
  const list: Manifold[] = [];
  for (const side of sides) {
    const { D } = sideSpan(d, side);
    for (const x of tabPositions(d, side)) {
      // The tongue's end sits at the slot's far end; the pad reaches in over the plate.
      const yc = D + d.rw + FIT.tabDepth - reach / 2;
      list.push(one.translate([x, yc, d.z.tab[0]]).rotate([0, 0, TURN[side]]));
    }
  }
  return ctx.union(list);
}

export interface Stand {
  /** The fin in place, and flat for printing. */
  inPlace: Manifold;
  flat: Manifold;
  /** The socket's boss on the back plate (added) and its slot (cut). */
  boss: Manifold;
  slot: Manifold;
}

/**
 * The kickstand: a fin standing square to the back plate, its tab pushed into a slot in a boss
 * on the plate. Its foot lands on the table so the frame leans back `lean` degrees.
 */
export function kickstand(ctx: Ctx, d: Dims): Stand | null {
  const p = ctx.params;
  if (!d.z.backing) return null;
  const zb0 = d.z.backing[0];
  const tf = 3;
  const clr = Math.max(0.1, p.fit);
  const hb = zb0 + 5;
  const y0 = -d.outer[1] / 2;
  const oy = -d.open[1] / 2 + FIT.backClear;
  const ya = oy + 8;
  const Lb = Math.max(22, Math.min(60, 0.32 * d.open[1]));
  const yb = Math.min(ya + Lb, d.open[1] / 2 - 10);
  if (yb - ya < 14) return null;
  const a = (Math.max(5, Math.min(30, p.lean)) * Math.PI) / 180;
  // Behind the frame's back (D > 0 is behind), the boss's top.
  const Dt = hb - zb0;
  // Keep the frame's middle well inside the foot: the foot lands behind it by 1.7 times.
  const H = d.outer[1];
  const Dc = Math.max(Dt + 12, 1.7 * (H / 2) * Math.sin(a) * Math.cos(a));
  const Yc = y0 + Dc * Math.tan(a);
  // Along the table towards the frame, 5 mm.
  const Yc2 = Yc - 5 * Math.sin(a);
  const Dc2 = Dc - 5 * Math.cos(a);
  const fin = ctx
    .cs([[ya, Dt, Yc2, Dc2, Yc, Dc, yb, Dt]])
    .offset(-2, 'Round', 2, 16)
    .offset(2, 'Round', 2, 16);
  const tab = ctx.cs([[ya + 2 + clr, -zb0 + 0.4, yb - 2 - clr, -zb0 + 0.4, yb - 2 - clr, Dt + 1, ya + 2 + clr, Dt + 1]]);
  // A window to lighten it, when there is room.
  let finCs = fin.add(tab);
  const inner = fin.offset(-5, 'Round', 2, 16);
  if (inner.area() > 80) finCs = finCs.subtract(inner.offset(-1, 'Round', 2, 16).offset(1, 'Round', 2, 16));
  const flat = ctx.edged(finCs, tf, { top: 0.4, bottom: 0.4, style: 'chamfer' });
  // (Y, D, e) → x = −(e − tf/2), y = Y, z = −D.
  const inPlace = flat.warp((v) => {
    const Y = v[0];
    const Dd = v[1];
    const e = v[2];
    v[0] = -(e - tf / 2);
    v[1] = Y;
    v[2] = -Dd;
  });
  const bw = tf + 2 * clr + 5;
  const boss = ctx.edged(ctx.cs([roundedRect(bw, yb - ya, 1.5)]), hb, { top: 0.6, style: 'chamfer' }).translate([0, (ya + yb) / 2, 0]).mirror([0, 0, 1]).translate([0, 0, zb0]);
  const slot = ctx.extrude(ctx.cs([rect(tf + 2 * clr, yb - ya - 4)]), hb + 1, -hb - 1).translate([0, (ya + yb) / 2, zb0]);
  return { inPlace, flat, boss, slot };
}

/** The back plate in place, with its socket and message; null when there is none. */
export async function backPlate(ctx: Ctx, d: Dims, stand: Stand | null): Promise<Manifold | null> {
  const p = ctx.params;
  if (!d.z.backing) return null;
  const [z0, z1] = d.z.backing;
  const w = d.open[0] - 2 * FIT.backClear;
  const h = d.open[1] - 2 * FIT.backClear;
  let plate = ctx.edged(ctx.cs([roundedRect(w, h, 1)]), z1 - z0, { bottom: 0.4, style: 'chamfer' }).translate([0, 0, z0]);
  if (stand) plate = plate.add(stand.boss).subtract(stand.slot);
  if (p.backText.trim()) {
    const cap = Math.max(3, Math.min(8, w / Math.max(8, p.backText.length * 0.75)));
    const t = await layoutText(p.text1Font || 'montserrat-700', p.backText.trim(), { capHeight: cap, align: 'center' }, ctx.inputs);
    if (t.contours.length) {
      const b = t.bounds;
      const tw = b.maxX - b.minX;
      // Read from behind: mirrored in x. Below the stand's socket, near the bottom.
      const scale = Math.min(1, (w - 12) / Math.max(1, tw));
      const cy = -h / 2 + 8 + (cap * scale) / 2;
      const cs = ctx.cs(t.contours.map((c) => {
        const out: number[] = [];
        for (let i = 0; i < c.length; i += 2) out.push(-(c[i]! - (b.minX + b.maxX) / 2) * scale, (c[i + 1]! - (b.minY + b.maxY) / 2) * scale + cy);
        return out;
      }), 'NonZero');
      const depth = Math.min(0.6, (z1 - z0) / 2);
      plate = plate.subtract(ctx.extrude(cs, depth + 1, z0 - 1));
    }
  }
  return plate;
}

/** The printed mat in place. */
export function matPart(ctx: Ctx, d: Dims): Manifold | null {
  const p = ctx.params;
  if (!d.matWindow || !d.z.mat) return null;
  const [z0, z1] = d.z.mat;
  const outer = ctx.cs([roundedRect(d.open[0] - 2 * FIT.backClear, d.open[1] - 2 * FIT.backClear, 0.8)]);
  const win: CrossSection = ctx.cs([roundedRect(d.matWindow[0], d.matWindow[1], 0.3)]);
  let m = ctx.extrude(outer.subtract(win), z1 - z0, z0);
  if (p.matBevel) {
    const c = Math.min(1, (z1 - z0) * 0.7);
    // Wider at the front: a 45° cut round the window.
    const cutter = ctx.edged(win.offset(c, 'Miter', 2), 2 * c, { bottom: c, style: 'chamfer' }).translate([0, 0, z1 - c]);
    m = m.subtract(cutter);
  }
  return m;
}

/** The hanging slot in the back of the top piece. */
export function hangerSlot(ctx: Ctx, d: Dims): Manifold | null {
  const back = faceMin(d.face, d.rw, d.W) - d.surface;
  const band = d.W - d.rw;
  if (band < 8 || back < 6) return null;
  const depth = Math.min(6, 0.55 * back);
  // A 45° gable on the side towards the picture, so it prints without support on its edge.
  const w = Math.min(12, 0.6 * band);
  const g = w / 2;
  const h = Math.max(2, Math.min(5, band - g - 4));
  const sc = d.rw + band / 2;
  const s1 = d.sight[1] / 2 + sc + (g + h) / 2;
  const s0 = s1 - h;
  const cs = ctx.cs([[-w / 2, s0, 0, s0 - g, w / 2, s0, w / 2, s1, -w / 2, s1]]);
  return ctx.extrude(cs, depth + 1, -1);
}
