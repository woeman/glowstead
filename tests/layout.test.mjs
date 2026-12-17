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
const open = ground.layoutField(LAYOUT, LAYOUT.field, null);
const ok = new Set(open.map((p) => `${Math.round((p.x - farm.GRID.x0) / farm.GRID.step)},${Math.round((p.z - farm.GRID.z0) / farm.GRID.step)}`));
assert.equal(farm.FIELD_POS.length, state.FIELD_COUNT);
for (const q of farm.FIELD_POS) assert.ok(ok.has(`${q.c},${q.r}`), `field ${q.f + 1} tile at ${q.x.toFixed(2)},${q.z.toFixed(2)} is on open green`);
for (const q of farm.FIELD_POS) assert.ok(ground.healedAt(q.x, q.z) > 0.95, `tile at ${q.x},${q.z} is on green grass`);
// No two tiles share a square.
assert.equal(new Set(farm.FIELD_POS.map((q) => `${q.c},${q.r}`)).size, farm.FIELD_POS.length);
console.log(`layout ok: ${farm.FIELDS.length} fields, ${farm.FIELD_POS.length} tiles, all on open green`);
