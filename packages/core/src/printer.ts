/**
 * The printer and filament a build is for, set once in Settings and handed to every
 * build. Modules read it to split plates to the real bed, warn about colour slots, and
 * add the printer's own fit offset to their clearances. It never goes in share links.
 */
import type { Part } from './geometry';
import { printable } from './geometry';

export type Material = 'PLA' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'PLA-CF' | 'Silk PLA';

/** g/cm³, typical datasheet values. */
export const DENSITY: Record<Material, number> = { PLA: 1.24, PETG: 1.27, ABS: 1.04, ASA: 1.07, TPU: 1.21, 'PLA-CF': 1.3, 'Silk PLA': 1.24 };

export interface PrinterProfile {
  /** Usable bed X × Y and build height, mm. */
  bed: [number, number, number];
  nozzle: number;
  layerHeight: number;
  material: Material;
  /** Filament colours the printer can load at once (AMS/MMU slots); 1 without one. */
  slots: number;
  /** Added to every clearance that reads it, mm (from a fit-test print; 0 to start). */
  fitOffset: number;
  /** Filament diameter, mm. */
  filament: number;
}

export const DEFAULT_PRINTER: PrinterProfile = { bed: [256, 256, 256], nozzle: 0.4, layerHeight: 0.2, material: 'PLA', slots: 4, fitOffset: 0, filament: 1.75 };

/** Build inputs the shell sets for every build (not saved, not in links). */
export const PRINTER_INPUT = '@printer';
export const QUALITY_INPUT = '@quality';

/** The profile from a build's inputs, or the default. */
export function printerOf(inputs: Record<string, unknown> | undefined): PrinterProfile {
  const p = inputs?.[PRINTER_INPUT] as Partial<PrinterProfile> | undefined;
  return { ...DEFAULT_PRINTER, ...(p ?? {}) };
}

/** True while a slider is being dragged: build something quick, the full build follows. */
export function isDraft(inputs: Record<string, unknown> | undefined): boolean {
  return inputs?.[QUALITY_INPUT] === 'draft';
}

/** Volume of a closed mesh, mm³ (signed sum of tetrahedra; meshes are outward-facing). */
export function meshVolume(p: Part): number {
  const v = p.positions;
  const ix = p.indices;
  let sum = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t]! * 3;
    const b = ix[t + 1]! * 3;
    const c = ix[t + 2]! * 3;
    const ax = v[a]!, ay = v[a + 1]!, az = v[a + 2]!;
    const bx = v[b]!, by = v[b + 1]!, bz = v[b + 2]!;
    const cx = v[c]!, cy = v[c + 1]!, cz = v[c + 2]!;
    sum += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return Math.abs(sum) / 6;
}

export interface FilamentEstimate {
  /** Grams per filament colour, keyed `r,g,b`, heaviest first. */
  byColour: { color: [number, number, number]; grams: number }[];
  grams: number;
  /** Metres of filament. */
  metres: number;
  /** A rough print time, minutes. */
  minutes: number;
}

/**
 * Filament and time for the printable parts, assuming solid parts. Slicers print walls
 * and infill, so a real print usually weighs 50–80 % of this; the figures say so.
 */
export function estimate(parts: readonly Part[], printer: PrinterProfile = DEFAULT_PRINTER): FilamentEstimate {
  const density = DENSITY[printer.material] ?? 1.24;
  const by = new Map<string, { color: [number, number, number]; mm3: number }>();
  let mm3 = 0;
  for (const p of printable(parts)) {
    const vol = meshVolume(p);
    mm3 += vol;
    const k = p.color.join(',');
    const e = by.get(k) ?? { color: [...p.color] as [number, number, number], mm3: 0 };
    e.mm3 += vol;
    by.set(k, e);
  }
  // Typical slicer defaults (2 walls, 15 % infill) use about 60 % of the solid volume.
  const used = 0.6;
  const grams = (mm3 * used * density) / 1000;
  const area = Math.PI * (printer.filament / 2) ** 2;
  const metres = (mm3 * used) / area / 1000;
  // About 8 mm³/s average flow for a 0.4 mm nozzle at 0.2 mm layers, scaled by both.
  const flow = 8 * (printer.nozzle / 0.4) * (printer.layerHeight / 0.2);
  const swaps = by.size > 1 ? 1.3 : 1;
  const minutes = ((mm3 * used) / flow / 60) * swaps;
  return {
    byColour: [...by.values()].map((e) => ({ color: e.color, grams: (e.mm3 * used * density) / 1000 })).sort((a, b) => b.grams - a.grams),
    grams,
    metres,
    minutes,
  };
}

export function formatEstimate(e: FilamentEstimate): string {
  if (e.grams < 0.05) return '';
  const g = e.grams < 10 ? e.grams.toFixed(1) : Math.round(e.grams).toString();
  const t = e.minutes < 60 ? `${Math.max(1, Math.round(e.minutes))} min` : `${Math.floor(e.minutes / 60)} h ${Math.round(e.minutes % 60)} min`;
  return `about ${g} g · ${e.metres.toFixed(1)} m · ${t}`;
}
