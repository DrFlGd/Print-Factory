/**
 * The template gallery above the form: a module's presets as picture cards, with tabs by
 * category, and a line that says which template the current settings came from.
 *
 * Thumbnails are files made once by `pnpm shots --presets` and committed. A preset without
 * one (a new preset before its picture is taken) is rendered in the background preview
 * engine when its card scrolls into view, and kept for the session.
 */
import type { BuildResult, ModuleDefinition, ParamValues, Part, Preset } from '@pf/core';
import { applyPreset, diffFromDefaults, pictured } from '@pf/core';
import { h } from './dom';

export interface GalleryOptions {
  def: ModuleDefinition;
  values(): ParamValues;
  apply(preset: Preset): void;
  /** Pre-rendered thumbnails by preset id. */
  thumbnails?: Record<string, string>;
  preview(values: ParamValues): Promise<BuildResult | null>;
  picture(parts: readonly Part[], opts: { width: number; height: number; view: 'iso' | 'top' }): Promise<string>;
}

export interface Gallery {
  element: HTMLElement;
  /** Call when the values change: moves the highlight and the "Based on" line. */
  refresh(): void;
  dispose(): void;
}

/** Shown when a module has this many presets, or sets `gallery` in its manifest. */
export const GALLERY_MIN = 6;
const FIRST_ROWS = 9;

const rendered = new Map<string, string>();
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function wantsGallery(def: ModuleDefinition): boolean {
  if (def.manifest.gallery?.show === false) return false;
  return (def.presets?.length ?? 0) >= GALLERY_MIN || Boolean(def.manifest.gallery);
}

export function createGallery(opts: GalleryOptions): Gallery {
  const { def } = opts;
  const presets = def.presets ?? [];
  const schema = def.params;
  const view = def.manifest.gallery?.view ?? 'iso';
  const cats = (def.manifest.gallery?.categories ?? []).filter((c) => presets.some((p) => p.category === c.id));
  let category = 'all';
  let expanded = false;
  let disposed = false;
  /** The template last picked here, for "Based on …". */
  let basedOn: Preset | undefined;

  const tabs = h('div', { class: 'pf-gallery-cats', role: 'tablist', 'aria-label': 'Template type' });
  const grid = h('div', { class: 'pf-gallery-grid' });
  const more = h('button', { type: 'button', class: 'pf-btn' });
  const based = h('span', { class: 'pf-gallery-based', 'aria-live': 'polite' });
  const reset = h('button', { type: 'button', class: 'pf-btn', hidden: true }, 'Reset to template');
  const foot = h('div', { class: 'pf-gallery-foot' }, based, reset, more);
  const element = h('div', { class: 'pf-gallery' }, h('p', { class: 'pf-gallery-intro' }, `${presets.length} ready-made designs. Pick one, then change anything below.`), cats.length ? tabs : null, grid, foot);

  const tabList = [{ id: 'all', label: 'All' }, ...cats];
  for (const c of tabList) {
    const count = c.id === 'all' ? presets.length : presets.filter((p) => p.category === c.id).length;
    const b = h('button', { type: 'button', class: 'pf-gallery-cat', role: 'tab', dataset: { cat: c.id } }, c.label, h('small', null, String(count)));
    b.addEventListener('click', () => {
      category = c.id;
      expanded = c.id !== 'all';
      render();
    });
    b.addEventListener('keydown', (e) => {
      const i = tabList.findIndex((t) => t.id === c.id);
      const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
      if (j < 0 || j >= tabList.length) return;
      e.preventDefault();
      category = tabList[j]!.id;
      expanded = category !== 'all';
      render();
      tabs.querySelector<HTMLElement>(`[data-cat="${category}"]`)?.focus();
    });
    tabs.append(b);
  }
  more.addEventListener('click', () => {
    expanded = !expanded;
    render();
  });
  reset.addEventListener('click', () => basedOn && opts.apply(basedOn));

  /* ------------------------------------------------------------ live thumbnails */
  const waiting: { preset: Preset; slot: HTMLElement }[] = [];
  let pumping = false;
  async function pump() {
    if (pumping) return;
    pumping = true;
    while (waiting.length && !disposed) {
      const job = waiting.shift()!;
      if (!job.slot.isConnected) continue;
      const src = await live(job.preset).catch(() => null);
      if (src) job.slot.replaceChildren(h('img', { src, alt: '' }));
    }
    pumping = false;
  }
  async function live(p: Preset): Promise<string | null> {
    const key = `${def.manifest.id}/${p.id}`;
    const cached = rendered.get(key);
    if (cached) return cached;
    const r = await opts.preview(applyPreset(schema, p));
    if (!r || disposed) return null;
    const parts = pictured(r.parts, def.manifest.gallery?.parts);
    if (!parts.length) return null;
    const src = await opts.picture(parts, { width: 200, height: 200, view });
    rendered.set(key, src);
    return src;
  }
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (!e.isIntersecting) continue;
              observer?.unobserve(e.target);
              const card = e.target as HTMLElement;
              const preset = presets.find((p) => p.id === card.dataset.preset);
              const slot = card.querySelector<HTMLElement>('.pf-gallery-thumb');
              if (preset && slot) waiting.push({ preset, slot });
            }
            void pump();
          },
          { rootMargin: '120px' },
        )
      : null;

  /* ------------------------------------------------------------ which template */
  const targets = new Map(presets.map((p) => [p.id, diffFromDefaults(schema, applyPreset(schema, p))]));
  function matching(): Preset | undefined {
    const diff = diffFromDefaults(schema, opts.values());
    const keys = Object.keys(diff).sort();
    return presets.find((p) => {
      const t = targets.get(p.id)!;
      return same(keys, Object.keys(t).sort()) && keys.every((k) => same(diff[k], t[k]));
    });
  }

  function render() {
    tabs.querySelectorAll<HTMLElement>('.pf-gallery-cat').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.cat === category));
      b.tabIndex = b.dataset.cat === category ? 0 : -1;
    });
    const list = presets.filter((p) => category === 'all' || p.category === category);
    const shown = expanded ? list : list.slice(0, FIRST_ROWS);
    const active = matching()?.id;
    observer?.disconnect();
    waiting.length = 0;
    grid.replaceChildren(
      ...shown.map((p) => {
        const src = opts.thumbnails?.[p.id] ?? rendered.get(`${def.manifest.id}/${p.id}`);
        const card = h(
          'button',
          { type: 'button', class: 'pf-gallery-card', title: p.description ?? p.name, dataset: { preset: p.id }, 'aria-pressed': String(p.id === active) },
          h('span', { class: 'pf-gallery-thumb' }, src ? h('img', { src, alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { class: 'pf-gallery-wait' })),
          h('span', { class: 'pf-gallery-name' }, p.name),
        );
        card.addEventListener('click', () => {
          basedOn = p;
          opts.apply(p);
        });
        if (!src) {
          if (observer) observer.observe(card);
          else waiting.push({ preset: p, slot: card.querySelector<HTMLElement>('.pf-gallery-thumb')! });
        }
        return card;
      }),
    );
    more.hidden = list.length <= FIRST_ROWS;
    more.textContent = expanded ? 'Show fewer' : `Show all ${list.length}`;
    refresh();
    void pump();
  }

  function refresh() {
    const active = matching();
    if (active) basedOn = active;
    grid.querySelectorAll<HTMLElement>('.pf-gallery-card').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.preset === active?.id)));
    based.textContent = active ? `Template: ${active.name}` : basedOn ? `Based on ${basedOn.name}, changed` : '';
    reset.hidden = Boolean(active) || !basedOn;
  }

  render();
  return {
    element,
    refresh,
    dispose() {
      disposed = true;
      observer?.disconnect();
    },
  };
}
