// The papers and the wireless tell the story Will set on 12 December: a sleepy country town whose
// locals cracked fusion. These checks stop the old end-of-the-world story creeping back in.
// The Post-Human is left out: it is Will's own text, kept word for word.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// posters.js (which holds the ads the papers print) also draws 3D posters, so stand in for Three.js.
registerHooks({
  resolve: (spec, ctx, next) => (spec === 'three' ? { url: 'data:text/javascript,export default {}', shortCircuit: true } : next(spec, ctx)),
});
const { renderPaper } = await import('../js/paper.js');
const { BULLETINS } = await import('../js/gags.js');
const { AREAS, AREA_IDS } = await import('../js/areas-data.js');
const { areaStories } = await import('../js/paper-areas.js');
const { farmNews, farmStories } = await import('../js/paper-farm.js');
const courier = await import('../js/more-courier.js');
const shout = await import('../js/more-shout.js');
const hours = await import('../js/more-hours.js');
const { newState } = await import('../js/state.js');
const { CROPS } = await import('../js/crops.js');
const { PROJECTS, MEALS, DECOR, SPOTS } = await import('../js/town.js');
const DAY = 86400000;

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

const OLD_STORY = /apocalyp|wasteland|fallout|end of the world|change of era|bunker|event of survival|survivors?|radiation|irradiat|mutant|(last|only) (person|one) (left|alive)|everyone (else )?left|departure of everybody|nobody left|no guests|there are no aircraft/i;
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('a year of every daily paper is free of the old story', () => {
  const start = Date.UTC(2026, 11, 25);
  for (const which of ['courier', 'shout', 'hours']) {
    for (let d = 0; d < 365; d += 7) {
      const page = text(renderPaper({ which, weather: 'clear', farm: { fuelH: 1 }, now: start + d * 86400000 }));
      const hit = page.match(OLD_STORY);
      assert.ok(!hit, `${which}, day ${d}: "${hit && page.slice(Math.max(0, hit.index - 60), hit.index + 60)}"`);
      assert.doesNotMatch(page, /undefined|NaN/, which);
    }
  }
});
test('no line in the papers\' own lists or on the wireless tells it either', () => {
  for (const f of ['paper', 'paper-shout', 'paper-hours', 'paper-farm', 'paper-areas', 'more-courier', 'more-shout', 'more-hours', 'gazette-greening']) {
    const code = readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').split('\n').filter((l) => !l.startsWith('//')).join('\n');
    assert.doesNotMatch(code, OLD_STORY, f);
  }
  for (const b of BULLETINS) assert.doesNotMatch(b.text, OLD_STORY, b.from);
});

// Everything one paper prints on one day of the week it shows, as a list of headings and paragraphs.
const pieces = (html) => [...html.matchAll(/<(h2|h4|p|dd)[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => text(m[2]).trim());
const editions = (which, now, farm) => renderPaper({ which, now, weather: 'clear', farm }).split('<section').slice(1);

test('a week of back issues never prints the same article twice', () => {
  const start = Date.UTC(2026, 11, 25);
  for (const [which, sel] of [['courier', /<(?:h2|h4)>([^<]+)</g], ['shout', /<(?:h2|h4)>([^<]+)</g], ['hours', /<h2>([^<]+)</g]]) {
    const sections = /^(THE WEATHER|SIGNALS RECEIVED|ALMANAC|ASK DISPATCH|ROAD REPORT|SERVO BOARD|BAZZA’S BUSH TIP|STARS|FOOTY|CLASSIFIEDS)$/;
    for (let d = 0; d < 400; d += 3) {
      const heads = [...renderPaper({ which, now: start + d * DAY }).matchAll(sel)].map((m) => m[1]).filter((h) => !sections.test(h));
      const twice = heads.filter((h, i) => heads.indexOf(h) !== i);
      assert.deepEqual(twice, [], `${which}, day ${d}`);
    }
  }
});
test('no two articles share a headline, and every one is complete', () => {
  const lists = { ...courier, ...shout, ...hours };
  for (const [name, list] of Object.entries(lists)) {
    const flat = name === 'MORE_STARS' ? list.flat() : list;
    const keys = flat.map((x) => JSON.stringify(x));
    assert.equal(new Set(keys).size, keys.length, name);
    for (const x of flat) {
      const parts = Array.isArray(x) ? x : typeof x === 'string' ? [x] : Object.values(x);
      assert.ok(parts.length && parts.every((p) => p && p.length), `${name}: ${keys[0]}`);
      // Straight quotes are a sign something was typed in code rather than set for print.
      assert.doesNotMatch(JSON.stringify(x).replace(/\\"|"/g, ''), /'/, `${name}: ${JSON.stringify(x).slice(0, 80)}`);
    }
  }
});

// Farms at different points, to read their papers.
const T0 = Date.UTC(2026, 11, 25, 3);
function farmAt(kind) {
  const s = newState(T0 - 60 * DAY);
  if (kind === 'new') return s;
  const some = kind === 'mid' ? 150 : s.fields.length;
  const crops = kind === 'mid' ? ['wheat'] : Object.keys(CROPS);
  for (let i = 0; i < some; i++) s.fields[i].crop = crops[i % crops.length];
  s.harvests = kind === 'mid' ? 640 : 31000;
  s.cash = kind === 'mid' ? 1200 : 45000;
  s.crate = { sparkbeet: 120 };
  s.study.right = 40; s.study.focusMin = 200;
  const T = s.town;
  const places = kind === 'mid' ? PROJECTS.slice(0, 4) : PROJECTS;
  places.forEach((p, i) => { T.built[p.id] = T0 - i * DAY; });
  T.delivered = kind === 'mid' ? 12 : 80; T.goodwill = 900;
  Object.values(CROPS).length && Object.keys(CROPS).filter((id) => CROPS[id].parents).forEach((id, i) => { T.found[id] = T0 - i * DAY; });
  T.forest = Array.from({ length: kind === 'mid' ? 2 : 20 }, (_, i) => ({ slot: i, crop: Object.keys(CROPS)[i % 8], t: T0 - i * DAY }));
  MEALS.forEach((m) => { T.meals[m.id] = 2; }); T.meals.surprise = 1;
  T.menu = [{ id: MEALS[0].id, name: MEALS[0].name, price: 4, left: 3, prog: 0 }];
  SPOTS.forEach((p, i) => { T.decor[p.id] = Object.keys(DECOR)[i]; });
  T.strains = { wheat: { quick: 1 } };
  if (kind === 'late') AREA_IDS.forEach((a, i) => {
    s.areas.open[a] = T0 - i * DAY;
    s.areas.beds[a] = [];
    s.areas.built[a] = Object.fromEntries(AREAS[a].builds.map((b, k) => [b.id, T0 - (i + k) * DAY]));
    s.areas.found[a] = Object.fromEntries(AREAS[a].secrets.map((x) => [x.id, T0 - i * DAY]));
  });
  const E = s.econ;
  E.loan = kind === 'mid' ? 400 : 0; E.tractor = true;
  E.animals = { chooks: 4, goats: 1, trees: [T0] }; s.works.lv = { rover: 3, van: 2 };
  E.insured = 1; E.renew = true;
  E.ledger = ['Tractor', 'A chook', 'A goat', 'A tree', ...Object.values(DECOR).map((x) => x.name)].map((w, i) => ({ t: T0 - (i % 7) * DAY, a: -50, k: 'capital', w, n: 0 }));
  E.ledger.push({ t: T0, a: -20, k: 'loan', w: 'Loan repaid' }, { t: T0, a: 15, k: 'insurance', w: 'Storm cover payout' }, { t: T0, a: 150, k: 'prize', w: 'Blue ribbon at the fair' });
  return s;
}
test('the papers write about the farm at every stage, with nothing left blank', () => {
  for (const kind of ['new', 'mid', 'late']) {
    const s = farmAt(kind);
    for (let d = 0; d < 40; d++) {
      const now = T0 + d * DAY;
      const news = farmNews(s, now);
      assert.ok(news.standing.courier.length && news.standing.shout.length, `${kind} has farm stories`);
      const all = JSON.stringify(news);
      assert.doesNotMatch(all, /undefined|NaN|null|\[object/, kind);
      assert.doesNotMatch(all, OLD_STORY, kind);
      for (const which of ['courier', 'shout', 'hours']) assert.doesNotMatch(text(renderPaper({ which, now, weather: 'clear', farm: { news } })), /undefined|NaN|\[object/, `${kind} ${which}`);
    }
  }
});
test('a week of a busy farm never prints the same farm story twice', () => {
  const s = farmAt('late');
  // The same wording about two different crops still reads as a repeat, so compare with the names taken out.
  const names = new RegExp(Object.values(CROPS).map((c) => c.name).join('|'), 'gi');
  for (let d = 0; d < 10; d++) {
    const news = farmNews(s, T0 + d * DAY);
    for (const which of ['courier', 'shout', 'hours']) {
      const bodies = [];
      for (let k = 0; k < 7; k++) bodies.push(...farmStories(news, which, Math.floor(T0 / DAY) + d - k, k === 0).map((x) => (Array.isArray(x) ? x.join() : x).replace(names, 'x')));
      assert.deepEqual(bodies.filter((b, i) => bodies.indexOf(b) !== i), [], `${which}, day ${d}`);
    }
  }
});
test('a place built yesterday is in yesterday\'s paper, and stays there', () => {
  const s = farmAt('new');
  s.town.built.stall = T0 - DAY;
  const head = 'STALL OPENS; COMMERCE RETURNS TO LANE';
  for (const later of [0, 1, 4]) {
    const now = T0 + later * DAY;
    const eds = editions('courier', now, { news: farmNews(s, now) });
    assert.deepEqual(eds.map((e, k) => (pieces(e).includes(head) ? k : -1)).filter((k) => k >= 0), [later + 1]);
  }
});
test('a place, crop or decoration the papers have never heard of still gets a story', () => {
  const s = farmAt('new');
  CROPS.testcrop = { name: 'Test Turnip', price: 1, parents: ['wheat', 'saltbush'] };
  PROJECTS.push({ id: 'testplace', name: 'Test Bakery', done: 'It smells right.' });
  s.town.found.testcrop = T0; s.town.built.testplace = T0;
  const all = JSON.stringify(farmNews(s, T0).dated);
  delete CROPS.testcrop; PROJECTS.pop();
  assert.match(all, /TEST BAKERY OPENS/);
  assert.match(all, /test turnip/);
});
test('every place further out has a story for its road, each building and the last secret', () => {
  const kinds = areaStories(farmAt('late'));
  assert.equal(kinds.length, AREA_IDS.length * 6);
  for (const x of kinds) assert.ok(x.courier && x.shout, x.kind);
});
test('a damaged save still gets a paper', () => {
  for (const bad of [null, {}, { town: {}, econ: {}, fields: [] }]) assert.deepEqual(farmStories(farmNews(bad, T0), 'courier', 1, true), []);
});
console.log(`\n${passed} tests passed`);
