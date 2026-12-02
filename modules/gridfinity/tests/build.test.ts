import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build, cells, clipBelow, LIP_HEIGHT, plateSize, splitCells } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, inputs);
const errors = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const size = (r: BuildResult) => {
  const b = partBounds(r.parts);
  return [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]].map((v) => Math.round(v * 100) / 100);
};

describe('helpers', () => {
  it('centres the squares', () => {
    expect(cells(2, 1)).toEqual([
      [-21, 0],
      [21, 0],
    ]);
  });
  it('clips a profile at a height', () => {
    expect(clipBelow([[0, 2], [2, 0]], 1)).toEqual([[1, 1], [2, 0]]);
  });
  it('splits along the grid to fit the bed', () => {
    expect(splitCells(9, 0, 256)).toEqual([4, 5]);
    expect(splitCells(6, 0, 256)).toEqual([6]);
    expect(splitCells(5, 20, 220)).toEqual([2, 3]);
  });
  it('fits a drawer', () => {
    const s = plateSize({ sizeBy: 'drawer', gridX: 1, gridY: 1, drawerWidth: 400, drawerDepth: 300 });
    expect([s.gx, s.gy, s.w, s.d]).toEqual([9, 7, 399.5, 299.5]);
  });
});

describe('bins', () => {
  it('is 0.5 mm smaller than its squares and 7 mm a unit plus the lip', async () => {
    const r = await run();
    expect(errors(r)).toEqual([]);
    expect(size(r)).toEqual([83.5, 41.5, 21 + LIP_HEIGHT]);
  });
  it('leaves off the lip', async () => {
    expect(size(await run({ lip: false, heightUnits: 4 }))[2]).toBe(28);
  });
  it('builds compartments, scoops, shelves and inlaid names', async () => {
    const r = await run({ gridX: 3, gridY: 2, divX: 3, divY: 2, scoop: true, labelTab: true, labelText: 'M2\nM3\nM4', labelStyle: 'inlay' });
    expect(errors(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Bin', 'Names']);
  });
  it('builds the shortest bin with every hole', async () => {
    const r = await run({ heightUnits: 1, holes: 'both' });
    expect(r.parts).toHaveLength(1);
  });
});

describe('baseplates', () => {
  it('is 42 mm a square', async () => {
    const r = await run({ product: 'baseplate', gridX: 3, gridY: 2 });
    expect(size(r)).toEqual([126, 84, 4.65]);
  });
  it('splits a drawer-sized plate to fit the bed', async () => {
    const r = await run({ product: 'baseplate', sizeBy: 'drawer', plateStyle: 'magnets' });
    expect(r.parts.length).toBe(4);
    for (const p of r.parts) {
      const b = partBounds([p]);
      expect(b.max[0] - b.min[0]).toBeLessThanOrEqual(256);
      expect(b.max[1] - b.min[1]).toBeLessThanOrEqual(256);
    }
  });
});
