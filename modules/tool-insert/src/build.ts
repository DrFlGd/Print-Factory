/**
 * Drawer inserts with a pocket for each tool, traced from a photo.
 *
 * The photo's silhouette (the shell traces it with the background removed) is scaled to
 * millimetres by the photo's or the tools' real width, cleaned (specks dropped, holes
 * filled, nicks smoothed), grown by the clearance and cut into a block. Each pocket gets
 * a round finger notch halfway along its top and bottom edge. With a contrasting top, the
 * block is split 1.2 mm below its face into two parts, so an empty pocket shows the other
 * colour.
 */
import type { BuildResult, Contour, Diagnostic, Part, RGB } from '@pf/core';
import type { CrossSection, Manifold, ManifoldContext } from '@pf/engine-manifold';
import { circle, rect, roundedRect, signedArea, translate } from '@pf/shapes';

export interface Params {
  scaleBy: 'photo' | 'tools';
  photoWidth: number;
  toolsWidth: number;
  clearance: number;
  pocketDepth: number;
  notches: boolean;
  notchSize: number;
  smoothing: number;
  minTool: number;
  sizeBy: 'fit' | 'fixed';
  margin: number;
  insertWidth: number;
  insertDepth: number;
  floor: number;
  corner: number;
  bodyColor: RGB;
  topLayer: boolean;
  topColor: RGB;
}

/** The traced photo (the shell's PreparedImage). */
export interface ToolPhoto {
  width: number;
  height: number;
  silhouette: Contour[];
}

export const TOP_LAYER = 1.2;
/** Plastic kept between a notch and the insert's edge. */
const EDGE = 2;
const fmt = (v: number) => String(Math.round(v * 10) / 10);

/** Three stand-in tools, in mm: a spanner, a screwdriver and a pencil. */
export function sampleTools(): Contour[] {
  const spannerHandle = roundedRect(120, 12, 6);
  const head = translate([circle(15, 48)], -66, 0);
  const ring = translate([circle(12, 48)], 66, 0);
  const driverHandle = translate([roundedRect(95, 28, 11)], -50, 0);
  const shaft = translate([rect(100, 6)], 45, 0);
  const pencil = [-75, -4, 62, -4, 80, 0, 62, 4, -75, 4];
  return [
    ...translate([spannerHandle], 0, 42),
    ...translate(head, 0, 42),
    ...translate(ring, 0, 42),
    ...translate(driverHandle, 0, 0),
    ...translate(shaft, 0, 0),
    ...translate([pencil], 0, -38),
  ];
}

/** Outer boundaries only: a tool with a hole (a ring spanner) still makes one solid pocket. */
function fillHoles(ctx: ManifoldContext<Params>, s: CrossSection): CrossSection {
  const outer = ctx.contours(s).filter((c) => signedArea(c) > 0);
  return outer.length ? ctx.cs(outer) : s;
}

/**
 * Where the notches go: the top and bottom edge of a pocket, halfway along it, where the
 * pocket's outline crosses the vertical through its middle.
 */
export function notchSpots(contours: Contour[]): [number, number][] {
  let minX = Infinity;
  let maxX = -Infinity;
  for (const c of contours) for (let i = 0; i < c.length; i += 2) {
    minX = Math.min(minX, c[i]!);
    maxX = Math.max(maxX, c[i]!);
  }
  const mid = (minX + maxX) / 2;
  const ys: number[] = [];
  for (const c of contours)
    for (let i = 0; i < c.length; i += 2) {
      const x0 = c[i]!;
      const y0 = c[i + 1]!;
      const x1 = c[(i + 2) % c.length]!;
      const y1 = c[(i + 3) % c.length]!;
      if ((x0 <= mid && x1 > mid) || (x1 <= mid && x0 > mid)) ys.push(y0 + ((y1 - y0) * (mid - x0)) / (x1 - x0));
    }
  if (!ys.length) return [];
  return [
    [mid, Math.max(...ys)],
    [mid, Math.min(...ys)],
  ];
}

export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const diagnostics: Diagnostic[] = [];
  const note = (message: string, level: Diagnostic['level'] = 'info') => diagnostics.push({ level, message });
  const photo = ctx.inputs.image as ToolPhoto | undefined;

  // Tools in mm, centred.
  let tools: CrossSection;
  if (photo && photo.silhouette.length) {
    const raw = ctx.cs(photo.silhouette);
    const b = raw.bounds();
    const k = p.scaleBy === 'tools' ? p.toolsWidth / Math.max(1e-6, b.max[0] - b.min[0]) : p.photoWidth / photo.width;
    tools = raw.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale([k, k]);
  } else {
    tools = ctx.cs(sampleTools());
    note('Choose a photo of your tools in the Photo panel; three sample tools stand in until then.', 'warning');
  }

  // Clean: drop specks, fill holes, smooth nicks.
  let pieces = tools.decompose();
  const specks = pieces.filter((s) => s.area() < p.minTool).length;
  pieces = pieces.filter((s) => s.area() >= p.minTool).map((s) => fillHoles(ctx, s));
  if (specks) note(`${specks} speck${specks === 1 ? '' : 's'} under ${p.minTool} mm² left out.`);
  if (!pieces.length) {
    note('No tool found in the photo. Use a plain, light background and even light.', 'error');
    return { parts: [], diagnostics };
  }
  let shapes = ctx.CrossSection.union(pieces);
  if (p.smoothing > 0) shapes = ctx.offset(ctx.offset(ctx.offset(ctx.offset(shapes, p.smoothing), -p.smoothing), -p.smoothing / 2), p.smoothing / 2);
  const pockets = ctx.offset(shapes, p.clearance);
  const count = pockets.decompose().length;

  // The insert's outline.
  const pb = pockets.bounds();
  const toolsW = pb.max[0] - pb.min[0];
  const toolsD = pb.max[1] - pb.min[1];
  const notchR = p.notches ? p.notchSize / 2 : 0;
  let W: number;
  let D: number;
  const cx = (pb.min[0] + pb.max[0]) / 2;
  const cy = (pb.min[1] + pb.max[1]) / 2;
  if (p.sizeBy === 'fixed') {
    W = p.insertWidth - 1;
    D = p.insertDepth - 1;
    if (toolsW + 2 * EDGE > W || toolsD + 2 * EDGE > D) note(`The tools need ${fmt(toolsW + 2 * EDGE)} × ${fmt(toolsD + 2 * EDGE)} mm, more than the drawer.`, 'error');
  } else {
    W = toolsW + 2 * p.margin;
    D = toolsD + 2 * Math.max(p.margin, notchR * 0.6);
  }
  const outline = ctx.cs(translate([roundedRect(W, D, Math.min(p.corner, W / 2, D / 2))], cx, cy));
  const H = p.floor + p.pocketDepth;

  // Pockets and notches.
  let cut = pockets;
  if (p.notches) {
    const notches: CrossSection[] = [];
    for (const piece of pockets.decompose()) for (const [x, y] of notchSpots(ctx.contours(piece))) notches.push(ctx.cs([translate([circle(notchR, 48)], x, y)[0]!]));
    const inside = ctx.offset(outline, -EDGE);
    cut = cut.add(ctx.CrossSection.union(notches).intersect(inside));
  }
  const body = ctx.extrude(outline, H).subtract(ctx.extrude(cut, p.pocketDepth + 1, p.floor));

  const parts: Part[] = [];
  const add = (m: Manifold, name: string, color: RGB) => {
    const part = ctx.part(m, name, color);
    if (part) parts.push(part);
  };
  if (p.topLayer && p.pocketDepth > TOP_LAYER) {
    const split = H - TOP_LAYER;
    const big = ctx.extrude(ctx.offset(outline, 1), H + 2, -1);
    add(body.intersect(big.trimByPlane([0, 0, -1], -split)), 'Insert', p.bodyColor);
    add(body.intersect(big.trimByPlane([0, 0, 1], split)), 'Top', p.topColor);
  } else add(body, 'Insert', p.bodyColor);

  const bed = ctx.printer.bed;
  if (W > bed[0] || D > bed[1]) {
    const turned = W <= bed[1] && D <= bed[0];
    note(turned ? 'Turn the insert a quarter turn on the plate to fit your bed.' : `At ${fmt(W)} × ${fmt(D)} mm the insert is larger than your ${bed[0]} × ${bed[1]} mm bed. Photograph the tools in two groups and make two inserts.`, turned ? 'info' : 'warning');
  }
  note(`${count} pocket${count === 1 ? '' : 's'}, ${fmt(p.pocketDepth)} mm deep. Print a test strip of one pocket first if the tools are precious.`);
  return { parts, diagnostics, summary: `${fmt(W)} × ${fmt(D)} × ${fmt(H)} mm · ${count} tool${count === 1 ? '' : 's'}` };
}
