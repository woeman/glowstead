// Draws a 256 px portrait of every crop from the farm's own 3D plants into art/crop-models/.
// The almanac and the seed buttons use these for any crop without a painting in art/crops/.
// Run again after changing how a plant looks. Needs the game served from this folder:
//   python3 -m http.server 8123 &  node tools/crop_portraits.cjs [crop ids]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const { CROP_ORDER } = await import('../js/crops.js');
  const { AREA_CROP_IDS } = await import('../js/areas-data.js');
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...CROP_ORDER, ...AREA_CROP_IDS].filter((id) => !fs.existsSync(`art/crops/${id}.jpg`));
  fs.mkdirSync('art/crop-models', { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 520, height: 520 } });
  p.on('pageerror', (e) => console.error(e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
  await p.goto('http://localhost:8123/tools/crop-portraits.html');
  await p.waitForFunction(() => window.ready && window.ready(), null, { timeout: 60000 });
  const tris = {};
  for (const id of ids) {
    tris[id] = await p.evaluate((x) => window.shoot(x), id);
    const url = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(document.getElementById('c'), 0, 0, 256, 256); return c.toDataURL('image/webp', 0.8); });
    fs.writeFileSync(`art/crop-models/${id}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(JSON.stringify(tris));
  await b.close();
})();
