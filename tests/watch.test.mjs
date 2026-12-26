// Watch mode (js/watch-shots.js): every shot in every run is well made, and every act plays by the rules.
// Run with: node --import ./tests/three-hook.mjs tests/watch.test.mjs
import assert from 'node:assert';
import { STYLES, FARMS } from '../js/watch-shots.js';
import { WEATHER } from '../js/weather.js';
import { START, HOUR, simulate } from '../js/watch-farm.js';

const quiet = { burstTile() {}, burstPlace() {}, burstAt() {} };
let shots = 0;
const farms = {};
assert.deepEqual(Object.keys(STYLES), ['year', 'stroll', 'night', 'road']);
for (const [id, run] of Object.entries(STYLES)) {
  for (const C of run.chapters) {
    assert(C.title && FARMS[C.farm], `${id}: ${C.title} needs a title and a farm`);
    for (const S of C.shots) {
      shots++;
      const at = `${id} / ${C.title} / shot ${C.shots.indexOf(S) + 1}`;
      assert(S.s >= 5 && S.s <= 30, `${at}: ${S.s} s`);
      assert(S.path.length && S.path.every((p) => p.length === 6 && p.every(Number.isFinite)), `${at}: path`);
      for (const w of [S.weather || 'clear'].flat()) assert(WEATHER[w], `${at}: no weather called ${w}`);
      assert(!S.place || S.abs, `${at}: places further out use heights as they are`);
      const name = S.farm || C.farm;
      const s = farms[name] || (farms[name] = Object.assign(FARMS[name](), { clock: START }));
      if (S.t) s.clock = START + S.t * HOUR;
      s.lastSim = Math.min(s.lastSim, s.clock);
      s.now = s.clock;
      const act = S.act && S.act(s, quiet);
      for (let k = 0; k <= 1.0001; k += 0.1) { s.now = s.clock + (S.grow || 0) * k * HOUR; if (S.grow) simulate(s, s.now); if (act) act(k * S.s, k, s.now); }
      s.clock = s.now;
      assert(s.cash >= 0 && Object.values(s.crate).every((n) => n >= 0), `${at}: spent what it hadn't got`);
    }
  }
}
assert(Object.keys(farms.town.town.built).length === 10, 'the whole town goes up');
console.log(`watch mode: ${shots} shots checked`);
