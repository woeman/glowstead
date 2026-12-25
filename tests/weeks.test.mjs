// Run with: node tests/weeks.test.mjs. Travellers, odd weather, parcels and the Show (js/weeks.js).
import assert from 'node:assert/strict';
import { CROPS, CROP_ORDER } from '../js/crops.js';
import { newState, simulate, weekIndex, weekStart, fairOpen, growRate, serialise, parseSave, HOUR, DAY, WEEK } from '../js/state.js';
import { GUEST_FX, ODD_FX, GUEST_IDS, ODD_IDS, guestOf, oddOf, oddAt, showDay, showOf, fxAt } from '../js/calendar.js';
import { spellKind, weatherAt, WEATHER, PARAMS } from '../js/weather.js';
import * as T from '../js/town.js';
import * as K from '../js/weeks.js';
import * as W from '../js/works.js';
import { GIFTS, PLAIN } from '../js/weeks/parcels.js';
import { SHOW_NAMES } from '../js/weeks/show.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = weekStart(60) + 9 * HOUR;
// A farm with the stall up for a day, so everything has started.
function farm(t = T0) {
  const s = newState(t - DAY); T.fillBoard(s, t - DAY);
  s.town.built.stall = t - DAY;
  simulate(s, t); K.turnWeeks(s, t);
  return s;
}
const stock = (s) => { for (const id of CROP_ORDER) s.crate[id] = 1e5; };

test('the calendar: every visitor and every odd day comes round once in twelve weeks, never close together', () => {
  for (const [ids, of] of [[GUEST_IDS, guestOf], [ODD_IDS, (w) => oddOf(w).id]]) {
    assert.equal(ids.length, 12);
    for (let lap = 0; lap < 40; lap++) assert.equal(new Set(ids.map((_, i) => of(lap * 12 + i))).size, 12);
    for (let w = 0; w < 480; w++) for (let k = 1; k <= 3; k++) assert.notEqual(of(w), of(w + k), `week ${w}`);
  }
});

test('odd weather: one whole day a week, inside its week, and never a storm at the same time', () => {
  for (let w = 0; w < 300; w++) {
    const o = oddOf(w);
    assert.ok(o.from >= weekStart(w) && o.to <= weekStart(w + 1));
    let hours = 0;
    for (let h = 3; h < 168; h += 6) if (oddAt(weekStart(w) + h * HOUR)) hours += 6;
    assert.equal(hours, 24);
    assert.equal(spellKind(o.spell), o.id); assert.equal(weatherAt(o.from + 3 * HOUR).name, K.ODD[o.id].name);
  }
  for (const id of ODD_IDS) for (const p of PARAMS) assert.ok(Number.isFinite(WEATHER[id][p]), `${id} ${p}`);
});

test('everything the week does helps, and it stops when the week does', () => {
  for (const fx of Object.values(GUEST_FX).concat(Object.values(ODD_FX))) for (const v of Object.values(fx)) assert.ok(v > 1 && v <= 2);
  const s = farm();
  const rates = { grow: () => W.speed(s), glow: () => W.glow(s), orders: () => W.orderBonus(s), plates: () => W.plateRate(s), machines: () => W.vanRate(s, 5) };
  for (const [k, f] of Object.entries(rates)) { s.fx = null; const a = f(); s.fx = { [k]: 1.5 }; assert.ok(Math.abs(f() / a - 1.5) < 1e-9, k); }
  const w = [...Array(24).keys()].map((i) => 60 + i).find((x) => oddOf(x).id === 'rain');
  const o = oddOf(w);
  const wet = farm(o.from - HOUR); const p = { crop: 'wheat' };
  const before = growRate(wet, p, o.from - HOUR);
  simulate(wet, o.from + HOUR); assert.ok(growRate(wet, p, o.from + HOUR) / before > 1.45);
  simulate(wet, o.to + HOUR); assert.ok(growRate(wet, p, o.to + HOUR) / before < 1.15);
});

test('nothing starts until the stall is up, and a new player isn’t swamped', () => {
  const s = newState(T0); T.fillBoard(s, T0);
  simulate(s, T0 + DAY); K.turnWeeks(s, T0 + DAY);
  assert.equal(s.fx, null); assert.ok(!s.town.wk.on); assert.deepEqual(K.weekAdvice(s, T0 + DAY).first, []);
  s.town.built.stall = T0 + DAY;
  K.turnWeeks(s, T0 + DAY + HOUR); assert.ok(!s.town.wk.on);
  K.turnWeeks(s, T0 + DAY + 5 * HOUR); assert.equal(s.town.wk.guests.length, 1); assert.equal(s.town.wk.step, 0);
});

test('a traveller’s favour: heard out, filled from the crate, paid over the odds, thanked for', () => {
  const s = farm();
  const id = guestOf(60);
  assert.equal(K.treat(s, T0, id), null, 'not before they’ve asked');
  const g = K.meet(s, id);
  assert.deepEqual(Object.keys(g.goods), K.GUESTS[id].calls[0].want);
  assert.equal(K.treat(s, T0, id), null, 'not without the goods');
  const market = Object.entries(g.goods).reduce((a, [c, q]) => a + CROPS[c].price * q, 0);
  assert.ok(K.guestPay(s, g) > market * 1.5);
  assert.ok(T.advice(s, T0).some((a) => a.id === `plant-guest-${id}-${Object.keys(g.goods)[0]}`) || s.town.orders.length, 'Nell can plant for it');
  stock(s);
  const was = [s.cash, s.town.goodwill, s.town.sparks];
  const out = K.treat(s, T0, id);
  assert.ok(out.keep && out.pay > 0 && s.cash > was[0] && s.town.goodwill > was[1] && s.town.sparks > was[2]);
  assert.equal(K.treat(s, T0, id), null, 'once a visit');
  assert.deepEqual(K.souvenirs(s), [id]); assert.deepEqual(K.guestNeeds(s), []);
  assert.equal(K.callOf(s, id).thanks, K.GUESTS[id].calls[0].thanks);
  K.turnWeeks(s, T0 + WEEK);
  assert.equal(K.guestHere(s, id), null, 'and off they go');
});

test('nobody is missed: they wait at the Galah, and pick up where they were next time round', () => {
  const s = farm();
  for (let w = 61; w <= 66; w++) K.turnWeeks(s, weekStart(w) + HOUR);
  assert.deepEqual(s.town.wk.guests.map((g) => g.id), [63, 64, 65, 66].map(guestOf));
  // The whole story, called on once every few months, over years, with half the visits ignored.
  const heard = new Set();
  for (let w = 67; w < 67 + 12 * 8; w++) {
    K.turnWeeks(s, weekStart(w) + HOUR); stock(s);
    if (w % 2) for (const g of [...s.town.wk.guests]) { K.meet(s, g.id); heard.add(K.callOf(s, g.id).say); K.treat(s, weekStart(w) + 2 * HOUR, g.id); }
  }
  for (const id of GUEST_IDS) for (const c of K.GUESTS[id].calls) assert.ok(heard.has(c.say), `${id}: ${c.say.slice(0, 40)}`);
  // Away for two years: the last few are about, and nothing has gone wrong.
  K.turnWeeks(s, weekStart(300));
  assert.ok(s.town.wk.guests.length <= K.ROOMS + 1 && s.town.wk.step <= K.STEP_MAX);
});

test('parcels: at most three on the step, in order, each with something useful, and they never run out', () => {
  const s = farm();
  let t = T0 + 400 * DAY;
  K.turnWeeks(s, t);
  assert.equal(s.town.wk.step, K.STEP_MAX);
  const kinds = new Set();
  for (let k = 0; k < K.PARCELS.length + 10; k++) {
    while (!s.town.wk.step) { t += 6 * HOUR; K.turnWeeks(s, t); }
    const P = K.openParcel(s, t);
    kinds.add(P.gift.k); assert.ok(P.gift.n > 0);
    if (k < K.PARCELS.length) assert.equal(P.name, K.PARCELS[k][1]); else assert.ok(!P.name && P.text);
  }
  assert.equal(kinds.size, new Set(GIFTS).size); assert.equal(K.shelf(s).length, K.PARCELS.length);
  const daily = farm(); let got = 0;
  for (let d = 1; d <= 84; d++) { K.turnWeeks(daily, T0 + d * DAY); while (K.openParcel(daily, T0 + d * DAY)) got++; }
  assert.ok(got >= 30 && got <= 37, `${got} in twelve weeks`);
});

test('the Show: judged at the fair, twelve classes a year, entered by Nell if not by you, crops come home', () => {
  for (let k = 20; k < 40; k++) assert.ok(fairOpen(showDay(k)) && !fairOpen(showDay(k) - 1) && showOf(showDay(k)) === k);
  assert.equal(new Set([0, 1, 2, 3].flatMap(K.classesOf)).size, 12);
  const s = farm();
  const N = K.nextShow(T0);
  assert.equal(N.k, 30); assert.equal(N.classes.length, 3);
  const c = N.classes[0];
  assert.ok(!K.enterShow(s, T0, c, 'wheat') || CROPS.wheat.family === K.CLASSES[c].want.family, 'nothing in the crate yet');
  stock(s);
  const best = K.enterable(s, c)[0];
  assert.ok(K.enterShow(s, T0, c, best));
  const crate = JSON.stringify(s.crate), cash = s.cash;
  K.turnWeeks(s, N.at - 1); assert.equal(s.town.wk.results.length, 0);
  K.turnWeeks(s, N.at + HOUR);
  const [r] = s.town.wk.results;
  assert.equal(r.classes[c].crop, best); assert.ok(!r.classes[c].nell && r.classes[N.classes[1]].nell);
  assert.equal(JSON.stringify(s.crate), crate); assert.ok(s.cash > cash);
  assert.equal(Object.keys(s.town.wk.rosettes).length, 3);
  K.turnWeeks(s, N.at + 2 * HOUR); assert.equal(s.town.wk.results.length, 1, 'judged once');
  K.turnWeeks(s, N.at + 8 * WEEK); assert.equal(Object.keys(s.town.wk.rosettes).length, 12, 'a year of shows without lifting a finger');
});

test('the Show can be won: everyday crops place, bred ones do better, and no class is a foregone conclusion', () => {
  const s = farm(); stock(s);
  for (const c of K.CLASS_IDS) {
    const ids = CROP_ORDER.filter((id) => K.eligible(c, id));
    const easy = Math.max(...ids.filter((id) => !CROPS[id].parents && !CROPS[id].stray && CROPS[id].season == null).map((id) => K.scoreOf(s, c, id)));
    const bred = Math.max(...ids.map((id) => K.scoreOf(s, c, id)));
    assert.ok(easy >= 26 && easy < 70, `${c} ${easy}`); assert.ok(bred >= 58 && bred > easy, `${c} ${bred}`);
    for (let k = 0; k < 40; k += 4) { const R = K.rivalsOf(k + K.CLASSES[c].season, c); assert.equal(R.length, 3); assert.ok(R[0].score <= 82 && R[2].score >= 42); }
    const top = ids.sort((a, b) => K.scoreOf(s, c, b) - K.scoreOf(s, c, a))[0];
    s.town.strains[top] = { bright: 4 };
    assert.ok(K.scoreOf(s, c, top) >= 76, `${c} ${K.scoreOf(s, c, top)}`);
    delete s.town.strains[top];
  }
});

test('the rain book fills itself, a spark for each new kind', () => {
  const s = farm();
  const sparks = s.town.sparks;
  K.turnWeeks(s, weekStart(85));
  assert.equal(Object.keys(s.town.wk.rain).length, 12); assert.equal(s.town.sparks - sparks >= 12, true);
});

test('saves: all of it comes through, an older save starts fresh, and rubbish is mended', () => {
  const s = farm(); K.meet(s, guestOf(60)); K.turnWeeks(s, T0 + 3 * WEEK);
  assert.deepEqual(parseSave(serialise(s)).town.wk, JSON.parse(JSON.stringify(s.town.wk)));
  const old = JSON.parse(serialise(s)); delete old.town.wk; old.town.built.stall = T0 - 90 * DAY;
  const back = parseSave(JSON.stringify(old));
  K.turnWeeks(back, T0); assert.equal(back.town.wk.guests.length, 1); assert.equal(back.town.wk.step, 1, 'and a parcel straight away');
  old.town.wk = { guests: 4, calls: [], step: 'x', on: 'yes', week: null };
  const mended = parseSave(JSON.stringify(old)).town.wk;
  assert.deepEqual(mended.guests, []); assert.deepEqual(mended.calls, {}); assert.equal(mended.step, 0); assert.equal(mended.on, false);
});

test('the words: all there, Australian, curly quotes, and on the right story', () => {
  const words = [];
  const dig = (v) => { if (typeof v === 'string') words.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(dig); };
  [K.GUESTS, K.ODD, K.PARCELS, PLAIN, K.CLASSES, SHOW_NAMES].forEach(dig);
  for (const id of GUEST_IDS) { const G = K.GUESTS[id]; assert.equal(G.calls.length, 3); for (const c of G.calls) for (const g of c.want) assert.ok(CROPS[g] && !CROPS[g].parents && CROPS[g].season == null, `${id} wants ${g}`); for (const k of ['name', 'role', 'arrives', 'does', 'keep', 'back', 'courier', 'shout']) assert.ok(G[k], `${id} ${k}`); }
  for (const id of ODD_IDS) for (const k of ['name', 'icon', 'quip', 'does', 'book', 'courier', 'shout', 'look']) assert.ok(K.ODD[id][k], `${id} ${k}`);
  assert.equal(K.PARCELS.length, 36); assert.equal(new Set(K.PARCELS.map((p) => p[1])).size, 36);
  for (const w of words) {
    assert.ok(!/['"]/.test(w), `straight quote: ${w}`);
    assert.ok(!/\b(color|favorite|neighbor|gray|center|realize|organize|mom)\b/i.test(w), w);
    assert.ok(!/apocalyp|wasteland|fallout|survivor|radiation|irradiat|mutant|bunker|vault/i.test(w), w);
  }
});
console.log(`\n${n} weeks tests passed`);
