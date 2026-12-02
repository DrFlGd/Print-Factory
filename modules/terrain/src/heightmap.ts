/**
 * A heightmap as the build sees it: greyscale (0 black, low … 255 white, high), top row
 * first, stored base64 so it fits in a project file. Without one, hills drawn here stand in.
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

/** Rolling hills with a ridge and a valley, drawn here: the stand-in heightmap. */
export function sampleTerrain(): Grey {
  if (sample) return sample;
  const W = 320;
  const H = 240;
  const data = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = i / W;
      const y = j / H;
      // A ridge running across, two summits on it, and a river valley below.
      const ridge = Math.exp(-(((y - 0.35 - 0.08 * Math.sin(x * 6)) / 0.18) ** 2));
      const peaks = 0.9 * Math.exp(-(((x - 0.3) / 0.1) ** 2 + ((y - 0.32) / 0.1) ** 2)) + 0.7 * Math.exp(-(((x - 0.68) / 0.12) ** 2 + ((y - 0.4) / 0.09) ** 2));
      const valley = 0.35 * Math.exp(-(((y - 0.78 - 0.05 * Math.sin(x * 9)) / 0.06) ** 2));
      let v = 0.18 + 0.45 * ridge + 0.45 * peaks - valley;
      v += 0.04 * Math.sin(x * 41 + y * 13) * Math.sin(y * 37 - x * 7);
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
