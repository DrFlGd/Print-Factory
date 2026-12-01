/**
 * The coin maker's own controls on top of the generated form:
 *
 * - an artwork kit inside each face section (quick icons, picture and SVG upload);
 * - color themes in the Colors section;
 * - the Front · Back · Both · Turntable preview on the right.
 */
import type { BuildResult, ModuleUI, ParamSchema, Part, PickedFile, RGB } from '@pf/core';
import { groupName } from '@pf/core';
import { decodePicked, h, pickEmoji, pickSymbol, prepareImage, tracedPreview } from '@pf/shell';
import type { PreparedImage } from '@pf/shell';
import { defineSymbolPicture, symbolSvg } from '@pf/symbols';
import params from '../params.json';
import { COIN_THUMB_ID, coinThumbSvg } from './thumb-art';

// The form's symbol fields and the icon kit preview the hand-drawn thumbs up like any symbol.
defineSymbolPicture(COIN_THUMB_ID, coinThumbSvg.replace(/#000/g, 'currentColor'));

const schema = params as ParamSchema;
const svgPattern = /<svg[\s>]/i;
const fileImage = /\.(png|jpe?g|webp|bmp|gif|avif|svg)$/i;
type Face = 'a' | 'b';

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
.pf-coin-theme.pf-on{border-color:var(--pf-accent);box-shadow:inset 0 0 0 1px var(--pf-accent);font-weight:600}
.pf-coin-theme i{flex:none;width:22px;height:22px;border-radius:50%}
.pf-coin-notice{padding:10px;border-radius:var(--pf-radius-sm);background:var(--pf-warn-soft);display:flex;flex-direction:column;gap:8px;font-size:12.5px}
.pf-coin-faces{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pf-coin-face{display:flex;flex-direction:column;gap:4px;font-size:12px;text-align:center}
.pf-coin-face img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:8px;background:var(--pf-bg)}
`;

const hex = (c: RGB) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');

export function ui(api: ModuleUI): () => void {
  const stops: (() => void)[] = [];
  let dropTarget: Face = 'a';
  const kitHandlers: Partial<Record<Face, { loadImage(f: PickedFile): Promise<void>; loadSvg(s: string): boolean }>> = {};
  const kitRenderers: Partial<Record<Face, () => void>> = {};

  // The template gallery, numbered sections and their summaries come from the shell
  // (module.json `gallery`, params.json `numbered`, ./summaries.ts).
  const side = (document.querySelector('.pf-left') ?? document) as ParentNode;
  const style = h('style', null, css);
  document.head.append(style);
  let disposed = false;
  stops.push(() => {
    disposed = true;
    style.remove();
  });

  /* ------------------------------------------------------------ section headers */
  const group = (name: string) => side.querySelector<HTMLDetailsElement>(`.pf-group[data-group="${name}"]`);
  const groupBody = (name: string) => group(name)?.querySelector<HTMLElement>(':scope > .pf-group-body') ?? null;
  const order = schema.groups?.map(groupName) ?? [];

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
      void symbolSvg(id).then((svg) => {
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
    const themeButtons: [Theme, HTMLElement][] = [];
    for (const t of THEMES) {
      const b = h('button', { type: 'button', class: 'pf-coin-theme', title: `Apply ${t.name}`, 'aria-pressed': 'false' },
        h('i', { style: `background:conic-gradient(${hex(t.body)} 0 50%, ${hex(t.accent)} 50% 100%);box-shadow:inset 0 0 0 2px ${hex(t.ink)}` }),
        h('span', null, t.name));
      b.addEventListener('click', () => api.setMany({
        bodyColor: t.body, rimColor: t.accent, rimTextColor: t.ink, aTextColor: t.ink, bTextColor: t.ink, aArtColor: t.ink, bArtColor: t.ink,
        spotColor: t.accent, innerDashColor: t.accent, barrelPatternColor: t.accent, bandColor: t.accent, rimSymbolColor: t.ink,
      }));
      themes.append(b);
      themeButtons.push([t, b]);
    }
    colors.prepend(h('span', { class: 'pf-coin-kit-label' }, 'Colour themes'), themes);
    // The theme the coin's main colours match, if any, shows as chosen.
    const markTheme = () => {
      const v = api.values();
      const same = (a: unknown, b: RGB) => hex(a as RGB) === hex(b);
      for (const [t, b] of themeButtons) {
        const on = same(v.bodyColor, t.body) && same(v.rimColor, t.accent) && same(v.aTextColor, t.ink);
        b.classList.toggle('pf-on', on);
        b.setAttribute('aria-pressed', String(on));
      }
    };
    markTheme();
    stops.push(api.onValues(markTheme));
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
      // With reduced motion, turn in still quarter steps rather than a smooth spin.
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      api.orbit3d(orbitPhase);
      timer = window.setInterval(() => { orbitPhase = (orbitPhase + (still ? Math.PI / 2 : 0.11)) % (Math.PI * 4); api.orbit3d(orbitPhase); }, still ? 2000 : 100);
    }
  }
  for (const [name, text] of [['front', 'Front'], ['back', 'Back'], ['both', 'Both'], ['turntable', 'Spin']] as [View, string][]) {
    const button = h('button', { type: 'button', class: 'pf-seg', role: 'radio', 'aria-checked': 'false' }, text);
    button.addEventListener('click', () => selectView(name));
    viewButtons.set(name, button);
    viewBar.append(button);
  }
  // The face pictures follow the model a moment after it settles, not on every drag step.
  let faceTimer: number | undefined;
  stops.push(() => window.clearTimeout(faceTimer));
  stops.push(api.onResult((result) => {
    latest = result;
    window.clearTimeout(faceTimer);
    if (mode === 'both') faceTimer = window.setTimeout(() => void renderBoth(), 250);
    else if (mode !== 'turntable') api.view3d(mode === 'front' || api.values().separateFaces ? 'top' : 'bottom');
  }));
  selectView('both');
  stops.push(() => { if (timer !== undefined) window.clearInterval(timer); previewRequest++; });

  return () => stops.forEach((stop) => stop());
}
