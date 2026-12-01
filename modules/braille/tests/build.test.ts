import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import { toBraille, toUnicode } from '../src/braille';
import type { Params } from '../src/build';
import { BRAILLE_GAP, brailleSize, build, dotCentres } from '../src/build';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, {});
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const ueb = (s: string, caps?: 'none' | 'first' | 'all') => toUnicode(toBraille(s, caps).lines);

describe('uncontracted braille', () => {
  it('spells letters', () => {
    expect(ueb('braille')).toBe('⠃⠗⠁⠊⠇⠇⠑');
    expect(ueb('meeting room')).toBe('⠍⠑⠑⠞⠊⠝⠛⠀⠗⠕⠕⠍');
  });
  it('writes numbers with the number sign and a decimal point', () => {
    expect(ueb('Room 2.14')).toBe('⠗⠕⠕⠍⠀⠼⠃⠲⠁⠙');
    expect(ueb('12')).toBe('⠼⠁⠃');
  });
  it('marks a letter a–j after a number', () => {
    expect(ueb('4b')).toBe('⠼⠙⠰⠃');
    expect(ueb('4x')).toBe('⠼⠙⠭');
  });
  it('marks capitals as asked', () => {
    expect(ueb('Anna Smith', 'first')).toBe('⠠⠁⠝⠝⠁⠀⠠⠎⠍⠊⠞⠓');
    expect(ueb('EXIT now', 'all')).toBe('⠠⠠⠑⠭⠊⠞⠀⠝⠕⠺');
    expect(ueb('EXIT')).toBe('⠑⠭⠊⠞');
  });
  it('drops accents and reports what it cannot write', () => {
    const t = toBraille('café ☕');
    expect(toUnicode(t.lines)).toBe('⠉⠁⠋⠑⠀');
    expect(t.missing).toEqual(['☕']);
  });
});

describe('layout', () => {
  const sizes = { dotSpacing: 2.5, cellSpacing: 6.2, lineSpacing: 10, dotDiameter: 1.5 };
  it('places dots on the standard grid', () => {
    expect(dotCentres([['123456']], sizes)).toEqual([
      [0, 0],
      [0, -2.5],
      [0, -5],
      [2.5, 0],
      [2.5, -2.5],
      [2.5, -5],
    ]);
    expect(dotCentres([['1', '1']], sizes)[1]).toEqual([6.2, 0]);
  });
  it('measures a block of braille', () => {
    const s = brailleSize([['1', '1', '1']], sizes);
    expect(s.w).toBeCloseTo(2 * 6.2 + 2.5 + 1.5);
    expect(s.h).toBeCloseTo(5 + 1.5);
  });
});

describe('signs', () => {
  it('builds a plate with raised letters and dots', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Plate', 'Letters and dots']);
    const top = partBounds([r.parts[1]!]);
    expect(top.max[2]).toBeCloseTo(3.8, 1);
    expect(top.min[2]).toBeGreaterThan(2.9);
  });
  it('keeps the braille clear of the letters', async () => {
    const r = await run({ text: 'Exit' });
    expect(r.summary).toBeTruthy();
    expect(BRAILLE_GAP).toBeGreaterThanOrEqual(9.5);
  });
  it('builds a braille label with a hole', async () => {
    const r = await run({ product: 'label', text: 'Sugar', mount: 'hang', margin: 4 });
    expect(r.parts.map((p) => p.name)).toEqual(['Label', 'Dots']);
    const b = partBounds([r.parts[1]!]);
    expect(b.max[2] - b.min[2]).toBeCloseTo(0.7, 2);
  });
  it('builds every fixing and a pictogram', async () => {
    for (const mount of ['none', 'screws', 'hang'] as const) expect((await run({ mount, symbol: 'tabler:accessible' })).parts).toHaveLength(2);
  });
});
