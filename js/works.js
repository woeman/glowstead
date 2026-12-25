// The Works (v1.4): the farm's machines, which pick, plant, sell and cook while nobody is looking, and
// the Line, the run of small towns down the railway that the farm lights up one at a time.
// This file is only the numbers: what each machine does at each level and what it costs. It knows
// nothing about the rest of the game, so state.js can use it. What the machines actually do each hour,
// and buying them, is in idle.js. Tested in tests/idle.test.mjs.

import { areaSpeed, areaGlow, areaOrders } from './areas-state.js';

// Levels go up for good (until the machines go down the line). lift: how much dearer each level is.
export const WORKS = {
  rover: { name: 'The Rustler', base: 80, lift: 1.38,
    text: 'A ride-on mower with arms. Picks what’s ripe, replants it and has never once asked about lunch.' },
  van: { name: 'The co-op van', base: 120, lift: 1.38,
    text: 'Sells what you don’t need, day and night. Holds back what the orders, the town and the kitchen want.' },
  drip: { name: 'Drip lines', base: 700, lift: 1.55,
    text: 'Water under every row, all the time. Everything on the farm grows faster.' },
  heap: { name: 'The Big Heap', base: 1000, lift: 1.55,
    text: 'Compost. It steams, it hums, and it makes every harvest bigger. Do not lean on it.' },
  grill: { name: 'Dot’s apprentice', base: 500, lift: 1.6, needs: 'kitchen',
    text: 'Puts the same dishes back on when they sell out, and serves them faster than Dot would like.' },
  kelpie: { name: 'The kelpie’s round', base: 900, lift: 1, max: 1, needs: 'gate',
    text: 'She fetches the windfalls from under the giants. She was doing it anyway, but now she brings them back.' },
  tune: { name: 'Tune Mabel', base: 6000, lift: 2.6,
    text: 'A quarter-turn of the red valve. Everything you sell comes up brighter and fetches more.' },
};
export const WORK_IDS = Object.keys(WORKS);

export const ROVER_TILES = 4; // tiles an hour, a level
export const VAN_GOODS = 30; // goods an hour, a level
export const DRIP_EACH = 0.08;
export const HEAP_EACH = 0.1;
export const GRILL_EACH = 0.5;
export const TUNE_EACH = 1.25;
export const STEPS = [10, 25, 50, 100, 150, 200]; // the Rustler and the van double at each of these levels
export const GOODWILL_EACH = 0.02; // every hundred goodwill, the locals talk you up this much

export function emptyWorks(t) {
  return {
    lv: {}, // { machine: level }
    off: {}, // machines having a rest: { machine: true }
    plan: 'mix', // what the Rustler plants: 'mix' or 'same'
    at: t, // when the machines last did a round
    prog: {}, // part-done work carried to the next round
    line: 0, // towns lit
    lit: [], // when each was
    runAt: t, // when this run at the next town began
    runFrom: 0, // what the farm had earned in all by then
    auto: 0, // dollars the machines have brought in, ever
  };
}
export function cleanWorks(old, t) {
  const base = emptyWorks(t);
  if (!old || typeof old !== 'object') return base;
  const out = Object.assign({}, base, old);
  for (const [k, v] of Object.entries(base)) {
    if (Array.isArray(v)) { if (!Array.isArray(out[k])) out[k] = v; }
    else if (v && typeof v === 'object') { if (!out[k] || typeof out[k] !== 'object') out[k] = v; }
    else if (typeof v === 'number' && !Number.isFinite(out[k])) out[k] = v;
  }
  return out;
}

export const level = (s, k) => (s.works && s.works.lv[k]) || 0;
const doubled = (L) => 2 ** STEPS.filter((x) => L >= x).length;
export const nextStepLevel = (L) => STEPS.find((x) => x > L) || null;
export const running = (s, k) => level(s, k) > 0 && !s.works.off[k];
const perk = (s, id) => LINE.findIndex((x) => x.id === id) < (s.works ? s.works.line : 0);

// What this week's visitor and weather add (calendar.js): state.js keeps s.fx up to date as time passes.
export const fx = (s, k) => (s.fx && s.fx[k]) || 1;

export const roverRate = (s, L = level(s, 'rover')) => ROVER_TILES * L * doubled(L) * (perk(s, 'sundown') ? 2 : 1) * fx(s, 'machines');
export const vanRate = (s, L = level(s, 'van')) => VAN_GOODS * L * doubled(L) * fx(s, 'machines');
export const speed = (s) => (1 + DRIP_EACH * level(s, 'drip')) * (perk(s, 'twodog') ? 1.1 : 1) * fx(s, 'grow') * areaSpeed(s);
export const bounty = (s) => 1 + HEAP_EACH * level(s, 'heap');
export const plateRate = (s) => (1 + GRILL_EACH * level(s, 'grill')) * fx(s, 'plates');
export const plateBonus = (s) => (perk(s, 'biscuit') ? 2 : 1);
export const orderBonus = (s) => (perk(s, 'copper') ? 1.25 : 1) * fx(s, 'orders') * areaOrders(s);
export const windfallBonus = (s) => (perk(s, 'echo') ? 2 : 1);
// What everything sells for, times this: Mabel's tuning, the towns down the line and a good name.
export const glow = (s) => TUNE_EACH ** level(s, 'tune') * LINE_GLOW ** (s.works ? s.works.line : 0)
  * (1 + GOODWILL_EACH * Math.floor(((s.town && s.town.goodwill) || 0) / 100)) * fx(s, 'glow') * areaGlow(s);

export function workCost(s, k, L = level(s, k)) {
  const W = WORKS[k];
  const raw = W.base * W.lift ** L * (k === 'tune' && perk(s, 'drinks') ? 0.75 : 1);
  // Two or three figures that are easy to read, never more pennies than sense.
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
}
export const maxed = (s, k) => !!WORKS[k].max && level(s, k) >= WORKS[k].max;

// ---------------------------------------------------------------- the Line
// Once the train stops here, the glow can go down the line. When the farm has earned enough since the
// last one, the machines and the cash go on the train and light up the next town for good. Lit towns
// never go out. What stays: the paddocks and what's in them, the crate, the town, the forest, everything
// bred, cooked and put about, the animals and the tractor.
export const LINE_GLOW = 1.5;
export const LINE = [
  { id: 'kettle', name: 'Kettle Siding', starts: { rover: 5 }, perk: 'The Rustler starts each run at level 5.',
    text: 'Eleven houses and a kettle the size of a car. Nobody knows who boils it.', done: 'The kettle is lit from inside now. It looks like a moon with a handle.' },
  { id: 'ninety', name: 'Ninety Mile', starts: { van: 5 }, perk: 'The van starts each run at level 5.',
    text: 'A wireless mast and nobody living there. The train stops anyway, out of manners.', done: 'The mast is lit to the tip. Somebody has asked what the rent is.' },
  { id: 'twodog', name: 'Two Dog Flat', perk: 'Everything grows 10% faster, for good.',
    text: 'Population: two dogs, and a woman who works for them.', done: 'The dogs stayed up all night looking at it. So did she.' },
  { id: 'biscuit', name: 'Lower Biscuit', perk: 'Plates at the Galah sell for double.',
    text: 'There is no Upper Biscuit. It was finished in 1974.', done: 'The bakery glows. The scones were always like that.' },
  { id: 'copper', name: 'Copper Bend', perk: 'Orders pay 25% more.',
    text: 'It has its own stationmaster. Stan respects her enormously and would like that kept quiet.', done: 'She has written the time it came on in the book, to the second, and underlined it.' },
  { id: 'mirage', name: 'Mirage', starts: { drip: 5, heap: 5 }, perk: 'Drip lines and the Big Heap start each run at level 5.',
    text: 'People drive towards it for hours. It is real, but it understands the confusion.', done: 'You can see it from a long way off now, and it is still there when you arrive.' },
  { id: 'sundown', name: 'Sundown Crossing', perk: 'The Rustler works twice as fast.',
    text: 'The boom gate comes down at sunset whether there is a train or not. It likes the look of it.', done: 'The gate now comes down for our lights as well. The locals leave early.' },
  { id: 'tinroof', name: 'Tin Roof', starts: { rover: 10, van: 10 }, perk: 'The Rustler and the van start each run at level 10.',
    text: 'One roof, very large, with a town under it. Rain is a public event.', done: 'They have lit the underside. It is the best ceiling in the state.' },
  { id: 'echo', name: 'Echo Gap', perk: 'Giants drop twice as much.',
    text: 'Say anything out loud here and it comes back slightly improved.', done: 'They cheered when it came on. They are still cheering.' },
  { id: 'brolga', name: 'Brolga Bend', starts: { drip: 10, heap: 10 }, perk: 'Drip lines and the Big Heap start each run at level 10.',
    text: 'The line bends so the train won’t disturb the dancing. Nobody has asked the birds.', done: 'The brolgas danced under the lamps. One of them took a bow.' },
  { id: 'drinks', name: 'Last Drinks', perk: 'Tuning Mabel costs a quarter less.',
    text: 'The final pub before the coast. It has been calling last drinks since 1926.', done: 'They have rung the bell and put the lights up. Nobody has gone home.' },
  { id: 'halcyon', name: 'Port Halcyon', perk: 'The whole line is lit, from the back of beyond to the sea.',
    text: 'The big city on the coast. It has lights of its own, but it has seen ours and gone quiet.', done: 'The Meridian Tower came up green at a quarter past nine. Every ship in the harbour sounded its horn.' },
];
export function stopAt(k) {
  if (LINE[k]) return LINE[k];
  const n = k - LINE.length + 1;
  return { id: `beyond${n}`, name: `Beyond, stop ${n}`, perk: 'Another light on the map.',
    text: 'Past the edge of Stan’s map. He has drawn a small train in the margin and is following that.', done: 'Another one. Stan has started a second map.' };
}
// What the farm has to earn on this run before stop k can be lit.
export const LINE_FIRST = 250000;
export const LINE_LIFT = 3;
export function stopNeeds(k) {
  const raw = LINE_FIRST * LINE_LIFT ** k;
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
}
// The levels a run starts with, from the towns already lit.
export function startLevels(line) {
  const out = {};
  for (let k = 0; k < Math.min(line, LINE.length); k++) for (const [m, L] of Object.entries(LINE[k].starts || {})) out[m] = Math.max(out[m] || 0, L);
  return out;
}

// Money that can get very big, short enough for a phone: $950, $12,400, $1.24M, $3.05B.
const BIG = [[1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M']];
export function short(n) {
  const v = Math.abs(n);
  for (const [x, u] of BIG) if (v >= x * 0.9995) { const k = v / x; return `${n < 0 ? '−' : ''}${k >= 1000 ? Math.round(k).toLocaleString('en-AU') : k.toFixed(k < 10 ? 2 : k < 100 ? 1 : 0)}${u}`; }
  if (v >= 1e5) return `${n < 0 ? '−' : ''}${Math.round(v / 1000)}K`;
  return Math.round(n).toLocaleString('en-AU');
}
export const dollars = (n) => (n < 0 ? `−$${short(-n)}` : `$${short(n)}`);
