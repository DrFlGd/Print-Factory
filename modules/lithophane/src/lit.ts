/** The wall lit from behind, as a picture: the Photo panel's "Lit from behind" view. */
import type { Grey } from './image';
import { framer, toner } from './image';
import type { Params } from './types';

/** A warm white, like an LED strip or a tealight. */
const LIGHT = [255, 222, 178] as const;

/** The picture area of a form, in mm (unrolled for lamps). */
export function pictureArea(p: Params): { aw: number; ah: number } {
  switch (p.form) {
    case 'cylinder':
    case 'cone':
      return { aw: (Math.PI * (p.diameter + (p.form === 'cone' ? p.topDiameter : p.diameter))) / 2, ah: Math.max(1, p.height - 2 * p.rim) };
    case 'globe':
      return { aw: Math.PI * p.diameter, ah: Math.max(1, p.diameter / 2) };
    case 'cube':
      return { aw: 4 * p.side, ah: Math.max(1, p.height - 2 * p.rim) };
    default:
      return { aw: Math.max(1, p.width - 2 * p.frame), ah: Math.max(1, p.height - 2 * p.frame) };
  }
}

/** RGBA of the wall lit from behind: light falls off with the thickness. */
export function litPixels(g: Grey, p: Params, w: number, hgt: number, area = pictureArea(p)): Uint8ClampedArray<ArrayBuffer> {
  const f = framer(g, p, area.aw, area.ah);
  const tone = toner(p);
  const t0 = p.minThickness;
  const span = Math.max(0.2, Math.max(t0 + 0.2, p.maxThickness) - t0);
  const white = tone(1);
  const tint = p.lithoColor.map((c) => c / 255);
  const out = new Uint8ClampedArray(w * hgt * 4);
  for (let j = 0; j < hgt; j++)
    for (let i = 0; i < w; i++) {
      const grey = f((i + 0.5) / w, 1 - (j + 0.5) / hgt);
      const t = grey === null ? white : tone(grey);
      const light = 0.04 + 0.96 * Math.exp((-3 * (t - t0)) / span);
      const k = (j * w + i) * 4;
      for (let c = 0; c < 3; c++) out[k + c] = LIGHT[c]! * tint[c]! * light;
      out[k + 3] = 255;
    }
  return out;
}
