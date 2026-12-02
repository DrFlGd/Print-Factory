/**
 * Symbols: small filled pictures to put on a part (a heart on a pen topper, a logo on a
 * keycap). The bundled sets are Tabler's filled icons (MIT, ~1,000), Phosphor's filled hands
 * and gestures (MIT) and Google's one-colour Noto Emoji (OFL, ~1,900), each loaded on first
 * use as its own chunk. Colour and 3D emoji, which are pictures rather than outlines, are in
 * `@pf/symbols/emoji`. Users can add their own SVGs, which are kept by content hash so a project
 * that uses one can register it again on load.
 */
import type { Contour } from '@pf/core';
import { bounds, parseSvg, scale, translate } from '@pf/shapes';
import notoUrl from '../data/noto-emoji.json?url';
import tablerUrl from '../data/tabler-filled.json?url';

export interface SymbolInfo {
  id: string;
  name: string;
  category: string;
  tags: string[];
}

interface Entry extends SymbolInfo {
  /** Inner SVG markup in a 0..viewBox square (bundled) or a whole document (custom). */
  svg: string;
  /** The bundled set's viewBox size. */
  viewBox?: number;
}

export interface SymbolShape {
  contours: Contour[];
  fillRule: 'NonZero' | 'EvenOdd';
}

type BundledSet = { viewBox: number; symbols: Entry[] };
type Module = { default?: BundledSet } | BundledSet;

/**
 * The bundled sets by id prefix, in the order the "All" list shows them. Hands come first:
 * they are what Tabler's filled set lacks. Each set is its own chunk, so a build that uses
 * one Tabler icon never loads the emoji.
 */
const SETS: [prefix: string, load: () => Promise<Module>][] = [
  ['phosphor', () => import('../data/phosphor-hands.json')],
  // The two big sets are fetched as one JSON file that the page and the build workers share,
  // rather than a script chunk each bundle would carry its own copy of. Tests read them directly.
  ['tabler', () => (import.meta.env.MODE === 'test' ? import('../data/tabler-filled.json') : fetchSet(tablerUrl))],
  ['noto', () => (import.meta.env.MODE === 'test' ? import('../data/noto-emoji.json') : fetchSet(notoUrl))],
];

async function fetchSet(url: string): Promise<BundledSet> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Could not load the symbols (${r.status}).`);
  return (await r.json()) as BundledSet;
}
const loaded = new Map<string, Promise<Entry[]>>();
const custom = new Map<string, Entry>();
/** Pictures a module draws itself under its own id (`coin:thumb-up`), for previews only. */
const modulePictures = new Map<string, string>();

/** Gives previews a picture for a module's own symbol id. Not listed in the picker. */
export function defineSymbolPicture(id: string, svg: string): void {
  modulePictures.set(id, svg);
}

function loadSet(prefix: string): Promise<Entry[]> {
  let p = loaded.get(prefix);
  if (!p) {
    const def = SETS.find(([k]) => k === prefix);
    p = def
      ? def[1]().then((m) => {
          const set = ('default' in m && m.default ? m.default : m) as BundledSet;
          return set.symbols.map((s) => ({ ...s, viewBox: set.viewBox }));
        })
      : Promise.resolve([]);
    loaded.set(prefix, p);
  }
  return p;
}

async function load(): Promise<{ symbols: Entry[] }> {
  const sets = await Promise.all(SETS.map(([k]) => loadSet(k)));
  return { symbols: sets.flat() };
}

async function find(id: string): Promise<Entry | undefined> {
  const prefix = id.slice(0, id.indexOf(':'));
  return (await loadSet(prefix)).find((x) => x.id === id);
}

export async function symbolIndex(): Promise<SymbolInfo[]> {
  const { symbols } = await load();
  return [...custom.values(), ...symbols].map(({ id, name, category, tags }) => ({ id, name, category, tags }));
}

/** Input key under which the shell passes a custom symbol's SVG to the build. */
export const symbolInputKey = (id: string) => `symbol:${id}`;

/**
 * A whole SVG document for previews (fill="currentColor"). In a build, pass `ctx.inputs`:
 * custom symbols travel there, since the worker never saw them registered.
 */
export async function symbolSvg(id: string, inputs?: Record<string, unknown>): Promise<string | null> {
  const fromInputs = inputs?.[symbolInputKey(id)];
  if (typeof fromInputs === 'string') return fromInputs;
  const own = custom.get(id);
  if (own) return own.svg;
  const drawn = modulePictures.get(id);
  if (drawn) return drawn;
  const s = await find(id);
  const v = s?.viewBox ?? 24;
  return s ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v} ${v}" fill="currentColor">${s.svg}</svg>` : null;
}

/**
 * The symbol's outlines in mm, centred on the origin, its longer side `size` long, Y up.
 * Each SVG shape keeps its own fill rule; union them in that rule.
 */
export async function symbolShapes(id: string, size: number, inputs?: Record<string, unknown>): Promise<SymbolShape[]> {
  if (!id) return [];
  const svg = await symbolSvg(id, inputs);
  if (!svg) return [];
  // The same chord error relative to the drawing for every bundled set (0.01 on Tabler's 24).
  const v = custom.has(id) || typeof inputs?.[symbolInputKey(id)] === 'string' ? 24 : (await find(id))?.viewBox ?? 24;
  const doc = parseSvg(svg, (0.01 * v) / 24);
  const all = doc.shapes.flatMap((s) => s.contours);
  if (!all.length) return [];
  const b = bounds(all);
  const k = size / Math.max(b.maxX - b.minX, b.maxY - b.minY, 1e-9);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return doc.shapes.map((s) => ({ contours: scale(translate(s.contours, -cx, -cy), k), fillRule: s.fillRule === 'evenodd' ? 'EvenOdd' : 'NonZero' }));
}

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Adds an SVG the user supplied. Returns its id; throws if it has no filled shapes. */
export function registerSymbol(svgText: string, name = 'My symbol'): SymbolInfo {
  const doc = parseSvg(svgText, 0.05);
  if (!doc.shapes.some((s) => s.contours.length)) throw new Error('That SVG has no filled shapes to use. Outlines (strokes) must be converted to paths first.');
  const id = `custom:${hash(svgText)}`;
  const entry: Entry = { id, name, category: 'Yours', tags: [], svg: svgText };
  custom.set(id, entry);
  return entry;
}

export function customSymbolSvg(id: string): string | undefined {
  return custom.get(id)?.svg;
}
