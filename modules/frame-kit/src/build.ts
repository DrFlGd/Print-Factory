/**
 * A picture frame kit: four mitred pieces that lock together at the corners, with a face
 * profile, texture, pattern, words and graphics; a back plate held by retainer tabs, a
 * kickstand, a printed mat, and a hanging slot.
 *
 * Everything is designed in place in front view (x right, y up, the back on z = 0), then laid
 * out to print: each piece on its outer edge (no supports, whatever the profile), the back
 * plate face down, the small parts flat. Beside the layout, a see-through copy assembled.
 */
import type { BuildResult, Diagnostic, Part, RGB } from '@pf/core';
import type { Manifold } from '@pf/engine-manifold';
import type { ArtItem } from './art';
import { artItems, faceArea, patternRegion } from './art';
import { dims, FIT } from './dims';
import { backPlate, hangerSlot, kickstand, matPart, tabPart, tabPositions, tabSlots, tabsInPlace } from './extras';
import { cornersOf, keyPart, keyScale, keyShape, keySpec, pegSolid, pegSpec } from './joints';
import { buildPiece, SIDE_NAME, SIDES, sideSpan, TURN } from './pieces';
import type { Side } from './pieces';
import type { ColourPart } from './surface';
import { dress, inlayFloor, inlayPiece } from './surface';
import type { Ctx } from './types';

export type { Params } from './types';

const PHOTO: RGB = [190, 205, 222];
const GLASS: RGB = [210, 232, 240];

interface Piece {
  side: Side;
  body: Manifold;
  parts: ColourPart[];
}

export async function build(ctx: Ctx): Promise<BuildResult> {
  const p = ctx.params;
  const notes: Diagnostic[] = [];
  const d = dims(p);
  if (d.raised > 0.05) notes.push({ level: 'info', message: `The depth is ${d.H.toFixed(1)} mm, not ${p.depth}: the lip in front of the rabbet needs that much to stay strong over the picture${p.backing ? ', back plate and tabs' : ''}.` });

  // The bare pieces.
  const bare = SIDES.map((side) => buildPiece(ctx, d, side));

  // Words, graphics and pattern.
  const items = await artItems(ctx, d, notes);
  const area = faceArea(ctx, d);
  let pattern = await patternRegion(ctx, d);
  if (pattern) {
    pattern = pattern.intersect(area);
    if (p.patternClear && items.length) pattern = pattern.subtract(ctx.CrossSection.union(items.map((i) => i.cs.hull().offset(1.6, 'Round', 2, 16))));
    // Drop slivers the printer could not draw.
    const kept = pattern.decompose().filter((q) => q.area() > 0.4);
    pattern = kept.length ? ctx.CrossSection.union(kept) : null;
  }
  const clipped: ArtItem[] = items.map((it) => ({ ...it, cs: it.cs.intersect(area) })).filter((it) => !it.cs.isEmpty());
  const floors = new Map<string, number>();
  const separate: { item: ArtItem; m: Manifold; floor: number }[] = [];
  if (p.artStyle === 'separate') {
    for (const it of clipped) {
      const f = inlayFloor(ctx, bare, it, Math.max(0.2, p.artDepth));
      if (f === undefined) continue;
      floors.set(it.key, f);
      separate.push({ item: it, m: inlayPiece(ctx, bare, it, f, Math.max(0, p.artRaise)), floor: f });
    }
  }
  const pieces: Piece[] = SIDES.map((side, i) => {
    const r = dress(ctx, d, bare[i]!, SIDE_NAME[side], pattern, clipped, floors);
    return { side, body: r.body, parts: r.parts };
  });

  // Corners.
  const peg = pegSpec(ctx, d, notes);
  const key = keySpec(ctx, d, notes);
  const kScale = key ? keyScale(ctx, d, key) : 1;
  for (const pc of pieces) {
    const horizontal = pc.side === 'top' || pc.side === 'bottom';
    for (const [sx, sy] of cornersOf(pc.side)) {
      if (peg) {
        if (horizontal) pc.body = pc.body.add(pegSolid(ctx, d, peg, sx, sy, false));
        else pc.body = pc.body.subtract(pegSolid(ctx, d, peg, sx, sy, true));
      }
      if (key) pc.body = pc.body.subtract(ctx.extrude(keyShape(ctx, d, key, sx, sy, key.clr / 2, kScale), key.depth + 1, -1));
    }
    const slots = p.backing ? tabSlots(ctx, d, pc.side) : null;
    if (slots) pc.body = pc.body.subtract(slots);
  }
  if (p.hanger === 'notch') {
    const top = pieces.find((q) => q.side === 'top')!;
    const slot = hangerSlot(ctx, d);
    if (slot) top.body = top.body.subtract(slot);
    else notes.push({ level: 'warning', message: 'The moulding is too slim at the back for a hanging slot.' });
  }

  // Back, stand, mat.
  const stand = p.backing && p.stand === 'kickstand' ? kickstand(ctx, d) : null;
  if (p.backing && p.stand === 'kickstand' && !stand) notes.push({ level: 'warning', message: 'The picture is too small for the kickstand’s socket.' });
  const back = await backPlate(ctx, d, stand);
  const mat = matPart(ctx, d);
  const tabCount = p.backing ? SIDES.reduce((n, s) => n + (d.z.tab ? tabPositions(d, s).length : 0), 0) : 0;

  /* ------------------------------------------------------------ print layout */
  const parts: Part[] = [];
  interface Group {
    name: string;
    items: { m: Manifold; name: string; color: RGB }[];
  }
  const groups: Group[] = [];
  for (const pc of pieces) {
    // Turned to lie like the top piece, then on to its outer edge: z (out of the face) becomes y,
    // and the outer edge (y = D + W) goes down to the bed.
    const { D } = sideSpan(d, pc.side);
    const pose = (m: Manifold) => m.rotate([0, 0, -TURN[pc.side]]).rotate([-90, 0, 0]).translate([0, 0, D + d.W]);
    groups.push({
      name: SIDE_NAME[pc.side],
      items: [{ m: pose(pc.body), name: `${SIDE_NAME[pc.side]} piece`, color: p.frameColor }, ...pc.parts.map((q) => ({ m: pose(q.m), name: q.name, color: q.color }))],
    });
  }
  if (back) groups.push({ name: 'Back plate', items: [{ m: back.mirror([0, 0, 1]), name: 'Back plate', color: p.backColor }] });
  if (mat) groups.push({ name: 'Mat', items: [{ m: mat.mirror([0, 0, 1]), name: 'Mat', color: p.matColor }] });
  if (stand) groups.push({ name: 'Kickstand', items: [{ m: stand.flat, name: 'Kickstand', color: p.backColor }] });
  if (tabCount) {
    const one = tabPart(ctx);
    const row: Manifold[] = [];
    for (let i = 0; i < tabCount; i++) row.push(one.translate([(i % 6) * (12 + 3), Math.floor(i / 6) * (FIT.tabDepth + 7 + 3), 0]));
    groups.push({ name: 'Retainer tabs', items: [{ m: ctx.union(row), name: 'Retainer tabs', color: p.backColor }] });
  }
  if (key) {
    const one = keyPart(ctx, key, kScale);
    groups.push({ name: 'Butterfly keys', items: [{ m: ctx.union([0, 1, 2, 3].map((i) => one.translate([i * (key.end * kScale + 3), 0, 0]))), name: 'Butterfly keys', color: p.frameColor }] });
  }
  for (const s of separate) groups.push({ name: `${s.item.name} inlay`, items: [{ m: s.m.translate([0, 0, -s.floor]), name: `${s.item.name} inlay`, color: s.item.color }] });

  // Shelves: the longest first, rows no wider than the longest piece or 250 mm.
  const boxes = groups.map((g) => ({ g, b: boxOf(g.items.map((i) => i.m)) }));
  const rowW = Math.max(250, ...boxes.map((x) => x.b.max[0] - x.b.min[0]));
  let cx = 0;
  let cy = 0;
  let rowH = 0;
  const gap = 6;
  const order = [...boxes].sort((a, b) => b.b.max[0] - b.b.min[0] - (a.b.max[0] - a.b.min[0]));
  for (const { g, b } of order) {
    const w = b.max[0] - b.min[0];
    const h = b.max[1] - b.min[1];
    if (cx > 0 && cx + w > rowW) {
      cx = 0;
      cy += rowH + gap;
      rowH = 0;
    }
    const dx = cx - b.min[0];
    const dy = cy - b.min[1];
    const dz = -b.min[2];
    for (const it of g.items) {
      const q = ctx.part(it.m.translate([dx, dy, dz]), it.name, it.color, { group: g.name });
      if (q) parts.push(q);
    }
    cx += w + gap;
    rowH = Math.max(rowH, h);
  }
  const layoutDepth = cy + rowH;

  /* ------------------------------------------------------------ preview */
  if (p.preview !== 'none') {
    const exploded = p.preview === 'exploded';
    const e = exploded ? 16 : 0;
    const lean = stand && !exploded ? Math.max(5, Math.min(30, p.lean)) : 0;
    const shown: { m: Manifold; name: string; color: RGB }[] = [];
    for (const pc of pieces) {
      const [ox, oy] = rotOut(pc.side, e);
      shown.push({ m: pc.body.translate([ox, oy, 0]), name: `${SIDE_NAME[pc.side]} (assembled)`, color: p.frameColor });
      for (const q of pc.parts) shown.push({ m: q.m.translate([ox, oy, 0]), name: `${q.name} (assembled)`, color: q.color });
    }
    for (const s of separate) shown.push({ m: s.m.translate([0, 0, e]), name: `${s.item.name} inlay (assembled)`, color: s.item.color });
    if (key) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      const k = keyPart(ctx, key, kScale);
      const ang = (Math.atan2(-sy, sx) * 180) / Math.PI;
      const pos = keyShape(ctx, d, key, sx, sy, 0, kScale).bounds();
      shown.push({ m: k.mirror([0, 0, 1]).translate([0, 0, key.depth - 0.3]).rotate([0, 0, ang]).translate([(pos.min[0] + pos.max[0]) / 2, (pos.min[1] + pos.max[1]) / 2, -e]), name: 'Key (assembled)', color: p.frameColor });
    }
    const [ph0, ph1] = d.z.photo;
    shown.push({ m: ctx.extrude(ctx.cs([rectC(d.art[0], d.art[1])]), ph1 - ph0, ph0 - (exploded ? e * 1.6 : 0)), name: 'Your picture', color: PHOTO });
    if (d.z.glazing) shown.push({ m: ctx.extrude(ctx.cs([rectC(d.open[0] - 1, d.open[1] - 1)]), d.z.glazing[1] - d.z.glazing[0], d.z.glazing[0] + (exploded ? e * 0.6 : 0)), name: 'Glass (yours)', color: GLASS });
    if (mat) shown.push({ m: mat.translate([0, 0, -(exploded ? e : 0)]), name: 'Mat (assembled)', color: p.matColor });
    if (back) shown.push({ m: back.translate([0, 0, -(exploded ? e * 2.4 : 0)]), name: 'Back plate (assembled)', color: p.backColor });
    const tabs = p.backing ? tabsInPlace(ctx, d, SIDES) : null;
    if (tabs) shown.push({ m: tabs.translate([0, 0, -(exploded ? e * 3.2 : 0)]), name: 'Tabs (assembled)', color: p.backColor });
    if (stand) shown.push({ m: stand.inPlace.translate([0, 0, -(exploded ? e * 4.2 : 0)]), name: 'Kickstand (assembled)', color: p.backColor });
    // Standing: face to the front (−y), leaning back on the stand.
    const pose = (m: Manifold) => m.rotate([90, 0, 0]).rotate([-lean, 0, 0]);
    const posed = shown.map((s) => ({ ...s, m: pose(s.m) }));
    const bb = boxOf(posed.map((s) => s.m));
    const dy = layoutDepth + 45 - bb.min[1];
    const dx = -bb.min[0] - (bb.max[0] - bb.min[0]) / 2 + Math.min(rowW, 250) / 2;
    for (const s of posed) {
      const q = ctx.part(s.m.translate([dx, dy, -bb.min[2]]), s.name, s.color, { group: 'preview', role: 'preview' });
      if (q) parts.push(q);
    }
  }

  /* ------------------------------------------------------------ notes */
  const longest = Math.max(...SIDES.map((s) => sideSpan(d, s).L + 2 * d.W));
  const multi = pieces.some((pc) => pc.parts.length);
  // The printer from Settings: a piece longer than the bed may still fit across the diagonal.
  const [bedX, bedY] = ctx.printer.bed;
  const diagonal = Math.hypot(bedX, bedY) - 10;
  const fitNote = longest <= Math.max(bedX, bedY) - 5 ? '' : longest <= diagonal ? ` That is longer than your ${bedX} × ${bedY} mm bed: turn it 45° on the plate.` : '';
  if (longest > diagonal)
    notes.push({ level: 'warning', message: `The longest piece is ${longest.toFixed(0)} mm, too long for your ${bedX} × ${bedY} mm bed even across the diagonal. Choose a smaller picture or a narrower profile, or set your printer in Settings.`, param: ['photo', 'width'] });
  notes.push({
    level: 'info',
    message:
      `Print the four pieces on their outer edge, as laid out, with no supports. The longest is ${longest.toFixed(0)} mm.${fitNote}` +
      (multi ? ' The colours are laid into the face: print the pieces with an AMS or another multi-material printer.' : '') +
      (separate.length ? ` The separate inlays print flat; glue each into its pocket (they stand ${p.artRaise.toFixed(1)} mm proud).` : ''),
  });
  const assemble: string[] = [];
  if (peg?.kind === 'snap') assemble.push('lay the two sides down and push the top and bottom straight on until the pegs click (a drop of glue makes it permanent)');
  else if (peg) assemble.push('glue the pegs and push the top and bottom straight on to the sides');
  else if (key) assemble.push('glue the mitres and press a butterfly key into each pocket across the joints on the back');
  else assemble.push('glue the mitres, holding them square with a band clamp or tape');
  if (back) assemble.push(`lay the picture face down in it${mat ? ' behind the mat' : ''}${d.z.glazing ? ' and glass' : ''}, the back plate on top, and slide the ${tabCount} tabs into their slots`);
  if (stand) assemble.push('push the kickstand into its socket');
  const sentence = assemble.join('; then ');
  notes.push({ level: 'info', message: `To put it together, ${sentence}.` });

  const size = `${d.outer[0].toFixed(0)} × ${d.outer[1].toFixed(0)} × ${d.H.toFixed(1)} mm`;
  return {
    parts,
    summary: `${size} · holds ${/^[AEIOU8]/.test(d.photoName) ? 'an' : 'a'} ${d.photoName}${d.matOuter ? ' with a mat' : ''} · 4 pieces`,
    diagnostics: notes,
    meta: {
      outer: d.outer,
      sight: d.sight,
      open: d.open,
      W: d.W,
      H: d.H,
      items: items.map((it) => ({ key: it.key, name: it.name, kind: it.kind, at: it.at, angle: it.angle, size: it.size, color: it.color, path: svgPath(ctx.contours(it.cs)) })),
      peg: peg ? { s: peg.s, z: peg.z, hc: peg.hc, hb: peg.hb, kind: peg.kind } : null,
    },
  };
}

/** Contours as an SVG path in mm (y up), for the layout panel. */
function svgPath(cs: number[][]): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  return cs.map((c) => {
    let out = '';
    for (let i = 0; i < c.length; i += 2) out += `${i ? 'L' : 'M'}${r(c[i]!)} ${r(c[i + 1]!)}`;
    return out + 'Z';
  }).join('');
}

/** The bounding box of several solids, without a boolean. */
function boxOf(ms: Manifold[]): { min: [number, number, number]; max: [number, number, number] } {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const m of ms) {
    if (m.isEmpty()) continue;
    const b = m.boundingBox();
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, b.min[k]!);
      max[k] = Math.max(max[k]!, b.max[k]!);
    }
  }
  return { min, max };
}

function rectC(w: number, h: number): number[] {
  return [-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2];
}

function rotOut(side: Side, e: number): [number, number] {
  switch (side) {
    case 'top':
      return [0, e];
    case 'bottom':
      return [0, -e];
    case 'left':
      return [-e, 0];
    case 'right':
      return [e, 0];
  }
}
