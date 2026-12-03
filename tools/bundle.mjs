// Builds a single self-contained HTML file of the game, for quick previews.
// Usage: node tools/bundle.mjs <output.html>
import { readFileSync, writeFileSync } from 'node:fs';

const out = process.argv[2] || 'glowstead-preview.html';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const dataUrl = (f) => `data:text/javascript;base64,${Buffer.from(read(f)).toString('base64')}`;
const js = ['js/crops.js', 'js/state.js', 'js/scene3d.js', 'js/main.js']
  .map((f) => read(f)
    .replace(/^import[^;]*?from\s+'\.\/[^']+';\s*$/gm, '')
    .replace(/^export\s+(const|function|let)/gm, '$1'))
  .join('\n');
let html = read('index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  .replace('<link rel="stylesheet" href="style.css">', `<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${read('style.css')}\n</style>`)
  // The 3D library goes inline too (as data: URLs), so the file works with no connection.
  .replace('"three": "./vendor/three.module.min.js", "three/addons/": "./vendor/addons/"',
    `"three": "${dataUrl('vendor/three.module.min.js')}", "three/addons/controls/OrbitControls.js": "${dataUrl('vendor/addons/controls/OrbitControls.js')}"`)
  .replace('<script type="module" src="js/main.js"></script>', `<script type="module">\n${js}\n</script>`);
writeFileSync(out, html);
console.log(`wrote ${out} (${Math.round(html.length / 1024)} KB)`);
