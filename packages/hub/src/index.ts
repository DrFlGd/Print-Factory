/**
 * The hub: every module in one app.
 *
 *   #/              the gallery
 *   #/m/<id>        a module
 *   #/m/<id>?s=…    a module with shared settings
 *
 * Modules load on demand (each is its own chunk), so the gallery opens fast however many
 * there are. A separate repo of modules builds its own hub with `createHub` and its own
 * registry; nothing here knows which modules exist.
 */
import type { Host, ModuleDefinition, ModuleManifest } from '@pf/core';
import type { Mounted } from '@pf/shell';
import { applyTheme, browserHost, h, icon, listDesigns, mountModule, openLater } from '@pf/shell';

export interface ModuleEntry {
  manifest: ModuleManifest;
  load(): Promise<{ default: ModuleDefinition }>;
  /** URL of a card image. */
  thumbnail?: string;
  /** Template gallery pictures by preset id. */
  presetThumbnails?: Record<string, string>;
  /** Choice card pictures by parameter, then option value. */
  optionThumbnails?: Record<string, Record<string, string>>;
}

export interface HubOptions {
  title?: string;
  tagline?: string;
  modules: ModuleEntry[];
  host?: Host;
  /** Links shown in the gallery footer. */
  links?: { label: string; href: string }[];
  /** Buttons in the gallery footer; `run` gets the button to show progress on. */
  actions?: { label: string; run(button: HTMLButtonElement): void }[];
  /** The app version; modules `added` or `updated` in this or the previous minor version get a badge. */
  version?: string;
}

const PROCESS_LABELS: Record<string, string> = { '3d-print': '3D print', laser: 'Laser', cnc: 'CNC', tool: 'Tool' };

/**
 * The hub's categories: fewer than the Generator Library's slugs, so no chip holds a
 * single generator. Laser cutting goes by process. A slug not listed gets its own chip.
 */
export const HUB_CATEGORIES: { id: string; label: string; slugs?: string[]; process?: string }[] = [
  { id: 'gifts', label: 'Gifts', slugs: ['gifts'] },
  { id: 'home', label: 'Home and lighting', slugs: ['home', 'vases-lamps'] },
  { id: 'text', label: 'Signs, text and keychains', slugs: ['signs-text', 'keychains', 'customizers'] },
  { id: 'storage', label: 'Storage and boxes', slugs: ['storage', 'boxes'] },
  { id: 'games', label: 'Games and fidgets', slugs: ['puzzles-games'] },
  { id: 'mechanical', label: 'Tools and mechanical', slugs: ['mechanical'] },
  { id: 'laser', label: 'Laser cutting', process: 'laser' },
];

/** A slug as words: "puzzles-games" → "Puzzles and games". */
export const slugLabel = (slug: string): string => {
  const words = slug.split('-');
  const text = words.length === 2 ? `${words[0]} and ${words[1]}` : words.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** The hub category a module shows under (the first that takes its slug), for its card tag. */
export function hubCategory(m: ModuleManifest): { id: string; label: string } | null {
  const c = HUB_CATEGORIES.find((x) => x.slugs?.includes(m.category ?? ''));
  if (c) return c;
  return m.category ? { id: m.category, label: slugLabel(m.category) } : null;
}

const inCategory = (m: ModuleManifest, id: string): boolean => {
  const c = HUB_CATEGORIES.find((x) => x.id === id);
  if (!c) return m.category === id;
  return (c.process !== undefined && m.process === c.process) || Boolean(c.slugs?.includes(m.category ?? ''));
};

/** "New" or "Updated" when the module changed in this or the previous minor version. */
export function badgeFor(m: ModuleManifest, version: string | undefined): 'New' | 'Updated' | null {
  if (!version) return null;
  const minor = (v: string) => {
    const [a = 0, b = 0] = v.split('.').map(Number);
    return a * 1000 + b;
  };
  const now = minor(version);
  const recent = (v?: string) => v !== undefined && now - minor(v) <= 1 && now >= minor(v);
  if (recent(m.added)) return 'New';
  if (recent(m.updated)) return 'Updated';
  return null;
}

export interface Route {
  view: 'gallery' | 'module';
  id?: string;
  share?: string;
}

export function parseRoute(hash: string): Route {
  const m = /^#\/m\/([a-z0-9-]+)(?:\?(.*))?$/.exec(hash);
  if (!m) return { view: 'gallery' };
  const share = new URLSearchParams(m[2] ?? '').get('s') ?? undefined;
  return share ? { view: 'module', id: m[1]!, share } : { view: 'module', id: m[1]! };
}

export function createHub(root: HTMLElement, opts: HubOptions): { dispose(): void; readonly mounted: Mounted | null } {
  const host = opts.host ?? browserHost('hub');
  const title = opts.title ?? 'Print Factory';
  let mounted: Mounted | null = null;
  let current = '';
  let query = '';
  let category = '';
  applyTheme();

  const badge = (m: ModuleManifest) => {
    const b = badgeFor(m, opts.version);
    return b ? h('span', { class: `pf-hub-badge ${b === 'Updated' ? 'pf-updated' : ''}` }, b) : null;
  };
  /** The process and the category, once each ("Laser", not "Laser · Laser"). */
  const tags = (m: ModuleManifest): string[] => {
    const out = [PROCESS_LABELS[m.process] ?? m.process];
    const c = hubCategory(m);
    if (c && !out.some((t) => c.label.toLowerCase().startsWith(t.toLowerCase()))) out.push(c.label);
    return out;
  };

  function gallery() {
    document.title = title;
    const search = h('input', { type: 'search', class: 'pf-input pf-hub-search', placeholder: 'Search generators', value: query, 'aria-label': 'Search generators' });
    const extra = [...new Set(opts.modules.map((m) => m.manifest.category).filter((c): c is string => Boolean(c) && !HUB_CATEGORIES.some((x) => x.slugs?.includes(c!))))];
    const cats = [...HUB_CATEGORIES, ...extra.map((id) => ({ id, label: slugLabel(id) }))].filter((c) => opts.modules.some((m) => inCategory(m.manifest, c.id)));
    const chips = h('div', { class: 'pf-hub-chips', role: 'radiogroup', 'aria-label': 'Category' });
    const grid = h('div', { class: 'pf-hub-grid' });
    const choices = [{ id: '', label: 'All' }, ...cats];
    const renderChips = (focus = false) => {
      const buttons = choices.map((c, i) =>
        h(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(category === c.id),
            tabindex: category === c.id ? '0' : '-1',
            class: `pf-seg ${category === c.id ? 'pf-on' : ''}`,
            onclick: () => pickCategory(c.id),
            onkeydown: (e: KeyboardEvent) => {
              const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              pickCategory(choices[(i + step + choices.length) % choices.length]!.id, true);
            },
          },
          c.label,
        ),
      );
      chips.replaceChildren(...buttons);
      if (focus) buttons.find((b) => b.getAttribute('aria-checked') === 'true')?.focus();
    };
    const pickCategory = (id: string, focus = false) => {
      category = id;
      renderChips(focus);
      renderGrid();
    };
    const renderGrid = () => {
      const q = query.trim().toLowerCase();
      const list = opts.modules
        .filter(
          (m) =>
            (!category || inCategory(m.manifest, category)) &&
            (!q || [m.manifest.name, m.manifest.summary, ...(m.manifest.tags ?? [])].join(' ').toLowerCase().includes(q)),
        )
        .sort((a, b) => a.manifest.name.localeCompare(b.manifest.name, 'en'));
      grid.replaceChildren(
        ...list.map((m) =>
          h(
            'a',
            { class: 'pf-hub-card', href: `#/m/${m.manifest.id}`, dataset: { id: m.manifest.id } },
            h(
              'div',
              { class: 'pf-hub-thumb' },
              m.thumbnail ? h('img', { src: m.thumbnail, alt: '', loading: 'lazy' }) : icon(m.manifest.process === 'laser' ? 'layers' : 'cube', 40),
              badge(m.manifest),
            ),
            h(
              'div',
              { class: 'pf-hub-card-body' },
              h('h2', null, m.manifest.name),
              h('p', null, m.manifest.summary),
              h('div', { class: 'pf-hub-tags' }, ...tags(m.manifest).map((t) => h('span', { class: 'pf-tag' }, t))),
            ),
          ),
        ),
      );
      if (!list.length) grid.append(h('p', { class: 'pf-muted' }, 'No generators match.'));
    };
    search.addEventListener('input', () => {
      query = search.value;
      renderGrid();
    });
    renderChips();
    renderGrid();
    // My designs: what you saved, newest first, above the generators.
    const designs = h('section', { class: 'pf-hub-designs', hidden: true, 'aria-label': 'My designs' });
    void listDesigns().then((list) => {
      const known = list.filter((d) => opts.modules.some((m) => m.manifest.id === d.module)).slice(0, 12);
      if (!known.length) return;
      designs.hidden = false;
      designs.append(
        h('h2', null, 'My designs'),
        h(
          'ul',
          null,
          ...known.map((d) => {
            const m = opts.modules.find((x) => x.manifest.id === d.module)!;
            const v = d.versions[0]!;
            return h(
              'li',
              null,
              h(
                'button',
                {
                  type: 'button',
                  class: 'pf-hub-design',
                  onclick: () => {
                    openLater(v.project);
                    location.hash = `#/m/${d.module}`;
                  },
                },
                v.picture ? h('img', { src: v.picture, alt: '' }) : null,
                h('strong', null, d.name),
                h('small', null, m.manifest.name),
              ),
            );
          }),
        ),
      );
    });
    root.replaceChildren(
      h(
        'div',
        { class: 'pf-hub' },
        h('header', { class: 'pf-hub-head' }, h('div', null, h('h1', null, title), opts.tagline ? h('p', { class: 'pf-muted' }, opts.tagline) : null), search),
        designs,
        cats.length > 1 ? chips : null,
        grid,
        opts.links?.length || opts.actions?.length
          ? h(
              'footer',
              { class: 'pf-hub-foot' },
              ...(opts.links ?? []).map((l) => h('a', { href: l.href, target: '_blank', rel: 'noopener' }, l.label)),
              ...(opts.actions ?? []).map((a) => {
                const b = h('button', { type: 'button', class: 'pf-btn pf-btn-small' }, a.label) as HTMLButtonElement;
                b.addEventListener('click', () => a.run(b));
                return b;
              }),
            )
          : null,
      ),
    );
  }

  async function route() {
    const hash = location.hash;
    const r = parseRoute(hash);
    const key = r.view === 'module' ? `m:${r.id}` : 'gallery';
    if (key === current && r.view === 'module') return; // only the share token changed
    mounted?.unmount();
    mounted = null;
    current = key;
    if (r.view === 'gallery') return gallery();
    const entry = opts.modules.find((m) => m.manifest.id === r.id);
    if (!entry) {
      root.replaceChildren(h('div', { class: 'pf-hub' }, h('h1', null, 'Not found'), h('p', null, `There is no generator called “${r.id}”. `, h('a', { href: '#/' }, 'See all generators'))));
      return;
    }
    root.replaceChildren(h('div', { class: 'pf-hub-loading' }, h('span', { class: 'pf-spinner' }), `Loading ${entry.manifest.name}…`));
    const def = (await entry.load()).default;
    if (current !== key) return;
    document.title = `${def.manifest.name} · ${title}`;
    const mountOpts: Parameters<typeof mountModule>[2] = {
      host,
      onHome: () => (location.hash = '#/'),
      linkFor: (t) => `${location.href.split('#')[0]}#/m/${def.manifest.id}${t ? `?s=${t}` : ''}`,
      onSettings: (t) => {
        const next = `#/m/${def.manifest.id}${t ? `?s=${t}` : ''}`;
        // replaceState fires no hashchange, so the module stays mounted.
        if (location.hash !== next) history.replaceState(null, '', next);
      },
    };
    mountOpts.moduleLink = (id) => `#/m/${id}`;
    if (r.share) mountOpts.share = r.share;
    if (entry.presetThumbnails) mountOpts.presetThumbnails = entry.presetThumbnails;
    if (entry.optionThumbnails) mountOpts.optionThumbnails = entry.optionThumbnails;
    mounted = mountModule(root, def, mountOpts);
  }

  window.addEventListener('hashchange', route);
  void route();
  return {
    dispose() {
      window.removeEventListener('hashchange', route);
      mounted?.unmount();
    },
    get mounted() {
      return mounted;
    },
  };
}
