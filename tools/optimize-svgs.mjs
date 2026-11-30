#!/usr/bin/env node
/*
  Optimizes every .svg in a folder with SVGO, writing the results to another folder.
  Used by tools/fetch-emoji.py for the colour emoji. A file SVGO cannot handle is copied
  unchanged.

    node tools/optimize-svgs.mjs <in-dir> <out-dir>
*/
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { optimize } from 'svgo';

const [inDir, outDir] = process.argv.slice(2);
if (!inDir || !outDir) throw new Error('usage: optimize-svgs.mjs <in-dir> <out-dir>');
mkdirSync(outDir, { recursive: true });
let before = 0, after = 0, failed = 0;
for (const f of readdirSync(inDir)) {
  if (!f.endsWith('.svg')) continue;
  const src = readFileSync(join(inDir, f), 'utf8');
  if (!src.includes('<svg')) continue;
  let out = src;
  try {
    out = optimize(src, {
      multipass: true,
      floatPrecision: 1,
      plugins: [{ name: 'preset-default', params: { overrides: { removeViewBox: false } } }, 'removeDimensions'],
    }).data;
  } catch {
    failed++;
  }
  before += src.length;
  after += out.length;
  writeFileSync(join(outDir, f), out);
}
console.log(`SVGO: ${(before / 1e6).toFixed(1)} MB to ${(after / 1e6).toFixed(1)} MB${failed ? `, ${failed} left as they were` : ''}`);
