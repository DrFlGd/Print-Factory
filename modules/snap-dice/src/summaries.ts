/** One-line summaries under the section headings, where they need more than params.json can say. */
import type { ParamValues, RGB, SummaryPart } from '@pf/core';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const EDGES: Record<string, string> = { crisp: 'crisp edges', round: 'rounded edges', pebble: 'pebble edges' };
const PIPS: Record<string, string> = { round: 'Round pips', square: 'Square pips', diamond: 'Diamond pips', heart: 'Heart pips', star: 'Star pips' };

export function summaries(v: ParamValues): Record<string, SummaryPart[] | string> {
  const words = String(v.labels ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 6);
  const faces = v.style === 'pips' ? PIPS[String(v.pipShape)] ?? 'Pips' : v.style === 'numbers' ? 'Numbers 1–6' : words.length ? words.join(' · ') : 'No words yet';
  const discs = v.disc === 'none' ? [] : v.colourMode === 'one' ? ['faceColor'] : ['face1Color', 'face2Color', 'face3Color', 'face4Color', 'face5Color', 'face6Color'];
  const keys = ['bodyColor', ...discs, ...(v.finish === 'inlay' ? ['inkColor'] : []), ...(v.finish === 'inlay' && v.style !== 'pips' && v.outline ? ['outlineColor'] : [])];
  const swatches = keys
    .map((k) => v[k] as RGB | undefined)
    .filter((c): c is RGB => Array.isArray(c))
    .filter((c, i, all) => all.findIndex((d) => same(c, d)) === i)
    .map((c) => ({ swatch: c }));
  return {
    Die: `${v.size} mm · ${EDGES[String(v.edges)] ?? ''}`,
    Faces: faces + (v.style !== 'pips' && v.outline && v.finish === 'inlay' ? ' · outlined' : ''),
    Background: `${v.disc === 'circle' ? 'Disc' : v.disc === 'square' ? 'Square' : 'No background'} · ${v.finish === 'inlay' ? 'inlaid' : 'engraved'}`,
    Colours: swatches,
  };
}
