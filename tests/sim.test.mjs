// Run with: node tests/sim.test.mjs
import { WEATHER, spellKind, weatherAt } from '../js/weather.js';
import assert from 'node:assert/strict';
import {
  newState, simulate, plant, water, harvest, refuel, isRipe, isDormant,
  hoursLeft, parseSave, serialise, HOUR, DAY, FUEL_MAX_H,
  START_FUEL_H, FUEL_RIGHT_H, FUEL_TRY_H, XP_RIGHT, XP_TRY, answer, startFocus, finishFocus, focusLeftMin, studyDays, dayKey,
} from '../js/state.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

const T0 = Date.UTC(2026, 11, 1, 0, 0, 0);

test('a fresh farm has three days of fuel and six empty plots', () => {
  const s = newState(T0);
  assert.equal(s.fuel, START_FUEL_H);
  assert.equal(s.plots.length, 6);
  assert.ok(s.plots.every((p) => !p.crop));
});

test('sparkbeet ripens after 6 hours', () => {
  const s = newState(T0);
  assert.ok(plant(s, T0, 0, 'sparkbeet'));
  simulate(s, T0 + 5 * HOUR);
  assert.ok(!isRipe(s.plots[0]));
  const r = simulate(s, T0 + 6 * HOUR);
  assert.ok(isRipe(s.plots[0]));
  assert.deepEqual(r.ripened, ['sparkbeet']);
});

test('watering makes a crop grow 50% faster for a day', () => {
  const s = newState(T0);
  plant(s, T0, 0, 'sparkbeet');
  water(s, T0, 0);
  simulate(s, T0 + 4 * HOUR);
  assert.ok(isRipe(s.plots[0]), '6 h crop is ripe after 4 h when watered');
});

test('watering bonus ends after 24 hours', () => {
  const s = newState(T0);
  plant(s, T0, 0, 'duskspud'); // 36 h
  water(s, T0, 0);
  simulate(s, T0 + 24 * HOUR); // 24 + 12 = 36
  assert.ok(isRipe(s.plots[0]));
  const s2 = newState(T0);
  plant(s2, T0, 0, 'lantern'); // 144 h
  water(s2, T0, 0);
  simulate(s2, T0 + 48 * HOUR);
  assert.equal(Math.round(s2.plots[0].growth), 48 + 12);
});

test('hoursLeft accounts for watering', () => {
  const s = newState(T0);
  plant(s, T0, 0, 'sparkbeet');
  assert.equal(hoursLeft(s.plots[0], T0), 6);
  water(s, T0, 0);
  assert.equal(hoursLeft(s.plots[0], T0), 4);
});

test('fuel burns one hour per hour and the farm goes dormant at zero', () => {
  const s = newState(T0);
  s.fuel = FUEL_MAX_H;
  simulate(s, T0 + 2 * DAY);
  assert.equal(s.fuel, FUEL_MAX_H - 48);
  const r = simulate(s, T0 + 10 * DAY);
  assert.equal(s.fuel, 0);
  assert.ok(isDormant(s));
  assert.equal(r.ranDryAt, T0 + 8 * DAY);
});

test('growth pauses while dormant and resumes after refuelling', () => {
  const s = newState(T0);
  s.fuel = 10;
  plant(s, T0, 0, 'lantern'); // 144 h
  simulate(s, T0 + 21 * DAY); // three weeks away
  assert.equal(s.plots[0].growth, 10, 'only grew while fuel lasted');
  assert.ok(s.plots[0].crop, 'nothing died');
  refuel(s, T0 + 21 * DAY);
  assert.ok(!isDormant(s));
  simulate(s, T0 + 21 * DAY + 10 * HOUR);
  assert.equal(s.plots[0].growth, 20);
});

test('ripe crops wait on the plant forever', () => {
  const s = newState(T0);
  plant(s, T0, 0, 'sparkbeet');
  simulate(s, T0 + 60 * DAY);
  assert.ok(isRipe(s.plots[0]));
});

test('harvest fills the crate, returns seeds and clears the plot', () => {
  const s = newState(T0);
  const before = s.seeds.sparkbeet;
  plant(s, T0, 0, 'sparkbeet');
  simulate(s, T0 + 6 * HOUR);
  const got = harvest(s, T0 + 6 * HOUR, 0);
  assert.equal(got.amount, 3);
  assert.equal(s.crate.sparkbeet, 3);
  assert.equal(s.seeds.sparkbeet, before - 1 + 2);
  assert.equal(s.plots[0].crop, null);
});

test('cannot plant without seeds or on a full plot', () => {
  const s = newState(T0);
  s.seeds.lantern = 0;
  assert.equal(plant(s, T0, 0, 'lantern'), false);
  plant(s, T0, 0, 'sparkbeet');
  assert.equal(plant(s, T0, 0, 'duskspud'), false);
});

test('saves round-trip through export and import', () => {
  const s = newState(T0);
  plant(s, T0, 2, 'duskspud');
  const back = parseSave(serialise(s));
  assert.equal(back.plots[2].crop, 'duskspud');
  assert.throws(() => parseSave('{"hello":1}'));
});

test('a weekly player never stalls: visit, refuel, harvest, replant for 8 weeks', () => {
  const s = newState(T0);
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
  const s = newState(T0);
  plant(s, T0, 1, 'sparkbeet');
  const old = JSON.parse(serialise(s));
  old.plots = old.plots.map(({ crop, growth, wetUntil }) => ({ crop, growth, wetUntil }));
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.plots[1].crop, 'sparkbeet');
  assert.equal(back.plots[1].size, 1);
  assert.deepEqual(back.plots[0].traits, {});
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

test('a right answer adds four hours of fuel and 10 XP; a wrong one still counts a little', () => {
  const s = newState(T0);
  s.fuel = 10;
  const r = answer(s, T0, 'e3', true);
  assert.equal(r.xp, XP_RIGHT);
  assert.equal(s.fuel, 10 + FUEL_RIGHT_H);
  answer(s, T0, 'e3', false);
  assert.equal(s.fuel, 10 + FUEL_RIGHT_H + FUEL_TRY_H);
  assert.equal(s.study.xp, XP_RIGHT + XP_TRY);
  assert.deepEqual(s.study.topics.e3, { right: 1, tries: 2 });
  assert.equal(s.study.days[dayKey(T0)].tries, 2);
});

test('study tops the tank up to full and no further', () => {
  const s = newState(T0);
  s.fuel = FUEL_MAX_H - 1;
  const r = answer(s, T0, 'f1', true);
  assert.equal(s.fuel, FUEL_MAX_H);
  assert.equal(r.fuelH, 1);
});

test('studying wakes a dormant farm, and growth carries on', () => {
  const s = newState(T0);
  s.fuel = 2;
  plant(s, T0, 0, 'lantern');
  simulate(s, T0 + 5 * DAY);
  assert.ok(isDormant(s));
  const r = answer(s, T0 + 5 * DAY, 'e1', true);
  assert.ok(r.wasDormant);
  assert.ok(!isDormant(s));
  assert.equal(s.dormantSince, null);
  simulate(s, T0 + 5 * DAY + 4 * HOUR);
  assert.equal(s.plots[0].growth, 6);
});

test('focus time counts only the minutes actually spent, up to the length chosen', () => {
  const s = newState(T0);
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
  const s = newState(T0);
  const old = JSON.parse(serialise(s));
  delete old.study;
  const back = parseSave(JSON.stringify(old));
  assert.equal(back.study.xp, 0);
  answer(back, T0, 'e2', true);
  assert.equal(back.study.right, 1);
});

console.log(`\n${passed} tests passed`);
