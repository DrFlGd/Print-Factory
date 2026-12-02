/**
 * The coin maker's own controls on top of the generated form:
 *
 * - a template gallery with rendered thumbnails, filtered by coin type;
 * - numbered sections whose headers summarise what is in them;
 * - an artwork kit inside each face section (quick icons, picture and SVG upload);
 * - color themes in the Colors section;
 * - the Front · Back · Both · Turntable preview on the right.
 */
import type { BuildResult, ModuleUI, ParamSchema, ParamValues, Part, PickedFile, Preset, RGB } from '@pf/core';
import { applyPreset, diffFromDefaults } from '@pf/core';
import { decodePicked, h, pickEmoji, pickSymbol, prepareImage, tracedPreview } from '@pf/shell';
import type { PreparedImage } from '@pf/shell';
import { symbolSvg } from '@pf/symbols';
import params from '../params.json';
import presetList from '../presets.json';
import { COIN_THUMB_ID, coinThumbSvg } from './thumb-art';

const schema = params as ParamSchema;
const presets = presetList as Preset[];
const svgPattern = /<svg[\s>]/i;
const fileImage = /\.(png|jpe?g|webp|bmp|gif|avif|svg)$/i;
type Face = 'a' | 'b';

/** Rendered template thumbnails, kept for the session so reopening the coin maker is instant. */
const thumbCache = new Map<string, string>();

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'poker', label: 'Poker' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'decision', label: 'Decision' },
  { id: 'token', label: 'Tokens' },
];
const categoryOf = (p: Preset) => String(p.values.style ?? 'poker');

const QUICK_ICONS: [string, string][] = [
  [COIN_THUMB_ID, 'Thumbs up'], ['tabler:star', 'Star'], ['tabler:heart', 'Heart'], ['tabler:trophy', 'Trophy'],
  ['tabler:shield-check', 'Shield'], ['tabler:flame', 'Flame'], ['tabler:clover', 'Clover'], ['tabler:spade', 'Spade'],
  ['tabler:diamond', 'Diamond'], ['tabler:dice-5', 'Die'], ['tabler:mountain', 'Mountain'], ['tabler:paw', 'Paw'],
  ['tabler:chess-king', 'King'], ['tabler:moon', 'Moon'], ['tabler:bolt', 'Bolt'], ['tabler:award', 'Award'],
  ['phosphor:thumbs-down', 'Thumbs down'], ['phosphor:hand-peace', 'Peace'], ['phosphor:hand-waving', 'Wave'], ['phosphor:hand-fist', 'Fist'],
  ['phosphor:hand', 'Open hand'], ['phosphor:hand-pointing', 'Pointing'], ['phosphor:hands-clapping', 'Clapping'], ['phosphor:hands-praying', 'Praying'],
];

interface Theme { name: string; body: RGB; accent: RGB; ink: RGB }
const THEMES: Theme[] = [
  { name: 'Navy & gold', body: [33, 43, 63], accent: [227, 181, 72], ink: [227, 181, 72] },
  { name: 'Black & silver', body: [22, 27, 38], accent: [184, 188, 194], ink: [245, 245, 245] },
  { name: 'Casino red', body: [213, 49, 61], accent: [245, 245, 245], ink: [245, 245, 245] },
  { name: 'Felt green', body: [20, 90, 60], accent: [245, 245, 245], ink: [227, 181, 72] },
  { name: 'Royal purple', body: [70, 40, 110], accent: [227, 181, 72], ink: [227, 181, 72] },
  { name: 'Ocean blue', body: [35, 104, 186], accent: [245, 245, 245], ink: [245, 245, 245] },
  { name: 'Antique bronze', body: [205, 127, 50], accent: [120, 70, 30], ink: [120, 70, 30] },
  { name: 'Pirate gold', body: [227, 181, 72], accent: [150, 100, 20], ink: [150, 100, 20] },
  { name: 'Pearl & rose', body: [250, 226, 232], accent: [236, 99, 156], ink: [180, 40, 80] },
  { name: 'Clean white', body: [245, 245, 245], accent: [22, 27, 38], ink: [35, 104, 186] },
];

const css = `
.pf-coin-cats{display:flex;flex-wrap:wrap;gap:6px}
.pf-coin-cat{border:1px solid var(--pf-line);border-radius:999px;padding:4px 9px;font:12px var(--pf-font);background:var(--pf-panel);color:var(--pf-text);cursor:pointer}
.pf-coin-cat:hover{border-color:var(--pf-line-strong)}
.pf-coin-cat small{margin-left:5px;color:var(--pf-faint);font-size:10.5px}
.pf-coin-cat.pf-on{background:var(--pf-accent-soft);border-color:var(--pf-accent)}
.pf-coin-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pf-coin-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px 8px;border:1px solid var(--pf-line);border-radius:var(--pf-radius);background:var(--pf-panel);color:var(--pf-text);font:11px/1.25 var(--pf-font);text-align:center;cursor:pointer;min-width:0}
.pf-coin-card:hover{border-color:var(--pf-line-strong);box-shadow:var(--pf-shadow)}
.pf-coin-card.pf-on{border-color:var(--pf-accent);box-shadow:0 0 0 1px var(--pf-accent)}
.pf-coin-thumb{width:100%;aspect-ratio:1;display:grid;place-items:center;border-radius:6px;background:radial-gradient(circle,var(--pf-bg) 55%,transparent 72%)}
.pf-coin-thumb img{width:92%;height:92%;object-fit:contain}
.pf-coin-thumb .pf-skeleton,.pf-coin-thumb-wait{width:70%;aspect-ratio:1;border-radius:50%;background:var(--pf-line);opacity:.55}
.pf-coin-card-name{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;max-width:100%}
.pf-coin-more{align-self:flex-start}
.pf-coin-head{display:flex;align-items:flex-start;gap:9px;min-width:0;flex:1;padding-right:10px}
.pf-coin-step{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--pf-accent-soft);color:var(--pf-accent);font-size:11px;font-weight:700;margin-top:1px}
.pf-coin-title{display:flex;flex-direction:column;min-width:0}
.pf-coin-sum{font-weight:400;font-size:11.5px;color:var(--pf-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;display:flex;align-items:center;gap:4px}
.pf-coin-sum i{display:inline-block;width:11px;height:11px;border-radius:50%;box-shadow:inset 0 0 0 1px rgb(0 0 0/20%)}
.pf-coin-kit{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px dashed var(--pf-line-strong);border-radius:var(--pf-radius)}
.pf-coin-kit-label{font-size:12px;font-weight:600;color:var(--pf-muted)}
.pf-coin-icons{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.pf-coin-icon{aspect-ratio:1;border:1px solid var(--pf-line);border-radius:6px;background:var(--pf-panel);color:var(--pf-text);display:grid;place-items:center;padding:4px;cursor:pointer}
.pf-coin-icon:hover{border-color:var(--pf-line-strong)}
.pf-coin-icon.pf-on{border-color:var(--pf-accent);color:var(--pf-accent);background:var(--pf-accent-soft)}
.pf-coin-icon svg{width:100%;height:100%;display:block}
.pf-coin-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pf-coin-row .pf-btn{padding-inline:10px}
.pf-coin-preview{display:flex;gap:10px;align-items:center}
.pf-coin-preview svg{max-width:90px;max-height:90px}
.pf-coin-themes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.pf-coin-theme{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--pf-line);border-radius:var(--pf-radius-sm);background:var(--pf-panel);color:var(--pf-text);font:12px var(--pf-font);cursor:pointer;text-align:left}
.pf-coin-theme:hover{border-color:var(--pf-line-strong)}
.pf-coin-theme i{flex:none;width:22px;height:22px;border-radius:50%}
.pf-coin-notice{padding:10px;border-radius:var(--pf-radius-sm);background:var(--pf-warn-soft);display:flex;flex-direction:column;gap:8px;font-size:12.5px}
.pf-coin-faces{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pf-coin-face{display:flex;flex-direction:column;gap:4px;font-size:12px;text-align:center}
.pf-coin-face img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:8px;background:var(--pf-bg)}
`;

const hex = (c: RGB) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function ui(api: ModuleUI): () => void {
  const stops: (() => void)[] = [];
  let dropTarget: Face = 'a';
  const kitHandlers: Partial<Record<Face, { loadImage(f: PickedFile): Promise<void>; loadSvg(s: string): boolean }>> = {};
  const kitRenderers: Partial<Record<Face, () => void>> = {};

  /* ------------------------------------------------------------ templates */
  const gallery = api.panel({ title: 'Start from a template', id: 'coin-templates' });
  gallery.append(h('style', null, css));
  const side = (gallery.closest('.pf-side') ?? document) as ParentNode;
  let category = 'all';
  let expanded = false;
  const cats = h('div', { class: 'pf-coin-cats', role: 'tablist', 'aria-label': 'Template type' });
  const grid = h('div', { class: 'pf-coin-grid' });
  const more = h('button', { type: 'button', class: 'pf-btn pf-coin-more' });
  gallery.append(
    h('p', { class: 'pf-muted', style: 'margin:0' }, presets.length + ' ready-made designs. Pick one, then change anything below.'),
    cats, grid, more);
  for (const c of CATEGORIES) {
    const count = c.id === 'all' ? presets.length : presets.filter((p) => categoryOf(p) === c.id).length;
    const b = h('button', { type: 'button', class: 'pf-coin-cat', role: 'tab', dataset: { cat: c.id } }, c.label, h('small', null, String(count)));
    b.addEventListener('click', () => { category = c.id; expanded = c.id !== 'all'; renderGallery(); });
    cats.append(b);
  }
  more.addEventListener('click', () => { expanded = !expanded; renderGallery(); });

  // Thumbnails render one at a time in the background preview engine, only for cards
  // that are on screen.
  const waiting: { preset: Preset; img: HTMLElement }[] = [];
  let rendering = false;
  let disposed = false;
  async function pump() {
    if (rendering) return;
    rendering = true;
    while (waiting.length && !disposed) {
      const job = waiting.shift()!;
      if (!job.img.isConnected) continue;
      const src = await thumbnail(job.preset).catch(() => null);
      if (src) job.img.replaceChildren(h('img', { src, alt: '' }));
    }
    rendering = false;
  }
  async function thumbnail(p: Preset): Promise<string | null> {
    const cached = thumbCache.get(p.id);
    if (cached) return cached;
    const values = applyPreset(schema, p);
    const result = await api.preview(values);
    if (!result || disposed) return null;
    const parts = values.separateFaces ? result.parts.filter((x) => x.group === 'front-half') : result.parts;
    const src = await api.picture(parts, { width: 200, height: 200, view: 'top' });
    thumbCache.set(p.id, src);
    return src;
  }
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      observer?.unobserve(e.target);
      const card = e.target as HTMLElement;
      const preset = presets.find((p) => p.id === card.dataset.preset);
      const img = card.querySelector<HTMLElement>('.pf-coin-thumb');
      if (preset && img) waiting.push({ preset, img });
    }
    void pump();
  }, { rootMargin: '120px' }) : null;
  stops.push(() => { disposed = true; observer?.disconnect(); });

  function activePreset(): string | undefined {
    const diff = diffFromDefaults(schema, api.values());
    for (const p of presets) {
      const target = diffFromDefaults(schema, applyPreset(schema, p));
      if (same(Object.keys(diff).sort(), Object.keys(target).sort()) && Object.keys(target).every((k) => same(diff[k], target[k]))) return p.id;
    }
    return undefined;
  }

  function renderGallery() {
    cats.querySelectorAll<HTMLElement>('.pf-coin-cat').forEach((b) => {
      b.classList.toggle('pf-on', b.dataset.cat === category);
      b.setAttribute('aria-selected', String(b.dataset.cat === category));
    });
    const list = presets.filter((p) => category === 'all' || categoryOf(p) === category);
    const shown = expanded ? list : list.slice(0, 9);
    const active = activePreset();
    observer?.disconnect();
    waiting.length = 0;
    grid.replaceChildren(...shown.map((p) => {
      const cached = thumbCache.get(p.id);
      const card = h('button', {
        type: 'button', class: 'pf-coin-card' + (p.id === active ? ' pf-on' : ''), title: p.description ?? p.name,
        dataset: { preset: p.id }, 'aria-pressed': String(p.id === active),
      },
        h('span', { class: 'pf-coin-thumb' }, cached ? h('img', { src: cached, alt: '' }) : h('span', { class: 'pf-coin-thumb-wait' })),
        h('span', { class: 'pf-coin-card-name' }, p.name));
      card.addEventListener('click', () => api.setMany(applyPreset(schema, p)));
      if (!cached) {
        if (observer) observer.observe(card);
        else waiting.push({ preset: p, img: card.querySelector<HTMLElement>('.pf-coin-thumb')! });
      }
      return card;
    }));
    more.hidden = list.length <= 9;
    more.textContent = expanded ? 'Show fewer' : `Show all ${list.length} templates`;
    void pump();
  }
  renderGallery();
  let lastActive = activePreset();
  stops.push(api.onValues(() => {
    const now = activePreset();
    if (now === lastActive) return;
    lastActive = now;
    grid.querySelectorAll<HTMLElement>('.pf-coin-card').forEach((c) => {
      c.classList.toggle('pf-on', c.dataset.preset === now);
      c.setAttribute('aria-pressed', String(c.dataset.preset === now));
    });
  }));

  /* ------------------------------------------------------------ section headers */
  const group = (name: string) => side.querySelector<HTMLDetailsElement>(`.pf-group[data-group="${name}"]`);
  const groupBody = (name: string) => group(name)?.querySelector<HTMLElement>(':scope > .pf-group-body') ?? null;
  const summaries = new Map<string, HTMLElement>();
  const order = schema.groups ?? [];
  order.forEach((name, i) => {
    const summary = group(name)?.querySelector(':scope > summary');
    if (!summary || summary.querySelector('.pf-coin-head')) return;
    const sum = h('span', { class: 'pf-coin-sum' });
    summary.replaceChildren(h('span', { class: 'pf-coin-head' },
      h('span', { class: 'pf-coin-step', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'pf-coin-title' }, h('span', null, name), sum)));
    summaries.set(name, sum);
  });
  // First visit: fold the specialist sections so the form reads top to bottom.
  try {
    if (!localStorage.getItem('pf:collapsed:coin-chip')) {
      for (const name of ['Chip edge (barrel)', 'Finish & printing']) {
        const g = group(name);
        if (g) g.open = false;
      }
    }
  } catch { /* storage blocked: leave the sections open */ }

  const faceSummary = (v: ParamValues, f: Face) => {
    const src = String(v[f + 'Source']);
    const text = String(v[f + 'Text'] ?? '').replace(/\s+/g, ' ').trim();
    const icon = String(v[f + 'Symbol'] ?? '').replace(/^tabler:|^coin:/, '').replace(/-/g, ' ');
    const main = src === 'text' ? (text ? `“${text}”` : 'No centre text')
      : src === 'symbol' ? `Icon: ${icon || 'none'}`
      : src === 'svg' ? (api.getInput(f + 'Svg') ? 'Your SVG' : 'SVG (choose a file)')
      : src === 'picture' ? (api.getInput(f + 'Image') ? 'Your picture' : 'Picture (choose a file)')
      : `${icon || 'image'} + “${text}”`;
    const rim = [v[f + 'RimTop'], v[f + 'RimBottom']].filter((x) => String(x).trim()).length;
    return main + (rim ? ' · rim text' : '');
  };
  const SHAPES: Record<string, string> = { circle: 'round', polygon: 'sided', scalloped: 'scalloped' };
  const TYPES: Record<string, string> = { poker: 'Poker chip', challenge: 'Challenge coin', decision: 'Decision coin', token: 'Token' };
  function renderSummaries() {
    const v = api.values();
    const set = (name: string, ...content: (string | Node)[]) => summaries.get(name)?.replaceChildren(...content);
    const shape = v.shape === 'polygon' ? `${v.sides}-${SHAPES.polygon}` : SHAPES[String(v.shape)];
    set(order[0]!, `${TYPES[String(v.style)]} · ${v.diameter} mm ${shape} · ${v.thickness} mm` +
      (v.edgeTexture !== 'none' ? ` · ${v.edgeTexture}` : '') + (v.hole !== 'none' ? ' · hole' : ''));
    set(order[1]!, faceSummary(v, 'a'));
    set(order[2]!, faceSummary(v, 'b'));
    const rim = [v.border === 'none' ? 'No border' : `${String(v.border).replace(/^./, (c) => c.toUpperCase())} border`];
    if (Number(v.fieldRecess) > 0) rim.push(`raised rim ${v.fieldRecess} mm`);
    if (v.fieldPattern !== 'none') rim.push(String(v.fieldPattern));
    set(order[3]!, rim.join(' · '));
    set(order[4]!, `${v.spotCount} edge spots · ${v.innerRingStyle === 'none' ? 'no inner ring' : v.innerRingStyle + ' ring'}` +
      (v.rimSymbolType !== 'none' ? ` · ${v.rimSymbolType}` : ''));
    set(order[5]!, (v.edgeInsertMode === 'through' ? 'Through inserts' : 'Face spots') + ` · ${v.barrelPattern === 'legacy' ? 'classic stripes' : v.barrelPattern + ' barrel'}`);
    const dots = (['bodyColor', 'rimColor', 'aTextColor', 'aArtColor', 'spotColor'] as const)
      .map((k) => v[k] as RGB).filter((c, i, all) => all.findIndex((d) => same(c, d)) === i)
      .map((c) => h('i', { style: `background:${hex(c)}` }));
    set(order[6]!, ...dots, v.twoTone ? ' two-tone' : '');
    set(order[7]!, `${v.surface === 'inlay' ? 'Flush inlay' : v.surface === 'emboss' ? 'Raised' : 'Engraved'} · ${v.separateFaces ? 'two halves' : 'one piece'}`);
  }
  renderSummaries();
  stops.push(api.onValues(renderSummaries));

  /* ------------------------------------------------------------ face artwork kits */
  for (const face of ['a', 'b'] as const) {
    const label = face === 'a' ? 'front' : 'back';
    const kit = h('div', { class: 'pf-coin-kit', dataset: { face } });
    const icons = h('div', { class: 'pf-coin-icons' });
    const status = h('p', { class: 'pf-muted', style: 'margin:0;font-size:12px' });
    const preview = h('div', { class: 'pf-coin-preview' });
    const upload = h('button', { type: 'button', class: 'pf-btn' }, 'Upload picture…');
    const uploadSvg = h('button', { type: 'button', class: 'pf-btn' }, 'Upload SVG…');
    const browse = h('button', { type: 'button', class: 'pf-btn' }, 'All icons…');
    const emoji = h('button', { type: 'button', class: 'pf-btn', title: 'Google Noto emoji in 2D colour or 3D, printed in up to 5 filament colours' }, 'Colour emoji…');
    const clear = h('button', { type: 'button', class: 'pf-btn' }, 'Remove file');
    kit.append(
      h('span', { class: 'pf-coin-kit-label' }, 'Quick icons'), icons,
      h('div', { class: 'pf-coin-row' }, browse, emoji, upload, uploadSvg, clear),
      status, preview);
    kit.addEventListener('pointerdown', () => { dropTarget = face; renderKit(); renderOtherKit(); });

    const useSymbol = (id: string) => {
      const src = String(api.values()[face + 'Source']);
      // Text keeps its words and gains the icon; files give way to the icon.
      api.setMany({ [face + 'Symbol']: id, [face + 'Source']: src === 'text' || src === 'mixed' ? (String(api.values()[face + 'Text']).trim() ? 'mixed' : 'symbol') : 'symbol' });
    };
    for (const [id, name] of QUICK_ICONS) {
      const b = h('button', { type: 'button', class: 'pf-coin-icon', title: name, 'aria-label': `${name} on the ${label}`, dataset: { icon: id } });
      b.addEventListener('click', () => useSymbol(id));
      icons.append(b);
      void (id === COIN_THUMB_ID ? Promise.resolve(coinThumbSvg.replace(/#000/g, 'currentColor')) : symbolSvg(id)).then((svg) => {
        if (svg && !disposed) b.innerHTML = svg.replace(/<script[\s\S]*?<\/script>/gi, '');
      }).catch(() => undefined);
    }
    browse.addEventListener('click', () => void (async () => {
      const picked = await pickSymbol(String(api.values()[face + 'Symbol'] ?? ''), api.host, false);
      if (picked) useSymbol(picked);
    })());

    async function loadImage(file: PickedFile | { name: string; blob: Blob }) {
      try {
        const typed = 'blob' in file ? file.blob : /\.svg$/i.test(file.name) && !file.type ? { ...file, type: 'image/svg+xml' } : file;
        const decoded = await decodePicked(typed, 640);
        const prepared = await prepareImage(decoded, file.name, {}, { title: `Prepare the ${label} picture`, maxColors: 5 });
        if (!prepared) return;
        api.setInput(face + 'Svg', undefined);
        api.setInput(face + 'Image', prepared);
        api.set(face + 'Source', api.values()[face + 'Source'] === 'mixed' ? 'mixed' : 'picture');
        renderKit();
      } catch (err) {
        api.toast(`${label}: ${(err as Error).message}`, 'error');
      }
    }
    function loadSvg(source: string): boolean {
      if (!svgPattern.test(source) || source.length > 2_000_000) {
        api.toast('Choose a valid SVG file smaller than 2 MB.', 'warning');
        return false;
      }
      api.setInput(face + 'Image', undefined);
      api.setInput(face + 'Svg', source);
      api.set(face + 'Source', api.values()[face + 'Source'] === 'mixed' ? 'mixed' : 'svg');
      renderKit();
      return true;
    }
    emoji.addEventListener('click', () => void (async () => {
      const picked = await pickEmoji();
      if (picked) await loadImage(picked);
    })());
    upload.addEventListener('click', () => void (async () => {
      const picked = await api.host.openFile('image/png,image/jpeg,image/webp,image/svg+xml,.svg');
      if (picked) await loadImage(picked);
    })());
    uploadSvg.addEventListener('click', () => void (async () => {
      const picked = await api.host.openFile('image/svg+xml,.svg');
      if (picked) loadSvg(new TextDecoder().decode(picked.bytes));
    })());
    clear.addEventListener('click', () => {
      api.setInput(face + 'Image', undefined);
      api.setInput(face + 'Svg', undefined);
      const src = api.values()[face + 'Source'];
      if (src === 'svg' || src === 'picture') api.set(face + 'Source', 'symbol');
      renderKit();
    });
    kitHandlers[face] = { loadImage, loadSvg };

    function renderKit() {
      const v = api.values();
      const img = api.getInput<PreparedImage>(face + 'Image');
      const svg = api.getInput<string>(face + 'Svg');
      const current = String(v[face + 'Symbol'] ?? '');
      const showsIcon = v[face + 'Source'] === 'symbol' || (v[face + 'Source'] === 'mixed' && !img && !svg);
      icons.querySelectorAll<HTMLElement>('.pf-coin-icon').forEach((b) => b.classList.toggle('pf-on', showsIcon && b.dataset.icon === current));
      clear.hidden = !img && !svg;
      status.textContent = img ? `${img.name}: ${img.regions.length} traced colour${img.regions.length === 1 ? '' : 's'}.`
        : svg ? 'Your SVG is on this face (saved in the project file).'
        : dropTarget === face ? `Tip: drop a picture or SVG anywhere on the app to put it on the ${label}.` : '';
      preview.replaceChildren(...(img ? [tracedPreview(img, 90)] : []));
    }
    kitRenderers[face] = renderKit;
    const renderOtherKit = () => kitRenderers[face === 'a' ? 'b' : 'a']?.();
    // Inside the face's own section, right under the artwork choice.
    const body = groupBody(face === 'a' ? order[1]! : order[2]!);
    const anchor = body?.querySelector(`.pf-field[data-param="${face}Source"]`);
    if (anchor) anchor.after(kit);
    else api.panel({ title: `${label[0]!.toUpperCase()}${label.slice(1)} artwork`, id: 'coin-art-' + face }).append(kit);
    stops.push(api.onValues(renderKit));
    renderKit();
  }

  stops.push(api.onDrop((file) => {
    if (!fileImage.test(file.name)) return;
    const target = kitHandlers[dropTarget];
    if (!target) return;
    if (/\.svg$/i.test(file.name) && target.loadSvg(new TextDecoder().decode(file.bytes))) return;
    void target.loadImage(file);
  }));

  /* ------------------------------------------------------------ color themes */
  const colors = groupBody(order[6]!);
  if (colors) {
    const themes = h('div', { class: 'pf-coin-themes' });
    for (const t of THEMES) {
      const b = h('button', { type: 'button', class: 'pf-coin-theme', title: `Apply ${t.name}` },
        h('i', { style: `background:conic-gradient(${hex(t.body)} 0 50%, ${hex(t.accent)} 50% 100%);box-shadow:inset 0 0 0 2px ${hex(t.ink)}` }),
        h('span', null, t.name));
      b.addEventListener('click', () => api.setMany({
        bodyColor: t.body, rimColor: t.accent, rimTextColor: t.ink, aTextColor: t.ink, bTextColor: t.ink, aArtColor: t.ink, bArtColor: t.ink,
        spotColor: t.accent, innerDashColor: t.accent, barrelPatternColor: t.accent, bandColor: t.accent, rimSymbolColor: t.ink,
      }));
      themes.append(b);
    }
    colors.prepend(h('span', { class: 'pf-coin-kit-label' }, 'Colour themes'), themes);
  }

  /* ------------------------------------------------------------ legacy edge notice */
  const edgeBody = groupBody(order[5]!);
  const notice = h('div', { class: 'pf-coin-notice' },
    h('span', null, 'This design uses the older separate face and barrel spots. Linked inserts run each spot through the whole chip, front to back.'),
    h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => {
      api.set('edgeInsertMode', 'through');
      api.toast('Edge spots now run through the chip.', 'success');
    } }, 'Link spots through the edge'));
  edgeBody?.prepend(notice);
  const showNotice = () => {
    const v = api.values();
    notice.hidden = !(v.style === 'poker' && v.surface === 'inlay' && v.edgeInsertMode === 'surface' && Number(v.spotCount) > 0);
  };
  showNotice();
  stops.push(api.onValues(showNotice));

  /* ------------------------------------------------------------ face preview (right) */
  type View = 'front' | 'back' | 'both' | 'turntable';
  let mode: View = 'both';
  let latest: BuildResult | undefined;
  let timer: number | undefined;
  let orbitPhase = 0;
  let previewRequest = 0;
  const viewerPanel = api.panel({ title: 'Preview both faces', side: 'right', id: 'coin-dual-preview' });
  const viewBar = h('div', { class: 'pf-segmented', role: 'radiogroup', 'aria-label': 'Preview' });
  const faces = h('div', { class: 'pf-coin-faces' });
  viewerPanel.append(viewBar, faces);
  const viewButtons = new Map<View, HTMLButtonElement>();
  async function renderBoth() {
    const result = latest;
    const ticket = ++previewRequest;
    if (!result || mode !== 'both') return;
    const halves = Boolean(api.values().separateFaces);
    const pick = (which: 'front' | 'back'): readonly Part[] =>
      halves ? result.parts.filter((p) => p.group === (which === 'front' ? 'front-half' : 'back-half')) : result.parts;
    try {
      const imageA = await api.picture(pick('front'), { width: 260, height: 260, view: 'top' });
      const imageB = await api.picture(pick('back'), { width: 260, height: 260, view: halves ? 'top' : 'bottom' });
      if (ticket !== previewRequest || mode !== 'both') return;
      const card = (title: string, src: string) => h('figure', { class: 'pf-coin-face', style: 'margin:0' },
        h('img', { src, alt: title }), h('figcaption', null, title));
      faces.replaceChildren(card('Front', imageA), card('Back', imageB));
    } catch (error) {
      if (ticket === previewRequest) faces.replaceChildren(h('p', { class: 'pf-muted' }, 'Face pictures are unavailable here; use Front and Back to turn the 3D view.'));
      console.warn('Coin face preview', error);
    }
  }
  function selectView(next: View) {
    mode = next;
    previewRequest++;
    if (timer !== undefined) { window.clearInterval(timer); timer = undefined; }
    for (const [name, button] of viewButtons) {
      button.classList.toggle('pf-on', name === mode);
      button.setAttribute('aria-checked', String(name === mode));
    }
    faces.hidden = mode !== 'both';
    if (mode === 'front') api.view3d('top');
    else if (mode === 'back') api.view3d(api.values().separateFaces ? 'top' : 'bottom');
    else if (mode === 'both') { api.view3d('iso'); void renderBoth(); }
    else {
      api.view3d('iso');
      orbitPhase = 0;
      timer = window.setInterval(() => { orbitPhase = (orbitPhase + 0.11) % (Math.PI * 4); api.orbit3d(orbitPhase); }, 100);
    }
  }
  for (const [name, text] of [['front', 'Front'], ['back', 'Back'], ['both', 'Both'], ['turntable', 'Spin']] as [View, string][]) {
    const button = h('button', { type: 'button', class: 'pf-seg', role: 'radio', 'aria-checked': 'false' }, text);
    button.addEventListener('click', () => selectView(name));
    viewButtons.set(name, button);
    viewBar.append(button);
  }
  stops.push(api.onResult((result) => {
    latest = result;
    if (mode === 'both') void renderBoth();
    else if (mode !== 'turntable') api.view3d(mode === 'front' || api.values().separateFaces ? 'top' : 'bottom');
  }));
  selectView('both');
  stops.push(() => { if (timer !== undefined) window.clearInterval(timer); previewRequest++; });

  return () => stops.forEach((stop) => stop());
}
