/**
 * Routes: GPX parsing, distance and climb, projection to millimetres, and a sample loop.
 * Pure functions, shared by the Route panel (which parses the file) and the build.
 */

/** What the Route panel stores: points as [latitude, longitude, elevation in metres]. */
export interface RouteInput {
  name: string;
  points: [number, number, number][];
}

const EARTH = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;

/** Track points (or route points) of a GPX file, in order. Points without elevation get 0. */
export function parseGpx(text: string): { name: string; points: [number, number, number][] } {
  const name = /<name>\s*(?:<!\[CDATA\[)?([^<\]]*)/i.exec(text)?.[1]?.trim() ?? '';
  const points: [number, number, number][] = [];
  const kind = /<trkpt\b/i.test(text) ? 'trkpt' : 'rtept';
  const re = new RegExp(`<${kind}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${kind}>)`, 'gi');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const attrs = m[1] ?? '';
    const lat = Number(/lat\s*=\s*["']([^"']+)/i.exec(attrs)?.[1]);
    const lon = Number(/lon\s*=\s*["']([^"']+)/i.exec(attrs)?.[1]);
    const ele = Number(/<ele>\s*([^<]+)/i.exec(m[2] ?? '')?.[1] ?? 0);
    if (Number.isFinite(lat) && Number.isFinite(lon)) points.push([lat, lon, Number.isFinite(ele) ? ele : 0]);
  }
  return { name, points };
}

/** Great-circle distance between two points, metres. */
export function haversine(a: [number, number, number], b: [number, number, number]): number {
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Elevations smoothed over a few points, so GPS noise does not count as climbing. */
function smoothed(points: [number, number, number][], k = 2): number[] {
  return points.map((_, i) => {
    let s = 0;
    let n = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(points.length - 1, i + k); j++) {
      s += points[j]![2];
      n++;
    }
    return s / n;
  });
}

export interface RouteStats {
  /** Metres along the route at each point. */
  along: number[];
  length: number;
  ascent: number;
  minEle: number;
  maxEle: number;
}

export function stats(points: [number, number, number][]): RouteStats {
  const along = [0];
  for (let i = 1; i < points.length; i++) along.push(along[i - 1]! + haversine(points[i - 1]!, points[i]!));
  const ele = smoothed(points);
  let ascent = 0;
  for (let i = 1; i < ele.length; i++) ascent += Math.max(0, ele[i]! - ele[i - 1]!);
  return { along, length: along.at(-1) ?? 0, ascent, minEle: Math.min(...ele), maxEle: Math.max(...ele) };
}

/** Points as metres east and north of the route's centre (equirectangular: fine for a route). */
export function project(points: [number, number, number][]): [number, number][] {
  const lat0 = (Math.min(...points.map((p) => p[0])) + Math.max(...points.map((p) => p[0]))) / 2;
  const lon0 = (Math.min(...points.map((p) => p[1])) + Math.max(...points.map((p) => p[1]))) / 2;
  const k = Math.cos(rad(lat0));
  return points.map(([lat, lon]) => [rad(lon - lon0) * EARTH * k, rad(lat - lat0) * EARTH]);
}

/** Every point needed to keep within `tol` of the line (Douglas–Peucker), as indices. */
export function simplify(xy: [number, number][], tol: number): number[] {
  if (xy.length < 3) return xy.map((_, i) => i);
  const keep = new Uint8Array(xy.length);
  keep[0] = keep[xy.length - 1] = 1;
  const stack: [number, number][] = [[0, xy.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = xy[a]!;
    const [bx, by] = xy[b]!;
    const len = Math.hypot(bx - ax, by - ay);
    let far = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = xy[i]!;
      // A loop's ends meet, so there is no chord: measure from the point instead.
      const d = len < 1e-9 ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far > tol && at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return [...keep.keys()].filter((i) => keep[i]);
}

/** A 14 km loop round a lake with a long climb and a sharp descent: the stand-in route. */
export function sampleRoute(): RouteInput {
  const points: [number, number, number][] = [];
  const n = 360;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI;
    const r = 0.018 * (1 + 0.28 * Math.sin(3 * t) + 0.12 * Math.cos(5 * t + 1));
    const lat = 54.45 + r * Math.sin(t) * 1.1;
    const lon = -3.05 + (r * Math.cos(t)) / Math.cos(rad(54.45));
    const ele = 120 + 380 * Math.pow(Math.max(0, Math.sin(t - 0.4)), 1.6) + 25 * Math.sin(9 * t);
    points.push([lat, lon, ele]);
  }
  return { name: 'Sample loop', points };
}

/** Length for the words: "14.2 km" or "8.8 mi". */
export function distanceLabel(metres: number, units: 'km' | 'mi'): string {
  const v = units === 'mi' ? metres / 1609.344 : metres / 1000;
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units}`;
}

export function climbLabel(metres: number, units: 'km' | 'mi'): string {
  return units === 'mi' ? `${Math.round(metres * 3.28084).toLocaleString('en-GB')} ft up` : `${Math.round(metres).toLocaleString('en-GB')} m up`;
}
