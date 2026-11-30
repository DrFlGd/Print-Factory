/**
 * Every size the frame is made from, worked out once from the settings. Pure maths shared by
 * the build and the settings panel's drawings.
 *
 * Front view: x right, y up as you look at the frame, z out of its face (towards you), the
 * back on z = 0. The moulding's own cross-section uses s, the distance out from the sight
 * edge (the edge of the window you see the picture through), and the same z.
 *
 * Behind the lip is the rabbet, the step the picture lies in. From the lip back: glazing
 * (if any), the mat (if any), the picture, a little slack, the back plate, the retainer tabs
 * and a wall behind their slots.
 */
import { faceMin, facePolyline } from './profile';
import type { Pt } from './profile';
import type { Params, Place } from './types';

export interface PhotoSize {
  id: string;
  name: string;
  /** Portrait, mm. */
  size: [number, number] | null;
}

export const PHOTOS: PhotoSize[] = [
  { id: 'mini', name: 'Instant mini', size: [54, 86] },
  { id: 'isq', name: 'Instant square', size: [72, 86] },
  { id: 'iwide', name: 'Instant wide', size: [86, 108] },
  { id: '2x3', name: '2 × 3 in', size: [50.8, 76.2] },
  { id: '3.5x5', name: '3.5 × 5 in', size: [88.9, 127] },
  { id: '4x6', name: '4 × 6 in', size: [101.6, 152.4] },
  { id: '5x5', name: '5 × 5 in', size: [127, 127] },
  { id: '5x7', name: '5 × 7 in', size: [127, 177.8] },
  { id: '6x8', name: '6 × 8 in', size: [152.4, 203.2] },
  { id: '8x8', name: '8 × 8 in', size: [203.2, 203.2] },
  { id: '8x10', name: '8 × 10 in', size: [203.2, 254] },
  { id: 'a6', name: 'A6', size: [105, 148] },
  { id: 'a5', name: 'A5', size: [148, 210] },
  { id: 'a4', name: 'A4', size: [210, 297] },
  { id: 'custom', name: 'Custom', size: null },
];

/** Clearances and fixed thicknesses, mm. */
export const FIT = {
  /** Round the picture (or mat) in the rabbet, each side. */
  open: 0.5,
  /** The rabbet runs this much further out than the lip covers. */
  rabbet: 0.5,
  /** A printed mat and how much it overlaps the picture. */
  mat: 1.6,
  matOverlap: 1.5,
  photo: 0.3,
  slack: 0.4,
  /** Back plate to the rabbet wall, each side. */
  backClear: 0.4,
  /** Retainer tabs: thickness, clearance in their slot, the wall behind the slot. */
  tab: 1.6,
  tabClear: 0.2,
  tabWall: 1.2,
  tabDepth: 3.5,
  tabLength: 10,
  /** Thinnest lip (in front of the rabbet) and the most the surface details cut into it. */
  minLip: 1.6,
};

export interface Dims {
  photoName: string;
  /** The picture as displayed. */
  art: [number, number];
  /** The mat's outer size and window, when there is one. */
  matOuter: [number, number] | null;
  matWindow: [number, number] | null;
  /** The rabbet's opening (what lies in it), the sight opening, the outside. */
  open: [number, number];
  sight: [number, number];
  outer: [number, number];
  W: number;
  /** Depth after any raise for the lip. */
  H: number;
  relief: number;
  base: number;
  /** Rabbet width from the sight edge, and depth from the back. */
  rw: number;
  rd: number;
  face: Pt[];
  /** z ranges from the back. */
  z: {
    glazing: [number, number] | null;
    mat: [number, number] | null;
    photo: [number, number];
    backing: [number, number] | null;
    tab: [number, number] | null;
  };
  /** How deep surface details cut, at most. */
  surface: number;
  /** The depth asked for was raised to keep the lip strong. */
  raised: number;
}

export function photoById(id: string): PhotoSize {
  return PHOTOS.find((p) => p.id === id) ?? PHOTOS[5]!;
}

export function artSize(p: Pick<Params, 'photo' | 'orientation' | 'customWidth' | 'customHeight'>): { size: [number, number]; name: string } {
  const ph = photoById(p.photo);
  let [w, h] = ph.size ?? [Math.max(20, p.customWidth), Math.max(20, p.customHeight)];
  if (ph.size) {
    const lo = Math.min(w, h);
    const hi = Math.max(w, h);
    [w, h] = p.orientation === 'landscape' ? [hi, lo] : [lo, hi];
  }
  return { size: [w, h], name: ph.size ? ph.name : `${fmt(w)} × ${fmt(h)} mm` };
}

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

/** How deep the face details can cut (texture, inlays, pattern). */
export function surfaceDepth(p: Params): number {
  const tex = p.texture !== 'none' ? p.textureDepth : 0;
  const pat = p.pattern !== 'none' && p.patternStyle !== 'raised' ? p.patternDepth : 0;
  const hasArt = [p.text1, p.text2, p.text3].some((t) => t.trim()) || [p.art1, p.art2, p.art3].some(Boolean);
  const art = hasArt && p.artStyle !== 'raised' ? p.artDepth : 0;
  return tex + Math.max(pat, art);
}

export function dims(p: Params): Dims {
  const { size: art, name } = artSize(p);
  let matOuter: [number, number] | null = null;
  let matWindow: [number, number] | null = null;
  let inRabbet = art;
  if (p.mat) {
    const b = Math.max(3, p.matBorder);
    matOuter = [art[0] + 2 * b, art[1] + 2 * b];
    matWindow = [art[0] - 2 * FIT.matOverlap, art[1] - 2 * FIT.matOverlap];
    inRabbet = matOuter;
  }
  const open: [number, number] = [inRabbet[0] + 2 * FIT.open, inRabbet[1] + 2 * FIT.open];
  const lip = Math.max(1, p.lip);
  const rw = lip + FIT.open + FIT.rabbet;
  const sight: [number, number] = [open[0] - 2 * (lip + FIT.open), open[1] - 2 * (lip + FIT.open)];
  // The rabbet's depth, front to back.
  const glazing = p.glazing === 'none' ? 0 : Number(p.glazing);
  const matT = p.mat ? FIT.mat : 0;
  const front = glazing + matT + FIT.photo + FIT.slack + Math.max(0, p.rabbetExtra);
  const back = p.backing ? Math.max(1, p.backingThickness) + FIT.tab + FIT.tabClear + FIT.tabWall : 2.5;
  const rd = front + back;

  const W = Math.max(8, p.width);
  const relief = Math.max(0, Math.min(p.relief, p.depth - 4));
  const surface = surfaceDepth(p);
  // The lip in front of the rabbet must stay strong after the surface details cut into it.
  let H = Math.max(p.depth, rd + 3);
  let face = facePolyline(p.profile, W, H - relief, relief);
  const need = rd + FIT.minLip + surface;
  const lipLow = faceMin(face, 0, rw + 0.5);
  let raised = 0;
  if (lipLow < need) {
    raised = need - lipLow;
    H += raised;
    face = facePolyline(p.profile, W, H - relief, relief);
  }
  raised = H - p.depth;

  // z positions, from the lip backwards.
  let z = rd;
  const glazingZ: [number, number] | null = glazing ? [z - glazing, z] : null;
  z -= glazing;
  const matZ: [number, number] | null = matT ? [z - matT, z] : null;
  z -= matT;
  const photoZ: [number, number] = [z - FIT.photo, z];
  z -= FIT.photo + FIT.slack + Math.max(0, p.rabbetExtra);
  let backingZ: [number, number] | null = null;
  let tabZ: [number, number] | null = null;
  if (p.backing) {
    const tb = Math.max(1, p.backingThickness);
    backingZ = [z - tb, z];
    z -= tb;
    tabZ = [z - FIT.tab, z];
  }

  return {
    photoName: name,
    art,
    matOuter,
    matWindow,
    open,
    sight,
    outer: [sight[0] + 2 * W, sight[1] + 2 * W],
    W,
    H,
    relief,
    base: H - relief,
    rw,
    rd,
    face,
    z: { glazing: glazingZ, mat: matZ, photo: photoZ, backing: backingZ, tab: tabZ },
    surface,
    raised: Math.max(0, raised),
  };
}

/** The anchor of a place on the face's centre line, its reading direction and outward normal. */
export function anchor(d: Dims, place: Place): { at: [number, number]; angle: number; along: [number, number]; out: [number, number] } {
  const mx = d.sight[0] / 2 + d.W / 2;
  const my = d.sight[1] / 2 + d.W / 2;
  switch (place) {
    case 'top':
      return { at: [0, my], angle: 0, along: [1, 0], out: [0, 1] };
    case 'bottom':
      return { at: [0, -my], angle: 0, along: [1, 0], out: [0, -1] };
    case 'left':
      return { at: [-mx, 0], angle: 90, along: [0, 1], out: [-1, 0] };
    case 'right':
      return { at: [mx, 0], angle: -90, along: [0, -1], out: [1, 0] };
    case 'topLeft':
      return { at: [-mx, my], angle: 0, along: [1, 0], out: [0, 1] };
    case 'topRight':
      return { at: [mx, my], angle: 0, along: [1, 0], out: [0, 1] };
    case 'bottomLeft':
      return { at: [-mx, -my], angle: 0, along: [1, 0], out: [0, 1] };
    case 'bottomRight':
      return { at: [mx, -my], angle: 0, along: [1, 0], out: [0, 1] };
  }
}

/** Where an item ends up: its anchor plus its offset [along, out], and its turn. */
export function placement(d: Dims, place: Place, offset: number[], turn: number): { at: [number, number]; angle: number } {
  const a = anchor(d, place);
  const da = offset[0] ?? 0;
  const dout = offset[1] ?? 0;
  return { at: [a.at[0] + a.along[0] * da + a.out[0] * dout, a.at[1] + a.along[1] * da + a.out[1] * dout], angle: a.angle + turn };
}
