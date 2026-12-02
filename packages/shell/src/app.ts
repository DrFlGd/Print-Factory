/**
 * Mounts one module into a page: the common generator UI.
 *
 *   ┌ top bar: name · presets · undo/redo · open/save/share · settings ┐
 *   │ settings form      │ 3D or 2D stage            │ export, panels  │
 *   │ + module panels    │ status · diagnostics      │ about           │
 *   └────────────────────┴───────────────────────────┴─────────────────┘
 *
 * Everything a module gets for free lives here: the build loop, export, project files,
 * share links, autosave, presets, undo, the printer bed and theme. `mountModule` returns
 * a teardown that stops the worker and removes every listener, so the hub can switch
 * modules without leaks.
 */
import type { BuildResult, Diagnostic, ExportFormat, Host, InputValue, ModuleDefinition, ModuleUI, NumberParam, ParamValue, ParamValues, Preset } from '@pf/core';
import { applyPreset, boundsSize, coerceValue, coerceValues, defaults, estimate, fillSummary, formatEstimate, formatSize, groupName, labelOf as labelOfParam, partBounds, pictured, PRINTER_INPUT, printable, QUALITY_INPUT, triangleCount, translateParts } from '@pf/core';
import type { SummaryPart } from '@pf/core';
import { BEDS, bed as bedById, checkFit } from '@pf/plate';
import type { Bed } from '@pf/plate';
import { clearAutosave, decodeSettings, deleteUserPreset, encodeSettings, History, loadAutosave, makeProject, projectValues, readProject, saveAutosave, saveUserPreset, userPresets } from '@pf/project';
import type { DrawingView, Stage, ViewPreset } from '@pf/viewer';
import { createDrawingView, createStage, renderPicture } from '@pf/viewer';
import { append, h, icon, iconButton } from './dom';
import { createEngine } from './engine';
import { available, baseName, colourCount, exportFiles, formatLabel } from './exporter';
import { filamentName, openPrinterSettings, printerProfile } from './printer-settings';
import { createForm } from './form';
import { createGallery, wantsGallery } from './gallery';
import type { Gallery } from './gallery';
import { browserHost, readFile } from './host';
import { markdown } from './markdown';
import { customFontData, fontInputKey } from '@pf/text';
import { customSymbolSvg, symbolInputKey } from '@pf/symbols';
import { dialog, menu, prompt, toast } from './overlay';
import { openBatch } from './batch';
import { colourName } from './colour-name';
import { deleteDesign, listDesigns, OPEN_PROJECT, openLater, saveDesign } from './designs';
import type { Design } from './designs';
import { readMadeWith } from '@pf/export';
import { applyTheme, onPrefs, prefs, setPrefs, themeOf } from './prefs';

export interface MountOptions {
  host?: Host;
  /** Settings from a share link (the `s` token). */
  share?: string;
  /** Builds the link a share token opens; default: this page with `#/m/<id>?s=…`. */
  linkFor?: (token: string) => string;
  /** Shows a back button that calls this (the hub's gallery). */
  onHome?: () => void;
  /** Called when the settings change, with the new share token (the hub mirrors it in the URL). */
  onSettings?: (token: string) => void;
  /** Pre-rendered template thumbnails by preset id (`modules/<id>/presets/*.webp`). */
  presetThumbnails?: Record<string, string>;
  /** Pictures on choice cards, by parameter and option value (`modules/<id>/options/`). */
  optionThumbnails?: Record<string, Record<string, string>>;
  /** The link to another generator (the hub's `#/m/<id>`); without it, related generators aren't linked. */
  moduleLink?: (id: string) => string;
}

export interface Mounted {
  unmount(): void;
  /** For tests and the browser check. */
  readonly state: { values: ParamValues; result: BuildResult | null; building: boolean; error: string | null; builds: number };
  setValues(v: Partial<ParamValues>): void;
  exportFile(format: ExportFormat): Promise<{ name: string; bytes: number }>;
  /** Points the preview camera (for screenshots): a view, and how much closer than the fit. */
  view(preset: ViewPreset, zoom?: number): void;
  /** A PNG data URL of the model as the template gallery shows it (for `pnpm shots`). */
  picture(size?: number, view?: 'iso' | 'top'): Promise<string | null>;
}

/** The bed is a mid-grey build plate in both themes, so black and white parts both stand off it. */
const STAGE_THEMES = {
  light: { background: '#e9ecf0', bedColor: '#50545c', gridColor: '#686e78', gridMajorColor: '#8c939d' },
  dark: { background: '#1b1e23', bedColor: '#464a52', gridColor: '#5e646e', gridMajorColor: '#858c96' },
};

export function mountModule(target: HTMLElement, def: ModuleDefinition, opts: MountOptions = {}): Mounted {
  const host = opts.host ?? browserHost();
  const id = def.manifest.id;
  const cleanups: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(t: Window | Document, ev: K, fn: (e: WindowEventMap[K]) => void) => {
    t.addEventListener(ev, fn as EventListener);
    cleanups.push(() => t.removeEventListener(ev, fn as EventListener));
  };
  applyTheme();

  /* ---------------------------------------------------------------- state */
  let values: ParamValues = defaults(def.params);
  if (opts.share) {
    try {
      values = decodeSettings(def, opts.share);
    } catch (e) {
      toast((e as Error).message, 'warning');
    }
  }
  const inputs: Record<string, InputValue> = {};
  const transient = new Set<string>();
  // Undo covers the settings and the inputs (a picture, an SVG, a model): a step is both.
  type Step = { values: ParamValues; inputs: Record<string, unknown> };
  const snapshot = (): Step => ({ values, inputs: { ...inputs } });
  const history = new History<Step>(snapshot());
  let result: BuildResult | null = null;
  let error: string | null = null;
  let builds = 0;
  let building = false;
  let lastMs = 0;
  let bed: Bed = bedById(prefs().bed);
  const valueListeners = new Set<(v: ParamValues) => void>();
  const resultListeners = new Set<(r: BuildResult) => void>();
  const collapsedKey = `pf:collapsed:${id}`;
  let collapsed: Set<string>;
  try {
    const stored = localStorage.getItem(collapsedKey);
    // First visit: the sections the schema marks `collapsed` start folded.
    collapsed = stored ? new Set(JSON.parse(stored) as string[]) : new Set((def.params.groups ?? []).filter((g) => typeof g !== 'string' && g.collapsed).map(groupName));
  } catch {
    collapsed = new Set();
  }
  /** Section summaries: the schema's templates, then the module's own `summaries()`. */
  const summaries = (v: ParamValues): Record<string, SummaryPart[]> => {
    const out: Record<string, SummaryPart[]> = {};
    for (const g of def.params.groups ?? []) if (typeof g !== 'string' && g.summary) out[g.name] = fillSummary(g.summary, def.params, v);
    try {
      for (const [k, x] of Object.entries(def.summaries?.(v) ?? {})) out[k] = typeof x === 'string' ? [x] : x;
    } catch (e) {
      console.warn(e);
    }
    return out;
  };

  /* ---------------------------------------------------------------- layout */
  const undoBtn = iconButton('undo', 'Undo (Ctrl+Z)', () => undo());
  const redoBtn = iconButton('redo', 'Redo (Ctrl+Shift+Z)', () => redo());
  const presetsBtn = h('button', { type: 'button', class: 'pf-btn', 'aria-haspopup': 'menu' }, icon('star'), h('span', null, 'Presets'));
  presetsBtn.addEventListener('click', () => void openPresets());
  const settingsBtn = iconButton('settings', 'Settings', () => openSettings());
  const top = h(
    'header',
    { class: 'pf-top' },
    opts.onHome ? iconButton('back', 'All generators', () => opts.onHome!(), { class: 'pf-home' }) : null,
    h('div', { class: 'pf-title' }, h('h1', null, def.manifest.name), h('span', { class: 'pf-version' }, `v${def.manifest.version}`)),
    h(
      'div',
      { class: 'pf-top-actions' },
      presetsBtn,
      h('span', { class: 'pf-sep' }),
      undoBtn,
      redoBtn,
      h('span', { class: 'pf-sep' }),
      // On phones these two move into the settings menu, to leave room for the name.
      iconButton('open', 'Open project (Ctrl+O)', () => void openProject(), { class: 'pf-wide-only' }),
      iconButton('save', 'Save project (Ctrl+S)', () => void saveProject(), { class: 'pf-wide-only' }),
      iconButton('share', 'Copy share link', () => void share()),
      settingsBtn,
    ),
  );

  const left = h('aside', { class: 'pf-side pf-left', 'aria-label': 'Settings' });
  const right = h('aside', { class: 'pf-side pf-right', 'aria-label': 'Export' });
  const stageHost = h('div', { class: 'pf-stage-host' });
  const busy = h('span', { class: 'pf-busy', hidden: true }, h('span', { class: 'pf-spinner' }), 'Building…');
  const summary = h('span', { class: 'pf-summary' });
  const diagList = h('ul', { class: 'pf-diagnostics', 'aria-live': 'polite' });
  const viewToggle = h('div', { class: 'pf-segmented pf-view-toggle', role: 'radiogroup', 'aria-label': 'View', hidden: true });
  const tools = h(
    'div',
    { class: 'pf-stage-tools' },
    viewToggle,
    h(
      'div',
      { class: 'pf-tool-group' },
      iconButton('cube', 'Iso view', () => stage?.fit('iso')),
      iconButton('grid', 'Top view', () => stage?.fit('top')),
      iconButton('fit', 'Fit to view (double-click the stage)', () => (view === '2d' ? drawingView?.fit() : stage?.fit())),
      iconButton('wire', 'Wireframe', (e) => {
        wire = !wire;
        (e.currentTarget as HTMLElement).classList.toggle('pf-on', wire);
        stage?.setWireframe(wire);
      }),
      def.manifest.backlit
        ? iconButton('bulb', 'Lit from behind', (e) => {
            lit = !lit;
            (e.currentTarget as HTMLElement).classList.toggle('pf-on', lit);
            (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(lit));
            stage?.setBacklit(lit);
          }, { class: def.manifest.backlit === 'open' ? 'pf-on' : '' })
        : null,
    ),
  );
  const stageSection = h('section', { class: 'pf-stage', 'aria-label': 'Preview' }, stageHost, tools, h('div', { class: 'pf-status' }, busy, summary), diagList);
  // Phones: the main export stays in reach at the bottom of the screen.
  const mobileBar = h('div', { class: 'pf-mobile-bar' });
  const app = h('div', { class: 'pf-app', dataset: { module: id } }, top, h('main', { class: 'pf-main' }, left, stageSection, right), mobileBar);
  target.replaceChildren(app);

  /* ---------------------------------------------------------------- form */
  const textParam = def.params.parameters.find((p) => p.type === 'string');
  const form = createForm(def.params, values, {
    host,
    onChange: (name, v, final) => change({ [name]: v }, final),
    sampleText: () => (textParam ? String(values[textParam.name] ?? '') : ''),
    collapsed,
    summaries,
    ...(opts.optionThumbnails ? { optionPictures: opts.optionThumbnails } : {}),
    onToggleGroup(group, open) {
      if (open) collapsed.delete(group);
      else collapsed.add(group);
      try {
        localStorage.setItem(collapsedKey, JSON.stringify([...collapsed]));
      } catch {
        /* ignore */
      }
    },
  });
  left.append(form.element);
  const leftPanels = h('div', { class: 'pf-panels' });
  left.prepend(leftPanels);
  let gallery: Gallery | null = null;

  /* ---------------------------------------------------------------- export panel */
  const exportBox = h('div', { class: 'pf-export' });
  const bedSelect = h('select', { class: 'pf-select', 'aria-label': 'Printer' }, ...BEDS.filter((b) => (def.manifest.process === 'laser' ? b.kind === 'laser' : b.kind === 'printer')).map((b) => h('option', { value: b.id }, b.name)));
  if (![...bedSelect.options].some((o) => o.value === bed.id)) bed = bedById(bedSelect.options[0]?.value);
  bedSelect.value = bed.id;
  bedSelect.addEventListener('change', () => {
    bed = bedById(bedSelect.value);
    setPrefs({ bed: bed.id });
    stage?.setBed(def.manifest.process === 'laser' ? null : bed);
    if (result) show(result, false);
  });
  const rightPanels = h('div', { class: 'pf-panels' });
  // Print and assembly notes (info diagnostics) live here rather than over the model.
  const notesList = h('ul', { class: 'pf-notes' });
  const notesBox = h('details', { class: 'pf-group pf-notes-group', open: true, hidden: true }, h('summary', null, 'How to print'), h('div', { class: 'pf-group-body' }, notesList));
  const laser = def.manifest.process === 'laser';
  const about = def.readme ? h('details', { class: 'pf-group pf-about' }, h('summary', null, 'About this generator'), h('div', { class: 'pf-prose', innerHTML: markdown(def.readme) })) : null;
  const related = opts.moduleLink && def.manifest.related?.length
    ? h(
        'section',
        { class: 'pf-group-static pf-related' },
        h('h2', { class: 'pf-panel-title' }, 'Related generators'),
        h('ul', null, ...def.manifest.related.map((r) => h('li', null, h('a', { href: opts.moduleLink!(r.id) }, r.name), `: ${r.why}`))),
      )
    : null;
  append(
    right,
    [
      // Laser modules size their own sheet (a setting that reaches the build), so they get no
      // second sheet picker here.
      h(
        'section',
        { class: 'pf-group-static pf-export-section' },
        h('h2', { class: 'pf-panel-title' }, 'Export'),
        exportBox,
        h(
          'button',
          {
            type: 'button',
            class: 'pf-btn pf-btn-small pf-batch-btn',
            title: 'One design per line of a list or row of a table, in one zip',
            onclick: () =>
              openBatch({
                def,
                values: () => values,
                formats: available(def, result),
                build: (v) => api.preview(v),
                exportOne: (format, v, r) => exportFiles(format, { def, values: v, inputs, result: r, bed }),
                save: (name, data, mime) => host.saveFile(name, data, mime),
                zipName: `${baseName({ def, values })}-batch.zip`,
              }),
          },
          'Make a batch…',
        ), laser ? null : h('label', { class: 'pf-field-label', for: 'pf-printer' }, 'Printer'), laser ? null : bedSelect),
      notesBox,
      rightPanels,
      related,
      about,
      def.manifest.credits || def.manifest.license ? h('p', { class: 'pf-credits' }, [def.manifest.credits, def.manifest.license && `Licence: ${def.manifest.license}`].filter(Boolean).join(' · ')) : null,
    ],
  );
  bedSelect.id = 'pf-printer';

  const extraExports: Parameters<ModuleUI['addExport']>[0][] = [];
  function renderExports() {
    const formats = available(def, result);
    const blocked = (result?.diagnostics ?? []).some((d) => d.level === 'error') || Boolean(error);
    exportBox.replaceChildren(
      ...extraExports.map((x) =>
        h(
          'button',
          {
            type: 'button',
            class: 'pf-btn pf-export-btn pf-export-extra',
            disabled: blocked || building || !result,
            title: x.hint ?? '',
            onclick: () => {
              if (!result) return;
              Promise.resolve(x.run(result)).catch((e: unknown) => toast((e as Error).message, 'error'));
            },
          },
          icon('download'),
          h('span', null, x.label),
          x.hint ? h('small', null, x.hint) : null,
        ),
      ),
    );
    exportBox.prepend(
      ...def.manifest.exports.map((f, i) => {
        const l = formatLabel(f, result);
        return h(
          'button',
          {
            type: 'button',
            class: `pf-btn ${i === 0 ? 'pf-btn-primary' : ''} pf-export-btn`,
            disabled: blocked || building || !formats.includes(f),
            title: l.hint,
            dataset: { format: f },
            onclick: () => void doExport(f),
          },
          icon('download'),
          h('span', null, l.label),
          h('small', null, l.hint),
        );
      }),
    );
    const first = def.manifest.exports.find((f) => formats.includes(f)) ?? def.manifest.exports[0];
    mobileBar.replaceChildren();
    append(mobileBar, [
      first
        ? h('button', { type: 'button', class: 'pf-btn pf-btn-primary', disabled: blocked || building || !formats.includes(first), onclick: () => void doExport(first) }, icon('download'), h('span', null, `Download ${formatLabel(first, result).label}`))
        : null,
      h('button', { type: 'button', class: 'pf-btn', onclick: () => right.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, h('span', null, 'More formats')),
    ]);
  }

  /* ---------------------------------------------------------------- stage */
  let stage: Stage | null = null;
  let drawingView: DrawingView | null = null;
  let view: '3d' | '2d' = def.manifest.view ?? (def.manifest.process === 'laser' ? '2d' : '3d');
  let wire = false;
  let lit = def.manifest.backlit === 'open';
  try {
    stage = createStage(stageHost, STAGE_THEMES[themeOf()]);
    stage.setBed(def.manifest.process === 'laser' ? null : bed);
    if (lit) stage.setBacklit(true);
  } catch (e) {
    stageHost.append(h('p', { class: 'pf-stage-fallback' }, 'The 3D preview needs WebGL, which this browser has turned off. Export still works.'));
    console.warn(e);
  }
  function setView(v: '3d' | '2d') {
    view = v;
    stageSection.dataset.view = v;
    if (v === '2d' && !drawingView) drawingView = createDrawingView(stageHost);
    if (stage) stage.canvas.hidden = v !== '3d';
    if (drawingView) {
      drawingView.element.hidden = v !== '2d';
      if (v === '2d' && result?.drawing) {
        drawingView.setDrawing(result.drawing);
        drawingView.fit();
      }
    }
    viewToggle.querySelectorAll('button').forEach((b) => b.classList.toggle('pf-on', b.dataset.view === v));
  }
  viewToggle.append(
    ...(['3d', '2d'] as const).map((v) => h('button', { type: 'button', class: 'pf-seg', dataset: { view: v }, onclick: () => setView(v) }, v === '3d' ? '3D' : 'Drawing')),
  );
  setView(view);
  let printerKey = JSON.stringify(printerProfile());
  cleanups.push(
    onPrefs((p) => {
      applyTheme();
      stage?.setTheme(STAGE_THEMES[themeOf()]);
      form.refreshUnits();
      // A different printer can change the build (plate split, fit, colour slots).
      const k = JSON.stringify(printerProfile());
      if (k !== printerKey) {
        printerKey = k;
        if (p.bed !== bed.id && !laser) {
          bed = bedById(p.bed);
          if ([...bedSelect.options].some((o) => o.value === bed.id)) bedSelect.value = bed.id;
          stage?.setBed(bed);
        }
        schedule();
      }
    }),
  );
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  const onScheme = () => {
    applyTheme();
    stage?.setTheme(STAGE_THEMES[themeOf()]);
  };
  mq?.addEventListener('change', onScheme);
  cleanups.push(() => mq?.removeEventListener('change', onScheme));

  /* ---------------------------------------------------------------- build loop */
  const engine = createEngine(def.createWorker);
  engine.onLog((t) => console.info(`[${id}]`, t));
  cleanups.push(() => engine.dispose());
  let scheduled = false;
  /** The next build is for a slider still moving: modules may build it coarse. */
  let draft = false;
  let builtDraft = false;
  /** Clearances get the printer's fit offset (Settings), kept within the field's lower limit. */
  const clearances = def.params.parameters.filter((p): p is NumberParam => (p.type === 'number' || p.type === 'integer') && Boolean(p.clearance));
  const withFitOffset = (v: ParamValues): ParamValues => {
    const off = printerProfile().fitOffset;
    if (!off || !clearances.length || laser) return v;
    const out = { ...v };
    for (const p of clearances) out[p.name] = Math.max(Math.min(0, p.min ?? 0), Number(v[p.name]) + off);
    return out;
  };
  const draftValues: ParamValues = Object.fromEntries(def.params.parameters.filter((p) => p.draft !== undefined).map((p) => [p.name, p.draft as ParamValue]));

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      void rebuild();
    });
  }

  function persistentInputs(): Record<string, InputValue> {
    const out: Record<string, InputValue> = {};
    for (const [k, v] of Object.entries(inputs)) if (!transient.has(k)) out[k] = v;
    return out;
  }

  async function rebuild() {
    building = true;
    busy.hidden = false;
    renderExports();
    try {
      // The printer profile and draft quality ride along as inputs: never saved, never in links.
      const thisDraft = draft;
      // While dragging, detail settings drop to their `draft` value (the form keeps the real one).
      const buildValues = withFitOffset(thisDraft ? { ...values, ...draftValues } : values);
      const out = await engine.build(buildValues, { ...inputs, [PRINTER_INPUT]: printerProfile(), [QUALITY_INPUT]: thisDraft ? 'draft' : 'full' });
      if (!out) return;
      builtDraft = thisDraft;
      error = null;
      lastMs = out.ms;
      builds++;
      show(out.result, true);
    } catch (e) {
      error = (e as Error).message || String(e);
      showDiagnostics([{ level: 'error', message: error }]);
      if (result) stageSection.classList.add('pf-stale');
      summary.textContent = result ? 'Build failed. Showing the last model that worked.' : 'Build failed';
    } finally {
      if (!engine.busy) {
        building = false;
        busy.hidden = true;
        renderExports();
      }
    }
  }

  function show(r: BuildResult, fresh: boolean) {
    // Settings that cannot be built: keep the last good model on the stage, dimmed, and
    // say which setting is the problem, instead of an empty bed.
    const failed = (r.diagnostics ?? []).some((d) => d.level === 'error') && !printable(r.parts).length && !r.drawing?.layers.length;
    if (failed && result && (printable(result.parts).length || result.drawing?.layers.length)) {
      result = { ...result, diagnostics: r.diagnostics };
      stageSection.classList.add('pf-stale');
      summary.textContent = 'These settings can’t be built. Showing the last model that worked.';
      showDiagnostics(r.diagnostics ?? []);
      renderExports();
      if (fresh) resultListeners.forEach((cb) => cb(r));
      return;
    }
    stageSection.classList.remove('pf-stale');
    result = r;
    const parts = r.parts;
    let shift: [number, number, number] = [0, 0, 0];
    if (parts.length && def.manifest.process !== 'laser') {
      // Sit the model in the middle of the bed for display; exports re-centre on their own.
      const b = partBounds(printable(parts).length ? printable(parts) : parts);
      shift = [bed.size[0] / 2 - (b.min[0] + b.max[0]) / 2, bed.size[1] / 2 - (b.min[1] + b.max[1]) / 2, -b.min[2]];
      translateParts(parts, ...shift);
    }
    stage?.setParts(parts);
    // Handles move with the parts (which are moved in place each time).
    if (r.handles) for (const g of r.handles) g.at = [g.at[0] + shift[0], g.at[1] + shift[1], g.at[2] + shift[2]];
    stage?.setHandles(r.handles ?? [], (param, value) => change({ [param]: value }));
    const hasDrawing = Boolean(r.drawing?.layers.length);
    viewToggle.hidden = !(hasDrawing && parts.length);
    if (hasDrawing && !parts.length && view !== '2d') setView('2d');
    if (!hasDrawing && view === '2d') setView('3d');
    if (drawingView && r.drawing) drawingView.setDrawing(r.drawing);
    const pr = printable(parts);
    const size = pr.length ? formatSize(boundsSize(partBounds(pr))) : '';
    // Filament, weight and time for every 3D module, unless its own summary already weighs it.
    const estimated = pr.length && !laser ? estimate(pr, printerProfile()) : null;
    const est = estimated && !/\d\s?g\b/.test(r.summary ?? '') ? formatEstimate(estimated) : '';
    summary.textContent = [r.summary ?? size, est, builtDraft ? 'draft preview' : '', pr.length ? `${triangleCount(pr).toLocaleString()} triangles` : '', lastMs ? `${Math.round(lastMs)} ms` : ''].filter(Boolean).join(' · ');
    // Hovering the status line splits the weight by colour, for multicolour prints.
    const perColour =
      estimated && estimated.byColour.length > 1
        ? `\n${estimated.byColour.map((c) => `${filamentName(c.color) ?? colourName(c.color)}: ${c.grams < 10 ? c.grams.toFixed(1) : Math.round(c.grams)} g`).join('\n')}`
        : '';
    summary.title = est || perColour ? `Filament, weight and time are estimates for typical slicer settings (2 walls, 15 % infill).${perColour}` : '';
    const diags = [...(r.diagnostics ?? []), ...(laser ? [] : checkFit(parts, bed)), ...slotWarning(r)];
    showDiagnostics(diags);
    renderExports();
    if (fresh) resultListeners.forEach((cb) => cb(r));
  }

  /** More colours than the printer loads at once. */
  function slotWarning(r: BuildResult): Diagnostic[] {
    if (laser) return [];
    const n = colourCount(r);
    const slots = printerProfile().slots;
    if (n <= slots) return [];
    return [
      {
        level: 'warning',
        message:
          slots === 1
            ? `This design uses ${n} colours and your printer loads one at a time: pause at the colour layers to swap filament, or change Colour slots in Settings.`
            : `This design uses ${n} colours and your printer loads ${slots} at once: some colours will need a manual swap. Colour slots are in Settings.`,
      },
    ];
  }

  const DIAG_ICONS = { info: 'info', warning: 'alert', error: 'stop' } as const;
  const paramsOf = (d: Diagnostic) => (d.param === undefined ? [] : Array.isArray(d.param) ? d.param : [d.param]);

  function showDiagnostics(list: Diagnostic[]) {
    // Warnings and errors stay on the stage; print notes go to the "How to print" section.
    const onStage = list.filter((d) => d.level !== 'info');
    const notes = list.filter((d) => d.level === 'info');
    diagList.replaceChildren(
      ...onStage.map((d) => {
        const names = paramsOf(d);
        const li = h(
          'li',
          { class: `pf-diag pf-diag-${d.level}`, role: d.level === 'error' ? 'alert' : undefined },
          icon(DIAG_ICONS[d.level], 16),
          h('span', null, d.message),
          names.length ? h('button', { type: 'button', class: 'pf-diag-action', onclick: () => form.reveal(names[0]!) }, 'Show setting') : null,
          d.level === 'error' && history.canUndo ? h('button', { type: 'button', class: 'pf-diag-action', onclick: () => undo() }, 'Undo last change') : null,
        );
        return li;
      }),
    );
    form.mark(onStage.flatMap(paramsOf));
    notesList.replaceChildren(...notes.map((d) => h('li', null, d.message)));
    notesBox.hidden = !notes.length;
  }

  /* ---------------------------------------------------------------- changes */
  let autosaveTimer = 0;
  /** Custom fonts and symbols live only in this page; hand their data to the build. */
  function carryCustom(next: ParamValues) {
    for (const p of def.params.parameters) {
      const id = String(next[p.name] ?? '');
      if (!id.startsWith('custom:')) continue;
      if (p.type === 'font' && !inputs[fontInputKey(id)]) {
        const data = customFontData(id);
        if (data) inputs[fontInputKey(id)] = data;
      }
      if (p.type === 'symbol' && !inputs[symbolInputKey(id)]) {
        const svg = customSymbolSvg(id);
        if (svg) inputs[symbolInputKey(id)] = svg;
      }
    }
  }

  function change(patch: Partial<ParamValues>, final = true, record = true) {
    draft = !final;
    const next = { ...values };
    for (const [k, v] of Object.entries(patch)) {
      const p = def.params.parameters.find((x) => x.name === k);
      if (p && v !== undefined) next[k] = coerceValue(p, v);
    }
    carryCustom(next);
    values = next;
    if (record) {
      history.push(snapshot());
      if (final) history.seal();
    }
    form.update(values);
    updateHistoryButtons();
    valueListeners.forEach((cb) => cb(values));
    schedule();
    clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(() => {
      void saveAutosave(host.storage, def, values, persistentInputs());
      opts.onSettings?.(encodeSettings(def, values));
    }, 400);
  }

  function replaceAll(v: ParamValues, record = true) {
    draft = false;
    values = coerceValues(def.params, v);
    if (record) {
      history.seal();
      history.push(snapshot());
      history.seal();
    }
    form.update(values);
    updateHistoryButtons();
    valueListeners.forEach((cb) => cb(values));
    schedule();
    void saveAutosave(host.storage, def, values, persistentInputs());
    opts.onSettings?.(encodeSettings(def, values));
  }

  function updateHistoryButtons() {
    undoBtn.disabled = !history.canUndo;
    redoBtn.disabled = !history.canRedo;
  }
  function restore(step: Step | undefined) {
    if (!step) return;
    for (const k of Object.keys(inputs)) delete inputs[k];
    Object.assign(inputs, step.inputs);
    replaceAll(step.values, false);
  }
  const undo = () => restore(history.undo());
  const redo = () => restore(history.redo());

  /* ---------------------------------------------------------------- presets */
  async function openPresets() {
    const mine = await userPresets(host.storage, id);
    // With a gallery the built-in templates live there; this menu keeps yours.
    const builtIn: Preset[] = gallery ? [] : (def.presets ?? []);
    menu(presetsBtn, [
      ...builtIn.map((p) => ({ label: p.name, hint: p.description, onSelect: () => replaceAll(applyPreset(def.params, p)) })),
      ...mine.map((p, i) => ({
        label: p.name,
        hint: 'Saved by you',
        separator: i === 0 && builtIn.length > 0,
        onSelect: () => replaceAll(applyPreset(def.params, p)),
        aside: {
          label: `Delete ${p.name}`,
          onSelect: async () => {
            await deleteUserPreset(host.storage, id, p.id);
            toast(`Deleted “${p.name}”.`);
          },
        },
      })),
      {
        label: 'Save current settings as a preset…',
        separator: true,
        onSelect: async () => {
          const name = await prompt('Save preset', 'Name', '');
          if (!name) return;
          await saveUserPreset(host.storage, def, name, values);
          toast(`Saved “${name}”.`, 'success');
        },
      },
      {
        label: 'Reset to defaults',
        onSelect: () => {
          replaceAll(defaults(def.params));
          void clearAutosave(host.storage, def);
        },
      },
    ]);
  }

  /* ---------------------------------------------------------------- settings */
  function openSettings() {
    const p = prefs();
    menu(
      settingsBtn,
      [
        { label: `Theme: ${p.theme === 'system' ? 'match system' : p.theme}`, hint: 'Light, dark or system', onSelect: () => setPrefs({ theme: p.theme === 'system' ? 'light' : p.theme === 'light' ? 'dark' : 'system' }) },
        { label: `Units: ${p.units === 'mm' ? 'millimetres' : 'inches'}`, hint: 'How lengths are shown; files are always mm', onSelect: () => setPrefs({ units: p.units === 'mm' ? 'in' : 'mm' }) },
        { label: 'Printer and filament…', hint: 'Bed, nozzle, colour slots, fit, my filaments', onSelect: () => openPrinterSettings() },
        { label: 'Open project…', hint: 'Ctrl+O', separator: true, onSelect: () => void openProject() },
        { label: 'Save project', hint: 'Ctrl+S', onSelect: () => void saveProject() },
        { label: 'Save to My designs…', hint: 'Kept in this browser, with earlier versions', separator: true, onSelect: () => void saveToDesigns() },
        { label: 'My designs…', hint: 'Open or compare what you saved', onSelect: () => void openDesigns() },
      ],
      'Settings',
    );
  }

  /* ---------------------------------------------------------------- my designs */
  let designName = '';
  const currentPicture = async () => {
    const parts = result ? pictured(result.parts, def.manifest.gallery?.parts) : [];
    return parts.length ? renderPicture(parts, { width: 240, height: 240, view: def.manifest.gallery?.view ?? 'iso' }) : undefined;
  };
  async function saveToDesigns() {
    const name = await prompt('Save to My designs', 'Name', designName || def.manifest.name, 'Save');
    if (!name) return;
    try {
      const d = await saveDesign(id, name, makeProject(def, values, persistentInputs(), name), await currentPicture());
      designName = d.name;
      toast(d.versions.length > 1 ? `Saved ${d.name}, version ${d.versions.length}.` : `Saved ${d.name} to My designs.`, 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }

  /** Settings that differ between two sets of values, as label, this and that. */
  function differences(a: ParamValues, b: ParamValues): [string, string, string][] {
    const show = (p: (typeof def.params.parameters)[number], v: unknown) => {
      if (p.type === 'enum') return p.options.find((o) => String(o.value) === String(v))?.label ?? String(v);
      if (p.type === 'color') return Array.isArray(v) ? `#${(v as number[]).map((x) => x.toString(16).padStart(2, '0')).join('')}` : String(v);
      if (p.type === 'boolean') return v ? 'on' : 'off';
      if (typeof v === 'number') return `${Number(v.toFixed(3))}${'unit' in p && p.unit ? ` ${p.unit === 'deg' ? '°' : p.unit}` : ''}`;
      return String(v ?? '') || '(empty)';
    };
    return def.params.parameters
      .filter((p) => JSON.stringify(a[p.name]) !== JSON.stringify(b[p.name]))
      .map((p) => [labelOfParam(p), show(p, a[p.name]), show(p, b[p.name])]);
  }

  async function compare(d: Design, i: number) {
    const v = d.versions[i]!;
    const theirs = projectValues(def, v.project);
    const diff = differences(values, theirs);
    const c = dialog({ title: `Compare with ${d.name}`, wide: true });
    const now = await currentPicture();
    c.body.append(
      h(
        'div',
        { class: 'pf-compare' },
        h('figure', null, now ? h('img', { src: now, alt: 'Your design now' }) : null, h('figcaption', null, 'Now')),
        h('figure', null, v.picture ? h('img', { src: v.picture, alt: `${d.name}, saved` }) : null, h('figcaption', null, `${d.name}, ${new Date(v.saved).toLocaleString()}`)),
      ),
      diff.length
        ? h('table', { class: 'pf-compare-table' }, h('thead', null, h('tr', null, h('th', null, 'Setting'), h('th', null, 'Now'), h('th', null, 'Saved'))), h('tbody', null, ...diff.map(([l, x, y]) => h('tr', null, h('td', null, l), h('td', null, x), h('td', null, y)))))
        : h('p', null, 'The settings are the same.'),
    );
    c.footer.append(
      h('button', { type: 'button', class: 'pf-btn', onclick: () => c.close() }, 'Keep mine'),
      h(
        'button',
        {
          type: 'button',
          class: 'pf-btn pf-btn-primary',
          onclick: () => {
            c.close();
            void loadProjectText(JSON.stringify(v.project));
            designName = d.name;
          },
        },
        'Open the saved one',
      ),
    );
  }

  async function openDesigns() {
    const list = await listDesigns(id);
    const d = dialog({ title: 'My designs', wide: true });
    const render = (items: Design[]) => {
      if (!items.length) {
        d.body.replaceChildren(h('p', null, 'Nothing saved yet. Use Save to My designs in the Settings menu; saving again under the same name keeps the earlier version.'));
        return;
      }
      d.body.replaceChildren(
        h(
          'ul',
          { class: 'pf-designs' },
          ...items.map((x) =>
            h(
              'li',
              { class: 'pf-design' },
              x.versions[0]?.picture ? h('img', { src: x.versions[0].picture, alt: '' }) : h('span', { class: 'pf-design-blank' }),
              h(
                'div',
                { class: 'pf-design-body' },
                h('strong', null, x.name),
                h('small', null, `${new Date(x.versions[0]!.saved).toLocaleString()}${x.versions.length > 1 ? ` · ${x.versions.length} versions` : ''}`),
                h(
                  'div',
                  { class: 'pf-design-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'pf-btn pf-btn-small pf-btn-primary',
                      onclick: () => {
                        d.close();
                        designName = x.name;
                        void loadProjectText(JSON.stringify(x.versions[0]!.project));
                      },
                    },
                    'Open',
                  ),
                  h('button', { type: 'button', class: 'pf-btn pf-btn-small', onclick: () => void compare(x, 0) }, 'Compare'),
                  x.versions.length > 1
                    ? h(
                        'select',
                        {
                          class: 'pf-select pf-select-small',
                          'aria-label': `Earlier versions of ${x.name}`,
                          onchange: (e: Event) => {
                            const i = Number((e.target as HTMLSelectElement).value);
                            if (i > 0) void compare(x, i);
                            (e.target as HTMLSelectElement).value = '0';
                          },
                        },
                        h('option', { value: '0' }, 'Earlier versions…'),
                        ...x.versions.slice(1).map((v, i) => h('option', { value: String(i + 1) }, new Date(v.saved).toLocaleString())),
                      )
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'pf-btn pf-btn-small pf-danger',
                      'aria-label': `Delete ${x.name}`,
                      onclick: async () => {
                        await deleteDesign(x.id);
                        render(await listDesigns(id));
                      },
                    },
                    'Delete',
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    };
    render(list);
    d.footer.append(h('button', { type: 'button', class: 'pf-btn', onclick: () => d.close() }, 'Done'));
  }

  /* ---------------------------------------------------------------- projects and sharing */
  async function saveProject() {
    const name = `${baseName({ def, values })}.project.json`;
    await host.saveFile(name, JSON.stringify(makeProject(def, values, persistentInputs()), null, 2), 'application/json');
  }

  async function loadProjectText(text: string) {
    try {
      const p = readProject(text, def);
      for (const k of Object.keys(inputs)) delete inputs[k];
      Object.assign(inputs, p.inputs ?? {});
      replaceAll(projectValues(def, p));
      toast(`Opened ${p.name ?? 'project'}.`, 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }

  async function openProject() {
    const f = await host.openFile('.json,application/json,.3mf,.zip');
    if (!f) return;
    if (!(await openDesign(f.name, f.bytes))) toast(`${f.name} wasn’t made with Print Factory, so it has no settings to open.`, 'warning');
  }

  /**
   * Opens a project file, or the design inside a 3MF or "Everything" zip Print Factory
   * exported. A design from another generator opens there (through the hub). False when
   * the file holds no design.
   */
  async function openDesign(name: string, bytes: Uint8Array): Promise<boolean> {
    if (/\.json$/i.test(name)) {
      await loadProjectText(new TextDecoder().decode(bytes));
      return true;
    }
    if (!/\.(3mf|zip)$/i.test(name)) return false;
    const made = readMadeWith(bytes);
    if (!made) return false;
    if (made.module !== id) {
      if (!opts.moduleLink) {
        toast(`${name} was made with another generator (${made.module}).`, 'warning');
        return true;
      }
      // A project that is too big for session storage still sends its settings in the link.
      if (made.project) openLater(made.project);
      location.href = `${opts.moduleLink(made.module)}${made.settings ? `?s=${made.settings}` : ''}`;
      return true;
    }
    if (made.project) await loadProjectText(made.project);
    else if (made.settings) {
      try {
        replaceAll(decodeSettings(def, made.settings));
        toast(`Opened the design in ${name}.`, 'success');
      } catch (e) {
        toast((e as Error).message, 'error');
      }
    }
    return true;
  }
  /** A project handed over by the hub (My designs) or another generator's drop. */
  function handedProject(): string | null {
    try {
      const handed = sessionStorage.getItem(OPEN_PROJECT);
      if (handed && (JSON.parse(handed) as { module?: string }).module === id) {
        sessionStorage.removeItem(OPEN_PROJECT);
        return handed;
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  async function share() {
    const token = encodeSettings(def, values);
    const link = opts.linkFor ? opts.linkFor(token) : `${location.href.split('#')[0]}#/m/${id}${token ? `?s=${token}` : ''}`;
    try {
      await navigator.clipboard.writeText(link);
      toast(Object.keys(persistentInputs()).length ? 'Link copied. Images and imported files are not in links: save a project to keep them.' : 'Link copied.', 'success');
    } catch {
      void prompt('Share link', 'Copy this link', link, 'Done');
    }
  }

  async function doExport(f: ExportFormat): Promise<{ name: string; bytes: number }> {
    if (!result) throw new Error('Nothing built yet.');
    const file = await exportFiles(f, { def, values, inputs, result, bed, thumbnail: stage ? () => stage!.capture(512) : undefined });
    await host.saveFile(file.name, file.data, file.mime);
    return { name: file.name, bytes: typeof file.data === 'string' ? file.data.length : file.data.byteLength };
  }

  /* ---------------------------------------------------------------- keys and drop */
  listen(window, 'keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const typing = (e.target as HTMLElement)?.matches?.('input[type=text],textarea,input[type=search]');
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !typing) {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (k === 'y' && !typing) {
      e.preventDefault();
      redo();
    } else if (k === 's') {
      e.preventDefault();
      void saveProject();
    } else if (k === 'o') {
      e.preventDefault();
      void openProject();
    } else if (k === 'e') {
      e.preventDefault();
      const f = available(def, result)[0];
      if (f) void doExport(f);
    }
  });
  app.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) {
      e.preventDefault();
      app.classList.add('pf-dropping');
    }
  });
  app.addEventListener('dragleave', (e) => {
    if (e.target === app) app.classList.remove('pf-dropping');
  });
  app.addEventListener('drop', async (e) => {
    app.classList.remove('pf-dropping');
    const f = e.dataTransfer?.files?.[0];
    if (!f) return;
    e.preventDefault();
    if (/\.(json|3mf|zip)$/i.test(f.name) && (await openDesign(f.name, new Uint8Array(await f.arrayBuffer())))) return;
    dropHandlers.forEach((cb) => cb(f));
  });
  const dropHandlers = new Set<(f: File) => void>();
  // Paste a picture or SVG anywhere outside a text box: it goes where a dropped file would.
  listen(window, 'paste', (e) => {
    const ev = e as ClipboardEvent;
    const t = ev.target as HTMLElement | null;
    if (ev.defaultPrevented || !dropHandlers.size || t?.closest?.('input,textarea,[contenteditable=""],[contenteditable="true"]')) return;
    const cb = ev.clipboardData;
    if (!cb) return;
    let file = [...cb.items].find((i) => i.kind === 'file' && i.type.startsWith('image/'))?.getAsFile() ?? null;
    const text = file ? '' : cb.getData('text/plain').trim();
    if (!file && /^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(text)) file = new File([text], 'pasted.svg', { type: 'image/svg+xml' });
    if (!file) return;
    ev.preventDefault();
    const named = file.name && file.name !== 'image.png' ? file : new File([file], `pasted.${file.type.split('/')[1]?.replace('svg+xml', 'svg') ?? 'png'}`, { type: file.type });
    dropHandlers.forEach((h) => h(named));
    toast('Pasted.', 'success');
  });

  /* ---------------------------------------------------------------- background previews */
  // Their own worker, so a preview never holds up the build on show.
  let previewEngine: ReturnType<typeof createEngine> | null = null;
  cleanups.push(() => previewEngine?.dispose());

  /* ---------------------------------------------------------------- module UI */
  const api: ModuleUI = {
    host,
    values: () => values,
    set: (name, v) => change({ [name]: v }),
    setMany: (v) => change(v),
    setInput(key, value, o) {
      const before = inputs[key];
      if (value === undefined) delete inputs[key];
      else inputs[key] = value;
      if (o?.persist === false) transient.add(key);
      else transient.delete(key);
      // Choosing, replacing or removing a picture is a step undo can take back.
      if (o?.persist !== false && before !== value) {
        history.seal();
        history.push(snapshot());
        history.seal();
        updateHistoryButtons();
      }
      schedule();
      void saveAutosave(host.storage, def, values, persistentInputs());
    },
    getInput: <T>(key: string) => inputs[key] as T | undefined,
    panel({ title, side = 'left', id: pid, collapsed: fold }) {
      const body = h('div', { class: 'pf-group-body' });
      const sec = h('details', { class: 'pf-group pf-module-panel', open: !fold, dataset: { panel: pid ?? title } }, h('summary', null, title), body);
      (side === 'left' ? leftPanels : rightPanels).append(sec);
      return body;
    },
    onValues(cb) {
      valueListeners.add(cb);
      return () => valueListeners.delete(cb);
    },
    onResult(cb) {
      resultListeners.add(cb);
      return () => resultListeners.delete(cb);
    },
    toast,
    onDrop(cb) {
      const fn = (f: File) => void readFile(f).then(cb);
      dropHandlers.add(fn);
      return () => dropHandlers.delete(fn);
    },
    rebuild: schedule,
    async preview(v) {
      previewEngine ??= createEngine(def.createWorker);
      const next = { ...values };
      for (const [k, x] of Object.entries(v)) {
        const p = def.params.parameters.find((q) => q.name === k);
        if (p && x !== undefined) next[k] = coerceValue(p, x);
      }
      const out = await previewEngine.build(withFitOffset(next), { ...inputs, [PRINTER_INPUT]: printerProfile() });
      return out?.result ?? null;
    },
    picture: (parts, o) => renderPicture(parts, o),
    view3d(preset) {
      if (view !== '3d') setView('3d');
      // The print bed would hide the reverse face from below.
      stage?.setBed(preset === 'bottom' ? null : (def.manifest.process === 'laser' ? null : bed));
      stage?.fit(preset);
    },
    orbit3d(phase) {
      if (view !== '3d') setView('3d');
      stage?.setBed(null);
      stage?.orbit(phase);
    },
    addExport(x) {
      extraExports.push(x);
      renderExports();
      return () => {
        const i = extraExports.indexOf(x);
        if (i >= 0) extraExports.splice(i, 1);
        renderExports();
      };
    },
  };

  /* ---------------------------------------------------------------- template gallery */
  if (wantsGallery(def)) {
    gallery = createGallery({
      def,
      values: () => values,
      apply: (p) => replaceAll(applyPreset(def.params, p)),
      ...(opts.presetThumbnails ? { thumbnails: opts.presetThumbnails } : {}),
      preview: (v) => api.preview(v),
      picture: (parts, o) => renderPicture(parts, o),
    });
    const sec = h('details', { class: 'pf-group pf-module-panel', open: !collapsed.has('Templates'), dataset: { panel: 'templates' } }, h('summary', null, 'Start from a template'), h('div', { class: 'pf-group-body' }, gallery.element));
    sec.addEventListener('toggle', () => {
      if (sec.open) collapsed.delete('Templates');
      else collapsed.add('Templates');
      try {
        localStorage.setItem(collapsedKey, JSON.stringify([...collapsed]));
      } catch {
        /* ignore */
      }
    });
    leftPanels.prepend(sec);
    const g = gallery;
    valueListeners.add(() => g.refresh());
    cleanups.push(() => g.dispose());
  }

  /* ---------------------------------------------------------------- start */
  updateHistoryButtons();
  renderExports();
  let teardown: void | (() => void);
  const start = async () => {
    const handed = handedProject();
    if (handed) await loadProjectText(handed);
    else if (!opts.share) {
      const saved = await loadAutosave(host.storage, def);
      if (saved) {
        Object.assign(inputs, saved.inputs);
        values = saved.values;
        history.seal();
        history.push(snapshot());
        form.update(values);
      }
    }
    try {
      teardown = def.ui?.(api);
    } catch (e) {
      console.error(e);
      toast(`This generator's extra controls failed to load: ${(e as Error).message}`, 'error');
    }
    schedule();
  };
  void start();

  return {
    unmount() {
      clearTimeout(autosaveTimer);
      try {
        if (typeof teardown === 'function') teardown();
      } catch (e) {
        console.error(e);
      }
      cleanups.forEach((c) => c());
      stage?.dispose();
      drawingView?.dispose();
      app.remove();
    },
    get state() {
      return { values, result, building, error, builds };
    },
    setValues: (v) => change(v as Partial<Record<string, ParamValue>>),
    exportFile: doExport,
    view: (preset, zoom) => stage?.fit(preset, zoom),
    async picture(size = 240, view) {
      const parts = result ? pictured(result.parts, def.manifest.gallery?.parts) : [];
      if (!parts.length) return null;
      return renderPicture(parts, { width: size, height: size, view: view ?? def.manifest.gallery?.view ?? 'iso' });
    },
  };
}
