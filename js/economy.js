// The farm economy (v1.1): selling, the weekly market, the kitchen, animals, deals and the fair.
// Pure logic, no DOM, tested in Node. Every action brings the farm up to time t first.
// Prices are whole dollars where the player sees them. Nothing here can take cash below zero.
import { CROPS, mustFind } from './crops.js';
import { headlinesFor } from './gazette-lines.js';
import {
  simulate, harvest, water, plant, weekIndex, seasonOf, fairOpen, HANDS, ANIMALS, INSURE_PREMIUM, TRACTOR_PRICE,
  emptyEcon, dayKey, studyDays, cashRate, loanRate, pestFamily, PESTS, SEASONS, book, INCOME, COSTS, WEEK, weekStart, isRipe,
} from './state.js';

// Everything that can sit in the crate, with its usual price.
const MADE = {
  egg: { name: 'Eggs', one: 'egg', price: 3, glow: '#fff2c8' },
  milk: { name: 'Goat milk', one: 'milk', price: 5, glow: '#f4f4ff' },
  pear: { name: 'Glowpears', one: 'glowpear', price: 4, glow: '#d8ff8a' },
  flour: { name: 'Flour', one: 'bag of flour', price: 9, glow: '#fff8e8' },
  bread: { name: 'Bread', one: 'loaf', price: 16, glow: '#ffcf8a' },
  cheese: { name: 'Cheese', one: 'cheese', price: 14, glow: '#ffe89a' },
  soup: { name: 'Pumpkin soup', one: 'soup', price: 20, glow: '#ffb35a' },
};
export function good(id) {
  if (CROPS[id]) return { name: CROPS[id].name, price: CROPS[id].price, glow: CROPS[id].glow };
  return MADE[id] || { name: id, price: 1, glow: '#ffffff' };
}

// Raw stuff turned into something worth more. Each one is a single tap.
export const RECIPES = {
  flour: { name: 'Mill flour', makes: 'flour', needs: { wheat: 3 } },
  bread: { name: 'Bake bread', makes: 'bread', needs: { flour: 1, egg: 1 } },
  cheese: { name: 'Make cheese', makes: 'cheese', needs: { milk: 2 } },
  soup: { name: 'Cook pumpkin soup', makes: 'soup', needs: { lantern: 1, milk: 1 } },
};

function hash(a, b) {
  let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b)) | 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
function idNum(id) {
  let h = 7;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 31) | 0;
  return h;
}

// ---- The market ----
export const STALL_SHARE = 0.8; // the farm-gate stall pays 80% of the usual price, however much you sell
export const MARKET_DEPTH = 20; // each 20 sold in a week pulls the market price down by a half again

// ---- The Glowstead Gazette: the editor's tip, the cash rate and the budget ----
// Each week the editor tips one crop. Everyone plants it, so the price is up this week
// and there's a glut the week after.
const TIPPABLE = ['saltbush', 'sparkbeet', 'rattlebean', 'wheat', 'duskspud', 'lantern'];
export function tipFor(t) {
  return TIPPABLE[Math.floor(hash(weekIndex(t), 900) * TIPPABLE.length)];
}
function tipEffect(t, id) {
  const lastWeek = tipFor(t - 7 * 24 * 3600 * 1000);
  return (tipFor(t) === id ? 1.2 : 1) * (lastWeek === id ? 0.6 : 1);
}
// Each season's federal budget helps or hurts one kind of crop, and sometimes seed costs.
export const BUDGETS = [
  { head: 'Drought relief for grain growers', text: 'Grain sells for 20% more this season.', family: 'grain', price: 1.2, seeds: 1 },
  { head: 'Fuel excise goes up', text: 'Seeds cost 10% more this season.', family: null, price: 1, seeds: 1.1 },
  { head: 'Pulses push for healthier soils', text: 'Beans and peas sell for 25% more this season.', family: 'legume', price: 1.25, seeds: 1 },
  { head: 'Levy on oversized produce', text: 'Gourds and melons sell for 10% less this season.', family: 'gourd', price: 0.9, seeds: 1 },
  { head: 'Fresh food rebate', text: 'Herbs sell for 20% more, and seeds are 10% cheaper.', family: 'herb', price: 1.2, seeds: 0.9 },
  { head: 'A steady-as-she-goes budget', text: 'No changes for farms this season.', family: null, price: 1, seeds: 1 },
];
export function budgetFor(t) {
  const season = Math.floor(weekIndex(t) / 2);
  return BUDGETS[Math.floor(hash(season, 950) * BUDGETS.length)];
}
function budgetEffect(t, id) {
  const B = budgetFor(t);
  return CROPS[id] && B.family === CROPS[id].family ? B.price : 1;
}
// A farming lesson a week, in the Gazette.
export const LESSONS = [
  'Every crop goes through the same steps: ready the soil, sow, water, keep the pests off, harvest, then sell or store.',
  'Rotate. Roots one season, grain the next, then beans to put the goodness back.',
  'Seed and wages come out of your pocket weeks before the harvest pays. That gap is called working capital.',
  'Quick crops pay often but small. Slow crops pay big but rarely. Eggs and milk pay a little every day.',
  'Watering early in a crop’s life does the most good, as it grows faster for longer.',
  'When everyone grows the editor’s tip, there is too much of it, and the price falls. Growing what others don’t can pay better.',
  'A contract locks in a price before harvest. You give up a lucky high price to be safe from a low one.',
  'Insurance costs a little every week so that a bad week doesn’t cost a lot.',
  'Turning wheat into flour and flour into bread is called value adding. Each step is worth more than the last.',
  'A loan lets you buy the tractor now and pay from the extra crops later, as long as the extra beats the interest.',
];

// What the Gazette prints about the market this week.
export function gazette(t) {
  return {
    tip: tipFor(t), glut: tipFor(t - 7 * 24 * 3600 * 1000), pest: pestFamily(t), pestName: PESTS[pestFamily(t)],
    cashRate: cashRate(t), loanRate: loanRate(t), budget: budgetFor(t), season: SEASONS[seasonOf(t)],
    lesson: LESSONS[((weekIndex(t) % LESSONS.length) + LESSONS.length) % LESSONS.length],
  };
}

// ---- The week ahead: what the Gazette hints is coming, so you can plan before it arrives ----
// Everything here is worked out from the same calendar as the real thing, so the hints come true.
// Crops take time to grow, so a farmer who reads the outlook can sow for next week's buyers today.
export function outlook(t) {
  const next = t + WEEK;
  const wk = weekIndex(t);
  const newSeason = Math.floor((wk + 1) / 2) !== Math.floor(wk / 2);
  // The cash rate is reviewed every four weeks.
  const block = Math.floor(wk / 4);
  const reviewIn = (block + 1) * 4 - wk;
  const nowRate = cashRate(t);
  const nextRate = cashRate(t + reviewIn * WEEK);
  const o = {
    tip: tipFor(next), // the crop buyers will want next week
    glutNext: tipFor(t), // this week's tip is next week's glut
    pest: pestFamily(next), pestName: PESTS[pestFamily(next)],
    newSeason, season: SEASONS[seasonOf(next)], budget: budgetFor(next),
    reviewIn, rateMove: nextRate > nowRate ? 'up' : nextRate < nowRate ? 'down' : 'hold',
    blake: miseWants(next),
  };
  o.headlines = headlinesFor(o, wk);
  return o;
}

// This week's demand for a good: the same for everyone. A random 0.7x to 1.5x,
// moved by the editor's tip (and last week's glut) and the season's budget.
export function demand(t, id) {
  return Math.round((0.7 + 0.8 * hash(weekIndex(t), idNum(id))) * tipEffect(t, id) * budgetEffect(t, id) * 100) / 100;
}

// Your own planting moves the price too: when one crop takes more than a quarter of the
// planted beds and tiles, buyers nearby are swamped with it and pay less, at the stall and the market.
export function plantedShare(s, id) {
  const all = s.plots.concat(s.fields || []).filter((p) => p.crop);
  if (all.length < 4) return 0;
  return all.filter((p) => p.crop === id).length / all.length;
}
export function glut(s, id) {
  return 1 - 0.6 * Math.max(0, plantedShare(s, id) - 0.25);
}
function soldThisWeek(s, t) {
  const E = s.econ;
  if (E.sold.week !== weekIndex(t)) E.sold = { week: weekIndex(t), n: {} };
  return E.sold.n;
}
// The market price of the next one, after what you've already sold this week.
export function marketPrice(s, t, id) {
  const n = soldThisWeek(s, t)[id] || 0;
  return good(id).price * demand(t, id) * glut(s, id) / (1 + n / MARKET_DEPTH);
}
// The farm-gate stall in town pays a little better once it has a proper roof on it.
export function stallShare(s) {
  return s.town && s.town.built.stall ? 0.9 : STALL_SHARE;
}
export function quote(s, t, id, qty, where) {
  if (where === 'stall') return Math.round(good(id).price * stallShare(s) * glut(s, id) * qty);
  const done = soldThisWeek(s, t)[id] || 0;
  let total = 0;
  for (let k = 0; k < qty; k++) total += good(id).price * demand(t, id) * glut(s, id) / (1 + (done + k) / MARKET_DEPTH);
  return Math.round(total);
}

export function earn(s, dollars, t, kind = 'sales', what = 'Sales') {
  const E = s.econ;
  book(s, t, dollars, kind, what);
  const before = Math.floor(E.earned / 100);
  s.cash += dollars;
  E.earned += dollars;
  if (!E.marks.firstSale) { E.marks.firstSale = true; E.farmXP += 10; }
  E.farmXP += 5 * (Math.floor(E.earned / 100) - before);
}

// Sell qty of a good at the stall or the market. Returns the dollars, or 0.
export function sell(s, t, id, qty, where) {
  simulate(s, t);
  qty = Math.min(qty, s.crate[id] || 0);
  if (qty <= 0) return 0;
  const dollars = quote(s, t, id, qty, where);
  s.crate[id] -= qty;
  if (where !== 'stall') soldThisWeek(s, t)[id] = (soldThisWeek(s, t)[id] || 0) + qty;
  earn(s, dollars, t, 'sales', `${qty} ${good(id).name} at the ${where === 'stall' ? 'stall' : 'market'}`);
  return dollars;
}

// Sell the whole crate at the stall in one tap (the "while you were away" choice). Prize pumpkins stay.
export function stallValue(s) {
  return Object.entries(s.crate).reduce((sum, [id, n]) => sum + (n > 0 ? Math.round(good(id).price * stallShare(s) * glut(s, id) * n) : 0), 0);
}
export function sellAllAtStall(s, t) {
  let total = 0;
  for (const [id, n] of Object.entries(s.crate)) if (n > 0) total += sell(s, t, id, n, 'stall');
  return total;
}

// The market runner sells what is in a good week (demand at least 1.1x).
export function runnerSells(s, t) {
  if (!s.econ.hands.runner) return 0;
  let total = 0;
  for (const [id, n] of Object.entries(s.crate)) if (n > 0 && demand(t, id) >= 1.1) total += sell(s, t, id, n, 'market');
  return total;
}

// ---- Seeds ----
export function seedPrice(id, t) {
  const b = t != null ? budgetFor(t).seeds : 1;
  return Math.max(1, Math.round(CROPS[id].price * (mustFind(id) ? 2 : CROPS[id].prize ? 1 : 0.8) * b));
}
// A spliced or stray crop is only sold once this farm has bred or found it (s is the save; without it, never).
export function inShop(id, t, s) {
  const c = CROPS[id];
  if (c && mustFind(id)) return !!(s && s.town && s.town.found[id]);
  return c && (c.season == null || c.season === seasonOf(t));
}
export function buySeeds(s, t, id, n = 1) {
  simulate(s, t);
  const cost = seedPrice(id, t) * n;
  if (!inShop(id, t, s) || s.cash < cost) return false;
  s.cash -= cost;
  book(s, t, -cost, 'seeds', `${n} ${CROPS[id].name} seed${n > 1 ? 's' : ''}`);
  s.seeds[id] = (s.seeds[id] || 0) + n;
  return true;
}

// ---- The kitchen ----
export function canCook(s, rid) {
  const R = RECIPES[rid];
  return !!R && Object.entries(R.needs).every(([id, n]) => (s.crate[id] || 0) >= n);
}
export function cook(s, t, rid) {
  simulate(s, t);
  if (!canCook(s, rid)) return false;
  const R = RECIPES[rid];
  for (const [id, n] of Object.entries(R.needs)) s.crate[id] -= n;
  s.crate[R.makes] = (s.crate[R.makes] || 0) + 1;
  return true;
}

// ---- Animals and the orchard ----
export function animalCount(s, k) {
  return k === 'trees' ? s.econ.animals.trees.length : s.econ.animals[k];
}
export function buyAnimal(s, t, k) {
  simulate(s, t);
  const A = ANIMALS[k];
  if (!A || animalCount(s, k) >= A.max || s.cash < A.price) return false;
  s.cash -= A.price;
  book(s, t, -A.price, 'capital', `A ${A.one}`);
  if (k === 'trees') s.econ.animals.trees.push(0);
  else s.econ.animals[k] += 1;
  return true;
}

// ---- Deals: contracts, storm cover, the tractor and the hands ----
// Two contract offers a week, the same for everyone: a fixed price now for goods by Sunday.
export function offers(t) {
  const w = weekIndex(t);
  const pool = ['wheat', 'saltbush', 'duskspud', 'sparkbeet', 'egg', 'bread', 'flour', 'cheese', 'lantern', 'rattlebean'];
  return [0, 1].map((k) => {
    const id = pool[Math.floor(hash(w, 300 + k) * pool.length)];
    const qty = 4 + Math.floor(hash(w, 400 + k) * 3) * 4;
    const price = Math.round(good(id).price * qty * 1.15);
    return { id: `${w}-${k}`, good: id, qty, price, week: w };
  }).filter((o, k, all) => k === 0 || o.good !== all[0].good);
}
export function acceptContract(s, t, offer) {
  simulate(s, t);
  const E = s.econ;
  if (offer.week !== weekIndex(t) || E.contracts.some((c) => c.id === offer.id)) return false;
  E.contracts.push(Object.assign({}, offer, { done: null }));
  return true;
}
export function deliver(s, t, id) {
  simulate(s, t);
  const c = s.econ.contracts.find((x) => x.id === id && !x.done);
  if (!c || (s.crate[c.good] || 0) < c.qty) return false;
  s.crate[c.good] -= c.qty;
  c.done = 'delivered';
  earn(s, c.price, t, 'contract', `Contract: ${c.qty} ${good(c.good).name}`);
  s.econ.farmXP += 10;
  return true;
}

export function insure(s, t, renew) {
  simulate(s, t);
  const E = s.econ;
  if (E.insured !== weekIndex(t)) {
    if (s.cash < INSURE_PREMIUM) return false;
    s.cash -= INSURE_PREMIUM;
    book(s, t, -INSURE_PREMIUM, 'premium', 'Storm cover');
    E.insured = weekIndex(t);
  }
  E.renew = !!renew;
  return true;
}

export function buyTractor(s, t, onLoan) {
  simulate(s, t);
  const E = s.econ;
  if (E.tractor) return false;
  if (onLoan) { E.loan += TRACTOR_PRICE; book(s, t, TRACTOR_PRICE, 'loan', 'Borrowed for the tractor'); book(s, t, -TRACTOR_PRICE, 'capital', 'Tractor'); }
  else if (s.cash >= TRACTOR_PRICE) { s.cash -= TRACTOR_PRICE; book(s, t, -TRACTOR_PRICE, 'capital', 'Tractor'); }
  else return false;
  E.tractor = true;
  E.farmXP += 10;
  return true;
}
export function repay(s, t, dollars) {
  simulate(s, t);
  const E = s.econ;
  const pay = Math.min(dollars, s.cash, E.loan);
  if (pay <= 0) return 0;
  s.cash = Math.round((s.cash - pay) * 100) / 100;
  E.loan = Math.round((E.loan - pay) * 100) / 100;
  book(s, t, -pay, 'loan', 'Loan repaid');
  if (E.loan <= 0.005) { E.loan = 0; if (!E.marks.loanRepaid) { E.marks.loanRepaid = true; E.farmXP += 20; } }
  return pay;
}

export function hire(s, t, k, on) {
  simulate(s, t);
  const H = HANDS[k];
  if (!H) return false;
  if (on && !s.econ.hands[k]) {
    if (s.cash < H.wage) return false;
    s.cash -= H.wage; // the first week's wage up front
    book(s, t, -H.wage, 'wages', `${H.name}'s wage`);
  }
  s.econ.hands[k] = !!on;
  return true;
}

// ---- The county fair ----
export const PRIZES = [150, 80, 40];
export const RIBBONS = ['Blue ribbon', 'Red ribbon', 'Yellow ribbon'];
// The other growers' pumpkins at this fair, the same for everyone.
export function rivals(t) {
  const w = weekIndex(t);
  return [0, 1, 2].map((k) => Math.round(170 + 150 * hash(w, 500 + k))).sort((a, b) => b - a);
}
export function enterFair(s, t) {
  simulate(s, t);
  const E = s.econ;
  const w = weekIndex(t);
  if (!fairOpen(t) || E.fairs[w] || !E.pumpkins.length) return null;
  const kg = Math.max(...E.pumpkins);
  E.pumpkins.splice(E.pumpkins.indexOf(kg), 1);
  const place = rivals(t).filter((r) => r > kg).length; // 0 is first
  const out = { kg, place, prize: PRIZES[place] || 0, ribbon: RIBBONS[place] || null };
  E.fairs[w] = out;
  if (out.prize) earn(s, out.prize, t, 'prize', `${out.ribbon} at the fair`);
  if (out.ribbon) { E.ribbons.push({ week: w, ribbon: out.ribbon, kg }); E.farmXP += [40, 25, 15][place]; }
  return out;
}

// ---- Supplying Blake's restaurant (the Mise hook) ----
// Each week Blake's kitchen wants three things and pays a quarter over the usual price,
// up to 10 of each. Deliveries are written for Mise to read later.
export const MISE_PREMIUM = 1.25;
export const MISE_MAX = 10;
export function miseWants(t) {
  const pool = ['saltbush', 'egg', 'milk', 'bread', 'cheese', 'duskspud', 'flour', 'soup', 'pear', 'sparkbeet'];
  const w = weekIndex(t);
  const out = [];
  for (let k = 0; out.length < 3 && k < 20; k++) {
    const id = pool[Math.floor(hash(w, 600 + k) * pool.length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function miseRoom(s, t, id) {
  const E = s.econ;
  if (E.mise.week !== weekIndex(t)) E.mise = { week: weekIndex(t), n: {} };
  return MISE_MAX - (E.mise.n[id] || 0);
}
export function supplyMise(s, t, id, qty) {
  simulate(s, t);
  if (!miseWants(t).includes(id)) return 0;
  qty = Math.min(qty, s.crate[id] || 0, miseRoom(s, t, id));
  if (qty <= 0) return 0;
  const dollars = Math.round(good(id).price * MISE_PREMIUM * qty);
  s.crate[id] -= qty;
  s.econ.mise.n[id] = (s.econ.mise.n[id] || 0) + qty;
  earn(s, dollars, t, 'sales', `${qty} ${good(id).name} to Blake's kitchen`);
  return dollars;
}

// ---- What the farm is worth, and the XP that counts for the class competition ----
export function netWorth(s) {
  const E = s.econ || emptyEcon(0);
  let v = s.cash || 0;
  for (const [id, n] of Object.entries(s.crate)) if (n > 0) v += good(id).price * n;
  v += E.pumpkins.length * 30;
  if (E.tractor) v += 300;
  v += E.animals.chooks * 25 + E.animals.goats * 60 + E.animals.trees.length * 45;
  return Math.round(v - E.loan);
}
// XP is mostly study. Farm milestones and the weekly challenge add at most a tenth on top of
// study XP (the same cap as Margin), so a farm left to run by itself can't win.
export const FARM_XP_CAP = 0.1;
export function totalXP(s) {
  const st = s.study.xp || 0;
  return st + Math.min(s.econ ? s.econ.farmXP : 0, Math.floor(st * FARM_XP_CAP));
}
// A short check code over the XP, days studied and right answers. With no server it only stops
// casual editing; the real check is a short quiz in class for the top few.
export function checkCode(xp, days, right, date) {
  let h = 0x811c9dc5;
  for (const ch of `glow|${xp}|${days}|${right}|${date}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return (h >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(-6);
}
export function profile(s, t) {
  const xp = totalXP(s);
  const days = studyDays(s);
  const right = s.study.right || 0;
  const date = dayKey(t);
  return {
    game: 'glowstead', xp, studyXP: s.study.xp || 0, farmXP: xp - (s.study.xp || 0),
    studyDays: days, right, tries: s.study.tries || 0, netWorth: netWorth(s),
    ribbons: (s.econ ? s.econ.ribbons : []).length, date, updated: t,
    code: checkCode(xp, days, right, date),
  };
}

// ---- The books: a week's profit and loss, cash in and out, and a small balance sheet ----
// Profit counts what was earned and what it cost to earn it. Cash counts money in and out,
// so buying a tractor or a tile is cash out but not a cost: the farm still owns it.
// Interest added to the loan is a cost that takes no cash yet.
export function books(s, t, week = weekIndex(t)) {
  const from = weekStart(week), to = from + WEEK;
  const rows = (s.econ.ledger || []).filter((r) => r.t >= from && r.t < to);
  const income = {}, costs = {};
  let cashIn = 0, cashOut = 0;
  for (const r of rows) {
    if (INCOME[r.k]) income[r.k] = (income[r.k] || 0) + r.a;
    if (COSTS[r.k]) costs[r.k] = (costs[r.k] || 0) - r.a;
    if (!r.n) { if (r.a > 0) cashIn += r.a; else cashOut -= r.a; }
  }
  const totalIn = Object.values(income).reduce((a, b) => a + b, 0);
  const totalCost = Object.values(costs).reduce((a, b) => a + b, 0);
  return { week, income, costs, revenue: totalIn, expenses: totalCost, profit: totalIn - totalCost, cashIn, cashOut, net: cashIn - cashOut, rows };
}
// Day by day cash in and out over the last seven days, for a small chart.
export function cashDays(s, t) {
  const out = [];
  const day = 24 * 3600 * 1000;
  const end = Math.ceil(t / day) * day;
  for (let k = 6; k >= 0; k--) {
    const a = end - (k + 1) * day, b = end - k * day;
    let i = 0, o = 0;
    for (const r of s.econ.ledger || []) if (!r.n && r.t >= a && r.t < b) { if (r.a > 0) i += r.a; else o -= r.a; }
    out.push({ at: a, in: Math.round(i), out: Math.round(o) });
  }
  return out;
}
// What the farm owns and owes. Growing crops count as stock, at their share of grown.
export function balance(s) {
  const E = s.econ;
  let stock = 0;
  for (const [id, n] of Object.entries(s.crate)) if (n > 0) stock += good(id).price * n;
  stock += E.pumpkins.length * 30;
  let growing = 0;
  for (const p of s.plots.concat(s.fields || [])) {
    if (!p.crop) continue;
    const c = CROPS[p.crop];
    growing += c.price * c.yield * Math.min(1, p.growth / c.growH);
  }
  const kit = (E.tractor ? 300 : 0) + E.animals.chooks * 25 + E.animals.goats * 60 + E.animals.trees.length * 45;
  const assets = s.cash + stock + growing + kit;
  return { cash: s.cash, stock: Math.round(stock), growing: Math.round(growing), kit, assets: Math.round(assets), loan: E.loan, equity: Math.round(assets - E.loan) };
}

// ---- The shed computer: a mini coding exercise ----
// Students build a rule by tapping pieces together, and see it as code. Rules run over the
// field tiles every time the farm is opened, so automating a chore is the reward. Nothing is
// ever evaluated as real code: the pieces are a fixed list, checked here.
export const WHENS = {
  ripe: { code: 'tile.isRipe', say: 'the crop is ripe' },
  dry: { code: '!tile.isWatered', say: 'a growing crop is dry' },
  empty: { code: 'tile.isEmpty', say: 'the tile is empty' },
  tired: { code: "tile.soil === 'tired'", say: 'an empty tile has tired soil' },
};
export const THENS = {
  harvest: { code: 'harvest(tile)' },
  water: { code: 'water(tile)' },
  plant: { code: "plant(tile, '{crop}')" },
};
export const MAX_RULES = 3;
export function ruleCode(r) {
  const then = THENS[r.then].code.replace('{crop}', r.crop ? CROPS[r.crop].name : '?');
  return `if (${WHENS[r.when].code}) {\n  ${then};\n}`;
}
// Checks a rule the way a compiler would, with a message a student can learn from.
export function checkRule(r) {
  if (!WHENS[r.when] || !THENS[r.then]) return 'SyntaxError: pick a condition and an action.';
  if (r.then === 'plant' && !CROPS[r.crop]) return "TypeError: plant() needs a crop, like plant(tile, 'Dust Wheat').";
  if (r.then === 'plant' && !(r.when === 'empty' || r.when === 'tired')) return 'Error: a tile has to be empty before you can plant in it.';
  if (r.then === 'harvest' && r.when !== 'ripe') return 'Error: harvest() only works when tile.isRipe is true.';
  if (r.then === 'water' && (r.when === 'empty' || r.when === 'tired')) return 'Error: there is nothing in an empty tile to water.';
  if (r.then === 'water' && r.when === 'ripe') return 'Error: a ripe crop has finished growing, so water does nothing.';
  return null;
}
export function addRule(s, r) {
  const E = s.econ;
  E.rules = E.rules || [];
  if (E.rules.length >= MAX_RULES || checkRule(r)) return false;
  E.rules.push({ when: r.when, then: r.then, crop: r.then === 'plant' ? r.crop : null });
  if (!E.marks.firstRule) { E.marks.firstRule = true; E.farmXP += 15; }
  return true;
}
// Runs every rule over every owned tile, in order. Returns what the rules did.
export function runRules(s, t) {
  simulate(s, t);
  const did = { harvest: 0, water: 0, plant: 0 };
  for (const r of s.econ.rules || []) {
    if (checkRule(r)) continue;
    s.fields.forEach((p, i) => {
      if (!p.owned) return;
      const empty = !p.crop;
      const ok = r.when === 'ripe' ? isRipe(p)
        : r.when === 'dry' ? !!p.crop && !isRipe(p) && !(p.wetUntil > t)
        : r.when === 'empty' ? empty
        : empty && (p.soil == null ? 1 : p.soil) < 0.95;
      if (!ok) return;
      if (r.then === 'harvest' && harvest(s, t, i, 'fields')) did.harvest++;
      if (r.then === 'water' && water(s, t, i, 'fields')) did.water++;
      if (r.then === 'plant' && plant(s, t, i, r.crop, 'fields')) did.plant++;
    });
  }
  return did;
}

// ---- The weekly challenge on the shed computer ----
// A new one each Monday (Sydney time): either write a rule, or ask the farm's own books a
// question in SQL. Finishing it gives bonus XP once a week, inside the farm's share of XP.
export const CHALLENGE_XP = 20;
export const QUERY_AGGS = { sum: 'SUM(amount)', count: 'COUNT(*)' };
export const QUERY_KINDS = ['sales', 'seeds', 'wages', 'contract', 'capital'];
const CHALLENGES = [
  { type: 'rule', ask: 'Write a rule that waters every dry crop.', want: { when: 'dry', then: 'water' } },
  { type: 'query', ask: 'How much did you make from sales this week? Ask the books.', want: { agg: 'sum', kind: 'sales' } },
  { type: 'rule', ask: 'Write a rule that rests tired soil by planting beans in it.', want: { when: 'tired', then: 'plant', family: 'legume' } },
  { type: 'query', ask: 'How many separate sales did you make this week?', want: { agg: 'count', kind: 'sales' } },
  { type: 'rule', ask: 'Write a rule that harvests anything ripe.', want: { when: 'ripe', then: 'harvest' } },
  { type: 'query', ask: 'How much did seed cost you this week?', want: { agg: 'sum', kind: 'seeds' } },
  { type: 'query', ask: 'How much did you spend on things the farm keeps, like land and animals?', want: { agg: 'sum', kind: 'capital' } },
];
export function challengeFor(t) {
  const w = weekIndex(t);
  return Object.assign({ week: w }, CHALLENGES[((w % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length]);
}
export function querySQL(q) {
  return `SELECT ${QUERY_AGGS[q.agg] || '?'}\nFROM ledger\nWHERE kind = '${q.kind || '?'}'\n  AND week = this_week;`;
}
// Runs a query on the farm's own ledger. No real SQL engine: just the pieces offered.
export function runQuery(s, t, q) {
  const from = weekStart(weekIndex(t)), to = from + WEEK;
  const rows = (s.econ.ledger || []).filter((r) => r.k === q.kind && r.t >= from && r.t < to);
  if (q.agg === 'count') return rows.length;
  return Math.round(rows.reduce((a, r) => a + r.a, 0) * 100) / 100;
}
function ruleMatches(r, want) {
  return r.when === want.when && r.then === want.then && (!want.family || (r.crop && CROPS[r.crop].family === want.family));
}
// Marks the week's challenge done if the attempt meets it. Returns true the first time.
export function tryChallenge(s, t, attempt) {
  const C = challengeFor(t);
  const E = s.econ;
  E.challenges = E.challenges || {};
  if (E.challenges[C.week]) return false;
  const ok = C.type === 'rule'
    ? (E.rules || []).some((r) => ruleMatches(r, C.want)) || (attempt && ruleMatches(attempt, C.want) && !checkRule(attempt))
    : !!attempt && attempt.agg === C.want.agg && attempt.kind === C.want.kind;
  if (!ok) return false;
  E.challenges[C.week] = true;
  E.farmXP += CHALLENGE_XP;
  return true;
}
export function challengeDone(s, t) {
  return !!(s.econ.challenges && s.econ.challenges[weekIndex(t)]);
}
