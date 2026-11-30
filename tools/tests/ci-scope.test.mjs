import { describe, expect, it } from 'vitest';
import { classifyPaths } from '../ci-scope.mjs';

describe('CI change-aware scope', () => {
  it('targets only modified generator modules', () => {
    expect(classifyPaths([
      'modules/coin-chip/src/build.ts',
      'modules/coin-chip/presets.json',
      'generator-library.json',
      'apps/hub/src/registry.generated.ts',
      'package.json',
    ], process.cwd(), true)).toEqual({ mode: 'modules', modules: ['coin-chip'] });
  });
  it('validates all modules for shared geometry or export engine changes', () => {
    expect(classifyPaths([
      'modules/coin-chip/src/build.ts', 'engines/manifold/src/index.ts',
    ])).toEqual({ mode: 'full', modules: ['coin-chip'] });
  });
  it('validates all modules for CI workflow and test infrastructure changes', () => {
    expect(classifyPaths(['.github/workflows/ci.yml', 'tools/browser-check.mjs']))
      .toEqual({ mode: 'full', modules: [] });
  });
  it('does not rerun exports for pure version metadata changes', () => {
    expect(classifyPaths(['package.json'], process.cwd(), true))
      .toEqual({ mode: 'none', modules: [] });
  });
  it('runs full checks when root dependencies change', () => {
    expect(classifyPaths(['package.json'], process.cwd(), false))
      .toEqual({ mode: 'full', modules: [] });
  });
  it('does not skip validation when a module has been removed', () => {
    expect(classifyPaths(['modules/deleted-module/src/build.ts']))
      .toEqual({ mode: 'full', modules: [] });
  });
});
