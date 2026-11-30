import type { Contour, RGB } from '@pf/core';
import type { ManifoldContext } from '@pf/engine-manifold';
export type Source = 'text' | 'symbol' | 'svg' | 'picture' | 'mixed';
export type Finish = 'inlay' | 'emboss' | 'engrave';
export type ColorFace = 'a' | 'b';
export type CoinShape = 'circle' | 'polygon' | 'scalloped';
export type EdgeTexture = 'none' | 'reeded' | 'notched' | 'grooved';
export type HoleStyle = 'none' | 'round' | 'square' | 'keyring';
export type FieldPattern = 'none' | 'sunburst' | 'rings' | 'dots' | 'hexagons' | 'diamonds' | 'waves' | 'stars' | 'seigaiha' | 'asanoha';
export interface FaceParams {
  source: Source;
  text: string; font: string; symbol: string; textScale: number; artScale: number;
  offsetX: number; offsetY: number; rotation: number; mirror: boolean;
  textColor: RGB; artColor: RGB; nativeColors: boolean;
  rimTop: string; rimBottom: string;
}
export interface Params {
  style: 'poker' | 'challenge' | 'decision' | 'token';
  shape: CoinShape; sides: number; cornerRadius: number; lobes: number; lobeDepth: number;
  edgeTexture: EdgeTexture; edgeCount: number; edgeDepth: number;
  hole: HoleStyle; holeSize: number;
  fieldRecess: number;
  rimFont: string; rimTextSize: number; rimTextInset: number; rimTextSpacing: number;
  rimDivider: 'none' | 'dot' | 'star' | 'diamond'; rimTextFrame: boolean; rimTextColor: RGB;
  aRimTop: string; aRimBottom: string; bRimTop: string; bRimBottom: string;
  fieldPattern: FieldPattern; patternSize: number; patternFaces: 'both' | 'a' | 'b';
  patternFinish: 'texture' | 'color'; patternColor: RGB;
  twoTone: boolean; twoToneDiameter: number; twoToneColor: RGB;
  diameter: number; thickness: number; profile: 'flat' | 'bevel' | 'rounded';
  surface: Finish; artDepth: number; safeMargin: number;
  separateFaces: boolean; joinClearance: number;
  aSource: Source; aText: string; aFont: string; aSymbol: string;
  aTextScale: number; aArtScale: number; aOffsetX: number; aOffsetY: number;
  aRotation: number; aMirror: boolean; aTextColor: RGB; aArtColor: RGB; aNativeColors: boolean;
  bSource: Source; bText: string; bFont: string; bSymbol: string;
  bTextScale: number; bArtScale: number; bOffsetX: number; bOffsetY: number;
  bRotation: number; bMirror: boolean; bTextColor: RGB; bArtColor: RGB; bNativeColors: boolean;
  faceBandStyle: 'none' | 'solid' | 'split';
  outerBandWidth: number; innerBandWidth: number; centerFieldDiameter: number;
  bandColor: RGB; bandAltColor: RGB;
  spotCount: number; spotWidth: number; spotLength: number; spotCornerRadius: number;
  spotRotationOffset: number; spotColor: RGB; alternateSpots: boolean; alternateSpotColor: RGB;
  edgeInsertMode: 'surface' | 'through';
  innerRingStyle: 'none' | 'solid' | 'dashed';
  innerDashCount: number; innerDashWidth: number; innerDashLength: number;
  innerDashCornerRadius: number; innerDashColor: RGB;
  rimSymbolType: 'none' | 'suits' | 'club' | 'spade' | 'heart' | 'diamond' | 'dice' | 'star';
  rimSymbolCount: number; rimSymbolSize: number; rimSymbolOffset: number; rimSymbolColor: RGB;
  barrelPattern: 'legacy' | 'none' | 'classic' | 'apache' | 'alternating' | 'segmented' | 'denomination';
  barrelSegmentCount: number; barrelPatternHeight: number; barrelPatternWidth: number;
  barrelPatternOffset: number; barrelPatternColor: RGB; barrelAltColor: RGB;
  border: 'none' | 'single' | 'double' | 'rope' | 'stars' | 'laurel';
  rimWidth: number;
  edgeStripe: 'none' | 'segments' | 'thin'; stripeCount: number; stripeWidth: number;
  bodyColor: RGB; rimColor: RGB; stripeColor: RGB;
  insertClearance: number;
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
    rimTop: p[`${face}RimTop`], rimBottom: p[`${face}RimBottom`],
  };
}
