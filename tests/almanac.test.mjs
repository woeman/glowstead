// Run with: node tests/almanac.test.mjs. Eighty crops, seventy dishes, strays, clues and the family tree.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CROPS, CROP_ORDER, HYBRIDS, STRAYS, depthOf, fairValue } from '../js/crops.js';
import { MEALS, COURSES } from '../js/meals.js';
import { AREA_CROPS, AREA_CROP_IDS } from '../js/areas-data.js';
import * as A from '../js/almanac.js';
import { STRAY_ODDS, STRAY_SEEDS, MILES } from '../js/strays.js';
import { newState, simulate, harvest, serialise, parseSave, HOUR, DAY } from '../js/state.js';
import { inShop, buySeeds } from '../js/economy.js';
import { spellKind } from '../js/weather.js';
import * as T from '../js/town.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = Date.UTC(2026, 11, 1);
const farm = () => {
  const s = newState(T0);
  s.hazards = false; s.cash = 1e6; s.town.goodwill = 1e4; s.town.sparks = 900;
  for (const id of CROP_ORDER) s.crate[id] = 1e5;
  for (const p of T.PROJECTS) s.town.built[p.id] = T0;
  return s;
};
// Picks one ripe tile of a crop at time t, with its soil, water and neighbours set up first.
const pick = (s, t, crop, { soil = 1, wetH = 0, beside = [] } = {}) => {
  s.lastSim = t;
  for (const p of s.fields) Object.assign(p, { crop: null, growth: 0 });
  Object.assign(s.fields[14], { crop, growth: CROPS[crop].growH, soil, wetH });
  const spots = near(s);
  beside.forEach((id, k) => Object.assign(s.fields[spots[k]], { crop: id, growth: 0 }));
  return harvest(s, t, 14);
};
import { neighbours } from '../js/state.js';
const near = () => neighbours(14, 'fields');
// A calm hour of the day (local time) with this weather, or the first with none of the dusty kinds.
const at = (hour, dusty) => {
  for (let k = 0; k < 4000; k++) {
    const t = T0 + k * HOUR;
    const kind = spellKind(Math.floor(t / (6 * HOUR)));
    if (new Date(t).getHours() === hour && ['haze', 'storm'].includes(kind) === dusty) return t;
  }
  throw new Error('no such hour');
};

test('eighty crops and seventy dishes, each with its own name and words', () => {
  assert.equal(CROP_ORDER.length, 80);
  assert.equal(new Set(CROP_ORDER).size, 80);
  assert.deepEqual(new Set(CROP_ORDER), new Set(Object.keys(CROPS)));
  assert.equal(MEALS.length, 70);
  for (const key of ['name', 'blurb', 'hint']) { const all = CROP_ORDER.map((id) => CROPS[id][key]).filter(Boolean); assert.equal(new Set(all).size, all.length, key); }
  for (const key of ['id', 'name', 'hint', 'review', 'text']) assert.equal(new Set(MEALS.map((m) => m[key])).size, 70, key);
  for (const id of HYBRIDS.concat(STRAYS)) assert.ok(CROPS[id].hint, id);
  for (const m of MEALS) { assert.ok(COURSES[m.course], m.id); for (const id of m.pot) assert.ok(AREA_CROPS[id] || (CROPS[id] && !CROPS[id].prize), `${m.id}: ${id}`); }
});

test('every crop is good for something: a dish, and a cross that isn’t the end of the line', () => {
  for (const id of CROP_ORDER) if (!CROPS[id].prize) assert.ok(MEALS.some((m) => m.pot.includes(id)), `${id} goes in a dish`);
  for (const id of STRAYS) assert.ok(A.childrenOf(id).length, `${id} can be crossed`);
  assert.equal(Math.max(...HYBRIDS.map(depthOf)), 5);
  assert.deepEqual(HYBRIDS.filter((id) => depthOf(id) === 5), ['littlesun']);
  // Each dish worth hunting for: rarer things in the pot, dearer plate.
  assert.equal(T.platePrice(['littlesun', 'cometgourd', 'longweekend']), Math.max(...MEALS.map((m) => T.platePrice(m.pot))));
});

test('prices keep step with growing time, and the six families are even', () => {
  const fam = {};
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    fam[c.family] = (fam[c.family] || 0) + 1;
    assert.ok(c.growH <= 168 && c.leaf && c.fruit && c.glow, id);
    if (c.stray || (c.parents && !['staticcress', 'toastwheat', 'maracaspud', 'frontbar', 'cathedral'].includes(id))) {
      const off = (c.price * c.yield) / fairValue(c.growH, depthOf(id));
      assert.ok(off > 0.78 && off < 1.25, `${id} is ${off.toFixed(2)} of its fair price`);
      assert.ok(c.yield >= 3 && c.yield <= 6 && c.seedsBack >= 1, id);
    }
  }
  assert.equal(Object.keys(fam).length, 6);
  assert.ok(Math.max(...Object.values(fam)) - Math.min(...Object.values(fam)) <= 2, JSON.stringify(fam));
});

test('plenty can be bred without waiting for a season to come round', () => {
  const can = new Set(CROP_ORDER.filter((id) => !CROPS[id].parents && CROPS[id].season == null));
  for (let k = 0; k < 6; k++) for (const h of HYBRIDS) if (CROPS[h].parents.every((p) => can.has(p))) can.add(h);
  assert.ok(can.size >= 60, `${can.size}`);
});

test('strays: each turns up in its own circumstance, is certain in the end, and never comes twice', () => {
  const day = at(12, false);
  const night = at(22, false);
  const dusty = at(12, true);
  const how = {
    nightcap: (s) => pick(s, night, 'wheat'),
    gritmelon: (s) => pick(s, dusty, 'wheat'),
    billabonglily: (s) => pick(s, day, 'duskspud', { wetH: 24 }),
    paddocktruffle: (s) => pick(s, day, 'wheat', { soil: 1.2 }),
    gossipfern: (s) => pick(s, day, 'wheat', { beside: ['saltbush', 'lantern', 'sparkbeet'] }),
    leftoverbean: (s) => { s.town.menu = []; T.cookPot(s, day, ['saltbush', 'saltbush', 'saltbush']); },
    dropgourd: (s) => { s.lastSim = day; s.town.forest = [{ slot: 0, crop: 'wheat', t: day - 20 * DAY, got: 0 }]; T.gatherWindfalls(s, day); },
    oldreliable: (s) => { s.town.picked = MILES; pick(s, day, 'wheat'); },
  };
  assert.deepEqual(Object.keys(how).sort(), [...STRAYS].sort());
  for (const [id, go] of Object.entries(how)) {
    const s = farm();
    const most = STRAY_ODDS[CROPS[id].stray] * 2;
    let k = 0;
    while (!s.town.found[id] && k <= most) { go(s); k++; }
    assert.ok(s.town.found[id], `${id} after ${k}`);
    assert.ok(k <= most);
    assert.deepEqual(Object.keys(s.town.found), [id], 'and only that one');
    assert.equal(s.seeds[id], STRAY_SEEDS);
    assert.ok(s.town.news.some((x) => x.k === 'stray' && x.id === id));
    assert.ok(inShop(id, day, s) && buySeeds(s, s.lastSim, id, 1), 'the shop stocks it afterwards');
    for (let j = 0; j < most; j++) go(s);
    assert.equal(s.town.news.filter((x) => x.k === 'stray' && x.id === id).length, 1);
  }
  // An ordinary midday pick finds nothing, and nothing turns up before the shed is built.
  const s = farm();
  for (let j = 0; j < 400; j++) { s.town.picked = 0; pick(s, day, 'wheat'); }
  assert.deepEqual(s.town.found, {});
  delete s.town.built.bench;
  for (let j = 0; j < 100; j++) pick(s, night, 'wheat');
  assert.deepEqual(s.town.found, {});
});

test('asking Pru: one parent for a spark, the other for two, starting with one you know', () => {
  const s = farm();
  assert.deepEqual(A.cluesFor(s, 'bedside'), []);
  s.town.sparks = 2;
  assert.equal(A.askPru(s, 'bedside'), 'lantern', 'the lantern is known, the mushroom isn’t');
  assert.equal(s.town.sparks, 1);
  assert.equal(A.askPru(s, 'bedside'), null, 'not enough for the second');
  s.town.sparks = 2;
  assert.equal(A.askPru(s, 'bedside'), 'nightcap');
  assert.equal(A.clueCost(s, 'bedside'), 0);
  assert.equal(A.askPru(s, 'wheat'), null);
  assert.equal(A.askPru(s, 'nightcap'), null, 'a stray has no parents to name');
  assert.deepEqual(A.cluesFor(parseSave(serialise(s)), 'bedside'), ['lantern', 'nightcap']);
});

test('crosses cost more the deeper they go, and the whole almanac can be filled', () => {
  const s = farm();
  for (const id of STRAYS) s.town.found[id] = T0;
  let spent = 0;
  for (const id of HYBRIDS) {
    const [a, b] = CROPS[id].parents;
    assert.ok(!A.known(s, id));
    const p = T.splicePlan(s, a, b);
    assert.equal(p.cost, T.CROSS_COST[depthOf(id)]);
    spent += p.cost;
    assert.equal(T.splice(s, T0, a, b).crop, id);
  }
  assert.equal(A.knownCount(s), 80);
  assert.equal(spent, 256);
  assert.equal(s.town.pages.crops, 8);
  assert.equal(s.town.news.filter((x) => x.k === 'crops').length, 7);
  for (const id of CROP_ORDER) assert.deepEqual(A.stillToFind(s, id), { all: 0, now: 0 });
  for (const id of AREA_CROP_IDS) s.crate[id] = 99;
  for (const m of MEALS) { s.town.menu = []; assert.ok(T.cookPot(s, T0, m.pot).isNew, m.id); }
  assert.equal(A.mealCount(s), 70);
  assert.equal(s.town.pages.meals, 7);
});

test('a farm from before the big almanac keeps what it bred and gets the new pages', () => {
  const s = farm();
  s.town.found = { discogourd: T0, aurora: T0 };
  s.town.meals = { floater: 3 };
  const old = JSON.parse(serialise(s));
  for (const k of ['tries', 'clues', 'pages', 'news']) delete old.town[k];
  const back = parseSave(JSON.stringify(old));
  assert.equal(A.knownCount(back), 14);
  assert.deepEqual([back.town.tries, back.town.clues, back.town.pages, back.town.news], [{}, {}, {}, []]);
  simulate(back, T0 + HOUR);
  assert.ok(T.splice(back, T0 + HOUR, 'saltbush', 'wheat'));
});

test('the words are Australian, on the right story, and free of other people’s brands', () => {
  const text = CROP_ORDER.map((id) => `${CROPS[id].name} ${CROPS[id].blurb} ${CROPS[id].hint || ''}`).concat(MEALS.map((m) => `${m.name} ${m.hint} ${m.review} ${m.text}`));
  for (const line of text) {
    assert.doesNotMatch(line, /apocalyp|wasteland|fallout|vault|mutant|radiation|irradiat|survivor|nuka|undefined/i, line);
    assert.doesNotMatch(line, /\b(color|flavor|favorite|gray|neighbor|center|fertilize|donut)\b/i, line);
    assert.doesNotMatch(line, /'/, `straight quote in: ${line}`);
  }
  for (const f of ['crops-more', 'meals']) assert.doesNotMatch(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), /\u2014/, 'no em dashes');
});
console.log(`\n${n} almanac tests passed`);
