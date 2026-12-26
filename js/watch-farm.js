// The farms that watch mode plays on: each a real farm by the game's own rules (state.js, town.js,
// areas.js), just at a different point in its life. They live in memory only and are never saved.
import { newState, simulate, HOUR, DAY, plant, water, harvest, isRipe, FIELD_POS, PADDOCKS } from './state.js';
import { sections } from './farmland.js';
import { CROPS } from './crops.js';
import { PROJECTS, build, decorate, SPOTS, growGiant, FOREST_SLOTS, starterPatch, goodsFor } from './town.js';
import { AREAS, AREA_IDS, AREA_CROPS, openArea, buildThere } from './areas.js';

// An ordinary Tuesday to count from. The date hardly shows; the hour is set shot by shot.
export const START = Date.UTC(2027, 2, 1, 13); // midnight in Sydney
export const stock = (s, n = 99999) => { for (const id of Object.keys(CROPS)) { s.seeds[id] = n; s.crate[id] = n; } for (const id of Object.keys(AREA_CROPS)) s.crate[id] = n; };

function fresh(t) {
  const s = newState(t);
  s.hazards = false; // storms are for looking at here
  return s;
}
export function firstFarm() {
  const s = fresh(START);
  starterPatch(s, START);
  stock(s, 4000);
  return s;
}
// Put crops in tiles part-grown, as they'd be some days after planting.
export function grown(s, ids, crop, k = 1) {
  for (const i of ids) if (s.fields[i]) Object.assign(s.fields[i], { crop, growth: CROPS[crop].growH * Math.min(1, k * (k >= 1 ? 1 : 0.92 + ((i * 7919) % 17) / 100)), lastCrop: crop, traits: null });
}
export const strips = (p, n) => sections(p, n);

export const isTall = (id) => ['tree', 'vine'].includes(CROPS[id].model) || id === 'saltbush' || id === 'rattlebean';
// The crops that look best, by the hour they look best at.
export const DAY_MIX = ['wheat', 'saltbush', 'embercorn', 'lantern', 'rattlebean', 'sherbetpea', 'miragemelon', 'fairybread', 'torchcarrot', 'billabonglily', 'sparkbeet', 'duskspud', 'gossipfern', 'matinee', 'cathedral', 'eskymint', 'postcard', 'grandfinal'];
// After dark the biggest, palest glowers read as flat shapes, so these are the ones that keep their detail.
export const GLOW_MIX = ['lantern', 'aurora', 'torchcarrot', 'moonbasil', 'sparkbeet', 'discogourd', 'milkyway', 'duskspud', 'embercorn', 'billabonglily', 'drivein', 'thunderbeet', 'matinee', 'fairybread', 'postcard', 'headlight'];
export function fill(s, mix, k = 1, cut = 3, skip = []) {
  let n = 0;
  const next = (low) => { let id; do id = mix[(n++ * 7) % mix.length]; while (low && isTall(id)); return id; };
  // Nothing tree-high beside the west lanes: that's where the camera walks.
  PADDOCKS.forEach((P) => { if (!skip.includes(P.p)) for (const ids of strips(P.p, cut)) grown(s, ids, next(P.p >= 1 && P.p <= 3), k); });
}

// The whole town plan put up properly, in order, paid for in money and crops.
export function raiseTown(s, t, upTo = PROJECTS.length) {
  s.cash = 1e7; s.town.goodwill = Math.max(s.town.goodwill, 5000); stock(s);
  for (const p of PROJECTS.slice(0, upTo)) build(s, t, p.id);
}
export function dress(s, t) { s.cash = 1e7; for (const x of SPOTS) decorate(s, t, x.id, x.suits); }
export const GIANTS = ['lantern', 'aurora', 'discogourd', 'milkyway', 'nightcap', 'cathedral', 'aurora', 'sparkbeet', 'moonbasil', 'cometgourd', 'chandelier', 'wheat', 'embercorn', 'miragemelon'];
export function plantForest(s, t, n = FOREST_SLOTS) {
  s.town.sparks = 9999; stock(s);
  for (let i = 0; i < n; i++) growGiant(s, t, GIANTS[(i * 5) % GIANTS.length]);
}
export function openAreas(s, t) {
  s.cash = 1e9; stock(s);
  for (const a of AREA_IDS) { openArea(s, t, a); for (const b of AREAS[a].builds) { stock(s); buildThere(s, t, a, b.id); } s.areas.beds[a].forEach((b, i) => { b.crop = AREAS[a].crops[i % 4]; b.at = t; }); for (const x of AREAS[a].secrets) s.areas.found[a][x.id] = t; }
}
// A farm a few seasons in: town, forest and all three places, every paddock planted.
export function lateFarm(mix = GLOW_MIX) {
  const t0 = START - 20 * DAY;
  const s = fresh(t0);
  raiseTown(s, t0); dress(s, t0); plantForest(s, t0); openAreas(s, t0);
  simulate(s, START);
  fill(s, mix);
  return s;
}
export function townFarm() { // the farm going well, the town still pegged out
  const s = fresh(START - DAY);
  simulate(s, START);
  fill(s, DAY_MIX, 0.75);
  return s;
}
export { simulate, HOUR, DAY, plant, water, harvest, isRipe, FIELD_POS, PADDOCKS, CROPS, PROJECTS, build, goodsFor };
