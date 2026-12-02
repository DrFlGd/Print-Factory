import { defaults, partBounds, printable } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { createContext, loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build, dims, FACES, firstClick, pieceOf, pipLayout, placeOf } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, {});
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const named = (r: BuildResult, re: RegExp) => printable(r.parts).filter((p) => re.test(p.name));

/** The six bare pieces in place, pushed out from the centre by `push` mm. */
async function assembled(size: number, snap: boolean, push = 0, holes = true) {
  const wasm = await loadManifold();
  const p = { ...base, size, snap };
  const ctx = createContext(wasm, p, {});
  const d = dims(p);
  const piece = pieceOf(ctx, d, 0.12, snap, holes);
  return { d, ctx, placed: FACES.map((f) => piece.transform(placeOf(f, push) as never)) };
}
const worstOverlap = (placed: { intersect(o: unknown): { volume(): number } }[]) => {
  let worst = 0;
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) worst = Math.max(worst, placed[i]!.intersect(placed[j]!).volume());
  return worst;
};

describe('snap dice', () => {
  it('lays out six faces, face down, each one object', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    const groups = new Set(printable(r.parts).map((p) => p.group));
    expect([...groups]).toEqual(['face-1', 'face-2', 'face-3', 'face-4', 'face-5', 'face-6']);
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const b = partBounds(printable(r.parts).filter((p) => p.group === `face-${n}`));
      expect(b.min[2]).toBeCloseTo(0, 3);
      expect(b.max[0] - b.min[0]).toBeLessThanOrEqual(25 + 1e-3);
      expect(b.max[1] - b.min[1]).toBeLessThanOrEqual(25 + 1e-3);
    }
    // Pips: 1 + 2 + … + 6 of them, in the ink colour.
    expect(named(r, /pips$/)).toHaveLength(6);
  });

  it('puts opposite faces on opposite sides, adding up to seven', () => {
    for (const f of FACES) {
      const o = FACES.find((g) => g.normal.every((c, i) => c === -f.normal[i]!))!;
      expect(f.value + o.value).toBe(7);
    }
    expect(pipLayout(6, 5)).toHaveLength(6);
  });

  for (const size of [16, 25, 50])
    it(`closes without the pieces overlapping at ${size} mm`, async () => {
      for (const snap of [false, true]) {
        const { placed } = await assembled(size, snap);
        expect(worstOverlap(placed)).toBeLessThan(1e-3);
        for (const m of placed) expect(m.decompose()).toHaveLength(1);
      }
    });

  it('sends every pin into its neighbour', async () => {
    // Against solid neighbours (no holes) the pins collide; the holes make room for them.
    const { placed } = await assembled(25, false);
    const { placed: solid } = await assembled(25, false, 0, false);
    let total = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j) total += placed[i]!.intersect(solid[j]!).volume();
    const d = dims({ size: 25, edges: 'round' });
    // Twelve pins, each mostly in its neighbour.
    expect(total).toBeGreaterThan(12 * Math.PI * d.rPin ** 2 * d.pin * 0.7);
  });

  it('clicks at the first stop and again when shut', async () => {
    const d = dims({ size: 25, edges: 'round' });
    // Pushing each face out by s/√2 parts every joint by s along the pins.
    const at = async (s: number) => worstOverlap((await assembled(25, true, s / Math.SQRT2)).placed);
    expect(await at(firstClick(d))).toBeLessThan(1e-3);
    expect(await at(firstClick(d) / 2)).toBeGreaterThan(1e-3);
  });

  it('shows numbers, words, outlines and engraving', async () => {
    const numbers = await run({ style: 'numbers' });
    expect(warnings(numbers)).toEqual([]);
    expect(named(numbers, /design$/)).toHaveLength(6);
    const outlined = await run({ style: 'numbers', outline: true });
    expect(named(outlined, /outline$/)).toHaveLength(6);
    const words = await run({ style: 'custom', labels: 'YES\nNO\n\nMAYBE' });
    expect(named(words, /design$/)).toHaveLength(3);
    const engraved = await run({ style: 'numbers', finish: 'engraved', disc: 'none' });
    expect(named(engraved, /design|disc/)).toHaveLength(0);
    expect(printable(engraved.parts)).toHaveLength(6);
  });

  it('gives every face its own colour when asked', async () => {
    const r = await run({ colourMode: 'each' });
    const discs = named(r, /disc$/).map((p) => p.color.join(','));
    expect(new Set(discs).size).toBe(6);
  });

  it('fits big pips by shrinking them, with a warning', async () => {
    const r = await run({ pipSize: 24, discSize: 50 });
    expect(warnings(r).map((w) => w.param)).toContainEqual(['pipSize', 'discSize']);
  });

  it('builds every pip shape and background', async () => {
    for (const pipShape of ['round', 'square', 'diamond', 'heart', 'star'] as const)
      for (const disc of ['circle', 'square', 'none'] as const) expect(named(await run({ pipShape, disc }), /pips$/)).toHaveLength(6);
  });
});
