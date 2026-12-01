/** App-wide preferences: theme, display units, the printer and filaments. Kept in localStorage. */
import type { Material, RGB } from '@pf/core';

export interface Filament {
  name: string;
  color: RGB;
}

export interface Prefs {
  theme: 'system' | 'light' | 'dark';
  units: 'mm' | 'in';
  bed: string;
  nozzle: number;
  layerHeight: number;
  material: Material;
  /** Colours the printer loads at once (AMS/MMU slots); 1 without one. */
  slots: number;
  /** Added to clearances, mm, from a fit-test print. */
  fitOffset: number;
  /** The filaments you own: offered in every colour field. */
  filaments: Filament[];
}

/** A starting set of common filament colours; people edit it in Printer and filament settings. */
export const DEFAULT_FILAMENTS: Filament[] = [
  { name: 'White', color: [245, 245, 245] },
  { name: 'Black', color: [22, 22, 22] },
  { name: 'Grey', color: [138, 148, 155] },
  { name: 'Silver', color: [170, 175, 180] },
  { name: 'Red', color: [200, 30, 40] },
  { name: 'Orange', color: [255, 106, 19] },
  { name: 'Yellow', color: [244, 206, 32] },
  { name: 'Green', color: [0, 174, 66] },
  { name: 'Dark green', color: [22, 90, 55] },
  { name: 'Blue', color: [10, 98, 196] },
  { name: 'Navy', color: [30, 40, 70] },
  { name: 'Purple', color: [94, 67, 183] },
  { name: 'Pink', color: [245, 120, 170] },
  { name: 'Brown', color: [120, 75, 45] },
  { name: 'Beige', color: [240, 220, 180] },
  { name: 'Gold', color: [228, 189, 104] },
];

const KEY = 'pf:prefs';
const DEFAULTS: Prefs = { theme: 'system', units: 'mm', bed: 'bambu-a1', nozzle: 0.4, layerHeight: 0.2, material: 'PLA', slots: 4, fitOffset: 0, filaments: DEFAULT_FILAMENTS };
const listeners = new Set<(p: Prefs) => void>();

function read(): Prefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>) };
  } catch {
    return { ...DEFAULTS };
  }
}

let current = read();

export function prefs(): Prefs {
  return current;
}

export function setPrefs(p: Partial<Prefs>): void {
  current = { ...current, ...p };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* blocked storage: preferences last for this visit */
  }
  listeners.forEach((cb) => cb(current));
}

export function onPrefs(cb: (p: Prefs) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** The effective theme, resolving "system". */
export function themeOf(p: Prefs = current): 'light' | 'dark' {
  if (p.theme !== 'system') return p.theme;
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(root: HTMLElement = document.documentElement): void {
  root.dataset.theme = themeOf();
}

export const MM_PER_IN = 25.4;
