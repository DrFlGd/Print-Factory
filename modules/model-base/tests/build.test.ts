import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build, fitSize } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, {});
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const boxOf = (r: BuildResult, name: string) => partBounds([r.parts.find((p) => p.name === name)!]);

describe('fitting', () => {
  it('rounds a circle on the farthest point', () => {
    expect(fitSize('circle', [[3, 4], [-1, 0]], 2)).toEqual({ a: 7, b: 7 });
  });
  it('puts an ellipse round a box of points', () => {
    const { a, b } = fitSize('oval', [[10, 5], [-10, -5]], 0);
    expect(Math.hypot(10 / a, 5 / b)).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe('display bases', () => {
  it('stands the sample pawn on a base that fits it', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Base', 'Model']);
    const b = boxOf(r, 'Base');
    const m = boxOf(r, 'Model');
    expect(m.min[2]).toBeCloseTo(6, 3);
    expect(b.max[0] - b.min[0]).toBeCloseTo(22 + 2 * (5 + 1.5), 0);
  });
  it('makes room for a name', async () => {
    const r = await run({ text: 'Champion', shape: 'oval' });
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Base', 'Name', 'Model']);
  });
  it('prints the model apart with a socket', async () => {
    const r = await run({ place: 'separate' });
    const b = boxOf(r, 'Base');
    const m = boxOf(r, 'Model');
    expect(m.min[2]).toBeCloseTo(0, 3);
    expect(m.min[0]).toBeGreaterThan(b.max[0]);
  });
  it('keeps a set size and warns when the model runs off', async () => {
    const r = await run({ sizeBy: 'fixed', width: 15, magnets: 3 });
    const b = boxOf(r, 'Base');
    expect(b.max[0] - b.min[0]).toBeCloseTo(15, 1);
    expect(warnings(r).length).toBeGreaterThan(0);
  });
  it('builds every shape and edge', async () => {
    for (const shape of ['circle', 'oval', 'square', 'hexagon'] as const)
      for (const edge of ['square', 'chamfer', 'round', 'stepped'] as const) expect((await run({ shape, edge })).parts).toHaveLength(2);
  });
});
