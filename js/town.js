// The town (v1.2): why you're growing things. Locals pin orders to the board at the Galah, filling
// them earns money and goodwill, and those build the town back up one place at a time. Also here:
// the splicing bench, the Galah's kitchen, the forest of giants, making the farm pretty, and Nell,
// who looks at all of it and says what to do next.
// Pure logic, no DOM and no 3D, tested in Node (tests/town.test.mjs). Every action simulates to t first.
import { FIELD_POS, tileAtSquare } from './farmland.js';
import { CROPS, CROP_ORDER, HYBRIDS } from './crops.js';
import { good, earn, seedPrice, inShop, buySeeds, RECIPES, canCook } from './economy.js';
import { HAND_EVERY, townStudyLeft } from './town-state.js';
import { glow, bounty, dollars, orderBonus, windfallBonus } from './works.js';
import {
  simulate, dayKey, plant, plantMany, isRipe, hoursLeft, growRate, favoured, book, seasonOf, SEASONS, SEASON_FAVOURS, HOUR, DAY,
} from './state.js';

export { emptyTown, cleanTown, HAND_EVERY, TOWN_STUDY_DAY, FOCUS_PER_ANSWER, townStudyLeft } from './town-state.js';

function hash(a, b) {
  let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b)) | 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const seedOf = (s) => Math.floor((s.created || 0) / 1000) | 0;
const round2 = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- the people
export const FOLK = {
  merv: { name: 'Merv', role: 'keeps the stall', colour: '#d8a24a' },
  dot: { name: 'Dot', role: 'runs the Galah', colour: '#e0705a' },
  pru: { name: 'Pru', role: 'retired seed scientist', colour: '#7ac07a' },
  ilse: { name: 'Ilse', role: 'makes boots', colour: '#b08060' },
  kev: { name: 'Kev', role: 'ice cream, mostly', colour: '#e8a8c8' },
  jan: { name: 'Jan', role: 'pumps and pipes', colour: '#6aa8d0' },
  bruno: { name: 'Bruno', role: 'lifeguard, optimist', colour: '#58c0c0' },
  viv: { name: 'Viv', role: 'projectionist', colour: '#a080d8' },
  stan: { name: 'Stan', role: 'stationmaster', colour: '#8a94a8' },
};

// ---------------------------------------------------------------- the town plan
// Each place needs some goodwill before anyone will help build it, then money and produce.
// who moves in (or comes back) with it, and starts pinning up orders of their own.
export const PROJECTS = [
  { id: 'stall', name: 'Farm-gate stall', need: 0, cash: 60, goods: { saltbush: 8 }, who: 'merv', perk: 'The stall pays 90% of the usual price, up from 80%.',
    text: 'Four posts, a striped awning and an honesty box. Merv says he will mind it. Merv says that about most things.', done: 'Merv has moved a chair in. He is calling it stocktake.' },
  { id: 'kitchen', name: 'The Galah’s kitchen', need: 8, cash: 80, goods: { sparkbeet: 6, saltbush: 6 }, who: 'dot', perk: 'Cook dishes from your crops. They sell by the plate while you’re away.',
    text: 'The roadhouse has not served a hot meal since the grill caught fire. Dot has a new grill and firm opinions.', done: 'The grill is lit. Dot would like you to know she did not need help.' },
  { id: 'bench', name: 'Splicing shed', need: 20, cash: 120, goods: { rattlebean: 10, sparkbeet: 6 }, who: 'pru', perk: 'Cross two crops: breed new ones, or improve the ones you have.',
    text: 'A glasshouse, a bench and a kettle. Pru retired from seeds eleven years ago and has been insufferable ever since.', done: 'Pru has labelled every drawer. One is labelled “do not”.' },
  { id: 'gate', name: 'Forest gate', need: 35, cash: 200, goods: { wheat: 24 }, who: null, perk: 'Opens the bare ground out east, where crops can be grown into giants.',
    text: 'East of the farm the soil goes strange and things do not stop growing. Best put a gate on it.', done: 'The gate is up. Something behind it is already leaning on it.' },
  { id: 'boots', name: 'Boot workshop', need: 60, cash: 350, goods: { duskspud: 20, rattlebean: 16 }, who: 'ilse', perk: 'Good boots tread lighter: sparks turn up twice as often.',
    text: 'Ilse can make a pair of boots that outlives you. She mentions this at the fitting.', done: 'Ilse has measured everyone’s feet and kept notes.' },
  { id: 'icecream', name: 'Ice-cream counter', need: 110, cash: 600, goods: { lantern: 12, saltbush: 40 }, who: 'kev', perk: 'A third dish on the Galah’s menu.',
    text: 'Fourteen flavours, three of them legal. Kev needs a counter and a freezer that hums in tune.', done: 'Kev is open. Today’s flavour is “pending”.' },
  { id: 'pump', name: 'Sprinkler tower', need: 190, cash: 900, goods: { wheat: 80, sparkbeet: 40 }, who: 'jan', perk: 'A watering lasts two days, not one.',
    text: 'Jan has found enough pipe to do the lot. Do not ask Jan where the pipe was.', done: 'It ticks. It sprays. A magpie has claimed it.' },
  { id: 'bath', name: 'Swimming bath', need: 320, cash: 1600, goods: { duskspud: 60, lantern: 30 }, who: 'bruno', perk: 'Everyone is in a better mood: orders pay 10% more.',
    text: 'Twenty-five metres of cold green water and a sign about bombing. The town has wanted this since 1961.', done: 'Bruno blew the whistle once and has not stopped smiling.' },
  { id: 'hall', name: 'Picture hall', need: 520, cash: 8000, goods: { rattlebean: 120, wheat: 160 }, who: 'viv', perk: 'A fourth order on the board.',
    text: 'One screen, forty seats, a piano. Viv owns two films and is not sure about the second.', done: 'Opening night sold out. The whole town came, which is forty seats.' },
  { id: 'station', name: 'Railway halt', need: 800, cash: 25000, goods: { lantern: 80, duskspud: 160, wheat: 240 }, who: 'stan', perk: 'Your crops reach the coast: orders pay 25% more again.',
    text: 'The line still runs. It just does not stop here. Stan has a flag, a whistle and a plan to change that.', done: 'The 4.10 stopped. People got off. One of them asked if this was the place with the glowing trees.' },
];
export const projectById = (id) => PROJECTS.find((p) => p.id === id);
export const has = (s, id) => !!s.town.built[id];
// The next place on the plan: they go up in order, so there's always one clear thing to aim for.
export function nextProject(s) {
  return PROJECTS.find((p) => !has(s, p.id)) || null;
}
// The crops a place asks for, less whatever helping hands have already brought.
export function goodsFor(s, p) {
  const given = s.town.given;
  return Object.fromEntries(Object.entries(p.goods).map(([id, n]) => [id, n - (given[id] || 0)]));
}
// What the next place still needs: { goodwill, cash, goods: { id: short } }, or null if nothing.
export function shortOf(s, p) {
  const out = { goodwill: Math.max(0, p.need - s.town.goodwill), cash: Math.max(0, Math.ceil(p.cash - s.cash)), goods: {} };
  for (const [id, n] of Object.entries(goodsFor(s, p))) if ((s.crate[id] || 0) < n) out.goods[id] = n - (s.crate[id] || 0);
  return out.goodwill || out.cash || Object.keys(out.goods).length ? out : null;
}
export function build(s, t, id) {
  simulate(s, t);
  const p = nextProject(s);
  if (!p || p.id !== id || shortOf(s, p)) return false;
  s.cash = round2(s.cash - p.cash);
  book(s, t, -p.cash, 'capital', p.name);
  for (const [g, n] of Object.entries(goodsFor(s, p))) s.crate[g] -= n;
  s.town.given = {};
  s.town.built[id] = t;
  // The run at the first town down the line starts when the train does (idle.js).
  if (id === 'station') { s.works.runFrom = s.econ.earned; s.works.runAt = t; }
  fillBoard(s, t);
  return true;
}

// ---------------------------------------------------------------- orders on the board
export const SWAP_H = 2; // an order can be swapped for another this often
export function orderSlots(s) { return has(s, 'hall') ? 4 : 3; }
export function payBonus(s) {
  return (has(s, 'bath') ? 1.1 : 1) * (has(s, 'station') ? 1.25 : 1) * (1 + 0.04 * stars(s)) * orderBonus(s);
}
// What could be asked for: anything this farm can grow or make today. Slow crops wait until the
// player has a few orders behind them.
export function orderable(s, t) {
  const d = s.town.delivered;
  const out = CROP_ORDER.filter((id) => {
    const c = CROPS[id];
    if (c.prize) return false;
    if (id === 'zipcress') return d < 25;
    if (c.parents) return !!s.town.found[id];
    if (c.season != null) return d >= 4 && c.season === seasonOf(t);
    return c.growH <= 3 || (c.growH <= 24 ? d >= 1 : c.growH <= 48 ? d >= 4 : d >= 7);
  });
  if (d >= 3 && s.econ.animals.chooks) out.push('egg');
  if (d >= 3 && s.econ.animals.goats) out.push('milk');
  if (d >= 6 && s.econ.animals.chooks) out.push('bread');
  return out;
}
const WHY = {
  merv: ['The stall looks bare and people have started making eye contact.', 'A bus is due. It has been due since March, but still.', 'Somebody asked if we had “anything”. I would like to say yes.', 'Stocktake. I found the stock. There was not any.'],
  dot: ['The lunch crowd is six people and they are early.', 'Specials board says “ask”. They keep asking.', 'I have promised a pie to a man with a very long memory.', 'It’s for soup. Everything is for soup if you wait.'],
  pru: ['For science. And tea.', 'Mine have started leaning towards the kettle. I need normal ones to compare.', 'I am proving someone wrong. He has passed on, but the principle stands.', 'I need a control group. Do not name them this time.'],
  ilse: ['Dye. You will not believe the brown.', 'I trade boots for dinner. It has been a good week for boots.', 'My apprentice eats like a shearer. She is nine.', 'For the window display. People look at the food, then at their boots.'],
  kev: ['New flavour. I’ll tell you after.', 'The freezer hums better when it is full.', 'Last batch set. That was the problem, it set.', 'It’s for a sundae. It’s Tuesday, but the name holds.'],
  jan: ['The pump crew works for food. I am the pump crew.', 'I fixed the council’s pipe. They paid me in thanks.', 'Swapping it for a valve. It is a very good valve.', 'Nobody asks a plumber to lunch, so I bring my own.'],
  bruno: ['Swim club barbecue. There are two of us, but we have ambitions.', 'You can’t dive on an empty stomach. You can’t dive on a full one. So, half.', 'Prizes for the bombing competition we do not have.', 'The kiosk needs something that is not a pie.'],
  viv: ['Snacks for the late showing. The film has no sound, so nothing crunchy. Ignore that.', 'The critic is coming. It’s Merv. He has asked for a hat.', 'Something to throw at the villain.', 'For the interval. It’s longer than the film.'],
  stan: ['The dining car has been running on biscuits.', 'For the coast. They have the sea, but they do not have these.', 'The driver will stop if there is lunch. That is the whole timetable.', 'Freight. I have always wanted to say freight.'],
};
const FIRST = [
  { good: 'saltbush', tiles: 2, who: 'merv', why: 'First thing off your farm in years. I’ll put it out the front where people can see it.' },
  { good: 'sparkbeet', tiles: 2, who: 'dot', why: 'I said I would never put beetroot on another burger. I have thought about it.' },
  { good: 'zipcress', tiles: 3, who: 'dot', why: 'Garnish. People feel looked after when there’s a leaf.' },
];
export function writeOrder(s, t) {
  const T = s.town;
  const k = T.seq++;
  const h = (n) => hash(seedOf(s) + k * 101, n);
  let id, tiles, who, why;
  if (k < FIRST.length) ({ good: id, tiles, who, why } = FIRST[k]);
  else {
    const pool = orderable(s, t);
    // Not something already on the board, if there's a choice.
    const fresh = pool.filter((g) => !T.orders.some((o) => o.good === g));
    const from = fresh.length ? fresh : pool;
    id = from[Math.floor(h(1) * from.length)];
    // Bigger asks as the town gets to know you, up to about a section of a paddock.
    const level = Math.sqrt(T.delivered);
    tiles = Math.max(2, Math.min(45, Math.round((2 + level * 1.7) * (0.7 + 0.8 * h(2)))));
    const folk = ['merv', 'dot'].concat(PROJECTS.filter((p) => p.who && has(s, p.id)).map((p) => p.who));
    who = folk[Math.floor(h(3) * folk.length)];
    why = WHY[who][Math.floor(h(4) * WHY[who].length)];
  }
  const c = CROPS[id];
  const qty = c ? tiles * c.yield : Math.max(2, Math.round(tiles / 2));
  // Orders pay well over the odds: half as much again, plus a bit for the trouble.
  const pay = Math.round(good(id).price * qty * (1.5 + 0.3 * h(5)) + 5);
  const goodwill = Math.round(4 + Math.min(16, Math.sqrt(good(id).price * qty)));
  return { id: `o${k}`, good: id, qty, pay, goodwill, who, why, at: t };
}
export function fillBoard(s, t) {
  while (s.town.orders.length < orderSlots(s)) s.town.orders.push(writeOrder(s, t));
  return s.town.orders;
}
// Orders keep pace with the farm: they pay by what a tile brings in and what it sells for.
export function orderPay(s, o) { return Math.round(o.pay * payBonus(s) * glow(s) * bounty(s)); }
export function canDeliver(s, o) { return (s.crate[o.good] || 0) >= o.qty; }
// Hands an order over. Another goes up in its place. Every fifth order comes with a spark.
export function deliverOrder(s, t, id) {
  simulate(s, t);
  const T = s.town;
  const k = T.orders.findIndex((o) => o.id === id);
  if (k < 0 || !canDeliver(s, T.orders[k])) return null;
  const o = T.orders[k];
  const pay = orderPay(s, o);
  s.crate[o.good] -= o.qty;
  earn(s, pay, t, 'sales', `Order for ${FOLK[o.who].name}: ${o.qty} ${good(o.good).name}`);
  T.goodwill += o.goodwill;
  T.delivered += 1;
  const spark = T.delivered % 5 === 0;
  if (spark) T.sparks += 1;
  T.orders.splice(k, 1);
  T.orders.splice(k, 0, writeOrder(s, t));
  fillBoard(s, t);
  return { order: o, pay, goodwill: o.goodwill, spark };
}
// Not today, thanks: swaps an order for a different one. No penalty, just not every five minutes.
export function swapOrder(s, t, id) {
  const T = s.town;
  const k = T.orders.findIndex((o) => o.id === id);
  if (k < 0 || t < T.swapAt) return false;
  T.orders.splice(k, 1, writeOrder(s, t));
  T.swapAt = t + SWAP_H * HOUR;
  return true;
}

// ---------------------------------------------------------------- helping hands
// One drops in about once a day (town-state.js), and studying brings more. A hand halves what one order
// asks for, once an order, for the same pay; or brings a tenth of each crop the next place needs, up to
// half of them. So study speeds the town up, and there's always some farming left to do.
export const HAND_PLACE = 0.1;
export const HAND_PLACE_MAX = 0.5;
export function canHelpOrder(s, o) { return s.town.hands > 0 && !o.helped && o.qty > 1 && !canDeliver(s, o); }
export function helpOrder(s, id) {
  const o = s.town.orders.find((x) => x.id === id);
  if (!o || !canHelpOrder(s, o)) return null;
  s.town.hands -= 1;
  const n = Math.floor(o.qty / 2);
  o.qty -= n;
  o.helped = true;
  return { order: o, n };
}
// What one hand would bring to the next place: { good: n }, only crops still short, or null if none.
export function handBrings(s, p) {
  const out = {};
  const S = shortOf(s, p);
  for (const [id, short] of Object.entries((S && S.goods) || {})) {
    const room = Math.floor(p.goods[id] * HAND_PLACE_MAX) - (s.town.given[id] || 0);
    const n = Math.min(Math.ceil(p.goods[id] * HAND_PLACE), room, short);
    if (n > 0) out[id] = n;
  }
  return Object.keys(out).length ? out : null;
}
export function helpPlace(s) {
  const p = nextProject(s);
  const got = p && s.town.hands > 0 ? handBrings(s, p) : null;
  if (!got) return null;
  s.town.hands -= 1;
  for (const [id, n] of Object.entries(got)) s.town.given[id] = (s.town.given[id] || 0) + n;
  return { place: p, got };
}

// ---------------------------------------------------------------- the splicing bench
export const TRAITS = {
  quick: { name: 'Quick', say: 'grows faster', each: '8% faster', from: ['herb', 'root'] },
  big: { name: 'Big', say: 'gives more', each: '15% bigger harvests', from: ['gourd', 'grain'] },
  bright: { name: 'Bright', say: 'leaves more sparks', each: 'more sparks', from: ['tuber', 'legume'] },
};
export const TRAIT_MAX = 5;
export const PARENT_QTY = 3; // of each crop, from the crate
const traitFrom = (id) => Object.keys(TRAITS).find((k) => TRAITS[k].from.includes(CROPS[id].family));
export function hybridOf(a, b) {
  return HYBRIDS.find((id) => { const [x, y] = CROPS[id].parents; return (x === a && y === b) || (x === b && y === a); }) || null;
}
// What crossing a with b would do. A pair that makes something new does that first; after that (or
// for any other pair) the first crop takes on what the second is good at.
export function splicePlan(s, a, b) {
  if (!CROPS[a] || !CROPS[b] || a === b || CROPS[a].prize || CROPS[b].prize) return null;
  const T = s.town;
  const hy = hybridOf(a, b);
  if (hy && !T.found[hy]) return { kind: 'new', crop: hy, cost: CROPS[hy].parents.some((p) => CROPS[p].parents) ? 6 : 2 };
  const trait = traitFrom(b);
  const now = ((T.strains[a] || {})[trait]) || 0;
  if (now >= TRAIT_MAX) return { kind: 'full', crop: a, trait, level: now, cost: 0 };
  return { kind: 'trait', crop: a, trait, level: now + 1, cost: now + 1 };
}
export function canSplice(s, a, b) {
  const p = splicePlan(s, a, b);
  return !!p && has(s, 'bench') && p.kind !== 'full' && s.town.sparks >= p.cost && (s.crate[a] || 0) >= PARENT_QTY && (s.crate[b] || 0) >= PARENT_QTY;
}
export const NEW_SEEDS = 4;
export function splice(s, t, a, b) {
  simulate(s, t);
  if (!canSplice(s, a, b)) return null;
  const T = s.town;
  const p = splicePlan(s, a, b);
  T.sparks -= p.cost;
  s.crate[a] -= PARENT_QTY;
  s.crate[b] -= PARENT_QTY;
  if (p.kind === 'new') {
    T.found[p.crop] = t;
    s.seeds[p.crop] = (s.seeds[p.crop] || 0) + NEW_SEEDS;
  } else {
    T.strains[a] = Object.assign({}, T.strains[a], { [p.trait]: p.level });
  }
  return p;
}

// ---------------------------------------------------------------- the Galah's kitchen
// Three things in a pot. Some pots are famous; the rest are Paddock Surprise.
// base is what a plate of it sells for on top of the ingredients.
export const MEALS = [
  { id: 'floater', name: 'Beet Floater', pot: ['sparkbeet', 'sparkbeet', 'wheat'], worth: 2.1, hint: 'Merv keeps asking for beetroot twice, on something bready.', review: '“It floated. I respect it.”', text: 'A beetroot pie, face down in more beetroot. Served with a serviette and a look.' },
  { id: 'damper', name: 'Midnight Damper', pot: ['wheat', 'wheat', 'saltbush'], worth: 2.3, hint: 'Campfire bread with a green sprig in it.', review: '“Tasted like a story my uncle tells.”', text: 'Cooked in the coals until it glows. Do not leave it in until it stops.' },
  { id: 'smashed', name: 'Smashed Spud on Ghost Toast', pot: ['duskspud', 'wheat', 'saltbush'], worth: 2.3, hint: 'City people pay double for a flattened vegetable on bread, with a leaf.', review: '“Nineteen dollars. I’ve told everyone.”', text: 'The toast is there. You just have to trust it.' },
  { id: 'parma', name: 'Parmageddon', pot: ['duskspud', 'rattlebean', 'wheat'], worth: 2.4, hint: 'Pub food without the chook: spud, bean and crumb.', review: '“It hangs off both sides of the plate and one side of the table.”', text: 'Half a paddock, crumbed. The other half is the chips.' },
  { id: 'lamington', name: 'Lantern Lamington', pot: ['lantern', 'wheat', 'wheat'], worth: 2.5, hint: 'A cake you could read by.', review: '“The coconut is a rumour. The glow is not.”', text: 'Lights the table. Also lights the person who ate it, for about an hour.' },
  { id: 'bisque', name: 'Billabong Bisque', pot: ['lantern', 'saltbush', 'rattlebean'], worth: 2.4, hint: 'Soup the colour of a waterhole: gourd, basil, beans.', review: '“Something looked back. Five stars.”', text: 'Stirred once, clockwise. Dot will not say what happens the other way.' },
  { id: 'salad', name: 'Fifteen-Minute Salad', pot: ['zipcress', 'zipcress', 'saltbush'], worth: 2.2, hint: 'For a customer in a hurry. All leaves, mostly quick ones.', review: '“Finished before I sat down.”', text: 'Eat it before it grows back.' },
  { id: 'rattle', name: 'Rattle and Hum', pot: ['rattlebean', 'rattlebean', 'sparkbeet'], worth: 2.3, hint: 'Beans, beans, and something electric.', review: '“I could hear my dinner from the car park.”', text: 'A stew you serve with a warning and a spoon with a rubber handle.' },
  { id: 'thunderstew', name: 'Thunder Down Undercooked', pot: ['thunderbeet', 'duskspud', 'zipcress'], worth: 2.8, hint: 'Needs a beet that rumbles.', review: '“The weather followed me home.”', text: 'Ready when it stops arguing.' },
  { id: 'moonpie', name: 'Moon Pie, Actual', pot: ['moonbasil', 'toastwheat', 'lantern'], worth: 3, hint: 'Moonlight in a crust that arrives already toasted.', review: '“I wept, but in a hospitality way.”', text: 'One slice each. The tide goes out when you cut it.' },
  { id: 'gravyboat', name: 'The Gravy Boat', pot: ['gravybean', 'gravybean', 'maracaspud'], worth: 3, hint: 'Twice the gravy, and a potato that keeps time.', review: '“All aboard.”', text: 'Seaworthy. We checked.' },
  { id: 'lastdisco', name: 'Last Disco at the Galah', pot: ['discogourd', 'frontbar', 'staticcress'], worth: 3.4, hint: 'A dance floor, a front bar, and something clinging to your jumper.', review: '“It was 1983 for about a minute.”', text: 'Revolves on the plate. Comes with a song nobody can name.' },
];
export const PLATES = 6; // plates to a pot
export function menuSlots(s) { return has(s, 'icecream') ? 3 : 2; }
const potKey = (pot) => [...pot].sort().join('+');
export function mealFor(pot) {
  const key = potKey(pot);
  return MEALS.find((m) => potKey(m.pot) === key) || null;
}
export function platePrice(pot) {
  const m = mealFor(pot);
  const raw = pot.reduce((a, id) => a + good(id).price, 0);
  return Math.max(2, Math.round((raw * 2 * (m ? m.worth : 1.3)) / PLATES));
}
// A pot takes two of each thing put in it.
export const PER_POT = 2;
export function potNeeds(pot) {
  const need = {};
  for (const id of pot) need[id] = (need[id] || 0) + PER_POT;
  return need;
}
export function canPot(s, pot) {
  return has(s, 'kitchen') && pot.length === 3 && s.town.menu.length < menuSlots(s) && pot.every((id) => CROPS[id] && !CROPS[id].prize)
    && Object.entries(potNeeds(pot)).every(([id, n]) => (s.crate[id] || 0) >= n);
}
export function cookPot(s, t, pot) {
  simulate(s, t);
  if (!canPot(s, pot)) return null;
  for (const [id, n] of Object.entries(potNeeds(pot))) s.crate[id] -= n;
  const m = mealFor(pot);
  const T = s.town;
  const id = m ? m.id : 'surprise';
  const isNew = !!m && !T.meals[id];
  T.meals[id] = (T.meals[id] || 0) + 1;
  if (isNew) { T.goodwill += 5; }
  const dish = { id, name: m ? m.name : 'Paddock Surprise', price: platePrice(pot), left: PLATES, prog: 0, plates: PLATES, needs: potNeeds(pot) };
  T.menu.push(dish);
  return { meal: m, dish, isNew };
}

// ---------------------------------------------------------------- the forest of giants
// Out east nothing stops growing. A giant takes seed, sparks and a pile of its own crop to feed it,
// then grows for a week and stands for good, dropping a few of its crop each day.
export const FOREST_SLOTS = 42;
export const GIANT_DAYS = 7;
export const GIANT_SPARKS = 2;
export const GIANT_FEED = 12;
export function giantAge(g, t) { return Math.max(0, Math.min(1, (t - g.t) / (GIANT_DAYS * DAY))); }
export function canGiant(s, id) {
  return has(s, 'gate') && !!CROPS[id] && !CROPS[id].prize && s.town.forest.length < FOREST_SLOTS
    && s.town.sparks >= GIANT_SPARKS && (s.crate[id] || 0) >= GIANT_FEED;
}
export function growGiant(s, t, id) {
  simulate(s, t);
  if (!canGiant(s, id)) return null;
  const used = new Set(s.town.forest.map((g) => g.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  s.town.sparks -= GIANT_SPARKS;
  s.crate[id] -= GIANT_FEED;
  const g = { slot, crop: id, t, got: 0 };
  s.town.forest.push(g);
  return g;
}
// Windfalls: a full-grown giant drops one of its crop every eight hours, kept under it until collected
// (two days' worth at most, so a long break isn't a jackpot and a short one isn't a chore).
export const WINDFALL_H = 8;
export const WINDFALL_MAX = 6;
export function windfallOf(g, t) {
  const from = Math.max(g.t + GIANT_DAYS * DAY, g.got || 0);
  return Math.max(0, Math.min(WINDFALL_MAX, Math.floor((t - from) / (WINDFALL_H * HOUR))));
}
export function windfalls(s, t) { return s.town.forest.reduce((a, g) => a + windfallOf(g, t), 0); }
export function gatherWindfalls(s, t) {
  const got = {};
  for (const g of s.town.forest) {
    const n = windfallOf(g, t) * windfallBonus(s);
    if (!n) continue;
    got[g.crop] = (got[g.crop] || 0) + n;
    s.crate[g.crop] = (s.crate[g.crop] || 0) + n;
    g.got = t;
  }
  return got;
}

// ---------------------------------------------------------------- making it pretty
// Spots Nell has her eye on, and what she'd put there. Anything can go anywhere; the thing she
// suggests for a spot counts for half as much again, because she's right.
export const DECOR = {
  sunflowers: { name: 'Sunflowers', cash: 30, pts: 2, text: 'They face the reactor, not the sun.' },
  bench: { name: 'Bench and parasol', cash: 45, pts: 3, text: 'For sitting on, and for being seen to sit on.' },
  scarecrow: { name: 'Scarecrow', cash: 40, pts: 2, text: 'The galahs visit him on weekends.' },
  hives: { name: 'Beehives', cash: 70, pts: 3, text: 'The honey is mild. The bees are not.' },
  bathtub: { name: 'Bathtub of lavender', cash: 60, pts: 3, text: 'The bath came from the pub. The pub has not noticed.' },
  spinners: { name: 'Wind spinners', cash: 55, pts: 3, text: 'Made from hubcaps. Nobody has claimed the hubcaps.' },
  arch: { name: 'Lantern arch', cash: 120, pts: 5, text: 'Walk under it at dusk and you will forgive people.' },
  piano: { name: 'Paddock piano', cash: 150, pts: 5, text: 'Out of tune, but only with other pianos.' },
  fountain: { name: 'Trough fountain', cash: 180, pts: 6, text: 'Recirculated. Like most of the gossip.' },
  bigthing: { name: 'The Big Pumpkin', cash: 400, pts: 10, text: 'Every town needs a Big Thing. It’s practically the law.' },
};
export const SPOTS = [
  { id: 'galah', name: 'Beside the Galah', suits: 'bench', why: 'People come out of the Galah and stand there holding a pie. Give them somewhere to sit.' },
  { id: 'southgate', name: 'The front gate', suits: 'arch', why: 'It’s the first thing anyone sees. Put a light over it and the whole lane looks invited.' },
  { id: 'west', name: 'By Mabel', suits: 'sunflowers', why: 'Mabel’s all steel out there. Something tall and yellow would soften her.' },
  { id: 'eastgate', name: 'The east gate', suits: 'spinners', why: 'The wind comes straight through that gap. We may as well get something out of it.' },
  { id: 'southwest', name: 'The west corner', suits: 'scarecrow', why: 'That corner reads empty from the farm camera. One upright thing would fix it.' },
  { id: 'dam', name: 'The dam bank', suits: 'piano', why: 'Sound carries over water. So does a bad idea, but I like this one.' },
  { id: 'southeast', name: 'The sunny corner', suits: 'hives', why: 'Warm, out of the wind and nobody walks past. The bees would thank you.' },
  { id: 'westgate', name: 'The west gate', suits: 'bathtub', why: 'Purple against the red dirt. Trust me on this.' },
  { id: 'north', name: 'Where the road comes in', suits: 'bigthing', why: 'If you’re going to have a Big Thing, have it where the bus can see it.' },
  { id: 'townsquare', name: 'The town end', suits: 'fountain', why: 'A town needs a middle. Water makes people stop, and then they talk.' },
];
export const spotById = (id) => SPOTS.find((x) => x.id === id);
export function decorate(s, t, spot, item) {
  simulate(s, t);
  const D = DECOR[item];
  if (!D || !spotById(spot) || s.town.decor[spot] === item || s.cash < D.cash) return false;
  s.cash = round2(s.cash - D.cash);
  book(s, t, -D.cash, 'capital', D.name);
  s.town.decor[spot] = item;
  return true;
}
export function clearSpot(s, spot) {
  if (!s.town.decor[spot]) return false;
  delete s.town.decor[spot];
  return true;
}
// How the farm looks, out of five stars: what's been put about, the mix of colour in the paddocks,
// how much is planted, the town and the forest.
export function beauty(s) {
  let decor = 0;
  for (const [spot, item] of Object.entries(s.town.decor)) {
    const D = DECOR[item];
    const S = spotById(spot);
    if (D && S) decor += D.pts * (S.suits === item ? 1.5 : 1);
  }
  // The same thing everywhere stops being charming.
  const items = Object.values(s.town.decor);
  const variety = items.length ? new Set(items).size / items.length : 1;
  decor *= 0.6 + 0.4 * variety;
  const crops = {};
  let n = 0;
  for (const p of s.fields) if (p.crop) { crops[p.crop] = (crops[p.crop] || 0) + 1; n++; }
  const kinds = Object.values(crops).filter((k) => k >= 4).length;
  const colour = Math.min(16, kinds * 2.5);
  const full = 14 * Math.min(1, n / (s.fields.length * 0.8));
  const town = Object.keys(s.town.built).length * 1.5;
  const forest = Math.min(15, s.town.forest.length);
  return { score: Math.round(decor + colour + full + town + forest), decor: Math.round(decor), colour: Math.round(colour), full: Math.round(full), town: Math.round(town), forest };
}
export function stars(s) { return Math.min(5, Math.floor(beauty(s).score / 16)); }
// The spot she'd do next and what she'd put there: the cheapest of her own ideas not done yet.
export function nellSpot(s) {
  return SPOTS.filter((S) => !s.town.decor[S.id] && (S.id !== 'townsquare' || Object.keys(s.town.built).length >= 5))
    .sort((a, b) => DECOR[a.suits].cash - DECOR[b.suits].cash)[0] || null;
}
// One piece of advice about the look of the place.
export function prettyAdvice(s) {
  const B = beauty(s);
  const planted = {};
  for (const p of s.fields) if (p.crop) planted[p.crop] = (planted[p.crop] || 0) + 1;
  const ids = Object.keys(planted).sort((a, b) => planted[b] - planted[a]);
  const total = ids.reduce((a, id) => a + planted[id], 0);
  if (!total) return 'Bare dirt has its fans. I’m not one. Get something in the ground and we’ll talk about colour.';
  if (ids.length === 1) return `It’s all ${CROPS[ids[0]].name}. Lovely, but it’s one note. Put a second colour in the paddock next to it.`;
  if (planted[ids[0]] / total > 0.6) return `${CROPS[ids[0]].name} is taking over. Cut a big paddock into sections and stripe it with ${CROPS[ids[1]].name}.`;
  if (B.colour < 10) return 'Good start. Tall things at the back, low things at the front, and never two pinks side by side.';
  if (B.decor < 15) return 'The paddocks are doing their bit. It’s the corners that let us down.';
  if (!s.town.forest.length && has(s, 'gate')) return 'Everything’s very flat, isn’t it? We need something enormous out east.';
  return 'I walked the lanes last night with the lights on. I wouldn’t change much. I’d change the bin.';
}

// ---------------------------------------------------------------- a head start
// A brand-new farm has a ripe patch left by whoever was here before, so the first minute has a
// harvest, a delivery and some money in it, not a three-hour wait.
export function starterPatch(s, t) {
  const ids = [];
  // Four rows of four in the front paddock, by the house: close enough together to pick in one go.
  const c = FIELD_POS[0].c + 6;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const i = tileAtSquare(c + k, FIELD_POS[0].r + r); if (i >= 0) ids.push(i); }
  ids.forEach((i, k) => {
    const id = k < 6 ? 'saltbush' : k < 11 ? 'sparkbeet' : 'zipcress';
    Object.assign(s.fields[i], { crop: id, growth: CROPS[id].growH, lastCrop: id });
  });
  fillBoard(s, t);
  return ids.length;
}

// ---------------------------------------------------------------- Nell
// Looks over the farm and says the single most useful thing to do now. Returns
// { id, say, label, act, ... }; the page turns act into a tap. The order matters: hand over what's
// done, take what's ready, keep the ground working, then build and tinker.
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function tilesNeeded(s, o) {
  const c = CROPS[o.good];
  if (!c) return 0;
  const each = Math.max(1, Math.floor(c.yield * bounty(s)));
  let coming = s.crate[o.good] || 0;
  for (const p of s.fields) if (p.crop === o.good) coming += each;
  return Math.max(0, Math.ceil((o.qty - coming) / each));
}
// The machines and the line have their own suggestions; idle.js, which is built on this file, hands them in.
let foreman = null;
export function setForeman(fn) { foreman = fn; }
export function advice(s, t) {
  const crew = foreman ? foreman(s, t) : {};
  const T = s.town;
  const F = s.fields;
  const out = [];
  const add = (id, say, label, act, more = {}) => out.push(Object.assign({ id, say, label, act }, more));
  // The big moments go first, or a full crate and a full board of orders would hide them for good. Only
  // the very first place waits its turn, because handing over the first orders is how you learn them.
  const ready = T.orders.find((o) => canDeliver(s, o));
  const P = nextProject(s);
  const build = P && !shortOf(s, P) ? [`build-${P.id}`, `We’ve got everything for the ${P.name.replace(/^The /, '')}. Shall we?`, 'Build it', 'build', { project: P.id }] : null;
  if (build && (!ready || T.built.stall)) add(...build);
  if (crew.line) out.push(crew.line);
  if (ready) add('deliver', `${FOLK[ready.who].name}’s order is sitting in the crate. ${ready.qty} ${good(ready.good).name}, ${dollars(orderPay(s, ready))}.`, 'Deliver it', 'deliver', { order: ready.id });
  if (build && ready && !T.built.stall) add(...build);
  const ripe = F.filter(isRipe).length;
  // With the Rustler about, a few ripe tiles are already being seen to.
  if (ripe > (crew.picks || 0)) add('harvest', ripe === 1 ? 'There’s one ripe out there. It’s waving.' : `${ripe} ripe and glowing. Go on, that’s the good bit.`, 'Harvest', 'harvest');
  // A helping hand: finish an order with it if that does it, otherwise put it towards the next place.
  if (T.hands > 0) {
    const o = T.orders.find((x) => canHelpOrder(s, x) && (s.crate[x.good] || 0) >= Math.ceil(x.qty / 2));
    if (o) add('hand', `There’s a helping hand going spare. It’d finish ${FOLK[o.who].name}’s order right now.`, 'Use it', 'handorder', { order: o.id });
    else if (P && T.goodwill >= P.need && handBrings(s, P)) add('hand', `There’s a helping hand going spare. It’d bring some of the crops for the ${P.name.replace(/^The /, '')}.`, 'Use it', 'handplace');
    else if (T.hands >= 3) {
      const big = T.orders.filter((x) => canHelpOrder(s, x)).sort((x, y) => y.pay - x.pay)[0];
      if (big) add('hand', `There are ${T.hands} neighbours about with nothing to do. One could bring half of ${FOLK[big.who].name}’s order.`, 'Send one', 'handorder', { order: big.id });
    }
  }
  const empties = F.filter((p) => !p.crop).length;
  if (empties) {
    // Plant for an order first: the soonest to be ready among those not already in the ground.
    const want = T.orders.filter((o) => CROPS[o.good]).map((o) => ({ o, n: tilesNeeded(s, o) })).filter((x) => x.n > 0)
      .sort((a, b) => CROPS[a.o.good].growH - CROPS[b.o.good].growH);
    for (const { o, n } of want) {
      const have = s.seeds[o.good] || 0;
      const buy = Math.max(0, n - have);
      const cost = buy ? seedPrice(o.good, t) * buy : 0;
      if (buy && (!inShop(o.good, t, s) || s.cash < cost)) continue;
      if (n > empties) continue;
      add(`plant-${o.id}`, `${FOLK[o.who].name} wants ${o.qty} ${good(o.good).name}. ${plural(n, 'tile')} more would cover it.${buy ? ` Seed’s $${cost}.` : ''}`, buy ? `Buy and plant ${n}` : `Plant ${n}`, 'plantfor', { order: o.id });
      break;
    }
  }
  if (crew.buy) out.push(crew.buy);
  const dry = F.filter((p) => p.crop && !isRipe(p) && !(p.wetUntil > t)).length;
  if (dry) add('water', `${dry === 1 ? 'One’s' : `${dry} are`} looking dry. A drink and they’ll grow half as fast again.`, 'Water all', 'water');
  const fall = windfalls(s, t);
  if (fall >= 4 && !crew.fetches) add('windfall', `The giants have been dropping things. ${fall} on the ground so far.`, 'Gather them', 'windfall');
  if (has(s, 'kitchen') && T.menu.length === 0) {
    const m = MEALS.find((x) => T.meals[x.id] && canPot(s, x.pot));
    if (m) add('cook', `The Galah’s menu is empty and we can do a ${m.name}.`, 'Cook it', 'cook', { pot: m.pot });
    else if (CROP_ORDER.filter((id) => !CROPS[id].prize && (s.crate[id] || 0) >= PER_POT).length >= 2) add('pot', 'Dot’s grill is cold. Chuck three things in a pot and see what happens.', 'To the kitchen', 'tab', { tab: 'kitchen' });
  }
  const seeds = CROP_ORDER.reduce((a, id) => a + (s.seeds[id] || 0), 0);
  if (empties >= 6 && empties > (crew.picks || 0) && seeds >= 4) add('fill', `${empties} tiles are still grass and there’s ${plural(seeds, 'seed')} in the tin.`, 'Plant more', 'plant');
  if (has(s, 'bench') && T.sparks >= 2) {
    const pair = HYBRIDS.map((id) => CROPS[id].parents).find(([a, b]) => { const p = splicePlan(s, a, b); return p && p.kind === 'new' && canSplice(s, a, b); });
    if (pair) add('splice', `${T.sparks} sparks in the jar, and Pru’s got that look. Something in the crate wants crossing.`, 'To the bench', 'tab', { tab: 'splice' });
  }
  const spot = nellSpot(s);
  if (spot && T.delivered >= 2 && s.cash > DECOR[spot.suits].cash * 2 + (P ? Math.min(P.cash, 200) * 0.3 : 0)) add(`pretty-${spot.id}`, spot.why, `${DECOR[spot.suits].name}, $${DECOR[spot.suits].cash}`, 'decor', { spot: spot.id, item: spot && spot.suits });
  if (has(s, 'gate') && T.sparks >= GIANT_SPARKS) {
    const id = CROP_ORDER.filter((c) => canGiant(s, c)).pop();
    if (id) add('giant', `Feed ${GIANT_FEED} ${CROPS[id].name} to the forest and one of them won’t stop growing.`, 'To the forest', 'tab', { tab: 'forest' });
  }
  if (P && T.goodwill >= P.need) {
    const S = shortOf(s, P);
    const g = S && Object.entries(S.goods)[0];
    if (S) add('saving', `Next in town: ${P.name}. ${g ? `We’re ${g[1]} ${good(g[0]).name} short${S.cash ? ` and ${dollars(S.cash)} shy` : ''}.` : `We’re ${dollars(S.cash)} short.`}`, 'See the plan', 'tab', { tab: 'town' });
  }
  if (crew.ahead) out.push(crew.ahead);
  // Nothing pressing: say when the next thing's ready. Study is only brought up with people who study
  // (Will, Dec 25: the game stands on its own); everyone else is told to go and put the kettle on.
  let soon = null;
  for (const p of F) if (p.crop && !isRipe(p)) { const h = hoursLeft(p, t, growRate(s, p, t)); if (!soon || h < soon.h) soon = { h, id: p.crop }; }
  const lead = soon ? `All in hand. ${CROPS[soon.id].name} is next.` : 'All quiet.';
  if (!s.study || !(s.study.tries > 0 || s.study.focusMin > 0)) {
    add('rest', `${lead} Put the kettle on. The farm will keep.`, 'The Works', 'works', { hours: soon ? soon.h : null });
    return out;
  }
  const gap = P ? P.need - T.goodwill : 0;
  const ask = gap > 0 ? `${gap} more goodwill and we can start on the ${P.name.replace(/^The /, '')}. Every right answer is one.`
    : `Good time for a few questions${soon ? ' while it grows' : ''}. ${plural(HAND_EVERY - T.learn, 'right answer')} and somebody turns up to help.`;
  add('rest', `${lead} ${townStudyLeft(T, dayKey(t)) ? ask : `Good time for a few questions${soon ? ' while it grows' : ''}.`}`, 'Study', 'study', { hours: soon ? soon.h : null });
  return out;
}
export const SNOOZE_MIN = 20;
export function nextStep(s, t) {
  const list = advice(s, t);
  return list.find((a) => !((s.town.snooze[a.id] || 0) > t)) || list[list.length - 1];
}
export function snooze(s, t, id) {
  for (const [k, v] of Object.entries(s.town.snooze)) if (v < t) delete s.town.snooze[k];
  s.town.snooze[id] = t + SNOOZE_MIN * 60000;
}
// "Plant for this order": buys whatever seed is short and puts it in the first empty tiles, all in
// the paddock with the most room so it lands in one patch.
export function plantForOrder(s, t, id, roomiest) {
  simulate(s, t);
  const o = s.town.orders.find((x) => x.id === id);
  if (!o || !CROPS[o.good]) return null;
  const n = tilesNeeded(s, o);
  const empty = s.fields.map((p, i) => (p.crop ? -1 : i)).filter((i) => i >= 0);
  if (!n || empty.length < n) return null;
  const buy = Math.max(0, n - (s.seeds[o.good] || 0));
  if (buy && !buySeeds(s, t, o.good, buy)) return null;
  const at = (roomiest ? roomiest(n) : null) || empty.slice(0, n);
  return { crop: o.good, n: plantMany(s, t, at, o.good), tiles: at, bought: buy };
}

export { SEASONS, SEASON_FAVOURS, seasonOf, favoured };
