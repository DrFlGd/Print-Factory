/**
 * Stained-glass suncatchers.
 *
 * A design is a set of coloured regions (a rose window, a harlequin lattice, or a traced
 * picture) clipped to an outline. Each region shrinks by half the line width to become a
 * pane; whatever is left inside the outline and its border is the lead: one dark solid,
 * taller than the panes, that holds them. Panes and lead stand on the bed, so the flat
 * face is the side that faces the window.
 *
 * Panes print in translucent filament (one part per colour), on one clear floor to colour
 * with glass paint, or not at all, leaving open cells to fill with resin.
 */
import type { BuildResult, Contour, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { circle, rect, roundedRect } from '@pf/shapes';

export interface Params {
  source: 'rose' | 'harlequin' | 'picture';
  rings: number;
  petals: number;
  diamonds: number;
  outline: 'circle' | 'arch' | 'rectangle' | 'picture';
  size: number;
  aspect: number;
  loop: boolean;
  came: number;
  border: number;
  cameHeight: number;
  minPane: number;
  glass: 'printed' | 'floor' | 'open';
  glassThickness: number;
  cameColor: RGB;
  glass1: RGB;
  glass2: RGB;
  glass3: RGB;
  glass4: RGB;
  background: RGB;
  clearColor: RGB;
}

/** The traced picture (the shell's PreparedImage). */
export interface SuncatcherImage {
  width: number;
  height: number;
  silhouette: Contour[];
  regions: { index: number; color: RGB; contours: Contour[] }[];
}

interface Region {
  section: CrossSection;
  color: RGB;
}

const LOOP = { outer: 5, inner: 2.6 };
const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** Width and height of the outline for a design `size` on its longer side. */
export function outlineSize(p: Pick<Params, 'outline' | 'size' | 'aspect'>): { w: number; h: number } {
  if (p.outline === 'circle' || p.outline === 'picture') return { w: p.size, h: p.size };
  return p.aspect >= 1 ? { w: p.size / p.aspect, h: p.size } : { w: p.size, h: p.size * p.aspect };
}

function outlineOf(ctx: ManifoldContext<Params>, p: Params, w: number, h: number): CrossSection {
  const segs = ctx.draft ? 64 : 160;
  if (p.outline === 'rectangle') return ctx.cs([roundedRect(w, h, Math.min(w, h) * 0.04)]);
  if (p.outline === 'arch') {
    const r = w / 2;
    const body = ctx.cs([rect(w, Math.max(0.1, h - r))]).translate([0, -r / 2]);
    const top = ctx.cs([circle(r, segs)]).translate([0, h / 2 - r]);
    return body.add(top);
  }
  return ctx.cs([circle(w / 2, segs)]);
}

/** An annular sector from angle a0 to a1 (radians) between radii r0 and r1. */
function sector(r0: number, r1: number, a0: number, a1: number, steps: number): Contour {
  const out: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push(r1 * Math.cos(a), r1 * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / steps;
    if (r0 > 0) out.push(r0 * Math.cos(a), r0 * Math.sin(a));
  }
  if (r0 <= 0) out.push(0, 0);
  return out;
}

/** Rose window: a centre disc in glass 3 and rings of panes in glass 1 and 2, each ring turned half a pane. */
export function rosePanes(p: Pick<Params, 'rings' | 'petals'>, radius: number): { contour: Contour; colour: number }[] {
  const out: { contour: Contour; colour: number }[] = [];
  const step = radius / (p.rings + 1);
  out.push({ contour: circle(step, 64), colour: 2 });
  let count = p.petals;
  for (let k = 1; k <= p.rings; k++) {
    const r0 = step * k;
    // The last ring runs past the outline so a non-round window is filled to its corners.
    const r1 = k === p.rings ? radius * 2.2 : step * (k + 1);
    while ((2 * Math.PI * ((r0 + Math.min(r1, step * (k + 1))) / 2)) / count > 2.2 * step) count *= 2;
    const turn = k % 2 ? 0 : Math.PI / count;
    for (let j = 0; j < count; j++) {
      const a0 = (2 * Math.PI * j) / count + Math.PI / 2 + turn;
      out.push({ contour: sector(r0, r1, a0, a0 + (2 * Math.PI) / count, Math.max(4, Math.ceil(96 / count))), colour: (k + j) % 2 ? 1 : 0 });
    }
  }
  return out;
}

/** Harlequin: diamonds `across` to the width, twice as tall as wide, in four colours. */
export function harlequinPanes(across: number, w: number, h: number): { contour: Contour; colour: number }[] {
  const dw = w / across;
  const dh = dw * 1.6;
  const out: { contour: Contour; colour: number }[] = [];
  const rows = Math.ceil(h / (dh / 2)) + 2;
  for (let j = -rows; j <= rows; j++)
    for (let i = -across - 1; i <= across + 1; i++) {
      const x = i * dw + (j % 2 ? dw / 2 : 0);
      const y = (j * dh) / 2;
      if (Math.abs(x) > w / 2 + dw || Math.abs(y) > h / 2 + dh) continue;
      out.push({ contour: [x, y - dh / 2, x + dw / 2, y, x, y + dh / 2, x - dw / 2, y], colour: (((i + 2 * j) % 4) + 4) % 4 });
    }
  return out;
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const palette: RGB[] = [p.glass1, p.glass2, p.glass3, p.glass4];
  const image = ctx.inputs.image as SuncatcherImage | undefined;
  const picture = p.source === 'picture' && image && image.regions.length ? image : null;
  if (p.source === 'picture' && !picture) note('Choose a picture in the Picture panel; a rose window stands in until then.', 'warning');

  let { w, h } = outlineSize(p);
  const regions: Region[] = [];
  let outline: CrossSection;

  if (picture) {
    const k = p.size / Math.max(picture.width, picture.height);
    const place = (c: Contour[]) =>
      ctx
        .cs(c)
        .translate([-picture.width / 2, -picture.height / 2])
        .scale([k, k]);
    if (p.outline === 'picture') {
      outline = place(picture.silhouette);
      const b = outline.bounds();
      w = b.max[0] - b.min[0];
      h = b.max[1] - b.min[1];
    } else {
      // The picture fills the outline's inner square; the rest is background glass.
      outline = outlineOf(ctx, p, w, h);
    }
    for (const r of picture.regions) regions.push({ section: place(r.contours), color: r.color });
    if (p.outline !== 'picture') {
      const covered = ctx.CrossSection.union(regions.map((r) => r.section));
      regions.push({ section: outline.subtract(covered), color: p.background });
    }
  } else {
    outline = outlineOf(ctx, p, w, h);
    const panes = p.source === 'harlequin' ? harlequinPanes(p.diamonds, w, h) : rosePanes(p, Math.max(w, h) / 2);
    for (const pane of panes) regions.push({ section: ctx.cs([pane.contour]), color: palette[pane.colour]! });
  }

  // Panes: each region inside the outline, shrunk by half the line width; slivers go to lead.
  let small = 0;
  const panes: Region[] = [];
  for (const r of regions) {
    const shrunk = ctx.offset(r.section.intersect(outline), -p.came / 2);
    if (shrunk.isEmpty()) continue;
    const keep = shrunk.decompose().filter((piece) => {
      if (piece.area() >= p.minPane) return true;
      small++;
      return false;
    });
    if (keep.length) panes.push({ section: ctx.CrossSection.union(keep), color: r.color });
  }
  if (!panes.length && !diagnostics.some((d) => d.level === 'error')) note('No pane is left: make the lines thinner or the design larger.', 'error');

  // Lead: the outline and its border, less the panes, plus the loop.
  const all = ctx.CrossSection.union(panes.map((r) => r.section));
  let lead = ctx.offset(outline, p.border).subtract(all);
  const ob = ctx.offset(outline, p.border).bounds();
  if (p.loop) {
    // The loop sits on the outline's highest point, overlapping it so they join.
    const top = ob.max[1];
    const at = top + LOOP.outer - p.border - 0.6;
    const hole = ctx.cs([circle(LOOP.inner, 32)]).translate([0, at]);
    lead = lead.add(ctx.cs([circle(LOOP.outer, 48)]).translate([0, at])).subtract(hole);
  }

  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };
  add(ctx.extrude(lead, p.cameHeight), 'Lead', p.cameColor);
  const pane = Math.min(p.glassThickness, p.cameHeight);
  if (p.glass === 'printed') {
    // One part per colour, panes of the same colour together.
    const byColour = new Map<string, { color: RGB; sections: CrossSection[] }>();
    for (const r of panes) {
      const key = r.color.join(',');
      const e = byColour.get(key) ?? { color: r.color, sections: [] };
      e.sections.push(r.section);
      byColour.set(key, e);
    }
    let n = 0;
    for (const e of byColour.values()) add(ctx.extrude(ctx.CrossSection.union(e.sections), pane), `Glass ${++n}`, e.color);
  } else if (p.glass === 'floor') {
    add(ctx.extrude(all, pane), 'Clear floor', p.clearColor);
  }

  if (small) note(`${small} pane${small === 1 ? ' is' : 's are'} under ${fmt(p.minPane)} mm² and filled with lead.`);
  if (p.glass === 'printed') note(`Print the glass in translucent filament (${fmt(pane)} mm, about ${Math.max(1, Math.round(pane / ctx.printer.layerHeight))} layers) and the lead in black or dark grey.`);
  if (p.glass === 'floor') note('Print the floor in clear or white translucent filament, then colour each pane with glass paint.');
  if (p.glass === 'open') note('Lay the print on packing tape, fill each cell with tinted UV resin or epoxy, cure it, then peel off the tape.');
  const colours = new Set(panes.map((r) => r.color.join(','))).size;
  const W = ob.max[0] - ob.min[0];
  const H = ob.max[1] - ob.min[1] + (p.loop ? 2 * LOOP.outer - p.border : 0);
  return { parts, diagnostics, summary: `${fmt(W)} × ${fmt(H)} × ${fmt(p.cameHeight)} mm · ${colours} glass colour${colours === 1 ? '' : 's'}` };
}
