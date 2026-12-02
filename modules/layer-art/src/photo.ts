/**
 * The picture as the build sees it: greyscale (0 black … 255 white), top row first, stored
 * base64 so it fits in a project file. Without one, a sunset drawn here stands in.
 */

export interface PhotoInput {
  name: string;
  width: number;
  height: number;
  /** Greyscale bytes, row-major, top row first, base64. */
  gray: string;
}

export interface Grey {
  width: number;
  height: number;
  data: Uint8Array;
}

export function decodePhoto(p: PhotoInput | undefined): Grey | null {
  if (!p || !p.gray || !(p.width > 0) || !(p.height > 0)) return null;
  const bin = atob(p.gray);
  if (bin.length < p.width * p.height) return null;
  const data = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  return { width: p.width, height: p.height, data };
}

/** RGBA (top row first) to the stored form: transparent pixels count as white. */
export function photoFromRgba(name: string, width: number, height: number, rgba: ArrayLike<number>): PhotoInput {
  const g = new Uint8Array(width * height);
  for (let i = 0; i < g.length; i++) {
    const a = rgba[i * 4 + 3]! / 255;
    const y = 0.2126 * rgba[i * 4]! + 0.7152 * rgba[i * 4 + 1]! + 0.0722 * rgba[i * 4 + 2]!;
    g[i] = Math.round(y * a + 255 * (1 - a));
  }
  let s = '';
  for (let i = 0; i < g.length; i += 0x8000) s += String.fromCharCode(...g.subarray(i, i + 0x8000));
  return { name, width, height, gray: btoa(s) };
}

let sample: Grey | null = null;

/** A sun setting behind layered hills, with light on the water: every tone from dark to light. */
export function sunset(): Grey {
  if (sample) return sample;
  const W = 480;
  const H = 320;
  const data = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = i / W;
      const y = 1 - j / H;
      // Sky brightest at the horizon, and the sun's disc and glow.
      let v = 0.35 + 0.45 * Math.pow(1 - Math.abs(y - 0.42) / 0.58, 1.6);
      const d = Math.hypot(x - 0.5, (y - 0.5) * (H / W));
      if (d < 0.09) v = 1;
      v += 0.35 * Math.exp(-((d / 0.2) ** 2));
      // Three ranges of hills, darker as they come nearer.
      const hills: [number, number, number, number][] = [
        [0.5, 0.06, 5, 0.55],
        [0.4, 0.07, 8, 0.32],
        [0.3, 0.05, 13, 0.12],
      ];
      for (const [base, amp, f, tone] of hills) if (y < base + amp * Math.sin(x * f + base * 10) + 0.5 * amp * Math.sin(x * f * 2.3)) v = tone;
      // Water below the hills, with the sun's path on it.
      if (y < 0.18) v = 0.18 + 0.6 * Math.exp(-(((x - 0.5) / 0.05) ** 2)) * (0.6 + 0.4 * Math.sin(y * 160));
      data[j * W + i] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  sample = { width: W, height: H, data };
  return sample;
}

/** Bilinear sample at (u, v) in 0…1, v up. */
export function sampleAt(g: Grey, u: number, v: number): number {
  const x = Math.max(0, Math.min(g.width - 1, u * (g.width - 1)));
  const y = Math.max(0, Math.min(g.height - 1, (1 - v) * (g.height - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(g.width - 1, x0 + 1);
  const y1 = Math.min(g.height - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const at = (a: number, b: number) => g.data[b * g.width + a]!;
  return (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) + (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy;
}
