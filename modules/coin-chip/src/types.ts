import type { Contour, RGB } from '@pf/core';
import type { ManifoldContext } from '@pf/engine-manifold';
export type Source = 'text' | 'symbol' | 'svg' | 'picture' | 'mixed';
export type Finish = 'inlay' | 'emboss' | 'engrave';
export type ColorFace = 'a' | 'b';
export interface FaceParams {
  source: Source;
  text: string; font: string; symbol: string; textScale: number; artScale: number;
  offsetX: number; offsetY: number; rotation: number; mirror: boolean;
  textColor: RGB; artColor: RGB; nativeColors: boolean;
}
export interface Params {
  style: 'poker' | 'challenge' | 'decision' | 'token';
  diameter: number; thickness: number; profile: 'flat' | 'bevel' | 'rounded';
  surface: Finish; artDepth: number; safeMargin: number;
  separateFaces: boolean; joinClearance: number;
  aSource: Source; aText: string; aFont: string; aSymbol: string;
  aTextScale: number; aArtScale: number; aOffsetX: number; aOffsetY: number;
  aRotation: number; aMirror: boolean; aTextColor: RGB; aArtColor: RGB; aNativeColors: boolean;
  bSource: Source; bText: string; bFont: string; bSymbol: string;
  bTextScale: number; bArtScale: number; bOffsetX: number; bOffsetY: number;
  bRotation: number; bMirror: boolean; bTextColor: RGB; bArtColor: RGB; bNativeColors: boolean;
  border: 'none' | 'single' | 'double' | 'rope' | 'stars' | 'laurel';
  rimWidth: number; rimHeight: number;
  edgeStripe: 'none' | 'segments' | 'thin'; stripeCount: number; stripeWidth: number;
  bodyColor: RGB; rimColor: RGB; stripeColor: RGB;
  insertClearance: number; explode: boolean;
}
export interface PreparedArt {
  width: number; height: number;
  regions: { index: number; color: RGB; contours: Contour[] }[];
  silhouette: Contour[];
}
export type Ctx = ManifoldContext<Params>;
export function faceParams(p: Params, face: ColorFace): FaceParams {
  return {
    source: p[`${face}Source`], text: p[`${face}Text`], font: p[`${face}Font`],
    symbol: p[`${face}Symbol`], textScale: p[`${face}TextScale`],
    artScale: p[`${face}ArtScale`], offsetX: p[`${face}OffsetX`],
    offsetY: p[`${face}OffsetY`], rotation: p[`${face}Rotation`],
    mirror: p[`${face}Mirror`], textColor: p[`${face}TextColor`],
    artColor: p[`${face}ArtColor`], nativeColors: p[`${face}NativeColors`],
  };
}
