/**
 * The parameter schema: one description of a generator's settings that the form, the
 * presets, project files, share links and every engine read.
 *
 * It is a superset of the shape SCAD Workshop extracts from OpenSCAD's Customizer
 * (`schema/params.schema.json` there): `show_if` is accepted as an alias of `showIf`, and
 * `fromCustomizer()` converts OpenSCAD's own `--export-format=param` output.
 */
import type { RGB } from './geometry';
import { compileExpression, identifiers } from './expr';

export type Unit = 'mm' | 'deg' | '%' | 'u' | 'x' | 's';
export const UNITS: readonly Unit[] = ['mm', 'deg', '%', 'u', 'x', 's'];

interface ParamBase {
  /** Key in the params object. Letters, digits and underscores. */
  name: string;
  label?: string;
  /** Section in the form; parameters keep their order within a group. */
  group?: string;
  /** One sentence; shown as the field's help. */
  description?: string;
  /** Expression over other parameters; the field is hidden (and its value kept) when false. */
  showIf?: string;
  /** SCAD Workshop's spelling of `showIf`. */
  show_if?: string;
  /** Never shown; still saved and passed to the build. */
  hidden?: boolean;
  /** Folded under "More settings" in its group. */
  advanced?: boolean;
  /**
   * The value builds use while a slider is being dragged (a mesh-detail setting's
   * coarsest option), so heavy models follow the mouse; the full build follows on release.
   */
  draft?: string | number | boolean;
}

export interface NumberParam extends ParamBase {
  type: 'number' | 'integer';
  default: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: Unit;
  /** `slider` (default when min and max are set) or a plain number box. */
  widget?: 'slider' | 'number';
  /**
   * A gap between parts that fit together, mm. Builds get it with the printer's fit
   * offset (Settings) added; the form shows the value as set.
   */
  clearance?: boolean;
}

export interface BooleanParam extends ParamBase {
  type: 'boolean';
  default: boolean;
}

export interface EnumOption {
  value: string | number;
  label?: string;
  description?: string;
}

export interface EnumParam extends ParamBase {
  type: 'enum';
  default: string | number;
  options: EnumOption[];
  /** `select` (default), `segmented` (a row of buttons, for up to about five) or `cards`. */
  widget?: 'select' | 'segmented' | 'cards';
}

export interface StringParam extends ParamBase {
  type: 'string';
  default: string;
  maxLength?: number;
  multiline?: boolean;
  placeholder?: string;
}

export interface ColorParam extends ParamBase {
  type: 'color';
  default: RGB;
  /** Swatches offered first. */
  palette?: RGB[];
}

export interface FontParam extends ParamBase {
  type: 'font';
  /** A font id from @pf/text's catalogue, or `custom:<hash>` for an imported file. */
  default: string;
}

export interface SymbolParam extends ParamBase {
  type: 'symbol';
  /** A symbol id from @pf/symbols (`tabler:heart`), `custom:<hash>` for an imported SVG, or '' for none. */
  default: string;
  /** Offer "None" in the picker. */
  optional?: boolean;
}

export interface VectorParam extends ParamBase {
  type: 'vector';
  default: number[];
  min?: number;
  max?: number;
  step?: number;
  unit?: Unit;
  /** Labels per component ("X", "Y", "Z"). */
  labels?: string[];
}

export type Param = NumberParam | BooleanParam | EnumParam | StringParam | ColorParam | FontParam | SymbolParam | VectorParam;

/**
 * A form section. A plain string names it; the object form adds a one-line summary shown
 * under the heading while folded, and whether it starts folded on a first visit.
 */
export type GroupSpec =
  | string
  | {
      name: string;
      /**
       * The heading's one-line summary: `{param}` is replaced by the value (an enum's label,
       * a colour's swatch). Parts between ` · ` are left out when a parameter they name is
       * hidden by its `showIf` or empty.
       */
      summary?: string;
      /** Folded the first time someone opens the generator. */
      collapsed?: boolean;
      /**
       * A section used only when wanted (a second line of text): hidden while `param` has its
       * default, with an "Add …" button (`add`, shared by a run of such sections) to show the
       * next one and a Remove button that puts `param` back to its default.
       */
      optional?: { param: string; add: string };
    };

export interface ParamSchema {
  /** Group order. Groups not listed come after, in the order they first appear. */
  groups?: GroupSpec[];
  /** Numbers the sections 1, 2, 3… (a form that reads as steps). */
  numbered?: boolean;
  parameters: Param[];
}

/** One piece of a section summary: words, or a colour swatch. */
export type SummaryPart = string | { swatch: RGB };

export type ParamValue = number | boolean | string | RGB | number[];
export type ParamValues = Record<string, ParamValue>;

export interface Preset {
  id: string;
  name: string;
  description?: string;
  /** Tab in the template gallery (an id from the manifest's `gallery.categories`). */
  category?: string;
  /** Only the values that differ from the defaults. */
  values: Partial<ParamValues>;
}

export function condition(p: Param): string | undefined {
  return p.showIf ?? p.show_if;
}

export function defaults(schema: ParamSchema): ParamValues {
  const out: ParamValues = {};
  for (const p of schema.parameters) out[p.name] = clone(p.default);
  return out;
}

function clone<T>(v: T): T {
  return Array.isArray(v) ? (v.slice() as T) : v;
}

/** Clamps a number to a numeric parameter's range and step. */
export function clampNumber(p: NumberParam | VectorParam, v: number): number {
  let x = v;
  if (p.min !== undefined) x = Math.max(p.min, x);
  if (p.max !== undefined) x = Math.min(p.max, x);
  if (p.type === 'integer') x = Math.round(x);
  else if (p.step && p.step > 0) {
    const base = p.min ?? 0;
    x = base + Math.round((x - base) / p.step) * p.step;
    // Floating-point noise from the division (0.1 * 3 = 0.30000000000000004).
    const decimals = Math.max(0, -Math.floor(Math.log10(p.step)) + 1);
    x = Number(x.toFixed(Math.min(decimals, 10)));
    if (p.max !== undefined) x = Math.min(p.max, x);
  }
  return x;
}

/**
 * One value made valid for its parameter, or the parameter's default when it cannot be.
 * Used on everything that arrives from outside: project files, share links, presets, a
 * module's old version.
 */
export function coerceValue(p: Param, v: unknown): ParamValue {
  switch (p.type) {
    case 'number':
    case 'integer': {
      const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
      return typeof n === 'number' && isFinite(n) ? clampNumber(p, n) : p.default;
    }
    case 'boolean':
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1) return true;
      if (v === 'false' || v === 0) return false;
      return p.default;
    case 'enum': {
      const hit = p.options.find((o) => o.value === v || String(o.value) === String(v));
      return hit ? hit.value : p.default;
    }
    case 'string': {
      if (typeof v !== 'string') return p.default;
      return p.maxLength ? v.slice(0, p.maxLength) : v;
    }
    case 'font':
      return typeof v === 'string' && v ? v : p.default;
    case 'symbol':
      return typeof v === 'string' ? v : p.default;
    case 'color': {
      if (Array.isArray(v) && v.length === 3 && v.every((c) => typeof c === 'number' && isFinite(c))) {
        return v.map((c) => Math.max(0, Math.min(255, Math.round(c)))) as RGB;
      }
      if (typeof v === 'string' && /^#?[0-9a-f]{3,6}$/i.test(v)) {
        const h = v.replace('#', '');
        const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
        const n = parseInt(full, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      return clone(p.default);
    }
    case 'vector': {
      if (!Array.isArray(v) || v.length !== p.default.length) return clone(p.default);
      return v.map((c, i) => (typeof c === 'number' && isFinite(c) ? clampNumber(p, c) : p.default[i]!));
    }
  }
}

/**
 * A full, valid set of values: `raw` merged over the defaults, each value coerced, unknown
 * keys dropped.
 */
export function coerceValues(schema: ParamSchema, raw: unknown): ParamValues {
  const out = defaults(schema);
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;
  for (const p of schema.parameters) {
    if (p.name in src) out[p.name] = coerceValue(p, src[p.name]);
  }
  return out;
}

/** Whether a parameter's field is shown for these values. A broken expression shows it. */
export function isVisible(p: Param, values: ParamValues): boolean {
  if (p.hidden) return false;
  const c = condition(p);
  if (!c) return true;
  try {
    return Boolean(compileExpression(c)(values));
  } catch {
    return true;
  }
}

/** Only the values that differ from the defaults, for share links and presets. */
export function diffFromDefaults(schema: ParamSchema, values: ParamValues): Partial<ParamValues> {
  const out: Partial<ParamValues> = {};
  for (const p of schema.parameters) {
    const v = values[p.name];
    if (v === undefined) continue;
    if (JSON.stringify(v) !== JSON.stringify(p.default)) out[p.name] = v;
  }
  return out;
}

export function applyPreset(schema: ParamSchema, preset: Preset): ParamValues {
  return coerceValues(schema, { ...defaults(schema), ...preset.values });
}

export const groupName = (g: GroupSpec): string => (typeof g === 'string' ? g : g.name);

/** The group's spec from `groups`, if it is listed in the object form. */
export function groupSpec(schema: ParamSchema, name: string): Exclude<GroupSpec, string> | undefined {
  for (const g of schema.groups ?? []) if (typeof g !== 'string' && g.name === name) return g;
  return undefined;
}

/** Fills a group's summary template from the values (see `GroupSpec.summary`). */
export function fillSummary(template: string, schema: ParamSchema, values: ParamValues): SummaryPart[] {
  const out: SummaryPart[] = [];
  for (const segment of template.split(' · ')) {
    const parts: SummaryPart[] = [];
    let ok = true;
    let last = 0;
    for (const m of segment.matchAll(/\{(\w+)\}/g)) {
      const p = schema.parameters.find((x) => x.name === m[1]);
      const v = values[m[1]!];
      // Hidden parameters (set by a module's own panel) still count; ones a `showIf` hides do not.
      if (!p || v === undefined || (!p.hidden && !isVisible(p, values))) {
        ok = false;
        break;
      }
      if (m.index! > last) parts.push(segment.slice(last, m.index));
      last = m.index! + m[0].length;
      if (p.type === 'color') parts.push({ swatch: v as RGB });
      else if (p.type === 'enum') parts.push(p.options.find((o) => String(o.value) === String(v))?.label ?? String(v));
      else if (p.type === 'boolean') parts.push(v ? labelOf(p) : '');
      else if (typeof v === 'number') parts.push(String(Number(v.toFixed(2))));
      else parts.push(String(v));
    }
    if (!ok) continue;
    if (last < segment.length) parts.push(segment.slice(last));
    const text = parts.filter((x) => typeof x === 'string').join('').trim();
    if (!text && !parts.some((x) => typeof x !== 'string')) continue;
    if (out.length) out.push(' · ');
    out.push(...parts);
  }
  return out;
}

/** Groups in display order, each with its parameters in schema order. */
export function grouped(schema: ParamSchema): { group: string; params: Param[] }[] {
  const order = (schema.groups ?? []).map(groupName);
  for (const p of schema.parameters) {
    const g = p.group ?? '';
    if (!order.includes(g)) order.push(g);
  }
  return order
    .map((group) => ({ group, params: schema.parameters.filter((p) => (p.group ?? '') === group) }))
    .filter((g) => g.params.length > 0);
}

export function labelOf(p: Param): string {
  if (p.label) return p.label;
  return p.name
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Checks a schema for the mistakes that otherwise surface as a silently wrong form:
 * duplicate names, defaults outside their range, enum defaults that are not an option,
 * conditions that do not parse or name a parameter that does not exist.
 */
export function validateSchema(schema: ParamSchema): string[] {
  const problems: string[] = [];
  const names = new Set<string>();
  for (const p of schema.parameters) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(p.name)) problems.push(`${p.name}: not a valid name`);
    if (names.has(p.name)) problems.push(`${p.name}: duplicate name`);
    names.add(p.name);
    // Units come from one list (the form shows "deg" as °), so data never mixes spellings.
    const unit = (p as { unit?: string }).unit;
    if (unit !== undefined && !UNITS.includes(unit as Unit)) problems.push(`${p.name}: unit "${unit}" is not one of ${UNITS.join(', ')}`);
    if ((p.type === 'number' || p.type === 'integer') && p.min !== undefined && p.max !== undefined) {
      if (p.min > p.max) problems.push(`${p.name}: min is above max`);
      if (p.default < p.min || p.default > p.max) problems.push(`${p.name}: default ${p.default} outside ${p.min}..${p.max}`);
    }
    if (p.type === 'enum' && !p.options.some((o) => o.value === p.default)) {
      problems.push(`${p.name}: default ${String(p.default)} is not one of its options`);
    }
  }
  for (const g of schema.groups ?? []) {
    if (typeof g === 'string') continue;
    if (g.optional && !names.has(g.optional.param)) problems.push(`group ${g.name}: optional reads unknown "${g.optional.param}"`);
    if (!g.summary) continue;
    for (const m of g.summary.matchAll(/\{(\w+)\}/g)) if (!names.has(m[1]!)) problems.push(`group ${g.name}: summary reads unknown "${m[1]}"`);
  }
  for (const p of schema.parameters) {
    const c = condition(p);
    if (!c) continue;
    try {
      compileExpression(c);
      for (const id of identifiers(c)) if (!names.has(id)) problems.push(`${p.name}: showIf reads unknown "${id}"`);
    } catch (e) {
      problems.push(`${p.name}: showIf does not parse (${(e as Error).message})`);
    }
  }
  return problems;
}

