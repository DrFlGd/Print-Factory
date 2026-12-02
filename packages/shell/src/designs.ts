/**
 * My designs: named designs kept in this browser (IndexedDB, so pictures and imported
 * files fit), each with its earlier versions. The hub lists them; a generator saves,
 * opens and compares them.
 */
import type { ProjectFile } from '@pf/project';

export interface DesignVersion {
  saved: string;
  project: ProjectFile;
  /** A small PNG data URL of the model. */
  picture?: string;
}

export interface Design {
  id: string;
  module: string;
  name: string;
  /** Newest first; the first is the design as last saved. */
  versions: DesignVersion[];
}

/** Versions kept per design. */
export const VERSIONS_KEPT = 12;
const DB = 'print-factory';
const STORE = 'designs';

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('This browser keeps no designs.'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open your designs.'));
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    t.oncomplete = () => {
      d.close();
      resolve(req.result);
    };
    t.onerror = () => {
      d.close();
      reject(t.error ?? new Error('Could not save your design.'));
    };
  });
}

/** Every design, or one generator's, most recently saved first. */
export async function listDesigns(module?: string): Promise<Design[]> {
  try {
    const all = await tx<Design[]>('readonly', (s) => s.getAll() as IDBRequest<Design[]>);
    return all.filter((d) => !module || d.module === module).sort((a, b) => (b.versions[0]?.saved ?? '').localeCompare(a.versions[0]?.saved ?? ''));
  } catch {
    return [];
  }
}

/** Saves under a name: a design of that name in the same generator gains a version. */
export async function saveDesign(module: string, name: string, project: ProjectFile, picture?: string): Promise<Design> {
  const existing = (await listDesigns(module)).find((d) => d.name.toLowerCase() === name.toLowerCase());
  const version: DesignVersion = picture ? { saved: project.saved, project, picture } : { saved: project.saved, project };
  const design: Design = existing
    ? { ...existing, name, versions: [version, ...existing.versions].slice(0, VERSIONS_KEPT) }
    : { id: `${module}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, module, name, versions: [version] };
  await tx('readwrite', (s) => s.put(design));
  return design;
}

export async function deleteDesign(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

/** Where a project waits while the hub opens the generator it belongs to. */
export const OPEN_PROJECT = 'pf:open-project';

/** Hands a project to its generator, which opens it when it mounts. */
export function openLater(project: ProjectFile | string): void {
  try {
    sessionStorage.setItem(OPEN_PROJECT, typeof project === 'string' ? project : JSON.stringify(project));
  } catch {
    /* too big or blocked */
  }
}
