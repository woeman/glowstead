// Builds a single self-contained HTML file of the game, for quick previews.
// Usage: node tools/bundle.mjs <output.html>
import { readFileSync, writeFileSync } from 'node:fs';

const out = process.argv[2] || 'glowstead-preview.html';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const js = ['js/crops.js', 'js/state.js', 'js/scene.js', 'js/main.js']
  .map((f) => read(f)
    .replace(/^import[\s\S]*?from\s+'[^']+';\s*$/gm, '')
    .replace(/^export\s+(const|function|let)/gm, '$1'))
  .join('\n');
let html = read('index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  .replace('<link rel="stylesheet" href="style.css">', `<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${read('style.css')}\n</style>`)
  .replace('<script type="module" src="js/main.js"></script>', `<script>\n{\n${js}\n}\n</script>`);
writeFileSync(out, html);
console.log(`wrote ${out} (${Math.round(html.length / 1024)} KB)`);
