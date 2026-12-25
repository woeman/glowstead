// The land: red dirt plains, the healed green paddock, rocks, grass that moves in the wind,
// spinifex and saltbush, dead gums and far-off mesas.
import * as THREE from 'three';
import { dress, loadPhoto, cardsFor } from './phototex.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, contactShadow, canvasTex, thinned } from './util.js';
import { SCENERY } from './quality.js';
import { laneGap } from './lanes.js';

// The garden beds' patch of dug ground, which stays clear of grass and field tiles.
export const BEDS_BOX = { x0: -1.9, x1: 5.9, z0: -2.1, z1: 2.1 };
// The house in its own frame: lx along the front, lz out through the front door (+z).
function houseLocal(x, z, house) {
  const dx = x - house.x;
  const dz = z - house.z;
  const c = Math.cos(house.ry || 0);
  const s = Math.sin(house.ry || 0);
  return [dx * c - dz * s, dx * s + dz * c];
}

// Areas to keep clear of plants (Mabel, the house itself, the tank, the yard path).
// Grass grows right up to the house on every side now, so only its walls and porches are kept clear.
// Where the town, the decorations and the forest will stand: rocks and scrub keep off, grass doesn't mind.
export function inTown(x, z, layout) {
  return (layout.keepOff || []).some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r);
}
export function isClear(x, z, layout) {
  const { mabel, house, tank } = layout;
  // (The garden beds are gone: grass grows where they stood.)
  if (Math.hypot(x - mabel.x, z - mabel.z) < 1.9) return false;
  const [lx, lz] = houseLocal(x, z, house);
  if (lx > -5.6 && lx < 5.6 && lz > -6.1 && lz < 6.2) return false;
  // The flagstone path from the front gate to the verandah steps.
  if (Math.abs(lx) < 0.6 && lz > 5.5 && lz < 8.2) return false;
  if (Math.hypot(x - tank.x, z - tank.z) < 1.6) return false;
  if (pondAt(x, z) < 0.9) return false;
  // The farm lanes.
  if (laneGap(x, z) < 0.3) return false;
  // The farmed tiles grow their own grass or crops, so keep the scattered grass off them.
  if (layout.field && inField(x, z, layout.field, 0.2)) return false;
  // The back yard: keep the lane through it and its outdoor rooms clear.
  if (layout.yard) {
    const P = layout.yard.path;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i];
      const bx = P[i + 1][0] - ax;
      const bz = P[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 0.9) return false;
    }
    const RH = layout.roadhouse;
    for (const [cx, cz, r] of layout.yard.spots) {
      // The roadhouse keeps only its own footprint and front apron bare, so lawn grows right round it
      // (Will, Dec 17: the bare patch beside the Galah).
      if (RH && cx === RH.x && cz === RH.z) continue;
      if (Math.hypot(x - cx, z - cz) < r) return false;
    }
    if (RH) {
      const dx = x - RH.x;
      const dz = z - RH.z;
      const lx = dx * Math.cos(RH.ry) - dz * Math.sin(RH.ry);
      const lz = dx * Math.sin(RH.ry) + dz * Math.cos(RH.ry);
      if (Math.abs(lx) < RH.len / 2 + RH.rad + 0.5 && lz > -RH.rad - 0.6 && lz < RH.rad + 3.4) return false;
      // The old fuel canopy beside it, now a shady slab with tables (Will, Dec 17).
      if (lx > RH.len / 2 + 1.2 && lx < RH.len / 2 + 6.4 && lz > RH.rad - 0.4 && lz < RH.rad + 3.2) return false;
    }
  }
  return true;
}

// Where the farm's tiles may go: every square of the grid that is on the green and clear of the house,
// the beds, the yard, the tracks, the road and the ponds. The fields (farmland.js) are laid on these
// squares (tests/layout.test.mjs checks it). Before Dec 17 the tiles themselves were laid out here,
// spreading outwards from the garden beds, so the first tiles you own are the ones by the house and
// the farm grows out across the open ground from there. Nothing fenced: tiles you haven't taken on
// yet are just grass.
export function layoutField(layout, F, count) {
  const out = [];
  const keep = [
    [layout.mabel.x, layout.mabel.z, 2.3], [layout.tank.x, layout.tank.z, 2.0],
    [layout.farmer.x, layout.farmer.z, 0.9], [layout.dog.x, layout.dog.z, 0.8],
    [layout.sign.x, layout.sign.z, 0.8], [layout.pole.x, layout.pole.z, 1.2],
    [layout.clothesline.x, layout.clothesline.z, 2.6],
    ...layout.tyres.map(([x, z]) => [x, z, 0.85]), ...layout.drums.map(([x, z]) => [x, z, 0.75]),
    ...layout.crates.map(([x, z]) => [x, z, 0.8]),
  ];
  // The patch round the beds picks its tiles as it did in layout 3 (see LAYOUT.nearKeep in scene3d.js).
  const nearKeep = layout.nearKeep || keep;
  const hits = (list, x, z) => list.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + F.step / 2 * 0.6);
  // Ground round the beds that has been freed up since then: it takes the place of any tile there
  // that something now stands on, and the rest joins the wider farm.
  const spare = [];
  // Out on the wider green: everything that stands on the ground (sheds, gums, old machinery).
  const wide = keep.concat(layout.clearings || []);
  const onRoad = (x, z) => {
    const P = layout.road || [];
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i];
      const bx = P[i + 1][0] - ax;
      const bz = P[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      // The road itself (its poles are in the clearings).
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 3.4) return true;
    }
    return false;
  };
  // Round the back and the ends of the Galah Roadhouse the ground is planted right up to it now
  // (Will, Dec 12: the bare patch beside it, filled with wheat in the finished farm). The front,
  // with its door, sign and bowsers, stays open.
  const R = layout.roadhouse;
  const byRoadhouse = (x, z) => {
    if (!R) return false;
    const dx = x - R.x;
    const dz = z - R.z;
    if (Math.hypot(dx, dz) > 10) return false;
    const c = Math.cos(R.ry);
    const s = Math.sin(R.ry);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    return lz < 0.5 && Math.hypot(Math.max(Math.abs(lx) - R.len / 2, 0), lz) - R.rad > 1.3;
  };
  const notRoadhouse = (list) => list.filter(([kx, kz]) => !(R && kx === R.x && kz === R.z));
  const wideNoR = notRoadhouse(wide);
  const spotsNoR = notRoadhouse(layout.yard.spots);
  const cands = [];
  const h = F.step / 2;
  for (let gx = -40; gx <= 40; gx++) for (let gz = -40; gz <= 40; gz++) {
    const x = F.x0 + gx * F.step;
    const z = F.z0 + gz * F.step;
    // The first tiles (the ones saves from before Dec 12 evening know) are the patch round the beds,
    // in front of the creek; every tile after them reaches out over the whole green, both sides of
    // the creek. Will, Dec 12: the entire map grassy and plantable.
    const near = Math.min(Math.hypot((x - HEAL.x) / HEAL.rx, (z - HEAL.z) / HEAL.rz), Math.hypot((x - HEAL2.x) / HEAL2.rx, (z - HEAL2.z) / HEAL2.rz)) <= HEAL_CORE && z <= 8;
    if (!near && greenAt(x, z) > GREEN_CORE) continue;
    if (Math.abs(z - 10 - Math.sin(x * 0.12) * 2.5) < 2.6) continue;
    const B = BEDS_BOX;
    if (x + h > B.x0 - 0.15 && x - h < B.x1 + 0.15 && z + h > B.z0 - 0.15 && z - h < B.z1 + 0.15) continue;
    const [lx, lz] = houseLocal(x, z, layout.house);
    if (lx > -6.4 && lx < 6.4 && lz > -6.8 && lz < 8.6) continue;
    let gone = false;
    let spareSpot = false;
    if (near) {
      const was = hits(nearKeep, x, z);
      const now = hits(keep, x, z);
      if (was && (now || hits(wide, x, z))) continue;
      if (was) { spareSpot = true; } else gone = now;
    } else if (hits(byRoadhouse(x, z) ? wideNoR : wide, x, z)) continue;
    if (pondAt(x, z) < 1.3) continue;
    // Nothing planted on the walking tracks (Will, Dec 12).
    if (laneGap(x, z) < 0.55) continue;
    // The front path came later: a tile round the beds that it crosses moves to freed-up ground.
    if (!near && onRoad(x, z)) continue;
    let onPath = false;
    const P = layout.yard.path;
    for (let i = 0; i < P.length - 1 && !onPath; i++) {
      const [ax, az] = P[i];
      const bx = P[i + 1][0] - ax;
      const bz = P[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 1.45) onPath = true;
    }
    if (onPath || (byRoadhouse(x, z) ? spotsNoR : layout.yard.spots).some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.8)) continue;
    // Nearest the beds first; the open ground in front of the cameras a little ahead of the far side.
    const d = Math.hypot((x - 2) * 0.9, (z - 0.2) * (z < -2 ? 1.35 : 1));
    if (spareSpot) spare.push({ x, z, d, near: false });
    else cands.push({ x, z, d, near, gone });
  }
  // The patch round the beds keeps its order, so tiles in older saves stay where they were.
  cands.sort((a, b) => (a.near === b.near ? a.d - b.d : a.near ? -1 : 1));
  // A tile there that something now stands on moves to the nearest freed-up ground; any freed-up
  // ground left over joins the wider farm.
  spare.sort((a, b) => a.d - b.d);
  for (const c of cands) {
    if (!c.gone) continue;
    let best = -1;
    for (let k = 0; k < spare.length; k++) if (best < 0 || Math.hypot(spare[k].x - c.x, spare[k].z - c.z) < Math.hypot(spare[best].x - c.x, spare[best].z - c.z)) best = k;
    if (best < 0) continue;
    const [sp] = spare.splice(best, 1);
    c.x = sp.x;
    c.z = sp.z;
    c.gone = false;
  }
  for (let k = cands.length - 1; k >= 0; k--) if (cands[k].gone) cands.splice(k, 1);
  const wideStart = cands.findIndex((c) => !c.near);
  cands.splice(wideStart < 0 ? cands.length : wideStart, 0, ...spare);
  cands.sort((a, b) => (a.near === b.near ? (a.near ? 0 : a.d - b.d) : a.near ? -1 : 1));
  const n = count == null ? cands.length : count;
  for (let i = 0; i < n && i < cands.length; i++) out.push({ x: cands[i].x, z: cands[i].z });
  out.near = Math.min(out.length, cands.filter((q) => q.near).length);
  return out;
}

// Whether a square of the farm's grid (centre x, z, side F.step) can be planted (layout 7, Will,
// Dec 17: "the entire thing chock a block full of grass and ready to be planted on"). Everything on
// the green counts except where something stands or people walk: the house and its front garden,
// the garden beds, Mabel, the tank and the clutter by them, the yard path and its outdoor rooms,
// the walking tracks, the road, the ponds, the roadhouse's front and whatever stands round the rim.
// The fields (farmland.js) are packed onto these squares; tests/layout.test.mjs checks them.
export function plantable(x, z, layout, F = layout.field) {
  const h = F.step / 2;
  if (greenAt(x, z) > GREEN_CORE) return false;
  const B = BEDS_BOX;
  if (x + h > B.x0 - 0.15 && x - h < B.x1 + 0.15 && z + h > B.z0 - 0.15 && z - h < B.z1 + 0.15) return false;
  const [lx, lz] = houseLocal(x, z, layout.house);
  if (lx > -6.4 && lx < 6.4 && lz > -6.8 && lz < 8.6) return false;
  const keep = [
    [layout.mabel.x, layout.mabel.z, 2.3], [layout.tank.x, layout.tank.z, 2.0],
    [layout.farmer.x, layout.farmer.z, 0.9], [layout.dog.x, layout.dog.z, 0.8],
    [layout.sign.x, layout.sign.z, 0.8], [layout.pole.x, layout.pole.z, 1.2],
    [layout.clothesline.x, layout.clothesline.z, 2.6],
    ...layout.tyres.map(([tx, tz]) => [tx, tz, 0.85]), ...layout.drums.map(([tx, tz]) => [tx, tz, 0.75]),
    ...layout.crates.map(([tx, tz]) => [tx, tz, 0.8]),
  ];
  const things = keep.concat(layout.clearings || []);
  if (things.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + h * 0.6)) return false;
  if (pondAt(x, z) < 1.3) return false;
  // The lanes, and the road out to the Galah.
  if (laneGap(x, z) < 0.55) return false;
  const P = layout.road || [];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i];
    const bx = P[i + 1][0] - ax;
    const bz = P[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 3.4) return false;
  }
  if (layout.yard.spots.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.8)) return false;
  // The homestead's own yard (the house, the beds, Mabel, the pond, the fire pit and the pergola)
  // is lawn and garden, not paddock.
  const Y = layout.homeYard;
  if (Y && x > Y.x0 && x < Y.x1 && z > Y.z0 && z < Y.z1) return false;
  return true;
}

// The farm's tiles: the centre of tile i, and whether a point is on a tile.
export function fieldSpot(i, F) {
  return F.spots[i];
}
export function inField(x, z, F, pad = 0) {
  if (!F.spots) return false;
  if (!F.cells) {
    F.cells = new Set(F.spots.map((p) => Math.round((p.x - F.x0) / F.step) * 1000 + Math.round((p.z - F.z0) / F.step)));
  }
  const gx = Math.round((x - F.x0) / F.step);
  const gz = Math.round((z - F.z0) / F.step);
  const h = F.size / 2 + pad;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    if (!F.cells.has((gx + a) * 1000 + gz + b)) continue;
    if (Math.abs(x - (F.x0 + (gx + a) * F.step)) < h && Math.abs(z - (F.z0 + (gz + b) * F.step)) < h) return true;
  }
  return false;
}

// How healed the land is here, 0 (dead) to 1 (lush), with a ragged edge.
// The green reaches well past the fence now, out over the open ground, so there's room to grow.
export const HEAL = { x: 4, z: -0.2, rx: 17, rz: 10 };
// A second stretch of green round the homestead and its back yard, so the house sits on lawn.
export const HEAL2 = { x: 9, z: -13, rx: 14, rz: 10 };
// The farmable ground (layoutField) reaches out to HEAL_CORE, and the grass is full and green a
// little past that, so no tile sits on the dry edge.
export const HEAL_CORE = 0.8;
// The whole map, out to where the dunes start (Will, Dec 12): grass all over, and every bit of it
// can be planted out to GREEN_CORE. The red plain only shows past its ragged rim.
export const GREEN = { x: 2, z: -8, rx: 36, rz: 30 };
// A second oval laid over the back of it, so the green reaches further out the back, past the road
// poles, while the front and sides stay where they were (Will, Dec 12: more of it plantable).
export const GREEN_BACK = { x: 2, z: -13, rx: 34, rz: 31 };
export const GREEN_CORE = 0.86;
// The gums: [x, z, size, seed, alive]. They stood about the green; now they ring its edge, so the
// whole green can be planted (Will, Dec 12).
export const GUMS = [
  [31.8, -33.9, 1.25, 11, true], [38.6, 1.2, 1.05, 12, false], [-25.5, -36.2, 1.5, 13, false],
  [21.5, -41.8, 1.4, 14, true], [8.8, -46.1, 1.2, 16, false],
];
const ovalAt = (o, x, z) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz);
export function greenAt(x, z) {
  return Math.min(ovalAt(GREEN, x, z), ovalAt(GREEN_BACK, x, z));
}
// A point on the rim of the green at angle a, d of the way out (d near GREEN_CORE and beyond):
// whichever oval reaches further that way.
export function greenRim(a, d) {
  const p = (o) => [o.x + Math.cos(a) * o.rx * d, o.z + Math.sin(a) * o.rz * d];
  const [p1, p2] = [p(GREEN), p(GREEN_BACK)];
  return greenAt(p1[0], p1[1]) >= greenAt(p2[0], p2[1]) ? p1 : p2;
}
export function healedAt(x, z) {
  const d = Math.min(greenAt(x, z), Math.hypot((x - HEAL.x) / HEAL.rx, (z - HEAL.z) / HEAL.rz), Math.hypot((x - HEAL2.x) / HEAL2.rx, (z - HEAL2.z) / HEAL2.rz));
  return 1 - Math.min(1, Math.max(0, (d - 0.9 - fbm(x * 0.25, z * 0.25) * 0.08) / 0.3));
}

// Sand dunes out past the farm: long wind-combed ridges with soft crests, growing taller with distance.
export function duneAt(x, z) {
  const d = Math.hypot(x - 1, z);
  let k = Math.min(1, Math.max(0, (d - 45) / 45));
  if (k <= 0) return 0;
  k = k * k * (3 - 2 * k);
  const u = x * 0.8 + z * 0.6 + fbm(x * 0.02, z * 0.02, 2) * 30;
  const ridge = Math.pow(1 - Math.abs(Math.sin(u * 0.085)), 2.2);
  const size = 2.5 + (fbm(x * 0.012 + 4, z * 0.012, 2) * 0.5 + 0.5) * 5;
  return k * ridge * size;
}

// The pond where the windmill used to stand, by the rainwater tank: a shallow bowl of water.
export const POND = { x: 1.0, z: -8.2, rx: 3.7, rz: 2.6 };
// The big pond out the back, past the roadhouse and the house, where the old ruin stood
// (Will, Dec 12: a larger pond at the back, with a dinghy on it).
export const BACK_POND = { x: 21.5, z: -29, rx: 5.8, rz: 4.2 };
export const PONDS = [POND, BACK_POND];
const pondE = (P, x, z) => Math.hypot((x - P.x) / P.rx, (z - P.z) / P.rz);
// How far a point is from the nearest pond's middle (1 is the water's edge).
export function pondAt(x, z) {
  return Math.min(pondE(POND, x, z), pondE(BACK_POND, x, z));
}
// How deep the ground is dug at the ponds: 0.55 m in the middle (0.8 m in the big one), nothing past the rim.
function pondDip(x, z) {
  let dip = 0;
  for (const P of PONDS) {
    const e = pondE(P, x, z);
    if (e >= 1.05) continue;
    const k = Math.min(1, (1.05 - e) / 0.7);
    dip = Math.max(dip, (P === POND ? 0.55 : 0.8) * k * k * (3 - 2 * k));
  }
  return dip;
}
export function heightAt(x, z) {
  return groundAt(x, z) - pondDip(x, z);
}
// The ground before the pond was dug (the water sits just under this at the pond's middle).
function rawGround(x, z) {
  const d = Math.hypot((x - 2) / 18, z / 9);
  // Gentler rises across the green, so tiles out on the wider farm sit flat enough to plant.
  const g = Math.min(1, Math.max(0, (greenAt(x, z) - 0.7) / 0.5));
  const flat = Math.min(1, Math.max(0, (d - 0.9) / 1.5)) * (0.35 + 0.65 * g);
  let y = fbm(x * 0.045, z * 0.045, 4) * 1.6 * flat + fbm(x * 0.4, z * 0.4, 2) * 0.05;
  // (The dry creek across the front is gone: the grass and the fields run straight over, Will, Dec 17.)
  return y + duneAt(x, z);
}
let backLevel = null;
export function groundAt(x, z) {
  const y = rawGround(x, z);
  // The big pond sits in a level hollow, so its water meets the bank all the way round.
  const e = pondE(BACK_POND, x, z);
  if (e >= 1.7) return y;
  if (backLevel == null) backLevel = rawGround(BACK_POND.x, BACK_POND.z);
  const k = Math.min(1, (1.7 - e) / 0.5);
  return y + (backLevel - y) * k * k * (3 - 2 * k);
}

// One clump of grass blades as geometry, coloured from base to tip.
function clumpGeometry(R, blades, hMin, hMax, base, tip, spread = 0.06, width = 0.014) {
  const pos = [];
  const col = [];
  const idx = [];
  const cBase = new THREE.Color(base);
  const cTip = new THREE.Color(tip);
  const c = new THREE.Color();
  for (let b = 0; b < blades; b++) {
    const a = R() * Math.PI * 2;
    const r = R() * spread;
    const x0 = Math.cos(a) * r;
    const z0 = Math.sin(a) * r;
    const h = hMin + R() * (hMax - hMin);
    const lean = 0.25 + R() * 0.55;
    const dirA = a + (R() - 0.5) * 0.8;
    const dx = Math.cos(dirA);
    const dz = Math.sin(dirA);
    const px = -dz;
    const pz = dx;
    const start = pos.length / 3;
    const SEG = 3;
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG;
      const w = width * (1 - t * 0.95);
      const bend = lean * t * t * h;
      const cx = x0 + dx * bend;
      const cz = z0 + dz * bend;
      const cy = h * t * (1 - lean * 0.25 * t);
      pos.push(cx - px * w, cy, cz - pz * w, cx + px * w, cy, cz + pz * w);
      c.copy(cBase).lerp(cTip, Math.pow(t, 0.8));
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    for (let s = 0; s < SEG; s++) {
      const i = start + s * 2;
      idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Point normals up so blades light softly like real grass rather than flat cards.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.95, n.getZ(i) * 0.3);
  return g;
}

// Grass sways with a gentle wind, done on the graphics card so it's cheap.
function windMaterial(params, windU) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, ...params });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windU.uTime;
    sh.uniforms.uWind = windU.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hh = max(position.y, 0.0);
      float gust = sin(uTime * 0.6 + ip.x * 0.08) * 0.5 + 0.5;
      float sway = sin(uTime * 2.1 + ip.x * 0.9 + ip.z * 0.6) * (0.35 + gust * 0.65) * uWind;
      transformed.x += sway * hh * hh * 2.2;
      transformed.z += cos(uTime * 1.7 + ip.z * 0.8) * 0.4 * uWind * hh * hh * 1.4;`,
    );
  };
  return m;
}

// A 1 px mid-grey, for photo slots in a shader before the photo arrives.
let grey = null;
function greyTex() {
  if (!grey) { grey = new THREE.DataTexture(new Uint8Array([107, 107, 107, 255]), 1, 1); grey.needsUpdate = true; }
  return grey;
}
// A seamless photo as a repeating texture (null if it can't load).
function photoTex(name) {
  return loadPhoto(name).then((img) => {
    if (!img) return null;
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
}
// A soft round fade, white in the middle to black at the rim, as an alpha map for ground decals.
function radialFade() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#ddd'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createGround(scene, T, layout) {
  const R = rng(1234);
  // A random point anywhere on the green circle (Will, Dec 17: "a full green circle of grass"), a
  // little past its rim with grow. Before Dec 17 this only picked the two patches round the house and
  // the beds, so open green ground elsewhere (beside the Galah) had no grass and looked bare.
  const GX0 = Math.min(GREEN.x - GREEN.rx, GREEN_BACK.x - GREEN_BACK.rx) - 2;
  const GX1 = Math.max(GREEN.x + GREEN.rx, GREEN_BACK.x + GREEN_BACK.rx) + 2;
  const GZ0 = Math.min(GREEN.z - GREEN.rz, GREEN_BACK.z - GREEN_BACK.rz) - 2;
  const GZ1 = Math.max(GREEN.z + GREEN.rz, GREEN_BACK.z + GREEN_BACK.rz) + 2;
  const onGreen = (grow = 0) => {
    for (let k = 0; k < 40; k++) {
      const x = GX0 + R() * (GX1 - GX0);
      const z = GZ0 + R() * (GZ1 - GZ0);
      if (greenAt(x, z) <= GREEN_CORE + 0.06 + grow * 0.02) return [x, z];
    }
    return [HEAL.x, HEAL.z];
  };
  const windU = { uTime: { value: 0 }, uWind: { value: 1 } };
  // Points spread evenly over the open green (a jittered grid, not pure chance, which leaves bald
  // patches and thick clumps), off the tiles, lanes and buildings, in a shuffled order. step is the
  // gap between points in metres. Will, Dec 17: every patch "very, very grassy".
  const evenGreen = (step) => {
    const pts = [];
    for (let x = GX0; x < GX1; x += step) {
      for (let z = GZ0; z < GZ1; z += step) {
        const px = x + (R() - 0.5) * step * 0.95;
        const pz = z + (R() - 0.5) * step * 0.95;
        if (greenAt(px, pz) <= GREEN_CORE + 0.08 && isClear(px, pz, layout)) pts.push([px, pz]);
      }
    }
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return pts;
  };

  // ---- The ground itself ----
  const geo = new THREE.PlaneGeometry(320, 320, 170, 170);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const cols = [];
  const red = new THREE.Color('#c98a62');
  const redDeep = new THREE.Color('#a8603e');
  const ochre = new THREE.Color('#d6a676');
  const green = new THREE.Color('#729c44');
  const greenDeep = new THREE.Color('#557e32');
  const dryGrass = new THREE.Color('#b09a5e');
  const duneCol = new THREE.Color('#e08a4e');
  const c = new THREE.Color();
  const c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, heightAt(x, z));
    const n1 = fbm(x * 0.06, z * 0.06, 4) * 0.5 + 0.5;
    const n2 = fbm(x * 0.35 + 9, z * 0.35, 3) * 0.5 + 0.5;
    c.copy(red).lerp(redDeep, n1 * 0.7).lerp(ochre, Math.max(0, n2 - 0.55) * 1.2);
    const heal = healedAt(x, z);
    if (heal > 0) {
      c2.copy(green).lerp(greenDeep, n2 * 0.6).lerp(dryGrass, Math.max(0, 0.6 - heal) * 0.9);
      c.lerp(c2, Math.min(1, heal * 1.3));
    }
    // Dune crests catch the light: paler, more orange sand.
    const dune = duneAt(x, z);
    if (dune > 0) c.lerp(duneCol, Math.min(0.75, dune / 6));
    // Fade distant ground towards a hazy dusty tone.
    const far = Math.min(1, Math.hypot(x, z) / 160);
    c.lerp(ochre, far * 0.25);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ map: T.dirt.map, bumpMap: T.dirt.bump, bumpScale: 1.2, vertexColors: true, roughness: 0.96, metalness: 0 });
  // Up close the dirt gets a second, finer layer of detail, and dry patches crack into a claypan,
  // the way it does in the reference pictures. Both are worked out per pixel from world position.
  // Will's claypan and gibber photos, mixed in once they load (a 1 px grey stands in till then).
  const tClay = { value: greyTex() };
  const tGibber = { value: greyTex() };
  const photoOn = { value: 0 };
  Promise.all([photoTex('claypan'), photoTex('gibber')]).then(([a, b]) => { if (a && b) { tClay.value = a; tGibber.value = b; photoOn.value = 1; } });
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.tCracks = { value: T.cracks };
    sh.uniforms.tClay = tClay;
    sh.uniforms.tGibber = tGibber;
    sh.uniforms.photoOn = photoOn;
    sh.vertexShader = 'varying vec2 vWXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform sampler2D tCracks; uniform sampler2D tClay; uniform sampler2D tGibber; uniform float photoOn; varying vec2 vWXZ;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 fine = texture2D(map, vWXZ * 0.42).rgb;
      diffuseColor.rgb *= mix(vec3(1.0), fine * 1.12, 0.55);
      vec4 ck = texture2D(tCracks, vWXZ * 0.16);
      float patchy = smoothstep(0.52, 0.7, texture2D(tCracks, vWXZ * 0.011).g);
      float dry = clamp((vColor.r - vColor.g) * 4.0, 0.0, 1.0);
      float crack = (1.0 - ck.r) * patchy * dry;
      // Each clay plate is slightly domed: lighter in the middle, darker near the cracks.
      diffuseColor.rgb *= 1.0 + (ck.b - 0.5) * 0.18 * patchy * dry;
      diffuseColor.rgb *= 1.0 - crack * 0.5 * (1.0 - photoOn * 0.6);
      // The photos: real claypan plates in the dry patches, and a gibber plain further out.
      // Only their light and shade is used, so the ground keeps its own reds.
      float clay = dot(texture2D(tClay, vWXZ * 0.45).rgb, vec3(0.3, 0.59, 0.11)) / 0.18;
      float gib = dot(texture2D(tGibber, vWXZ * 0.6).rgb, vec3(0.3, 0.59, 0.11)) / 0.114;
      float far = smoothstep(16.0, 30.0, length(vWXZ - vec2(1.5, -0.5))) * smoothstep(0.35, 0.65, texture2D(tCracks, vWXZ * 0.006 + 0.3).g);
      float clayK = patchy * dry * photoOn;
      diffuseColor.rgb *= mix(1.0, clamp(clay, 0.2, 1.8), clayK * 0.75);
      diffuseColor.rgb *= mix(1.0, clamp(gib, 0.15, 2.0), far * dry * photoOn * 0.8);
      // On the green, the ground between the blades reads as thick turf, not dirt showing through
      // (Will, Dec 17: "every single patch of grass really, really full"). Fine, uneven light and
      // shade at three sizes, like a dense sward seen from above; the vertex colour greens it.
      float lawn = clamp((vColor.g - vColor.r) * 7.0, 0.0, 1.0);
      float b1 = texture2D(map, vWXZ * 3.3).g;
      float b2 = texture2D(map, vec2(vWXZ.y, -vWXZ.x) * 7.9 + 0.37).g;
      float b3 = texture2D(map, vWXZ * 1.1 + 0.71).g;
      float turf = b1 * 0.4 + b2 * 0.4 + b3 * 0.2;
      vec3 lawnCol = vec3(0.84, 1.0, 0.7) * (0.6 + turf * 0.75);
      diffuseColor.rgb = mix(diffuseColor.rgb, lawnCol, lawn * 0.88);`);
  };
  const ground = new THREE.Mesh(geo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Rocks: lumpy, half buried, darker on the shaded side ----
  const rockGeos = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const rp = g.attributes.position;
    const s = k * 10;
    for (let i = 0; i < rp.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(rp, i);
      const d = 1 + fbm(v.x * 1.6 + s, v.y * 1.6 + v.z * 1.3, 3) * 0.45;
      v.multiplyScalar(d);
      v.y *= 0.62;
      rp.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    rockGeos.push(g);
  }
  const rockMat = new THREE.MeshStandardMaterial({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2, color: '#b88a70', roughness: 0.9 });
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  rockGeos.forEach((g, k) => {
    const N = 70;
    const rocks = new THREE.InstancedMesh(g, rockMat, N);
    for (let i = 0; i < N; i++) {
      let x;
      let z;
      let tries = 0;
      do {
        const a = R() * Math.PI * 2;
        const d = 4 + Math.pow(R(), 0.7) * 50;
        x = 1 + Math.cos(a) * d * 1.4;
        z = Math.sin(a) * d - 5;
        tries++;
      } while ((!isClear(x, z, layout) || inTown(x, z, layout)) && tries < 20);
      const big = R() < 0.08;
      const sc = big ? 0.5 + R() * 0.7 : 0.05 + R() * R() * 0.3;
      e.set(R() * 0.4, R() * 6, R() * 0.4);
      m4.compose(v.set(x, heightAt(x, z) - sc * 0.25, z), q.setFromEuler(e), s3.set(sc * (0.8 + R() * 0.5), sc, sc * (0.8 + R() * 0.5)));
      rocks.setMatrixAt(i, m4);
      rocks.setColorAt(i, c.set('#b88a70').offsetHSL((R() - 0.5) * 0.04, (R() - 0.5) * 0.2, (R() - 0.5) * 0.2));
    }
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    scene.add(rocks);
  });
  // ---- Grass on the healed paddock; spinifex hummocks out on the dead plain ----
  const grassGeos = [
    clumpGeometry(R, 10, 0.1, 0.24, '#3e5e22', '#8cb04a', 0.08, 0.018),
    clumpGeometry(R, 12, 0.07, 0.18, '#44662a', '#9cba56', 0.1, 0.02),
    clumpGeometry(R, 8, 0.16, 0.32, '#3a5a20', '#a4b458', 0.07, 0.016),
  ];
  // From up high each clump is a few dots across, so it's drawn with fewer, wider blades.
  const grassFar = grassGeos.map((g) => thinned(g, 0.4, { blades: true }));
  const grassMeshes = [];
  const grassMat = windMaterial({}, windU);
  // Spread evenly over all the green between the tiles (the farmed squares grow their own): about
  // six clumps a square metre (four on a phone), so no bald patches between the paddocks.
  const lawnPts = evenGreen(0.41 / Math.sqrt(SCENERY.grass));
  const perGeo = Math.ceil(lawnPts.length / 3);
  grassGeos.forEach((g, gi) => {
    const mesh = new THREE.InstancedMesh(g, grassMat, perGeo);
    let n = 0;
    for (let k = gi; k < lawnPts.length; k += 3) {
      const [x, z] = lawnPts[k];
      const heal = Math.max(0.55, healedAt(x, z));
      const sc = (0.7 + R() * 0.7) * SCENERY.grassScale;
      m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.6 + heal * 0.6), sc));
      mesh.setMatrixAt(n, m4);
      mesh.setColorAt(n, c.setHSL(0.25 + (R() - 0.5) * 0.05, 0.34 + R() * 0.16, 0.54 + R() * 0.14));
      n++;
    }
    mesh.count = n;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    grassMeshes.push([mesh, g, grassFar[gi]]);
  });
  const spinGeo = clumpGeometry(R, 26, 0.18, 0.45, '#a08a52', '#e8d494', 0.22, 0.012);
  const spinMat = windMaterial({}, windU);
  const SPIN = 260;
  const spin = new THREE.InstancedMesh(spinGeo, spinMat, SPIN);
  for (let i = 0; i < SPIN; i++) {
    let x;
    let z;
    do {
      const a = R() * Math.PI * 2;
      const d = 10 + R() * 60;
      x = 1 + Math.cos(a) * d * 1.3;
      z = Math.sin(a) * d - 8;
    } while (healedAt(x, z) > 0.2);
    const sc = 0.8 + R() * 1.4;
    m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * 0.8, sc));
    spin.setMatrixAt(i, m4);
    spin.setColorAt(i, c.setHSL(0.11, 0.3, 0.8 + R() * 0.4));
  }
  spin.castShadow = SCENERY.smallShadows;
  spin.receiveShadow = true;
  scene.add(spin);

  // Saltbush: silvery blue-green shrubs around the paddock's edge. Each is a dome of leaf cards
  // (a painted cluster of tiny leaves with gaps you can see through), lit as if it were one soft
  // ball, which is how real shrubs read from a few metres away. A few bare twigs poke out.
  const leafTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = w * (0.08 + R() * 0.84);
      const y = h * (0.08 + R() * 0.84);
      const dx = x / w - 0.5;
      const dy = y / h - 0.5;
      if (dx * dx + dy * dy > 0.19) continue;
      const l = 55 + R() * 35;
      g.fillStyle = `hsl(${85 + R() * 40}, ${10 + R() * 14}%, ${l}%)`;
      g.beginPath();
      g.ellipse(x, y, 3 + R() * 4, 1.6 + R() * 2, R() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(70,60,45,0.9)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(w / 2 + (R() - 0.5) * 30, h);
      g.quadraticCurveTo(w * R(), h * 0.6, w * (0.15 + R() * 0.7), h * (0.15 + R() * 0.5));
      g.stroke();
    }
  });
  const bushParts = [];
  const centre = new THREE.Vector3(0, 0.3, 0);
  for (let k = 0; k < 16; k++) {
    const sz = 0.42 + R() * 0.28;
    const card = new THREE.PlaneGeometry(sz, sz);
    const a = (k / 16) * Math.PI * 2 + R() * 0.4;
    const up = k < 4 ? 0.35 : 0.12 + R() * 0.25;
    const rad = k < 4 ? 0.08 : 0.2 + R() * 0.12;
    card.rotateX(-0.2 - R() * 0.6 + (k < 4 ? -0.9 : 0));
    card.rotateY(a + Math.PI / 2 + (R() - 0.5) * 0.8);
    card.translate(Math.cos(a) * rad, up + sz * 0.35, Math.sin(a) * rad);
    bushParts.push(card);
  }
  const bushGeo = mergeGeometries(bushParts);
  // Soft-ball normals: every leaf faces away from the middle of the shrub.
  const bp = bushGeo.attributes.position;
  const bn = bushGeo.attributes.normal;
  const tmpN = new THREE.Vector3();
  for (let i = 0; i < bp.count; i++) {
    tmpN.fromBufferAttribute(bp, i).sub(centre).normalize();
    tmpN.y = tmpN.y * 0.8 + 0.25;
    tmpN.normalize();
    bn.setXYZ(i, tmpN.x, tmpN.y, tmpN.z);
  }
  const bushMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.45, side: THREE.DoubleSide, color: '#c8d2bc', roughness: 0.9 });
  dress(bushMat, 'saltbush', { png: true, tint: '#f4f6f0' });
  const BUSH = 90;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, BUSH);
  for (let i = 0; i < BUSH; i++) {
    let x;
    let z;
    let heal;
    // Saltbush round the rim of the green, past the last tiles (the rest of the green is farm).
    let tries = 0;
    do {
      const a = R() * Math.PI * 2;
      const d = GREEN_CORE + 0.04 + R() * 0.3;
      [x, z] = greenRim(a, d);
      heal = healedAt(x, z);
    } while ((!isClear(x, z, layout) || inTown(x, z, layout) || z > 3.5 || Math.hypot(x - layout.mabel.x, z - layout.mabel.z) < 6) && ++tries < 40);
    const sc = 0.7 + R() * 0.9;
    m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.7 + R() * 0.3), sc));
    bushes.setMatrixAt(i, m4);
    bushes.setColorAt(i, c.set('#8a9c84').lerp(new THREE.Color('#a89a70'), 1 - heal).offsetHSL(0, 0, (R() - 0.5) * 0.08));
  }
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  scene.add(bushes);

  // Wildflowers: everlasting daisies, a few magenta.
  const flowerGeo = new THREE.IcosahedronGeometry(0.028, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const FL = 900;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, FL);
  const fcols = ['#f4d860', '#f8f2e4', '#e86aa8', '#d4b4f0', '#f4d860'].map((x) => new THREE.Color(x));
  let fn = 0;
  let guard = 0;
  while (fn < FL && guard++ < 20000) {
    const [x, z] = onGreen();
    if (healedAt(x, z) < 0.6 || !isClear(x, z, layout)) continue;
    m4.compose(v.set(x, heightAt(x, z) + 0.14 + R() * 0.14, z), q.identity(), s3.set(1, 0.6, 1));
    flowers.setMatrixAt(fn, m4);
    flowers.setColorAt(fn, fcols[Math.floor(R() * fcols.length)]);
    fn++;
  }
  flowers.count = fn;
  scene.add(flowers);

  // ---- Photo tufts: real grass, dry grass, spinifex and paper daisies, as crossed picture cards ----
  // Scattered among the modelled clumps, so close up the ground has real seed heads and petals.
  // Each kind stays hidden until its picture loads. Cheap: four triangles each, one draw per kind.
  const crossGeo = (w, h, n = 2) => {
    const parts = [];
    for (let k = 0; k < n; k++) {
      const pg = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.01, 0);
      pg.rotateY((k / n) * Math.PI);
      parts.push(pg);
    }
    const gg = mergeGeometries(parts);
    const nn = gg.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, nn.getX(i) * 0.3, 0.95, nn.getZ(i) * 0.3);
    return gg;
  };
  const tufts = (name, geo, count, where, scale, tint, placed = null) => {
    const mat = windMaterial({ vertexColors: false }, windU);
    // Both sides of a card are lit as if facing up, so the back of a card doesn't turn dark.
    const wind = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh) => {
      wind(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    };
    cardsFor(mat, name, [], { tint, alphaTest: 0.4 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    let n = 0;
    let guard = 0;
    while (n < count && guard++ < count * 60) {
      const p2 = where();
      if (!p2) continue;
      const [x, z] = p2;
      const sc = scale * (0.7 + R() * 0.6);
      m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.85 + R() * 0.3), sc));
      if (placed) placed(m4);
      mesh.setMatrixAt(n++, m4);
    }
    mesh.count = n;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const inPaddock = (lo, hi, rx = HEAL.rx + 1) => () => {
    const [x, z] = onGreen(rx - HEAL.rx);
    const h = healedAt(x, z);
    return h >= lo && h <= hi && isClear(x, z, layout) ? [x, z] : null;
  };
  // Real grass tufts all over the open green too, evenly (four a square metre, about two and a half on
  // a phone): four triangles each, so they thicken the lawn for next to nothing.
  const tuftPts = evenGreen(0.5 / Math.sqrt(SCENERY.grass));
  let tk = 0;
  tufts('grass-green', crossGeo(0.36, 0.32), tuftPts.length, () => tuftPts[tk++], 1.05, '#e4ecd8');
  // Dry grass where the green fades out into the red plain, round its rim.
  tufts('grass-dry', crossGeo(0.36, 0.32), Math.round(480 * SCENERY.grass), () => {
    const a = R() * Math.PI * 2;
    const d = GREEN_CORE + R() * 0.4;
    const [x, z] = greenRim(a, d);
    const h = healedAt(x, z);
    return h >= 0.05 && h <= 0.6 && isClear(x, z, layout) ? [x, z] : null;
  }, 1.1, '#f0e8d8');
  tufts('daisies', crossGeo(0.26, 0.26), Math.round(380 * SCENERY.grass), inPaddock(0.6, 1, 16), 1, '#ffffff');
  tufts('spinifex', crossGeo(0.8, 0.52, 4), 160, () => {
    const a = R() * Math.PI * 2;
    const d = 9 + R() * 40;
    const x = 1 + Math.cos(a) * d * 1.3;
    const z = Math.sin(a) * d - 8;
    return healedAt(x, z) <= 0.2 && isClear(x, z, layout) && !inTown(x, z, layout) ? [x, z] : null;
  }, 0.9, '#f4ecdc');

  // ---- Gum trees: smooth, continuous limbs that taper from a flared, buttressed base ----
  // Each limb is one bent tube (no joins to show), thinner and with fewer sides the further out it
  // goes. Most of the gums are long dead and bleached; the one beside the cottage is hanging on,
  // with a thin crown of drooping grey-green leaves.
  const barkMat = new THREE.MeshStandardMaterial({ map: T.bark.map, bumpMap: T.bark.bump, bumpScale: 1.5, color: '#efe6da', roughness: 0.85 });
  // Living gums get Will's ghost gum bark photo, the dead ones his bleached dead-wood photo.
  const liveBarkMat = barkMat.clone();
  dress(liveBarkMat, 'ghost-bark', { repeat: [2, 2], bumpScale: 1.5, roughness: 0.7 });
  dress(barkMat, 'dead-wood', { repeat: [2, 2], bumpScale: 2 });
  // Gum leaves: long, sickle-shaped, hanging in loose sprays, drawn on a see-through sheet.
  const gumLeafTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const LR = rng(77);
    for (let i = 0; i < 70; i++) {
      const x = 20 + LR() * (w - 40), y = 10 + LR() * (h - 60);
      const ln = 26 + LR() * 30, wd = 4 + LR() * 3.5, bend = (LR() - 0.5) * 0.6;
      const tone = LR();
      g.save();
      g.translate(x, y);
      g.rotate((LR() - 0.5) * 0.9);
      g.fillStyle = `rgb(${92 + tone * 40},${112 + tone * 36},${86 + tone * 30})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(wd + bend * ln, ln * 0.45, bend * ln * 1.4, ln);
      g.quadraticCurveTo(-wd + bend * ln, ln * 0.45, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(210,200,160,0.5)';
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend * ln, ln * 0.45, bend * ln * 1.4, ln); g.stroke();
      g.restore();
    }
    // Thin twigs holding the sprays.
    g.strokeStyle = '#6a4a38';
    g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(LR() * w, h * 0.3, LR() * w, h * 0.6); g.stroke(); }
  });
  const leafMat = new THREE.MeshStandardMaterial({ map: gumLeafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: '#dfe4d0' });
  dress(leafMat, 'gum-spray', { png: true, tint: '#f2f4ea' });
  // Fallen leaves, twigs and bark under each gum: a disc of Will's leaf-litter photo that fades out.
  const litterMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, alphaMap: radialFade(), roughness: 1, color: '#ffffff', opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  photoTex('leaf-litter').then((t) => { if (t) { t.repeat.set(2, 2); litterMat.map = t; litterMat.opacity = 0.95; litterMat.needsUpdate = true; } });

  function limb(parts, pts, r0, r1, radial, flare) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.max(3, pts.length * 2);
    const tg = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = tg.attributes.position;
    const uv = tg.attributes.uv;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    const lenTot = curve.getLength();
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / (radial + 1)), f = ring / segs;
      curve.getPointAt(f, c);
      v.fromBufferAttribute(pos, i).sub(c);
      const a = (i % (radial + 1)) / radial * Math.PI * 2;
      let r = r0 + (r1 - r0) * Math.pow(f, 0.8);
      // Buttress roots at the base of the trunk; knobbly bumps elsewhere.
      if (flare) r *= 1 + 1.1 * Math.exp(-f * lenTot * 3.2) * (0.75 + 0.25 * Math.sin(a * 5 + 1));
      r *= 1 + 0.06 * Math.sin(a * 3 + f * 17) + 0.04 * Math.sin(f * 41);
      v.multiplyScalar(r).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
      // Bark streaks run along the limb: around the limb is across the texture, along it is down it.
      uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 9)), uv.getX(i) * lenTot * 0.45);
    }
    // Cap the far end so it doesn't show a hole.
    tg.computeVertexNormals();
    parts.push(tg);
    return curve;
  }

  function gum(x, z, s, seed, alive = false) {
    const Rt = rng(seed);
    const parts = [];
    const leaves = [];
    const tips = [];
    function branch(start, dir, len, rad, depth) {
      const n = depth === 0 ? 5 : 3;
      const pts = [start.clone()];
      const d = dir.clone();
      let p = start.clone();
      for (let k = 0; k < n; k++) {
        d.add(new THREE.Vector3((Rt() - 0.5) * 0.5, depth === 0 ? 0.05 : 0.12, (Rt() - 0.5) * 0.5)).normalize();
        p = p.clone().addScaledVector(d, len / n);
        pts.push(p);
      }
      const radial = [12, 9, 7, 5, 4][depth];
      const end = rad * 0.55;
      limb(parts, pts, rad, end, radial, depth === 0);
      if (depth >= 4 || rad < 0.02) { tips.push([p, d.clone()]); return; }
      const kids = depth === 0 ? 3 : 2 + (Rt() < 0.3 ? 1 : 0);
      for (let i = 0; i < kids; i++) {
        // Branch from partway up the parent too, not only its tip.
        const at = pts[Math.max(1, pts.length - 1 - (i === 0 ? 0 : Math.floor(Rt() * 2)))];
        const nd = d.clone().add(new THREE.Vector3((Rt() - 0.5) * 1.7, Rt() * 0.5, (Rt() - 0.5) * 1.7)).normalize();
        branch(at.clone().addScaledVector(nd, -rad * 0.3), nd, len * (0.55 + Rt() * 0.22), end * (0.75 + Rt() * 0.15), depth + 1);
      }
    }
    branch(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3((Rt() - 0.5) * 0.25, 1, (Rt() - 0.5) * 0.25).normalize(), 2.9, 0.26, 0);
    const tree = new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), alive ? liveBarkMat : barkMat);
    tree.position.set(x, heightAt(x, z), z);
    tree.scale.setScalar(s);
    tree.rotation.y = Rt() * 6;
    tree.castShadow = true;
    tree.receiveShadow = true;
    scene.add(tree);
    if (alive) {
      // Loose sprays of leaves hanging from the outer twigs: two crossed cards each.
      for (const [p, d] of tips) {
        if (Rt() < 0.15) continue;
        const sz = 0.7 + Rt() * 0.5;
        for (let k = 0; k < 2; k++) {
          const q = new THREE.PlaneGeometry(sz, sz * 1.1);
          q.translate(0, -sz * 0.45, 0);
          q.rotateY(k * Math.PI / 2 + Rt() * 0.6);
          q.rotateX((Rt() - 0.5) * 0.5);
          q.translate(p.x, p.y + 0.05, p.z);
          leaves.push(q);
        }
      }
      const crown = new THREE.Mesh(mergeGeometries(leaves), leafMat);
      crown.position.copy(tree.position);
      crown.scale.copy(tree.scale);
      crown.rotation.copy(tree.rotation);
      crown.castShadow = true;
      crown.receiveShadow = true;
      scene.add(crown);
    }
    contactShadow(scene, x, z, 1.3 * s, 1.3 * s, 0.5);
    const lit = new THREE.Mesh(new THREE.CircleGeometry(2.4 * s, 20).rotateX(-Math.PI / 2), litterMat);
    lit.position.set(x, heightAt(x, z) + 0.02, z);
    lit.receiveShadow = true;
    lit.userData.keep = true;
    scene.add(lit);
  }
  for (const [x, z, s, seed, alive] of GUMS) gum(x, z, s, seed, alive);
  gum(-38, -48, 1.7, 15);

  // ---- Far-off mesas, flat-topped and banded, softened by haze ----
  const mesaMat = new THREE.MeshStandardMaterial({ color: '#b07a5e', roughness: 1 });
  dress(mesaMat, 'red-rock', { repeat: [6, 1], tint: '#d8b8a4' });
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI * 0.97 + (i / 17) * Math.PI * 0.94 + (R() - 0.5) * 0.08;
    const dist = 150 + R() * 50;
    const rad = 10 + R() * 22;
    const mh = 3 + R() * 7;
    const g = new THREE.CylinderGeometry(rad * (0.55 + R() * 0.2), rad, mh, 28, 6);
    const mp = g.attributes.position;
    for (let k = 0; k < mp.count; k++) {
      const vx = mp.getX(k);
      const vy = mp.getY(k);
      const vz = mp.getZ(k);
      const n = 1 + fbm(vx * 0.15 + i, vz * 0.15, 2) * 0.25;
      mp.setXYZ(k, vx * n, vy, vz * n);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mesaMat);
    m.position.set(Math.cos(a) * dist, mh / 2 - 0.8, Math.sin(a) * dist);
    m.rotation.y = R() * 3;
    scene.add(m);
  }

  // ---- Grass over all the farmable ground: every tile, and the six beds ----
  // Each patch is thick grass until something is planted there; then the crop takes the ground
  // (drawn with the beds) and the grass on that patch goes. Will, Dec 12: no bare dirt anywhere.
  const F = layout.field;
  // Grass on the farm's tiles, hidden on each tile once something is planted there. The patch round the
  // beds (the first tiles) and the beds get thick grass; the rest of the map, the wider green, gets
  // light photo tufts over the green ground, so the whole map stays cheap to draw on a phone.
  const fieldGrass = [];
  const patches = [];
  const nearN = F && F.spots ? (F.spots.near == null ? F.spots.length : F.spots.near) : 0;
  const tileN = F && F.spots ? F.spots.length : 0;
  if (F && F.spots) for (let i = 0; i < nearN; i++) patches.push({ x: F.spots[i].x, z: F.spots[i].z, w: F.step, d: F.step, at: i });
  (layout.beds || []).forEach((b, k) => patches.push({ x: b.x, z: b.z, w: 2.5, d: 2.0, at: tileN + k }));
  if (patches.length) {
    const PER = Math.round(30 * Math.max(0.5, SCENERY.grass));
    // The field tiles get a lighter cover than the beds: there are hundreds of them.
    const counts = patches.map((p) => (p.at < tileN ? Math.round(PER * 0.6) : Math.max(PER, Math.round((PER * p.w * p.d) / (F.step * F.step)))));
    // In six blocks across the farm, so close up only the grass in view is drawn.
    const xs = patches.map((p) => p.x);
    const zs = patches.map((p) => p.z);
    const cut = (n, lo, hi, parts) => Math.min(parts - 1, Math.floor(((n - lo) / (hi - lo + 0.001)) * parts));
    const blocks = Array.from({ length: 6 }, () => []);
    patches.forEach((p, t) => blocks[cut(p.x, Math.min(...xs), Math.max(...xs), 3) * 2 + cut(p.z, Math.min(...zs), Math.max(...zs), 2)].push(t));
    grassGeos.forEach((g, gi) => blocks.filter((b) => b.length).forEach((block) => {
      const start = [];
      let total = 0;
      for (const t of block) { start.push(total); total += counts[t]; }
      const mesh = new THREE.InstancedMesh(g, grassMat, total);
      const base = [];
      block.forEach((pi, t) => {
        const pt = patches[pi];
        for (let k = 0; k < counts[pi]; k++) {
          const x = pt.x + (R() - 0.5) * pt.w * 0.98;
          const z = pt.z + (R() - 0.5) * pt.d * 0.98;
          const sc = (0.75 + R() * 0.7) * SCENERY.grassScale;
          const ry = R() * 6;
          m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, ry, 0)), s3.set(sc, sc * (0.9 + R() * 0.4), sc));
          base.push(m4.clone());
          mesh.setMatrixAt(start[t] + k, m4);
          mesh.setColorAt(start[t] + k, c.setHSL(0.25 + (R() - 0.5) * 0.05, 0.36 + R() * 0.16, 0.52 + R() * 0.14));
        }
      });
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere(); // now, while every clump is in place: planted tiles hide theirs
      scene.add(mesh);
      grassMeshes.push([mesh, g, grassFar[gi]]);
      fieldGrass.push({ mesh, base, start, counts: block.map((pi) => counts[pi]), at: block.map((pi) => patches[pi].at) });
    }));
  }
  if (tileN > nearN) {
    const PERW = Math.max(2, Math.round(4 * SCENERY.grass));
    const pos = [];
    for (let i = nearN; i < tileN; i++) {
      for (let k = 0; k < PERW; k++) pos.push([F.spots[i].x + (R() - 0.5) * F.step * 0.95, F.spots[i].z + (R() - 0.5) * F.step * 0.95]);
    }
    let j = 0;
    const base = [];
    const mesh = tufts('grass-green', crossGeo(0.34, 0.3), pos.length, () => pos[j++], 1.05, '#e4ecd8', (m) => base.push(m.clone()));
    const start = [];
    const at = [];
    for (let i = nearN; i < tileN; i++) { start.push((i - nearN) * PERW); at.push(i); }
    fieldGrass.push({ mesh, base, start, counts: at.map(() => PERW), at });
  }
  let ownedKey = '';
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

  return {
    // Seen from high up, or not.
    setFar(far) { for (const [mesh, near, high] of grassMeshes) mesh.geometry = far ? high : near; },
    update(t, wind = 1) {
      windU.uTime.value = t;
      windU.uWind.value = wind;
    },
    // owned: for each patch (the farm's tiles, then the beds), 2 if something is planted there, else grass.
    setFieldOwned(owned) {
      const key = owned.map((o) => +o).join('');
      if (key === ownedKey) return;
      ownedKey = key;
      for (const { mesh, base, start, counts, at } of fieldGrass) {
        for (let t = 0; t < start.length; t++) {
          const gone = +owned[at[t]] === 2;
          for (let k = 0; k < counts[t]; k++) mesh.setMatrixAt(start[t] + k, gone ? hidden : base[start[t] + k]);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
