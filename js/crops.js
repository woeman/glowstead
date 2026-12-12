// Crop definitions. Times are in real hours of reactor-powered growth.
// Player-facing text is Australian English.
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
};

export const CROP_ORDER = ['saltbush', 'sparkbeet', 'rattlebean', 'wheat', 'duskspud', 'lantern', 'prize', 'sherbetpea', 'miragemelon', 'embercorn', 'frostradish'];
