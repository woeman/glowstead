// The farm's tiles in 3D (ground.js) and on the Fields map (state.js) must agree, and the first tiles
// must stay where older saves expect them. Run: node --import ./tests/three-hook.mjs tests/layout.test.mjs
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

const all = ground.layoutField(LAYOUT, LAYOUT.field, null);
assert.equal(all.length, state.FIELD_COUNT, `ground.js lays out ${all.length} tiles, the Fields map has ${state.FIELD_COUNT}: set WIDE_TILES to ${all.length - (state.FIELD_COUNT - state.WIDE_TILES)}`);
assert.equal(all.near, state.FIELD_COUNT - state.WIDE_TILES, 'the patch round the beds keeps its tile count');
// Every tile sits on the green.
for (const p of all) assert.ok(ground.healedAt(p.x, p.z) > 0.95, `tile at ${p.x},${p.z} is on green grass`);
// No two tiles share a square.
assert.equal(new Set(all.map((p) => `${p.x},${p.z}`)).size, all.length);
console.log(`layout ok: ${all.length} plantable tiles, ${all.near} round the beds`);
