import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema, Part } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build } from '../src/build';
import { dims } from '../src/dims';
import { PROFILES } from '../src/profile';
import { TEXTURES } from '../src/texture';

const base = defaults(params as ParamSchema) as unknown as Params;
const quick: Partial<Params> = { photo: 'mini', quality: 'draft', texture: 'none', preview: 'none' };
const run = async (over: Partial<Params> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over });
const errors = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level === 'error');
const printed = (r: BuildResult) => r.parts.filter((p) => p.role !== 'preview');

async function solid(part: Part) {
  const wasm = await loadManifold();
  const mesh = new wasm.Mesh({ numProp: 3, vertProperties: part.positions, triVerts: part.indices });
  mesh.merge();
  const m = wasm.Manifold.ofMesh(mesh);
  expect(m.status()).toBe('NoError');
  return m;
}

describe('frame kit', () => {
  it('builds the default: four pieces, back, tabs and stand, all on the bed', async () => {
    const r = await run();
    expect(errors(r)).toEqual([]);
    const groups = new Set(printed(r).map((p) => p.group));
    for (const g of ['Top', 'Right', 'Bottom', 'Left', 'Back plate', 'Kickstand', 'Retainer tabs']) expect(groups).toContain(g);
    for (const p of printed(r)) expect(partBounds([p]).min[2]).toBeCloseTo(0, 2);
    expect((r.meta as { peg: unknown }).peg).not.toBeNull();
  });

  it('fits the picture: rabbet opening round it, sight opening inside it, stack inside the rabbet', () => {
    for (const over of [{}, { mat: true }, { glazing: '2' }, { photo: 'a4', orientation: 'landscape' }] as Partial<Params>[]) {
      const p = { ...base, ...over };
      const d = dims(p);
      const inner = d.matOuter ?? d.art;
      expect(d.open[0]).toBeGreaterThan(inner[0]);
      expect(d.open[1]).toBeGreaterThan(inner[1]);
      expect(d.sight[0]).toBeLessThan(inner[0]);
      expect(d.sight[1]).toBeLessThan(inner[1]);
      expect(d.z.photo[0]).toBeGreaterThan(0);
      expect(d.H - d.rd).toBeGreaterThanOrEqual(1.6 + d.surface - 1e-6);
    }
  });

  it('assembles without the pieces overlapping', async () => {
    const r = await run({ ...quick, preview: 'standing', stand: 'none', backing: false });
    const piece = (n: string) => r.parts.find((p) => p.role === 'preview' && p.name === `${n} (assembled)`)!;
    const top = await solid(piece('Top'));
    const left = await solid(piece('Left'));
    const right = await solid(piece('Right'));
    const bottom = await solid(piece('Bottom'));
    for (const [a, b] of [[top, left], [top, right], [bottom, left], [bottom, right]] as const) expect(a.intersect(b).volume()).toBeLessThan(0.5);
  });

  it.each(PROFILES.map((p) => p.id))('gives the %s profile corner pegs', async (profile) => {
    const r = await run({ ...quick, profile });
    expect(errors(r)).toEqual([]);
    expect((r.meta as { peg: unknown }).peg).not.toBeNull();
  });

  it.each(TEXTURES.map((t) => t.id))('builds the %s texture', async (texture) => {
    const r = await run({ ...quick, texture, backing: false, stand: 'none' });
    expect(errors(r)).toEqual([]);
    const top = printed(r).find((p) => p.name === 'Top piece')!;
    expect((await solid(top)).volume()).toBeGreaterThan(0);
  });

  it('prints separate inlays flat, beside pieces with pockets', async () => {
    const r = await run({ ...quick, text1: 'ANNA', artStyle: 'separate', art1: 'tabler:heart', art1Place: 'top' });
    expect(errors(r)).toEqual([]);
    const inlays = printed(r).filter((p) => p.group?.endsWith('inlay'));
    expect(inlays.length).toBe(2);
    const d = dims({ ...base, ...quick });
    for (const p of inlays) {
      const b = partBounds([p]);
      expect(b.min[2]).toBeCloseTo(0, 2);
      // From the pocket floor (under the face's lowest point) to the raised top: no deeper.
      expect(b.max[2]).toBeLessThan(d.relief + base.artDepth + base.artRaise + 0.5);
    }
  });

  it('lays colour inlays into the pieces as their own parts', async () => {
    const r = await run({ ...quick, text1: 'HOME', artStyle: 'inlay', pattern: 'dots', patternStyle: 'color' });
    const names = printed(r).map((p) => p.name.toLowerCase());
    expect(names.some((n) => n.includes('text 1'))).toBe(true);
    expect(names.some((n) => n.includes('pattern'))).toBe(true);
  });

  it('stands the kickstand on the table', async () => {
    const r = await run({ ...quick, preview: 'standing' });
    const shown = r.parts.filter((p) => p.role === 'preview');
    const floor = partBounds(shown).min[2];
    const stand = partBounds(shown.filter((p) => p.name === 'Kickstand (assembled)')).min[2];
    const frame = partBounds(shown.filter((p) => p.name === 'Bottom (assembled)')).min[2];
    expect(stand).toBeCloseTo(floor, 1);
    expect(frame).toBeCloseTo(floor, 1);
  });
});
