// The almanac's rules: what this farm knows about, how rare it is, the family tree, asking Pru for a
// clue, and the thank-yous for filling pages of the almanac and of Dot's book.
// Pure logic, tested in tests/almanac.test.mjs. The screens are in almanac-ui.js.
import { CROPS, CROP_ORDER, HYBRIDS, depthOf, mustFind } from './crops.js';
import { MEALS } from './meals.js';
import { AREA_CROPS, AREA_CROP_IDS } from './areas-data.js';
import { canGrow } from './areas-state.js';

export const FAMILY = { root: 'Roots', tuber: 'Tubers', gourd: 'Gourds', herb: 'Herbs', grain: 'Grains', legume: 'Legumes', further: 'Further out' };
export const known = (s, id) => !!CROPS[id] && (!mustFind(id) || !!s.town.found[id]);
export const knownCount = (s) => CROP_ORDER.filter((id) => known(s, id)).length;
export const mealCount = (s) => MEALS.filter((m) => s.town.meals[m.id]).length;

const RARE = ['Everyday', 'First cross', 'Rare', 'Very rare', 'Hardly ever', 'One of a kind'];
export function rarity(id) {
  const c = CROPS[id];
  return c.stray ? 'Stray' : c.season != null ? 'Seasonal' : c.prize ? 'For the fair' : RARE[depthOf(id)];
}
// 0 to 5, for the pips on a card. A stray counts with the rares.
export const pips = (id) => (CROPS[id].stray ? 2 : depthOf(id));

// ---- the family tree
export const childrenOf = (id) => HYBRIDS.filter((h) => CROPS[h].parents.includes(id));
export const partner = (child, id) => CROPS[child].parents.find((p) => p !== id);
// Crosses with this crop still to be found, and how many of those could be tried now.
export function stillToFind(s, id) {
  const left = childrenOf(id).filter((h) => !s.town.found[h]);
  return { all: left.length, now: left.filter((h) => known(s, partner(h, id))).length };
}
// Dishes this crop goes in that have been cooked before, and how many more there are.
export function dishesWith(s, id) {
  const all = MEALS.filter((m) => m.pot.includes(id));
  return { cooked: all.filter((m) => s.town.meals[m.id]), more: all.filter((m) => !s.town.meals[m.id]).length };
}
// Dishes whose ingredients this farm has all met, so Dot's hint is worth reading.
export const cookable = (s, m) => m.pot.every((id) => (AREA_CROPS[id] ? canGrow(s, id) : known(s, id)));
export const furtherKnown = (s) => AREA_CROP_IDS.filter((id) => canGrow(s, id));

// ---- asking Pru
// She names one parent for a spark, then the other for two. The one the farm already knows comes first,
// so the first clue is always something you can go and do.
export function clueParents(s, id) {
  const [a, b] = CROPS[id].parents;
  return !known(s, a) && known(s, b) ? [b, a] : [a, b];
}
export function cluesFor(s, id) {
  if (!CROPS[id].parents) return [];
  return (s.town.clues[id] || []).slice();
}
export const clueCost = (s, id) => (CROPS[id].parents && !known(s, id) && cluesFor(s, id).length < 2 ? cluesFor(s, id).length + 1 : 0);
export function askPru(s, id) {
  const cost = clueCost(s, id);
  if (!cost || !s.town.built.bench || s.town.sparks < cost) return null;
  const had = cluesFor(s, id);
  const next = clueParents(s, id).find((p) => !had.includes(p));
  s.town.sparks -= cost;
  s.town.clues[id] = had.concat(next);
  return next;
}

// ---- filling the books
// Every ten crops in the almanac and every ten dishes in Dot's book, the town says thank you.
export const PAGE = 10;
export const PAGE_SPARKS = 3;
export const PAGE_GOODWILL = 10;
export function turnPages(s) {
  const T = s.town;
  for (const [k, n] of [['crops', knownCount(s)], ['meals', mealCount(s)]]) {
    const pages = Math.floor(n / PAGE);
    // The first page of crops is the ones everybody starts with, so it doesn't count.
    const had = T.pages[k] == null ? (k === 'crops' ? 1 : 0) : T.pages[k];
    if (pages <= had) continue;
    T.pages[k] = pages;
    T.sparks += PAGE_SPARKS * (pages - had);
    T.goodwill += PAGE_GOODWILL * (pages - had);
    T.news.push({ k, n: pages * PAGE });
  }
}
