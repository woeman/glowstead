// What the machines do each hour, buying them, and lighting the towns down the line (v1.4). The numbers
// are in works.js. Importing this file sets the machines going: it hands its worker to state.js, which
// calls it as time passes, whether the farm is open or not.
// Pure logic, no DOM, tested in Node (tests/idle.test.mjs). Every action simulates to t first.
import { CROPS, CROP_ORDER, mustFind } from './crops.js';
import {
  simulate, setCrew, reap, emptyPlot, strainOf, isRipe, growRate, book, START_CASH, HOUR,
} from './state.js';
import { good, earn, stallShare, glut, inShop, seedPrice } from './economy.js';
import { specialNeeds } from './story.js';
import { areaNeeds } from './areas.js';
import { has, nextProject, goodsFor, tilesNeeded, gatherWindfalls, setForeman } from './town.js';
import {
  WORKS, WORK_IDS, level, running, maxed, workCost, roverRate, vanRate, glow, bounty, plateRate, plateBonus, fx, emptyWorks, startLevels, stopNeeds, stopAt, dollars,
} from './works.js';

const round2 = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- the Rustler
// What to plant next. Wanted first: what the orders and the next place in town are still short of. Then
// the crops that bring in the most for the time and the picking they take, none over a quarter of the
// ground, and never the same family twice running on a tile. So left alone it farms the way the
// Gazette says to. Slow, dear crops win while the Rustler is slow; quick ones once it isn't.
export const SHARE = 0.25;
export const SEED_CARE = 25; // buys seed only while the cash is at least this many times its price
function planner(s, t) {
  const F = s.fields;
  const count = {};
  let planted = 0;
  for (const p of F) if (p.crop) { count[p.crop] = (count[p.crop] || 0) + 1; planted++; }
  const lapH = F.length / Math.max(1, roverRate(s)); // how long it takes to get right round the farm
  const price = {};
  const canGet = (id) => {
    if ((s.seeds[id] || 0) > 0) return true;
    if (price[id] === undefined) price[id] = inShop(id, t, s) ? seedPrice(id, t) : Infinity;
    return s.cash >= price[id] * SEED_CARE;
  };
  const ranked = CROP_ORDER.filter((id) => { const c = CROPS[id]; return !c.prize && (!mustFind(id) || (s.town && s.town.found[id])); })
    .map((id) => {
      const c = CROPS[id];
      const h = c.growH / growRate(s, { crop: id, traits: strainOf(s, id) }, t);
      const seed = c.seedsBack ? 0 : seedPrice(id, t);
      return { id, family: c.family, score: (c.price * c.yield - seed) / (h + lapH) };
    }).sort((a, b) => b.score - a.score);
  // Enough for every order and the next place in town together, so filling one never starves the other.
  const want = {};
  if (s.town) {
    const need = {};
    for (const o of s.town.orders.concat(specialNeeds(s))) need[o.good] = (need[o.good] || 0) + o.qty;
    const P = nextProject(s);
    if (P) for (const [id, n] of Object.entries(goodsFor(s, P))) need[id] = (need[id] || 0) + n;
    for (const [id, n] of Object.entries(areaNeeds(s))) need[id] = (need[id] || 0) + n;
    for (const [id, qty] of Object.entries(need)) if (CROPS[id]) want[id] = tilesNeeded(s, { good: id, qty });
  }
  const cap = Math.max(4, F.length * SHARE);
  return {
    pick(p) {
      if (s.works.plan === 'same' && p.lastCrop && canGet(p.lastCrop)) return p.lastCrop;
      for (const id of Object.keys(want)) if (want[id] > 0 && canGet(id)) return id;
      let second = null;
      for (const r of ranked) {
        if ((count[r.id] || 0) >= cap || !canGet(r.id)) continue;
        if (r.family !== p.last) return r.id;
        if (!second) second = r.id;
      }
      return second;
    },
    sown(id) { count[id] = (count[id] || 0) + 1; if (want[id]) want[id]--; },
    picked(id) { count[id] -= 1; },
    price,
  };
}
function sow(s, t, i, plan) {
  const p = s.fields[i];
  const id = plan.pick(p);
  if (!id) return false;
  if (!(s.seeds[id] > 0)) {
    s.cash = round2(s.cash - plan.price[id]);
    book(s, t, -plan.price[id], 'seeds', 'Seed for the Rustler', false, true);
    s.seeds[id] = (s.seeds[id] || 0) + 1;
  }
  s.seeds[id] -= 1;
  s.fields[i] = Object.assign(emptyPlot(p), { crop: id, traits: strainOf(s, id) });
  plan.sown(id);
  return true;
}
function rove(s, t, h, result) {
  const W = s.works;
  const rate = roverRate(s);
  // Part of a tile carries over to the next round, but an idle hour isn't saved up.
  W.prog.rover = Math.min((W.prog.rover || 0) + rate * h, Math.max(1, rate * Math.max(h, 0.05)));
  let n = Math.floor(W.prog.rover + 1e-9);
  if (n < 1) return;
  const plan = planner(s, t);
  const F = s.fields;
  for (let i = 0; i < F.length && n > 0; i++) {
    if (!isRipe(F[i]) || CROPS[F[i].crop].prize) continue;
    const crop = F[i].crop;
    const got = reap(s, i, t, 'fields', true);
    plan.picked(crop);
    if (result.hours < 0.05) (result.tiles || (result.tiles = [])).push([i, crop]); // for the farm to show, live
    result.picked[crop] = (result.picked[crop] || 0) + got.amount;
    sow(s, t, i, plan);
    n--; W.prog.rover--;
  }
  // Time left over goes on ground that's still grass.
  for (let i = 0; i < F.length && n > 0; i++) {
    if (F[i].crop) continue;
    if (!sow(s, t, i, plan)) break;
    result.sown = (result.sown || 0) + 1;
    n--; W.prog.rover--;
  }
}

// ---------------------------------------------------------------- the van
// What it leaves in the crate: what the orders and the next place want, and enough of everything for
// the kitchen, the splicing bench and a giant.
export const HOLD = 30;
export function holdBack(s) {
  const keep = {};
  if (s.town) {
    for (const o of s.town.orders.concat(specialNeeds(s))) keep[o.good] = (keep[o.good] || 0) + o.qty;
    const P = nextProject(s);
    if (P) for (const [id, n] of Object.entries(goodsFor(s, P))) keep[id] = (keep[id] || 0) + n;
  }
  for (const [id, n] of Object.entries(areaNeeds(s))) keep[id] = (keep[id] || 0) + n;
  for (const c of s.econ.contracts) if (!c.done) keep[c.good] = (keep[c.good] || 0) + c.qty;
  return keep;
}
function drive(s, t, h, result) {
  const W = s.works;
  const rate = vanRate(s);
  W.prog.van = Math.min((W.prog.van || 0) + rate * h, Math.max(1, rate * Math.max(h, 0.05)));
  let room = Math.floor(W.prog.van + 1e-9);
  if (room < 1) return;
  const keep = holdBack(s);
  // Dearest first, so a van that can't keep up at least carries the good stuff.
  const load = Object.keys(s.crate).filter((id) => s.crate[id] > (keep[id] || 0) + HOLD).sort((a, b) => good(b).price - good(a).price);
  let paid = 0;
  for (const id of load) {
    const n = Math.min(room, s.crate[id] - (keep[id] || 0) - HOLD);
    if (n <= 0) break;
    paid += good(id).price * stallShare(s) * glut(s, id) * n;
    s.crate[id] -= n;
    room -= n;
    W.prog.van -= n;
    result.vanSold = (result.vanSold || 0) + n;
  }
  if (!paid) return;
  // Cents carry over, so short rounds don't round every sale down.
  const due = paid * glow(s) + (W.prog.cents || 0);
  const whole = Math.floor(due);
  W.prog.cents = due - whole;
  if (!whole) return;
  earn(s, whole, t, 'sales', 'The van’s rounds', true);
  W.auto += whole;
  result.vanPaid = (result.vanPaid || 0) + whole;
}

setCrew((s, t, h, result) => {
  if (running(s, 'rover')) rove(s, t, h, result);
  if (running(s, 'kelpie') && s.town.forest.length) {
    for (const n of Object.values(gatherWindfalls(s, t))) result.fell = (result.fell || 0) + n;
  }
  if (running(s, 'van')) drive(s, t, h, result);
});

// ---------------------------------------------------------------- what it all brings in
// Dollars an hour the farm makes by itself, from what's in the ground now. An estimate: weather, pests
// and prices move it about. bump asks "and with one more level of this?"
export function hourly(s, t, bump = null, by = 1) {
  if (bump) {
    const lv = s.works.lv;
    const had = lv[bump];
    lv[bump] = (had || 0) + by;
    const v = hourly(s, t);
    if (had == null) delete lv[bump]; else lv[bump] = had;
    return v;
  }
  let picks = 0, units = 0, value = 0;
  if (running(s, 'rover')) {
    // Bare tiles count as what grew there last: the Rustler will have them planted again directly.
    const n = {};
    for (const p of s.fields) { const id = p.crop || p.lastCrop; if (id && !CROPS[id].prize) n[id] = (n[id] || 0) + 1; }
    const more = 1.1 * bounty(s);
    const tractor = s.econ.tractor ? 1 : 0;
    for (const id of Object.keys(n)) {
      const c = CROPS[id];
      const perH = n[id] / Math.max(0.05, c.growH / growRate(s, { crop: id, traits: strainOf(s, id) }, t));
      const each = c.yield * more + tractor;
      picks += perH;
      units += perH * each;
      value += perH * each * c.price * glut(s, id);
    }
    const keepUp = picks ? Math.min(1, roverRate(s) / picks) : 0;
    units *= keepUp;
    value *= keepUp;
  }
  let out = 0;
  if (running(s, 'van') && units) out += value * Math.min(1, vanRate(s) / units) * stallShare(s) * glow(s);
  if (s.town) for (const d of s.town.menu) if (d.left > 0) out += d.price * (running(s, 'grill') ? plateRate(s) : fx(s, 'plates')) * glow(s) * plateBonus(s);
  return out;
}
// What's holding the farm up, in a word: 'rover' (more is ripe than it can pick), 'van' (more is picked
// than it can sell) or null when both keep up.
export function heldUp(s, t) {
  const ripe = s.fields.reduce((a, p) => a + (isRipe(p) ? 1 : 0), 0);
  if (running(s, 'rover') && ripe > Math.max(12, roverRate(s) * 1.5)) return 'rover';
  const keep = holdBack(s);
  const spare = Object.entries(s.crate).reduce((a, [id, n]) => a + Math.max(0, n - (keep[id] || 0) - HOLD), 0);
  if (running(s, 'van') && spare > Math.max(60, vanRate(s) * 1.5)) return 'van';
  return null;
}

// ---------------------------------------------------------------- buying
export const unlocked = (s, k) => !WORKS[k].needs || has(s, WORKS[k].needs);
// What the next n levels cost. n = 0 means as many as the cash runs to (at least one, to show a price).
export function quoteWork(s, k, n = 1) {
  let L = level(s, k);
  let cost = 0;
  let got = 0;
  const top = WORKS[k].max || Infinity;
  while (L < top && got < (n || 500)) {
    const c = workCost(s, k, L);
    if (!n && got && cost + c > s.cash) break;
    cost += c;
    L++;
    got++;
  }
  return { n: got, cost };
}
export function buyWork(s, t, k, n = 1) {
  simulate(s, t);
  if (!WORKS[k] || !unlocked(s, k) || maxed(s, k)) return 0;
  const q = quoteWork(s, k, n);
  if (!q.n || s.cash < q.cost) return 0;
  s.cash = round2(s.cash - q.cost);
  book(s, t, -q.cost, 'capital', WORKS[k].name, false, true);
  if (!level(s, k)) s.works.at = t;
  s.works.lv[k] = level(s, k) + q.n;
  return q.n;
}
export function restWork(s, t, k, off) {
  simulate(s, t);
  if (off) s.works.off[k] = true; else delete s.works.off[k];
}
// The machine worth buying next: the one that pays for itself soonest. Picking and selling come first,
// because nothing else earns until both are going.
export function bestWork(s, t) {
  const open = WORK_IDS.filter((k) => unlocked(s, k) && !maxed(s, k));
  for (const k of ['rover', 'van']) if (!level(s, k)) return { id: k, cost: workCost(s, k), pays: null };
  const now = hourly(s, t);
  let best = null;
  for (const k of open) {
    const cost = workCost(s, k);
    const more = k === 'kelpie' ? s.town.forest.length * 3 * 5 * glow(s) / 24 : hourly(s, t, k) - now;
    if (!(more > 0)) continue;
    const pays = cost / more;
    if (!best || pays < best.pays) best = { id: k, cost, pays };
  }
  // Everything keeps up with what's in the ground: the farm is waiting on the machines' own limits.
  return best || { id: heldUp(s, t) || 'heap', cost: workCost(s, heldUp(s, t) || 'heap'), pays: null };
}

// ---------------------------------------------------------------- the Line
export const lineOpen = (s) => has(s, 'station');
export const thisRun = (s) => Math.max(0, s.econ.earned - s.works.runFrom);
export function nextStop(s) {
  const k = s.works.line;
  const need = stopNeeds(k);
  const earned = thisRun(s);
  return { k, stop: stopAt(k), need, earned, ready: lineOpen(s) && earned >= need && !(s.econ.loan > 0) };
}
export function lightStop(s, t) {
  simulate(s, t);
  const N = nextStop(s);
  if (!N.ready) return null;
  const W = s.works;
  const sent = s.cash;
  book(s, t, -sent, 'capital', `Sent down the line to ${N.stop.name}`);
  const next = emptyWorks(t);
  next.line = W.line + 1;
  next.lit = W.lit.concat(t);
  next.plan = W.plan;
  next.auto = W.auto;
  next.runFrom = s.econ.earned;
  s.works = next;
  next.lv = startLevels(next.line);
  // Enough to start again on, at the new prices.
  s.cash = Math.round(START_CASH * glow(s));
  book(s, t, s.cash, 'grant', 'A start from the co-op');
  return { stop: N.stop, sent, days: (t - W.runAt) / (24 * HOUR), glow: glow(s) };
}

// ---------------------------------------------------------------- Nell on the machines
const PITCH = {
  rover: ['There’s a ride-on mower in the shed with arms welded on. It’d pick and replant while we sleep.', 'The Rustler’s flat out. Another arm and it’d get round more of the farm.'],
  van: ['The co-op’s lending out a van. It’d sell what we don’t need, day and night.', 'The van’s going back and forth like a wasp. A bigger one would clear more.'],
  drip: ['Pipe under every row and nobody carries a bucket again.', 'More drip line and the lot grows faster.'],
  heap: ['Give me a corner and everything we don’t eat. You’ll see it in the harvest.', 'The Heap’s ready for another layer. Hold your nose, count the spuds.'],
  grill: ['Dot’s found an apprentice. She says he can carry three plates and one opinion.', 'Dot’s apprentice wants more hours. The Galah wants more plates.'],
  kelpie: ['The dog’s already chasing windfalls. We may as well teach her to bring them home.', ''],
  tune: ['There’s a red valve on Mabel nobody’s touched. A quarter-turn, and everything shines.', 'Another quarter-turn on Mabel and the lot sells for more.'],
};
setForeman((s, t) => {
  const out = { picks: running(s, 'rover') ? Math.max(24, roverRate(s)) : 0, fetches: running(s, 'kelpie') };
  const N = nextStop(s);
  if (N.ready) out.line = { id: `line-${N.k}`, say: `We’ve done it. There’s enough on the books to light up ${N.stop.name}.`, label: 'See the line', act: 'line' };
  else if (lineOpen(s)) {
    const h = hourly(s, t);
    const left = N.need - N.earned;
    out.ahead = left <= 0
      ? { id: 'line-loan', say: `${N.stop.name} is ready when we are, but the tractor loan has to be paid off first.`, label: 'Deals', act: 'office', tab: 'deals' }
      : { id: 'line-ahead', say: `${dollars(left)} more and we can light up ${N.stop.name}.${h > 0 && left / h < 24 * 60 ? ` ${left / h < 36 ? `About ${Math.max(1, Math.ceil(left / h))} hours` : `About ${Math.ceil(left / h / 24)} days`} at this rate.` : ''}`, label: 'See the line', act: 'line' };
  }
  // A machine is worth a word when it can be paid for without emptying the tin the town is saving from.
  const b = bestWork(s, t);
  const P = nextProject(s);
  const saving = P && s.town.goodwill >= P.need ? P.cash : 0;
  if (b && s.town.delivered >= 2 && s.cash >= b.cost * 1.15 + (level(s, b.id) ? saving : 0)) {
    out.buy = { id: `works-${b.id}`, say: PITCH[b.id][level(s, b.id) ? 1 : 0], label: `${WORKS[b.id].name}, ${dollars(b.cost)}`, act: 'buywork', work: b.id };
  }
  return out;
});
