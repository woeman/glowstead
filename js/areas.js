// Further out (v1.5): opening the three places, growing and picking there, their buildings and their
// secrets, and what Nell says about them. The words are in areas-data.js, the save in areas-state.js.
// Pure logic, no DOM and no 3D, tested in tests/areas.test.mjs. Every action simulates to t first.
import { AREAS, AREA_IDS, AREA_CROPS, AREA_CROP_IDS, FURTHER_FOLK, KEEPS, START_BEDS, buildOf, secretOf } from './areas-data.js';
import { isOpen, hasBuilt, bedCount, canGrow, foundIn, foundAll, lotsOn, lotSize, bringHome } from './areas-state.js';
import { simulate, book, HOUR } from './state.js';
import { LINE_GLOW, bounty, dollars } from './works.js';
import { good } from './economy.js';
import { spellKind } from './weather.js';

export { AREAS, AREA_IDS, AREA_CROPS, AREA_CROP_IDS, FURTHER_FOLK, KEEPS, START_BEDS, buildOf, secretOf };
export { isOpen, hasBuilt, bedCount, canGrow, foundIn, foundAll, lotsOn, lotSize };
const round2 = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- what things cost
// Money goes further down the line, so the prices here do too.
export const cashFor = (s, x) => Math.round(x.cash * LINE_GLOW ** (s.works ? s.works.line : 0));
// What's still needed: { cash, goods: { id: short } }, or null if it can be done now.
export function areaShort(s, x) {
  const cash = Math.max(0, Math.ceil(cashFor(s, x) - s.cash));
  const goods = {};
  for (const [id, n] of Object.entries(x.goods)) if ((s.crate[id] || 0) < n) goods[id] = n - (s.crate[id] || 0);
  return cash || Object.keys(goods).length ? { cash, goods } : null;
}
function pay(s, t, x, what) {
  const cost = cashFor(s, x);
  s.cash = round2(s.cash - cost);
  book(s, t, -cost, 'capital', what);
  for (const [id, n] of Object.entries(x.goods)) s.crate[id] -= n;
}

// ---------------------------------------------------------------- opening a place
export const canReach = (s, area) => !isOpen(s, area) && !!s.town.built[AREAS[area].needs] && AREA_IDS.slice(0, AREA_IDS.indexOf(area)).every((a) => isOpen(s, a));
export const nextArea = (s) => AREA_IDS.find((a) => canReach(s, a)) || null;
export const anyArea = (s) => AREA_IDS.some((a) => isOpen(s, a) || canReach(s, a));
export function openArea(s, t, area) {
  simulate(s, t);
  const A = AREAS[area];
  if (!A || !canReach(s, area) || areaShort(s, A)) return false;
  pay(s, t, A, `The road to ${A.short.toLowerCase()}`);
  const S = s.areas;
  S.open[area] = t;
  S.built[area] = {};
  S.found[area] = {};
  S.beds[area] = Array.from({ length: bedCount(s, area) }, () => ({ crop: A.crops[0], at: t }));
  return true;
}

// ---------------------------------------------------------------- the beds
export const bedsOf = (s, area) => (s.areas.beds[area] || []);
export function waiting(s, area, t) { return bedsOf(s, area).reduce((n, b) => n + lotsOn(b, t), 0); }
// How far along the lot that's growing is, 0 to 1. A full bed has stopped.
export const bedGrowth = (b, t) => (lotsOn(b, t) >= KEEPS ? 1 : Math.max(0, ((t - b.at) / (AREA_CROPS[b.crop].growH * HOUR)) % 1));
export function pickBed(s, t, area, i) {
  const b = bedsOf(s, area)[i];
  const lots = b ? lotsOn(b, t) : 0;
  if (!lots) return null;
  // The lot half grown stays half grown, unless the bed was full and had stopped.
  const each = AREA_CROPS[b.crop].growH * HOUR;
  b.at = lots >= KEEPS ? t : b.at + lots * each;
  const n = lots * lotSize(s, b.crop, bounty(s));
  s.crate[b.crop] = (s.crate[b.crop] || 0) + n;
  s.areas.picked[b.crop] = (s.areas.picked[b.crop] || 0) + n;
  return { crop: b.crop, n };
}
export function pickArea(s, t, area) {
  simulate(s, t);
  const got = {};
  bedsOf(s, area).forEach((_, i) => { const r = pickBed(s, t, area, i); if (r) got[r.crop] = (got[r.crop] || 0) + r.n; });
  return got;
}
// Swaps what a bed grows. Anything ripe on it is picked first, so nothing's lost.
export function setBed(s, t, area, i, crop) {
  simulate(s, t);
  const b = bedsOf(s, area)[i];
  if (!b || !canGrow(s, crop) || AREA_CROPS[crop].area !== area || b.crop === crop) return null;
  const got = pickBed(s, t, area, i) || {};
  b.crop = crop;
  b.at = t;
  return got;
}
// Hours until something's next ready there, or 0 if something already is.
export function nextLotH(s, area, t) {
  if (waiting(s, area, t)) return 0;
  return Math.min(...bedsOf(s, area).map((b) => (b.at - t) / HOUR + AREA_CROPS[b.crop].growH));
}
// Dollars an hour a place would bring in with what's growing, before what things sell for today.
export const areaWorth = (s, area) => bedsOf(s, area).reduce((a, b) => a + (AREA_CROPS[b.crop].price * lotSize(s, b.crop, bounty(s))) / AREA_CROPS[b.crop].growH, 0);
// Shares the beds out by what the next building still wants, so nobody has to do sums.
export function nellsBeds(s, t, area) {
  const B = nextBuild(s, area);
  const ids = AREAS[area].crops.filter((id) => canGrow(s, id));
  const beds = bedsOf(s, area);
  const need = Object.fromEntries(ids.map((id) => [id, B && B.goods[id] ? Math.max(0, B.goods[id] - (s.crate[id] || 0)) * AREA_CROPS[id].growH : 0]));
  const total = Object.values(need).reduce((a, n) => a + n, 0);
  let plan = [];
  if (total) {
    // Biggest job first, everybody who's needed gets at least one bed.
    const jobs = ids.filter((id) => need[id] > 0).sort((a, b) => need[b] - need[a]);
    const share = Object.fromEntries(jobs.map((id) => [id, Math.max(1, Math.floor((need[id] / total) * beds.length))]));
    let left = beds.length - jobs.reduce((a, id) => a + share[id], 0);
    for (let k = 0; left > 0; k = (k + 1) % jobs.length) { share[jobs[k]]++; left--; }
    plan = jobs.flatMap((id) => Array(share[id]).fill(id));
  } else {
    // Nothing to build: a bit of everything, dearest first.
    const best = ids.slice().sort((a, b) => worthOf(b) - worthOf(a));
    plan = beds.map((_, i) => best[i % best.length]);
  }
  // Leave beds that already grow something wanted where they are, so nothing half grown is thrown away.
  const todo = plan.slice(0, beds.length);
  const free = [];
  beds.forEach((b, i) => { const k = todo.indexOf(b.crop); if (k >= 0) todo.splice(k, 1); else free.push(i); });
  let n = 0;
  for (const i of free) if (todo.length) { setBed(s, t, area, i, todo.shift()); n++; }
  return n;
}
const worthOf = (id) => (AREA_CROPS[id].price * AREA_CROPS[id].yield) / AREA_CROPS[id].growH;

// ---------------------------------------------------------------- the buildings
export const nextBuild = (s, area) => (isOpen(s, area) ? AREAS[area].builds.find((b) => !hasBuilt(s, area, b.id)) || null : null);
export function buildThere(s, t, area, id) {
  simulate(s, t);
  const B = nextBuild(s, area);
  if (!B || B.id !== id || areaShort(s, B)) return false;
  pay(s, t, B, B.name);
  s.areas.built[area][id] = t;
  const beds = s.areas.beds[area];
  const crop = AREAS[area].crops.find((c) => AREA_CROPS[c].from === id) || AREAS[area].crops[0];
  while (beds.length < bedCount(s, area)) beds.push({ crop, at: t });
  // Whatever was waiting comes home on the first trip.
  if (B.brings) bringHome(s, t, bounty(s));
  return true;
}

// ---------------------------------------------------------------- the secrets
export const pickedThere = (s, area) => AREAS[area].crops.reduce((n, id) => n + (s.areas.picked[id] || 0), 0);
export const isNight = (hour) => hour >= 19 || hour < 5.5;
// Is it showing now? hour is the player's own clock; the weather is the same for everyone.
export function showing(s, t, area, id, hour) {
  const w = secretOf(area, id).when;
  const sky = spellKind(Math.floor(t / (6 * HOUR)));
  if (w.built && !hasBuilt(s, area, w.built)) return false;
  if (w.picked && pickedThere(s, area) < w.picked) return false;
  if (w.night && !isNight(hour)) return false;
  if (w.grey && !['overcast', 'haze', 'storm'].includes(sky)) return false;
  if (w.dust && !['haze', 'storm'].includes(sky)) return false;
  return true;
}
export const isFound = (s, area, id) => !!(s.areas.found[area] && s.areas.found[area][id]);
export const toFind = (s, t, area, hour) => (isOpen(s, area) ? AREAS[area].secrets.filter((x) => !isFound(s, area, x.id) && showing(s, t, area, x.id, hour)).map((x) => x.id) : []);
export const SECRET_SPARKS = 2;
export const SECRET_GOODWILL = 5;
export const ALL_SPARKS = 10;
export const ALL_GOODWILL = 30;
// Returns { secret, crop: a crop it opened up, all: the whole set's story }, or null.
export function findSecret(s, t, area, id, hour) {
  if (!isOpen(s, area) || !secretOf(area, id) || isFound(s, area, id) || !showing(s, t, area, id, hour)) return null;
  const hidden = AREAS[area].crops.find((c) => AREA_CROPS[c].secret);
  const had = canGrow(s, hidden);
  s.areas.found[area][id] = t;
  s.town.sparks += SECRET_SPARKS;
  s.town.goodwill += SECRET_GOODWILL;
  const all = foundAll(s, area);
  if (all) { s.town.sparks += ALL_SPARKS; s.town.goodwill += ALL_GOODWILL; }
  return { secret: secretOf(area, id), crop: !had && canGrow(s, hidden) ? hidden : null, all: all ? AREAS[area].all : null };
}

// ---------------------------------------------------------------- what the rest of the game asks
// Goods to keep hold of for the next road or building: the van leaves these in the crate.
export function areaNeeds(s) {
  const need = {};
  if (!s.areas) return need;
  const jobs = AREA_IDS.map((a) => (canReach(s, a) ? AREAS[a] : nextBuild(s, a))).filter(Boolean);
  for (const j of jobs) for (const [id, n] of Object.entries(j.goods)) need[id] = (need[id] || 0) + n;
  return need;
}
// Which of these goods the board at the Galah can ask for: ones the player has picked before.
export const orderableThere = (s) => (s.areas ? AREA_CROP_IDS.filter((id) => canGrow(s, id) && s.areas.picked[id] > 0) : []);
export const areaFolk = (s) => Object.keys(FURTHER_FOLK).filter((who) => isOpen(s, FURTHER_FOLK[who].area));
// What a paddock tile's worth of one of these comes to, for sizing orders.
export const ORDER_UNIT = 2;

const PITCH = {
  creek: 'Jan’s found where that pipe goes. There’s a creek up north, and we’ve got enough to clear the track.',
  mine: 'You know that door in the red hill? I’ve got the key. I’ve had it a while.',
  lake: 'There’s a salt lake out west with a boat on it. We can afford the road now. Bring a hat.',
};
// Nell only brings a place up once it can be paid for without emptying the tin the town is saving from.
export function areaAdvice(s, t, saving = 0) {
  const out = { first: [], later: [] };
  if (!s.areas) return out;
  const n = nextArea(s);
  const spare = (x) => s.cash - cashFor(s, x) >= saving;
  if (n && !areaShort(s, AREAS[n]) && spare(AREAS[n])) out.first.push({ id: `area-${n}`, say: PITCH[n], label: 'See the map', act: 'areas' });
  for (const a of AREA_IDS) {
    if (!isOpen(s, a)) continue;
    const B = nextBuild(s, a);
    if (B && !areaShort(s, B) && spare(B)) out.first.push({ id: `areabuild-${a}-${B.id}`, say: `We’ve got everything for ${B.name.replace(/^(The|A) /, (m) => m.toLowerCase())} at ${AREAS[a].short.toLowerCase()}. Shall we?`, label: 'Build it', act: 'area', area: a, tab: 'build' });
    const lots = waiting(s, a, t);
    if (lots >= bedCount(s, a) * 2) out.later.push({ id: `areapick-${a}`, say: `Things are ready to pick at ${AREAS[a].short.toLowerCase()}. It’s a nice walk.`, label: 'Go and see', act: 'area', area: a });
  }
  if (n && areaShort(s, AREAS[n])) {
    const S = areaShort(s, AREAS[n]);
    const g = Object.entries(S.goods)[0];
    out.later.push({ id: `areasave-${n}`, say: `There’s somewhere I’d like to show you. ${g ? `We’d need ${g[1]} more ${good(g[0]).name}` : `We’re ${dollars(S.cash)} short`} first.`, label: 'See the map', act: 'areas' });
  }
  return out;
}
