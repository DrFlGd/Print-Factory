/**
 * The emoji picker: Google's Noto emoji as pictures, in flat colour (2D) or as 3D renders,
 * with skin tones. Everything is bundled with the app. The result is an image file that
 * callers pass to Prepare Image like any uploaded picture, so the user picks the filament
 * colours there.
 */
import { emojiIndex, emojiPicture, emojiPreviewUrl, SKIN_TONES } from '@pf/symbols/emoji';
import type { EmojiInfo, EmojiStyle } from '@pf/symbols/emoji';
import { h } from './dom';
import { dialog } from './overlay';

export interface PickedEmoji {
  name: string;
  blob: Blob;
  style: EmojiStyle;
}

const TONE_SWATCH = ['#ffc83d', '#f7d7c4', '#d8b094', '#bb9167', '#8e562e', '#613d30'];
let lastStyle: EmojiStyle = 'color';
let lastTone = 0;

/**
 * The 3D renders are 256 px. Tracing them as they are leaves stair-stepped edges, so they
 * are enlarged with smooth resampling first, as a photo editor would.
 */
async function upscale(blob: Blob, k: number): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width * k;
  c.height = bmp.height * k;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not enlarge the emoji'))), 'image/png'));
}

export function openEmojiPicker(initial: EmojiStyle = lastStyle): Promise<PickedEmoji | null> {
  return new Promise((resolve) => {
    let answer: PickedEmoji | null = null;
    let style: EmojiStyle = initial;
    let tone = lastTone;
    const d = dialog({ title: 'Choose an emoji', wide: true, onClose: () => resolve(answer) });

    const styles = h('div', { class: 'pf-segmented pf-emoji-styles', role: 'radiogroup', 'aria-label': 'Emoji style' });
    const styleButtons = (['color', '3d'] as const).map((s) => {
      const b = h('button', { type: 'button', class: 'pf-seg', role: 'radio', dataset: { style: s } }, s === 'color' ? '2D colour' : '3D render');
      b.addEventListener('click', () => {
        style = s;
        void reload();
      });
      styles.append(b);
      return b;
    });
    const tones = h('div', { class: 'pf-emoji-tones', role: 'radiogroup', 'aria-label': 'Skin tone' });
    const toneButtons = SKIN_TONES.map((label, i) => {
      const b = h('button', { type: 'button', class: 'pf-emoji-tone', role: 'radio', title: `${label} skin tone`, 'aria-label': `${label} skin tone`, style: { background: TONE_SWATCH[i]! } });
      b.addEventListener('click', () => {
        tone = i;
        lastTone = i;
        paintTones();
        render();
      });
      tones.append(b);
      return b;
    });
    const search = h('input', { type: 'search', class: 'pf-input', placeholder: 'Search emoji: thumbs up, heart, dog…', 'aria-label': 'Search emoji' });
    const cats = h('select', { class: 'pf-select', 'aria-label': 'Category' });
    const grid = h('div', { class: 'pf-symbol-grid pf-emoji-grid' });
    const note = h('p', { class: 'pf-muted', style: 'margin:0;font-size:12px' },
      '2D colour emoji print best: Prepare Image turns each into a few filament colours. 3D renders are shaded, so they suit lithophanes, engraving and one- or two-colour prints.');
    d.body.append(h('div', { class: 'pf-font-toolbar' }, styles, search, cats, tones), note, grid);

    let all: EmojiInfo[] = [];
    let list: EmojiInfo[] = [];
    let shown = 0;
    const PAGE = 160;
    const more = h('button', { type: 'button', class: 'pf-btn pf-symbol-more', onclick: () => page() }, 'Show more');

    function paintTones() {
      toneButtons.forEach((b, i) => {
        b.classList.toggle('pf-on', i === tone);
        b.setAttribute('aria-checked', String(i === tone));
      });
    }

    async function choose(e: EmojiInfo) {
      const t = e.tones ? tone : 0;
      grid.setAttribute('aria-busy', 'true');
      let pic = await emojiPicture(style, e.id, t).catch(() => null);
      if (pic && style === '3d') pic = { ...pic, blob: await upscale(pic.blob, 2).catch(() => pic!.blob) };
      grid.removeAttribute('aria-busy');
      if (!pic) return;
      answer = { ...pic, style };
      lastStyle = style;
      d.close();
    }

    function page() {
      more.remove();
      const slice = list.slice(shown, shown + PAGE);
      shown += slice.length;
      for (const e of slice) {
        const img = h('img', { alt: '', loading: 'lazy', decoding: 'async', width: 40, height: 40 });
        const b = h('button', { type: 'button', class: 'pf-symbol-cell pf-emoji-cell', title: e.name, 'aria-label': e.name }, img);
        b.addEventListener('click', () => void choose(e));
        grid.append(b);
        const s = style;
        void emojiPreviewUrl(s, e.id, e.tones ? tone : 0).then((url) => {
          if (url && s === style) img.src = url;
        });
      }
      if (shown < list.length) grid.after(more);
    }

    function render() {
      const q = search.value.trim().toLowerCase();
      const c = cats.value;
      list = all.filter((s) => (!c || s.category === c) && (!q || s.name.includes(q) || s.tags.some((t) => String(t).toLowerCase().includes(q))));
      grid.replaceChildren();
      shown = 0;
      if (!list.length) grid.append(h('p', { class: 'pf-muted' }, 'No emoji match.'));
      page();
    }

    async function reload() {
      styleButtons.forEach((b) => {
        const on = b.dataset.style === style;
        b.classList.toggle('pf-on', on);
        b.setAttribute('aria-checked', String(on));
      });
      all = await emojiIndex(style);
      const keep = cats.value;
      const names = [...new Set(all.map((s) => s.category))];
      cats.replaceChildren(h('option', { value: '' }, 'All categories'), ...names.map((n) => h('option', { value: n }, n.replace(/^Emoji: /, ''))));
      cats.value = names.includes(keep) ? keep : '';
      render();
    }

    search.addEventListener('input', render);
    cats.addEventListener('change', render);
    paintTones();
    void reload();
    setTimeout(() => search.focus(), 0);
  });
}
