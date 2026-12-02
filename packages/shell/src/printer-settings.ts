/**
 * Settings → Printer and filament: the profile every build gets (bed, nozzle, layer
 * height, material, colour slots, fit offset) and the filaments offered in colour fields.
 */
import type { Material, PrinterProfile, RGB } from '@pf/core';
import { DENSITY, hexToRgb, rgbToHex } from '@pf/core';
import { BEDS, bed as bedById } from '@pf/plate';
import { h } from './dom';
import { dialog } from './overlay';
import type { Filament } from './prefs';
import { DEFAULT_FILAMENTS, prefs, setPrefs } from './prefs';

/** The profile the current preferences describe. */
export function printerProfile(): PrinterProfile {
  const p = prefs();
  const b = bedById(p.bed);
  return { bed: [b.size[0], b.size[1], b.height], nozzle: p.nozzle, layerHeight: p.layerHeight, material: p.material, slots: Math.max(1, p.slots), fitOffset: p.fitOffset, filament: 1.75 };
}

/** The name of a colour if it is one of your filaments. */
export function filamentName(c: RGB): string | undefined {
  const hex = rgbToHex(c);
  return prefs().filaments.find((f) => rgbToHex(f.color) === hex)?.name;
}

const field = (label: string, control: HTMLElement, help?: string) =>
  h('div', { class: 'pf-field' }, h('label', { class: 'pf-field-label' }, label), control, help ? h('p', { class: 'pf-help' }, help) : null);

export function openPrinterSettings(): void {
  const d = dialog({ title: 'Printer and filament' });
  const p = prefs();

  const bedSel = h('select', { class: 'pf-select' }, ...BEDS.filter((b) => b.kind === 'printer').map((b) => h('option', { value: b.id }, b.name)));
  bedSel.value = p.bed;
  bedSel.addEventListener('change', () => setPrefs({ bed: bedSel.value }));

  const select = <T extends string | number>(value: T, options: [T, string][], onChange: (v: T) => void) => {
    const s = h('select', { class: 'pf-select' }, ...options.map(([v, l]) => h('option', { value: String(v) }, l)));
    s.value = String(value);
    s.addEventListener('change', () => onChange(options[s.selectedIndex]![0]));
    return s;
  };
  const num = (value: number, min: number, max: number, step: number, onChange: (v: number) => void) => {
    const i = h('input', { type: 'number', class: 'pf-input', min: String(min), max: String(max), step: String(step), value: String(value) });
    i.addEventListener('change', () => {
      const v = Math.min(max, Math.max(min, Number(i.value)));
      if (!Number.isFinite(v)) return;
      onChange(v);
      i.value = String(v);
    });
    return i;
  };

  const materials = Object.keys(DENSITY) as Material[];
  d.body.append(
    h(
      'div',
      { class: 'pf-printer-grid' },
      field('Printer', bedSel, 'Sets the bed size for plate checks and splitting.'),
      field('Nozzle', select(p.nozzle, [[0.2, '0.2 mm'], [0.4, '0.4 mm'], [0.6, '0.6 mm'], [0.8, '0.8 mm']], (v) => setPrefs({ nozzle: v }))),
      field('Layer height', num(p.layerHeight, 0.04, 0.6, 0.02, (v) => setPrefs({ layerHeight: v })), 'mm. Used for colour-change heights and time estimates.'),
      field('Material', select(p.material, materials.map((m) => [m, m] as [Material, string]), (v) => setPrefs({ material: v })), 'For the weight estimate.'),
      field('Colour slots', num(p.slots, 1, 32, 1, (v) => setPrefs({ slots: Math.round(v) })), 'Filaments loaded at once: 4 for one AMS, 1 without one.'),
      field('Fit offset', num(p.fitOffset, -0.3, 0.5, 0.05, (v) => setPrefs({ fitOffset: v })), 'mm added to clearances that fit parts together. Print the fit-test card to find yours; 0 to start.'),
    ),
  );

  /* ------------------------------------------------------------ my filaments */
  const list = h('div', { class: 'pf-filament-list' });
  const render = () => {
    const fs = prefs().filaments;
    list.replaceChildren(
      ...fs.map((f, i) =>
        h(
          'div',
          { class: 'pf-filament' },
          h('i', { class: 'pf-sum-swatch', style: { background: rgbToHex(f.color) } }),
          h('span', null, f.name),
          h('button', { type: 'button', class: 'pf-btn pf-btn-small', 'aria-label': `Remove ${f.name}`, onclick: () => save(fs.filter((_, j) => j !== i)) }, 'Remove'),
        ),
      ),
    );
  };
  const save = (fs: Filament[]) => {
    setPrefs({ filaments: fs });
    render();
  };
  const colour = h('input', { type: 'color', class: 'pf-color-input', value: '#e0592a', 'aria-label': 'New filament colour' });
  const name = h('input', { type: 'text', class: 'pf-input', placeholder: 'Name, e.g. Galaxy black', maxLength: 40 });
  const add = h('button', {
    type: 'button',
    class: 'pf-btn',
    onclick: () => {
      const n = name.value.trim() || colour.value.toUpperCase();
      save([...prefs().filaments, { name: n, color: hexToRgb(colour.value) }]);
      name.value = '';
    },
  }, 'Add');
  d.body.append(
    h('h3', { class: 'pf-panel-title' }, 'My filaments'),
    h('p', { class: 'pf-help' }, 'Offered in every colour field, and named in exports. Add the spools you own.'),
    list,
    h('div', { class: 'pf-filament-add' }, colour, name, add),
    h('button', { type: 'button', class: 'pf-btn pf-btn-small', onclick: () => save(DEFAULT_FILAMENTS) }, 'Reset to the starting set'),
  );
  render();
  d.footer.append(h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => d.close() }, 'Done'));
}
