// Lays out the farm's fields (Will, Dec 17: "the entire thing chock a block full of grass and ready
// to be planted on"). Every square of the grid that ground.js counts as plantable becomes a tile, and
// the tiles are cut into fields by one regular grid of blocks 5 squares across and 4 deep, so the
// fields sit edge to edge across the whole farm. A block at the rim or against the house, the yard or
// the road keeps whatever squares it has there. Writes js/farmland-data.js; run it again after moving
// anything that stands on the green:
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
const W = 5;
const H = 4;
const SPAN = 50;

const ok = new Set();
for (let c = -SPAN; c <= SPAN; c++) for (let r = -SPAN; r <= SPAN; r++) {
  if (ground.plantable(F.x0 + c * F.step, F.z0 + r * F.step, LAYOUT)) ok.add(`${c},${r}`);
}

// A stray square or two stranded between the yard, the road and the house would look like a patch
// someone forgot, so islands of fewer than ISLAND squares stay lawn.
const ISLAND = 10;
{
  const seen = new Set();
  for (const k of [...ok]) {
    if (seen.has(k)) continue;
    const part = [];
    const stack = [k];
    seen.add(k);
    while (stack.length) {
      const q = stack.pop();
      part.push(q);
      const [c, r] = q.split(',').map(Number);
      for (const n of [`${c + 1},${r}`, `${c - 1},${r}`, `${c},${r + 1}`, `${c},${r - 1}`]) {
        if (ok.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
      }
    }
    if (part.length < ISLAND) part.forEach((q) => ok.delete(q));
  }
}

// The grid of blocks that leaves the fewest small odd fields: most full blocks, then fewest blocks.
let best = null;
for (let oc = 0; oc < W; oc++) for (let or = 0; or < H; or++) {
  const blocks = new Map();
  for (const k of ok) {
    const [c, r] = k.split(',').map(Number);
    const bc = Math.floor((c - oc) / W);
    const br = Math.floor((r - or) / H);
    const key = `${bc},${br}`;
    if (!blocks.has(key)) blocks.set(key, { c: bc * W + oc, r: br * H + or, mask: 0 });
    const B = blocks.get(key);
    B.mask |= 1 << ((r - B.r) * W + (c - B.c));
  }
  const list = [...blocks.values()];
  const full = list.filter((B) => B.mask === (1 << (W * H)) - 1).length;
  const tiny = list.filter((B) => bits(B.mask) < 6).length;
  const score = full * 10 - list.length * 3 - tiny * 6;
  if (!best || score > best.score) best = { score, list, full, tiny };
}
function bits(m) { let n = 0; while (m) { n += m & 1; m >>>= 1; } return n; }

// North to south, then west to east, as they read on the map.
best.list.sort((p, q) => p.r - q.r || p.c - q.c);
const tiles = best.list.reduce((n, B) => n + bits(B.mask), 0);

// Where each tile of the scattered farm (layout 5, 1038 tiles) was, so saves from then keep their crops.
const old5 = ground.layoutField(LAYOUT, F, null).map((p) => `${Math.round((p.x - F.x0) / F.step)},${Math.round((p.z - F.z0) / F.step)}`);
const old5At = new Map(old5.map((k, j) => [k, j]));
const from5 = [];
for (const B of best.list) for (let k = 0; k < W * H; k++) {
  if (!(B.mask & (1 << k))) continue;
  const key = `${B.c + (k % W)},${B.r + Math.floor(k / W)}`;
  from5.push(old5At.has(key) ? old5At.get(key) : -1);
}

const out = `// Made by tools/fields.mjs (don't edit by hand): the farm's fields, layout 7.
// Each field: [c, r, mask]. Its corner square, and which of its ${W} x ${H} squares are tiles
// (bit row * ${W} + col). ${best.list.length} fields, ${best.full} of them full, ${tiles} tiles.
export const FIELD_BLOCKS = ${JSON.stringify(best.list.map((B) => [B.c, B.r, B.mask]))};
// For each tile, the tile of the scattered farm (layout 5) on the same square, or -1.
export const FROM_LAYOUT_5 = ${JSON.stringify(from5)};
`;
fs.writeFileSync(new URL('farmland-data.js', G), out);
console.log(`${best.list.length} fields (${best.full} full, ${best.tiny} under 6 tiles), ${tiles} tiles; ${from5.filter((j) => j >= 0).length} on old tiles`);
