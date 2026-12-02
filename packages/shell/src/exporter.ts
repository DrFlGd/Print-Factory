/** Turns a build result into the files each export button hands to the user. */
import type { BuildResult, Drawing, ExportFormat, ModuleDefinition, ParamValues } from '@pf/core';
import { printable } from '@pf/core';
import { buildDXF, buildOBJ, buildSTL, buildSVG, buildThreeMF, buildZip, MIME, splitSheets } from '@pf/export';
import type { Bed } from '@pf/plate';
import { encodeSettings, makeProject } from '@pf/project';

export interface ExportFile {
  name: string;
  data: Uint8Array | string;
  mime: string;
}

export const FORMAT_LABELS: Record<ExportFormat, { label: string; hint: string }> = {
  '3mf': { label: '3MF', hint: 'For slicers: keeps the print plate and every colour as its own body' },
  stl: { label: 'STL', hint: 'One mesh, no colours' },
  obj: { label: 'OBJ', hint: 'Mesh with colours (OBJ + MTL in a zip)' },
  svg: { label: 'SVG', hint: 'Vector drawing in mm, one group per layer' },
  dxf: { label: 'DXF', hint: 'Vector drawing in mm for CAD and laser software' },
  zip: { label: 'Everything', hint: 'All formats and the project file in one zip' },
};

/** Filament colours among the printable parts. */
export function colourCount(result: BuildResult | null): number {
  if (!result) return 0;
  return new Set(printable(result.parts).map((p) => p.color.join(','))).size;
}

/** A button's label and hint, worded for what this build actually holds. */
export function formatLabel(f: ExportFormat, result: BuildResult | null): { label: string; hint: string } {
  const n = colourCount(result);
  if (f === '3mf' && n > 1) return { label: `3MF · ${n} colours`, hint: 'Keeps each colour as its own body. In the slicer, give each colour a filament.' };
  if (f === '3mf') return { label: '3MF', hint: 'For slicers: mesh in mm with the print plate' };
  if (f === 'stl' && n > 1) return { label: 'STL', hint: 'One mesh; the colours are lost' };
  if (f === 'stl') return { label: 'STL', hint: 'One mesh, for any slicer' };
  return FORMAT_LABELS[f];
}

/** The build's print and assembly notes as a plain-text README for the zip. */
export function notesText(def: ModuleDefinition, result: BuildResult): string {
  const notes = (result.diagnostics ?? []).filter((d) => d.level === 'info').map((d) => `- ${d.message}`);
  if (!notes.length) return '';
  return [`${def.manifest.name}`, '', 'How to print', '', ...notes, ''].join('\n');
}

export function slug(s: string): string {
  return (
    s
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'model'
  );
}

export interface ExportContext {
  def: ModuleDefinition;
  values: ParamValues;
  inputs: Record<string, unknown>;
  result: BuildResult;
  bed: Bed;
  thumbnail?: () => Promise<Uint8Array | undefined>;
}

export function baseName(ctx: Pick<ExportContext, 'def' | 'values'>): string {
  return slug(ctx.def.fileName?.(ctx.values) ?? ctx.def.manifest.id);
}

export function available(def: ModuleDefinition, result: BuildResult | null): ExportFormat[] {
  if (!result) return [];
  const hasMesh = printable(result.parts).length > 0;
  const hasDrawing = Boolean(result.drawing?.layers.some((l) => l.contours.length || l.polylines?.length));
  return def.manifest.exports.filter((f) => (f === 'svg' || f === 'dxf' ? hasDrawing : f === 'zip' ? hasMesh || hasDrawing : hasMesh));
}

export async function exportFiles(format: ExportFormat, ctx: ExportContext): Promise<ExportFile> {
  const base = baseName(ctx);
  const { def, result } = ctx;
  const title = `${def.manifest.name} – ${base}`;
  switch (format) {
    case '3mf': {
      const thumb = await ctx.thumbnail?.().catch(() => undefined);
      const data = buildThreeMF(
        result.parts,
        { title, generator: `${def.manifest.id}@${def.manifest.version}`, description: `settings=${encodeSettings(def, ctx.values)}`, plate: ctx.bed.kind === 'printer' ? ctx.bed.size : undefined },
        thumb,
      );
      return { name: `${base}.3mf`, data, mime: MIME['3mf']! };
    }
    case 'stl':
      return { name: `${base}.stl`, data: buildSTL(result.parts, title), mime: MIME.stl! };
    case 'obj': {
      const { obj, mtl } = buildOBJ(result.parts, `${base}.mtl`);
      return { name: `${base}-obj.zip`, data: buildZip({ [`${base}.obj`]: obj, [`${base}.mtl`]: mtl }), mime: MIME.zip! };
    }
    case 'svg':
    case 'dxf': {
      const one = (d: Drawing) => (format === 'svg' ? buildSVG(d, { title }) : buildDXF(d));
      const sheets = splitSheets(result.drawing!);
      if (sheets.length === 1) return { name: `${base}.${format}`, data: one(sheets[0]!.drawing), mime: MIME[format]! };
      // One file per sheet, which is what laser software wants.
      const files: Record<string, string> = {};
      sheets.forEach((s, i) => (files[`${base}-${slug(s.name || `sheet ${i + 1}`)}.${format}`] = one(s.drawing)));
      return { name: `${base}-${format}.zip`, data: buildZip(files), mime: MIME.zip! };
    }
    case 'zip': {
      const files: Record<string, Uint8Array | string> = {};
      for (const f of available(def, result)) {
        if (f === 'zip') continue;
        if ((f === 'svg' || f === 'dxf') && (result.drawing?.sheets?.length ?? 0) > 1) {
          splitSheets(result.drawing!).forEach((s, i) => (files[`${base}-${slug(s.name || `sheet ${i + 1}`)}.${f}`] = f === 'svg' ? buildSVG(s.drawing, { title }) : buildDXF(s.drawing)));
          continue;
        }
        const one = await exportFiles(f, ctx);
        files[one.name] = one.data;
      }
      // One STL per part as well, for slicers that do colours by part.
      const parts = printable(result.parts);
      if (parts.length > 1 && def.manifest.exports.includes('stl')) for (const p of parts) files[`parts/${slug(p.name)}.stl`] = buildSTL([p], p.name);
      files[`${base}.project.json`] = JSON.stringify(makeProject(def, ctx.values, ctx.inputs), null, 2);
      const readme = notesText(def, result);
      if (readme) files['README.txt'] = readme;
      return { name: `${base}.zip`, data: buildZip(files), mime: MIME.zip! };
    }
  }
}
