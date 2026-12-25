// Crop definitions. Times are in real hours of reactor-powered growth.
// Player-facing text is Australian English.
import { MORE_CROPS } from './crops-more.js';

export const CROPS = {
  sparkbeet: {
    name: 'Sparkbeet',
    growH: 6,
    yield: 3,
    seedsBack: 2,
    leaf: '#4f7a3a',
    fruit: '#c8406a',
    glow: '#ff6fa8',
    family: 'root', price: 3,
    blurb: 'Ready by tea time. Please do not lick.',
  },
  duskspud: {
    name: 'Dusk Spud',
    growH: 36,
    yield: 4,
    seedsBack: 2,
    leaf: '#5f7d34',
    fruit: '#d9b45a',
    glow: '#ffd37a',
    family: 'tuber', price: 4,
    blurb: 'Glows when it is ready. Also a bit when it is not.',
  },
  lantern: {
    name: 'Lantern Gourd',
    growH: 144,
    yield: 6,
    seedsBack: 2,
    leaf: '#3f6e3c',
    fruit: '#cf6a1c',
    glow: '#b6ff6a',
    family: 'gourd', price: 7,
    blurb: 'Takes most of the week. Lights the paddock like a pub car park.',
  },
  // ---- The farm economy's crops (v1.1). model: which plant shape the beds draw
  // (grain, corn, tree and the climbing vine are the tall ones Will asked for on Dec 12). ----
  saltbush: {
    name: 'Saltbush Basil', growH: 3, yield: 4, seedsBack: 2, model: 'tree',
    leaf: '#6f8f5a', fruit: '#9fcf7a', glow: '#d6ff9a', family: 'herb', price: 2,
    blurb: 'Ready in an afternoon. Smells like a beach car park.',
  },
  wheat: {
    name: 'Dust Wheat', growH: 24, yield: 6, seedsBack: 3, model: 'grain',
    leaf: '#9a8f4a', fruit: '#e0c46a', glow: '#ffe9a0', family: 'grain', price: 2,
    blurb: 'Mill it into flour. Bake the flour into bread. Sell the bread for more.',
  },
  rattlebean: {
    name: 'Rattle Bean', growH: 18, yield: 4, seedsBack: 2, model: 'tree',
    leaf: '#4c7a46', fruit: '#a7c95a', glow: '#e8ff8a', family: 'legume', price: 3,
    blurb: 'Puts the goodness back in tired soil. Rattles when it is cross.',
  },
  prize: {
    name: 'Prize Pumpkin', growH: 168, yield: 1, seedsBack: 1, model: 'lantern',
    leaf: '#3d6a2e', fruit: '#e4782a', glow: '#ffb35a', family: 'gourd', price: 30, prize: true,
    blurb: 'A whole week of growing for one enormous pumpkin. Weigh it at the fair.',
  },
  // Odd seasonal crops: the seed shop only stocks each one in its season.
  sherbetpea: {
    name: 'Sherbet Pea', growH: 10, yield: 4, seedsBack: 2, model: 'vine', season: 0,
    leaf: '#5f9a5a', fruit: '#ff9ad8', glow: '#ffc4ef', family: 'legume', price: 4,
    blurb: 'A spring thing. Fizzes faintly when picked.',
  },
  miragemelon: {
    name: 'Mirage Melon', growH: 48, yield: 3, seedsBack: 2, model: 'lantern', season: 1,
    leaf: '#4f7f3a', fruit: '#7fd0c8', glow: '#a8fff4', family: 'gourd', price: 9,
    blurb: 'A summer melon. Looks closer than it is.',
  },
  embercorn: {
    name: 'Ember Corn', growH: 30, yield: 5, seedsBack: 2, model: 'corn', season: 2,
    leaf: '#8a7a3a', fruit: '#ff7a3a', glow: '#ffb07a', family: 'grain', price: 4,
    blurb: 'An autumn corn that stays warm in the hand.',
  },
  frostradish: {
    name: 'Frost Radish', growH: 12, yield: 4, seedsBack: 2, model: 'sparkbeet', season: 3,
    leaf: '#6a8a8a', fruit: '#dff2ff', glow: '#c8f0ff', family: 'root', price: 4,
    blurb: 'A winter radish. Crunches like a cold morning.',
  },
  // ---- The quick one (v1.2): ripe in one study session, but it gives no seed back, so it is company, not a living. ----
  zipcress: {
    name: 'Zipcress', growH: 0.25, yield: 2, seedsBack: 0, model: 'duskspud',
    leaf: '#8fc25a', fruit: '#c9ff7a', glow: '#d8ff8a', family: 'herb', price: 1,
    blurb: 'Fifteen minutes, start to finish. Does not hang about to be admired.',
  },
  // ---- Spliced crops (v1.2). Nobody sells these until you have crossed the two parents yourself. ----
  staticcress: {
    name: 'Static Cress', growH: 1.5, yield: 3, seedsBack: 1, model: 'duskspud', parents: ['zipcress', 'sparkbeet'],
    leaf: '#5fae8a', fruit: '#8affea', glow: '#8affea', family: 'herb', price: 4,
    blurb: 'Clings to your jumper. Clings to other people’s jumpers.', hint: 'Something quick, crossed with something that sparks.',
  },
  thunderbeet: {
    name: 'Thunder Beet', growH: 8, yield: 3, seedsBack: 1, model: 'sparkbeet', parents: ['sparkbeet', 'rattlebean'],
    leaf: '#3f5a7a', fruit: '#6a5ae0', glow: '#a08aff', family: 'root', price: 7,
    blurb: 'Rumbles before it is ripe. Bring the washing in anyway.', hint: 'A beet that has learned to rattle.',
  },
  moonbasil: {
    name: 'Moon Basil', growH: 12, yield: 4, seedsBack: 1, model: 'tree', parents: ['saltbush', 'duskspud'],
    leaf: '#6a80a0', fruit: '#cfe0ff', glow: '#cfe4ff', family: 'herb', price: 6,
    blurb: 'Best picked at night. Best not explained to the council.', hint: 'The beach, but at dusk.',
  },
  gravybean: {
    name: 'Gravy Bean', growH: 20, yield: 4, seedsBack: 1, model: 'vine', parents: ['rattlebean', 'wheat'],
    leaf: '#7a6a3a', fruit: '#8a4a24', glow: '#ffb27a', family: 'legume', price: 8,
    blurb: 'Comes with its own gravy. Scientists have asked us to stop asking.', hint: 'A bean and the thing you thicken a sauce with.',
  },
  toastwheat: {
    name: 'Toast Wheat', growH: 22, yield: 5, seedsBack: 1, model: 'grain', parents: ['wheat', 'sparkbeet'],
    leaf: '#9a6a34', fruit: '#c8742a', glow: '#ffb45a', family: 'grain', price: 6,
    blurb: 'Grows already toasted. Butter not included.', hint: 'Bread, if you left it near something electrical.',
  },
  maracaspud: {
    name: 'Maraca Spud', growH: 30, yield: 4, seedsBack: 1, model: 'duskspud', parents: ['duskspud', 'rattlebean'],
    leaf: '#4f8a4a', fruit: '#ff8a5a', glow: '#ffa87a', family: 'tuber', price: 9,
    blurb: 'Two make a band. Nobody has asked for the band.', hint: 'A potato with percussion.',
  },
  frontbar: {
    name: 'Front Bar Gourd', growH: 60, yield: 4, seedsBack: 1, model: 'lantern', parents: ['lantern', 'wheat'],
    leaf: '#6a7a34', fruit: '#e0a52a', glow: '#ffe06a', family: 'gourd', price: 14,
    blurb: 'Smells faintly of a pub carpet. Highly sought after.', hint: 'Light up a paddock of what beer is made from.',
  },
  discogourd: {
    name: 'Disco Gourd', growH: 72, yield: 5, seedsBack: 1, model: 'lantern', parents: ['sparkbeet', 'lantern'],
    leaf: '#5a4a7a', fruit: '#e05ac8', glow: '#ff8af0', family: 'gourd', price: 15,
    blurb: 'Turns slowly. Nothing is turning it.', hint: 'The two brightest things in the first paddock.',
  },
  cathedral: {
    name: 'Cathedral Melon', growH: 96, yield: 4, seedsBack: 1, model: 'lantern', parents: ['frontbar', 'maracaspud'],
    leaf: '#3a5a6a', fruit: '#4a8ae0', glow: '#8ac8ff', family: 'gourd', price: 26,
    blurb: 'Lit from inside like stained glass. People lower their voices near it.', hint: 'A pub and a band, both spliced already, make something holy.',
  },
  aurora: {
    name: 'Southern Aurora', growH: 120, yield: 4, seedsBack: 1, model: 'tree', parents: ['moonbasil', 'discogourd'],
    leaf: '#2f7a6a', fruit: '#7affc8', glow: '#7affd8', family: 'herb', price: 34,
    blurb: 'The whole sky, on a stick. Pru cried, then asked for a cup of tea.', hint: 'Moonlight, and somewhere to dance.',
  },
};
Object.assign(CROPS, MORE_CROPS);
// How many crosses deep a crop is: 0 for anything sold in the shop or found growing wild, 1 for two of
// those crossed, and so on up to 5.
export function depthOf(id) {
  const c = CROPS[id];
  return c.parents ? 1 + Math.max(...c.parents.map(depthOf)) : 0;
}
// What a tile of a crop should fetch for the time it takes. Slow crops pay more a harvest and less an
// hour, and each cross is worth about a third more than the last. The first crops have hand-set prices
// close to this; everything in crops-more.js gets its price from here.
export function fairValue(growH, depth) { return 5 * growH ** 0.66 * 1.35 ** (Math.max(1, depth) - 1); }
for (const id of Object.keys(MORE_CROPS)) CROPS[id].price = Math.max(1, Math.round(fairValue(CROPS[id].growH, depthOf(id)) / CROPS[id].yield));

// The spliced crops, in the order the almanac lists them, and the ones that turn up by themselves.
export const HYBRIDS = Object.keys(CROPS).filter((id) => CROPS[id].parents).sort((a, b) => depthOf(a) - depthOf(b));
export const STRAYS = Object.keys(CROPS).filter((id) => CROPS[id].stray);
// Crops nobody sells until this farm has found or bred one.
export const mustFind = (id) => !!(CROPS[id].parents || CROPS[id].stray);

export const CROP_ORDER = ['zipcress', 'saltbush', 'sparkbeet', 'rattlebean', 'wheat', 'duskspud', 'lantern', 'prize', 'sherbetpea', 'miragemelon', 'embercorn', 'frostradish', ...STRAYS, ...HYBRIDS];
