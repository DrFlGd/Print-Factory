import type { ModuleUI, PickedFile } from '@pf/core';
import { decodePicked, h, prepareImage, tracedPreview } from '@pf/shell';
import type { PreparedImage } from '@pf/shell';

const svgPattern = /<svg[\s>]/i;
const fileImage = /\.(png|jpe?g|webp|bmp|gif|avif|svg)$/i;

/** Independent saved source inputs on front and back, without changing either side. */
export function ui(api: ModuleUI): () => void {
  let dropTarget: 'a' | 'b' = 'a';
  const stops: (() => void)[] = [];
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
