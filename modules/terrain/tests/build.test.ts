import { defaults, partBounds } from '@pf/core';
import type { BuildResult, ParamSchema } from '@pf/core';
import { loadManifold, runBuild } from '@pf/engine-manifold/node';
import { describe, expect, it } from 'vitest';
import params from '../params.json';
import type { Params } from '../src/build';
import { build } from '../src/build';
import { climbLabel, distanceLabel, haversine, parseGpx, project, sampleRoute, simplify, stats } from '../src/route';

const base = defaults(params as ParamSchema) as unknown as Params;
const run = async (over: Partial<Params> = {}, inputs: Record<string, unknown> = {}): Promise<BuildResult> => runBuild(await loadManifold(), build, { ...base, ...over }, inputs);
const warnings = (r: BuildResult) => (r.diagnostics ?? []).filter((d) => d.level !== 'info');
const GPX = `<?xml version="1.0"?><gpx><trk><name>Parkrun</name><trkseg>
<trkpt lat="51.5000" lon="-0.1000"><ele>10</ele></trkpt>
<trkpt lat='51.5050' lon='-0.1000'><ele>30.5</ele></trkpt>
<trkpt lat="51.5050" lon="-0.0920"><ele>20</ele></trkpt>
<trkpt lat="51.5000" lon="-0.0920"/>
</trkseg></trk></gpx>`;

describe('routes', () => {
  it('reads track points, with or without elevation', () => {
    const g = parseGpx(GPX);
    expect(g.name).toBe('Parkrun');
    expect(g.points).toEqual([
      [51.5, -0.1, 10],
      [51.505, -0.1, 30.5],
      [51.505, -0.092, 20],
      [51.5, -0.092, 0],
    ]);
  });
  it('measures distance and climb', () => {
    expect(haversine([51.5, -0.1, 0], [51.505, -0.1, 0])).toBeCloseTo(556, 0);
    const s = stats(sampleRoute().points);
    expect(s.length / 1000).toBeGreaterThan(8);
    expect(s.ascent).toBeGreaterThan(300);
    expect(distanceLabel(21097, 'km')).toBe('21.1 km');
    expect(distanceLabel(1609.344 * 13.1, 'mi')).toBe('13.1 mi');
    expect(climbLabel(1234, 'km')).toBe('1,234 m up');
  });
  it('simplifies a straight line to its ends', () => {
    expect(simplify([[0, 0], [1, 0.001], [2, 0], [3, 0]], 0.1)).toEqual([0, 3]);
  });
  it('keeps the shape of a loop whose ends meet', () => {
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    expect(simplify(square, 0.1)).toEqual([0, 1, 2, 3, 4]);
    const loop = project(sampleRoute().points);
    expect(simplify(loop, 1).length).toBeGreaterThan(20);
  });
});

describe('builds', () => {
  it('draws the sample on a plate', async () => {
    const r = await run();
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Plate', 'Route']);
    const b = partBounds(r.parts);
    expect(Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1])).toBeLessThanOrEqual(120.5);
  });
  it('draws a loaded route, climbing', async () => {
    const g = parseGpx(GPX);
    const r = await run({ climb: 10, plate: 'circle' }, { route: { name: g.name, points: g.points } });
    const route = partBounds([r.parts[1]!]);
    expect(route.max[2]).toBeGreaterThan(3 + 1.2 + 5);
  });
  it('makes a route on its own', async () => {
    const r = await run({ plate: 'none', lineWidth: 3 });
    expect(r.parts.map((p) => p.name)).toEqual(['Route']);
  });
  it('makes an elevation profile with words and a stand', async () => {
    const r = await run({ product: 'profile' });
    expect(warnings(r)).toEqual([]);
    expect(r.parts.map((p) => p.name)).toEqual(['Plaque', 'Words', 'Stand']);
    const plaque = partBounds([r.parts[0]!]);
    expect(plaque.max[0] - plaque.min[0]).toBeCloseTo(160, 1);
  });
  it('cuts terrain into three bands', async () => {
    const r = await run({ product: 'terrain' });
    expect(r.parts.map((p) => p.name)).toEqual(['Lowlands', 'Hills', 'Peaks']);
    expect(partBounds(r.parts).max[2]).toBeLessThanOrEqual(3 + 18 + 1e-3);
  });
});
