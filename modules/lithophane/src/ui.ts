/**
 * The Photo panel: choose a picture; it is kept as greyscale for the build. Without one the
 * built-in sample is shown, and "Lit from behind" shows how the wall will glow.
 */
import type { ModuleUI, PickedFile } from '@pf/core';
import { decodePicked, h, icon } from '@pf/shell';
import type { Grey, PhotoInput } from './image';
import { decodePhoto, photoFromRgba } from './image';
import { litPixels, pictureArea } from './lit';
import type { Params } from './types';

const IMAGE_FILE = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;
/** Pixels on the longer side: 0.15 mm a sample over 150 mm. */
const RESOLUTION = 1000;
/** Pixels on the longer side of the lit preview. */
const LIT_SIZE = 320;
export function ui(api: ModuleUI): () => void {
  const body = api.panel({ title: 'Photo', id: 'lithophane-photo' });
  const canvas = h('canvas', { class: 'pf-litho-preview', role: 'img' }) as HTMLCanvasElement;
  canvas.style.cssText = 'width:100%;max-height:220px;object-fit:contain;border-radius:6px;background:#222;display:block';
  let view: 'photo' | 'lit' = 'photo';
  const segs = (['photo', 'lit'] as const).map((v) =>
    h(
      'button',
      {
        type: 'button',
        class: 'pf-seg',
        role: 'radio',
        onclick: () => {
          view = v;
          shown = null;
          render();
        },
      },
      v === 'photo' ? 'Picture' : 'Lit from behind',
    ),
  );
  const toggle = h('div', { class: 'pf-segmented', role: 'radiogroup', 'aria-label': 'Preview' }, ...segs);
  toggle.style.marginBottom = '8px';
  const caption = h('p', { class: 'pf-muted' });
  const choose = h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => void pick() }, icon('upload', 16), 'Choose photo…');
  const remove = h('button', { type: 'button', class: 'pf-btn', onclick: () => set(undefined) }, 'Use the sample');
  body.append(
    toggle,
    canvas,
    caption,
    h('div', { class: 'pf-image-actions' }, choose, remove),
    h('p', { class: 'pf-muted' }, 'Any photo works; strong contrast and a clear subject come out best. Framing, brightness and contrast are in the settings.'),
  );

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
    shown = null;
    render();
  }

  let shown: unknown = null;
  let grey: Grey | null = null;
  let greyOf: PhotoInput | undefined | null = null;
  function render() {
    const v = api.getInput<PhotoInput>('photo');
    const p = api.values() as unknown as Params;
    // The photo view only changes with the photo; the lit view with every setting.
    const key = view === 'photo' ? v : JSON.stringify(p);
    if (key === shown && greyOf === v) return;
    shown = key;
    if (greyOf !== v || !grey) {
      grey = decodePhoto(v);
      greyOf = v;
    }
    const g = grey;
    remove.toggleAttribute('disabled', !v);
    segs.forEach((b, i) => {
      const on = (i === 0) === (view === 'photo');
      b.classList.toggle('pf-on', on);
      b.setAttribute('aria-checked', String(on));
    });
    const c2 = canvas.getContext('2d');
    if (view === 'photo') {
      canvas.width = g.width;
      canvas.height = g.height;
      if (c2) {
        const img = c2.createImageData(g.width, g.height);
        for (let i = 0; i < g.width * g.height; i++) {
          const y = g.data[i]!;
          img.data[i * 4] = y;
          img.data[i * 4 + 1] = y;
          img.data[i * 4 + 2] = y;
          img.data[i * 4 + 3] = 255;
        }
        c2.putImageData(img, 0, 0);
      }
      canvas.setAttribute('aria-label', v ? `Your photo, ${v.name}` : 'The sample picture');
    } else {
      const area = pictureArea(p);
      const s = LIT_SIZE / Math.max(area.aw, area.ah);
      const w = Math.max(8, Math.round(area.aw * s));
      const hh = Math.max(8, Math.round(area.ah * s));
      canvas.width = w;
      canvas.height = hh;
      if (c2) c2.putImageData(new ImageData(litPixels(g, p, w, hh, area), w, hh), 0, 0);
      canvas.setAttribute('aria-label', 'The lithophane lit from behind');
    }
    const lamp = p.form !== 'flat' && p.form !== 'arc';
    caption.textContent =
      view === 'lit'
        ? `How it glows with a light behind it${lamp ? ', unrolled' : ''}. Thicker walls are darker; tune it with Tone.`
        : v
          ? `${v.name}: ${v.width} × ${v.height} px.`
          : 'A sample picture. Choose a photo to make it yours.';
  }

  let queued = 0;
  const later = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      render();
    });
  };
  const offDrop = api.onDrop((f) => {
    if (/^image\//.test(f.type) || IMAGE_FILE.test(f.name)) void load(f);
  });
  const offResult = api.onResult(later);
  const offValues = api.onValues(() => view === 'lit' && later());
  render();
  return () => {
    offDrop();
    offResult();
    offValues();
    if (queued) cancelAnimationFrame(queued);
  };
}
