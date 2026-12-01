/**
 * House style for text people read: British spelling everywhere (colour, centre, grey,
 * organiser, millimetre, catalogue). Checks module labels, help, groups, presets,
 * manifests and READMEs, and the strings in module and shell source.
 *
 * Code names stay as they are (`color` parameters, `align: 'center'`, CSS); only words
 * meant for people are checked.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** American spelling → British. Whole words, any case. */
export const BRITISH: Record<string, string> = {
  multicolor: 'multicolour',
  multicolored: 'multicoloured',
  color: 'colour',
  colors: 'colours',
  colored: 'coloured',
  coloring: 'colouring',
  colorful: 'colourful',
  colorway: 'colourway',
  center: 'centre',
  centers: 'centres',
  centered: 'centred',
  centering: 'centring',
  gray: 'grey',
  grayscale: 'greyscale',
  favorite: 'favourite',
  favorites: 'favourites',
  organizer: 'organiser',
  organizers: 'organisers',
  organize: 'organise',
  millimeter: 'millimetre',
  millimeters: 'millimetres',
  catalog: 'catalogue',
  behavior: 'behaviour',
  labeled: 'labelled',
  modeled: 'modelled',
  canceled: 'cancelled',
  aluminum: 'aluminium',
  fiber: 'fibre',
  customize: 'customise',
  personalize: 'personalise',
  optimize: 'optimise',
  recognize: 'recognise',
  normalized: 'normalised',
  artifact: 'artefact',
  beveled: 'bevelled',
  traveled: 'travelled',
  jewelry: 'jewellery',
  meter: 'metre',
  meters: 'metres',
  liter: 'litre',
  liters: 'litres',
  mold: 'mould',
  molding: 'moulding',
  gage: 'gauge',
  defense: 'defence',
  license: 'licence',
};
const WORDS = new RegExp(`\\b(${Object.keys(BRITISH).join('|')})\\b`, 'gi');

const americanIn = (text: string): string[] => [...text.matchAll(WORDS)].map((m) => m[0]);

/** Keys whose string values are shown to people. */
const UI_KEYS = new Set(['label', 'description', 'group', 'placeholder', 'summary', 'credits', 'title', 'hint', 'caption']);

function uiStrings(o: unknown, out: string[], named = false): void {
  if (Array.isArray(o)) for (const x of o) uiStrings(x, out, named);
  else if (o && typeof o === 'object')
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && (UI_KEYS.has(k) || (k === 'name' && named))) out.push(v.replace(/\{\w+\}/g, ' '));
      else if ((k === 'groups' || k === 'tags') && Array.isArray(v)) for (const g of v) typeof g === 'string' ? out.push(g) : uiStrings(g, out);
      else if (k !== 'values' && k !== 'default') uiStrings(v, out, false);
    }
}

/** Prose with code spans, fenced blocks and link targets taken out. */
const prose = (md: string) => md.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '').replace(/\]\([^)]*\)/g, ']');

/** String literals in TypeScript that read as words for people, minus `${…}` code. */
function sourceStrings(ts: string): string[] {
  const out: string[] = [];
  for (const m of ts.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g)) {
    const body = m[0].slice(1, -1).replace(/\$\{[^}]*\}/g, ' ');
    if (/colou?r\s*:|var\(--|\.pf-|\(prefers-color-scheme|^[a-z0-9-]*$|\/Catalog/.test(body)) continue;
    if (!/\s/.test(body.trim()) && !/^[A-Z]/.test(body)) continue;
    out.push(body);
  }
  return out;
}

function tsFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.includes('.test.') && !e.name.includes('generated'))
    .map((e) => join(e.parentPath, e.name));
}

const modules = readdirSync(join(ROOT, 'modules')).filter((d) => existsSync(join(ROOT, 'modules', d, 'module.json')));

describe('house style: British spelling', () => {
  it.each(modules)('module %s', (id) => {
    const dir = join(ROOT, 'modules', id);
    const found: string[] = [];
    const check = (where: string, texts: string[]) => {
      for (const t of texts) for (const w of americanIn(t)) found.push(`${where}: "${w}" → ${BRITISH[w.toLowerCase()]} (in “${t.slice(0, 80)}”)`);
    };
    for (const [file, named] of [['module.json', true], ['params.json', false], ['presets.json', true]] as const) {
      if (!existsSync(join(dir, file))) continue;
      const strings: string[] = [];
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as unknown;
      uiStrings(data, strings, named);
      check(file, strings);
    }
    check('README.md', [prose(readFileSync(join(dir, 'README.md'), 'utf8'))]);
    for (const f of tsFiles(join(dir, 'src'))) check(f.slice(ROOT.length), sourceStrings(readFileSync(f, 'utf8')));
    expect(found).toEqual([]);
  });

  it('shell and hub', () => {
    const found: string[] = [];
    for (const f of [...tsFiles(join(ROOT, 'packages/shell/src')), ...tsFiles(join(ROOT, 'packages/hub/src'))])
      for (const t of sourceStrings(readFileSync(f, 'utf8'))) for (const w of americanIn(t)) found.push(`${f.slice(ROOT.length)}: "${w}" in “${t.slice(0, 80)}”`);
    expect(found).toEqual([]);
  });
});

/** Help under settings: every module explains at least this share of what people can see. */
const MIN_HELP = 0.2;

describe('house style: help text', () => {
  it.each(modules)('module %s', (id) => {
    const schema = JSON.parse(readFileSync(join(ROOT, 'modules', id, 'params.json'), 'utf8')) as { parameters: { hidden?: boolean; description?: string }[] };
    const shown = schema.parameters.filter((p) => !p.hidden);
    const helped = shown.filter((p) => p.description?.trim()).length;
    expect(helped / shown.length, `${helped} of ${shown.length} settings have help`).toBeGreaterThanOrEqual(MIN_HELP);
  });
});
