// Run with: node tests/stories.test.mjs. The locals' stories: letters, special orders, and the words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CROPS, CROP_ORDER } from '../js/crops.js';
import { AREAS, AREA_IDS, AREA_CROPS, AREA_CROP_IDS, buildOf, canGrow, FURTHER_FOLK } from '../js/areas.js';
import { newState, simulate, harvestMany, water, plant, serialise, parseSave, HOUR, DAY } from '../js/state.js';
import * as T from '../js/town.js';
import * as Y from '../js/story.js';
import { ORDER_LINES, orderLine } from '../js/order-lines.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };
const T0 = Date.UTC(2026, 11, 1);
// Every place further out, open and finished.
const further = (s) => { for (const a of AREA_IDS) { s.areas.open[a] = T0; s.areas.built[a] = Object.fromEntries(AREAS[a].builds.map((b) => [b.id, T0])); s.areas.found[a] = {}; s.areas.beds[a] = []; } return s; };
const farm = (...built) => { const s = newState(T0); s.hazards = false; T.fillBoard(s, T0); for (const b of built) s.town.built[b] = T0; return s; };
const stock = (s) => { for (const id of CROP_ORDER.concat(AREA_CROP_IDS)) s.crate[id] = 1e5; };
const ALL = T.PROJECTS.map((p) => p.id);
const settle = (s, t, l) => { Y.readLetter(s, l.who); return l.goods ? Y.sendSpecial(s, t, l.who) : Y.answerLetter(s, t, l.who, l.n % 2); };

test('every local has a story of ten chapters or so, Nell has twenty, and each one can be finished', () => {
  assert.deepEqual(Object.keys(Y.STORIES).sort(), ['nell', ...Object.keys(T.FOLK)].sort());
  for (const [who, S] of Object.entries(Y.STORIES)) {
    assert.equal(S.chapters.length, who === 'nell' ? 20 : S.area ? 6 : 10, who);
    assert.ok(S.title && (S.area ? FURTHER_FOLK[who].area === S.area && AREAS[S.area].people.includes(who) : T.projectById(S.needs)), who);
    if (who !== 'nell' && who !== 'dot' && !S.area) assert.equal(T.projectById(S.needs).who, who, `${who} writes once they are in town`);
    for (const k of Object.keys(S.keeps)) assert.ok(S.chapters[k - 1] && S.keeps[k].length === 2);
    S.chapters.forEach((c, i) => {
      const at = `${who} ${i + 1}`;
      assert.ok(c.t && c.text.length > 200, at);
      assert.ok(!!c.want !== !!c.say, `${at}: an order or an answer, not both`);
      if (c.want) { assert.ok(c.size > 0 && c.ask && c.thanks, at); assert.ok(c.want.some((id) => (AREA_CROPS[id] ? id === AREAS[S.area].crops[0] : !CROPS[id].parents)), `${at} can be grown without splicing or building`); }
      if (c.want) for (const id of c.want) assert.ok(AREA_CROPS[id] ? AREA_CROPS[id].area === S.area && !AREA_CROPS[id].secret : CROPS[id] && CROPS[id].season == null && !CROPS[id].prize, `${at}: ${id}`);
      if (c.say) { assert.equal(c.say.length, 2, at); for (const x of c.say) assert.ok(x.length === 2 && x[0] && x[1], at); }
      if (c.after) assert.ok(Y.STORIES[c.after[0]].chapters[c.after[1] - 1], at);
      if (c.built) assert.ok(T.projectById(c.built), at);
      if (c.there) assert.ok(buildOf(S.area, c.there), at);
    });
  }
});

test('the words: no old story, no dashes, no straight quotes, nothing about studying', () => {
  const OLD = /apocalyp|wasteland|fallout|end of the world|bunker|survivors?|radiation|irradiat|mutant|nobody left/i;
  const files = ['stories/nell', 'stories/first', 'stories/later', 'stories/further', 'areas-data', 'areas', 'areas-ui'];
  for (const f of files) {
    const code = readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').split('\n').filter((l) => !l.startsWith('//')).join('\n');
    assert.doesNotMatch(code, OLD, f);
  }
  const words = Object.values(Y.STORIES).flatMap((S) => [S.title, ...Object.values(S.keeps).flat(), ...S.chapters.flatMap((c) => [c.t, c.text, c.ask, c.thanks, ...(c.say || []).flat()])])
    .concat(Object.values(ORDER_LINES).flat()).filter(Boolean);
  for (const w of words) {
    assert.doesNotMatch(w, /[—–'"]|undefined|\bstudy|\bquiz/i, w.slice(0, 80));
    assert.doesNotMatch(w, /\b(color|favorite|center|gray|neighbor|realize)\b/i, w.slice(0, 80));
    assert.equal((w.match(/“/g) || []).length, (w.match(/”/g) || []).length, `quotes pair up: ${w.slice(0, 80)}`);
  }
});

test('order lines: forty each (twenty further out), all different, and nobody repeats one until they have said the lot', () => {
  const every = Object.values(ORDER_LINES).flat();
  assert.equal(new Set(every).size, every.length);
  for (const who of Object.keys(T.FOLK)) {
    assert.ok(ORDER_LINES[who].length >= (FURTHER_FOLK[who] ? 20 : 40), who);
    for (const seed of [0, 1, 7, 123456, -99]) {
      const L = ORDER_LINES[who].length;
      assert.equal(new Set(Array.from({ length: L }, (_, k) => orderLine(who, k + 5, seed))).size, L, `${who} ${seed}`);
    }
  }
});

test('no post before the stall; then Merv first, and nobody writes until they are in town', () => {
  const s = farm();
  assert.equal(Y.bringPost(s, T0 + 30 * DAY).length, 0);
  s.town.built.stall = T0;
  assert.deepEqual(Y.bringPost(s, T0).map((l) => l.who), ['merv']);
  assert.equal(Y.bringPost(s, T0 + HOUR).length, 0, 'not all at once');
  for (let d = 0; d < 60; d++) { const t = T0 + d * DAY; Y.bringPost(s, t); stock(s); [...s.town.story.open].forEach((l) => settle(s, t, l)); }
  assert.ok(!Object.keys(s.town.story.done).some((w) => !['merv', 'nell'].includes(w)));
  assert.equal(Y.doneOf(s, 'merv'), 10);
});

test('time away never makes a pile, and an unanswered letter waits for ever', () => {
  const s = farm(...ALL);
  Y.bringPost(s, T0);
  const got = Y.bringPost(s, T0 + 90 * DAY);
  assert.ok(got.length <= 3, `${got.length} at once`);
  for (let d = 90; d < 200; d++) Y.bringPost(s, T0 + d * DAY);
  assert.ok(s.town.story.open.length <= Y.OPEN_MAX + 1);
  const [l] = s.town.story.open;
  stock(s);
  assert.ok(settle(s, T0 + 200 * DAY, l).reply);
});

test('a special order takes exactly what it asked for, once, and pays well over the market', () => {
  const s = farm('stall');
  Y.bringPost(s, T0);
  const l = Y.openLetter(s, 'merv');
  assert.equal(Y.sendSpecial(s, T0, 'merv'), null, 'not without the goods');
  assert.equal(Y.answerLetter(s, T0, 'merv', 0), null, 'nothing to say to this one');
  Object.assign(s.crate, l.goods);
  const cash = s.cash;
  const r = Y.sendSpecial(s, T0, 'merv');
  assert.equal(s.cash, cash + r.pay);
  assert.ok(r.pay > Object.entries(l.goods).reduce((a, [id, q]) => a + CROPS[id].price * q, 0) * 1.5);
  assert.deepEqual(Object.values(s.crate).filter(Boolean), []);
  assert.equal(s.town.goodwill, Y.SPECIAL_GOODWILL);
  assert.equal(Y.sendSpecial(s, T0, 'merv'), null);
});

test('a spliced crop is only asked for once the player has bred it', () => {
  const s = farm(...ALL);
  const c = Y.STORIES.pru.chapters[4];
  assert.deepEqual(Object.keys(Y.specialGoods(s, c)), ['rattlebean']);
  s.town.found.gravybean = 1;
  assert.deepEqual(Object.keys(Y.specialGoods(s, c)), ['rattlebean', 'gravybean']);
});

test('planting for a special order works like planting for one on the board', () => {
  const s = farm('stall');
  s.cash = 500;
  Y.bringPost(s, T0);
  assert.equal(T.nextStep(s, T0).act, 'letter');
  assert.equal(Y.specialNeeds(s).length, 0, 'nobody plants for a letter they have not read');
  Y.readLetter(s, 'merv');
  const [o] = Y.specialNeeds(s);
  assert.ok(T.plantForOrder(s, T0, o.id).n > 0);
  assert.equal(T.tilesNeeded(s, o), 0);
});

test('every story can be read to the end, in an order that makes sense', () => {
  const s = further(farm(...ALL));
  let t = T0;
  const when = {};
  const total = Object.values(Y.STORIES).reduce((a, S) => a + S.chapters.length, 0);
  let count = 0;
  while (count < total) {
    Y.bringPost(s, t);
    stock(s);
    for (const l of [...s.town.story.open]) { assert.ok(settle(s, t, l).reply); when[`${l.who}${l.n}`] = count++; }
    t += 24 * HOUR;
    assert.ok(t < T0 + 200 * DAY, `stuck: ${JSON.stringify(s.town.story.done)}`);
  }
  assert.ok(when.merv1 < when.nell1);
  assert.ok(when.pru4 < when.nell10, 'the water is explained before Nell brings it up');
  assert.ok(when.nell15 < when.stan5 && when.stan5 < when.nell16, 'the mailbag turns up after Joe has told her');
  assert.ok(when.nell19 < when.ilse9 && when.nell19 < when.viv9, 'nobody meets Joe before he gets off the train');
  assert.ok(when.stan3 < when.jan8, 'the crate');
  assert.equal(Y.keepsakes(s).length, Y.KEEPSAKES);
  assert.equal(Y.bringPost(s, t + DAY).length, 0);
  console.log(`   one visit a day, in a finished town: ${Math.round((t - T0) / DAY)} days to read the lot`);
});

test('following the letters from a brand-new farm: they last well past the town plan', () => {
  const s = newState(T0);
  T.starterPatch(s, T0);
  let town = 0;
  let day = 0;
  let quiet = 0;
  const total = Object.values(Y.STORIES).filter((S) => !S.area).reduce((a, S) => a + S.chapters.length, 0);
  const done = () => Object.values(s.town.story.done).reduce((a, k) => a + k, 0);
  for (; day < 150 && done() < total; day++) {
    const t = T0 + day * DAY;
    simulate(s, t);
    if (!Y.bringPost(s, t).length && !s.town.story.open.length && day > 1) quiet++;
    const all = s.fields.map((_, i) => i);
    for (let k = 0; k < 80; k++) {
      const a = T.nextStep(s, t);
      if (a.act === 'deliver') T.deliverOrder(s, t, a.order);
      else if (a.act === 'water') all.forEach((i) => { if (!(s.fields[i].wetUntil > t)) water(s, t, i); });
      else if (a.act === 'build') { T.build(s, t, a.project); Y.bringPost(s, t); if (!T.nextProject(s)) town = day; } else if (a.act === 'harvest') harvestMany(s, t, all);
      else if (a.act === 'plantfor') assert.ok(T.plantForOrder(s, t, a.order));
      else if (a.act === 'handorder') T.helpOrder(s, a.order);
      else if (a.act === 'handplace') T.helpPlace(s);
      else if (a.act === 'letter') { const l = Y.readLetter(s, a.who); if (!l.goods) assert.ok(Y.answerLetter(s, t, a.who, 0)); } else if (a.act === 'special') assert.ok(Y.sendSpecial(s, t, a.who));
      else if (a.act === 'plant') { // whatever the plan is short of, then a mix
        const P = T.nextProject(s);
        const ids = Object.keys(((P && T.shortOf(s, P)) || { goods: {} }).goods).concat(['sparkbeet', 'wheat', 'duskspud', 'saltbush', 'rattlebean', 'lantern', 'zipcress']);
        for (const i of all) { const id = ids.find((x) => s.seeds[x] > 0); if (!id) break; if (!s.fields[i].crop) plant(s, t, i, id); }
      }
      else if (a.act === 'study' || a.act === 'rest' || a.id === 'rest') break;
      else T.snooze(s, t, a.id);
    }
  }
  assert.equal(done(), total, JSON.stringify([s.town.story.done, s.town.story.open]));
  console.log(`   town finished on day ${town}, last letter on day ${day}, ${quiet} days without one`);
  assert.ok(day > town + 14, 'plenty left to read once the town is up');
});

test('friends pay more: 1% for every chapter', () => {
  const pay = (done) => { const s = farm('stall'); s.town.seq = 50; s.town.story.done.merv = done; s.town.story.done.dot = done; return T.writeOrder(s, T0).pay; };
  assert.ok(Math.abs(pay(10) / pay(0) - 1.1) < 0.03);
});

test('the wireless follows Nell’s story', () => {
  const s = farm('stall');
  assert.equal(Y.radioFor(s).length, 0);
  for (let k = 3; k <= 20; k++) { s.town.story.done.nell = k; assert.ok(Y.radioFor(s).length, `chapter ${k}`); }
});

test('saves: letters come through, older saves get a letterbox, and rubbish is mended', () => {
  const s = farm('stall');
  Y.bringPost(s, T0);
  Y.readLetter(s, 'merv');
  assert.deepEqual(parseSave(serialise(s)).town.story, JSON.parse(JSON.stringify(s.town.story)));
  const old = JSON.parse(serialise(s));
  delete old.town.story;
  const back = parseSave(JSON.stringify(old));
  assert.deepEqual(back.town.story, T.emptyTown(T0).story);
  assert.equal(Y.bringPost(back, T0).length, 1);
  old.town.story = { next: 'x', open: 4, done: null };
  assert.deepEqual(parseSave(JSON.stringify(old)).town.story, T.emptyTown(T0).story);
});
console.log(`\n${n} story tests passed`);
