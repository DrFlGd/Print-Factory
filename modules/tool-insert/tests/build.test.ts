import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { rect, translate } from '@pf/shapes';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params, ToolPhoto } from '../src/build';
import { build, TOP_LAYER } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, inputs);
const errors = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level === 'error');
const size = (r: BuildResult) => {
  const b = partBounds(r.parts);
  return [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]].map((v) => Math.round(v * 10) / 10);
};
/** A 400 px photo with two bars and a speck. */
const photo: ToolPhoto = {
  width: 400,
  height: 300,
  silhouette: [...translate([rect(200, 20)], 200, 200), ...translate([rect(300, 30)], 200, 100), ...translate([rect(3, 3)], 50, 50)],
};

describe('tool inserts', () => {
  it('stands in sample tools without a photo', async () => {
    const r = await run();
    expect(errors(r)).toEqual([]);
    expect(r.summary).toContain('3 tools');
  });
  it('scales by the photo width and leaves out specks', async () => {
    const r = await run({ photoWidth: 200, smoothing: 0, margin: 10, clearance: 1 }, { image: photo });
    expect(r.summary).toContain('2 tools');
    // The wide bar is 300 px = 150 mm, plus clearance and margins.
    expect(size(r)[0]).toBeCloseTo(150 + 2 + 20, 0);
    expect(size(r)[2]).toBe(14);
  });
  it('scales by the width of the tools', async () => {
    const r = await run({ scaleBy: 'tools', toolsWidth: 300, smoothing: 0, margin: 10, clearance: 1, minTool: 0 }, { image: { ...photo, silhouette: photo.silhouette.slice(0, 2) } });
    expect(size(r)[0]).toBeCloseTo(300 + 2 + 20, 0);
  });
  it('splits off a contrasting top', async () => {
    const r = await run({ topLayer: true });
    expect(r.parts.map((p) => p.name)).toEqual(['Insert', 'Top']);
    const top = partBounds([r.parts[1]!]);
    expect(top.max[2] - top.min[2]).toBeCloseTo(TOP_LAYER, 3);
  });
  it('says when the tools do not fit the drawer', async () => {
    expect(errors(await run({ sizeBy: 'fixed', insertWidth: 100, insertDepth: 100 }))).toHaveLength(1);
  });
});

describe('notches', () => {
  it('sit halfway along a pocket', async () => {
    const { notchSpots } = await import('../src/build');
    expect(notchSpots([[0, 0, 100, 0, 100, 10, 0, 10]])).toEqual([
      [50, 10],
      [50, 0],
    ]);
  });
});
