// The fields (farmland.js) must sit on ground that can be farmed: every tile on a square that
// ground.js counts as open green, clear of the house, the beds, the yard, the tracks, the road and the ponds. Run: node --import ./tests/three-hook.mjs tests/layout.test.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';

globalThis.document = { createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.window = globalThis;
const G = new URL('../js/', import.meta.url);
const { YARD_PATH } = await import(new URL('world/yard.js', G));
const D = await import(new URL('world/distance.js', G));
const ground = await import(new URL('world/ground.js', G));
const state = await import(new URL('state.js', G));
// The LAYOUT object from scene3d.js (that module needs a browser to load, so read its text).
const src = fs.readFileSync(new URL('scene3d.js', G), 'utf8');
const a = src.indexOf('const LAYOUT = {');
const b = src.indexOf('\n};', a);
const pre = src.slice(src.indexOf('const BED_X'), src.indexOf('const TARGET'));
const LAYOUT = new Function('YARD_PATH', 'ROAD', 'roadPoles', 'GUMS', pre + src.slice(a, b + 3).replace('const LAYOUT =', 'return'))(YARD_PATH, D.ROAD, D.roadPoles, ground.GUMS);

const farm = await import(new URL('farmland.js', G));
assert.deepEqual({ ...farm.GRID }, { x0: LAYOUT.field.x0, z0: LAYOUT.field.z0, step: LAYOUT.field.step, size: LAYOUT.field.size }, 'farmland.js and scene3d.js use the same grid');
for (const q of farm.FIELD_POS) assert.ok(ground.plantable(q.x, q.z, LAYOUT), `${farm.PADDOCKS[q.p].name} tile at ${q.x.toFixed(2)},${q.z.toFixed(2)} is on open green`);
for (const q of farm.FIELD_POS) assert.ok(ground.healedAt(q.x, q.z) > 0.95, `tile at ${q.x},${q.z} is on green grass`);
// No two tiles share a square.
assert.equal(new Set(farm.FIELD_POS.map((q) => `${q.c},${q.r}`)).size, farm.FIELD_POS.length);
// Chock a block (Will, Dec 17): every plantable square is farmed, except stray islands of a few squares
// stranded between the yard, the road and the house (tools/fields.mjs leaves those as lawn).
const F = LAYOUT.field;
const farmed = new Set(farm.FIELD_POS.map((q) => `${q.c},${q.r}`));
let lawn = 0;
for (let c = -50; c <= 50; c++) for (let r = -50; r <= 50; r++) {
  if (farmed.has(`${c},${r}`) || !ground.plantable(F.x0 + c * F.step, F.z0 + r * F.step, LAYOUT)) continue;
  lawn++;
  const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => farmed.has(`${c + a},${r + b}`));
  assert.ok(!touches, `plantable square ${c},${r} beside a field isn't farmed: run tools/fields.mjs`);
}
assert.ok(lawn < 30, `${lawn} plantable squares left as lawn`);
// Each paddock is one piece of ground: no stray squares cut off from the rest of it.
for (const P of farm.PADDOCKS) {
  const tiles = farm.paddockTiles(P.p);
  const seen = new Set([tiles[0]]);
  const todo = [tiles[0]];
  while (todo.length) for (const j of state.neighbours(todo.pop(), 'fields')) if (!seen.has(j)) { seen.add(j); todo.push(j); }
  assert.equal(seen.size, tiles.length, `${P.name} is one piece`);
  assert.ok(tiles.length >= 40, `${P.name} is a real paddock, not a scrap`);
}
assert.ok(farm.PADDOCKS.length >= 4 && farm.PADDOCKS.length <= 10, 'a few big paddocks');
// One kind of lane, and every lane goes somewhere (Will, Dec 17): each end is a farm gate on the rim
// of the green, the homestead's gate, the Galah's step, or another lane.
const lanes = await import(new URL('world/lanes.js', G));
const gapWithout = (k, x, z) => {
  const keep = lanes.LANES;
  let best = Infinity;
  keep.forEach((L, j) => {
    if (j === k) return;
    for (let i = 0; i < L.pts.length - 1; i++) {
      const [ax, az] = L.pts[i];
      const bx = L.pts[i + 1][0] - ax;
      const bz = L.pts[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t));
    }
  });
  return best;
};
lanes.LANES.forEach((L, k) => {
  [L.pts[0], L.pts[L.pts.length - 1]].forEach(([x, z], e) => {
    const what = L.ends[e];
    if (what === 'gate') {
      const g = ground.greenAt(x, z);
      assert.ok(g > 0.8 && g < 1.02, `${L.name} lane's gate stands on the rim of the green (${g.toFixed(2)})`);
    } else if (what === 'house') {
      assert.ok(Math.hypot(x - LAYOUT.house.x, z - LAYOUT.house.z) < 9, `${L.name} lane ends at the homestead`);
    } else if (what === 'galah') {
      assert.ok(Math.hypot(x - LAYOUT.diner.x, z - LAYOUT.diner.z) < 5, `${L.name} lane ends at the Galah`);
    } else {
      assert.ok(gapWithout(k, x, z) < 0.01, `${L.name} lane's end at ${x},${z} meets another lane`);
    }
  });
});
for (const q of farm.FIELD_POS) assert.ok(lanes.laneGap(q.x, q.z) > 0, 'no tile on a lane');
// The road from the highway ends on the top lane.
const [rx, rz] = D.ROAD[0];
assert.ok(lanes.laneGap(rx, rz) <= 0, 'the road ends on a lane');
console.log(`layout ok: ${farm.PADDOCKS.length} paddocks, ${farm.FIELD_POS.length} tiles, all on open green, ${lawn} stray squares left as lawn`);

// The town, the decorations and the forest (world/town.js) stand on nobody's tiles.
const town = await import(new URL('world/town.js', G));
const clearOf = (x, z, r, what) => { for (const q of farm.FIELD_POS) assert.ok(Math.hypot(q.x - x, q.z - z) > r, `${what} is clear of the paddocks`); };
for (const [id, [x, z]] of Object.entries(town.SITES)) clearOf(x, z, id === 'kitchen' ? 2 : 3, id);
for (const [id, [x, z]] of Object.entries(town.SPOT_AT)) clearOf(x, z, 1.6, id);
for (const q of farm.FIELD_POS) assert.ok(q.x < town.FOREST.x0 - 3, 'the forest is past the paddocks');
console.log('town layout ok');
