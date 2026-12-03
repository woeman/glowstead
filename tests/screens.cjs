// Visual check: plays through stage 1 at phone and desktop sizes and saves screenshots.
// Needs the game served at http://localhost:8123 (python3 -m http.server 8123).
// Run with: node tests/screens.cjs <output folder>
const { chromium } = require('playwright');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  async function run(name, vp, steps) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await p.goto('http://localhost:8123/?dev');
    await p.waitForTimeout(3000);
    await steps(p);
    await ctx.close();
  }
  await run('phone', { width: 390, height: 844 }, async (p) => {
    await p.screenshot({ path: `${out}/p1-welcome.png` });
    await p.click('#fvGo');
    await p.click('#devClose');
    await p.click('#actPlant');
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/p2-plantsheet.png` });
    await p.click('.seed[data-crop="duskspud"]');
    await p.click('#actWater');
    // Five quick taps on the version label open this; software rendering is too slow for that, so open it directly.
    await p.evaluate(() => { document.getElementById('dev').hidden = false; });
    await p.click('[data-skip="24"]');
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/p3-day.png` });
    await p.click('#wbOk');
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/p4-growing.png` });
    await p.click('[data-skip="504"]');
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/p5-dormant-card.png` });
    await p.click('#wbWake');
    await p.click('#devClose');
    await p.waitForTimeout(3000);
    await p.screenshot({ path: `${out}/p6-woken.png` });
  });
  await run('desktop', { width: 1440, height: 900 }, async (p) => {
    await p.click('#fvGo');
    await p.click('#actPlant');
    await p.click('.seed[data-crop="lantern"]');
    await p.click('[data-skip="168"]');
    await p.click('#wbOk');
    await p.click('#devClose');
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/d1.png` });
    await p.evaluate(() => { document.getElementById('dev').hidden = false; });
    await p.click('[data-skip="6"]');
    await p.click('#wbOk').catch(() => {});
    await p.click('#devClose');
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/d2-evening.png` });
  });
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await b.close();
})();
