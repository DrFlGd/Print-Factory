#!/usr/bin/env node
/** Determine the smallest safe CI scope from changed repository paths.
 * Shared code, tools, dependencies, workflows and unknown paths are full-suite.
 * If a diff is unavailable, never silently skip validation.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function classifyPaths(files, root = process.cwd(), packageVersionOnly = false) {
  const modules = new Set();
  let full = false;
  for (const path of files) {
    if (/^modules\/[^/]+\//.test(path)) {
      const id = path.split('/')[1];
      if (existsSync(join(root, 'modules', id, 'module.json'))) modules.add(id);
      else full = true; // removed/renamed module or missing manifest
    } else if (path === 'package.json') {
      if (!packageVersionOnly) full = true;
    } else if (path === 'generator-library.json' ||
               path === 'apps/hub/src/registry.generated.ts' ||
               path === 'README.md' || path.startsWith('docs/')) {
      // Catalog and generated registry are updated for module revisions.
    } else {
      full = true; // shared engine, UI, export pipeline, workflow or unknown
    }
  }
  return { mode: full ? 'full' : modules.size ? 'modules' : 'none',
    modules: [...modules].sort() };
}

export function rootPackageVersionOnly(base) {
  try {
    const before = JSON.parse(execFileSync('git', ['show', base + ':package.json'], { encoding: 'utf8' }));
    const now = JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { encoding: 'utf8' }));
    delete before.version;
    delete now.version;
    return JSON.stringify(before) === JSON.stringify(now);
  } catch {
    return false;
  }
}

function main() {
  let result = { mode: 'full', modules: [] };
  const base = process.env.CI_BASE_SHA;
  if (base && !/^0+$/.test(base)) {
    try {
      const changes = execFileSync('git', ['diff', '--name-only', base, 'HEAD'], { encoding: 'utf8' })
        .trim().split('\n').filter(Boolean);
      result = classifyPaths(changes, process.cwd(), rootPackageVersionOnly(base));
      console.log('Changed paths:', changes.join(', ') || '(none)');
    } catch (error) {
      console.warn('Could not compute changed paths, running full checks:', String(error));
    }
  } else console.log('No reliable diff base; running full checks.');
  console.log('Validation scope:', result.mode, result.modules.join(', '));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,
    'mode=' + result.mode + '\nmodules=' + result.modules.join(' ') + '\n');
  return result;
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) main();
