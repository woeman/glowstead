// Run with: node tests/areas.test.mjs. Further out: the creek, the mine and the salt lake. Opening them,
// what grows there, the buildings, the secrets, and how long it all lasts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CROPS, CROP_ORDER } from '../js/crops.js';
import { MEALS } from '../js/meals.js';
import { newState, simulate, harvestMany, plant, water, serialise, parseSave, HOUR, DAY } from '../js/state.js';
import { good, quote } from '../js/economy.js';
import * as T from '../js/town.js';
import * as W from '../js/works.js';
import * as I from '../js/idle.js';
import * as R from '../js/areas.js';
import * as Y from '../js/story.js';
import { emptyAreas, WHEEL_SPEED, TEAROOM_GLOW, LIGHT_ORDERS } from '../js/areas-state.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = Date.UTC(2026, 11, 1);
const { AREAS, AREA_IDS, AREA_CROPS, AREA_CROP_IDS } = R;
const rich = (s) => { s.cash = 1e9; for (const id of CROP_ORDER.concat(AREA_CROP_IDS)) s.crate[id] = 1e6; return s; };
const farm = (town = true) => { const s = newState(T0); s.hazards = false; if (town) for (const p of T.PROJECTS) s.town.built[p.id] = T0; T.fillBoard(s, T0); return s; };
const opened = (...ids) => { const s = rich(farm()); for (const a of ids) assert.ok(R.openArea(s, T0, a), a); return s; };
const buildAll = (s, a, t = T0) => { for (const b of AREAS[a].builds.filter((x) => !R.hasBuilt(s, a, x.id))) { rich(s); assert.ok(R.buildThere(s, t, a, b.id), b.id); } };

test('three places, twelve crops, twelve buildings, eighteen secrets, six people, all named once', () => {
  assert.equal(AREA_IDS.length, 3);
  assert.equal(AREA_CROP_IDS.length, 12);
  for (const a of AREA_IDS) {
    const A = AREAS[a];
    assert.deepEqual(A.crops, AREA_CROP_IDS.filter((id) => AREA_CROPS[id].area === a));
    assert.equal(A.builds.length, 4); assert.equal(A.secrets.length, 6); assert.equal(A.people.length, 2);
    assert.equal(A.builds.reduce((x, b) => x + (b.opens || 0), R.bedCount({ areas: { open: {}, built: {} } }, a)), 12);
    for (const id of A.crops) if (AREA_CROPS[id].from) assert.ok(R.buildOf(a, AREA_CROPS[id].from), id);
    for (const x of A.secrets) if (x.when.built) assert.ok(R.buildOf(a, x.when.built), x.id);
    // A building only ever asks for what can be growing by then.
    A.builds.forEach((b, k) => { for (const id of Object.keys(b.goods)) { const from = AREA_CROPS[id].from; assert.ok(!AREA_CROPS[id].secret && AREA_CROPS[id].area === a && (!from || A.builds.findIndex((x) => x.id === from) < k), `${b.id}: ${id}`); } });
  }
  const names = CROP_ORDER.map((id) => CROPS[id].name).concat(AREA_CROP_IDS.map((id) => AREA_CROPS[id].name));
  assert.equal(new Set(names).size, names.length);
  for (const id of AREA_CROP_IDS) { assert.ok(!CROPS[id], id); assert.equal(good(id).name, AREA_CROPS[id].name); assert.ok(MEALS.some((m) => m.pot.includes(id)), `${id} goes in a dish`); }
});

test('the words: our spelling, tidy quotes, nothing from the old story', () => {
  const words = [...Object.values(AREA_CROPS).flatMap((c) => [c.name, c.blurb]), ...Object.values(AREAS).flatMap((A) => [A.name, A.where, A.text, A.done, A.all.name, A.all.text, ...A.builds.flatMap((b) => [b.name, b.text, b.done, b.perk]), ...A.secrets.flatMap((x) => [x.name, x.clue, x.text])])];
  assert.equal(new Set(words).size, words.length);
  for (const w of words) {
    assert.doesNotMatch(w, /[—–'"]|undefined|apocalyp|wasteland|fallout|bunker|survivor|radiation|irradiat|mutant|nobody left|\b(color|favorite|center|gray|neighbor|realize)\b/i, w);
    assert.equal((w.match(/“/g) || []).length, (w.match(/”/g) || []).length, w);
  }
});

test('they open in order, each once its place in town is up, and take exactly what they say', () => {
  const s = rich(farm(false));
  assert.equal(R.nextArea(s), null);
  assert.ok(!R.openArea(s, T0, 'creek'), 'not before the sprinkler tower');
  for (const p of T.PROJECTS) s.town.built[p.id] = T0;
  assert.ok(!R.openArea(s, T0, 'mine'), 'the creek first');
  for (const a of AREA_IDS) {
    assert.equal(R.nextArea(s), a);
    s.cash = R.cashFor(s, AREAS[a]);
    for (const [id, q] of Object.entries(AREAS[a].goods)) s.crate[id] = q - 1;
    assert.ok(!R.openArea(s, T0, a), 'one short is short');
    for (const [id, q] of Object.entries(AREAS[a].goods)) s.crate[id] = q;
    assert.ok(R.openArea(s, T0, a));
    assert.equal(s.cash, 0);
    for (const id of Object.keys(AREAS[a].goods)) assert.equal(s.crate[id], 0);
    assert.equal(R.bedsOf(s, a).length, 4);
    rich(s);
  }
  assert.equal(R.nextArea(s), null);
});

test('beds hold three harvests and then wait for ever; picking keeps what was half grown', () => {
  const s = opened('creek');
  s.crate = {}; s.works.lv = {};
  const c = AREA_CROPS.billylily;
  assert.equal(R.waiting(s, 'creek', T0 + (c.growH - 0.1) * HOUR), 0);
  assert.equal(R.waiting(s, 'creek', T0 + c.growH * HOUR), 4);
  assert.equal(R.waiting(s, 'creek', T0 + 400 * DAY), 12);
  assert.deepEqual(R.pickArea(s, T0 + 1.5 * c.growH * HOUR, 'creek'), { billylily: 4 * c.yield });
  assert.equal(s.crate.billylily, 4 * c.yield);
  assert.equal(R.waiting(s, 'creek', T0 + 2 * c.growH * HOUR), 4, 'the half stayed');
  assert.deepEqual(R.pickArea(s, T0 + 1.6 * c.growH * HOUR, 'creek'), {});
});

test('buildings open beds and crops, and the third one brings it all home by itself', () => {
  const s = opened('creek');
  assert.ok(!R.canGrow(s, 'cordialcane') && !R.setBed(s, T0, 'creek', 0, 'cordialcane'));
  assert.ok(!R.buildThere(s, T0, 'creek', 'stones'), 'in order');
  buildAll(s, 'creek');
  assert.equal(R.bedsOf(s, 'creek').length, 12);
  assert.ok(R.canGrow(s, 'yabbage') && !R.canGrow(s, 'platypea'));
  assert.equal(R.nextBuild(s, 'creek'), null);
  s.crate = {}; s.works.lv = {};
  const r = simulate(s, T0 + 30 * DAY);
  assert.equal(r.further.billylily, s.crate.billylily);
  assert.ok(s.crate.billylily >= 100 * AREA_CROPS.billylily.yield, 'a month away is a month of lilies');
  assert.equal(R.waiting(s, 'creek', T0 + 30 * DAY), 0);
});

test('watching or leaving it comes to the same', () => {
  const go = (step) => { const s = opened('creek'); buildAll(s, 'creek'); s.crate = {}; s.works.lv = {}; for (let t = T0 + step; t <= T0 + 8 * DAY; t += step) simulate(s, t); return s.crate; };
  assert.deepEqual(go(HOUR), go(8 * DAY));
});

test('changing a bed picks what was ripe first', () => {
  const s = opened('creek');
  buildAll(s, 'creek');
  s.areas.built.creek = { punt: T0, stones: T0 };
  s.crate = {}; s.works.lv = {};
  R.bedsOf(s, 'creek')[0].at = T0;
  const got = R.setBed(s, T0 + DAY, 'creek', 0, 'yabbage');
  assert.equal(got.crop, 'billylily');
  assert.equal(s.crate.billylily, got.n);
  assert.equal(R.bedsOf(s, 'creek')[0].crop, 'yabbage');
});

test('Nell shares the beds out by what the next building wants', () => {
  const s = opened('creek');
  rich(s); R.buildThere(s, T0, 'creek', 'punt'); s.crate = {};
  R.nellsBeds(s, T0, 'creek');
  const crops = R.bedsOf(s, 'creek').map((b) => b.crop);
  assert.ok(crops.includes('billylily') && crops.includes('cordialcane'));
  // And keeps doing it until the lot's there.
  s.cash = 1e9; s.works.lv = {};
  let t = T0;
  while (R.areaShort(s, R.nextBuild(s, 'creek'))) { t += 12 * HOUR; R.pickArea(s, t, 'creek'); R.nellsBeds(s, t, 'creek'); assert.ok(t < T0 + 6 * DAY); }
});

test('the big ones help the whole farm', () => {
  const s = opened('creek', 'mine', 'lake');
  s.town.goodwill = 0;
  const was = { speed: W.speed(s), glow: W.glow(s), orders: W.orderBonus(s) };
  for (const a of AREA_IDS) buildAll(s, a);
  const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} ${y}`);
  near(W.speed(s), was.speed * WHEEL_SPEED);
  near(W.glow(s), was.glow * TEAROOM_GLOW);
  near(W.orderBonus(s), was.orders * LIGHT_ORDERS);
});

test('secrets: found once, only when showing, and four of them bring up the hidden crop', () => {
  const s = opened('creek');
  const noon = 12;
  assert.deepEqual(R.toFind(s, T0, 'creek', noon).filter((x) => !['tinboat'].includes(x)), ['bottle', 'thong']);
  assert.equal(R.findSecret(s, T0, 'creek', 'other', noon), null, 'not in daylight');
  const sparks = s.town.sparks;
  assert.ok(R.findSecret(s, T0, 'creek', 'other', 21).secret.name);
  assert.equal(R.findSecret(s, T0, 'creek', 'other', 21), null);
  assert.equal(s.town.sparks, sparks + R.SECRET_SPARKS);
  R.findSecret(s, T0, 'creek', 'bottle', noon); R.findSecret(s, T0, 'creek', 'thong', noon);
  assert.ok(!R.canGrow(s, 'platypea'));
  buildAll(s, 'creek');
  assert.equal(R.findSecret(s, T0, 'creek', 'bell', noon).crop, 'platypea');
  s.areas.picked.billylily = 5000;
  assert.equal(R.findSecret(s, T0, 'creek', 'peg', noon).all, null);
  // Every sort of weather turns up in a fortnight or two, so nothing has to be waited for for long.
  for (const [a, id] of [['creek', 'tinboat'], ['lake', 'flag']]) {
    s.areas.open[a] = T0;
    let worst = 0;
    for (let d = 0, gap = 0; d < 200; d++) { const seen = [8, 13, 18, 22].some((h) => R.showing(s, T0 + d * DAY + (h - 10) * HOUR, a, id, h)); gap = seen ? 0 : gap + 1; worst = Math.max(worst, gap); }
    assert.ok(worst < 14, `${id}: ${worst} days`);
  }
});

test('all six in a place: a story, sparks, and a quarter more off every bed', () => {
  const s = opened('creek');
  buildAll(s, 'creek');
  s.areas.picked.billylily = 5000; s.works.lv = {};
  let t = T0, last = null;
  while (!last || !last.all) { for (const id of R.toFind(s, t, 'creek', 21)) last = R.findSecret(s, t, 'creek', id, 21); t += 6 * HOUR; }
  assert.equal(last.all, AREAS.creek.all);
  s.crate = {}; s.areas.beds.creek = [{ crop: 'billylily', at: T0 }];
  assert.equal(R.pickBed(s, T0 + 6 * HOUR, 'creek', 0).n, 15);
});

test('what grows there sells, goes on the board once picked, and the van keeps some for the buildings', () => {
  const s = opened('creek');
  s.crate = { billylily: 50 };
  assert.ok(quote(s, T0, 'billylily', 10, 'stall') > 0);
  assert.ok(!T.orderable(s, T0).includes('billylily'));
  s.areas.picked.billylily = 1; s.town.orders = [];
  assert.ok(T.orderable(s, T0).includes('billylily'));
  assert.ok(I.holdBack(s).billylily >= AREAS.creek.builds[0].goods.billylily);
  let seen = false;
  for (let k = 0; k < 400 && !seen; k++) { s.town.orders = []; const o = T.writeOrder(s, T0); seen = AREA_CROPS[o.good] && o.qty > 0 && o.pay > 0; }
  assert.ok(seen, 'somebody wants lilies');
});

test('saves: further out comes through, older saves have none, and rubbish is mended', () => {
  const s = opened('creek', 'mine');
  R.findSecret(s, T0, 'creek', 'bottle', 12);
  assert.deepEqual(parseSave(serialise(s)).areas, JSON.parse(JSON.stringify(s.areas)));
  const old = JSON.parse(serialise(s));
  delete old.areas;
  assert.deepEqual(parseSave(JSON.stringify(old)).areas, emptyAreas());
  old.areas = { open: { creek: 5, moon: 5 }, beds: { creek: [{ crop: 'wheat', at: 'x' }, null] }, built: 3 };
  const back = parseSave(JSON.stringify(old));
  assert.equal(R.bedsOf(back, 'creek').length, 4);
  assert.ok(R.bedsOf(back, 'creek').every((b) => b.crop === 'billylily'));
  assert.ok(!back.areas.open.moon);
});

test('lighting a town down the line leaves everything out there alone', () => {
  const s = opened('creek');
  buildAll(s, 'creek');
  s.econ.earned = 1e12; s.econ.loan = 0;
  const was = JSON.stringify(s.areas);
  assert.ok(I.lightStop(s, T0));
  assert.equal(JSON.stringify(s.areas), was);
});

// A sensible player: does what Nell says, and calls in further out once a visit.
export function live(days, gapH = 24, further = true) {
  const s = newState(T0);
  T.starterPatch(s, T0);
  const when = {};
  const note = (k, t) => { when[k] = Math.round((t - T0) / DAY); };
  for (let t = T0; t < T0 + days * DAY; t += gapH * HOUR) {
    simulate(s, t);
    Y.bringPost(s, t);
    if (further) for (const a of AREA_IDS) {
      if (R.isOpen(s, a)) R.pickArea(s, t, a);
      if (R.isOpen(s, a)) R.nellsBeds(s, t, a);
      for (const id of R.toFind(s, t, a, (t / HOUR) % 24 < 12 ? 21 : 12)) R.findSecret(s, t, a, id, (t / HOUR) % 24 < 12 ? 21 : 12);
      if (R.isOpen(s, a) && R.foundAll(s, a) && !when[`${a}-secrets`]) note(`${a}-secrets`, t);
    }
    for (let k = 0; k < 80; k++) {
      const a = T.nextStep(s, t);
      const all = s.fields.map((_, i) => i);
      if (a.act === 'deliver') T.deliverOrder(s, t, a.order);
      else if (a.act === 'build') { T.build(s, t, a.project); note(a.project, t); }
      else if (a.act === 'areas' && further && a.id.startsWith('area-')) { const id = R.nextArea(s); assert.ok(R.openArea(s, t, id)); note(id, t); }
      else if (a.act === 'area' && a.tab === 'build' && further) { const b = R.nextBuild(s, a.area); assert.ok(R.buildThere(s, t, a.area, b.id)); note(b.id, t); }
      else if (a.act === 'harvest') harvestMany(s, t, all);
      else if (a.act === 'plantfor') T.plantForOrder(s, t, a.order);
      else if (a.act === 'water') all.forEach((i) => { if (!(s.fields[i].wetUntil > t)) water(s, t, i); });
      else if (a.act === 'plant') {
        const P = T.nextProject(s);
        const ids = Object.keys(((P && T.shortOf(s, P)) || { goods: {} }).goods).concat(['sparkbeet', 'wheat', 'duskspud', 'saltbush', 'rattlebean', 'lantern', 'zipcress']);
        for (const i of all) { const id = ids.find((x) => s.seeds[x] > 0); if (!id) break; if (!s.fields[i].crop) plant(s, t, i, id); }
      } else if (a.act === 'handorder') T.helpOrder(s, a.order);
      else if (a.act === 'handplace') T.helpPlace(s);
      else if (a.act === 'letter') { const l = Y.readLetter(s, a.who); if (!l.goods) Y.answerLetter(s, t, a.who, 0); } else if (a.act === 'special') Y.sendSpecial(s, t, a.who);
      else if (a.act === 'cook') T.cookPot(s, t, a.pot);
      else if (a.act === 'buywork') I.buyWork(s, t, a.work);
      else if (a.act === 'line' && a.id !== 'line-ahead') { I.lightStop(s, t); note(`town${s.works.line}`, t); }
      else if (a.id === 'rest') break;
      else T.snooze(s, t, a.id);
    }
  }
  return { s, when };
}
test('it lasts: one visit a day, the three places fill a good two months and leave the town alone', () => {
  const { s, when } = live(80);
  const order = ['creek', 'wheel', 'mine', 'tearoom', 'lake', 'light'].map((k) => `${k} ${when[k] || '...'}`).join(', ');
  console.log(`   one visit a day: town done day ${when.station}; ${order}; ${s.works.line} towns lit`);
  const share = AREA_IDS.reduce((x, a) => x + (R.isOpen(s, a) ? R.areaWorth(s, a) : 0), 0) * W.glow(s) * 0.9 / I.hourly(s, T0 + 80 * DAY);
  if (process.env.LOG) console.log('  ', JSON.stringify(when), 'share of what the farm makes', share.toFixed(2), 'letters', JSON.stringify(s.town.story.done));
  assert.ok(when.creek >= 4 && when.creek <= 12, `creek ${when.creek}`);
  assert.ok(when.station <= 18, `town ${when.station}`);
  assert.ok(when.light > 40, `the last building ${when.light}`);
  assert.ok(share > 0.02 && share < 0.4, 'the farm still matters most');
});
console.log(`\n${n} further out tests passed`);
