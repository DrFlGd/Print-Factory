/**
 * Make a batch: one design per line of a list (names for keychains, labels for bins) or per
 * row of a table whose first row names the settings, exported together as one zip.
 */
import type { BuildResult, ExportFormat, ModuleDefinition, Param, ParamValues } from '@pf/core';
import { coerceValue, labelOf } from '@pf/core';
import { buildZip } from '@pf/export';
import { h } from './dom';
import { dialog, toast } from './overlay';
import type { ExportFile } from './exporter';
import { FORMAT_LABELS } from './exporter';

export interface BatchOptions {
  def: ModuleDefinition;
  values: () => ParamValues;
  formats: ExportFormat[];
  /** Builds a variant in the background. */
  build(values: ParamValues): Promise<BuildResult | null>;
  /** Exports one built variant. */
  exportOne(format: ExportFormat, values: ParamValues, result: BuildResult): Promise<ExportFile>;
  save(name: string, data: Uint8Array, mime: string): Promise<void>;
  zipName: string;
}

/** Most variants a batch makes at once. */
export const BATCH_MAX = 200;

/** Splits a line of CSV or tab-separated text into cells (quotes allowed in CSV). */
export function cells(line: string): string[] {
  if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/**
 * The variants a text describes. A first row whose cells all name settings (by name or
 * label) makes a table; otherwise each line is a value of `listParam`.
 */
export function parseBatch(text: string, params: readonly Param[], listParam: string | undefined): { rows: Partial<ParamValues>[]; columns: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], columns: [] };
  const byName = (c: string) => params.find((p) => p.name.toLowerCase() === c.toLowerCase() || labelOf(p).toLowerCase() === c.toLowerCase());
  const head = cells(lines[0]!);
  const headed = head.length > 1 || (head.length === 1 && byName(head[0]!) && lines.length > 1 && (lines[0]!.includes(',') || lines[0]!.includes('\t')));
  if (headed && head.every((c) => byName(c))) {
    const cols = head.map((c) => byName(c)!);
    const rows = lines.slice(1).map((l) => {
      const row: Partial<ParamValues> = {};
      cells(l).forEach((v, i) => {
        const p = cols[i];
        if (p && v !== '') row[p.name] = coerceValue(p, p.type === 'number' || p.type === 'integer' ? Number(v) : p.type === 'boolean' ? /^(1|yes|true|on)$/i.test(v) : v);
      });
      return row;
    });
    return { rows, columns: cols.map((p) => p.name) };
  }
  const p = params.find((q) => q.name === listParam);
  if (!p) return { rows: [], columns: [] };
  return { rows: lines.map((l) => ({ [p.name]: coerceValue(p, l.trim()) })), columns: [p.name] };
}

export function openBatch(o: BatchOptions): void {
  let cancelled = false;
  const d = dialog({ title: 'Make a batch', wide: true, onClose: () => (cancelled = true) });
  const textParams = o.def.params.parameters.filter((p) => p.type === 'string' && !p.hidden);
  const listSel = h('select', { class: 'pf-select', 'aria-label': 'Each line sets' }, ...textParams.map((p) => h('option', { value: p.name }, `${labelOf(p)}${p.group ? ` (${p.group})` : ''}`)));
  const formatSel = h('select', { class: 'pf-select', 'aria-label': 'Format' }, ...o.formats.filter((f) => f !== 'zip').map((f) => h('option', { value: f }, FORMAT_LABELS[f].label)));
  const area = h('textarea', { class: 'pf-input pf-textarea pf-batch-text', rows: 8, spellcheck: false, placeholder: textParams.length ? 'Alice\nBen\nChloé' : 'width,height\n60,40\n80,50' }) as HTMLTextAreaElement;
  const status = h('p', { class: 'pf-help', role: 'status' });
  const go = h('button', { type: 'button', class: 'pf-btn pf-btn-primary' }, 'Make the batch') as HTMLButtonElement;
  const count = () => {
    const { rows, columns } = parseBatch(area.value, o.def.params.parameters, listSel.value);
    status.textContent = rows.length
      ? `${rows.length} design${rows.length === 1 ? '' : 's'}, each changing ${columns.map((c) => labelOf(o.def.params.parameters.find((p) => p.name === c)!)).join(', ')}.${rows.length > BATCH_MAX ? ` Only the first ${BATCH_MAX} are made.` : ''}`
      : 'Nothing to make yet.';
    go.disabled = !rows.length;
    return rows.slice(0, BATCH_MAX);
  };
  area.addEventListener('input', count);
  listSel.addEventListener('change', count);
  go.addEventListener('click', async () => {
    const rows = count();
    const format = formatSel.value as ExportFormat;
    go.disabled = true;
    const files: Record<string, Uint8Array | string> = {};
    const used = new Set<string>();
    let skipped = 0;
    for (let i = 0; i < rows.length && !cancelled; i++) {
      status.textContent = `Building ${i + 1} of ${rows.length}…`;
      const v = { ...o.values(), ...rows[i] } as ParamValues;
      const result = await o.build(v);
      if (!result || result.diagnostics?.some((x) => x.level === 'error')) {
        skipped++;
        continue;
      }
      const f = await o.exportOne(format, v, result);
      let name = f.name;
      for (let n = 2; used.has(name); n++) name = f.name.replace(/(\.[a-z0-9]+)$/i, `-${n}$1`);
      used.add(name);
      files[name] = f.data;
    }
    if (cancelled) return;
    if (!Object.keys(files).length) {
      status.textContent = 'None of these could be built. Check the values.';
      go.disabled = false;
      return;
    }
    await o.save(o.zipName, buildZip(files), 'application/zip');
    cancelled = true;
    toast(`Made ${Object.keys(files).length} files${skipped ? `; ${skipped} could not be built` : ''}.`, skipped ? 'warning' : 'success');
    d.close();
  });
  d.body.append(
    h('p', null, 'One design per line, all else as now. To change several settings, paste a table (from a spreadsheet, or comma-separated) whose first row names them.'),
    ...(textParams.length ? [h('label', { class: 'pf-field-label' }, 'Each line sets', listSel)] : []),
    area,
    h('label', { class: 'pf-field-label' }, 'Each design as', formatSel),
    status,
  );
  d.footer.append(
    h(
      'button',
      {
        type: 'button',
        class: 'pf-btn',
        onclick: () => {
          cancelled = true;
          d.close();
        },
      },
      'Cancel',
    ),
    go,
  );
  count();
}
