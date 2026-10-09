// Usage: node scripts/prune-assets.mjs          (report; exits 1 if unused found)
//        node scripts/prune-assets.mjs --delete (delete unused files)
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';

const DELETE = process.argv.includes('--delete');
const ASSET_EXT = /\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?)$/i;
const TEXT_EXT = /\.(ts|html|css|json|webmanifest|mjs|js|md)$/i;
const ASSET_DIRS = ['public', 'src/assets'];
const TEXT_DIRS = ['src'];
const TEXT_FILES = ['index.html', 'angular.json', 'package.json', 'public/manifest.webmanifest', 'src/index.html'];

async function walk(dir) {
  let out = [];
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    out = e.isDirectory() ? out.concat(await walk(p)) : out.concat(p);
  }
  return out;
}

let corpus = '';
for (const d of TEXT_DIRS) for (const f of await walk(d)) if (TEXT_EXT.test(f)) corpus += await readFile(f, 'utf8');
for (const f of TEXT_FILES) { try { corpus += await readFile(f, 'utf8'); } catch {} }
for (const f of await walk('public')) if (/\.(js|webmanifest)$/i.test(f)) corpus += await readFile(f, 'utf8');

const assets = [];
for (const d of ASSET_DIRS) for (const f of await walk(d)) if (ASSET_EXT.test(f)) assets.push(f);

const unused = assets.filter((f) => !corpus.includes(path.basename(f)));
if (!unused.length) { console.log('prune-assets: no unused assets'); process.exit(0); }
console.log(`prune-assets: ${unused.length} unused asset(s):`);
for (const f of unused) console.log('  ' + f);
if (DELETE) { for (const f of unused) await rm(f); console.log('deleted'); process.exit(0); }
process.exit(1);
