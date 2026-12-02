import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build, FACE, HEAD_ONLY } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, {});
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const boxOf = (r: BuildResult, name: string) => partBounds([r.parts.find((p) => p.name === name)!]);
const volume = async (r: BuildResult, name: string) => {
  const wasm = await loadManifold();
  const part = r.parts.find((p) => p.name === name)!;
  const mesh = new wasm.Mesh({ numProp: 3, vertProperties: part.positions, triVerts: part.indices });
  mesh.merge();
  return wasm.Manifold.ofMesh(mesh).volume();
};

describe('wax seals', () => {
  it('stands a 25 mm face on a turned handle', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Handle', 'Face']);
    const face = boxOf(r, 'Face');
    expect(face.max[0] - face.min[0]).toBeCloseTo(25, 1);
    expect(face.max[2] - face.min[2]).toBeCloseTo(FACE, 2);
    expect(boxOf(r, 'Handle').max[2]).toBeCloseTo(face.min[2], 2);
  });
  it('cuts the design in, or raises it', async () => {
    const cut = await run();
    const raised = await run({ relief: 'raised' });
    const plain = await run({ letters: '', border: 'none' });
    expect(await volume(cut, 'Face')).toBeLessThan(await volume(plain, 'Face'));
    expect(await volume(raised, 'Face')).toBeGreaterThan(await volume(plain, 'Face'));
  });
  it('mirrors the design', async () => {
    // An F's stem is on its left; on the face it is on the right.
    const r = await run({ letters: 'F', border: 'none', relief: 'raised', handle: 'none' });
    const wasm = await loadManifold();
    const face = r.parts[0]!;
    const mesh = new wasm.Mesh({ numProp: 3, vertProperties: face.positions, triVerts: face.indices });
    mesh.merge();
    const letter = wasm.Manifold.ofMesh(mesh).trimByPlane([0, 0, 1], HEAD_ONLY + 0.1);
    expect(letter.trimByPlane([1, 0, 0], 0).volume()).toBeGreaterThan(letter.trimByPlane([-1, 0, 0], 0).volume());
  });
  it('makes a head with a dowel hole', async () => {
    const r = await run({ handle: 'none' });
    expect(r.parts.map((p) => p.name)).toEqual(['Face']);
    expect(boxOf(r, 'Face').min[2]).toBeCloseTo(0, 3);
  });
});

describe('stamps', () => {
  it('builds a rectangular stamp with words on a knob', async () => {
    const r = await run({ product: 'stamp', design: 'words', relief: 'raised', handle: 'knob', font: 'montserrat-700' });
    expect(warnings(r)).toEqual([]);
    const face = boxOf(r, 'Face');
    expect(face.max[0] - face.min[0]).toBeCloseTo(50, 1);
    expect(face.max[1] - face.min[1]).toBeCloseTo(25, 1);
  });
  it('builds every border and design', async () => {
    for (const border of ['none', 'ring', 'double', 'dots'] as const)
      for (const design of ['monogram', 'symbol', 'words'] as const) expect((await run({ border, design })).parts).toHaveLength(2);
  });
});
