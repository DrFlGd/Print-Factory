/**
 * The four mitred pieces. Each is a straight bar with the moulding's cross-section, built as
 * its own mesh so the face can carry a texture (every face point pressed in along the face's
 * normal by the texture's depth), then cut to its trapezoid at 45° at both ends.
 *
 * A bar is drawn as the top piece (running along x, the sight edge at y = D) and turned about
 * the frame's centre for the others, so the right piece is the top turned −90°, and so on.
 */
import type { CrossSection, Manifold } from '@pf/engine-manifold';
import type { Dims } from './dims';
import type { Pt } from './profile';
import { resample, sectionPolygon } from './profile';
import type { TexturePoint } from './texture';
import { textureFn, WORLD_TEXTURES } from './texture';
import type { Ctx } from './types';

export type Side = 'top' | 'right' | 'bottom' | 'left';
export const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
/** Turn from the top piece, degrees counter-clockwise. */
export const TURN: Record<Side, number> = { top: 0, right: -90, bottom: 180, left: 90 };
export const SIDE_NAME: Record<Side, string> = { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left' };

/** The sight length along a side and the distance from the centre to its sight edge. */
export function sideSpan(d: Dims, side: Side): { L: number; D: number } {
  return side === 'top' || side === 'bottom' ? { L: d.sight[0], D: d.sight[1] / 2 } : { L: d.sight[1], D: d.sight[0] / 2 };
}

/** Rotates (x, y) by `deg` counter-clockwise. */
export function rot(x: number, y: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

const SPACING = { draft: 0.9, standard: 0.55, fine: 0.35 } as const;

/** The plan-view trapezoid a piece is cut to, in front-view x, y; grown by `g` across the outer edge. */
export function trapezoid(ctx: Ctx, d: Dims, side: Side, g = 1): CrossSection {
  const { L, D } = sideSpan(d, side);
  const W = d.W;
  const pts: Pt[] = [
    [-L / 2 + 1, D - 1],
    [L / 2 - 1, D - 1],
    [L / 2 + W + g, D + W + g],
    [-L / 2 - W - g, D + W + g],
  ];
  return ctx.cs([pts.flat()]).rotate(TURN[side]);
}

/** One piece, in place in the assembled frame (front view, back on z = 0). */
export function buildPiece(ctx: Ctx, d: Dims, side: Side): Manifold {
  const p = ctx.params;
  const { L, D } = sideSpan(d, side);
  const W = d.W;
  const ext = 3;
  const Lbar = L + 2 * W + 2 * ext;
  const tex = textureFn(p.texture, p.textureScale, p.textureAngle, p.seed);
  const depth = tex ? Math.max(0, p.textureDepth) : 0;
  const sp = SPACING[p.quality] ?? SPACING.standard;

  // The face, finely sampled when textured; its normals (pointing out of the material) and
  // the distance along it from the sight edge.
  const face: Pt[] = tex ? resample(d.face, sp) : d.face;
  const nf = face.length;
  const normals: Pt[] = [];
  const arcs: number[] = [];
  let acc = 0;
  for (let i = 0; i < nf; i++) {
    if (i > 0) acc += Math.hypot(face[i]![0] - face[i - 1]![0], face[i]![1] - face[i - 1]![1]);
    arcs.push(acc);
    if (i === 0 || i === nf - 1) {
      // The face's edges move straight down, so they stay on the sight edge and the outer side.
      normals.push([0, 1]);
      continue;
    }
    let nx = 0;
    let ny = 0;
    for (const [a, b] of [
      [i - 1, i],
      [i, i + 1],
    ] as const) {
      const ds = face[b]![0] - face[a]![0];
      const dz = face[b]![1] - face[a]![1];
      const l = Math.hypot(ds, dz) || 1;
      nx += -dz / l;
      ny += ds / l;
    }
    const l = Math.hypot(nx, ny) || 1;
    normals.push([nx / l, ny / l]);
  }

  // The ring: back, outer side, the face from the outer edge in, sight edge, rabbet.
  const ring = sectionPolygon(face, W, d.rw, d.rd);
  // Which ring points are on the face (index into `face`), -1 for the others.
  const faceIndex = ring.map(([s, z]) => {
    for (let i = 0; i < nf; i++) if (Math.abs(face[i]![0] - s) < 1e-7 && Math.abs(face[i]![1] - z) < 1e-7) return i;
    return -1;
  });
  const N = ring.length;
  const slices = tex ? Math.max(2, Math.ceil(Lbar / sp)) : 1;
  const world = tex ? WORLD_TEXTURES.has(p.texture) : false;
  const turn = TURN[side];
  const ca = Math.cos((turn * Math.PI) / 180);
  const sa = Math.sin((turn * Math.PI) / 180);

  const verts = new Float32Array(N * (slices + 1) * 3);
  const q: TexturePoint = { u: 0, v: 0, x: 0, y: 0 };
  for (let j = 0; j <= slices; j++) {
    const u = (Lbar * j) / slices;
    const xl = u - Lbar / 2;
    for (let i = 0; i < N; i++) {
      let [s, z] = ring[i]!;
      const fi = faceIndex[i]!;
      // The end slices stay as drawn: they are cut away, and their caps must stay flat.
      if (tex && fi >= 0 && j > 0 && j < slices) {
        q.u = xl;
        q.v = arcs[fi]!;
        if (world) {
          const yl = D + s;
          q.x = xl * ca - yl * sa;
          q.y = xl * sa + yl * ca;
        }
        const k = depth * tex(q);
        s -= k * normals[fi]![0];
        z -= k * normals[fi]![1];
      }
      const yl = D + s;
      const o = (j * N + i) * 3;
      verts[o] = xl * ca - yl * sa;
      verts[o + 1] = xl * sa + yl * ca;
      verts[o + 2] = z;
    }
  }
  const tris: number[] = [];
  // Sides: the ring is counter-clockwise in (s, z); with u along x this winds outwards.
  for (let j = 0; j < slices; j++)
    for (let i = 0; i < N; i++) {
      const a = j * N + i;
      const b = j * N + ((i + 1) % N);
      const c = (j + 1) * N + ((i + 1) % N);
      const e = (j + 1) * N + i;
      tris.push(a, b, c, a, c, e);
    }
  // Caps.
  const capTris = ctx.wasm.triangulate([ring.map(([s, z]) => [s, z] as [number, number])], 1e-6);
  for (const [a, b, c] of capTris) {
    tris.push(a, c, b);
    const o = slices * N;
    tris.push(o + a, o + b, o + c);
  }
  const mesh = new ctx.wasm.Mesh({ numProp: 3, vertProperties: verts, triVerts: new Uint32Array(tris) });
  const bar = ctx.Manifold.ofMesh(mesh);
  const cut = ctx.extrude(trapezoid(ctx, d, side), d.H + 20, -2);
  return bar.intersect(cut);
}
