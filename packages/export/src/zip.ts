import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

/** A zip of several files (an A-to-Z keycap set, a kit). */
export function buildZip(files: Record<string, Uint8Array | string>): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const [name, data] of Object.entries(files)) entries[name] = typeof data === 'string' ? strToU8(data) : data;
  return zipSync(entries, { level: 6 });
}

export const MIME: Record<string, string> = {
  '3mf': 'model/3mf',
  stl: 'model/stl',
  obj: 'text/plain',
  svg: 'image/svg+xml',
  dxf: 'application/dxf',
  zip: 'application/zip',
  json: 'application/json',
  png: 'image/png',
};

/** What a Print Factory file says about the design it was made from. */
export interface MadeWith {
  /** The module id. */
  module: string;
  /** Its settings as a share token. */
  settings?: string;
  /** A whole project file (from an "Everything" zip), as text. */
  project?: string;
}

const unescapeXml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/**
 * Reads the design back out of a 3MF Print Factory wrote (its metadata names the module and
 * carries the settings) or an "Everything" zip (it holds the project file). Null for any
 * other file.
 */
export function readMadeWith(bytes: Uint8Array): MadeWith | null {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === '3D/3dmodel.model' || f.name.endsWith('.project.json') });
  } catch {
    return null;
  }
  const project = Object.entries(files).find(([n]) => n.endsWith('.project.json'));
  if (project) {
    const text = strFromU8(project[1]);
    try {
      const id = (JSON.parse(text) as { module?: unknown }).module;
      if (typeof id === 'string') return { module: id, project: text };
    } catch {
      /* not a project file */
    }
  }
  const model = files['3D/3dmodel.model'];
  if (!model) return null;
  const xml = strFromU8(model);
  const meta = (name: string) => {
    const m = new RegExp(`<metadata name="${name}">([^<]*)</metadata>`).exec(xml);
    return m ? unescapeXml(m[1]!) : undefined;
  };
  const app = /Print Factory \(([a-z0-9-]+)@[^)]*\)/.exec(meta('Application') ?? '');
  if (!app) return null;
  const settings = /settings=([A-Za-z0-9_-]+)/.exec(meta('Description') ?? '')?.[1];
  return settings ? { module: app[1]!, settings } : { module: app[1]! };
}
