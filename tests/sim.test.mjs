// Run with: node tests/sim.test.mjs
import { WEATHER, spellKind, weatherAt } from '../js/weather.js';
import { CROPS } from '../js/crops.js';
import assert from 'node:assert/strict';
import { GREEN_PATCH } from '../js/gazette-greening.js';
import { CROP_CARDS, cardFor } from '../js/crop-cards.js';
import { fits, CROP_LINES, PEST_LINES, BUDGET_LINES, RATE_LINES } from '../js/gazette-lines.js';
import {
  newState, simulate, plant, water, harvest, refuel, isRipe, isDormant,
  hoursLeft, parseSave, serialise, HOUR, DAY, FUEL_MAX_H,
  START_FUEL_H, FUEL_RIGHT_H, FUEL_TRY_H, XP_RIGHT, XP_TRY, answer, startFocus, finishFocus, focusLeftMin, studyDays, dayKey,
  FIELD_POS, FIELDS, PADDOCKS, SPLITS, tilesOf, splitPaddock, sections, fieldsOf, paddockTiles, MOVED_FROM_642, MOVED_FROM_760, MOVED_FROM_1014, TILE_LAYOUT, FIELD_COUNT, weekIndex, seasonOf, fairOpen, nextFair, soilAfter, yieldOf, neighbours, WEEK, LOAN_RATE, loanRate, cashRate, pestFamily, clearTile, plantMany, harvestMany, waterMany, clearMany, INSURE_PREMIUM, INSURE_PAYOUT, HANDS,
} from '../js/state.js';
import { FROM_LAYOUT_5, tileAtPoint, tileAtSquare, layout6Square, layout7Square, LAYOUT_7_COUNT, fieldOf, spanOf, setSplits } from '../js/farmland.js';
import {
  sell, quote, demand, marketPrice, sellAllAtStall, buySeeds, inShop, cook, buyAnimal, offers, acceptContract, deliver,
  insure, buyTractor, repay, hire, enterFair, rivals, supplyMise, miseWants, netWorth, totalXP, profile, good, glut, plantedShare, tipFor, gazette, outlook, budgetFor, BUDGETS, books, balance, cashDays, addRule, runRules, checkRule, ruleCode, challengeFor, tryChallenge, runQuery, challengeDone,
} from '../js/economy.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

// The smallest whole paddock, for tests that work on a whole field, and a row of it.
const FULL = PADDOCKS.reduce((a, P) => (P.n < PADDOCKS[a].n ? P.p : a), 0);
const rowOf = (f, k) => { const S = spanOf(tilesOf(f)); return tilesOf(f).filter((i) => FIELD_POS[i].r === S.r0 + k); };
const T0 = Date.UTC(2026, 11, 1, 0, 0, 0);
// Most tests check exact growth, so they turn dust storms off.
function calm(t) { const s = newState(t); s.hazards = false; return s; }

test('a fresh farm has a full tank, no little garden beds and every tile empty', () => {
  const s = calm(T0);
  assert.equal(s.fuel, FUEL_MAX_H);
  assert.equal(s.plots.length, 0);
  assert.equal(s.fields.length, FIELD_COUNT);
  assert.ok(s.fields.every((p) => !p.crop));
});

test('sparkbeet ripens after 6 hours', () => {
  const s = calm(T0);
  assert.ok(plant(s, T0, 0, 'sparkbeet'));
  simulate(s, T0 + 5 * HOUR);
  assert.ok(!isRipe(s.fields[0]));
  const r = simulate(s, T0 + 6 * HOUR);
  assert.ok(isRipe(s.fields[0]));
  assert.deepEqual(r.ripened, ['sparkbeet']);
});

test('watering makes a crop grow 50% faster for a day', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'sparkbeet');
  water(s, T0, 0);
  simulate(s, T0 + 4 * HOUR);
  assert.ok(isRipe(s.fields[0]), '6 h crop is ripe after 4 h when watered');
});

test('watering bonus ends after 24 hours', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'duskspud'); // 36 h
  water(s, T0, 0);
  simulate(s, T0 + 24 * HOUR); // 24 + 12 = 36
  assert.ok(isRipe(s.fields[0]));
  const s2 = calm(T0);
  plant(s2, T0, 0, 'lantern'); // 144 h
  water(s2, T0, 0);
  simulate(s2, T0 + 48 * HOUR);
  assert.equal(Math.round(s2.fields[0].growth), 48 + 12);
});

test('hoursLeft accounts for watering', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'sparkbeet');
  assert.equal(hoursLeft(s.fields[0], T0), 6);
  water(s, T0, 0);
  assert.equal(hoursLeft(s.fields[0], T0), 4);
});

test('Mabel runs on her own: a month away, the farm never stops and the tank stays full', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'lantern'); // 144 h
  const r = simulate(s, T0 + 30 * DAY);
  assert.equal(s.fuel, FUEL_MAX_H);
  assert.ok(!isDormant(s));
  assert.equal(r.ranDryAt, null);
  assert.ok(isRipe(s.fields[0]), 'it grew the whole time');
});

test('ripe crops wait on the plant forever', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'sparkbeet');
  simulate(s, T0 + 60 * DAY);
  assert.ok(isRipe(s.fields[0]));
});

test('harvest fills the crate, returns seeds and clears the plot', () => {
  const s = calm(T0);
  const before = s.seeds.sparkbeet;
  plant(s, T0, 0, 'sparkbeet');
  simulate(s, T0 + 6 * HOUR);
  const got = harvest(s, T0 + 6 * HOUR, 0);
  assert.equal(got.amount, 3);
  assert.equal(s.crate.sparkbeet, 3);
  assert.equal(s.seeds.sparkbeet, before - 1 + 2);
  assert.equal(s.fields[0].crop, null);
});

test('cannot plant without seeds or on a full plot', () => {
  const s = calm(T0);
  s.seeds.lantern = 0;
  assert.equal(plant(s, T0, 0, 'lantern'), false);
  plant(s, T0, 0, 'sparkbeet');
  assert.equal(plant(s, T0, 0, 'duskspud'), false);
});

test('saves round-trip through export and import', () => {
  const s = calm(T0);
  plant(s, T0, 2, 'duskspud');
  const back = parseSave(serialise(s));
  assert.equal(back.fields[2].crop, 'duskspud');
  assert.throws(() => parseSave('{"hello":1}'));
});

test('the whole farm fits in a small save: bare tiles are left off and come back on loading', () => {
  const s = calm(T0);
  const far = FIELD_COUNT - 3;
  assert.ok(plant(s, T0, far, 'wheat', 'fields'));
  const text = serialise(s);
  assert.ok(text.length < 20000 + 140 * far, 'the bare tiles after it are left off');
  const back = parseSave(text);
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.equal(back.fields[far].crop, 'wheat');
  assert.ok(back.fields.every((f) => f.owned));
  // A fresh farm's save leaves off every tile.
  const fresh = JSON.parse(serialise(calm(T0)));
  assert.equal(fresh.fields.length, 0);
  assert.equal(parseSave(JSON.stringify(fresh)).fields.length, FIELD_COUNT);
});
test('a weekly player never stalls: visit, refuel, harvest, replant for 8 weeks', () => {
  const s = calm(T0);
  refuel(s, T0); // a first study session fills the tank
  for (let i = 0; i < 6; i++) plant(s, T0, i, i < 2 ? 'lantern' : 'duskspud');
  for (let w = 1; w <= 8; w++) {
    const t = T0 + w * 7 * DAY;
    simulate(s, t);
    assert.ok(!isDormant(s), `still fuelled in week ${w}`);
    for (let i = 0; i < 6; i++) {
      if (harvest(s, t, i)) plant(s, t, i, s.seeds.lantern > 0 ? 'lantern' : 'duskspud');
    }
    refuel(s, t);
  }
  assert.ok(s.harvests >= 40, `harvested ${s.harvests} times`);
});

test('old saves gain room for traits and plant size', () => {
  const s = calm(T0);
  plant(s, T0, 1, 'sparkbeet');
  const old = JSON.parse(serialise(s));
  old.fields = old.fields.map(({ crop, growth, wetUntil, owned }) => ({ crop, growth, wetUntil, owned }));
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.fields[1].crop, 'sparkbeet');
  assert.equal(back.fields[1].size, 1);
  assert.deepEqual(back.fields[0].traits, {});
});

test('crops in the six old garden beds move to the first empty paddock tiles', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'wheat');
  const old = JSON.parse(serialise(s));
  old.plots = Array.from({ length: 6 }, () => ({ crop: null, growth: 0, wetUntil: 0 }));
  old.plots[2] = { crop: 'duskspud', growth: 10, wetUntil: 0 };
  old.plots[5] = { crop: 'sparkbeet', growth: 6, wetUntil: 0 };
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.plots.length, 0);
  assert.equal(back.fields[0].crop, 'wheat');
  assert.equal(back.fields[1].crop, 'duskspud');
  assert.equal(back.fields[1].growth, 10);
  assert.equal(back.fields[2].crop, 'sparkbeet');
});

test('weather: a sensible mix, storms never back to back, blends smoothly', () => {
  const counts = {};
  for (let i = 0; i < 4000; i++) {
    const k = spellKind(i);
    counts[k] = (counts[k] || 0) + 1;
    if (k === 'storm') assert.notEqual(spellKind(i - 1), 'storm');
  }
  for (const k of Object.keys(WEATHER)) assert.ok(counts[k] > 4000 * WEATHER[k].chance * 0.5, `${k}: ${counts[k]}`);
  // One minute apart, nothing jumps.
  for (let m = 0; m < 60 * 24 * 7; m += 7) {
    const a = weatherAt(T0 + m * 60000);
    const b = weatherAt(T0 + (m + 1) * 60000);
    assert.ok(Math.abs(a.haze - b.haze) < 0.05 && Math.abs(a.cover - b.cover) < 0.05);
  }
  assert.equal(weatherAt(T0, 'storm').dust, 1);
});

test('a right answer earns a $2 study grant and 10 XP; a wrong one still counts a little', () => {
  const s = calm(T0);
  const cash = s.cash;
  const r = answer(s, T0, 'e3', true);
  assert.equal(r.xp, XP_RIGHT);
  assert.equal(r.cash, 2);
  answer(s, T0, 'e3', false);
  assert.equal(s.cash, cash + 2.5);
  assert.equal(s.study.grant, 2.5);
  assert.equal(s.fuel, FUEL_MAX_H, 'study does not fuel Mabel');
  assert.equal(s.study.xp, XP_RIGHT + XP_TRY);
  assert.deepEqual(s.study.topics.e3, { right: 1, tries: 2 });
  assert.equal(s.study.days[dayKey(T0)].tries, 2);
  assert.ok(s.econ.ledger.some((l) => l.k === 'grant' && l.a === 2), 'the grant is in the books');
});

test('focus time counts only the minutes actually spent, up to the length chosen', () => {
  const s = calm(T0);
  s.fuel = 0;
  assert.ok(startFocus(s, T0, 25));
  assert.equal(startFocus(s, T0, 25), false, 'one session at a time');
  assert.equal(Math.round(focusLeftMin(s, T0 + 10 * 60000)), 15);
  const early = finishFocus(s, T0 + 10 * 60000);
  assert.equal(early.minutes, 10);
  startFocus(s, T0 + DAY, 25);
  const late = finishFocus(s, T0 + DAY + 3 * HOUR);
  assert.equal(late.minutes, 25);
  assert.equal(s.study.focusMin, 35);
  assert.equal(studyDays(s), 2);
  // Past two hours in a day, focus time earns nothing more.
  for (let k = 0; k < 3; k++) { startFocus(s, T0 + 2 * DAY + k * HOUR, 60); finishFocus(s, T0 + 2 * DAY + (k + 1) * HOUR); }
  assert.equal(s.study.days[dayKey(T0 + 2 * DAY)].focusMin, 120);
});

test('older saves gain an empty study record', () => {
  const s = calm(T0);
  const old = JSON.parse(serialise(s));
  delete old.study;
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.study.xp, 0);
  answer(back, T0, 'e2', true);
  assert.equal(back.study.right, 1);
});


// ---- The farm economy (v1.1) ----

test('weeks start on Monday in Sydney, seasons last two weeks, and the fair is the second weekend', () => {
  const mon = Date.UTC(2026, 11, 6, 13); // Monday 7 December, midnight in Sydney
  assert.equal(weekIndex(mon), weekIndex(mon + 6 * DAY + 23 * HOUR));
  assert.equal(weekIndex(mon) + 1, weekIndex(mon + 7 * DAY));
  assert.ok(seasonOf(mon) >= 0 && seasonOf(mon) < 4);
  assert.equal(seasonOf(mon), seasonOf(mon + ((weekIndex(mon) % 2) ? -1 : 1) * WEEK));
  const f = nextFair(mon);
  assert.ok(fairOpen(f) && fairOpen(f + 47 * HOUR) && !fairOpen(f - HOUR) && !fairOpen(f + 49 * HOUR));
});

test('soil: the same family twice wears it, a change rests it, beans feed it', () => {
  assert.equal(soilAfter(1, 'root', 'root'), 0.85);
  assert.equal(soilAfter(1, 'root', 'grain'), 1.05);
  assert.equal(soilAfter(0.6, 'root', 'legume'), 0.85);
  assert.equal(soilAfter(0.5, 'root', 'root'), 0.5);
  const s = calm(T0);
  s.fields[0] = Object.assign(s.fields[0], { crop: 'sparkbeet', growth: 6, soil: 0.6 });
  assert.equal(yieldOf(s, 0), 2); // 3 x 0.6
  s.fields[1] = Object.assign(s.fields[1], { crop: 'saltbush', growth: 0 });
  assert.equal(yieldOf(s, 0), Math.round(3 * 0.6 * 1.25)); // a herb next door
  assert.ok(neighbours(0).includes(1));
});

test('harvesting moves the soil and replanting keeps it', () => {
  const s = calm(T0);
  plant(s, T0, 0, 'sparkbeet');
  simulate(s, T0 + 6 * HOUR);
  harvest(s, T0 + 6 * HOUR, 0);
  assert.equal(s.fields[0].last, 'root');
  assert.equal(s.fields[0].soil, 1.05);
  plant(s, T0 + 6 * HOUR, 0, 'sparkbeet');
  assert.equal(s.fields[0].soil, 1.05);
});

test('dust storms halve growth, and storm cover pays for each storm', () => {
  const s = newState(T0); // storms on
  s.cash = 100;
  plant(s, T0, 0, 'lantern');
  insure(s, T0, false);
  assert.equal(s.cash, 100 - INSURE_PREMIUM);
  const end = T0 + 48 * HOUR;
  const r = simulate(s, end);
  assert.ok(s.fields[0].growth <= 48 + 1e-9);
  assert.equal(s.fields[0].growth, 48 - 3 * r.storms * (r.storms ? 1 : 0)); // 6 h storms at half speed
  assert.equal(s.cash, 100 - INSURE_PREMIUM + r.paid);
});

test('the stall pays a flat 80%, and the market price drops the more you sell in a week', () => {
  const s = calm(T0);
  s.crate.wheat = 40;
  assert.equal(quote(s, T0, 'wheat', 10, 'stall'), Math.round(2 * 0.8 * 10));
  const first = marketPrice(s, T0, 'wheat');
  const got = sell(s, T0, 'wheat', 20, 'market');
  assert.ok(marketPrice(s, T0, 'wheat') < first * 0.55);
  assert.ok(got < first * 20);
  assert.equal(s.crate.wheat, 20);
  assert.equal(s.cash, 150 + got);
  // A new week, a fresh market.
  assert.ok(Math.abs(marketPrice(s, T0 + WEEK, 'wheat') - 2 * demand(T0 + WEEK, 'wheat')) < 1e-9);
  assert.ok(demand(T0, 'wheat') >= 0.35 && demand(T0, 'wheat') <= 2.3);
});

test('one tap sells the whole crate at the stall', () => {
  const s = calm(T0);
  s.crate = { sparkbeet: 5, egg: 2 };
  const got = sellAllAtStall(s, T0);
  assert.equal(got, Math.round(3 * 0.8 * 5) + Math.round(3 * 0.8 * 2));
  assert.equal(s.crate.sparkbeet, 0);
});

test('seeds cost money, and odd crops are only in the shop in their season', () => {
  const s = calm(T0);
  assert.ok(buySeeds(s, T0, 'wheat', 2));
  assert.equal(s.seeds.wheat, 6);
  const odd = ['sherbetpea', 'miragemelon', 'embercorn', 'frostradish'];
  assert.equal(odd.filter((id) => inShop(id, T0)).length, 1);
  s.cash = 0;
  assert.equal(buySeeds(s, T0, 'wheat', 1), false);
});

test('the kitchen turns wheat into flour and flour and an egg into bread', () => {
  const s = calm(T0);
  s.crate = { wheat: 3, egg: 1 };
  assert.ok(cook(s, T0, 'flour'));
  assert.ok(cook(s, T0, 'bread'));
  assert.equal(s.crate.bread, 1);
  assert.equal(cook(s, T0, 'bread'), false);
  assert.ok(good('bread').price > 3 * good('wheat').price + good('egg').price);
});

test('chooks lay every day, away or not', () => {
  const s = calm(T0);
  s.cash = 100;
  assert.ok(buyAnimal(s, T0, 'chooks'));
  assert.ok(buyAnimal(s, T0, 'chooks'));
  simulate(s, T0 + 24 * HOUR);
  assert.equal(s.crate.egg, 4);
  simulate(s, T0 + 72 * HOUR);
  assert.equal(s.crate.egg, 12);
});

test('a glowpear tree takes four powered days before it fruits', () => {
  const s = calm(T0);
  refuel(s, T0);
  buyAnimal(s, T0, 'trees');
  simulate(s, T0 + 4 * DAY);
  assert.equal(s.crate.pear || 0, 0);
  simulate(s, T0 + 5 * DAY);
  assert.equal(s.crate.pear, 1);
});

test('contracts pay a fixed price, and a missed one costs a 10% fee', () => {
  const s = calm(T0);
  const [o] = offers(T0);
  assert.ok(acceptContract(s, T0, o));
  s.crate[o.good] = o.qty;
  assert.ok(deliver(s, T0, o.id));
  assert.equal(s.cash, 150 + o.price);
  const s2 = calm(T0);
  acceptContract(s2, T0, o);
  simulate(s2, T0 + 8 * DAY);
  assert.equal(s2.cash, 150 - Math.round(o.price * 0.1));
});

test('the tractor on a loan adds a crop per harvest, and interest is 3% a week', () => {
  const s = calm(T0);
  assert.ok(buyTractor(s, T0, true));
  assert.equal(s.econ.loan, 500);
  simulate(s, T0 + 8 * DAY);
  assert.equal(s.econ.loan, Math.round(500 * (1 + loanRate(T0)) * 100) / 100);
  assert.ok(loanRate(T0) > 0.02 && loanRate(T0) < 0.04);
  s.fields[0] = Object.assign(s.fields[0], { crop: 'sparkbeet', growth: 6 });
  assert.equal(yieldOf(s, 0), 4);
  s.cash = 1000;
  repay(s, T0 + 8 * DAY, 1000);
  assert.equal(s.econ.loan, 0);
});

test('a picker harvests and replants while you are away, and leaves if the wage cannot be paid', () => {
  const s = calm(T0);
  refuel(s, T0);
  plant(s, T0, 0, 'sparkbeet');
  assert.ok(hire(s, T0, 'picker', true));
  simulate(s, T0 + 13 * HOUR);
  assert.ok(s.crate.sparkbeet >= (pestFamily(T0) === 'root' ? 4 : 6));
  assert.equal(s.fields[0].crop, 'sparkbeet');
  s.cash = 0;
  const r = simulate(s, T0 + 9 * DAY);
  assert.equal(s.econ.hands.picker, false);
  assert.ok(r.notes.length);
  assert.equal(s.cash, 0);
});

test('the fair weighs your heaviest pumpkin against the other growers', () => {
  const s = calm(T0);
  const f = nextFair(T0) + HOUR;
  s.econ.pumpkins = [900];
  const r = enterFair(s, f);
  assert.equal(r.place, 0);
  assert.equal(s.cash, 150 + 150);
  assert.equal(s.econ.ribbons.length, 1);
  assert.equal(enterFair(s, f), null); // one entry per fair
  assert.equal(rivals(f).length, 3);
});

test('a prize pumpkin grows for a week and gets a weight', () => {
  const s = calm(T0);
  refuel(s, T0);
  s.seeds.prize = 1;
  plant(s, T0, 0, 'prize');
  water(s, T0, 0);
  simulate(s, T0 + 7 * DAY);
  const got = harvest(s, T0 + 7 * DAY, 0);
  assert.ok(got.kg > 100 && got.kg < 400);
  assert.equal(s.econ.pumpkins.length, 1);
});

test('Blake buys what the restaurant wants this week at a quarter over', () => {
  const s = calm(T0);
  const [id] = miseWants(T0);
  s.crate[id] = 20;
  const got = supplyMise(s, T0, id, 20);
  assert.equal(got, Math.round(good(id).price * 1.25 * 10));
  assert.equal(s.crate[id], 10);
});

test('XP is mostly study: farm milestones add at most a tenth on top', () => {
  const s = calm(T0);
  s.econ.farmXP = 500;
  assert.equal(totalXP(s), 0);
  answer(s, T0, 'x', true);
  answer(s, T0, 'x', true);
  assert.equal(totalXP(s), 20 + 2);
  const p = profile(s, T0);
  assert.equal(p.xp, 22);
  assert.equal(p.code.length, 6);
  assert.notEqual(profile(Object.assign(s, {}), T0).code, (() => { s.study.right += 1; return profile(s, T0).code; })());
  assert.equal(typeof netWorth(s), 'number');
});

test('saves from before the economy load with cash and soil', () => {
  const old = calm(T0);
  delete old.cash; delete old.econ;
  old.fields = old.fields.map((p) => { delete p.soil; delete p.last; return p; });
  const back = parseSave(serialise(old));
  assert.equal(back.cash, 150);
  assert.equal(back.fields[0].soil, 1);
  assert.equal(back.econ.week, weekIndex(T0));
});


test('field tiles: every one is yours from the start, and they grow like the beds', () => {
  const s = calm(T0);
  refuel(s, T0);
  assert.equal(s.fields.length, FIELD_COUNT);
  assert.ok(s.fields.every((f) => f.owned && !f.crop));
  const cash = s.cash;
  assert.ok(plant(s, T0, 10, 'wheat', 'fields'));
  assert.equal(s.cash, cash);
  simulate(s, T0 + 24 * HOUR);
  const got = harvest(s, T0 + 24 * HOUR, 10, 'fields');
  assert.ok(got.amount >= 4);
  assert.equal(s.fields[10].last, 'grain');
  // A tile in the middle of a paddock has the four tiles round it as neighbours.
  const mid = FIELD_POS.findIndex((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const j = tileAtSquare(q.c + a, q.r + b); return j >= 0 && FIELD_POS[j].p === q.p; }));
  const q = FIELD_POS[mid];
  assert.deepEqual(neighbours(mid, 'fields').sort((a, b) => a - b), [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => tileAtSquare(q.c + a, q.r + b)).sort((a, b) => a - b));
});
test('batches: plant, water, harvest and clear a whole paddock at once, as if done tile by tile', () => {
  const s = calm(T0);
  refuel(s, T0);
  const field = tilesOf(FULL);
  const n = field.length;
  s.seeds.wheat = n - 3;
  // Seed runs out part way: the rest stay empty.
  assert.equal(plantMany(s, T0, field, 'wheat'), n - 3);
  assert.equal(s.seeds.wheat, 0);
  assert.equal(plantMany(s, T0, field, 'wheat'), 0, 'nothing to plant twice');
  const row0 = rowOf(FULL, 0).filter((i) => s.fields[i].crop);
  assert.equal(waterMany(s, T0, row0), row0.length);
  assert.ok(s.fields[row0[0]].wetUntil > T0 && !s.fields[rowOf(FULL, 1).find((i) => s.fields[i].crop)].wetUntil);
  // Not ripe yet: nothing to harvest.
  assert.equal(harvestMany(s, T0, field).length, 0);
  const t = T0 + 30 * HOUR;
  const crate = s.crate.wheat || 0;
  const got = harvestMany(s, t, field);
  assert.equal(got.length, n - 3);
  assert.equal(s.crate.wheat - crate, got.reduce((k, g) => k + g.amount, 0));
  assert.equal(s.harvests, n - 3);
  assert.ok(field.every((i) => !s.fields[i].crop));
  // Clearing digs out growing crops without a harvest, and keeps the soil.
  const row3 = rowOf(FULL, 3);
  const k = plantMany(s, t, row3, 'wheat');
  assert.ok(k > 0);
  const soil = s.fields[row3[0]].soil;
  assert.equal(clearMany(s, t, field), k);
  assert.equal(clearTile(s, t, field[0], 'fields'), false);
  assert.equal(s.fields[row3[0]].soil, soil);
  assert.equal(s.harvests, n - 3);
});
test('planting one crop everywhere floods the market for it', () => {
  const s = calm(T0);
  for (let i = 0; i < 6; i++) s.fields[i].crop = 'wheat';
  assert.equal(plantedShare(s, 'wheat'), 1);
  assert.ok(Math.abs(glut(s, 'wheat') - 0.55) < 1e-9);
  s.crate.wheat = 10;
  assert.ok(quote(s, T0, 'wheat', 10, 'stall') < 2 * 0.8 * 10);
  // A mix of four crops: nothing is over a quarter, so no glut.
  const mix = ['wheat', 'saltbush', 'rattlebean', 'duskspud'];
  for (let i = 0; i < 8; i++) s.fields[i].crop = mix[i % 4];
  assert.ok(mix.every((id) => glut(s, id) === 1));
});

test('a pest each week hits one family, so a one-crop farm takes the whole hit', () => {
  const s = calm(T0);
  const fam = pestFamily(T0);
  const id = { root: 'sparkbeet', tuber: 'duskspud', gourd: 'lantern', herb: 'saltbush', grain: 'wheat', legume: 'rattlebean' }[fam];
  s.fields[0] = Object.assign(s.fields[0], { crop: id, growth: 1e6 });
  assert.equal(yieldOf(s, 0, 'fields', T0), Math.max(1, Math.round(CROPS[id].yield * 0.7)));
  assert.equal(yieldOf(s, 0), CROPS[id].yield);
});

test('the Gazette tip lifts a price this week and gluts it the next', () => {
  const tip = tipFor(T0);
  const next = T0 + WEEK;
  const g = gazette(next);
  assert.equal(g.glut, tip);
  assert.ok(cashRate(T0) >= 2.85 && cashRate(T0) <= 4.85);
  assert.ok(budgetFor(T0).head.length > 0);
  // Over many weeks, a tipped crop averages more in its week than in the glut week after.
  let up = 0, down = 0;
  for (let w = 0; w < 60; w++) { const t = T0 + w * WEEK; const id = tipFor(t); up += demand(t, id); down += demand(t + WEEK, id); }
  assert.ok(up > down * 1.5);
});

test('the books: a tractor is cash out but not a cost, and interest is a cost with no cash', () => {
  const s = calm(T0);
  s.crate.wheat = 10;
  const got = sell(s, T0, 'wheat', 10, 'stall');
  buySeeds(s, T0, 'saltbush', 2);
  s.cash = 1000;
  buyTractor(s, T0, false);
  const B = books(s, T0);
  assert.equal(B.revenue, got);
  assert.equal(B.expenses, seedCost(2));
  assert.equal(B.profit, got - seedCost(2));
  assert.equal(B.net, got - seedCost(2) - 500);
  const s2 = calm(T0);
  buyTractor(s2, T0, true);
  simulate(s2, T0 + 8 * DAY);
  const W = books(s2, T0 + 8 * DAY);
  assert.ok(W.costs.interest > 0);
  assert.equal(W.cashOut, 0);
  const bal = balance(s2);
  assert.equal(bal.equity, Math.round(bal.assets - bal.loan));
  assert.equal(cashDays(s, T0).length, 7);
  function seedCost(n) { return n * Math.max(1, Math.round(2 * 0.8 * budgetFor(T0).seeds)); }
});

test('the shed computer: rules are checked like code, then run over the fields', () => {
  const s = calm(T0);
  refuel(s, T0);
  assert.match(checkRule({ when: 'empty', then: 'harvest' }), /isRipe/);
  assert.match(checkRule({ when: 'ripe', then: 'plant', crop: 'wheat' }), /empty/);
  assert.equal(checkRule({ when: 'empty', then: 'plant', crop: 'wheat' }), null);
  assert.match(ruleCode({ when: 'empty', then: 'plant', crop: 'wheat' }), /plant\(tile, 'Dust Wheat'\)/);
  assert.ok(addRule(s, { when: 'empty', then: 'plant', crop: 'saltbush' }));
  assert.ok(addRule(s, { when: 'ripe', then: 'harvest' }));
  assert.equal(addRule(s, { when: 'ripe', then: 'water' }), false);
  s.seeds.saltbush = 6; // every tile is the farm's now: six seeds plant six tiles
  const d = runRules(s, T0);
  assert.equal(d.plant, 6);
  const d2 = runRules(s, T0 + 4 * HOUR);
  assert.equal(d2.harvest, 6);
  assert.equal(d2.plant, 0); // the harvest rule runs after the plant rule
  const back = s.seeds.saltbush; // the harvest gave seed back
  assert.ok(back >= 6);
  assert.equal(runRules(s, T0 + 4 * HOUR).plant, back);
});

test('the weekly challenge changes each Monday and pays once', () => {
  let found = null;
  for (let w = 0; w < 14 && !found; w++) { const t = T0 + w * WEEK; if (challengeFor(t).type === 'query') found = t; }
  const s = calm(found);
  s.crate.wheat = 5;
  const got = sell(s, found, 'wheat', 5, 'stall');
  const C = challengeFor(found);
  const v = runQuery(s, found, C.want);
  if (C.want.kind === 'sales') assert.equal(v, C.want.agg === 'count' ? 1 : got);
  assert.equal(tryChallenge(s, found, { agg: C.want.agg === 'sum' ? 'count' : 'sum', kind: C.want.kind }), false);
  const before = s.econ.farmXP;
  assert.ok(tryChallenge(s, found, C.want));
  assert.equal(s.econ.farmXP, before + 20);
  assert.equal(tryChallenge(s, found, C.want), false);
  assert.ok(challengeDone(s, found));
  assert.equal(challengeDone(s, found + WEEK), false);
  assert.notDeepEqual(challengeFor(found), challengeFor(found + WEEK));
});


test('the paddocks: a few big paddocks fill the green, every tile on its own square', () => {
  setSplits({});
  assert.equal(FIELDS.length, PADDOCKS.length);
  assert.equal(FIELD_COUNT, PADDOCKS.reduce((n, P) => n + P.n, 0));
  assert.ok(PADDOCKS.length >= 4 && PADDOCKS.length <= 10 && FIELD_COUNT > 900, 'a few big paddocks over the whole farm');
  const squares = new Set(FIELD_POS.map((q) => `${q.c},${q.r}`));
  assert.equal(squares.size, FIELD_COUNT);
  PADDOCKS.forEach((P) => assert.deepEqual(tilesOf(P.p), paddockTiles(P.p)));
  FIELD_POS.forEach((q, i) => {
    assert.equal(fieldOf(i), q.p);
    assert.equal(tileAtSquare(q.c, q.r), i);
    assert.equal(tileAtPoint(q.x, q.z), i);
    for (const j of neighbours(i, 'fields')) {
      assert.equal(FIELD_POS[j].p, q.p, 'neighbours stay in the paddock');
      assert.ok(neighbours(j, 'fields').includes(i));
    }
  });
});
test('cutting a paddock into sections: they cover it, the crops stay, and it joins up again', () => {
  for (const P of PADDOCKS) {
    for (const n of SPLITS) {
      const parts = sections(P.p, n);
      assert.equal(parts.length, n, `${P.name} in ${n}`);
      const all = parts.flat().sort((a, b) => a - b);
      assert.deepEqual(all, paddockTiles(P.p));
      const sizes = parts.map((x) => x.length);
      assert.ok(Math.min(...sizes) >= Math.max(...sizes) * 0.4, `${P.name} in ${n}: even-ish sections ${sizes}`);
    }
  }
  const s = calm(T0);
  const p = 0;
  const tile = paddockTiles(p)[5];
  assert.ok(plant(s, T0, tile, 'wheat', 'fields'));
  assert.ok(splitPaddock(s, p, 4));
  assert.equal(FIELDS.length, PADDOCKS.length + 3);
  assert.equal(fieldsOf(p).length, 4);
  assert.ok(fieldsOf(p).every((F) => F.name.startsWith(PADDOCKS[p].name)));
  assert.equal(s.fields[tile].crop, 'wheat');
  // The cut is saved with the farm.
  const back = parseSave(serialise(s));
  assert.deepEqual(back.splits, { [p]: 4 });
  assert.equal(FIELDS.length, PADDOCKS.length + 3);
  assert.ok(!splitPaddock(s, p, 5), 'only 1, 2, 3, 4 or 6');
  assert.ok(splitPaddock(s, p, 1));
  assert.deepEqual(s.splits, {});
  assert.equal(FIELDS.length, PADDOCKS.length);
  // A save with nonsense cuts loads whole paddocks.
  const odd = JSON.parse(serialise(s));
  odd.splits = { 0: 5, 99: 2, 1: 'x' };
  assert.deepEqual(parseSave(JSON.stringify(odd)).splits, {});
  assert.equal(FIELDS.length, PADDOCKS.length);
});
// Where a tile of the old scattered farm (layout 5) ends up on the fields, if a field covers it.
const to7 = (j) => FROM_LAYOUT_5.indexOf(j);
test('saves from the scattered farm move onto the fields and keep every crop', () => {
  const old = calm(T0);
  old.tileLayout = 5;
  old.fields = Array.from({ length: 1038 }, (_, i) => Object.assign({}, old.fields[0], { owned: i < 6, crop: null }));
  const at = FROM_LAYOUT_5.findIndex((j) => j >= 0 && j > 20);
  const covered = FROM_LAYOUT_5[at];
  const left = [];
  for (let j = 0; j < 1038 && left.length < 3; j++) if (to7(j) < 0) left.push(j);
  assert.equal(left.length, 3);
  for (const j of [covered, ...left]) Object.assign(old.fields[j], { owned: true, crop: 'wheat', growth: 5 });
  old.fields[covered].soil = 1.2;
  const cash = old.cash;
  const seeds = old.seeds.wheat;
  const back = parseSave(serialise(old));
  assert.equal(back.tileLayout, TILE_LAYOUT);
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.ok(back.fields.every((f) => f.owned));
  const now8 = tileAtSquare(...layout7Square(at));
  if (now8 >= 0) {
    assert.equal(back.fields[now8].crop, 'wheat');
    assert.equal(back.fields[now8].soil, 1.2);
  }
  assert.equal(back.fields.filter((f) => f.crop === 'wheat').length, 4);
  assert.equal(back.cash, cash);
  assert.equal(back.seeds.wheat, seeds);
  // Loading again changes nothing.
  assert.deepEqual(parseSave(serialise(back)).fields, back.fields);
  const hit = FROM_LAYOUT_5.filter((j) => j >= 0);
  assert.equal(new Set(hit).size, hit.length);
  assert.ok(hit.every((j) => j < 1038));
});
test('a full scattered farm fits on the fields: every crop stays in the ground', () => {
  const old = calm(T0);
  old.tileLayout = 5;
  old.fields = Array.from({ length: 1038 }, () => Object.assign({}, old.fields[0], { owned: true, crop: 'wheat' }));
  const seeds = old.seeds.wheat;
  const back = parseSave(serialise(old));
  assert.equal(back.fields.filter((f) => f.crop).length, Math.min(1038, FIELD_COUNT));
  assert.equal(back.seeds.wheat, seeds + Math.max(0, 1038 - FIELD_COUNT));
});
test('saves from the seventeen even fields keep each crop on its square', () => {
  const old = calm(T0);
  old.tileLayout = 6;
  old.fields = Array.from({ length: 340 }, () => Object.assign({}, old.fields[0], { owned: true, crop: null }));
  const marks = [0, 7, 123, 339];
  marks.forEach((j, k) => Object.assign(old.fields[j], { crop: 'wheat', growth: k + 1 }));
  const back = parseSave(serialise(old));
  assert.equal(back.tileLayout, TILE_LAYOUT);
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.equal(back.fields.filter((f) => f.crop === 'wheat').length, marks.length);
  for (const [k, j] of marks.entries()) {
    const i = tileAtSquare(...layout6Square(j));
    if (i >= 0) assert.equal(back.fields[i].growth, k + 1, `old tile ${j}`);
  }
  assert.deepEqual(parseSave(serialise(back)).fields, back.fields);
});
test('saves from the 85 small fields keep each crop on its square', () => {
  const old = calm(T0);
  old.tileLayout = 7;
  old.fields = Array.from({ length: LAYOUT_7_COUNT }, () => Object.assign({}, old.fields[0], { owned: true, crop: null }));
  const marks = [0, 300, 777, LAYOUT_7_COUNT - 1];
  marks.forEach((j, k) => Object.assign(old.fields[j], { crop: 'wheat', growth: k + 1 }));
  const seeds = old.seeds.wheat || 0;
  const back = parseSave(serialise(old));
  assert.equal(back.tileLayout, TILE_LAYOUT);
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.equal(back.fields.filter((f) => f.crop === 'wheat').length, marks.length);
  assert.equal(back.seeds.wheat || 0, seeds);
  let kept = 0;
  for (const [k, j] of marks.entries()) {
    const i = tileAtSquare(...layout7Square(j));
    if (i >= 0) { assert.equal(back.fields[i].growth, k + 1, `old tile ${j}`); kept++; }
  }
  assert.ok(kept >= 2, 'most stay on their own square');
  assert.deepEqual(parseSave(serialise(back)).fields, back.fields);
});
test('a short save from before the open ground still loads onto the fields', () => {
  const old = calm(T0);
  delete old.tileLayout;
  old.fields = Array.from({ length: 36 }, (_, i) => Object.assign({}, old.fields[0], { owned: i < 6 }));
  old.fields[10].crop = 'wheat';
  const back = parseSave(serialise(old));
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.equal(back.fields.filter((f) => f.crop === 'wheat').length, 1);
  assert.ok(back.fields.every((f) => f.owned));
});
test('saves from the 691-tile farm lose only the tiles under the back pond and the roadhouse track', () => {
  const old = calm(T0);
  delete old.tileLayout;
  old.fields = Array.from({ length: 691 }, (_, i) => Object.assign({}, old.fields[0], { owned: i < 6, crop: null }));
  for (const i of [300, 570, 690]) Object.assign(old.fields[i], { owned: true, crop: 'wheat' });
  const cash = old.cash;
  const seeds = old.seeds.wheat || 0;
  const back = parseSave(serialise(old));
  assert.equal(back.fields.length, FIELD_COUNT);
  assert.equal(back.fields.filter((f) => f.crop).length, 2);
  assert.equal(back.cash, cash + 30);
  assert.equal(back.seeds.wheat, seeds + 1);
  assert.deepEqual(parseSave(serialise(back)).fields, back.fields);
});
test('saves from the 642, 760 and 1014-tile farms keep every crop', () => {
  for (const [layout, n] of [[2, 642], [3, 760], [4, 1014]]) {
    const old = calm(T0);
    old.tileLayout = layout;
    old.fields = Array.from({ length: n }, (_, i) => Object.assign({}, old.fields[0], { owned: i < 6, crop: null }));
    for (const i of [5, 200, n - 1]) Object.assign(old.fields[i], { owned: true, crop: 'wheat' });
    const cash = old.cash;
    const back = parseSave(serialise(old));
    assert.equal(back.fields.length, FIELD_COUNT);
    assert.equal(back.tileLayout, TILE_LAYOUT);
    assert.equal(back.fields.filter((f) => f.crop).length, 3, `layout ${layout}`);
    assert.equal(back.cash, cash);
    assert.deepEqual(parseSave(serialise(back)).fields, back.fields);
  }
  assert.equal(new Set(MOVED_FROM_642).size, 642);
  assert.equal(new Set(MOVED_FROM_760).size, 760);
  assert.equal(new Set(MOVED_FROM_1014).size, 1014);
});
test('the week ahead: the Gazette outlook comes true next week', () => {
  for (let k = 0; k < 40; k++) {
    const t = T0 + k * 3.5 * DAY;
    const o = outlook(t);
    const g = gazette(t + WEEK);
    assert.equal(o.tip, g.tip);
    assert.equal(o.glutNext, g.glut);
    assert.equal(o.pest, g.pest);
    assert.equal(o.budget, g.budget);
    assert.deepEqual(o.blake, miseWants(t + WEEK));
    assert.ok(o.reviewIn >= 1 && o.reviewIn <= 4);
    const later = cashRate(t + o.reviewIn * WEEK);
    assert.equal(o.rateMove, later > cashRate(t) ? 'up' : later < cashRate(t) ? 'down' : 'hold');
  }
});
test('week-ahead headlines only ever agree with the outlook', () => {
  let shown = 0;
  for (let k = 0; k < 120; k++) {
    const t = T0 + k * 2.5 * DAY;
    const o = outlook(t);
    assert.ok(o.headlines.length >= 2 && o.headlines.length <= 3);
    for (const text of o.headlines) assert.ok(fits(text, o), text);
    if (o.headlines.length) shown++;
  }
  assert.equal(shown, 120);
  // Every crop, pest, budget and rate move the game can produce has lines to pick from.
  for (const id of ['saltbush', 'sparkbeet', 'rattlebean', 'wheat', 'duskspud', 'lantern']) assert.ok(CROP_LINES[`${id}:wanted`].length >= 3);
  for (const f of ['root', 'tuber', 'gourd', 'herb', 'grain', 'legume']) assert.ok(PEST_LINES[f].length >= 3);
  for (const b of BUDGETS) assert.ok(BUDGET_LINES[b.head].length >= 3, b.head);
  for (const m of ['up', 'down', 'hold', 'review']) assert.ok(RATE_LINES[m].length >= 3);
});
test('green patch stories fit Glowstead: twenty of them, nobody else about, no fence', () => {
  assert.equal(GREEN_PATCH.length, 20);
  for (const g of GREEN_PATCH) {
    assert.ok(g.head && g.body && (g.kind === 'greening' || g.kind === 'lesson'), g.head);
    assert.doesNotMatch(g.body, /\b(he|his|him|neighbours?|children|chickens?|lettuce|miles)\b/i, g.head);
    assert.doesNotMatch(g.body.replace(/old fence line/g, ''), /fence/i, g.head);
  }
});
test('crop cards: eight real crops, each with a fact and a Mabel line, tied only to crops the farm grows', () => {
  assert.equal(CROP_CARDS.length, 8);
  for (const c of CROP_CARDS) {
    assert.ok(c.name && c.desc && c.season && c.fact && c.mabel && c.days > 0, c.name);
    if (c.game) assert.ok(CROPS[c.game], `${c.name} -> ${c.game}`);
    assert.doesNotMatch(c.mabel, /\b(sleep|blink|snore|eyes?)\b/i, c.name);
  }
  assert.equal(cardFor('wheat').name, 'Wheat');
  assert.equal(cardFor('prize').name, 'Pumpkin');
  assert.equal(cardFor('sparkbeet'), null);
  assert.equal(new Set(CROP_CARDS.filter((c) => c.game).map((c) => c.game)).size, CROP_CARDS.filter((c) => c.game).length);
});
console.log(`\n${passed} tests passed`);
