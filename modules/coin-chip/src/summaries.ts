/**
 * One-line summaries under the coin maker's section headings, by group name. The shell
 * draws them; params.json numbers the sections and folds the specialist ones.
 */
import type { ParamValues, RGB, SummaryPart } from '@pf/core';

type Face = 'a' | 'b';
const SHAPES: Record<string, string> = { circle: 'round', polygon: 'sided', scalloped: 'scalloped' };
const TYPES: Record<string, string> = { poker: 'Poker chip', challenge: 'Challenge coin', decision: 'Decision coin', token: 'Token' };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function face(v: ParamValues, f: Face): string {
  const src = String(v[f + 'Source']);
  const text = String(v[f + 'Text'] ?? '').replace(/\s+/g, ' ').trim();
  const icon = String(v[f + 'Symbol'] ?? '').replace(/^[a-z]+:/, '').replace(/-/g, ' ');
  const main =
    src === 'text' ? (text ? `“${text}”` : 'No centre text')
    : src === 'symbol' ? `Icon: ${icon || 'none'}`
    : src === 'svg' ? 'Your SVG'
    : src === 'picture' ? 'Your picture'
    : `${icon || 'image'} + “${text}”`;
  const rim = [v[f + 'RimTop'], v[f + 'RimBottom']].filter((x) => String(x ?? '').trim()).length;
  return main + (rim ? ' · rim text' : '');
}

export function summaries(v: ParamValues): Record<string, SummaryPart[] | string> {
  const shape = v.shape === 'polygon' ? `${v.sides}-${SHAPES.polygon}` : SHAPES[String(v.shape)];
  const rim = [v.border === 'none' ? 'No border' : `${String(v.border).replace(/^./, (c) => c.toUpperCase())} border`];
  if (Number(v.fieldRecess) > 0) rim.push(`raised rim ${v.fieldRecess} mm`);
  if (v.fieldPattern !== 'none') rim.push(String(v.fieldPattern));
  const swatches = (['bodyColor', 'rimColor', 'aTextColor', 'aArtColor', 'spotColor'] as const)
    .map((k) => v[k] as RGB | undefined)
    .filter((c): c is RGB => Array.isArray(c))
    .filter((c, i, all) => all.findIndex((d) => same(c, d)) === i)
    .map((c) => ({ swatch: c }));
  return {
    'Coin type & shape':
      `${TYPES[String(v.style)]} · ${v.diameter} mm ${shape} · ${v.thickness} mm` + (v.edgeTexture !== 'none' ? ` · ${v.edgeTexture}` : '') + (v.hole !== 'none' ? ' · hole' : ''),
    'Front face': face(v, 'a'),
    'Back face': face(v, 'b'),
    'Rim, border & texture': rim.join(' · '),
    'Casino chip details':
      `${v.spotCount} edge spots · ${v.innerRingStyle === 'none' ? 'no inner ring' : v.innerRingStyle + ' ring'}` + (v.rimSymbolType !== 'none' ? ` · ${v.rimSymbolType}` : ''),
    'Chip edge (barrel)': (v.edgeInsertMode === 'through' ? 'Through inserts' : 'Face spots') + ` · ${v.barrelPattern === 'legacy' ? 'classic stripes' : v.barrelPattern + ' barrel'}`,
    Colours: [...swatches, v.twoTone ? ' two-tone' : ''],
    'Finish & printing': `${v.surface === 'inlay' ? 'Flush inlay' : v.surface === 'emboss' ? 'Raised' : 'Engraved'} · ${v.separateFaces ? 'two halves' : 'one piece'}`,
  };
}
