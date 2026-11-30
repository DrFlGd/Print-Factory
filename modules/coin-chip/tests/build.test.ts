import type { ParamSchema } from '@pf/core';
import { defaults, partBounds } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import presets from '../presets.json';
import { build } from '../src/build';
import type { Params, PreparedArt } from '../src/types';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (values: Partial<Params> = {}, inputs: Record<string, unknown> = {}) =>
  runBuild(await loadManifold(), build, { ...base, ...values }, inputs);

describe('Coins & Poker Chips', () => {
  it('ships the exact All In starter and useful other decision/coin presets', () => {
    expect(base.aText).toBe('ARE YOU\nALL IN?');
    expect(base.aSource).toBe('text');
    expect(base.bSymbol).toBe('coin:thumb-up');
    expect(base.surface).toBe('inlay');
    expect(base.edgeInsertMode).toBe('through');
    expect(presets.find(p => p.id === 'all-in')?.values.edgeInsertMode).toBe('through');
    expect(presets.map(p => p.id)).toEqual(expect.arrayContaining([
      'all-in', 'challenge', 'heads-tails', 'yes-no', 'thumbs', 'coffee',
      'drink', 'winner', 'flip', 'two-halves',
    ]));
  });

  it('makes a true multibody two-sided chip with different front/back inserts', async () => {
    const r = await run();
    expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
    expect(r.parts.find(p => p.name === 'Coin core')).toBeDefined();
    expect(r.parts.some(p => p.name.startsWith('Front lettering'))).toBe(true);
    expect(r.parts.some(p => p.name.startsWith('Back icon'))).toBe(true);
    const starterInserts = r.parts.filter(p => p.name.startsWith('continuous casino edge insert'));
    expect(starterInserts).toHaveLength(base.spotCount);
    expect(r.parts.some(p => /barrel row/.test(p.name))).toBe(false);
    for (const insert of starterInserts) {
      const b = partBounds([insert]);
      expect(b.min[2]).toBeCloseTo(0, 2);
      expect(b.max[2]).toBeCloseTo(base.thickness, 2);
    }
    expect(new Set(r.parts.map(p => p.color.join(','))).size).toBeGreaterThanOrEqual(2);
    expect(r.parts.every(p => p.group === 'coin')).toBe(true);
    const b = partBounds(r.parts);
    expect(b.min[2]).toBeCloseTo(0, 2);
    expect(b.max[2]).toBeCloseTo(base.thickness, 2);
  }, 60000);

  it('keeps each face independent and places colored inserts on opposite Z surfaces', async () => {
    const r = await run({ border: 'none', edgeStripe: 'none',
      aSource: 'text', aText: 'FRONT', bSource: 'text', bText: 'BACK',
      aTextColor: [210, 45, 45], bTextColor: [38, 90, 210] });
    const front = r.parts.find(x => x.name.startsWith('Front lettering'));
    const back = r.parts.find(x => x.name.startsWith('Back lettering'));
    expect(front).toBeDefined();
    expect(back).toBeDefined();
    const f = partBounds([front!]), b = partBounds([back!]);
    expect(f.max[2]).toBeCloseTo(base.thickness, 2);
    expect(b.min[2]).toBeCloseTo(0, 2);
    expect(f.min[2]).toBeGreaterThan(b.max[2]);
    expect(front!.color).toEqual([210, 45, 45]);
    expect(back!.color).toEqual([38, 90, 210]);
  }, 60000);

  it('imports independent SVGs and keeps their inlay colors', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><path d="M10 10 H70 V70 H10 Z"/></svg>';
    const r = await run({ aSource: 'svg', bSource: 'svg', border: 'none', edgeStripe: 'none' }, { aSvg: svg, bSvg: svg });
    expect(r.parts.some(p => /Front SVG/.test(p.name))).toBe(true);
    expect(r.parts.some(p => /Back SVG/.test(p.name))).toBe(true);
    expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
  }, 60000);

  it('preserves multicolor traced raster regions in the 3MF part list', async () => {
    const pic: PreparedArt = {
      width: 100, height: 100,
      silhouette: [[0, 0, 100, 0, 100, 100, 0, 100]],
      regions: [
        { index: 0, color: [255, 0, 0], contours: [[0, 0, 40, 0, 40, 40, 0, 40]] },
        { index: 1, color: [0, 255, 0], contours: [[50, 50, 90, 50, 90, 90, 50, 90]] },
      ],
    };
    const r = await run({ aSource: 'picture', aNativeColors: true, bSource: 'text', bText: 'OK', edgeStripe: 'none', border: 'none' }, { aImage: pic });
    expect(r.parts.some(x => x.color.join(',') === '255,0,0')).toBe(true);
    expect(r.parts.some(x => x.color.join(',') === '0,255,0')).toBe(true);
    expect(r.parts.some(x => x.name.startsWith('Back lettering'))).toBe(true);
  }, 60000);

  it('makes two face-up halves and an independent alignment connector', async () => {
    const r = await run({ separateFaces: true, border: 'single', edgeStripe: 'none' });
    expect(r.parts.find(x => x.name === 'Front half')).toBeDefined();
    expect(r.parts.find(x => x.name === 'Back half')).toBeDefined();
    expect(r.parts.find(x => x.name.startsWith('Alignment ring'))).toBeDefined();
    expect(r.parts.some(x => x.group === 'front-half')).toBe(true);
    expect(r.parts.some(x => x.group === 'back-half')).toBe(true);
    expect(r.parts.some(x => x.group === 'connector')).toBe(true);
    expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
  }, 60000);

  it('includes all eight reference-derived casino styles', () => {
    expect(presets.map(p => p.id)).toEqual(expect.arrayContaining([
      'classic-six', 'classic-eight', 'suit-ring', 'dice-ring',
      'blank-tournament', 'denomination-ring', 'apache-spot', 'minimal-clay',
    ]));
  });

  it('can independently adjust face spot count, corner size and dash count', async () => {
    const baseChip = await run({ barrelPattern: 'none', spotCount: 6, innerDashCount: 0,
      innerRingStyle: 'none', rimSymbolType: 'none', border: 'none', aText: '', bSource: 'text', bText: '' });
    const spots = await run({ barrelPattern: 'none', spotCount: 8, spotCornerRadius: 1.5,
      innerDashCount: 16, innerRingStyle: 'dashed', rimSymbolType: 'none', border: 'none', aText: '', bSource: 'text', bText: '' });
    const count = (r: typeof baseChip) => r.parts.reduce((n, part) => n + part.indices.length, 0);
    expect(count(spots)).toBeGreaterThan(count(baseChip));
    expect(spots.parts.some(p => p.name.includes('segmented inner ring'))).toBe(true);
    expect(spots.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
  }, 60000);

  it('creates a high-contrast suit ring and a pip dice ring as removable multicolor bodies', async () => {
    const front = await run({ aText: '', bSource: 'text', bText: '', rimSymbolType: 'suits',
      rimSymbolCount: 4, border: 'none', barrelPattern: 'none' });
    const dice = await run({ aText: '', bSource: 'text', bText: '', rimSymbolType: 'dice',
      rimSymbolCount: 6, border: 'none', barrelPattern: 'none' });
    expect(front.parts.some(p => p.name.includes('repeated suits motifs'))).toBe(true);
    expect(dice.parts.some(p => p.name.includes('repeated dice motifs'))).toBe(true);
    expect(front.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
    expect(dice.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
  }, 60000);

  it('supports Apache-style staggered barrel patches with a second filament color', async () => {
    const r = await run({ edgeInsertMode: 'surface', aSource: 'text', aText: '', bSource: 'text', bText: '',
      barrelPattern: 'apache', barrelPatternHeight: 2.8, barrelSegmentCount: 12,
      barrelPatternColor: [250, 250, 250], barrelAltColor: [211, 52, 67] });
    expect(r.parts.some(p => p.name.includes('barrel row'))).toBe(true);
    expect(r.parts.some(p => p.name.includes('barrel alternate row'))).toBe(true);
    expect(r.parts.some(p => p.color.join(',') === '211,52,67')).toBe(true);
  }, 60000);

  it('retains barrel patterns on both separately printable halves', async () => {
    const r = await run({ separateFaces: true, edgeInsertMode: 'surface', barrelPattern: 'segmented',
      barrelSegmentCount: 8, aSource: 'text', aText: '', bSource: 'text', bText: '' });
    expect(r.parts.some(p => p.group === 'front-half' && p.name.includes('barrel'))).toBe(true);
    expect(r.parts.some(p => p.group === 'back-half' && p.name.includes('barrel'))).toBe(true);
    expect(r.parts.some(p => p.group === 'connector')).toBe(true);
  }, 60000);

  it('makes every linked casino band span front, barrel and reverse as one insert', async () => {
    const p = { edgeInsertMode: 'through' as const, surface: 'inlay' as const,
      spotCount: 6, spotRotationOffset: 0, barrelPattern: 'classic' as const,
      border: 'none' as const, faceBandStyle: 'none' as const, innerRingStyle: 'none' as const,
      aSource: 'text' as const, aText: '', bSource: 'text' as const, bText: '' };
    const r = await run(p);
    const inserts = r.parts.filter(x => x.name.startsWith('continuous casino edge insert'));
    expect(inserts).toHaveLength(6);
    for (const insert of inserts) {
      const bounds = partBounds([insert]);
      expect(bounds.min[2]).toBeCloseTo(0, 2);
      expect(bounds.max[2]).toBeCloseTo(base.thickness, 2);
    }
    expect(r.parts.some(x => x.name.includes('barrel row'))).toBe(false);
    expect(r.parts.some(x => x.name.includes('casino face spots'))).toBe(false);
    expect(r.diagnostics?.filter(x => x.level === 'error')).toEqual([]);
  }, 60000);

  it('keeps matching continuous bands across two separately printed halves', async () => {
    const r = await run({ separateFaces: true, edgeInsertMode: 'through',
      spotCount: 8, barrelPattern: 'classic', border: 'none',
      aSource: 'text', aText: '', bSource: 'text', bText: '' });
    const front = r.parts.filter(x => x.group === 'front-half' && x.name.includes('continuous casino edge insert'));
    const back = r.parts.filter(x => x.group === 'back-half' && x.name.includes('continuous casino edge insert'));
    expect(front).toHaveLength(8);
    expect(back).toHaveLength(8);
    for (const item of [...front, ...back]) {
      const b = partBounds([item]);
      expect(b.min[2]).toBeCloseTo(0, 2);
      expect(b.max[2]).toBeCloseTo(base.thickness / 2, 2);
    }
    expect(r.diagnostics?.filter(x => x.level === 'error')).toEqual([]);
  }, 60000);

  it('preserves the old separated edge style when linked inserts are off', async () => {
    const r = await run({ edgeInsertMode: 'surface', spotCount: 6,
      barrelPattern: 'classic', aSource: 'text', aText: '', bSource: 'text', bText: '' });
    expect(r.parts.some(x => x.name.includes('barrel row'))).toBe(true);
    // Face regions can share colors and get merged under another decoration name.
    expect(r.parts.length).toBeGreaterThan(2);
    expect(r.parts.some(x => x.name.includes('continuous casino edge insert'))).toBe(false);
  }, 60000);

  it('builds engraved and raised styles as well as flush inlay', async () => {
    for (const surface of ['engrave', 'emboss', 'inlay'] as const) {
      const r = await run({ surface, aSource: 'text', aText: 'YES',
        bSource: 'text', bText: 'NO', border: 'none', edgeStripe: 'none' });
      if (surface === 'engrave') {
        expect(r.parts).toHaveLength(1);
      } else {
        // Extra casino spot/ring bodies now have their own filament colors.
        // Verify both face designs exist, not an obsolete fixed part count.
        expect(r.parts.length).toBeGreaterThanOrEqual(3);
        expect(r.parts.some(p => p.name.startsWith('Front lettering'))).toBe(true);
        expect(r.parts.some(p => p.name.startsWith('Back lettering'))).toBe(true);
      }
      expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
    }
  }, 60000);

  it('makes polygon and scalloped coins at the requested size', async () => {
    for (const shape of ['polygon', 'scalloped'] as const) {
      const r = await run({ style: 'token', shape, sides: 8, lobes: 12, diameter: 40 });
      const b = partBounds(r.parts);
      expect(b.max[0] - b.min[0]).toBeLessThanOrEqual(40.01);
      expect(b.max[0] - b.min[0]).toBeGreaterThan(36);
      expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
    }
  }, 60000);

  it('cuts reeds and notches into the edge and a groove round it', async () => {
    const plain = await run({ style: 'token', aText: '', bSource: 'text', bText: '' });
    const tris = (r: typeof plain) => r.parts.reduce((n, part) => n + part.indices.length, 0);
    for (const edgeTexture of ['reeded', 'notched', 'grooved'] as const) {
      const r = await run({ style: 'token', aText: '', bSource: 'text', bText: '', edgeTexture, edgeCount: 60 });
      expect(tris(r)).toBeGreaterThan(tris(plain));
      expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
    }
  }, 60000);

  it('bends rim lettering round both faces and keeps it inside the coin', async () => {
    const r = await run({ style: 'challenge', diameter: 50, aRimTop: 'TOP LINE', aRimBottom: 'BOTTOM', bRimTop: 'BACK', rimTextColor: [200, 30, 30] });
    const front = r.parts.find(p => p.name.startsWith('Front') && p.name.includes('rim lettering'));
    const back = r.parts.find(p => p.name.startsWith('Back') && p.name.includes('rim lettering'));
    expect(front?.color).toEqual([200, 30, 30]);
    expect(back).toBeDefined();
    const b = partBounds([front!]);
    expect(Math.max(-b.min[0], b.max[0], -b.min[1], b.max[1])).toBeLessThan(25);
    expect(b.max[1]).toBeGreaterThan(15);
    expect(b.min[1]).toBeLessThan(-15);
  }, 60000);

  it('sinks the field below a raised rim on both faces', async () => {
    const r = await run({ style: 'challenge', border: 'none', fieldRecess: .6, thickness: 4, aText: 'HI', bSource: 'text', bText: 'HO' });
    const front = partBounds([r.parts.find(p => p.name.startsWith('Front lettering'))!]);
    const back = partBounds([r.parts.find(p => p.name.startsWith('Back lettering'))!]);
    expect(front.max[2]).toBeCloseTo(4 - .6, 2);
    expect(back.min[2]).toBeCloseTo(.6, 2);
    expect(partBounds(r.parts).max[2]).toBeCloseTo(4, 2);
  }, 60000);

  it('drills holes through every part and makes a two-tone center', async () => {
    for (const hole of ['round', 'square', 'keyring'] as const) {
      const r = await run({ style: 'token', hole, holeSize: 6, twoTone: true, twoToneColor: [1, 2, 3] });
      expect(r.parts.find(p => p.name === 'Center core')?.color).toEqual([1, 2, 3]);
      expect(r.diagnostics?.filter(d => d.level === 'error')).toEqual([]);
      expect(r.drawing?.layers[0]?.contours.length).toBeGreaterThan(1);
    }
  }, 60000);

  it('textures the field, engraved or as its own colour', async () => {
    const engraved = await run({ style: 'challenge', fieldPattern: 'sunburst', aText: 'A', bSource: 'text', bText: 'B' });
    expect(engraved.parts.some(p => p.name.includes('field pattern'))).toBe(false);
    const colored = await run({ style: 'challenge', fieldPattern: 'hexagons', patternFinish: 'color', patternColor: [9, 9, 9], patternFaces: 'a' });
    const parts = colored.parts.filter(p => p.name.includes('field pattern'));
    expect(parts).toHaveLength(1);
    expect(parts[0]!.color).toEqual([9, 9, 9]);
  }, 60000);

  it('leaves casino spots and barrel stripes to poker chips', async () => {
    const r = await run({ style: 'token' });
    expect(r.parts.some(p => /casino|barrel|inner ring|dash/i.test(p.name))).toBe(false);
  }, 60000);

  it('ships many templates across every coin type', () => {
    const types = new Set(presets.map(p => (p.values as Partial<Params>).style ?? 'poker'));
    expect([...types].sort()).toEqual(['challenge', 'decision', 'poker', 'token']);
    expect(presets.length).toBeGreaterThanOrEqual(45);
  });
});

