import type { ModuleManifest, ParamSchema, Preset } from '@pf/core';
import { defineModule } from '@pf/core';
import manifest from '../module.json';
import params from '../params.json';
import presets from '../presets.json';
import readme from '../README.md?raw';
import { summaries } from './summaries';
import { ui } from './ui';

export default defineModule({
  manifest: manifest as ModuleManifest,
  params: params as ParamSchema,
  presets: presets as Preset[],
  readme,
  ui,
  summaries,
  createWorker: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  fileName: (p) => 'coin-' + String(p.style) + '-' + String(p.aText || 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28),
});
