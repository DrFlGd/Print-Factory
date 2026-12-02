import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { bandStarts, build, toner } from '../src/build';
import { photoFromRgba } from '../src/photo';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, detail: 'draft', ...over }, inputs);
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');

describe('tone', () => {
  it('maps black to 0 and white to 1, or the reverse', () => {
    const t = toner({ gamma: 1, contrast: 1, invert: false });
    expect(t(0)).toBe(0);
    expect(t(255)).toBe(1);
    expect(toner({ gamma: 1, contrast: 1, invert: true })(0)).toBe(1);
  });
  it('starts each colour on a whole layer, above the last', () => {
    expect(bandStarts({ base: 0.8, relief: 2.4, colours: 3, start2: 30, start3: 65, start4: 85 }, 0.2)).toEqual([0, 1.6, 2.4]);
    expect(bandStarts({ base: 0.8, relief: 2.4, colours: 3, start2: 30, start3: 31, start4: 85 }, 0.2)).toEqual([0, 1.6, 1.8]);
  });
});

describe('layer art', () => {
  it('cuts the sample into three colour slabs', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Colour 1', 'Colour 2', 'Colour 3']);
    const b = partBounds(r.parts);
    expect(b.max[0] - b.min[0]).toBeCloseTo(120, 1);
    expect(b.max[2]).toBeLessThanOrEqual(3.2 + 1e-3);
    const second = partBounds([r.parts[1]!]);
    expect(second.min[2]).toBeCloseTo(1.6, 3);
  });
  it('follows a photo: a white half stands tall, a black half stays at the base', async () => {
    const w = 40;
    const h = 20;
    const rgba = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) rgba.set(i < w / 2 ? [0, 0, 0, 255] : [255, 255, 255, 255], (j * w + i) * 4);
    const r = await run({ colours: 2, width: 80 }, { photo: photoFromRgba('half.png', w, h, rgba) });
    const b = partBounds(r.parts);
    expect(b.max[1] - b.min[1]).toBeCloseTo(40, 1);
    const top = partBounds([r.parts[1]!]);
    expect(top.min[0]).toBeGreaterThan(-5);
  });
  it('raises a frame', async () => {
    const r = await run({ frame: 4, colours: 2 });
    const top = partBounds([r.parts[1]!]);
    expect(top.min[0]).toBeCloseTo(-60, 1);
  });
});
