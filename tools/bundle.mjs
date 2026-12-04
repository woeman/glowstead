// Builds a single self-contained HTML file of the game, for quick previews.
// Every module (ours and Three.js) is inlined as a data: URL in the import map,
// so the file opens with no server and no connection.
// Usage: node tools/bundle.mjs <output.html>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';

const out = process.argv[2] || 'glowstead-preview.html';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const dataUrl = (text) => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;

// Our own modules: point relative imports at bare names the import map knows.
const ours = [...readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`),
  ...readdirSync(new URL('../js/world/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `js/world/${f}`)];
const imports = {};
for (const f of ours) {
  const text = read(f).replace(/from\s+'(\.\.?\/[^']+)'/g, (_, rel) => `from 'gs/${posix.normalize(posix.join(posix.dirname(f), rel))}'`);
  imports[`gs/${f}`] = dataUrl(text);
}
imports.three = dataUrl(read('vendor/three.module.min.js'));
// Every vendored add-on, with its relative imports pointed at bare 'three/addons/...' names.
for (const dir of readdirSync(new URL('../vendor/addons/', import.meta.url))) {
  for (const f of readdirSync(new URL(`../vendor/addons/${dir}/`, import.meta.url)).filter((x) => x.endsWith('.js'))) {
    const a = `${dir}/${f}`;
    const text = read(`vendor/addons/${a}`).replace(/from\s+'(\.\.?\/[^']+)'/g, (_, rel) => `from 'three/addons/${posix.normalize(posix.join(dir, rel))}'`);
    imports[`three/addons/${a}`] = dataUrl(text);
  }
}

// Pictures and fonts, inlined so the preview needs nothing else.
const b64 = (f) => readFileSync(new URL(`../${f}`, import.meta.url)).toString('base64');
const assets = {};
for (const dir of ['art/ads', 'art/paper', 'art/tex', 'art/tex/sm']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((x) => x.endsWith('.jpg'))) assets[`${dir}/${f}`] = `data:image/jpeg;base64,${b64(`${dir}/${f}`)}`;
for (const f of readdirSync(new URL('../art/models/', import.meta.url))) assets[`art/models/${f}`] = `data:${f.endsWith('.json') ? 'application/json' : 'application/octet-stream'};base64,${b64(`art/models/${f}`)}`;
const css = read('style.css').replace(/url\((vendor\/fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`)
  .replace(/url\('(art\/tex\/[^']+\.jpg)'\)/g, (_, f) => `url(data:image/jpeg;base64,${b64(f)})`);

let html = read('index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  .replace(/<link rel="preload"[^>]*>\n?/g, '')
  .replace('<link rel="stylesheet" href="style.css">', `<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${css}\n</style>\n<script>window.__glowAssets = ${JSON.stringify(assets)};</script>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">${JSON.stringify({ imports })}</script>`)
  .replace('<script type="module" src="js/main.js"></script>', `<script type="module">import 'gs/js/main.js';</script>`);
// The preview has no service worker to register.
writeFileSync(out, html);
console.log(`wrote ${out} (${Math.round(html.length / 1024)} KB)`);
