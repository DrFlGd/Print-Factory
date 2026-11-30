/**
 * Google's Noto emoji as pictures, bundled with the app (no network):
 *
 * - `color`: Noto Color Emoji's flat vector artwork (SVG; OFL / Apache 2.0, flags from the
 *   public-domain region-flags set). One JSON file per category, loaded when shown.
 * - `3d`: Google's rendered 3D emoji (256 px WebP), one file each, fetched when shown.
 *
 * Both come with skin tones where the emoji has them. They reach a part the same way as an
 * uploaded picture: the caller decodes `emojiPicture()` and runs it through Prepare Image,
 * which picks the filament colours. The one-colour outlines are ordinary symbols
 * (`noto:` ids in the main `@pf/symbols` index).
 */
import type { SymbolInfo } from './index';

export type EmojiStyle = 'color' | '3d';

export interface EmojiInfo extends SymbolInfo {
  /** Whether light-to-dark skin tones exist (tone 1-5; 0 is the default yellow). */
  tones: boolean;
}

export const SKIN_TONES = ['Default', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'] as const;

interface ColorIndex {
  files: Record<string, string>;
  symbols: (SymbolInfo & { tones?: 1 })[];
}
interface ShadedIndex {
  symbols: (SymbolInfo & { tones?: (string | null)[] })[];
}
type Json<T> = { default?: T } | T;
const unwrap = <T>(m: Json<T>): T => ('default' in (m as object) && (m as { default?: T }).default ? (m as { default: T }).default : (m as T));

const colorFiles = import.meta.glob<Json<unknown>>('../data/noto-color/*.json');
const shadedFiles = import.meta.glob<string>('../data/noto-3d/*.webp', { query: '?url&no-inline', import: 'default', eager: true });

let colorIndex: Promise<ColorIndex> | null = null;
let shadedIndex: Promise<ShadedIndex> | null = null;
const loadedFiles = new Map<string, Promise<unknown>>();

function file<T>(name: string): Promise<T> {
  let p = loadedFiles.get(name);
  if (!p) {
    const load = colorFiles[`../data/noto-color/${name}.json`];
    p = load ? load().then((m) => unwrap(m)) : Promise.reject(new Error(`No emoji file ${name}`));
    loadedFiles.set(name, p);
  }
  return p as Promise<T>;
}

function loadColor(): Promise<ColorIndex> {
  return (colorIndex ??= file<ColorIndex>('index'));
}
function loadShaded(): Promise<ShadedIndex> {
  return (shadedIndex ??= import('../data/noto-3d.json').then((m) => unwrap(m as Json<ShadedIndex>)));
}

const hexOf = (id: string) => id.slice(id.indexOf(':') + 1);

/** The emoji available in a style, in Unicode order. */
export async function emojiIndex(style: EmojiStyle): Promise<EmojiInfo[]> {
  const idx = style === 'color' ? await loadColor() : await loadShaded();
  return idx.symbols.map((s) => ({ id: s.id, name: s.name, category: s.category, tags: s.tags, tones: Boolean(s.tones) }));
}

/** The colour emoji's SVG document, in skin tone `tone` (1-5) when it has one. */
export async function colorEmojiSvg(id: string, tone = 0): Promise<string | null> {
  const idx = await loadColor();
  const info = idx.symbols.find((s) => s.id === id);
  if (!info) return null;
  const slug = idx.files[info.category];
  if (!slug) return null;
  if (tone > 0 && info.tones) {
    const tones = await file<Record<string, string>>(`${slug}-tone${tone}`);
    const svg = tones[hexOf(id)];
    if (svg) return svg;
  }
  const { symbols } = await file<{ symbols: { id: string; svg: string }[] }>(slug);
  return symbols.find((s) => s.id === id)?.svg ?? null;
}

/** URL of the 3D render (a 256 px WebP inside the app), in skin tone `tone` when it has one. */
export async function shadedEmojiUrl(id: string, tone = 0): Promise<string | null> {
  const idx = await loadShaded();
  const info = idx.symbols.find((s) => s.id === id);
  if (!info) return null;
  const hex = (tone > 0 && info.tones?.[tone - 1]) || hexOf(id);
  return shadedFiles[`../data/noto-3d/${hex}.webp`] ?? null;
}

/** A URL an <img> can show for a picker cell. Revoke nothing: SVGs become data URLs. */
export async function emojiPreviewUrl(style: EmojiStyle, id: string, tone = 0): Promise<string | null> {
  if (style === '3d') return shadedEmojiUrl(id, tone);
  const svg = await colorEmojiSvg(id, tone);
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null;
}

/**
 * Gives the root <svg> a width and height (longer side `px`) from its viewBox. Browsers
 * draw an SVG image without them at no size at all, so decoding would come out blank.
 */
export function withSize(svg: string, px: number): string {
  const open = /^<svg\b[^>]*>/.exec(svg)?.[0];
  if (!open || /\swidth=/.test(open)) return svg;
  const vb = /viewBox="([^"]+)"/.exec(open)?.[1]?.trim().split(/[\s,]+/).map(Number);
  const [w, h] = vb && vb.length === 4 && vb[2]! > 0 && vb[3]! > 0 ? [vb[2]!, vb[3]!] : [1, 1];
  const k = px / Math.max(w, h);
  return svg.replace(/^<svg\b/, `<svg width="${Math.round(w * k)}" height="${Math.round(h * k)}"`);
}

/** The emoji as an image file, ready for `decodePicked` and Prepare Image. */
export async function emojiPicture(style: EmojiStyle, id: string, tone = 0): Promise<{ name: string; blob: Blob } | null> {
  const idx = await emojiIndex(style);
  const info = idx.find((s) => s.id === id);
  if (!info) return null;
  const toneName = tone > 0 && info.tones ? ` (${SKIN_TONES[tone]!.toLowerCase()} skin tone)` : '';
  const name = `${info.name}${toneName}${style === '3d' ? ' (3D)' : ''}`;
  if (style === 'color') {
    const svg = await colorEmojiSvg(id, tone);
    return svg ? { name, blob: new Blob([withSize(svg, 512)], { type: 'image/svg+xml' }) } : null;
  }
  const url = await shadedEmojiUrl(id, tone);
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) return null;
  return { name, blob: await res.blob() };
}
