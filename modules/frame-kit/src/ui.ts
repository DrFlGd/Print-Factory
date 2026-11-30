/**
 * The frame designer's own panels, on top of the generated form:
 *
 * - Profile and texture: the cross-section drawn to scale with the picture, glass, mat, back
 *   plate and tabs in the rabbet, the corner peg, and the sizes; profile and texture pickers
 *   drawn from the same maths the build uses.
 * - Layout: the frame from the front with the words and graphics on it; drag one to move it.
 * - Assembled: solid pictures of the finished frame from the front and at an angle.
 */
import type { BuildResult, ModuleUI, Part, RGB } from '@pf/core';
import { h } from '@pf/shell';
import type { Dims } from './dims';
import { anchor, dims, FIT } from './dims';
import { PROFILES, sectionPolygon, unitProfile } from './profile';
import { TEXTURES, textureFn } from './texture';
import type { Params, Place } from './types';

const NS = 'http://www.w3.org/2000/svg';
type Attrs = Record<string, string | number>;
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (SVGElement | string)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const k of kids) el.append(k);
  return el;
}

const css = (c: readonly number[]) => `rgb(${c[0]} ${c[1]} ${c[2]})`;
const shade = (c: readonly number[], k: number) => `rgb(${Math.round(c[0]! * k)} ${Math.round(c[1]! * k)} ${Math.round(c[2]! * k)})`;
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

const STYLE = `
.fk-diagram svg, .fk-front svg { width: 100%; height: auto; display: block; background: var(--pf-panel-2); border-radius: var(--pf-radius-sm); }
.fk-label { margin: 10px 0 6px; font-size: 12px; color: var(--pf-muted); font-weight: 600; }
.fk-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.fk-pick { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px 3px; border: 1px solid var(--pf-line); border-radius: var(--pf-radius-sm); background: var(--pf-panel); cursor: pointer; font: inherit; font-size: 11px; color: var(--pf-text); }
.fk-pick:hover { border-color: var(--pf-line-strong); }
.fk-pick.pf-on { border-color: var(--pf-accent); background: var(--pf-accent-soft); }
.fk-pick svg, .fk-pick canvas { width: 100%; height: auto; display: block; border-radius: 4px; }
.fk-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 6px; font-size: 11px; color: var(--pf-muted); }
.fk-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
.fk-front .fk-item { cursor: grab; }
.fk-front .fk-item:hover .fk-box, .fk-front .fk-item.fk-on .fk-box { stroke: var(--pf-accent); stroke-opacity: 1; }
.fk-front.fk-dragging, .fk-front.fk-dragging .fk-item { cursor: grabbing; }
.fk-shots { display: grid; gap: 8px; }
.fk-shots img { width: 100%; height: auto; display: block; background: var(--pf-panel-2); border-radius: var(--pf-radius-sm); }
.fk-note { font-size: 12px; color: var(--pf-muted); margin: 6px 0 0; }
`;

interface MetaItem {
  key: string;
  name: string;
  kind: 'text' | 'graphic';
  at: [number, number];
  angle: number;
  size: [number, number];
  color: RGB;
  path: string;
}
interface Meta {
  items: MetaItem[];
  peg: { s: number; z: number; hc: number; hb: number; kind: string } | null;
}

export function ui(api: ModuleUI): () => void {
  const stops: (() => void)[] = [];
  let meta: Meta | null = null;
  let latest: BuildResult | null = null;
  const values = () => api.values() as unknown as Params;

  /* ------------------------------------------------------------ profile */
  const prof = api.panel({ title: 'Profile and texture', id: 'frame-profile' });
  const diagram = h('div', { class: 'fk-diagram' });
  const legend = h('div', { class: 'fk-legend' });
  const profGrid = h('div', { class: 'fk-grid' });
  const texGrid = h('div', { class: 'fk-grid' });
  prof.append(h('style', null, STYLE), diagram, legend, h('div', { class: 'fk-label' }, 'Profile'), profGrid, h('div', { class: 'fk-label' }, 'Texture'), texGrid);

  const profBtns = new Map<string, HTMLButtonElement>();
  for (const pr of PROFILES) {
    const unit = unitProfile(pr.id);
    const W = 60;
    const H = 30;
    const poly: [number, number][] = [[4, H - 2], ...unit.map(([t, f]) => [4 + t * (W - 8), H - 8 - f * 16] as [number, number]), [W - 4, H - 2]];
    const pic = svg('svg', { viewBox: `0 0 ${W} ${H}` }, svg('polygon', { points: pts(poly), fill: 'currentColor', opacity: 0.75 }));
    const b = h('button', { type: 'button', class: 'fk-pick', title: pr.description }, pic as unknown as HTMLElement, pr.name);
    b.addEventListener('click', () => api.set('profile', pr.id));
    profBtns.set(pr.id, b);
    profGrid.append(b);
  }

  const texBtns = new Map<string, HTMLButtonElement>();
  let texColour = '';
  function drawTextures(color: readonly number[]) {
    const key = color.join(',');
    if (key === texColour) return;
    texColour = key;
    texGrid.replaceChildren();
    for (const t of TEXTURES) {
      const c = h('canvas', { width: 64, height: 40 });
      const g = c.getContext('2d');
      if (g) {
        const img = g.createImageData(64, 40);
        const fn = textureFn(t.id, 1, 45, 7);
        const mm = 0.4;
        const at = (x: number, y: number) => (fn ? fn({ u: x * mm, v: y * mm, x: x * mm, y: y * mm }) : 0);
        for (let y = 0; y < 40; y++)
          for (let x = 0; x < 64; x++) {
            // Lit from the top left: the slope of the pressed-in height.
            const dx = at(x + 1, y) - at(x - 1, y);
            const dy = at(x, y + 1) - at(x, y - 1);
            const k = Math.max(0.35, Math.min(1.25, 0.95 + 0.9 * (dx + dy) - 0.25 * at(x, y)));
            const o = (y * 64 + x) * 4;
            img.data[o] = Math.min(255, color[0]! * k);
            img.data[o + 1] = Math.min(255, color[1]! * k);
            img.data[o + 2] = Math.min(255, color[2]! * k);
            img.data[o + 3] = 255;
          }
        g.putImageData(img, 0, 0);
      }
      const b = h('button', { type: 'button', class: 'fk-pick', title: t.description }, c, t.name);
      b.addEventListener('click', () => api.set('texture', t.id));
      texBtns.set(t.id, b);
      texGrid.append(b);
    }
  }

  function drawDiagram(p: Params, d: Dims) {
    const W = d.W;
    const H = d.H;
    const left = Math.min(-12, -0.6 * W);
    const x0 = left - 2;
    const x1 = W + 3;
    const y0 = -3;
    const y1 = H + 5;
    const vb = `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`;
    const g = svg('g', { transform: 'scale(1,-1)' });
    const sec = sectionPolygon(d.face, W, d.rw, d.rd);
    const sw = (W / 200).toFixed(3);
    // The stack in the rabbet, from the opening's edge in towards the picture.
    const edge = d.rw - FIT.open;
    const layer = (z: [number, number] | null, color: string, from = left) => {
      if (!z) return;
      g.append(svg('rect', { x: from, y: z[0], width: edge - from, height: z[1] - z[0], fill: color, stroke: 'rgb(0 0 0 / 35%)', 'stroke-width': sw }));
    };
    layer(d.z.glazing, 'rgb(170 210 230 / 70%)');
    layer(d.z.mat, css(p.matColor));
    layer(d.z.photo, 'rgb(90 130 170)');
    layer(d.z.backing, css(p.backColor));
    if (d.z.tab) {
      const [t0, t1] = d.z.tab;
      g.append(svg('rect', { x: d.rw - 7, y: t0, width: 7 + FIT.tabDepth, height: t1 - t0, fill: shade(p.backColor, 0.8), stroke: 'rgb(0 0 0 / 35%)', 'stroke-width': sw }));
    }
    g.append(svg('polygon', { points: pts(sec), fill: css(p.frameColor), stroke: shade(p.frameColor, 0.6), 'stroke-width': sw }));
    if (d.z.tab) {
      const [t0, t1] = d.z.tab;
      g.append(svg('rect', { x: d.rw, y: t0 - FIT.tabClear, width: FIT.tabDepth, height: t1 - t0 + FIT.tabClear, fill: 'none', stroke: 'rgb(255 255 255 / 80%)', 'stroke-width': sw, 'stroke-dasharray': '0.6 0.4' }));
      g.append(svg('rect', { x: d.rw - 7, y: t0, width: 7 + FIT.tabDepth, height: t1 - t0, fill: shade(p.backColor, 0.8), opacity: 0.85 }));
    }
    if (meta?.peg) {
      const q = meta.peg;
      g.append(svg('rect', { x: q.s - q.hc, y: q.z - q.hb, width: 2 * q.hc, height: 2 * q.hb, fill: 'rgb(224 89 42 / 45%)', stroke: 'rgb(224 89 42)', 'stroke-width': sw, 'stroke-dasharray': '0.6 0.4' }));
    }
    // Sizes.
    const t = (x: number, y: number, s: string, anchorAt = 'middle') => {
      const el = svg('text', { x, y: -y, 'font-size': Math.max(1.6, W / 16).toFixed(2), 'text-anchor': anchorAt, fill: 'currentColor', transform: 'scale(1,-1)' }, s);
      g.append(el);
    };
    const f = (n: number) => (Math.round(n * 10) / 10).toString();
    const line = (a: [number, number], b: [number, number]) => g.append(svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'currentColor', 'stroke-width': sw, opacity: 0.6 }));
    line([0, -1.5], [W, -1.5]);
    t(W / 2, -2.8, `${f(W)} wide`);
    line([W + 1.5, 0], [W + 1.5, H]);
    t(W + 1.2, H + 1.4, `${f(H)} deep`, 'end');
    t(left + 0.5, -2.8, `rabbet ${f(d.rw)} × ${f(d.rd)}`, 'start');
    const svgEl = svg('svg', { viewBox: vb, role: 'img', 'aria-label': `Cross-section: ${f(W)} mm wide, ${f(H)} mm deep, rabbet ${f(d.rd)} mm` }, g);
    diagram.replaceChildren(svgEl as unknown as HTMLElement);
    const key = (c: string, s: string) => h('span', null, h('i', { style: `background:${c}` }), s);
    legend.replaceChildren(
      ...[
        d.z.glazing ? key('rgb(170 210 230)', 'Glass') : null,
        d.z.mat ? key(css(p.matColor), 'Mat') : null,
        key('rgb(90 130 170)', 'Picture'),
        d.z.backing ? key(css(p.backColor), 'Back plate and tab') : null,
        meta?.peg ? key('rgb(224 89 42)', meta.peg.kind === 'snap' ? 'Snap peg' : 'Peg') : null,
      ].filter((x): x is HTMLElement => !!x),
    );
  }

  /* ------------------------------------------------------------ layout */
  const lay = api.panel({ title: 'Layout', id: 'frame-layout' });
  const front = h('div', { class: 'fk-front' });
  lay.append(front, h('p', { class: 'fk-note' }, 'Drag words and graphics to move them. Add them under Text and Graphic below.'));
  let selected = '';

  function drawFront(p: Params, d: Dims) {
    const [ow, oh] = d.outer;
    const [sw, sh] = d.sight;
    const m = 4;
    const g = svg('g', { transform: 'scale(1,-1)' });
    const band = `M${-ow / 2} ${-oh / 2}H${ow / 2}V${oh / 2}H${-ow / 2}Z M${-sw / 2} ${-sh / 2}V${sh / 2}H${sw / 2}V${-sh / 2}Z`;
    g.append(svg('path', { d: band, fill: css(p.frameColor), 'fill-rule': 'evenodd', stroke: shade(p.frameColor, 0.6), 'stroke-width': 0.4 }));
    g.append(svg('rect', { x: -sw / 2, y: -sh / 2, width: sw, height: sh, fill: 'rgb(150 175 200 / 45%)' }));
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const)
      g.append(svg('line', { x1: (sx * sw) / 2, y1: (sy * sh) / 2, x2: (sx * ow) / 2, y2: (sy * oh) / 2, stroke: shade(p.frameColor, 0.55), 'stroke-width': 0.5 }));
    // The middle of each side, to line things up by.
    const cx = sw / 2 + d.W / 2;
    const cy = sh / 2 + d.W / 2;
    for (const [x1, y1, x2, y2] of [[-sw / 2, cy, sw / 2, cy], [-sw / 2, -cy, sw / 2, -cy], [-cx, -sh / 2, -cx, sh / 2], [cx, -sh / 2, cx, sh / 2]] as const)
      g.append(svg('line', { x1, y1, x2, y2, stroke: 'white', 'stroke-width': 0.3, 'stroke-dasharray': '2 2', opacity: 0.5 }));
    const items = meta?.items ?? [];
    for (const it of items) {
      const ig = svg('g', { class: `fk-item${it.key === selected ? ' fk-on' : ''}` });
      ig.append(svg('path', { d: it.path, fill: p.artStyle === 'carved' ? shade(p.frameColor, 0.55) : css(it.color), stroke: shade(it.color, 0.5), 'stroke-width': 0.2 }));
      const [w, hh] = it.size;
      ig.append(svg('rect', { class: 'fk-box', x: -w / 2 - 1.5, y: -hh / 2 - 1.5, width: w + 3, height: hh + 3, fill: 'transparent', stroke: 'white', 'stroke-opacity': 0.4, 'stroke-width': 0.5, 'stroke-dasharray': '1.5 1', transform: `translate(${it.at[0]} ${it.at[1]}) rotate(${it.angle})` }));
      ig.addEventListener('pointerdown', (e) => startDrag(e, it, ig, d));
      g.append(ig);
    }
    const s = svg('svg', { viewBox: `${-ow / 2 - m} ${-oh / 2 - m} ${ow + 2 * m} ${oh + 2 * m}`, role: 'img', 'aria-label': 'The frame from the front' }, g);
    front.replaceChildren(s as unknown as HTMLElement);
  }

  let drag: { it: MetaItem; g: SVGGElement; start: [number, number]; ctm: DOMMatrix; id: number } | null = null;
  function toLocal(ctm: DOMMatrix, e: PointerEvent): [number, number] {
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm);
    return [q.x, q.y];
  }
  function startDrag(e: PointerEvent, it: MetaItem, g: SVGGElement, _d: Dims) {
    const parent = g.parentNode as SVGGElement;
    const ctm = parent.getScreenCTM()?.inverse();
    if (!ctm) return;
    e.preventDefault();
    selected = it.key;
    drag = { it, g, start: toLocal(ctm, e), ctm, id: e.pointerId };
    g.setPointerCapture(e.pointerId);
    front.classList.add('fk-dragging');
    g.classList.add('fk-on');
    g.addEventListener('pointermove', onMove);
    g.addEventListener('pointerup', onUp);
    g.addEventListener('pointercancel', onUp);
  }
  function delta(e: PointerEvent): [number, number] {
    if (!drag) return [0, 0];
    const [x, y] = toLocal(drag.ctm, e);
    return [x - drag.start[0], y - drag.start[1]];
  }
  function onMove(e: PointerEvent) {
    if (!drag) return;
    const [dx, dy] = delta(e);
    drag.g.setAttribute('transform', `translate(${dx} ${dy})`);
  }
  function onUp(e: PointerEvent) {
    if (!drag) return;
    const { it, g } = drag;
    const [dx, dy] = delta(e);
    g.removeEventListener('pointermove', onMove);
    g.removeEventListener('pointerup', onUp);
    g.removeEventListener('pointercancel', onUp);
    front.classList.remove('fk-dragging');
    drag = null;
    if (Math.hypot(dx, dy) < 0.3) return;
    const v = values();
    const place = v[`${it.key}Place` as keyof Params] as Place;
    const off = (v[`${it.key}Offset` as keyof Params] as number[] | undefined) ?? [0, 0];
    const a = anchor(dims(v), place);
    let along = (off[0] ?? 0) + dx * a.along[0] + dy * a.along[1];
    let out = (off[1] ?? 0) + dx * a.out[0] + dy * a.out[1];
    // Snap to the middle of the side and its centre line.
    if (Math.abs(along) < 1.5) along = 0;
    if (Math.abs(out) < 1) out = 0;
    api.set(`${it.key}Offset`, [Math.round(along * 2) / 2, Math.round(out * 2) / 2]);
  }

  /* ------------------------------------------------------------ assembled pictures */
  const shots = api.panel({ title: 'Assembled', side: 'right', id: 'frame-shots' });
  const shotBox = h('div', { class: 'fk-shots' });
  shots.append(shotBox);
  let shotTimer = 0;
  let ticket = 0;
  async function renderShots() {
    const r = latest;
    const my = ++ticket;
    if (!r) return;
    const v = values();
    const shown = r.parts.filter((q) => q.role === 'preview' && !/^(Your picture|Glass)/.test(q.name));
    if (!shown.length) {
      shotBox.replaceChildren(h('p', { class: 'fk-note' }, 'Set Preview to Assembled to see the finished frame here.'));
      return;
    }
    const lean = v.backing && v.stand === 'kickstand' && v.preview !== 'exploded' ? v.lean : 0;
    // Face up for the straight-on picture: undo the stand's lean and the quarter turn.
    const a = ((lean - 90) * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const solid = (q: Part, flat: boolean): Part => {
      const pos = new Float32Array(q.positions);
      if (flat)
        for (let i = 0; i < pos.length; i += 3) {
          const y = pos[i + 1]!;
          const z = pos[i + 2]!;
          pos[i + 1] = y * c - z * s;
          pos[i + 2] = y * s + z * c;
        }
      return { ...q, positions: pos, role: 'print' };
    };
    const photo = r.parts.filter((q) => q.name === 'Your picture');
    try {
      const front1 = await api.picture([...shown, ...photo].map((q) => solid(q, true)), { width: 520, height: 520, view: 'top' });
      const angle = await api.picture([...shown, ...photo].map((q) => solid(q, false)), { width: 520, height: 400, view: 'iso' });
      if (my !== ticket) return;
      shotBox.replaceChildren(h('img', { src: front1, alt: 'The frame from the front' }), h('img', { src: angle, alt: 'The frame at an angle' }));
    } catch {
      if (my === ticket) shotBox.replaceChildren(h('p', { class: 'fk-note' }, 'Pictures need WebGL.'));
    }
  }

  /* ------------------------------------------------------------ wiring */
  function refresh() {
    const p = values();
    let d: Dims;
    try {
      d = dims(p);
    } catch {
      return;
    }
    for (const [id, b] of profBtns) b.classList.toggle('pf-on', id === p.profile);
    drawTextures(p.frameColor);
    for (const [id, b] of texBtns) b.classList.toggle('pf-on', id === p.texture);
    drawDiagram(p, d);
    if (!drag) drawFront(p, d);
  }
  stops.push(api.onValues(refresh));
  stops.push(
    api.onResult((r) => {
      latest = r;
      meta = (r.meta as unknown as Meta | undefined) ?? null;
      refresh();
      window.clearTimeout(shotTimer);
      shotTimer = window.setTimeout(() => void renderShots(), 200);
    }),
  );
  refresh();
  return () => {
    window.clearTimeout(shotTimer);
    ticket++;
    for (const s of stops) s();
  };
}
