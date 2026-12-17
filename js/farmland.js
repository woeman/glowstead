// The farm's fields: an even grid of paddocks, every tile of them yours to plant (Will, Dec 17:
// "evened out", "everything can be modified", planted and harvested in big batches).
// Pure data, no 3D, so the save logic and the tests can use it in Node.
//
// The ground is laid out in squares of {GRID.step} m (GRID.x0, GRID.z0 is square 0,0; +x is east,
// +z is south, towards the cameras). Each field is FIELD_W squares across by FIELD_H deep, and the
// fields sit on one grid with a one-square path between them, so they line up across the whole farm.
// Each field's corner square is [c, r]; nearest the garden beds first.

export const GRID = { x0: 10.4, z0: -2.6, step: 1.25, size: 1.2 };
export const FIELD_W = 5;
export const FIELD_H = 4;
export const PER_FIELD = FIELD_W * FIELD_H;
export const FIELD_CORNERS = [[-2, 2], [-20, 2], [-20, -3], [-26, 2], [-26, -3], [10, 2], [10, -3], [-26, -8], [10, -8], [-26, -13], [10, -13], [-26, -18], [-2, -23], [-8, -28], [-14, -28], [-2, -28], [-14, 12]];

// One entry per field: its name, its corner square and the first tile number.
export const FIELDS = FIELD_CORNERS.map(([c, r], f) => ({ f, name: `Field ${f + 1}`, c, r, start: f * PER_FIELD }));
export const FIELD_COUNT = FIELDS.length * PER_FIELD;

// Every tile, in order: its field, its column and row in the field (row 0 is the north side),
// its square on the ground and where its centre is in the world.
export const FIELD_POS = FIELDS.flatMap((F) => Array.from({ length: PER_FIELD }, (_, k) => {
  const col = k % FIELD_W;
  const row = Math.floor(k / FIELD_W);
  const c = F.c + col;
  const r = F.r + row;
  return { f: F.f, col, row, c, r, x: GRID.x0 + c * GRID.step, z: GRID.z0 + r * GRID.step };
}));

export function fieldOf(i) {
  return Math.floor(i / PER_FIELD);
}
export function tilesOf(f) {
  return Array.from({ length: PER_FIELD }, (_, k) => f * PER_FIELD + k);
}
export function rowOf(f, row) {
  return Array.from({ length: FIELD_W }, (_, k) => f * PER_FIELD + row * FIELD_W + k);
}
// The tile under a point on the ground, or -1.
const AT = new Map(FIELD_POS.map((q, i) => [`${q.c},${q.r}`, i]));
export function tileAtPoint(x, z) {
  const c = Math.round((x - GRID.x0) / GRID.step);
  const r = Math.round((z - GRID.z0) / GRID.step);
  const i = AT.get(`${c},${r}`);
  return i == null ? -1 : i;
}
// A field's middle and its size in metres, for the 3D view.
export function fieldBox(f) {
  const F = FIELDS[f];
  return {
    x: GRID.x0 + (F.c + (FIELD_W - 1) / 2) * GRID.step,
    z: GRID.z0 + (F.r + (FIELD_H - 1) / 2) * GRID.step,
    w: FIELD_W * GRID.step,
    d: FIELD_H * GRID.step,
  };
}

// Where each tile of these fields was in the farm before (tile layout 5: 1038 tiles scattered over the
// green). Every field square was a tile then, so a save keeps whatever grew on it, on the same spot.
export const FROM_LAYOUT_5 = [
  14, 99, 48, 63, 75, 16, 33, 50, 64, 76, 19, 36, 55, 70, 78, 30, 44, 59, 71, 79,
  229, 197, 172, 159, 147, 230, 199, 173, 160, 148, 234, 202, 177, 162, 151, 240, 206, 183, 164, 153,
  315, 278, 245, 216, 194, 285, 249, 217, 191, 171, 258, 227, 196, 176, 163, 242, 210, 184, 166, 154,
  456, 422, 389, 351, 305, 457, 425, 390, 353, 309, 461, 428, 392, 357, 314, 464, 433, 400, 364, 322,
  515, 478, 448, 418, 385, 492, 460, 429, 397, 363, 477, 445, 415, 378, 344, 466, 434, 402, 367, 327,
  370, 403, 435, 470, 509, 372, 404, 436, 472, 510, 375, 407, 441, 476, 514, 379, 416, 447, 481, 519,
  430, 462, 493, 525, 562, 410, 442, 474, 508, 542, 393, 427, 459, 495, 530, 380, 417, 449, 484, 523,
  638, 614, 591, 570, 541, 609, 586, 561, 534, 506, 585, 557, 526, 501, 468, 560, 528, 499, 465, 437,
  578, 603, 627, 647, 669, 544, 572, 598, 620, 644, 513, 539, 571, 596, 621, 480, 512, 540, 573, 601,
  768, 757, 742, 731, 719, 748, 733, 716, 698, 682, 721, 702, 683, 664, 648, 694, 671, 654, 631, 615,
  737, 750, 762, 774, 782, 707, 725, 739, 753, 764, 675, 693, 712, 729, 743, 642, 661, 679, 699, 722,
  849, 843, 835, 830, 825, 833, 828, 821, 815, 809, 817, 812, 805, 798, 791, 803, 795, 787, 778, 770,
  889, 891, 893, 897, 899, 863, 867, 869, 871, 874, 839, 841, 844, 845, 848, 822, 824, 826, 829, 831,
  1010, 1008, 1009, 1011, 1013, 986, 984, 985, 987, 989, 960, 958, 959, 962, 964, 934, 932, 933, 935, 937,
  1022, 1020, 1018, 1016, 1014, 1000, 998, 995, 993, 991, 975, 973, 970, 968, 965, 949, 946, 943, 941, 938,
  1017, 1019, 1021, 1023, 1025, 994, 997, 999, 1001, 1003, 969, 971, 974, 976, 979, 942, 945, 948, 950, 953,
  219, 205, 190, 182, 174, 255, 237, 220, 208, 201, 297, 274, 256, 246, 236, 341, 320, 302, 289, 276,
];
