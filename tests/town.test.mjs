// Run with: node tests/town.test.mjs. The town: orders, the plan, splicing, meals, giants, Nell.
import assert from 'node:assert/strict';
import { CROPS, HYBRIDS, CROP_ORDER } from '../js/crops.js';
import { newState, simulate, plant, harvest, harvestMany, water, serialise, parseSave, hoursLeft, growRate, isRipe, seasonOf, answer, startFocus, finishFocus, favoured, HOUR, DAY } from '../js/state.js';
import { sell, inShop, buySeeds, good, cashDays } from '../js/economy.js';
import { AREA_CROP_IDS } from '../js/areas.js';
import * as T from '../js/town.js';
import { buyWork, lightStop } from '../js/idle.js';
import { turnWeeks, openParcel, meet, treat, enterShow, enterable, nextShow } from '../js/weeks.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = Date.UTC(2026, 11, 1);
const calm = () => { const s = newState(T0); s.hazards = false; T.fillBoard(s, T0); return s; };
const rich = (s) => { s.cash = 1e6; for (const id of CROP_ORDER) s.crate[id] = 1e5; s.town.goodwill = 1e4; s.town.sparks = 500; };
const buildAll = (s) => { rich(s); for (const p of T.PROJECTS) assert.ok(T.build(s, T0, p.id), p.id); rich(s); };

test('the first minute: harvest the patch, and two orders can be handed straight over', () => {
  const s = calm();
  s.town = T.emptyTown(T0);
  T.starterPatch(s, T0);
  assert.equal(T.nextStep(s, T0).act, 'harvest');
  harvestMany(s, T0, s.fields.map((_, i) => i));
  assert.ok(s.town.sparks >= 1, 'the first harvest always leaves a spark');
  const before = s.cash;
  assert.equal(T.nextStep(s, T0).act, 'deliver');
  const ready = s.town.orders.filter((o) => T.canDeliver(s, o)).map((o) => o.id);
  assert.equal(ready.length, 3);
  for (const id of ready) assert.ok(T.deliverOrder(s, T0, id));
  assert.ok(s.cash > before);
  assert.equal(s.town.orders.length, 3, 'the board fills back up');
  // Enough left to build the first place on the plan straight away.
  assert.equal(T.shortOf(s, T.PROJECTS[0]), null);
});

test('orders: pay over the market, never go below zero, and only ask for what can be grown', () => {
  const s = calm();
  for (let k = 0; k < 300; k++) {
    const o = s.town.orders[k % s.town.orders.length];
    assert.ok(o.qty > 0 && T.orderPay(s, o) > good(o.good).price * o.qty, `${o.good} pays`);
    if (CROPS[o.good]) assert.ok(inShop(o.good, T0, s), `${o.good} can be bought`);
    assert.equal(T.deliverOrder(s, T0, o.id), null, 'not without the goods');
    s.crate[o.good] = o.qty;
    const w = s.town.goodwill;
    assert.ok(T.deliverOrder(s, T0, o.id));
    assert.equal(s.crate[o.good], 0);
    assert.ok(s.town.goodwill > w);
  }
});

test('swapping an order is free but not constant', () => {
  const s = calm();
  const id = s.town.orders[0].id;
  assert.ok(T.swapOrder(s, T0, id));
  assert.notEqual(s.town.orders[0].id, id);
  assert.ok(!T.swapOrder(s, T0 + HOUR, s.town.orders[0].id));
  assert.ok(T.swapOrder(s, T0 + 3 * HOUR, s.town.orders[0].id));
});

test('the town plan goes up in order, takes exactly what it says, and every place can be reached', () => {
  const s = calm();
  assert.ok(!T.build(s, T0, 'bench'), 'not out of turn');
  assert.ok(!T.build(s, T0, 'stall'), 'not without the goods');
  s.crate.saltbush = 9; s.cash = 100;
  assert.ok(T.build(s, T0, 'stall'));
  assert.equal(s.cash, 40); assert.equal(s.crate.saltbush, 1);
  buildAll(calm());
  const all = calm(); buildAll(all);
  assert.equal(T.nextProject(all), null);
  assert.equal(all.town.orders.length, 4, 'the picture hall adds an order');
  let need = -1;
  for (const p of T.PROJECTS) { assert.ok(p.need > need); need = p.need; for (const g of Object.keys(p.goods)) assert.ok(CROPS[g] && !CROPS[g].parents && CROPS[g].season == null, `${p.id} wants ${g}`); }
});

test('perks: the stall pays more, and the sprinkler tower doubles a watering', () => {
  const a = calm(), b = calm();
  a.crate.sparkbeet = b.crate.sparkbeet = 100;
  b.town.built.stall = 1;
  assert.equal(sell(a, T0, 'sparkbeet', 100, 'stall'), 240);
  assert.equal(sell(b, T0, 'sparkbeet', 100, 'stall'), 270);
  b.town.built.pump = 1;
  plant(b, T0, 0, 'lantern'); water(b, T0, 0);
  assert.equal(b.fields[0].wetUntil, T0 + 48 * HOUR);
});

test('splicing: every new crop can be bred, starting from what the shop sells', () => {
  const s = calm(); buildAll(s);
  const can = new Set(CROP_ORDER.filter((id) => !CROPS[id].parents && !CROPS[id].prize));
  const pairs = new Set();
  let left = [...HYBRIDS];
  while (left.length) {
    const id = left.find((h) => CROPS[h].parents.every((p) => can.has(p)));
    assert.ok(id, `stuck on ${left}`);
    const [a, b] = CROPS[id].parents;
    const key = [a, b].sort().join();
    assert.ok(!pairs.has(key), 'each pair makes one thing'); pairs.add(key);
    assert.ok(!inShop(id, T0, s));
    const r = T.splice(s, T0, b, a);
    assert.deepEqual([r.kind, r.crop], ['new', id]);
    assert.equal(s.seeds[id], T.NEW_SEEDS);
    assert.ok(buySeeds(s, T0, id, 1));
    can.add(id); left = left.filter((x) => x !== id);
  }
});

test('splicing: traits climb to five and change the crop', () => {
  const s = calm(); buildAll(s);
  assert.equal(T.splice(s, T0, 'wheat', 'prize'), null);
  s.town.found = Object.fromEntries(HYBRIDS.map((h) => [h, 1]));
  for (let k = 1; k <= 5; k++) assert.equal(T.splice(s, T0, 'wheat', 'saltbush').level, k);
  assert.equal(T.splice(s, T0, 'wheat', 'saltbush'), null);
  for (let k = 1; k <= 5; k++) T.splice(s, T0, 'wheat', 'lantern');
  plant(s, T0, 0, 'wheat');
  simulate(s, T0 + 24 / 1.4 * HOUR + 1000);
  assert.ok(isRipe(s.fields[0]), 'quick 5 is 40% faster');
  assert.equal(harvest(s, T0 + DAY, 0).amount, Math.round(6 * 1.75));
});

test('hoursLeft with a rate matches when it really ripens, watered or not', () => {
  for (const wet of [false, true]) for (const id of ['sparkbeet', 'lantern', 'zipcress']) {
    const s = calm();
    s.town.strains[id] = { quick: 3 };
    plant(s, T0, 0, id);
    if (wet) water(s, T0, 0);
    const h = hoursLeft(s.fields[0], T0, growRate(s, s.fields[0], T0));
    simulate(s, T0 + (h - 0.01) * HOUR); assert.ok(!isRipe(s.fields[0]));
    simulate(s, T0 + (h + 0.01) * HOUR); assert.ok(isRipe(s.fields[0]));
  }
});

test('seasons help two families and slow nobody', () => {
  const s = calm(); s.hazards = true;
  for (const id of CROP_ORDER) {
    const r = growRate(s, { crop: id, traits: {} }, T0);
    assert.equal(r, favoured(id, T0) ? 1.25 : 1);
  }
});

test('the kitchen: every dish is a different pot, sell by the plate, and stop when they run out', () => {
  assert.equal(new Set(T.MEALS.map((m) => [...m.pot].sort().join())).size, T.MEALS.length);
  const s = calm(); buildAll(s); s.econ.earned = 0; s.cash = 0;
  for (const id of AREA_CROP_IDS) s.crate[id] = 99;
  for (const m of T.MEALS) {
    s.town.menu = [];
    const r = T.cookPot(s, T0, [...m.pot].reverse());
    assert.equal(r.meal.id, m.id); assert.ok(r.isNew);
    assert.ok(r.dish.price * T.PLATES > m.pot.reduce((a, id) => a + good(id).price * 2, 0), `${m.id} beats selling raw`);
  }
  s.town.menu = [];
  s.town.goodwill = 0; // a good name lifts what plates sell for, and this counts exact dollars
  assert.equal(T.cookPot(s, T0, ['saltbush', 'saltbush', 'saltbush']).dish.name, 'Paddock Surprise');
  const price = s.town.menu[0].price;
  const r = simulate(s, T0 + 2.5 * HOUR);
  assert.equal(r.plates, 2); assert.equal(s.cash, 2 * price);
  simulate(s, T0 + 5 * DAY);
  assert.equal(s.cash, 6 * price); assert.equal(s.town.menu.length, 0);
});

test('giants grow for a week, then drop windfalls that never pile up past two days', () => {
  const s = calm(); buildAll(s);
  assert.ok(T.growGiant(s, T0, 'lantern'));
  assert.equal(T.windfalls(s, T0 + 6 * DAY), 0);
  assert.equal(T.windfalls(s, T0 + 8 * DAY), 3);
  assert.equal(T.windfalls(s, T0 + 80 * DAY), T.WINDFALL_MAX);
  assert.deepEqual(T.gatherWindfalls(s, T0 + 8 * DAY), { lantern: 3 });
  assert.equal(T.windfalls(s, T0 + 8 * DAY), 0);
  while (T.growGiant(s, T0, 'wheat'));
  assert.equal(s.town.forest.length, T.FOREST_SLOTS);
  assert.equal(new Set(s.town.forest.map((g) => g.slot)).size, T.FOREST_SLOTS);
});

test('making it pretty: Nell’s own suggestions score best and lift what orders pay', () => {
  const s = calm(); s.cash = 5000;
  const base = T.orderPay(s, s.town.orders[0]);
  for (let S = T.nellSpot(s); S; S = T.nellSpot(s)) assert.ok(T.decorate(s, T0, S.id, S.suits));
  assert.equal(Object.keys(s.town.decor).length, T.SPOTS.length - 1, 'the town end waits for a town');
  assert.ok(T.stars(s) >= 2 && T.orderPay(s, s.town.orders[0]) > base);
});

// Plays by doing whatever Nell says, visiting at these gaps (hours). Returns the days it took.
// study is right answers a visit.
function follow(gaps, limit, study = 0, start = T0) {
  const s = newState(start);
  T.starterPatch(s, start);
  let t = start;
  const when = {};
  for (let day = 0; day < limit && T.nextProject(s); day++) {
    for (const h of gaps) {
      simulate(s, t); // the game keeps the farm up to date as it runs
      turnWeeks(s, t);
      for (let k = 0; k < study; k++) answer(s, t, 'e1', true);
      for (let k = 0; k < 60; k++) {
        const a = T.nextStep(s, t);
        assert.ok(a && a.say && a.label);
        const all = s.fields.map((_, i) => i);
        if (a.act === 'deliver') assert.ok(T.deliverOrder(s, t, a.order));
        else if (a.act === 'build') { assert.ok(T.build(s, t, a.project)); when[a.project] = Math.round((t - T0) / DAY * 10) / 10; }
        else if (a.act === 'harvest') assert.ok(harvestMany(s, t, all).length);
        else if (a.act === 'plantfor') assert.ok(T.plantForOrder(s, t, a.order).n > 0);
        else if (a.act === 'water') all.forEach((i) => { if (!(s.fields[i].wetUntil > t)) water(s, t, i); });
        else if (a.act === 'plant') { // what a sensible player does: whatever the plan is short of, then a mix
          const P = T.nextProject(s);
          const short = ((P && T.shortOf(s, P)) || { goods: {} }).goods;
          const ids = Object.keys(short).concat(['sparkbeet', 'wheat', 'duskspud', 'saltbush', 'rattlebean', 'lantern', 'zipcress']).filter((id) => s.seeds[id] > 0);
          let j = 0;
          for (const i of all) if (!s.fields[i].crop) { while (j < ids.length && !(s.seeds[ids[j]] > 0)) j++; if (j >= ids.length) break; plant(s, t, i, ids[j]); }
        } else if (a.act === 'decor') assert.ok(T.decorate(s, t, a.spot, a.item));
        else if (a.act === 'handorder') assert.ok(T.helpOrder(s, a.order));
        else if (a.act === 'handplace') assert.ok(T.helpPlace(s));
        else if (a.act === 'cook') assert.ok(T.cookPot(s, t, a.pot));
        else if (a.act === 'windfall') T.gatherWindfalls(s, t);
        else if (a.act === 'buywork') assert.ok(buyWork(s, t, a.work));
        else if (a.act === 'line') { if (a.id !== 'line-ahead') assert.ok(lightStop(s, t)); else T.snooze(s, t, a.id); }
        else if (a.act === 'parcel') assert.ok(openParcel(s, t));
        else if (a.act === 'guest') assert.ok(meet(s, a.guest).goods);
        else if (a.act === 'treat') assert.ok(treat(s, t, a.guest));
        else if (a.act === 'showcard') s.town.wk.results.forEach((r) => { r.read = true; });
        else if (a.id.startsWith('enter-')) for (const c of nextShow(t).classes) { const [id] = enterable(s, c); if (id) assert.ok(enterShow(s, t, c, id)); }
        else if (a.id === 'rest') break;
        else T.snooze(s, t, a.id);
      }
      // Tops up Mabel, as studying would.
      s.fuelH = Math.max(s.fuelH || 0, 72);
      t += h * HOUR;
    }
  }
  if (process.env.LOG) console.log('  ', gaps.join('/'), JSON.stringify(when), 'cash', Math.round(s.cash), 'goodwill', s.town.goodwill, 'sparks', s.town.sparks);
  return { s, days: (t - start) / DAY };
}
test('following Nell builds the whole town: not in a week flat out, and still in good time on one visit a day', () => {
  const keen = follow([8, 5, 11], 90);
  assert.equal(T.nextProject(keen.s), null, 'three visits a day finishes it');
  assert.ok(keen.days >= 8, `${keen.days} days`);
  const daily = follow([24], 120);
  assert.equal(T.nextProject(daily.s), null, 'one visit a day finishes it');
  const weekly = follow([24 * 3.5], 26);
  assert.ok(Object.keys(weekly.s.town.built).length >= 4, 'two visits a week gets somewhere');
  console.log(`   three visits a day: ${Math.round(keen.days)} days; one: ${Math.round(daily.days)}; two a week for a season: ${Object.keys(weekly.s.town.built).length} places`);
});

test('studying builds the town sooner, but the farm still matters', () => {
  // Averaged over eight farms, because which orders turn up is worth a couple of days either way.
  const days = (study) => { let d = 0; for (let k = 0; k < 8; k++) d += follow([24], 120, study, T0 + k * 7777000).days / 8; return d; };
  const plain = days(0);
  const some = days(10);
  const lots = days(60);
  console.log(`   one visit a day: ${plain.toFixed(1)} days; with 10 right answers: ${some.toFixed(1)}; with 60: ${lots.toFixed(1)}`);
  assert.ok(some < plain && lots < some);
  assert.ok(lots >= 10, 'no finishing it in a week of cramming');
});

test('study and the town: goodwill for right answers, a hand every fifth, and a daily most', () => {
  const s = calm();
  assert.deepEqual(answer(s, T0, 'e1', false).town, { goodwill: 0, hands: 0 });
  for (let k = 0; k < 4; k++) assert.deepEqual(answer(s, T0, 'e1', true).town, { goodwill: 1, hands: 0 });
  assert.deepEqual(answer(s, T0, 'e1', true).town, { goodwill: 1, hands: 1 });
  assert.equal(s.town.goodwill, 5); assert.equal(s.town.hands, 1);
  for (let k = 0; k < 60; k++) answer(s, T0, 'e1', true);
  assert.equal(s.town.goodwill, T.TOWN_STUDY_DAY); assert.equal(s.study.right, 65, 'study itself is never capped');
  assert.equal(s.town.hands, T.TOWN_STUDY_DAY / T.HAND_EVERY);
  answer(s, T0 + DAY, 'e1', true);
  assert.equal(s.town.goodwill, T.TOWN_STUDY_DAY + 1, 'and starts again the next day');
  const f = calm();
  startFocus(f, T0, 25);
  assert.equal(finishFocus(f, T0 + HOUR).town.goodwill, 2);
});

test('a helping hand halves an order once, for the same pay', () => {
  const s = calm();
  const o = s.town.orders[0];
  const { qty, pay } = o;
  assert.equal(T.helpOrder(s, o.id), null, 'not without a hand');
  s.town.hands = 2;
  assert.equal(T.helpOrder(s, o.id).n, Math.floor(qty / 2));
  assert.equal(o.qty, Math.ceil(qty / 2)); assert.equal(o.pay, pay);
  assert.equal(T.helpOrder(s, o.id), null, 'once an order'); assert.equal(s.town.hands, 1);
  const p = s.town.orders[1];
  s.crate[p.good] = p.qty;
  assert.equal(T.helpOrder(s, p.id), null, 'none wasted on one that’s ready');
});

test('helping hands bring up to half of a place’s crops, and the rest still comes off the farm', () => {
  const s = calm();
  s.town.hands = 50; s.cash = 1e5; s.town.goodwill = 1e4;
  for (const p of T.PROJECTS) {
    let n = 0;
    while (T.helpPlace(s)) n++;
    assert.ok(n >= 1 && n <= 5, `${p.id} takes ${n}`);
    const left = T.goodsFor(s, p);
    for (const [id, k] of Object.entries(p.goods)) { assert.ok(left[id] >= k / 2, `${p.id} ${id}`); s.crate[id] = left[id]; }
    assert.ok(T.build(s, T0, p.id));
    for (const id of Object.keys(p.goods)) assert.equal(s.crate[id], 0);
    assert.deepEqual(s.town.given, {}); s.town.hands = 50;
  }
  assert.equal(T.helpPlace(s), null);
});

test('saves: the town comes through, and a save from before it gets one without losing anything', () => {
  const s = calm(); buildAll(s); s.town.hands = 3; s.town.learn = 2; s.town.learnDay = '2026-12-01'; T.growGiant(s, T0, 'wheat'); T.decorate(s, T0, 'galah', 'bench');
  assert.deepEqual(parseSave(serialise(s)).town, JSON.parse(JSON.stringify(s.town)));
  const old = JSON.parse(serialise(calm())); delete old.town; old.cash = 77; old.crate = { wheat: 5 };
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.cash, 77); assert.equal(back.crate.wheat, 5);
  assert.equal(back.town.hands, 0); assert.deepEqual(back.town.given, {});
  const v12 = JSON.parse(serialise(calm())); for (const k of ['hands', 'learn', 'learnDay', 'learnN', 'given']) delete v12.town[k];
  const on = parseSave(JSON.stringify(v12)); for (let k = 0; k < 5; k++) answer(on, T0, 'e1', true);
  assert.equal(on.town.hands, 1, 'a v1.2 save can start earning hands');
  assert.equal(back.town.sparks, 2); assert.deepEqual(back.town.built, {});
  old.town = { goodwill: 'x', orders: 3, built: null };
  const mended = parseSave(JSON.stringify(old)).town;
  assert.equal(mended.goodwill, 0); assert.deepEqual(mended.orders, []); assert.deepEqual(mended.built, {});
});
console.log(`\n${n} town tests passed`);
