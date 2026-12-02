import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { circle, rect } from '@pf/shapes';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params, SuncatcherImage } from '../src/build';
import { build, harlequinPanes, outlineSize, rosePanes } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, inputs);
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const height = (r: BuildResult, name: string) => {
  const b = partBounds([r.parts.find((p) => p.name === name)!]);
  return Math.round((b.max[2] - b.min[2]) * 100) / 100;
};

describe('patterns', () => {
  it('fills a rose with a centre and its rings', () => {
    const panes = rosePanes({ rings: 2, petals: 8 }, 50);
    expect(panes[0]!.colour).toBe(2);
    expect(panes.length).toBeGreaterThanOrEqual(1 + 8 + 8);
  });
  it('covers the panel with diamonds', () => {
    expect(harlequinPanes(4, 80, 100).length).toBeGreaterThan(4 * 6);
  });
  it('sizes outlines by their longer side', () => {
    expect(outlineSize({ outline: 'arch', size: 140, aspect: 2 })).toEqual({ w: 70, h: 140 });
    expect(outlineSize({ outline: 'rectangle', size: 100, aspect: 0.5 })).toEqual({ w: 100, h: 50 });
  });
});

describe('suncatchers', () => {
  it('builds lead and three glass colours, four filaments in all', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Lead', 'Glass 1', 'Glass 2', 'Glass 3']);
    expect(height(r, 'Lead')).toBe(2);
    expect(height(r, 'Glass 1')).toBe(0.6);
  });
  it('makes a clear floor or open cells', async () => {
    expect((await run({ glass: 'floor' })).parts.map((p) => p.name)).toEqual(['Lead', 'Clear floor']);
    expect((await run({ glass: 'open' })).parts.map((p) => p.name)).toEqual(['Lead']);
  });
  it('builds every outline', async () => {
    for (const outline of ['circle', 'arch', 'rectangle'] as const) expect(warnings(await run({ outline, source: 'harlequin' }))).toEqual([]);
  });
  it('traces a picture into panes, with background glass round it', async () => {
    const image: SuncatcherImage = {
      width: 100,
      height: 100,
      silhouette: [circle(45, 64).map((v) => v + 50)],
      regions: [
        { index: 0, color: [255, 0, 0], contours: [rect(40, 80).map((v, i) => v + (i % 2 ? 50 : 30))] },
        { index: 1, color: [0, 0, 255], contours: [rect(40, 80).map((v, i) => v + (i % 2 ? 50 : 70))] },
      ],
    };
    const r = await run({ source: 'picture' }, { image });
    expect(warnings(r)).toEqual([]);
    expect(r.parts.length).toBe(4);
    const own = await run({ source: 'picture', outline: 'picture' }, { image });
    expect(own.parts.length).toBe(3);
  });
  it('stands in a rose until a picture is chosen', async () => {
    const r = await run({ source: 'picture' });
    expect(warnings(r)).toHaveLength(1);
    expect(r.parts.length).toBeGreaterThan(1);
  });
});
