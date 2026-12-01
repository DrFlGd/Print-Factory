import { defaults, partBounds, printerOf, PRINTER_INPUT } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build, offsets, signed } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, inputs);
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');

describe('swatch', () => {
  it('builds a card of the given size', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    const b = partBounds(r.parts);
    expect([b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]].map((v) => Math.round(v * 100) / 100)).toEqual([80, 40, 3]);
  });
  it('raises the words as a second part', async () => {
    const r = await run({ textStyle: 'raised' });
    expect(r.parts.map((p) => p.name)).toEqual(['Card', 'Words']);
  });
  it('leaves off windows that would be as thick as the card', async () => {
    const r = await run({ steps: 10, stepHeight: 0.3, thickness: 2 });
    expect(warnings(r).length).toBeGreaterThan(0);
  });
});

describe('fit test', () => {
  it('prints offsets with true minus signs', () => {
    expect(offsets({ fitStart: -0.1, fitStep: 0.1, fitCount: 5 }).map(signed)).toEqual(['−0.1', '0', '+0.1', '+0.2', '+0.3']);
  });
  it('makes a card and a peg, whatever the fit offset in Settings', async () => {
    const plain = await run({ product: 'fit' });
    const offset = await run({ product: 'fit' }, { [PRINTER_INPUT]: { ...printerOf(undefined), fitOffset: 0.3 } });
    expect(plain.parts.map((p) => p.name)).toEqual(['Card', 'Peg']);
    expect(warnings(plain)).toEqual([]);
    expect(offset.parts[0]!.positions.length).toBe(plain.parts[0]!.positions.length);
    expect((plain.diagnostics ?? []).some((d) => d.message.includes('⌀10.2, ⌀10.4, ⌀10.6, ⌀10.8, ⌀11'))).toBe(true);
  });
});

describe('window labels', () => {
  it('keeps one decimal at least', async () => {
    const { thickness } = await import('../src/build');
    expect([0.2, 1, 1.2, 0.12, 0.6000000001].map(thickness)).toEqual(['0.2', '1.0', '1.2', '0.12', '0.6']);
  });
});
