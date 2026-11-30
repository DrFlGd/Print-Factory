#!/usr/bin/env node
/*
  Writes packages/symbols/data/tabler-filled.json from the Tabler Icons npm package
  (MIT, https://tabler.io/icons): every filled icon with its category and search tags.

  Also writes packages/symbols/data/phosphor-hands.json: the hands and gestures from
  Phosphor Icons' filled weight (MIT, https://phosphoricons.com), which Tabler's filled set
  lacks apart from the thumbs.

    node tools/fetch-symbols.mjs [tabler-version] [phosphor-version]
*/
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const version = process.argv[2] ?? '3.35.0';
const dir = mkdtempSync(join(tmpdir(), 'pf-tabler-'));
execFileSync('npm', ['pack', `@tabler/icons@${version}`, '--silent'], { cwd: dir, stdio: ['ignore', 'pipe', 'inherit'] });
execFileSync('tar', ['xzf', `tabler-icons-${version}.tgz`], { cwd: dir });
const pkg = join(dir, 'package');
const nodes = JSON.parse(readFileSync(join(pkg, 'tabler-nodes-filled.json'), 'utf8'));
const meta = JSON.parse(readFileSync(join(pkg, 'icons.json'), 'utf8'));
const attrs = (o) => Object.entries(o).map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`).join(' ');
const out = Object.entries(nodes)
  .map(([name, list]) => {
    const m = meta[name] ?? {};
    const svg = list.filter(([, a]) => a.fill !== 'none' && a.d !== 'M0 0h24v24H0z').map(([tag, a]) => `<${tag} ${attrs(a)}/>`).join('');
    return { id: `tabler:${name}`, name: name.replace(/-/g, ' '), category: m.category || 'Other', tags: m.tags ?? [], svg };
  })
  .filter((s) => s.svg)
  .sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(join(ROOT, 'packages/symbols/data/tabler-filled.json'), JSON.stringify({ source: `@tabler/icons@${version}`, license: 'MIT', viewBox: 24, symbols: out }));
copyFileSync(join(pkg, 'LICENSE'), join(ROOT, 'packages/symbols/data/TABLER-LICENSE.txt'));
rmSync(dir, { recursive: true, force: true });
console.log(`${out.length} symbols`);

/* ---------------------------------------------------------------- Phosphor hands */
// file name → [display name, search tags]
const HANDS = {
  'hand': ['open hand', ['stop', 'halt', 'palm', 'raised hand', 'emoji']],
  'hand-palm': ['high five', ['palm', 'hand', 'raised hand', 'stop', 'emoji']],
  'hand-waving': ['waving hand', ['wave', 'hello', 'hi', 'bye', 'emoji']],
  'hand-peace': ['peace hand', ['victory', 'v sign', 'two fingers', 'emoji']],
  'hand-fist': ['raised fist', ['fist', 'power', 'solidarity', 'punch', 'emoji']],
  'hand-pointing': ['pointing hand', ['point', 'finger', 'index', 'up', 'emoji']],
  'hand-grabbing': ['grabbing hand', ['grab', 'hold', 'catch']],
  'hand-tap': ['tapping hand', ['tap', 'touch', 'click', 'finger']],
  'hand-swipe-left': ['swipe left', ['hand', 'gesture', 'finger']],
  'hand-swipe-right': ['swipe right', ['hand', 'gesture', 'finger']],
  'hand-heart': ['hand with heart', ['love', 'care', 'charity', 'give']],
  'hand-coins': ['hand with coins', ['money', 'pay', 'tip', 'donate']],
  'hand-deposit': ['hand deposit', ['give', 'insert', 'money']],
  'hand-withdraw': ['hand withdraw', ['take', 'receive', 'money']],
  'hand-arrow-up': ['hand arrow up', ['raise', 'lift', 'give']],
  'hand-arrow-down': ['hand arrow down', ['lower', 'drop', 'receive']],
  'hand-eye': ['hamsa hand', ['eye', 'hamsa', 'protection', 'luck']],
  'hands-clapping': ['clapping hands', ['clap', 'applause', 'bravo', 'well done', 'emoji']],
  'hands-praying': ['praying hands', ['pray', 'thanks', 'please', 'namaste', 'emoji']],
  'handshake': ['handshake', ['deal', 'agreement', 'partnership', 'shake hands']],
  'thumbs-up': ['thumbs up (outlined)', ['like', 'yes', 'good', 'approve', 'emoji']],
  'thumbs-down': ['thumbs down (outlined)', ['dislike', 'no', 'bad', 'emoji']],
  'fingerprint': ['fingerprint', ['finger', 'identity', 'touch']],
};
const phosphorVersion = process.argv[3] ?? '2.1.1';
const pdir = mkdtempSync(join(tmpdir(), 'pf-phosphor-'));
execFileSync('npm', ['pack', `@phosphor-icons/core@${phosphorVersion}`, '--silent'], { cwd: pdir, stdio: ['ignore', 'pipe', 'inherit'] });
execFileSync('tar', ['xzf', `phosphor-icons-core-${phosphorVersion}.tgz`], { cwd: pdir });
const hands = Object.entries(HANDS).map(([file, [name, tags]]) => {
  const doc = readFileSync(join(pdir, 'package/assets/fill', `${file}-fill.svg`), 'utf8');
  const svg = doc.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="256" height="256" fill="none"\/>/g, '');
  return { id: `phosphor:${file}`, name, category: 'Hands & gestures', tags, svg };
});
writeFileSync(join(ROOT, 'packages/symbols/data/phosphor-hands.json'), JSON.stringify({ source: `@phosphor-icons/core@${phosphorVersion}`, license: 'MIT', viewBox: 256, symbols: hands }));
copyFileSync(join(pdir, 'package/LICENSE'), join(ROOT, 'packages/symbols/data/PHOSPHOR-LICENSE.txt'));
rmSync(pdir, { recursive: true, force: true });
console.log(`${hands.length} hand symbols`);
