import { describe, expect, it } from 'vitest';
import type { Part } from '@pf/core';
import { buildThreeMF, buildZip, readMadeWith } from '../src';

const tri: Part = { name: 'Body', positions: new Float32Array([0, 0, 0, 10, 0, 0, 0, 10, 0, 0, 0, 10]), indices: new Uint32Array([0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2]), color: [200, 50, 50] };

describe('reading a design back', () => {
  it('finds the module and settings in a 3MF', () => {
    const bytes = buildThreeMF([tri], { title: 'Coin', generator: 'coin-chip@2.1.0', description: 'settings=eJyrVkosLcnPTSxJTVGyUkpJTcvMS1WqBQBfMwgB' });
    expect(readMadeWith(bytes)).toEqual({ module: 'coin-chip', settings: 'eJyrVkosLcnPTSxJTVGyUkpJTcvMS1WqBQBfMwgB' });
  });

  it('finds the project in an Everything zip', () => {
    const project = JSON.stringify({ module: 'magnet', values: {} });
    expect(readMadeWith(buildZip({ 'magnet.project.json': project, 'magnet.stl': 'solid' }))).toEqual({ module: 'magnet', project });
  });

  it('ignores other files', () => {
    expect(readMadeWith(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(readMadeWith(buildThreeMF([tri], { title: 'Other' }))).toBeNull();
  });
});
