import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/** Lists every file of the build in offline-files.json, for the service worker to save. */
function offlineFiles(): Plugin {
  return {
    name: 'offline-files',
    apply: 'build',
    generateBundle(_, bundle) {
      const pub = readdirSync(fileURLToPath(new URL('./public', import.meta.url))).filter((f) => f !== 'sw.js');
      const files = [...Object.keys(bundle).filter((f) => !f.endsWith('.map')), ...pub];
      this.emitFile({ type: 'asset', fileName: 'offline-files.json', source: JSON.stringify(files.map((f) => `./${f}`)) });
    },
  };
}

const repo = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  // Relative URLs, so the same build works from GitHub Pages, a zip on disk and
  // Generator Library's local server.
  base: './',
  worker: { format: 'es' },
  plugins: [offlineFiles()],
  server: { fs: { allow: [repo] } },
  build: {
    outDir: `${repo}/dist`,
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
  },
});
