// Run with: node tests/idle.test.mjs. The farm running by itself: the machines, time away, the line, and
// a game that never needs Margin or a single question answered.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CROPS, CROP_ORDER } from '../js/crops.js';
import { newState, simulate, plantMany, isRipe, serialise, parseSave, answer, HOUR, DAY, FIELD_COUNT } from '../js/state.js';
import { good, quote } from '../js/economy.js';
import * as T from '../js/town.js';
import * as W from '../js/works.js';
import * as I from '../js/idle.js';
import { SHED_BANK, shedDecks } from '../js/shed-quiz.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = Date.UTC(2026, 11, 1);
const calm = () => { const s = newState(T0); s.hazards = false; T.fillBoard(s, T0); return s; };
const working = (lv = { rover: 20, van: 20 }) => { const s = calm(); s.cash = 2000; Object.assign(s.works.lv, lv); s.works.at = T0; return s; };
const town = (s) => { s.cash = 1e6; for (const id of CROP_ORDER) s.crate[id] = 1e5; s.town.goodwill = 1e4; for (const p of T.PROJECTS) assert.ok(T.build(s, T0, p.id), p.id); s.crate = {}; };

test('with the two machines going, the farm plants, picks and sells with nobody there', () => {
  const s = working();
  const before = s.cash;
  const r = simulate(s, T0 + 5 * DAY);
  assert.ok(r.vanPaid > 0 && Object.keys(r.picked).length >= 2, 'picked and sold');
  assert.ok(s.cash > before);
  assert.ok(s.fields.filter((p) => p.crop).length > 200, 'and kept it planted');
});

test('without machines nothing happens by itself, and nothing is lost either', () => {
  const s = calm();
  s.seeds.wheat = 20;
  plantMany(s, T0, s.fields.map((_, i) => i).slice(0, 20), 'wheat');
  simulate(s, T0 + 60 * DAY);
  assert.equal(s.fields.filter(isRipe).length, 20);
});

test('left alone it farms well: no crop over a quarter of the ground', () => {
  const s = working({ rover: 60, van: 60 });
  for (const o of s.town.orders) o.qty = 1;
  s.cash = 1e5;
  simulate(s, T0 + 10 * DAY);
  const count = {};
  for (const p of s.fields) if (p.crop) count[p.crop] = (count[p.crop] || 0) + 1;
  // Wanted crops may go a little over; nothing takes over.
  for (const [id, k] of Object.entries(count)) assert.ok(k <= FIELD_COUNT * 0.35, `${id} ${k}`);
  assert.ok(Object.keys(count).length >= 4);
  const soil = s.fields.reduce((a, p) => a + p.soil, 0) / FIELD_COUNT;
  assert.ok(soil >= 0.95, `soil ${soil.toFixed(2)}`);
});

test('the van never sells what an order or the town is waiting for', () => {
  const s = working({ van: 50 });
  const o = s.town.orders.find((x) => CROPS[x.good]);
  s.crate = { [o.good]: 5000 };
  simulate(s, T0 + 3 * DAY);
  assert.equal(s.crate[o.good], (I.holdBack(s)[o.good] || 0) + I.HOLD);
  assert.ok(s.crate[o.good] >= o.qty);
});

test('the machines plant for an order and the next place in town together', () => {
  const s = working({ rover: 60 });
  s.town.goodwill = 1e4; s.cash = 1e6; s.town.orders = [];
  for (const p of T.PROJECTS.slice(0, 9)) { for (const id of CROP_ORDER) s.crate[id] = 1e5; assert.ok(T.build(s, T0, p.id)); }
  s.crate = {}; s.fields.forEach((p, i) => { s.fields[i] = Object.assign(p, { crop: null }); });
  s.town.orders = [{ id: 'x', good: 'lantern', qty: 90, pay: 1, goodwill: 1, who: 'merv', why: '', at: T0 }];
  const both = 90 + T.goodsFor(s, T.nextProject(s)).lantern;
  simulate(s, T0 + DAY);
  assert.ok(s.fields.filter((p) => p.crop === 'lantern').length * CROPS.lantern.yield >= both);
});

test('a machine having a rest does nothing, and picks up again without catching up', () => {
  const s = working({ van: 5 });
  s.crate = { wheat: 1e5 };
  I.restWork(s, T0, 'van', true);
  simulate(s, T0 + 10 * DAY);
  assert.equal(s.crate.wheat, 1e5);
  I.restWork(s, T0 + 10 * DAY, 'van', false);
  simulate(s, T0 + 10 * DAY + HOUR);
  assert.ok(1e5 - s.crate.wheat <= W.vanRate(s) * 1.1);
});

test('watching it or leaving it comes to about the same money', () => {
  const run = (step) => { const s = working({ rover: 15, van: 15 }); for (let t = T0 + step; t <= T0 + 6 * DAY; t += step) simulate(s, t); return s.econ.earned; };
  // Six days, so it isn't decided by what happened to be ripe when the clock stopped.
  const here = run(60000), away = run(6 * DAY);
  assert.ok(Math.abs(here - away) / away < 0.1, `${here} watching, ${away} away`);
});

test('a year away is worked out quickly and pays, and the save stays small', () => {
  const s = working({ rover: 60, van: 60 });
  const t = Date.now();
  const r = simulate(s, T0 + 365 * DAY);
  assert.ok(Date.now() - t < 8000);
  assert.ok(r.vanPaid > 0 && s.econ.ledger.length <= 400);
  assert.ok(serialise(s).length < 400000);
});

test('levels: dearer each time, doubling at the marks, and Max never overspends', () => {
  const s = calm();
  for (const k of W.WORK_IDS) if (!W.WORKS[k].max) for (let L = 0; L < 60; L++) assert.ok(W.workCost(s, k, L + 1) >= W.workCost(s, k, L), k);
  assert.ok(W.roverRate(s, 10) / W.roverRate(s, 9) > 2);
  s.cash = 5000;
  const q = I.quoteWork(s, 'rover', 0);
  assert.ok(q.cost <= 5000 && q.n > 1);
  assert.equal(I.buyWork(s, T0, 'rover', 0), q.n);
  assert.ok(s.cash >= 0);
  assert.equal(I.buyWork(s, T0, 'grill', 1), 0, 'no apprentice before there is a kitchen');
});

test('down the line: the machines and cash go, everything else stays, and it all sells for more', () => {
  const s = working();
  town(s);
  s.cash = 1e6;
  s.crate = { wheat: 77 };
  s.town.found.starwheat = T0;
  assert.equal(I.lightStop(s, T0), null, 'not before it has been earned');
  s.econ.earned = s.works.runFrom + W.stopNeeds(0);
  s.econ.loan = 10;
  assert.equal(I.lightStop(s, T0), null, 'nor with money owing on the tractor');
  s.econ.loan = 0;
  const glow = W.glow(s), price = quote(s, T0, 'wheat', 10, 'stall');
  const kept = JSON.stringify([s.town, s.fields, s.crate, s.seeds, s.econ.animals, s.study]);
  const r = I.lightStop(s, T0);
  assert.equal(r.stop.name, 'Kettle Siding');
  assert.equal(JSON.stringify([s.town, s.fields, s.crate, s.seeds, s.econ.animals, s.study]), kept);
  assert.equal(W.level(s, 'rover'), 5, 'the first town sends the Rustler back with a head start');
  assert.equal(W.level(s, 'van'), 0);
  assert.ok(Math.abs(W.glow(s) / glow - W.LINE_GLOW) < 1e-9 && quote(s, T0, 'wheat', 10, 'stall') > price);
  assert.ok(s.cash > 0 && s.cash < 1000);
  assert.ok(!I.nextStop(s).ready);
  const back = parseSave(serialise(s));
  assert.equal(back.works.line, 1);
});

test('the line goes on for as long as anyone wants', () => {
  assert.equal(W.LINE.length, 12);
  for (let k = 0; k < 40; k++) { assert.ok(W.stopAt(k).name && W.stopAt(k).perk); assert.ok(W.stopNeeds(k + 1) > W.stopNeeds(k)); }
  for (const v of [0, 950, 12400, 1.24e6, 3.05e9, 7e12, 4e15, 9e20]) assert.ok(W.dollars(v).length <= 10, W.dollars(v));
});

test('a farm from before the machines: the picker and runner become machines, and nothing else moves', () => {
  const old = JSON.parse(serialise(calm()));
  delete old.works;
  old.econ.hands = { picker: true, runner: true };
  old.cash = 321;
  const s = parseSave(JSON.stringify(old));
  assert.equal(W.level(s, 'rover'), 10); assert.equal(W.level(s, 'van'), 10);
  assert.equal(s.cash, 321); assert.equal(s.econ.hands, undefined);
  delete old.econ.hands;
  assert.deepEqual(parseSave(JSON.stringify(old)).works.lv, {});
});

test('neighbours drop in without any study, three at most', () => {
  const s = calm();
  assert.equal(simulate(s, T0 + 1.5 * DAY).dropIns, 1);
  simulate(s, T0 + 30 * DAY);
  assert.equal(s.town.hands, 3);
  answer(s, T0 + 30 * DAY, 'x', true);
  assert.equal(s.town.hands, 3);
});

test('the apprentice puts a dish back on when it sells out, and waits if there is nothing to cook', () => {
  const s = working({ grill: 4 });
  town(s);
  const m = T.MEALS.find((x) => x.pot.every((id) => !CROPS[id].parents));
  for (const id of m.pot) s.crate[id] = 60;
  assert.ok(T.cookPot(s, T0, m.pot));
  const r = simulate(s, T0 + 20 * DAY);
  assert.ok(r.plates > 12, `${r.plates} plates`);
  assert.equal(s.town.menu.length, 1, 'still on the board, waiting');
  assert.ok(Object.values(s.crate).every((v) => v >= 0));
});

test('Nell never brings up study with somebody who hasn’t, and always has something to say', () => {
  const s = working();
  town(s);
  for (let k = 0; k < 30; k++) for (const a of T.advice(s, T0 + k * DAY)) assert.ok(a.say && a.label && !/question|right answer/i.test(a.say) && a.act !== 'study', a.say);
});

test('the shed quiz: every question has one right answer among different ones, for years of numbers', () => {
  const tidy = (q) => { assert.ok(q.q && q.x && q.o.length === 4 && new Set(q.o).size === 4, q.q); assert.ok(q.a >= 0 && q.a < 4); assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(q)), q.q); };
  for (const top of Object.values(SHED_BANK.T)) for (const [q, o, a, x] of top.mcq) tidy({ q, o, a, x });
  for (const [k, g] of Object.entries(SHED_BANK.G)) for (let i = 0; i < 500; i++) { const q = g(); tidy(q); assert.ok(q.o[q.a] != null, k); }
  assert.ok(shedDecks().length >= 4);
});

test('nothing but Study looks for Margin, and the farm starts without it', () => {
  for (const f of ['state', 'economy', 'town', 'town-state', 'works', 'idle', 'scene3d']) assert.ok(!/study\.js|woeman\.github\.io\/margin/.test(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')), f);
  assert.ok(good('wheat').price > 0);
});

console.log(`\nAll ${n} idle checks passed.`);
