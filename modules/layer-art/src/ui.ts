/** The Photo panel: choose a picture; it is kept as greyscale for the build. */
import type { ModuleUI, PickedFile } from '@pf/core';
import { decodePicked, h, icon } from '@pf/shell';
import type { PhotoInput } from './photo';
import { decodePhoto, photoFromRgba, sunset } from './photo';

const IMAGE_FILE = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;
/** Pixels on the longer side: finer than the finest detail over 300 mm. */
const RESOLUTION = 1200;

export function ui(api: ModuleUI): () => void {
  const body = api.panel({ title: 'Photo', id: 'layer-art-photo' });
  const canvas = h('canvas', { class: 'pf-layer-preview', role: 'img' }) as HTMLCanvasElement;
  canvas.style.cssText = 'width:100%;max-height:220px;object-fit:contain;border-radius:6px;background:#222;display:block';
  const caption = h('p', { class: 'pf-muted' });
  const choose = h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => void pick() }, icon('upload', 16), 'Choose photo…');
  const remove = h('button', { type: 'button', class: 'pf-btn', onclick: () => set(undefined) }, 'Use the sample');
  body.append(canvas, caption, h('div', { class: 'pf-image-actions' }, choose, remove), h('p', { class: 'pf-muted' }, 'Portraits, landscapes and pets with a clear subject and good contrast work best.'));

  async function pick() {
    const f = await api.host.openFile('image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml,.svg');
    if (f) await load(f);
  }
  async function load(f: PickedFile) {
    try {
      const r = await decodePicked(f, RESOLUTION);
      set(photoFromRgba(f.name, r.width, r.height, r.data));
    } catch (e) {
      api.toast(`Could not read ${f.name}: ${(e as Error).message}`, 'error');
    }
  }
  function set(v: PhotoInput | undefined) {
    api.setInput('photo', v);
    render();
  }
  let shown: unknown = null;
  function render() {
    const v = api.getInput<PhotoInput>('photo');
    if (v === shown && shown !== null) return;
    shown = v ?? null;
    const g = decodePhoto(v) ?? sunset();
    canvas.width = g.width;
    canvas.height = g.height;
    const c2 = canvas.getContext('2d');
    if (c2) {
      const img = c2.createImageData(g.width, g.height);
      for (let i = 0; i < g.width * g.height; i++) {
        const y = g.data[i]!;
        img.data.set([y, y, y, 255], i * 4);
      }
      c2.putImageData(img, 0, 0);
    }
    remove.toggleAttribute('disabled', !v);
    canvas.setAttribute('aria-label', v ? `Your photo, ${v.name}` : 'The sample sunset');
    caption.textContent = v ? `${v.name}: ${v.width} × ${v.height} px.` : 'A sample sunset. Choose a photo to make it yours.';
  }
  const offDrop = api.onDrop((f) => {
    if (/^image\//.test(f.type) || IMAGE_FILE.test(f.name)) void load(f);
  });
  render();
  return () => offDrop();
}
