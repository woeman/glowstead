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
    blurb: 'Takes most of the week. Lights the paddock like a pub car park.',
  },
};

export const CROP_ORDER = ['sparkbeet', 'duskspud', 'lantern'];
