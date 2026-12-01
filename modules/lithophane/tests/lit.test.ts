import { describe, expect, it } from 'vitest';
import { demo } from '../src/image';
import { litPixels, pictureArea } from '../src/lit';
import type { Params } from '../src/types';
import params from '../params.json';

const defaults = Object.fromEntries(params.parameters.map((p: { name: string; default: unknown }) => [p.name, p.default])) as unknown as Params;

describe('lit preview', () => {
  it('uses the flat panel inside its frame', () => {
    const a = pictureArea({ ...defaults, form: 'flat', width: 100, height: 80, frame: 5 });
    expect(a).toEqual({ aw: 90, ah: 70 });
  });

  it('is brighter where the picture is light', () => {
    const p = { ...defaults, form: 'flat' as const, fit: 'fill' as const, zoom: 100, shiftX: 0, shiftY: 0 };
    const w = 60;
    const h = 40;
    const px = litPixels(demo(), p, w, h, { aw: 150, ah: 100 });
    const at = (i: number, j: number) => px[(j * w + i) * 4]!;
    // The moon (upper right) glows; the near mountains (lower left) are dark.
    expect(at(43, 11)).toBeGreaterThan(at(5, 30) + 60);
  });
});
