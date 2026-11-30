/**
 * Moulding profiles: the shape of the frame's face seen in cross-section, from the sight edge
 * (s = 0, next to the picture) out to the outer edge (s = W). Pure maths, no Manifold, so the
 * settings panel draws the same curves the build makes.
 *
 * Each profile is drawn in unit space (t across 0..1, f up 0..1) and scaled to the moulding:
 * s = t·W, z = base + f·relief. The pieces print lying on their OUTER edge, the sight edge up,
 * so a face may rise as steeply as it likes going outwards, but may only fall at 45° or
 * gentler; `printable` fills anything steeper with a 45° slope underneath.
 */
import type { ProfileId } from './types';

export type Pt = [number, number];

export interface ProfileInfo {
  id: ProfileId;
  name: string;
  description: string;
}

export const PROFILES: ProfileInfo[] = [
  { id: 'flat', name: 'Flat', description: 'A plain flat face with eased edges: the best canvas for patterns and words.' },
  { id: 'soft', name: 'Soft', description: 'Flat with generously rounded edges.' },
  { id: 'bevel', name: 'Bevel', description: 'Slopes down towards the picture, the classic gallery frame.' },
  { id: 'reverse', name: 'Reverse', description: 'High at the picture and sloping away, so the picture sits forward.' },
  { id: 'cove', name: 'Cove', description: 'A concave scoop rising to a flat outer rim.' },
  { id: 'cushion', name: 'Cushion', description: 'A rounded, pillowy dome across the face.' },
  { id: 'ogee', name: 'Ogee', description: 'An S-curve rising from the picture: traditional moulding.' },
  { id: 'stepped', name: 'Stepped', description: 'Three flat steps climbing outwards.' },
  { id: 'beaded', name: 'Beaded', description: 'A bead at the picture, a hollow, and a raised outer rim.' },
  { id: 'ridge', name: 'Ridge', description: 'A crest two-thirds of the way out, falling to both edges.' },
  { id: 'rolling', name: 'Rolling', description: 'Two soft waves across the face.' },
  { id: 'channel', name: 'Channel', description: 'High at both edges with a hollow down the middle.' },
];

const fn = (f: (t: number) => number, t0 = 0, t1 = 1, n = 48): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    out.push([t, f(t)]);
  }
  return out;
};
const smooth = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};
const arc = (x: number) => Math.sqrt(Math.max(0, 1 - x * x));

/** The profile in unit space, t from 0 (sight edge) to 1 (outer edge). */
export function unitProfile(id: ProfileId): Pt[] {
  switch (id) {
    case 'flat':
      return [[0, 1], [1, 1]];
    case 'soft': {
      const g = (t: number) => 0.35 + 0.65 * arc(1 - Math.min(1, t / 0.2));
      return fn((t) => Math.min(g(t), g(1 - t)), 0, 1, 64);
    }
    case 'bevel':
      return [[0, 0.12], [0.86, 1], [1, 1]];
    case 'reverse':
      return [[0, 1], [0.12, 1], [1, 0.25]];
    case 'cove':
      return [...fn((t) => 1 - arc(t / 0.8), 0, 0.8, 40), [1, 1]];
    case 'cushion':
      return fn((t) => 0.25 + 0.75 * Math.pow(Math.sin(Math.PI * t), 0.7), 0, 1, 64);
    case 'ogee':
      return [[0, 0.12], ...fn((t) => 0.12 + 0.88 * smooth((t - 0.08) / 0.74), 0.08, 0.82, 40), [1, 1]];
    case 'stepped':
      return [[0, 0.2], [0.3, 0.24], [0.31, 0.6], [0.63, 0.64], [0.64, 1], [1, 1]];
    case 'beaded':
      return [
        ...fn((t) => 0.3 + 0.32 * arc((t - 0.09) / 0.09), 0, 0.18, 20),
        ...fn((t) => 0.3 - 0.12 * arc((t - 0.26) / 0.08), 0.19, 0.34, 12),
        [0.6, 0.3],
        ...fn((t) => 0.3 + 0.7 * (1 - arc((t - 0.6) / 0.2)), 0.61, 0.8, 16),
        ...fn((t) => 0.85 + 0.15 * arc((t - 0.88) / 0.12), 0.81, 1, 16),
      ];
    case 'ridge':
      return [[0, 0.2], ...fn((t) => 0.2 + 0.8 * Math.sin((Math.PI / 2) * (t / 0.62)), 0.02, 0.62, 20), ...fn((t) => 1 - 0.55 * smooth((t - 0.62) / 0.38), 0.64, 1, 16)];
    case 'rolling':
      return fn((t) => 0.25 + 0.75 * Math.pow(Math.sin(2 * Math.PI * t), 2), 0, 1, 72);
    case 'channel':
      return fn((t) => 0.15 + 0.85 * Math.pow(2 * t - 1, 2), 0, 1, 48);
  }
}

/** Resamples a polyline to points at most `step` apart, keeping every corner. */
export function resample(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** Drops points that are within `eps` of the previous one. */
export function dedupe(pts: Pt[], eps = 1e-4): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > eps) out.push(p);
  }
  return out;
}

/**
 * Makes a face printable on its outer edge: going outwards it may fall no faster than 45°.
 * Works on a fine resampling and raises points that would hang, so the visible high points
 * stay where they were and a steep drop becomes a 45° slope.
 */
export function printable(face: Pt[]): Pt[] {
  const fine = resample(face, 0.05);
  const out: Pt[] = [];
  let prev: Pt | null = null;
  for (const [s, z] of fine) {
    if (!prev) {
      out.push([s, z]);
      prev = [s, z];
      continue;
    }
    const zz = Math.max(z, prev[1] - Math.max(0, s - prev[0]));
    out.push([s, zz]);
    prev = [s, zz];
  }
  return simplifyPolyline(dedupe(out), 0.01);
}

/** Douglas–Peucker on an open polyline. */
export function simplifyPolyline(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a]!;
    const [bx, by] = pts[b]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1e-12;
    let best = -1;
    let dmax = tol;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i]!;
      const d = Math.abs((px - ax) * dy - (py - ay) * dx) / len;
      if (d > dmax) {
        dmax = d;
        best = i;
      }
    }
    if (best >= 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/**
 * The face in mm: s from 0 (sight edge) to W, z from the back. The edges are eased by a small
 * 45° chamfer so they print and feel clean.
 */
export function facePolyline(id: ProfileId, W: number, base: number, relief: number, ease = 0.6): Pt[] {
  const unit = unitProfile(id);
  let pts: Pt[] = unit.map(([t, f]) => [t * W, base + f * relief]);
  pts = resample(pts, 0.1);
  const z0 = pts[0]![1];
  const zW = pts[pts.length - 1]![1];
  const e = Math.min(ease, W / 6);
  pts = pts.map(([s, z]) => [s, Math.min(z, z0 - e + s, zW - e + (W - s))]);
  return printable(pts);
}

/** Height of the face at s (linear between points). */
export function faceAt(face: Pt[], s: number): number {
  if (s <= face[0]![0]) return face[0]![1];
  for (let i = 1; i < face.length; i++) {
    const [s1, z1] = face[i]!;
    if (s <= s1) {
      const [s0, z0] = face[i - 1]!;
      if (s1 - s0 < 1e-9) return Math.min(z0, z1);
      return z0 + ((z1 - z0) * (s - s0)) / (s1 - s0);
    }
  }
  return face[face.length - 1]![1];
}

/** The lowest the face gets over s in [a, b]. */
export function faceMin(face: Pt[], a: number, b: number): number {
  let m = Math.min(faceAt(face, a), faceAt(face, b));
  for (const [s, z] of face) if (s >= a && s <= b) m = Math.min(m, z);
  return m;
}

/**
 * The whole cross-section, counter-clockwise in (s, z): back, outer side, the face from the
 * outer edge in, the sight edge down to the rabbet, and the rabbet's step.
 */
export function sectionPolygon(face: Pt[], W: number, rw: number, rd: number): Pt[] {
  const top = [...face].reverse();
  return dedupe([[rw, 0], [W, 0], ...top, [0, rd], [rw, rd]]);
}
