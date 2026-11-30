import type { RGB } from '@pf/core';
import type { ManifoldContext } from '@pf/engine-manifold';

export type ProfileId = 'flat' | 'soft' | 'bevel' | 'reverse' | 'cove' | 'cushion' | 'ogee' | 'stepped' | 'beaded' | 'ridge' | 'rolling' | 'channel';
export type TextureId = 'none' | 'wood' | 'weathered' | 'reeded' | 'rope' | 'knurl' | 'hammered' | 'stone' | 'sand' | 'ripple' | 'linen' | 'brushed';
export type PatternId =
  | 'none'
  | 'symbols'
  | 'hexagons'
  | 'asanoha'
  | 'seigaiha'
  | 'shippo'
  | 'stars'
  | 'diamonds'
  | 'dots'
  | 'waves'
  | 'blocks'
  | 'rays'
  | 'dahlia'
  | 'stripes'
  | 'chevron'
  | 'checks';
export type Place = 'top' | 'bottom' | 'left' | 'right' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
export type ArtStyle = 'inlay' | 'raised' | 'carved' | 'separate';
export type Joint = 'snap' | 'pegs' | 'keys' | 'plain';

export interface Params {
  photo: string;
  orientation: 'portrait' | 'landscape';
  customWidth: number;
  customHeight: number;
  lip: number;
  mat: boolean;
  matBorder: number;
  matBevel: boolean;
  glazing: 'none' | '1' | '2' | '3';
  rabbetExtra: number;

  profile: ProfileId;
  width: number;
  depth: number;
  relief: number;

  joint: Joint;
  fit: number;

  texture: TextureId;
  textureDepth: number;
  textureScale: number;
  textureAngle: number;
  seed: number;
  quality: 'draft' | 'standard' | 'fine';

  pattern: PatternId;
  patternSymbol: string;
  patternStyle: 'color' | 'raised' | 'carved';
  patternSize: number;
  patternWeb: number;
  patternAngle: number;
  patternDepth: number;
  patternClear: boolean;
  patternColor: RGB;

  artStyle: ArtStyle;
  artDepth: number;
  artRaise: number;

  text1: string;
  text1Font: string;
  text1Size: number;
  text1Place: Place;
  text1Offset: number[];
  text1Angle: number;
  text1Color: RGB;
  text2: string;
  text2Font: string;
  text2Size: number;
  text2Place: Place;
  text2Offset: number[];
  text2Angle: number;
  text2Color: RGB;
  text3: string;
  text3Font: string;
  text3Size: number;
  text3Place: Place;
  text3Offset: number[];
  text3Angle: number;
  text3Color: RGB;

  art1: string;
  art1Size: number;
  art1Place: Place;
  art1Offset: number[];
  art1Angle: number;
  art1Color: RGB;
  art2: string;
  art2Size: number;
  art2Place: Place;
  art2Offset: number[];
  art2Angle: number;
  art2Color: RGB;
  art3: string;
  art3Size: number;
  art3Place: Place;
  art3Offset: number[];
  art3Angle: number;
  art3Color: RGB;

  backing: boolean;
  backingThickness: number;
  stand: 'none' | 'kickstand';
  lean: number;
  hanger: 'none' | 'notch';
  backText: string;

  frameColor: RGB;
  backColor: RGB;
  matColor: RGB;

  preview: 'standing' | 'exploded' | 'none';
}

export type Ctx = ManifoldContext<Params>;
