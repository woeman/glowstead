// Lays out the farm's paddocks (Will, Dec 17: "a few big paddocks", laid out like a real farm, and
// the player can cut one into smaller sections). Every square of the grid that ground.js counts as
// plantable is farmed; the farm lanes (world/lanes.js) cut the green into paddocks, so each paddock is
// one connected stretch of squares between lanes, the rim, the homestead's yard and the road. Writes
// js/farmland-data.js; run it again after moving a lane or anything that stands on the green:
//   node --import ./tests/three-hook.mjs tools/fields.mjs
import fs from 'node:fs';

globalThis.document = { createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.window = globalThis;
const G = new URL('../js/', import.meta.url);
const { YARD_PATH } = await import(new URL('world/yard.js', G));
const D = await import(new URL('world/distance.js', G));
const ground = await import(new URL('world/ground.js', G));
// The LAYOUT object from scene3d.js (that module needs a browser to load, so read its text).
const src = fs.readFileSync(new URL('scene3d.js', G), 'utf8');
const a = src.indexOf('const LAYOUT = {');
const b = src.indexOf('\n};', a);
const pre = src.slice(src.indexOf('const BED_X'), src.indexOf('const TARGET'));
const LAYOUT = new Function('YARD_PATH', 'ROAD', 'roadPoles', 'GUMS', pre + src.slice(a, b + 3).replace('const LAYOUT =', 'return'))(YARD_PATH, D.ROAD, D.roadPoles, ground.GUMS);
const F = LAYOUT.field;
const SPAN = 50;

const ok = new Set();
for (let c = -SPAN; c <= SPAN; c++) for (let r = -SPAN; r <= SPAN; r++) {
  if (ground.plantable(F.x0 + c * F.step, F.z0 + r * F.step, LAYOUT)) ok.add(`${c},${r}`);
}

// Each connected stretch of plantable squares is a paddock. A scrap of fewer than SCRAP squares
// stranded by a lane or the road stays lawn.
const SCRAP = 30;
const parts = [];
const seen = new Set();
for (const k of ok) {
  if (seen.has(k)) continue;
  const part = [];
  const stack = [k];
  seen.add(k);
  while (stack.length) {
    const q = stack.pop();
    const [c, r] = q.split(',').map(Number);
    part.push([c, r]);
    for (const n of [`${c + 1},${r}`, `${c - 1},${r}`, `${c},${r + 1}`, `${c},${r - 1}`]) {
      if (ok.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
    }
  }
  if (part.length >= SCRAP) parts.push(part);
}

// Their names, by where they lie (world metres), clockwise from the front.
const NAMES = [
  ['Front Paddock', 9, 11], ['Creek Paddock', -12, 10], ['Long Paddock', -11, -7], ['Sundown Paddock', -23, -8],
  ['Roadside Paddock', -20, -25], ['Top Paddock', 8, -31], ['Sunrise Paddock', 26, -8],
];
const named = NAMES.map(([name, x, z]) => {
  let best = null;
  for (const part of parts) {
    const cx = F.x0 + (part.reduce((s, q) => s + q[0], 0) / part.length) * F.step;
    const cz = F.z0 + (part.reduce((s, q) => s + q[1], 0) / part.length) * F.step;
    const d = Math.hypot(cx - x, cz - z);
    if (!best || d < best.d) best = { d, part };
  }
  if (!best || best.d > 6) throw new Error(`no paddock near ${name}`);
  return { name, part: best.part };
});
if (new Set(named.map((n) => n.part)).size !== parts.length) throw new Error(`${parts.length} paddocks, ${NAMES.length} names: name them all`);

// Each paddock as rows of squares, north to south: [r, first c, last c] for each run along a row.
const rowsOf = (part) => {
  const byRow = new Map();
  for (const [c, r] of part) { if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push(c); }
  const out = [];
  for (const r of [...byRow.keys()].sort((p, q) => p - q)) {
    const cs = byRow.get(r).sort((p, q) => p - q);
    let s = cs[0];
    for (let i = 1; i <= cs.length; i++) {
      if (i === cs.length || cs[i] !== cs[i - 1] + 1) { out.push([r, s, cs[i - 1]]); s = cs[i]; }
    }
  }
  return out;
};
const total = named.reduce((n, p) => n + p.part.length, 0);
const out = `// Made by tools/fields.mjs (don't edit by hand): the farm's paddocks, layout 8.
// Each paddock: its name and its squares as runs along the grid's rows, north to south:
// [row, first column, last column]. ${named.length} paddocks, ${total} tiles.
export const PADDOCK_DATA = [
${named.map((p) => `  [${JSON.stringify(p.name)}, ${JSON.stringify(rowsOf(p.part))}],`).join('\n')}
];
`;
fs.writeFileSync(new URL('farmland-data.js', G), out);
console.log(named.map((p) => `${p.name} ${p.part.length}`).join(', '), `= ${total} tiles`);
