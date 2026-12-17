// The farm's paddocks (Will, Dec 17: "a few big paddocks", laid out like a real farm, and "the user
// can have the option of segmenting the fields into shorter segments"). Pure data, no 3D, so the save
// logic and the tests can use it in Node.
//
// The ground is laid out in squares of GRID.step m (GRID.x0, GRID.z0 is square 0,0; +x is east, +z
// is south, towards the cameras). Every square of a paddock is a tile, and the farm lanes
// (world/lanes.js) run between the paddocks. tools/fields.mjs works out the squares (ground.js
// plantable) and writes them to farmland-data.js.
//
// A field is what you plant and harvest in one go: a whole paddock, or one section of it when the
// paddock is cut into 2, 3, 4 or 6 (the save's splits). The tiles never move; only which field each
// one belongs to changes, so cutting a paddock or joining it back up loses nothing.
import { PADDOCK_DATA } from './farmland-data.js';
import { FIELD_BLOCKS_7, FROM_LAYOUT_5 } from './farmland-7.js';

export { FROM_LAYOUT_5 };
export const GRID = { x0: 10.4, z0: -2.6, step: 1.25, size: 1.2 };
// The ways a paddock can be cut.
export const SPLITS = [1, 2, 3, 4, 6];

// One entry per paddock: its name, its first tile number, how many tiles, and the squares it spans.
export const PADDOCKS = [];
// Every tile, in order (paddock by paddock, north to south, west to east): its paddock, its square on
// the ground and where its centre is in the world.
export const FIELD_POS = [];
PADDOCK_DATA.forEach(([name, rows], p) => {
  const start = FIELD_POS.length;
  let c0 = Infinity, c1 = -Infinity, r0 = Infinity, r1 = -Infinity;
  for (const [r, a, b] of rows) {
    for (let c = a; c <= b; c++) FIELD_POS.push({ p, c, r, x: GRID.x0 + c * GRID.step, z: GRID.z0 + r * GRID.step });
    c0 = Math.min(c0, a); c1 = Math.max(c1, b); r0 = Math.min(r0, r); r1 = Math.max(r1, r);
  }
  PADDOCKS.push({ p, name, short: name.replace(' Paddock', ''), start, n: FIELD_POS.length - start, c0, c1, r0, r1 });
});
export const FIELD_COUNT = FIELD_POS.length;

export function paddockOf(i) {
  return FIELD_POS[i] ? FIELD_POS[i].p : -1;
}
export function paddockTiles(p) {
  const P = PADDOCKS[p];
  return P ? Array.from({ length: P.n }, (_, k) => P.start + k) : [];
}

// Splits tiles into k groups along whole columns (or rows), as even in size as they can be.
function cutAlong(tiles, key, k) {
  const vals = [...new Set(tiles.map(key))].sort((a, b) => a - b);
  k = Math.max(1, Math.min(k, vals.length));
  const count = new Map();
  for (const i of tiles) count.set(key(i), (count.get(key(i)) || 0) + 1);
  const groupOf = new Map();
  let cum = 0;
  let g = 0;
  vals.forEach((v, idx) => {
    const n = count.get(v);
    // Move on to the next group when this line would take the group further past its share than
    // stopping short would leave it, keeping enough lines for the groups still to come.
    const target = (tiles.length * (g + 1)) / k;
    if (g < k - 1 && cum > 0 && cum + n - target > target - cum && vals.length - idx >= k - g - 1) g++;
    groupOf.set(v, g);
    cum += n;
  });
  const out = Array.from({ length: k }, () => []);
  for (const i of tiles) out[groupOf.get(key(i))].push(i);
  return out.filter((x) => x.length);
}
// Paddock p cut into n sections: a list of tile lists, in reading order (north to south, then west
// to east). Halves and thirds cut across the paddock's long side; quarters and sixths make a grid.
export function sections(p, n) {
  const P = PADDOCKS[p];
  const tiles = paddockTiles(p);
  if (!P || n <= 1) return [tiles];
  const wide = P.c1 - P.c0 >= P.r1 - P.r0;
  const [along, across] = n === 4 ? [2, 2] : n === 6 ? [3, 2] : [n, 1];
  const colKey = (i) => FIELD_POS[i].c;
  const rowKey = (i) => FIELD_POS[i].r;
  const out = [];
  cutAlong(tiles, wide ? colKey : rowKey, along).forEach((band, a) => {
    cutAlong(band, wide ? rowKey : colKey, across).forEach((part, b) => out.push({ part, row: wide ? b : a, col: wide ? a : b }));
  });
  out.sort((x, y) => x.row - y.row || x.col - y.col);
  return out.map((o) => o.part);
}

// The fields as the paddocks are cut now: { f, p, s, of, name, short, tiles }. setSplits rebuilds
// them from a save's splits ({ paddock: n }); FIELDS is read live by everything that imports it.
export let FIELDS = [];
let FIELD_OF = new Int32Array(FIELD_COUNT);
let splitsNow = '';
export function cleanSplits(splits) {
  const out = {};
  if (splits && typeof splits === 'object') {
    for (const [k, v] of Object.entries(splits)) {
      const p = Number(k);
      if (PADDOCKS[p] && SPLITS.includes(v) && v > 1) out[p] = v;
    }
  }
  return out;
}
export function splitKey(splits) {
  return PADDOCKS.map((P) => (cleanSplits(splits)[P.p] || 1)).join('');
}
export function setSplits(splits) {
  const clean = cleanSplits(splits);
  const key = splitKey(clean);
  if (key === splitsNow && FIELDS.length) return FIELDS;
  splitsNow = key;
  const list = [];
  for (const P of PADDOCKS) {
    const n = clean[P.p] || 1;
    const parts = sections(P.p, n);
    parts.forEach((tiles, s) => {
      list.push({ f: list.length, p: P.p, s, of: parts.length, name: parts.length > 1 ? `${P.name} ${s + 1}` : P.name, short: parts.length > 1 ? `${P.short} ${s + 1}` : P.short, tiles });
    });
  }
  FIELDS = list;
  FIELD_OF = new Int32Array(FIELD_COUNT);
  for (const F of FIELDS) for (const i of F.tiles) FIELD_OF[i] = F.f;
  return FIELDS;
}
setSplits({});
// The fields of paddock p, as cut now.
export function fieldsOf(p) {
  return FIELDS.filter((F) => F.p === p);
}

export function fieldOf(i) {
  return i >= 0 && i < FIELD_COUNT ? FIELD_OF[i] : -1;
}
export function tilesOf(f) {
  return FIELDS[f] ? FIELDS[f].tiles : [];
}
// The tile on a square of the grid, or under a point on the ground, or -1.
const AT = new Map(FIELD_POS.map((q, i) => [`${q.c},${q.r}`, i]));
export function tileAtSquare(c, r) {
  const i = AT.get(`${c},${r}`);
  return i == null ? -1 : i;
}
export function tileAtPoint(x, z) {
  return tileAtSquare(Math.round((x - GRID.x0) / GRID.step), Math.round((z - GRID.z0) / GRID.step));
}
// The squares a set of tiles spans: first and last column and row.
export function spanOf(tiles) {
  let c0 = Infinity, c1 = -Infinity, r0 = Infinity, r1 = -Infinity;
  for (const i of tiles) {
    const q = FIELD_POS[i];
    c0 = Math.min(c0, q.c); c1 = Math.max(c1, q.c); r0 = Math.min(r0, q.r); r1 = Math.max(r1, q.r);
  }
  return { c0, c1, r0, r1 };
}
// A field's middle and its size in metres, for the 3D view; the middle sits on one of its tiles,
// so a tag or a glide never lands on a lane or out past the rim.
export function fieldBox(f) {
  const F = FIELDS[f];
  if (!F) return { x: 0, z: 0, w: 1, d: 1 };
  const S = spanOf(F.tiles);
  let x = 0;
  let z = 0;
  for (const i of F.tiles) { x += FIELD_POS[i].x; z += FIELD_POS[i].z; }
  x /= F.tiles.length;
  z /= F.tiles.length;
  let best = F.tiles[0];
  for (const i of F.tiles) if (Math.hypot(FIELD_POS[i].x - x, FIELD_POS[i].z - z) < Math.hypot(FIELD_POS[best].x - x, FIELD_POS[best].z - z)) best = i;
  return {
    x: FIELD_POS[best].x,
    z: FIELD_POS[best].z,
    w: (S.c1 - S.c0 + 1) * GRID.step,
    d: (S.r1 - S.r0 + 1) * GRID.step,
    cx: GRID.x0 + ((S.c0 + S.c1) / 2) * GRID.step,
    cz: GRID.z0 + ((S.r0 + S.r1) / 2) * GRID.step,
  };
}

// Older layouts, so saves from then keep their crops on the same squares.
// Layout 6 (a few hours on Dec 17): seventeen full 5 x 4 fields with these corners, tile f * 20 + row * 5 + col.
export const LAYOUT_6_CORNERS = [[-2, 2], [-20, 2], [-20, -3], [-26, 2], [-26, -3], [10, 2], [10, -3], [-26, -8], [10, -8], [-26, -13], [10, -13], [-26, -18], [-2, -23], [-8, -28], [-14, -28], [-2, -28], [-14, 12]];
export function layout6Square(j) {
  const [c, r] = LAYOUT_6_CORNERS[Math.floor(j / 20)] || [NaN, NaN];
  const k = j % 20;
  return [c + (k % 5), r + Math.floor(k / 5)];
}
// Layout 7 (later on Dec 17): 85 fields of up to 5 x 4 tiles, edge to edge (farmland-7.js).
const SQUARES_7 = [];
for (const [c, r, mask] of FIELD_BLOCKS_7) {
  for (let k = 0; k < 20; k++) if (mask & (1 << k)) SQUARES_7.push([c + (k % 5), r + Math.floor(k / 5)]);
}
export const LAYOUT_7_COUNT = SQUARES_7.length;
export function layout7Square(j) {
  return SQUARES_7[j] || [NaN, NaN];
}
