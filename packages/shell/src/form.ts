/**
 * The settings form, generated from a module's parameter schema.
 *
 * Each parameter type has one control, so every module's form looks and behaves the
 * same: sliders with a number box beside them, segmented buttons for short choices,
 * swatches for colours, the font picker for fonts. Groups fold; parameters marked
 * `advanced` sit under "More settings". Double-clicking a label resets that field.
 */
import type { SymbolParam, ColorParam, EnumParam, Host, NumberParam, Param, ParamSchema, ParamValue, ParamValues, RGB, StringParam, SummaryPart, VectorParam } from '@pf/core';
import { clampNumber, coerceValue, grouped, groupSpec, hexToRgb, isVisible, labelOf, rgbToHex } from '@pf/core';
import { h } from './dom';
import { fontLabel, fontPreview, pickFont } from './font-picker';
import { pickSymbol, symbolPreview } from './symbol-picker';
import { MM_PER_IN, prefs } from './prefs';
import { colourName } from './colour-name';

export interface FormOptions {
  host: Host;
  /** Called on every change; `final` is false while a slider is being dragged. */
  onChange(name: string, value: ParamValue, final: boolean): void;
  /** Text to preview fonts with (usually the module's main text parameter). */
  sampleText?: () => string;
  /** Folded group names, remembered per module. */
  collapsed?: Set<string>;
  onToggleGroup?: (group: string, open: boolean) => void;
  /** One-line summaries under the section headings, by group name. */
  summaries?: (values: ParamValues) => Record<string, SummaryPart[]>;
  /** Pictures on choice cards, by parameter and option value. */
  optionPictures?: Record<string, Record<string, string>>;
}

export interface Form {
  element: HTMLElement;
  /** Shows these values without firing onChange. */
  update(values: ParamValues): void;
  /** Re-renders unit labels after the units preference changes. */
  refreshUnits(): void;
  /** Outlines the fields a warning or error is about (an empty list clears them). */
  mark(names: string[]): void;
  /** Opens the field's group, scrolls it into view and focuses it. */
  reveal(name: string): void;
}

interface Control {
  param: Param;
  row: HTMLElement;
  set(v: ParamValue): void;
}

const fmt = (v: number, step = 0.1) => {
  const d = Math.max(0, Math.min(4, Math.ceil(-Math.log10(step || 1) - 1e-9)));
  return Number(v.toFixed(d)).toString();
};

function inches(p: { unit?: string }): boolean {
  return p.unit === 'mm' && prefs().units === 'in';
}

function unitLabel(p: { unit?: string }): string {
  if (inches(p)) return 'in';
  return p.unit === 'deg' ? '°' : (p.unit ?? '');
}

/** Words and colour dots in a section heading. */
export function renderSummary(el: HTMLElement, parts: SummaryPart[]): void {
  el.replaceChildren(...parts.map((x) => (typeof x === 'string' ? x : h('i', { class: 'pf-sum-swatch', style: { background: rgbToHex(x.swatch) }, title: rgbToHex(x.swatch) }))));
  el.hidden = !parts.length;
}

export function createForm(schema: ParamSchema, initial: ParamValues, opts: FormOptions): Form {
  const controls: Control[] = [];
  let values = { ...initial };
  const root = h('form', { class: 'pf-form', onsubmit: (e: Event) => e.preventDefault() });

  const emit = (p: Param, v: ParamValue, final = true) => {
    values = { ...values, [p.name]: v };
    opts.onChange(p.name, v, final);
  };

  function field(p: Param, control: HTMLElement, set: (v: ParamValue) => void, inline = false): Control {
    const id = `pf-${p.name}`;
    // A field named like its group ("Shape" under "Shape") keeps its label for screen
    // readers only, so the heading is not shown twice.
    const echo = !inline && (p.group ?? '').trim().toLowerCase() === labelOf(p).trim().toLowerCase();
    const label = h('label', { class: `pf-field-label ${echo ? 'pf-sr-only' : ''}`, for: id, title: p.description ? `${p.description}\nDouble-click to reset.` : 'Double-click to reset.' }, labelOf(p));
    label.addEventListener('dblclick', () => {
      set(p.default as ParamValue);
      emit(p, p.default as ParamValue);
    });
    const row = h(
      'div',
      { class: `pf-field ${inline ? 'pf-field-inline' : ''}`, dataset: { param: p.name, type: p.type } },
      label,
      control,
      p.description && !inline ? h('p', { class: 'pf-help' }, p.description) : null,
    );
    control.querySelector('input,select,textarea,button')?.setAttribute('id', id);
    const c = { param: p, row, set };
    controls.push(c);
    return c;
  }

  function numberControl(p: NumberParam): Control {
    const slider = p.widget !== 'number' && p.min !== undefined && p.max !== undefined;
    const step = p.step ?? (p.type === 'integer' ? 1 : 0.1);
    const range = slider ? h('input', { type: 'range', class: 'pf-range', min: String(p.min), max: String(p.max), step: String(step), 'aria-label': labelOf(p) }) : null;
    const box = h('input', { type: 'number', class: 'pf-number', step: 'any', inputMode: 'decimal', 'aria-label': slider ? `${labelOf(p)}, exact value` : labelOf(p) });
    const unit = h('span', { class: 'pf-unit' });
    const toDisplay = (mm: number) => (inches(p) ? mm / MM_PER_IN : mm);
    const fromDisplay = (d: number) => (inches(p) ? d * MM_PER_IN : d);
    const set = (v: ParamValue) => {
      const n = Number(v);
      if (range) range.value = String(n);
      if (document.activeElement !== box) box.value = fmt(toDisplay(n), inches(p) ? step / 10 : step);
      unit.textContent = unitLabel(p);
      if (range) range.style.setProperty('--pf-fill', `${((n - p.min!) / (p.max! - p.min! || 1)) * 100}%`);
    };
    range?.addEventListener('input', () => {
      const v = clampNumber(p, Number(range.value));
      set(v);
      emit(p, v, false);
    });
    range?.addEventListener('change', () => emit(p, clampNumber(p, Number(range.value)), true));
    const commit = () => {
      const raw = Number(box.value.replace(',', '.'));
      if (!Number.isFinite(raw)) return set(values[p.name]!);
      const v = clampNumber(p, fromDisplay(raw));
      box.value = fmt(toDisplay(v), step);
      set(v);
      emit(p, v);
    };
    box.addEventListener('change', commit);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commit();
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const k = (e.shiftKey ? 10 : 1) * step * (e.key === 'ArrowUp' ? 1 : -1);
        const v = clampNumber(p, Number(values[p.name]) + k);
        set(v);
        box.value = fmt(toDisplay(v), step);
        emit(p, v);
      }
    });
    box.addEventListener('blur', () => set(values[p.name]!));
    const wrap = h('div', { class: `pf-number-row ${slider ? '' : 'pf-number-only'}` }, range, h('div', { class: 'pf-number-box' }, box, unit));
    return field(p, wrap, set);
  }

  function enumControl(p: EnumParam): Control {
    const widget = p.widget ?? (p.options.length <= 4 && p.options.every((o) => (o.label ?? String(o.value)).length <= 12) ? 'segmented' : 'select');
    if (widget === 'select') {
      const sel = h('select', { class: 'pf-select' }, ...p.options.map((o) => h('option', { value: String(o.value) }, o.label ?? String(o.value))));
      sel.addEventListener('change', () => {
        const o = p.options[sel.selectedIndex]!;
        emit(p, o.value);
      });
      return field(p, sel, (v) => (sel.selectedIndex = Math.max(0, p.options.findIndex((o) => String(o.value) === String(v)))));
    }
    const pictures = opts.optionPictures?.[p.name];
    const buttons = p.options.map((o) =>
      h(
        'button',
        {
          type: 'button',
          class: widget === 'cards' ? 'pf-card-option' : 'pf-seg',
          role: 'radio',
          title: o.description ?? '',
          onclick: () => {
            set(o.value);
            emit(p, o.value);
          },
        },
        widget === 'cards' && pictures?.[String(o.value)] ? h('img', { class: 'pf-card-picture', src: pictures[String(o.value)]!, alt: '', loading: 'lazy' }) : null,
        h('span', null, o.label ?? String(o.value)),
        widget === 'cards' && o.description ? h('small', null, o.description) : null,
      ),
    );
    const group = h('div', { class: widget === 'cards' ? `pf-cards ${pictures ? 'pf-cards-pictured' : ''}` : 'pf-segmented', role: 'radiogroup', 'aria-label': labelOf(p) }, ...buttons);
    // One tab stop for the group; arrow keys move the choice (a radio group).
    group.addEventListener('keydown', (e) => {
      const i = buttons.indexOf(e.target as HTMLButtonElement);
      const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (i < 0 || !dir) return;
      e.preventDefault();
      let j = i;
      do j = (j + dir + buttons.length) % buttons.length;
      while (buttons[j]!.hidden && j !== i);
      buttons[j]!.focus();
      buttons[j]!.click();
    });
    const set = (v: ParamValue) => {
      let any = false;
      buttons.forEach((b, i) => {
        const on = String(p.options[i]!.value) === String(v);
        any ||= on;
        b.classList.toggle('pf-on', on);
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (!any && buttons[0]) buttons[0].tabIndex = 0;
    };
    return field(p, group, set);
  }

  function boolControl(p: Param & { type: 'boolean' }): Control {
    const input = h('input', { type: 'checkbox', class: 'pf-switch', role: 'switch' });
    input.addEventListener('change', () => emit(p, input.checked));
    return field(p, input, (v) => (input.checked = Boolean(v)), true);
  }

  function stringControl(p: StringParam): Control {
    const input = p.multiline
      ? h('textarea', { class: 'pf-input pf-textarea', rows: 2, maxLength: p.maxLength ?? 500, placeholder: p.placeholder ?? '', spellcheck: false })
      : h('input', { type: 'text', class: 'pf-input', maxLength: p.maxLength ?? 200, placeholder: p.placeholder ?? '', spellcheck: false });
    input.addEventListener('input', () => emit(p, input.value, false));
    input.addEventListener('change', () => emit(p, input.value, true));
    return field(p, input, (v) => {
      if (input.value !== v) input.value = String(v);
    });
  }

  function colorControl(p: ColorParam): Control {
    const native = h('input', { type: 'color', class: 'pf-color-input', 'aria-label': `${labelOf(p)}: custom colour` });
    const hex = h('span', { class: 'pf-color-hex' });
    const row = h('div', { class: 'pf-color-row', role: 'group', 'aria-label': labelOf(p) });
    const custom = h('label', { class: 'pf-color-custom' }, native, hex);
    // The module's own palette when it has one, otherwise the filaments you own (Settings).
    let shownFor = '';
    let swatches: { c: RGB; el: HTMLButtonElement }[] = [];
    const named = (c: RGB) => prefs().filaments.find((f) => rgbToHex(f.color) === rgbToHex(c))?.name;
    function renderSwatches() {
      const list: RGB[] = p.palette?.length ? p.palette : prefs().filaments.map((f) => f.color);
      const key = JSON.stringify([list, prefs().filaments]);
      if (key === shownFor) return;
      shownFor = key;
      swatches = list.map((c) => {
        const name = named(c) ?? `${colourName(c)} (${rgbToHex(c).toUpperCase()})`;
        const el = h('button', {
          type: 'button',
          class: 'pf-swatch',
          title: name,
          'aria-label': name,
          style: { background: rgbToHex(c) },
          onclick: () => {
            set(c);
            emit(p, c);
          },
        });
        return { c, el };
      });
      row.replaceChildren(...swatches.map((x) => x.el), custom);
    }
    const set = (v: ParamValue) => {
      renderSwatches();
      const c = v as RGB;
      native.value = rgbToHex(c);
      hex.textContent = named(c) ?? rgbToHex(c).toUpperCase();
      swatches.forEach((s) => {
        const on = rgbToHex(s.c) === rgbToHex(c);
        s.el.classList.toggle('pf-on', on);
        s.el.setAttribute('aria-pressed', String(on));
      });
    };
    native.addEventListener('input', () => {
      const c = hexToRgb(native.value);
      hex.textContent = native.value.toUpperCase();
      emit(p, c, false);
    });
    native.addEventListener('change', () => emit(p, hexToRgb(native.value), true));
    renderSwatches();
    return field(p, row, set);
  }

  function fontControl(p: Param & { type: 'font' }): Control {
    const preview = h('span', { class: 'pf-font-button-sample' });
    const name = h('span', { class: 'pf-font-button-name' });
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'pf-font-button',
        onclick: async () => {
          const id = await pickFont(String(values[p.name]), opts.sampleText?.() ?? '', opts.host);
          if (id) {
            set(id);
            emit(p, id);
          }
        },
      },
      preview,
      name,
    );
    let shown = '';
    const set = (v: ParamValue) => {
      const id = String(v);
      name.textContent = fontLabel(id);
      if (id === shown) return;
      shown = id;
      fontPreview(id, 'Aa Bb 123', 22)
        .then((svg) => shown === id && preview.replaceChildren(svg))
        .catch(() => preview.replaceChildren());
    };
    return field(p, btn, set);
  }

  function symbolControl(p: SymbolParam): Control {
    const preview = h('span', { class: 'pf-font-button-sample' });
    const name = h('span', { class: 'pf-font-button-name' });
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'pf-font-button pf-symbol-button',
        onclick: async () => {
          const id = await pickSymbol(String(values[p.name] ?? ''), opts.host, p.optional ?? true);
          if (id === undefined || id === null) return;
          set(id);
          emit(p, id);
        },
      },
      preview,
      name,
    );
    let shown: string | null = null;
    const set = (v: ParamValue) => {
      const id = String(v ?? '');
      if (id === shown) return;
      shown = id;
      name.textContent = id ? id.replace(/^[a-z]+:/, '').replace(/-/g, ' ') : 'None';
      if (!id) return preview.replaceChildren(h('span', { class: 'pf-muted' }, 'Choose…'));
      void symbolPreview(id, 26).then((el) => shown === id && preview.replaceChildren(el));
    };
    return field(p, btn, set);
  }

  function vectorControl(p: VectorParam): Control {
    const n = p.default.length;
    const boxes = Array.from({ length: n }, (_, i) => {
      const b = h('input', { type: 'number', class: 'pf-number', step: 'any', 'aria-label': `${labelOf(p)} ${p.labels?.[i] ?? i + 1}` });
      b.addEventListener('change', () => {
        const next = boxes.map((x, j) => clampNumber(p, (inches(p) ? MM_PER_IN : 1) * Number(x.value || (values[p.name] as number[])[j])));
        set(next);
        emit(p, next);
      });
      return b;
    });
    const set = (v: ParamValue) => {
      const arr = v as number[];
      boxes.forEach((b, i) => (b.value = fmt((arr[i] ?? 0) / (inches(p) ? MM_PER_IN : 1), p.step ?? 0.1)));
    };
    const row = h('div', { class: 'pf-vector' }, ...boxes.map((b, i) => h('label', { class: 'pf-vector-item' }, h('small', null, p.labels?.[i] ?? 'XYZW'[i] ?? String(i + 1)), b)), h('span', { class: 'pf-unit' }, unitLabel(p)));
    return field(p, row, set);
  }

  function controlFor(p: Param): Control | null {
    if (p.hidden) return null;
    switch (p.type) {
      case 'number':
      case 'integer':
        return numberControl(p);
      case 'enum':
        return enumControl(p);
      case 'boolean':
        return boolControl(p);
      case 'string':
        return stringControl(p);
      case 'color':
        return colorControl(p);
      case 'font':
        return fontControl(p);
      case 'symbol':
        return symbolControl(p);
      case 'vector':
        return vectorControl(p);
    }
    return null;
  }

  const sums = new Map<string, HTMLElement>();
  /** Optional sections, in order, and the ones added this visit but not filled in yet. */
  const optional: { group: string; param: Param; add: string; sec: HTMLDetailsElement }[] = [];
  const added = new Set<string>();
  const inUse = (o: (typeof optional)[number]) =>
    added.has(o.group) || JSON.stringify(values[o.param.name] ?? null) !== JSON.stringify(coerceValue(o.param, undefined));
  let step = 0;
  for (const { group, params } of grouped(schema)) {
    const main = params.filter((p) => !p.advanced);
    const more = params.filter((p) => p.advanced);
    const body = h('div', { class: 'pf-group-body' });
    for (const p of main) {
      const c = controlFor(p);
      if (c) body.append(c.row);
    }
    if (more.length) {
      const extra = h('details', { class: 'pf-more' }, h('summary', null, 'More settings'));
      for (const p of more) {
        const c = controlFor(p);
        if (c) extra.append(c.row);
      }
      body.append(extra);
    }
    if (!body.childElementCount) continue;
    if (!group) {
      root.append(body);
      continue;
    }
    const sum = h('span', { class: 'pf-group-sum' });
    sums.set(group, sum);
    const head = h(
      'span',
      { class: 'pf-group-head' },
      schema.numbered ? h('span', { class: 'pf-group-step', 'aria-hidden': 'true' }, String(++step)) : null,
      h('span', { class: 'pf-group-title' }, h('span', null, group), sum),
    );
    const sec = h('details', { class: 'pf-group', open: !opts.collapsed?.has(group), dataset: { group } }, h('summary', null, head), body);
    sec.addEventListener('toggle', () => opts.onToggleGroup?.(group, sec.open));
    root.append(sec);
    const spec = groupSpec(schema, group)?.optional;
    const key = spec && schema.parameters.find((p) => p.name === spec.param);
    if (spec && key) {
      const o = { group, param: key, add: spec.add, sec };
      optional.push(o);
      body.append(
        h(
          'button',
          {
            type: 'button',
            class: 'pf-btn pf-btn-small pf-group-remove',
            onclick: () => {
              added.delete(group);
              emit(key, coerceValue(key, undefined));
              update(values);
            },
          },
          `Remove ${group.toLowerCase()}`,
        ),
      );
    }
  }
  // One "Add …" button after the last section of each run.
  const adders = new Map<string, HTMLButtonElement>();
  for (const o of optional) {
    const run = optional.filter((x) => x.add === o.add);
    if (run[run.length - 1] !== o) continue;
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'pf-btn pf-group-add',
        onclick: () => {
          const next = run.find((x) => !inUse(x));
          if (!next) return;
          added.add(next.group);
          next.sec.open = true;
          update(values);
          next.sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          next.sec.querySelector<HTMLElement>('.pf-group-body input,.pf-group-body select,.pf-group-body textarea,.pf-group-body button')?.focus({ preventScroll: true });
        },
      },
      `+ ${o.add}`,
    ) as HTMLButtonElement;
    o.sec.after(btn);
    adders.set(o.add, btn);
  }

  function update(next: ParamValues) {
    values = { ...next };
    for (const c of controls) {
      const v = values[c.param.name] ?? coerceValue(c.param, undefined);
      c.set(v);
      c.row.hidden = !isVisible(c.param, values);
    }
    // Hide "More settings" and groups whose fields are all hidden.
    root.querySelectorAll<HTMLElement>('.pf-more').forEach((m) => {
      m.hidden = ![...m.querySelectorAll<HTMLElement>('.pf-field')].some((f) => !f.hidden);
    });
    root.querySelectorAll<HTMLElement>('.pf-group').forEach((g) => {
      g.hidden = ![...g.querySelectorAll<HTMLElement>('.pf-field')].some((f) => !f.hidden);
    });
    for (const o of optional) if (!inUse(o)) o.sec.hidden = true;
    for (const [add, btn] of adders) btn.hidden = optional.every((o) => o.add !== add || inUse(o));
    if (opts.summaries) {
      const all = opts.summaries(values);
      for (const [group, el] of sums) renderSummary(el, all[group] ?? []);
    }
  }
  update(values);

  function mark(names: string[]) {
    const set = new Set(names);
    for (const c of controls) c.row.classList.toggle('pf-field-flagged', set.has(c.param.name));
  }

  function reveal(name: string) {
    const c = controls.find((x) => x.param.name === name);
    if (!c || c.row.hidden) return;
    for (let el = c.row.parentElement; el && el !== root; el = el.parentElement) if (el instanceof HTMLDetailsElement) el.open = true;
    c.row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    c.row.querySelector<HTMLElement>('input,select,textarea,button')?.focus({ preventScroll: true });
  }

  return { element: root, update, refreshUnits: () => update(values), mark, reveal };
}
