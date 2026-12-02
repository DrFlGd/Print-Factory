/**
 * Snap-together dice.
 *
 * The die is cut into six identical pieces, one per face: the cube is split along the
 * planes through its centre and its edges (so each piece is a square pyramid with the tip
 * cut off), and the middle is left hollow. Every piece prints face down on the bed, so all
 * six faces come out equally smooth and the colours lie flush in the first layers.
 *
 * Each piece has two pins and two holes, on opposite edges. The pins stand square to the
 * 45° joint they cross, so when all six faces are pushed in together every pin slides
 * straight into its hole: start the pins, then squeeze the die until it clicks. A bead on
 * each pin catches a groove halfway in and another at the end.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { circle, heart, rotate, roundedRect, star } from '@pf/shapes';
import { text as layoutText } from '@pf/text';

export interface Params {
  size: number;
  edges: 'crisp' | 'round' | 'pebble';
  style: 'pips' | 'numbers' | 'custom';
  pipShape: 'round' | 'square' | 'diamond' | 'heart' | 'star';
  pipSize: number;
  font: string;
  textSize: number;
  labels: string;
  underline: boolean;
  outline: boolean;
  disc: 'circle' | 'square' | 'none';
  discSize: number;
  finish: 'inlay' | 'engraved';
  depth: number;
  pinFit: number;
  snap: boolean;
  colourMode: 'one' | 'each';
  bodyColor: RGB;
  faceColor: RGB;
  face1Color: RGB;
  face2Color: RGB;
  face3Color: RGB;
  face4Color: RGB;
  face5Color: RGB;
  face6Color: RGB;
  inkColor: RGB;
  outlineColor: RGB;
  preview: 'assembled' | 'exploded' | 'none';
}

type V3 = [number, number, number];

/** Edge rounding as a share of the die's edge. */
export const EDGE_ROUND: Record<Params['edges'], number> = { crisp: 0.06, round: 0.12, pebble: 0.2 };
/** The gap left across each joint, in mm. */
export const JOINT_GAP = 0.1;
/** How far the snap bead stands proud of the pin. */
const BEAD = 0.22;
/** Walls left around a hole: towards the inside of the die, and under the face. */
const WALL_IN = 0.6;
const WALL_OUT = 1.0;
const fmt = (v: number) => String(Math.round(v * 10) / 10);

/**
 * Where each face sits: its outward normal and the axis its pins lie on. Opposite faces
 * add up to seven. Pins follow a cycle (Z faces pin onto Y, Y onto X, X onto Z) so every
 * edge has one pin and one hole, and the six pieces are the same shape.
 */
export const FACES: { value: number; normal: V3; pins: V3 }[] = [
  { value: 1, normal: [0, 0, 1], pins: [0, 1, 0] },
  { value: 2, normal: [0, 1, 0], pins: [1, 0, 0] },
  { value: 3, normal: [1, 0, 0], pins: [0, 0, 1] },
  { value: 4, normal: [-1, 0, 0], pins: [0, 0, 1] },
  { value: 5, normal: [0, -1, 0], pins: [1, 0, 0] },
  { value: 6, normal: [0, 0, -1], pins: [0, 1, 0] },
];

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The rotation taking the +Z face (pins on Y) to a face's place, as a column-major Mat4. */
export function placeOf(f: { normal: V3; pins: V3 }, push = 0): number[] {
  const ey = f.pins;
  const ez = f.normal;
  const ex = cross(ey, ez);
  return [...ex, 0, ...ey, 0, ...ez, 0, ez[0] * push, ez[1] * push, ez[2] * push, 1];
}

/**
 * How far to turn a face's design so it reads upright with 1 on top: the side faces with
 * their top edge up, the top and bottom faces from the front.
 */
export function uprightTurn(f: { normal: V3; pins: V3 }): number {
  const up: V3 = f.normal[2] !== 0 ? [0, 1, 0] : [0, 0, 1];
  const ex = cross(f.pins, f.normal);
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.round((Math.atan2(-dot(up, ex), dot(up, f.pins)) * 180) / Math.PI);
}

/** Sizes that follow from the die's edge. */
export function dims(p: Pick<Params, 'size' | 'edges'>) {
  const S = p.size;
  const h = S / 2;
  const round = S * EDGE_ROUND[p.edges];
  // Depth of each piece from its face inwards; the middle of the die is hollow.
  const D = Math.max(4, Math.min(12, 0.26 * S));
  const rPin = Math.max(1, Math.min(2.6, 0.064 * S));
  // Where the pin crosses the joint, measured along the face normal of either piece.
  const c0 = h - D + rPin / Math.SQRT2 + WALL_IN;
  // The deepest hole that keeps WALL_OUT under the face.
  const hole = Math.SQRT2 * (D - WALL_IN - WALL_OUT) - 2 * rPin;
  const pin = hole - 0.4;
  const flat = h - round;
  return { S, h, round, D, rPin, c0, hole, pin, flat };
}
export type Dims = ReturnType<typeof dims>;

/* ------------------------------------------------------------------ the piece */

/** A pin along +Z from its joint (z = 0), with a tapered tip and a snap bead. */
function pinShape(ctx: ManifoldContext<Params>, d: Dims, snap: boolean, segs: number): Manifold {
  const { Manifold } = ctx;
  const r = d.rPin;
  const L = d.pin;
  const tip = Math.min(0.4, L * 0.2);
  const root = 1.2;
  let m = Manifold.cylinder(root + L - tip + 0.05, r, r, segs).translate([0, 0, -root]).add(Manifold.cylinder(tip, r, r - tip, segs).translate([0, 0, L - tip]));
  if (snap && L > 1.6) {
    const at = beadAt(d);
    m = m.add(Manifold.cylinder(0.4, r, r + BEAD, segs).translate([0, 0, at - 0.4])).add(Manifold.cylinder(0.4, r + BEAD, r, segs).translate([0, 0, at]));
  }
  return m;
}

/** Where the bead sits along the pin, and the first (half-way) click before it. */
const beadAt = (d: Dims) => Math.max(0.8, d.pin - 0.9);
export const firstClick = (d: Dims) => Math.min(1.2, beadAt(d) - 0.6);

/** The hole a pin goes into, along +Z from the joint, with a lead-in and the click grooves. */
function holeShape(ctx: ManifoldContext<Params>, d: Dims, fit: number, snap: boolean, segs: number): Manifold {
  const { Manifold } = ctx;
  const r = d.rPin + fit;
  let m = Manifold.cylinder(d.hole + 0.6, r, r, segs).translate([0, 0, -0.6]).add(Manifold.cylinder(0.5, r + 0.35, r, segs).translate([0, 0, -0.05]));
  if (snap && d.pin > 1.6) {
    const groove = (at: number) => Manifold.cylinder(0.45, r, r + BEAD, segs).translate([0, 0, at - 0.45]).add(Manifold.cylinder(0.45, r + BEAD, r, segs).translate([0, 0, at]));
    m = m.add(groove(beadAt(d)));
    const first = firstClick(d);
    if (first > 0.5) m = m.add(groove(beadAt(d) - first));
  }
  return m;
}

/**
 * The +Z piece, undecorated: the rounded cube, cut to the square pyramid over the top face,
 * with the hollow middle removed; pins on its ±Y joints and holes on its ±X joints.
 */
export function pieceOf(ctx: ManifoldContext<Params>, d: Dims, fit: number, snap: boolean, holes = true): Manifold {
  const { Manifold } = ctx;
  const segs = ctx.draft ? 24 : 48;
  const k = d.h - d.round;
  const cube = Manifold.hull(
    [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => Manifold.sphere(Math.max(d.round, 0.01), segs).translate([x * k, y * k, z * k])))),
  );
  const g = JOINT_GAP / Math.SQRT2;
  const top = d.h + 1;
  const pyramid = Manifold.hull([[0, 0, g], ...[-1, 1].flatMap((x) => [-1, 1].map((y): V3 => [x * (top - g), y * (top - g), top]))]);
  const slab = Manifold.cube([2 * top, 2 * top, top - (d.h - d.D)]).translate([-top, -top, d.h - d.D]);
  let piece = cube.intersect(pyramid).intersect(slab);
  const pin = pinShape(ctx, d, snap, segs);
  const hole = holeShape(ctx, d, fit, snap, segs);
  // Pins cross the ±Y joints, square to the 45° plane, into the neighbour.
  piece = piece.add(Manifold.union([pin.rotate([-135, 0, 0]).translate([0, d.c0, d.c0]), pin.rotate([135, 0, 0]).translate([0, -d.c0, d.c0])]).intersect(cube));
  // The neighbours' pins come in across the ±X joints.
  if (holes) piece = piece.subtract(Manifold.union([hole.rotate([0, -45, 0]).translate([d.c0, 0, d.c0]), hole.rotate([0, 45, 0]).translate([-d.c0, 0, d.c0])]));
  return piece;
}

/* ------------------------------------------------------------------ the faces */

/** Pip centres for 1–6 on a grid of pitch q. */
export function pipLayout(n: number, q: number): [number, number][] {
  const c: [number, number] = [0, 0];
  const tl: [number, number] = [-q, q];
  const tr: [number, number] = [q, q];
  const bl: [number, number] = [-q, -q];
  const br: [number, number] = [q, -q];
  switch (n) {
    case 1: return [c];
    case 2: return [tl, br];
    case 3: return [tl, c, br];
    case 4: return [tl, tr, bl, br];
    case 5: return [tl, tr, c, bl, br];
    default: return [tl, tr, [-q, 0], [q, 0], bl, br];
  }
}

function pipOutline(shape: Params['pipShape'], r: number, segs: number): number[] {
  switch (shape) {
    case 'square': return roundedRect(1.7 * r, 1.7 * r, 0.3 * r, 6);
    case 'diamond': return rotate([roundedRect(1.6 * r, 1.6 * r, 0.2 * r, 6)], 45)[0]!;
    case 'heart': {
      const c = heart(2.1 * r, 64);
      // Centre the heart's box on the pip.
      let y0 = Infinity, y1 = -Infinity;
      for (let i = 1; i < c.length; i += 2) { y0 = Math.min(y0, c[i]!); y1 = Math.max(y1, c[i]!); }
      return c.map((v, i) => (i % 2 ? v - (y0 + y1) / 2 : v));
    }
    case 'star': return star(5, 1.2 * r, 0.55 * r);
    default: return circle(r, segs);
  }
}

/** The area the design sits in, in face coordinates (seen from outside). */
function discOf(ctx: ManifoldContext<Params>, p: Params, d: Dims): { section: CrossSection | null; round: boolean; half: number } {
  const half = Math.max(2, d.flat * Math.max(40, Math.min(100, p.discSize)) / 100);
  if (p.disc === 'circle') return { section: ctx.cs([circle(half, ctx.draft ? 64 : 128)]), round: true, half };
  if (p.disc === 'square') return { section: ctx.cs([roundedRect(2 * half, 2 * half, half * 0.3, 10)]), round: false, half };
  return { section: null, round: false, half };
}

/** The grid pitch and pip radius that fit the area. */
export function pipFit(p: Pick<Params, 'size' | 'edges' | 'pipSize' | 'disc' | 'discSize'>, d: Dims): { q: number; r: number; tight: boolean } {
  const half = Math.max(2, d.flat * Math.max(40, Math.min(100, p.discSize)) / 100);
  let r = (p.size * p.pipSize) / 200;
  const margin = Math.max(0.6, p.size * 0.03);
  const reach = (rr: number) => (p.disc === 'circle' ? (half - rr - margin) / Math.SQRT2 : half - rr - margin);
  let q = reach(r);
  // Three pips in a column need room between them.
  let tight = false;
  while (q < 2 * r + 0.6 && r > 0.4) {
    tight = true;
    r *= 0.95;
    q = reach(r);
  }
  return { q: Math.max(q, 0.5), r, tight };
}

const LABEL_LINE = /\r?\n/;
export function labelsOf(p: Pick<Params, 'style' | 'labels'>): string[] {
  if (p.style === 'numbers') return ['1', '2', '3', '4', '5', '6'];
  const lines = p.labels.split(LABEL_LINE).map((l) => l.trim());
  return Array.from({ length: 6 }, (_, i) => lines[i] ?? '');
}

interface Decor {
  disc: CrossSection | null;
  ink: CrossSection | null;
  outline: CrossSection | null;
  /** The text's scale, so all six faces can share the smallest. */
  scale?: number;
}

/** Shapes, already fitted, in face coordinates. */
async function decorOf(ctx: ManifoldContext<Params>, d: Dims, face: number, note: (m: string, l?: Diagnostic['level'], param?: string | string[]) => void, maxScale = Infinity): Promise<Decor> {
  const p = ctx.params;
  const disc = discOf(ctx, p, d);
  const segs = ctx.draft ? 24 : 48;
  if (p.style === 'pips') {
    const fit = pipFit(p, d);
    const one = pipOutline(p.pipShape, fit.r, segs);
    const pts = pipLayout(face, fit.q);
    const ink = ctx.CrossSection.union(pts.map(([x, y]) => ctx.cs([one]).translate([x, y])));
    return { disc: disc.section, ink, outline: null };
  }
  const label = labelsOf(p)[face - 1] ?? '';
  if (!label) return { disc: disc.section, ink: null, outline: null };
  const t = await layoutText(p.font, label, { capHeight: 10, align: 'center', lineHeight: 1.1 }, ctx.inputs);
  if (t.missing.length) note(`No bundled font has ${t.missing.map((c) => `“${c}”`).join(' ')}; left out.`, 'warning', p.style === 'custom' ? 'labels' : 'font');
  if (!t.contours.length) return { disc: disc.section, ink: null, outline: null };
  let s = ctx.cs(t.contours);
  // Numbers: every digit the same height. Words: the longest fits the face.
  const b = s.bounds();
  const w = b.max[0] - b.min[0];
  const hgt = b.max[1] - b.min[1];
  const ol = p.outline && p.finish === 'inlay' ? Math.max(0.6, p.size * 0.035) : 0;
  const room = 2 * disc.half - 2 * ol - Math.max(1, p.size * 0.05);
  // In a circle the text's box must fit the circle; in a square, the square.
  const capWanted = room * (p.textSize / 100);
  // Laid out at a 10 mm cap height, so the size is the height of a capital or a digit.
  let k = capWanted / 10;
  const fits = (kk: number) => (disc.round ? Math.hypot(w * kk, hgt * kk) <= room : w * kk <= room && hgt * kk <= room);
  while (!fits(k) && k > 0.01) k *= 0.97;
  k = Math.min(k, maxScale);
  const scale = k;
  s = s.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale([k, k]);
  // 6 and 9 get a bar underneath so they read the right way up.
  if (p.underline && /^[69]$/.test(label)) {
    const sb = s.bounds();
    const sw = sb.max[0] - sb.min[0];
    const sh = sb.max[1] - sb.min[1];
    const barH = Math.max(0.8, sh * 0.1);
    const bar = ctx.cs([roundedRect(sw * 0.75, barH, barH / 2, 6)]).translate([0, sb.min[1] - sh * 0.1 - barH / 2]);
    s = s.add(bar).translate([0, sh * 0.1 + barH / 2]);
    // Shrink the pair back into the area if the bar pushed it out.
    const nb = s.bounds();
    const nh = nb.max[1] - nb.min[1];
    const nw = nb.max[0] - nb.min[0];
    const kk = disc.round ? Math.min(1, room / Math.hypot(nw, nh)) : Math.min(1, room / nh, room / nw);
    s = s.translate([0, -(nb.min[1] + nb.max[1]) / 2]).scale([kk, kk]);
  }
  const thin = s.subtract(ctx.offset(ctx.offset(s, -0.2), 0.2)).area();
  if (thin > s.area() * 0.2) note('Some strokes are under 0.4 mm and may not print cleanly: make the die larger, the text bigger or use a bolder font.', 'warning', ['font', 'textSize']);
  const outline = ol ? ctx.offset(s, ol, 'Round').subtract(s) : null;
  return { disc: disc.section, ink: s, outline, scale };
}

/* ------------------------------------------------------------------ build */

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info', param?: string | string[]) => {
    if (!diagnostics.some((x) => x.message === message)) diagnostics.push(param ? { level, message, param } : { level, message });
  };
  const d = dims(p);
  const fit = Math.max(0, p.pinFit);
  const depth = Math.max(0.2, Math.min(p.depth, d.D * 0.4));
  const piece = pieceOf(ctx, d, fit, p.snap);

  const faceColour = (i: number): RGB => (p.colourMode === 'one' ? p.faceColor : ([p.face1Color, p.face2Color, p.face3Color, p.face4Color, p.face5Color, p.face6Color][i - 1] ?? p.faceColor));
  // The colours cut into the +Z face, from z = h − depth to just past the face.
  const sink = (s: CrossSection, dd = depth) => ctx.extrude(s, dd + 0.2, d.h - dd).intersect(piece);

  if (p.style === 'pips' && pipFit(p, d).tight) note('The pips are too big to fit six on a face, so they are drawn smaller. Lower Pip size or make the disc bigger.', 'warning', ['pipSize', 'discSize']);

  type Item = { m: Manifold; name: string; color: RGB };
  const pieces: { face: (typeof FACES)[number]; items: Item[] }[] = [];
  // Words share one size: the largest that fits the longest.
  let common = Infinity;
  if (p.style === 'custom') for (const f of FACES) common = Math.min(common, (await decorOf(ctx, d, f.value, () => {})).scale ?? Infinity);
  for (const face of FACES) {
    const n = face.value;
    const raw = await decorOf(ctx, d, n, note, common);
    const turn = uprightTurn(face);
    const dec: Decor = { disc: raw.disc?.rotate(turn) ?? null, ink: raw.ink?.rotate(turn) ?? null, outline: raw.outline?.rotate(turn) ?? null };
    let body = piece;
    const items: Item[] = [];
    const ink = dec.ink ? sink(dec.ink) : null;
    const outline = dec.outline ? sink(dec.outline) : null;
    if (dec.disc) {
      let disc = sink(dec.disc);
      if (ink) disc = disc.subtract(ink);
      if (outline) disc = disc.subtract(outline);
      body = body.subtract(sink(dec.disc));
      items.push({ m: disc, name: `Face ${n} disc`, color: faceColour(n) });
    }
    if (ink) {
      body = body.subtract(ink);
      if (p.finish === 'inlay') items.push({ m: ink, name: `Face ${n} ${p.style === 'pips' ? 'pips' : 'design'}`, color: p.inkColor });
    }
    if (outline) {
      body = body.subtract(outline);
      items.push({ m: outline, name: `Face ${n} outline`, color: p.outlineColor });
    }
    items.unshift({ m: body, name: `Face ${n}`, color: p.bodyColor });
    pieces.push({ face, items });
  }

  // Print layout: each piece face down, three by two.
  const parts: Part[] = [];
  const pitch = d.S + Math.max(5, d.S * 0.25);
  pieces.forEach((pc, i) => {
    const gx = (i % 3) * pitch;
    const gy = -Math.floor(i / 3) * pitch;
    for (const it of pc.items) {
      const q = ctx.part(it.m.rotate([180, 0, 0]).translate([gx, gy, d.h]), it.name, it.color, { group: `face-${pc.face.value}` });
      if (q) parts.push(q);
    }
  });

  // The die put together (or pulled apart) beside the layout.
  if (p.preview !== 'none') {
    const push = p.preview === 'exploded' ? d.S * 0.45 : 0;
    // To the right of the layout, level with its middle.
    const at: V3 = [pitch * 2 + d.S * 1.9 + push, -pitch / 2, d.h + push];
    for (const pc of pieces) {
      for (const it of pc.items) {
        const m = it.m.transform(placeOf(pc.face, push) as never).translate(at);
        const q = ctx.part(m, `${it.name} (assembled)`, it.color, { group: 'preview', role: 'preview' });
        if (q) parts.push(q);
      }
    }
  }

  const colours = new Set<string>([p.bodyColor, ...(p.disc === 'none' ? [] : FACES.map((f) => faceColour(f.value))), ...(p.finish === 'inlay' && (p.style === 'pips' || labelsOf(p).some(Boolean)) ? [p.inkColor] : []), ...(p.outline && p.finish === 'inlay' && p.style !== 'pips' ? [p.outlineColor] : [])].map((c) => c.join(',')));
  note(
    `Print the six faces as laid out, face down, without supports. ` +
      (colours.size > 1 ? `They use ${colours.size} colours laid into the first ${fmt(depth)} mm, so print them on an AMS or another multi-material printer. ` : '') +
      'A smooth or textured plate gives the faces their finish; 0.12–0.16 mm layers keep the pins round.',
  );
  note(
    p.snap
      ? 'To assemble: push each pin into its neighbour\'s hole to the first click, five faces round the sixth, then squeeze the die evenly from all sides until every joint clicks shut.'
      : 'To assemble: start every pin in its neighbour\'s hole, then squeeze the die evenly from all sides until the joints close. A drop of glue in each hole makes it permanent.',
  );
  if (p.finish === 'engraved' && p.disc === 'none') note('Engraved: the pips or numbers are cut into the face. Fill them with paint or wax for contrast.');
  if (d.pin < 1.6) note('At this size the pins are short and hold by friction alone: a drop of glue makes the die permanent.', 'warning', 'size');
  return { parts, diagnostics, summary: `${fmt(d.S)} mm die · 6 faces · pins ⌀${fmt(2 * d.rPin)} mm` };
}
