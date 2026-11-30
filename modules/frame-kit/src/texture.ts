/**
 * Surface textures: height maps the face is pressed into. Each returns how deep to press at a
 * point, 0 (the face as drawn) to 1 (the full texture depth).
 *
 * Grain-like textures (wood, reeds, rope, weave) are laid out along each piece, so the grain
 * turns at the mitres the way it does on a real frame: `u` runs along the piece and `v` across
 * the face (measured along its surface, from the sight edge). Others (stone, hammered, sand,
 * ripples) live in front-view `x, y`, so they run on across the corners unbroken.
 */
import type { TextureId } from './types';

export interface TexturePoint {
  u: number;
  v: number;
  x: number;
  y: number;
}

export interface TextureInfo {
  id: TextureId;
  name: string;
  description: string;
}

export const TEXTURES: TextureInfo[] = [
  { id: 'none', name: 'Smooth', description: 'No texture.' },
  { id: 'wood', name: 'Wood grain', description: 'Fine grain running along each piece, turning at the corners.' },
  { id: 'weathered', name: 'Weathered wood', description: 'Coarse, open grain like rough-sawn or driftwood.' },
  { id: 'reeded', name: 'Reeded', description: 'Rounded flutes along each piece.' },
  { id: 'rope', name: 'Rope', description: 'A twisted rope across the face.' },
  { id: 'knurl', name: 'Knurl', description: 'Small pyramids in a diamond grid.' },
  { id: 'hammered', name: 'Hammered', description: 'Overlapping dimples like beaten metal.' },
  { id: 'stone', name: 'Stone', description: 'Cracked flagstones running on round the corners.' },
  { id: 'sand', name: 'Sand', description: 'A fine, even stipple.' },
  { id: 'ripple', name: 'Ripples', description: 'Rings spreading out from the middle of the picture.' },
  { id: 'linen', name: 'Linen', description: 'A basket-weave of threads.' },
  { id: 'brushed', name: 'Brushed', description: 'Fine streaks along each piece, like brushed metal.' },
];

/** True when the texture lives in front-view x, y (continuous round the corners). */
export const WORLD_TEXTURES = new Set<TextureId>(['hammered', 'stone', 'sand', 'ripple']);

/* ---------------------------------------------------------------- noise */

function hash(i: number, j: number, seed: number): number {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Gradient noise in about [-1, 1]. */
export function noise(x: number, y: number, seed = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const g = (a: number, b: number, dx: number, dy: number) => {
    const ang = hash(a, b, seed) * Math.PI * 2;
    return Math.cos(ang) * dx + Math.sin(ang) * dy;
  };
  const n00 = g(i, j, fx, fy);
  const n10 = g(i + 1, j, fx - 1, fy);
  const n01 = g(i, j + 1, fx, fy - 1);
  const n11 = g(i + 1, j + 1, fx - 1, fy - 1);
  const u = fade(fx);
  const v = fade(fy);
  return 1.41 * (n00 + (n10 - n00) * u + (n01 - n00) * v + (n00 - n10 - n01 + n11) * u * v);
}

export function fbm(x: number, y: number, seed = 0, octaves = 4): number {
  let a = 0.5;
  let f = 1;
  let s = 0;
  let n = 0;
  for (let o = 0; o < octaves; o++) {
    s += a * noise(x * f, y * f, seed + o * 17);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}

/** Distances to the nearest and second-nearest jittered cell points, and the nearest cell's id. */
export function voronoi(x: number, y: number, seed = 0): { f1: number; f2: number; id: number } {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let f1 = Infinity;
  let f2 = Infinity;
  let id = 0;
  for (let dj = -1; dj <= 1; dj++)
    for (let di = -1; di <= 1; di++) {
      const a = i + di;
      const b = j + dj;
      const px = a + 0.1 + 0.8 * hash(a, b, seed);
      const py = b + 0.1 + 0.8 * hash(a, b, seed + 101);
      const d = Math.hypot(px - x, py - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = hash(a, b, seed + 7);
      } else if (d < f2) f2 = d;
    }
  return { f1, f2, id };
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const fract = (x: number) => x - Math.floor(x);

/* ---------------------------------------------------------------- textures */

/**
 * The texture's depth function, or null for none. `scale` stretches it (1 = as designed),
 * `angle` turns rope, `seed` picks a variation.
 */
export function textureFn(id: TextureId, scale: number, angle: number, seed: number): ((q: TexturePoint) => number) | null {
  const k = Math.max(0.2, scale);
  const sd = Math.round(seed) | 0;
  switch (id) {
    case 'none':
      return null;
    case 'wood':
      return ({ u, v }) => {
        const g = v / (2.2 * k) + 1.8 * fbm(u / (60 * k), v / (10 * k), sd) + 0.2 * noise(u / (12 * k), v / (2.5 * k), sd + 3);
        const ring = Math.pow(1 - Math.abs(2 * fract(g) - 1), 9);
        const fibre = 0.5 + 0.5 * noise(u / (16 * k), v / (0.35 * k), sd + 9);
        return clamp01(0.75 * ring + 0.45 * Math.pow(fibre, 3));
      };
    case 'weathered':
      return ({ u, v }) => {
        const g = v / (2.6 * k) + 2.4 * fbm(u / (70 * k), v / (12 * k), sd);
        const ring = Math.pow(1 - Math.abs(2 * fract(g) - 1), 3);
        const streak = Math.max(0, fbm(u / (1.6 * k), v / (0.35 * k), sd + 5, 3));
        const split = smoothstep(0.55, 0.8, noise(u / (25 * k), v / (0.9 * k), sd + 11));
        return clamp01(0.55 * ring + 0.7 * streak + 0.6 * split);
      };
    case 'reeded':
      return ({ v }) => 0.5 - 0.5 * Math.cos((2 * Math.PI * v) / (2.6 * k));
    case 'rope': {
      const a = (angle * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return ({ u, v }) => {
        const w = (u * ca + v * sa) / (3.4 * k);
        return clamp01(1 - Math.pow(Math.abs(Math.sin(Math.PI * w)), 0.45));
      };
    }
    case 'knurl':
      return ({ u, v }) => {
        const a = (u + v) / (2.4 * k);
        const b = (u - v) / (2.4 * k);
        return Math.max(Math.abs(2 * fract(a) - 1), Math.abs(2 * fract(b) - 1));
      };
    case 'hammered':
      return ({ x, y }) => {
        const c = 4.5 * k;
        const r = voronoi(x / c, y / c, sd);
        const d = r.f1 / 0.62;
        return clamp01((1 - d * d) * (0.75 + 0.25 * r.id));
      };
    case 'stone':
      return ({ x, y }) => {
        const c = 8 * k;
        const r = voronoi(x / c, y / c, sd);
        const edge = (r.f2 - r.f1) * c;
        const crack = 1 - smoothstep(0.35, 1.1, edge);
        const bevel = 0.35 * (1 - smoothstep(0.9, 2.6, edge));
        const rough = 0.12 * (0.5 + 0.5 * noise(x / 1.3, y / 1.3, sd + 2));
        return clamp01(Math.max(crack, bevel + 0.25 * r.id + rough));
      };
    case 'sand':
      return ({ x, y }) => clamp01(0.5 + 0.8 * fbm(x / (0.7 * k), y / (0.7 * k), sd, 3));
    case 'ripple':
      return ({ x, y }) => {
        const r = Math.hypot(x, y);
        return 0.5 - 0.5 * Math.cos((2 * Math.PI * r) / (3.2 * k));
      };
    case 'linen':
      return ({ u, v }) => {
        const a = u / (1.3 * k);
        const b = v / (1.3 * k);
        const over = (Math.floor(a) + Math.floor(b)) & 1 ? Math.sin(Math.PI * fract(b)) : Math.sin(Math.PI * fract(a));
        return clamp01(1 - 0.9 * over + 0.1 * noise(u * 2, v * 2, sd));
      };
    case 'brushed':
      return ({ u, v }) => clamp01(0.5 + 0.9 * noise(u / (9 * k), v / (0.13 * k), sd));
  }
}
