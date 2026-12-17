// The farm's fields: the whole green cut into even paddocks, every tile of them yours to plant
// (Will, Dec 17: "evened out", "everything can be modified", planted and harvested in big batches,
// then "the entire thing chock a block full of grass and ready to be planted on").
// Pure data, no 3D, so the save logic and the tests can use it in Node.
//
// The ground is laid out in squares of {GRID.step} m (GRID.x0, GRID.z0 is square 0,0; +x is east,
// +z is south, towards the cameras). One grid of blocks FIELD_W squares across by FIELD_H deep cuts
// the green into fields that sit edge to edge. A field is every plantable square of its block, so
// those against the rim, the house, the yard or the road are a little smaller. tools/fields.mjs works
// out which squares those are (ground.js plantable) and writes them to farmland-data.js.
import { FIELD_BLOCKS, FROM_LAYOUT_5 } from './farmland-data.js';

export { FROM_LAYOUT_5 };
export const GRID = { x0: 10.4, z0: -2.6, step: 1.25, size: 1.2 };
export const FIELD_W = 5;
export const FIELD_H = 4;
// The most tiles a field can have.
export const PER_FIELD = FIELD_W * FIELD_H;

// One entry per field: its name, its corner square, which squares of its block it has (bit
// row * FIELD_W + col), its first tile number and how many tiles it has.
export const FIELDS = [];
// Every tile, in order: its field, its column and row in the field's block (row 0 is the north side),
// its square on the ground and where its centre is in the world.
export const FIELD_POS = [];
FIELD_BLOCKS.forEach(([c, r, mask], f) => {
  const start = FIELD_POS.length;
  for (let k = 0; k < PER_FIELD; k++) {
    if (!(mask & (1 << k))) continue;
    const col = k % FIELD_W;
    const row = Math.floor(k / FIELD_W);
    FIELD_POS.push({ f, col, row, c: c + col, r: r + row, x: GRID.x0 + (c + col) * GRID.step, z: GRID.z0 + (r + row) * GRID.step });
  }
  FIELDS.push({ f, name: `Field ${f + 1}`, c, r, mask, start, n: FIELD_POS.length - start });
});
export const FIELD_COUNT = FIELD_POS.length;

export function fieldOf(i) {
  return FIELD_POS[i] ? FIELD_POS[i].f : -1;
}
export function tilesOf(f) {
  const F = FIELDS[f];
  return Array.from({ length: F.n }, (_, k) => F.start + k);
}
export function rowOf(f, row) {
  return tilesOf(f).filter((i) => FIELD_POS[i].row === row);
}
// The tile in field f at column col, row row of its block, or -1 if that square isn't farmed.
const IN = new Map(FIELD_POS.map((q, i) => [`${q.f}:${q.col},${q.row}`, i]));
export function tileIn(f, col, row) {
  const i = IN.get(`${f}:${col},${row}`);
  return i == null ? -1 : i;
}
// The tile under a point on the ground, or -1.
const AT = new Map(FIELD_POS.map((q, i) => [`${q.c},${q.r}`, i]));
export function tileAtSquare(c, r) {
  const i = AT.get(`${c},${r}`);
  return i == null ? -1 : i;
}
export function tileAtPoint(x, z) {
  return tileAtSquare(Math.round((x - GRID.x0) / GRID.step), Math.round((z - GRID.z0) / GRID.step));
}
// A field's block: its middle and its size in metres, for the 3D view.
export function fieldBox(f) {
  const F = FIELDS[f];
  return {
    x: GRID.x0 + (F.c + (FIELD_W - 1) / 2) * GRID.step,
    z: GRID.z0 + (F.r + (FIELD_H - 1) / 2) * GRID.step,
    w: FIELD_W * GRID.step,
    d: FIELD_H * GRID.step,
  };
}

// The even fields as they were for a few hours on Dec 17 (layout 6, preview only): seventeen full
// 5 x 4 fields with these corners, tile f * 20 + row * 5 + col. Saves from then keep their crops.
export const LAYOUT_6_CORNERS = [[-2, 2], [-20, 2], [-20, -3], [-26, 2], [-26, -3], [10, 2], [10, -3], [-26, -8], [10, -8], [-26, -13], [10, -13], [-26, -18], [-2, -23], [-8, -28], [-14, -28], [-2, -28], [-14, 12]];
export function layout6Square(j) {
  const [c, r] = LAYOUT_6_CORNERS[Math.floor(j / PER_FIELD)] || [NaN, NaN];
  const k = j % PER_FIELD;
  return [c + (k % FIELD_W), r + Math.floor(k / FIELD_W)];
}
