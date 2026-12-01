import { describe, expect, it } from 'vitest';
import type { Part } from '../src';
import { DEFAULT_PRINTER, estimate, formatEstimate, isDraft, meshVolume, printerOf, PRINTER_INPUT, QUALITY_INPUT } from '../src';

/** A closed axis-aligned box, outward-facing. */
function box(w: number, d: number, h: number, color: [number, number, number] = [1, 2, 3]): Part {
  const positions = new Float32Array([0, 0, 0, w, 0, 0, w, d, 0, 0, d, 0, 0, 0, h, w, 0, h, w, d, h, 0, d, h]);
  const indices = new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  return { name: 'box', positions, indices, color };
}

describe('printer profile', () => {
  it('reads the profile and draft flag from build inputs', () => {
    expect(printerOf({})).toEqual(DEFAULT_PRINTER);
    expect(printerOf({ [PRINTER_INPUT]: { slots: 1 } }).slots).toBe(1);
    expect(isDraft({ [QUALITY_INPUT]: 'draft' })).toBe(true);
    expect(isDraft({})).toBe(false);
  });

  it('measures closed meshes', () => {
    expect(meshVolume(box(10, 20, 30))).toBeCloseTo(6000, 3);
  });

  it('estimates filament by colour', () => {
    const e = estimate([box(10, 10, 10), box(10, 10, 20, [9, 9, 9])]);
    expect(e.byColour).toHaveLength(2);
    expect(e.byColour[0]!.color).toEqual([9, 9, 9]);
    // 3000 mm³ × 60 % × 1.24 g/cm³
    expect(e.grams).toBeCloseTo(2.232, 2);
    expect(formatEstimate(e)).toMatch(/^about 2\.2 g · 0\.\d m · \d+ min$/);
  });
});
