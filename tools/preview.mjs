// Builds a private try-before-it-goes-live copy of the game as about 30 files, small enough to publish
// as a claude.ai artifact (which allows no service worker and no other hosts, so Study's question
// bank and offline play are left out). Phone-size pictures only.
// Usage: npx esbuild is fetched on first use; node tools/preview.mjs <empty output folder>
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('Say which folder to write to.');
mkdirSync(out, { recursive: true });
const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const b64 = (f) => `data:${MIME[extname(f)]};base64,${readFileSync(f).toString('base64')}`;

execFileSync('npx', ['--yes', 'esbuild', 'js/main.js', '--bundle', '--format=esm', '--minify', '--alias:three=./vendor/three.module.min.js', '--alias:three/addons=./vendor/addons', `--outfile=${out}/app.js`], { stdio: 'inherit' });

const css = [...readFileSync('index.html', 'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).map((f) => readFileSync(f, 'utf8')).join('\n')
  .replace(/url\(['"]?((?:art|vendor)\/[^)'"]+)['"]?\)/g, (_, f) => `url(${b64(f)})`);
writeFileSync(`${out}/app.css`, css);

// Every picture, packed by the name the game asks for; big ones stand in from their phone copies.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pics = {};
for (const f of [...walk('art/tex/sm'), ...walk('art/ads'), ...walk('art/paper'), ...walk('art/crops'), ...walk('art/crop-models'), ...walk('art/map'), ...walk('art/areas'), ...walk('art/tutorials'), 'art/nell-portrait.jpg']) if (MIME[extname(f)]) pics[f] = b64(f);
const same = {};
for (const f of walk('art/tex')) if (!f.includes('/sm/') && pics[f.replace('art/tex/', 'art/tex/sm/')]) same[f] = f.replace('art/tex/', 'art/tex/sm/');
const packs = [{}];
let size = 0;
for (const [f, d] of Object.entries(pics)) {
  if (size + d.length > 3e6) { packs.push({}); size = 0; }
  packs[packs.length - 1][f] = d;
  size += d.length;
}
packs.forEach((p, i) => writeFileSync(`${out}/pics-${i}.json`, JSON.stringify(p)));
cpSync('art/boot', `${out}/art/boot`, { recursive: true });
cpSync('art/crop-cards', `${out}/art/crop-cards`, { recursive: true });
mkdirSync(`${out}/art/models`, { recursive: true });
for (const f of ['farmer.glb', 'models.json']) cpSync(`art/models/${f}`, `${out}/art/models/${f}`);
cpSync('music', `${out}/music`, { recursive: true, filter: (f) => !f.endsWith('.md') });

const loader = `<script type="module">
const packs = await Promise.all(${JSON.stringify(packs.map((_, i) => `pics-${i}.json`))}.map((f) => fetch(f).then((r) => r.json())));
const all = Object.assign({}, ...packs);
for (const [f, g] of Object.entries(${JSON.stringify(same)})) all[f] = all[g];
window.__glowAssets = all;
window.createImageBitmap = undefined; // so Nell's texture loads as a plain picture, which artifacts allow
await import('./app.js');
</script>`;
let html = readFileSync('index.html', 'utf8')
  .replace(/<link rel="stylesheet"[^>]*>\s*/g, '')
  .replace(/<link rel="(manifest|icon|apple-touch-icon|modulepreload)"[^>]*>\s*/g, '')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')
  .replace(/<script type="module" src="js\/main.js"><\/script>/, () => loader)
  .replace(/<link rel="preload"[^>]*woff2[^>]*>\s*/g, '')
  .replace(/<title>[^<]*<\/title>/, '<title>Glowstead preview</title>\n<meta name="claude:search" content="A private preview of Glowstead, a cosy 3D farming game set in inland Australia. Pick and plant glowing crops, fill orders, build up a small town, cook odd meals, splice seeds and grow giant plants.">\n<link rel="stylesheet" href="app.css">');
writeFileSync(`${out}/index.html`, html);
console.log(walk(out).map((f) => `${(statSync(f).size / 1e6).toFixed(2)} ${f}`).join('\n'));
