import type { BuildResult, ModuleUI, PickedFile, Part } from '@pf/core';
import { decodePicked, h, prepareImage, tracedPreview } from '@pf/shell';
import type { PreparedImage } from '@pf/shell';

const svgPattern = /<svg[\s>]/i;
const fileImage = /\.(png|jpe?g|webp|bmp|gif|avif|svg)$/i;

/** Independent saved source inputs on front and back, without changing either side. */
export function ui(api: ModuleUI): () => void {
  let dropTarget: 'a' | 'b' = 'a';
  const stops: (() => void)[] = [];
  // This preview is intentionally separate from printable geometry and 3MF exports.
  // A normal chip is one solid viewed from above or below; two-half prints have
  // physically separated front/back groups which are both viewed from above.
  type View = 'front' | 'back' | 'both' | 'turntable';
  let mode: View = 'both';
  let latest: BuildResult | undefined;
  let timer: number | undefined;
  let orbitPhase = 0;
  let previewRequest = 0;
  const viewerPanel = api.panel({ title: 'Front · Back · Both · Turntable', side: 'right', id: 'coin-dual-preview' });
  const viewButtons = new Map<View, HTMLButtonElement>();
  const viewBar = h('div', { class: 'pf-image-actions' });
  const snapshotPanel = h('div', { class: 'pf-coin-two-faces', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px' });
  const hint = h('p', { class: 'pf-muted' }, 'Compare both sides here. Front and Back also rotate the main 3D view. The turntable reveals the barrel and reverse.');
  viewerPanel.append(viewBar, hint, snapshotPanel);

  async function renderBoth() {
    const result = latest;
    const ticket = ++previewRequest;
    if (!result || mode !== 'both') return;
    snapshotPanel.replaceChildren(h('p', { class: 'pf-muted' }, 'Rendering both faces…'));
    const halves = Boolean(api.values().separateFaces);
    const pick = (which: 'front' | 'back'): readonly Part[] => {
      if (!halves) return result.parts;
      const group = which === 'front' ? 'front-half' : 'back-half';
      return result.parts.filter(p => p.group === group);
    };
    try {
      const imageA = await api.picture(pick('front'), { width: 230, height: 230, view: 'top' });
      const imageB = await api.picture(pick('back'), { width: 230, height: 230, view: halves ? 'top' : 'bottom' });
      if (ticket !== previewRequest || mode !== 'both') return;
      const card = (title: string, src: string) => h('div', { class: 'pf-coin-face' },
        h('strong', null, title), h('img', { src, alt: title + ' coin artwork', style: 'display:block;width:100%;height:auto;aspect-ratio:1 / 1;object-fit:contain' }));
      snapshotPanel.replaceChildren(card('Side A · Front', imageA), card('Side B · Back', imageB));
    } catch (error) {
      if (ticket === previewRequest) snapshotPanel.replaceChildren(
        h('p', { class: 'pf-muted' }, 'Image thumbnails unavailable; use Front and Back to inspect the 3D stage.'));
      console.warn('Coin face preview', error);
    }
  }
  function selectView(next: View) {
    mode = next;
    previewRequest++;
    if (timer !== undefined) { window.clearInterval(timer); timer = undefined; }
    for (const [name, button] of viewButtons) {
      button.className = name === mode ? 'pf-btn pf-btn-primary' : 'pf-btn';
      button.setAttribute('aria-pressed', String(name === mode));
    }
    snapshotPanel.hidden = mode !== 'both';
    if (mode === 'front') api.view3d('top');
    else if (mode === 'back') api.view3d(api.values().separateFaces ? 'top' : 'bottom');
    else if (mode === 'both') {
      api.view3d('iso');
      void renderBoth();
    } else {
      api.view3d('iso');
      orbitPhase = 0;
      timer = window.setInterval(() => {
        orbitPhase = (orbitPhase + .11) % (Math.PI * 4);
        api.orbit3d(orbitPhase);
      }, 100);
    }
  }
  for (const [name, label] of [
    ['front', 'Front'], ['back', 'Back'], ['both', 'Both'], ['turntable', 'Turntable'],
  ] as [View, string][]) {
    const button = h('button', { type: 'button', class: 'pf-btn', 'aria-pressed': 'false' }, label);
    button.addEventListener('click', () => selectView(name));
    viewButtons.set(name, button);
    viewBar.append(button);
  }
  stops.push(api.onResult(result => {
    latest = result;
    // On initial build the stage fits automatically; restore the selected view
    // after mesh update, or refresh thumbnail comparison after edits.
    if (mode === 'both') void renderBoth();
    else if (mode !== 'turntable') api.view3d(mode === 'front' || api.values().separateFaces ? 'top' : 'bottom');
  }));
  selectView('both');
  stops.push(() => { if (timer !== undefined) window.clearInterval(timer); previewRequest++; });

  for (const face of ['a', 'b'] as const) {
    const label = face === 'a' ? 'Side A — front' : 'Side B — back';
    const panel = api.panel({ title: label + ' · artwork upload', id: 'coin-art-' + face });
    const description = h('p', { class: 'pf-muted' },
      'Select Picture or SVG vector as the artwork source above. Every side has its own saved file. ' +
      'For Text + icon / image, an uploaded file replaces the icon.');
    const chooseImage = h('button', { class: 'pf-btn pf-btn-primary', type: 'button' }, 'Choose picture…');
    const chooseSvg = h('button', { class: 'pf-btn', type: 'button' }, 'Choose SVG vector…');
    const clear = h('button', { class: 'pf-btn', type: 'button' }, 'Clear files');
    const activate = h('button', { class: 'pf-btn', type: 'button' }, 'Use this side for dropped pictures');
    const status = h('p', { class: 'pf-muted' });
    const preview = h('div', { class: 'pf-image-preview pf-checker' });
    panel.append(description, h('div', { class: 'pf-image-actions' }, chooseImage, chooseSvg),
      h('div', { class: 'pf-image-actions' }, clear, activate), status, preview);

    async function loadImage(file: PickedFile) {
      try {
        const typed = /\.svg$/i.test(file.name) && !file.type ? { ...file, type: 'image/svg+xml' } : file;
        const decoded = await decodePicked(typed, 640);
        const prepared = await prepareImage(decoded, file.name, {}, {
          title: 'Prepare ' + label + ' picture', maxColors: 5,
        });
        if (!prepared) return;
        api.setInput(face + 'Svg', undefined);
        api.setInput(face + 'Image', prepared);
        api.set(face + 'Source', api.values()[face + 'Source'] === 'mixed' ? 'mixed' : 'picture');
        render();
      } catch (err) {
        api.toast(label + ': ' + (err as Error).message, 'error');
      }
    }
    async function loadSvg(file: PickedFile) {
      const source = new TextDecoder().decode(file.bytes);
      if (!svgPattern.test(source) || source.length > 2_000_000) {
        api.toast('Select a valid SVG file smaller than 2 MB.', 'warning'); return;
      }
      api.setInput(face + 'Image', undefined);
      api.setInput(face + 'Svg', source);
      api.set(face + 'Source', api.values()[face + 'Source'] === 'mixed' ? 'mixed' : 'svg');
      render();
    }
    chooseImage.addEventListener('click', () => void (async () => {
      const picked = await api.host.openFile('image/png,image/jpeg,image/webp,image/svg+xml,.svg');
      if (picked) await loadImage(picked);
    })());
    chooseSvg.addEventListener('click', () => void (async () => {
      const picked = await api.host.openFile('image/svg+xml,.svg');
      if (picked) await loadSvg(picked);
    })());
    clear.addEventListener('click', () => {
      api.setInput(face + 'Image', undefined);
      api.setInput(face + 'Svg', undefined);
      if (api.values()[face + 'Source'] === 'svg' || api.values()[face + 'Source'] === 'picture') api.set(face + 'Source', 'symbol');
      render();
    });
    activate.addEventListener('click', () => { dropTarget = face; render(); });

    function render() {
      const img = api.getInput<PreparedImage>(face + 'Image');
      const svg = api.getInput<string>(face + 'Svg');
      status.textContent = (dropTarget === face ? '● Drop target. ' : '') +
        (img ? img.name + ' (' + img.regions.length + ' traced color regions)' : svg ? 'SVG artwork loaded' : 'No uploaded artwork');
      preview.replaceChildren();
      if (img) preview.append(tracedPreview(img, 150));
      else if (svg) preview.append(h('p', { class: 'pf-muted' }, 'Vector graphic saved in your project.'));
      clear.disabled = !img && !svg;
    }
    stops.push(api.onValues(render));
    stops.push(api.onResult(render));
    render();
  }
  stops.push(api.onDrop(file => {
    if (!fileImage.test(file.name)) return;
    const prefix = dropTarget;
    void (async () => {
      if (/\.svg$/i.test(file.name)) {
        const svg = new TextDecoder().decode(file.bytes);
        if (svgPattern.test(svg) && svg.length <= 2_000_000) {
          api.setInput(prefix + 'Image', undefined);
          api.setInput(prefix + 'Svg', svg);
          api.set(prefix + 'Source', 'svg');
          return;
        }
      }
      try {
        const image = await decodePicked(file, 640);
        const out = await prepareImage(image, file.name, {}, { title: 'Prepare ' + prefix.toUpperCase() + ' artwork', maxColors: 5 });
        if (out) {
          api.setInput(prefix + 'Svg', undefined);
          api.setInput(prefix + 'Image', out);
          api.set(prefix + 'Source', 'picture');
        }
      } catch (err) {
        api.toast((err as Error).message, 'error');
      }
    })();
  }));
  return () => stops.forEach(stop => stop());
}
