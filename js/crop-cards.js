// Crop cards: real Australian crops, with a farming fact and a line from Mabel for each.
// Written by Grok (grok-bank/crop-cards.md on the grok/crop-cards branch), text kept as written.
// `game` is the id in CROPS of the farm's own crop that the card belongs to, or null when the
// crop isn't grown on this farm (those cards only show in the Field guide's crop cards).
// `pic` is its painting in art/crop-cards/ (by ChatGPT, on white; the card tints it onto paper).
// `days` is how long the real crop takes, not the game's growing time.
export const CROP_CARDS = [
  {
    name: 'Wheat',
    pic: 'wheat',
    game: 'wheat',
    desc: 'The backbone grain, heads of pale gold that catch the dry light.',
    season: 'Winter crop. Sown April–June, harvested October–December across the grain belt: Western Australia wheatbelt, South Australia, Victoria, New South Wales and Queensland.',
    days: 90,
    fact: 'Australian wheat is mostly spring types sown in autumn; flowering is timed to avoid frost then heat, and the grain is prized for Asian noodle markets as well as bread.',
    mabel: 'Wheat’s in. Still better than waiting for rain.',
  },
  {
    name: 'Canola',
    pic: 'canola',
    game: null,
    desc: 'Bright yellow fields that turn the paddock into a sea of gold before the pods dry.',
    season: 'Winter oilseed. Sown April–May, harvested November–December. Main production in Western Australia, South Australia, Victoria and New South Wales.',
    days: 100,
    fact: 'Canola is Australia’s largest oilseed crop; the meal left after oil extraction is a high-protein stockfeed, and the crop is sensitive to water stress around flowering.',
    mabel: 'Yellow’s done. Oil for someone else.',
  },
  {
    name: 'Sorghum',
    pic: 'sorghum',
    game: null,
    desc: 'Tall reddish-brown seed heads that stand up to the summer heat better than most.',
    season: 'Summer crop. Planted September–January (earlier in the north), harvested March–May. Concentrated in Queensland and northern New South Wales.',
    days: 80,
    fact: 'Sorghum is a C4 plant that thrives in hot, dry conditions; Australian yields average around 3 t/ha, well above the world average, and most of the crop is exported.',
    mabel: 'Sorghum’s ready. Heat didn’t kill it.',
  },
  {
    name: 'Cotton',
    pic: 'cotton',
    game: null,
    desc: 'White bolls that open late in the season on plants that have drunk a lot of water.',
    season: 'Summer fibre crop. Planted September–October (or earlier in the north), picked March–April. Grown mainly on the inland floodplains of northern New South Wales and southern Queensland.',
    days: 120,
    fact: 'Australian cotton growers have cut insecticide use by roughly 97% since the early 1990s through Bt varieties and integrated pest management, and are among the most water-efficient in the world.',
    mabel: 'Bolls are open. Gin can have them.',
  },
  {
    name: 'Sunflower',
    pic: 'sunflower',
    game: null,
    desc: 'Big yellow heads that track the sun until the seeds fill and the backs turn brown.',
    season: 'Summer crop. Sown September–December in temperate zones (earlier or in the dry season further north). Grown across New South Wales, Queensland and other grain regions.',
    days: 85,
    fact: 'Sunflowers are mainly grown for oil and birdseed; the heads should be harvested once the backs are yellow-brown and seed moisture is low enough to store without mould.',
    mabel: 'Heads are down. Seeds are in.',
  },
  {
    name: 'Pumpkin',
    pic: 'pumpkin',
    game: 'prize',
    desc: 'Heavy vines that sprawl across the ground and set hard-skinned fruit that stores for months.',
    season: 'Warm-season crop. Sown spring (September–December in most temperate areas; dry season in the tropics), harvested late summer to autumn. Grown widely from Queensland to Victoria and Western Australia.',
    days: 95,
    fact: 'Pumpkins need a long frost-free period (often 14–20 weeks) and well-drained soil; curing the fruit in the sun after harvest hardens the skin and improves storage life.',
    mabel: 'Pumpkins are off the vine. Heavy enough.',
  },
  {
    name: 'Chickpea',
    pic: 'chickpea',
    game: null,
    desc: 'Small bushy plants that fix nitrogen and fill pods with pale or brown seeds.',
    season: 'Winter pulse. Sown April–June, harvested September–December. Dominant in northern New South Wales and Queensland, with smaller areas in southern states.',
    days: 90,
    fact: 'Australia grows both desi (smaller, darker) and kabuli (larger, pale) chickpeas; the crop is mostly exported to South Asia and is sensitive to temperatures below about 15 °C during flowering.',
    mabel: 'Chickpeas are in. Beans for the bags.',
  },
  {
    name: 'Native Finger Lime',
    pic: 'finger-lime',
    game: null,
    desc: 'Thorny native citrus with elongated fruit filled with popping citrus pearls.',
    season: 'Subtropical native. Occurs wild in the rainforest edges of south-east Queensland and north-east New South Wales; cultivated more widely in warm temperate to subtropical zones. Fruit mainly summer to autumn.',
    days: 150,
    fact: 'Finger lime (Citrus australasica) is one of Australia’s six native citrus species; grafted trees fruit in a few years while seedlings can take up to 15, and the juice vesicles are the edible “caviar.”',
    mabel: 'Finger limes are ripe. Pearls for the patient.',
  },
];

// The card for one of the farm's crops, or null if it has none.
export function cardFor(id) {
  return CROP_CARDS.find((c) => c.game === id) || null;
}
