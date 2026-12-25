// Every week is different (v1.5): a traveller stops in town, a day of odd weather blows through, parcels
// turn up on the step, and each season has its Show. calendar.js says what comes when, js/weeks/ has the
// words, and this file is what the player does about it.
// Nobody misses out. A traveller who hasn't had their favour takes a room at the Galah, and if the rooms
// fill up they come round again and pick up where they were. Parcels wait. Nell enters the Show for
// anyone who doesn't, and writes up the weather whether or not anybody is looking.
// Pure logic, tested in tests/weeks.test.mjs. (Like story.js, it and town.js use each other's functions.)
import { CROPS, CROP_ORDER, depthOf } from './crops.js';
import { good, earn, PRIZES } from './economy.js';
import { simulate, strainOf, weekIndex, HOUR } from './state.js';
import { orderPay } from './town.js';
import { specialGoods, canSend } from './story.js';
import { glow, bounty } from './works.js';
import { GUEST_IDS, ODD_IDS, WEEKS_AFTER_H, guestOf, oddOf, showOf, showDay } from './calendar.js';
import { GUESTS } from './weeks/guests.js';
import { ODD } from './weeks/odd.js';
import { PARCELS, PLAIN, GIFTS } from './weeks/parcels.js';
import { CLASSES, CLASS_IDS, SHOW_NAMES, ROSETTES } from './weeks/show.js';

export { GUESTS, ODD, PARCELS, CLASSES, CLASS_IDS, ROSETTES, GUEST_IDS, ODD_IDS };
export const ROOMS = 3; // at the Galah, for travellers staying on
export const CALLS = 3; // that tell a traveller's story; after that they just like it here
export const PARCEL_H = 60; // between parcels
export const PARCEL_FIRST_H = 16; // from the first traveller to the first parcel
export const STEP_MAX = 3; // parcels on the step at once: the next one waits at the post office
export const GUEST_GOODWILL = 5;
export const ENTRY_QTY = 5; // of a crop, to enter it in the Show. They come back afterwards.
export const SHOW_GOODWILL = [6, 4, 2, 1];
export const SHOW_SPARKS = [2, 1, 0, 0];
const RESULTS_MAX = 2; // shows judged while the player was away that are worth reading about

function hash(a, b) {
  let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b)) | 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const wk = (s) => s.town.wk;
export const begun = (s, t) => !!s.town.built.stall && t >= s.town.built.stall + WEEKS_AFTER_H * HOUR;

// ---------------------------------------------------------------- time passing
// Brings everything up to t. Safe to call as often as you like.
export function turnWeeks(s, t) {
  const W = wk(s);
  if (!begun(s, t)) return;
  const now = weekIndex(t);
  if (!W.on) {
    const from = s.town.built.stall + WEEKS_AFTER_H * HOUR;
    Object.assign(W, { on: true, week: now - 1, odd: now - 1, show: showOf(t) - (t < showDay(showOf(t)) ? 1 : 0), parcelAt: Math.max(t, from + PARCEL_FIRST_H * HOUR) });
  }
  // After a very long time away only the last few travellers can still be about.
  for (let w = Math.max(W.week + 1, now - ROOMS - 1); w <= now; w++) arrive(s, w);
  W.week = Math.max(W.week, now);
  for (; W.odd < now; W.odd++) {
    const o = oddOf(W.odd + 1);
    if (o.from > t) break;
    if (!W.rain[o.id]) { W.rain[o.id] = o.from; s.town.sparks += 1; }
  }
  while (t >= showDay(W.show + 1)) judge(s, t, ++W.show);
  while (W.step < STEP_MAX && t >= W.parcelAt) {
    W.step += 1;
    // With the step full the next one isn't sent until there's room (openParcel starts the clock again).
    W.parcelAt += PARCEL_H * HOUR;
  }
}

// ---------------------------------------------------------------- travellers
export const callsOf = (s, id) => wk(s).calls[id] || 0;
export const guestHere = (s, id) => wk(s).guests.find((g) => g.id === id) || null;
function arrive(s, w) {
  const W = wk(s);
  // Last week's visitor moves on, unless they're still hoping for something.
  W.guests = W.guests.filter((g) => !g.done);
  const id = guestOf(w);
  const back = guestHere(s, id);
  if (back) W.guests.splice(W.guests.indexOf(back), 1);
  W.guests.push(back || { id, met: false, done: false });
  while (W.guests.length > ROOMS + 1) W.guests.shift();
}
// What a traveller has to say: one of their three calls, or a shorter one once those are done.
export function callOf(s, id) {
  const G = GUESTS[id];
  const g = guestHere(s, id);
  const n = callsOf(s, id) - (g && g.done ? 1 : 0);
  return G.calls[n] || Object.assign({}, G.calls[n % CALLS], { say: G.back, ask: 'The usual, if you’ve got it. We’ve been talking about it since the turn-off.', thanks: 'That’s the stuff. See you next time round.', again: true });
}
// Hearing them out settles what they're after, sized to the farm like the special orders in letters.
export function meet(s, id) {
  const g = guestHere(s, id);
  if (!g) return null;
  if (!g.met) {
    g.met = true;
    g.goods = specialGoods(s, callOf(s, id));
    g.pay = Math.round(Object.entries(g.goods).reduce((a, [c, q]) => a + good(c).price * q, 0) * 1.9 + 10);
  }
  return g;
}
export const guestPay = (s, g) => orderPay(s, g);
export const canTreat = (s, g) => !!g.met && !g.done && canSend(s, g);
// Hands a traveller what they asked for. Returns { thanks, pay, goodwill, keep, sparks, hand }.
export function treat(s, t, id) {
  simulate(s, t);
  const g = guestHere(s, id);
  if (!g || !canTreat(s, g)) return null;
  const call = callOf(s, id);
  const pay = guestPay(s, g);
  for (const [c, q] of Object.entries(g.goods)) s.crate[c] -= q;
  earn(s, pay, t, 'sales', `A favour for ${GUESTS[id].name}`);
  s.town.goodwill += GUEST_GOODWILL;
  const n = callsOf(s, id) + 1;
  wk(s).calls[id] = n;
  g.done = true;
  const sparks = n === CALLS ? 3 : n === 2 ? 0 : 1;
  const hand = n === 2 ? 1 : 0;
  s.town.sparks += sparks;
  s.town.hands += hand;
  return { thanks: call.thanks, pay, goodwill: GUEST_GOODWILL, keep: n === 1 ? GUESTS[id].keep : null, sparks, hand };
}
// Shaped like orders on the board, so the machines, the van and Nell all plan for them.
export function guestNeeds(s) {
  return wk(s).guests.filter((g) => g.met && !g.done).flatMap((g) => Object.entries(g.goods).map(([id, qty]) => ({ id: `guest-${g.id}-${id}`, who: g.id, good: id, qty })));
}
export const souvenirs = (s) => GUEST_IDS.filter((id) => callsOf(s, id) > 0);

// ---------------------------------------------------------------- parcels
export function nextParcel(s) {
  const n = wk(s).opened;
  const P = PARCELS[n];
  if (P) return { n, label: P[0], name: P[1], text: P[2], note: P[3] || null };
  const [label, text] = PLAIN[(n - PARCELS.length) % PLAIN.length];
  return { n, label, name: null, text, note: null };
}
export function openParcel(s, t) {
  const W = wk(s);
  if (!W.step) return null;
  simulate(s, t);
  const P = nextParcel(s);
  if (W.step >= STEP_MAX) W.parcelAt = Math.max(W.parcelAt, t + PARCEL_H * HOUR / 2);
  W.step -= 1;
  W.opened += 1;
  return Object.assign(P, { gift: gift(s, t, P.n) });
}
// Something useful, whatever size the farm is. Returns { k, n, crop }.
function gift(s, t, n) {
  const T = s.town;
  const k = GIFTS[n % GIFTS.length];
  if (k === 'sparks') { T.sparks += 2; return { k, n: 2 }; }
  if (k === 'hand') { T.hands += 1; return { k, n: 1 }; }
  if (k === 'goodwill') { T.goodwill += 4; return { k, n: 4 }; }
  if (k === 'cash') {
    const cash = Math.round((20 + 8 * Math.sqrt(T.delivered)) * glow(s) * bounty(s));
    earn(s, cash, t, 'sales', 'Found in a parcel');
    return { k, n: cash };
  }
  // Seed for the dearest things the farm knows how to grow, a different one each time.
  const known = CROP_ORDER.filter((id) => !CROPS[id].prize && (T.found[id] || ['lantern', 'duskspud', 'wheat'].includes(id))).sort((a, b) => CROPS[b].price - CROPS[a].price).slice(0, 6);
  const crop = known[Math.floor(hash(n, 311) * known.length)];
  s.seeds[crop] = (s.seeds[crop] || 0) + 6;
  return { k, n: 6, crop };
}
export const shelf = (s) => PARCELS.slice(0, wk(s).opened).map(([, name, text, note]) => ({ name, text, note: note || null }));

// ---------------------------------------------------------------- the Show
export const seasonOfShow = (k) => ((k % 4) + 4) % 4;
export const classesOf = (k) => CLASS_IDS.filter((c) => CLASSES[c].season === seasonOfShow(k));
export function nextShow(t) {
  const k = showOf(t) + (t >= showDay(showOf(t)) ? 1 : 0);
  return { k, at: showDay(k), name: SHOW_NAMES[seasonOfShow(k)], classes: classesOf(k) };
}
const RANKED = CROP_ORDER.filter((id) => !CROPS[id].prize);
const rankOf = (id, key) => RANKED.filter((x) => CROPS[x][key] < CROPS[id][key]).length / (RANKED.length - 1);
export function eligible(c, id) {
  const w = CLASSES[c].want;
  return !!CROPS[id] && !CROPS[id].prize && (!w.family || CROPS[id].family === w.family);
}
// Out of a hundred or so: how well it suits the class, plus breeding and strains.
export function scoreOf(s, c, id) {
  const w = CLASSES[c].want;
  const strain = strainOf(s, id) || {};
  const depth = depthOf(id);
  const fit = w.family ? 44 : w.high === 'depth' ? 26 + depth * 6 : w.high ? 26 + 34 * rankOf(id, w.high) : w.low ? 26 + 34 * (1 - rankOf(id, w.low)) : 40 + 8 * (strain.bright || 0);
  const levels = (strain.quick || 0) + (strain.big || 0) + (strain.bright || 0);
  return Math.round(fit + 8 * Math.min(3, depth) + 4 * Math.min(4, levels));
}
// The three others in a class, the same for everyone: [{ who, what, score }], best first.
export function rivalsOf(k, c) {
  const all = CLASSES[c].rivals;
  const n = CLASS_IDS.indexOf(c);
  const home = Math.floor(hash(k, 700 + n) * all.length); // one stays home each year
  return all.filter((_, i) => i !== home)
    .map(([who, what], i) => ({ who, what, score: Math.round([42, 56, 70][(i + n + k) % 3] + 12 * hash(k * 16 + i, 740 + n)) }))
    .sort((a, b) => b.score - a.score);
}
export const entryOf = (s, k, c) => (wk(s).entries[k] || {})[c] || null;
const hasEnough = (s, id) => (s.crate[id] || 0) >= ENTRY_QTY;
export const canEnter = (s, c, id) => eligible(c, id) && hasEnough(s, id);
// What could go in, best first. Entering borrows nothing from the crate: they all come home afterwards.
export const enterable = (s, c) => RANKED.filter((id) => canEnter(s, c, id)).sort((a, b) => scoreOf(s, c, b) - scoreOf(s, c, a));
export function enterShow(s, t, c, id) {
  const N = nextShow(t);
  if (!begun(s, t) || !N.classes.includes(c) || !canEnter(s, c, id)) return false;
  wk(s).entries[N.k] = Object.assign({}, wk(s).entries[N.k], { [c]: id });
  return true;
}
function judge(s, t, k) {
  const W = wk(s);
  const mine = W.entries[k] || {};
  const out = { k, at: showDay(k), classes: {}, read: false };
  for (const c of classesOf(k)) {
    let id = mine[c];
    const nell = !id;
    // Nell isn't fussy: whatever there's most of that fits the class.
    if (nell) id = RANKED.filter((x) => canEnter(s, c, x)).sort((a, b) => s.crate[b] - s.crate[a])[0];
    if (!id) continue;
    const score = scoreOf(s, c, id);
    const place = rivalsOf(k, c).filter((r) => r.score > score).length;
    const cash = Math.round((PRIZES[place] || 0) * glow(s));
    if (cash) earn(s, cash, t, 'prize', `${ROSETTES[place]}: ${CLASSES[c].name}`);
    s.town.goodwill += SHOW_GOODWILL[place];
    s.town.sparks += SHOW_SPARKS[place];
    out.classes[c] = { crop: id, score, place, cash, nell };
    if (W.rosettes[c] == null || place < W.rosettes[c]) W.rosettes[c] = place;
  }
  for (const old of Object.keys(W.entries)) if (+old <= k) delete W.entries[old];
  if (Object.keys(out.classes).length) W.results = W.results.concat([out]).slice(-RESULTS_MAX);
}
export const freshResult = (s) => wk(s).results.find((r) => !r.read) || null;

// ---------------------------------------------------------------- Nell mentions it
// first: things to be answered with a tap. later: worth a look when there's nothing pressing.
export function weekAdvice(s, t) {
  const W = wk(s);
  const out = { first: [], later: [] };
  if (!W.on) return out;
  if (W.step) out.first.push({ id: `parcel-${W.opened}`, say: `There’s a parcel on the step. It says ${nextParcel(s).label}.`.replace('says No label', 'has no label').replace('..', '.'), label: 'Open it', act: 'parcel' });
  const r = freshResult(s);
  if (r) out.first.push({ id: `show-${r.k}`, say: `The ${SHOW_NAMES[seasonOfShow(r.k)]}’s been judged, and there’s a card on our table.`, label: 'Have a look', act: 'showcard' });
  for (const g of W.guests) {
    const n = callsOf(s, g.id);
    if (!g.met) out.first.push({ id: `guest-${g.id}-${n}`, say: n ? `${GUESTS[g.id].name} is back in town, and asking after you.` : GUESTS[g.id].arrives, label: 'Say hello', act: 'guest', guest: g.id });
    else if (canTreat(s, g)) out.first.push({ id: `treat-${g.id}-${n}`, say: `We’ve got everything ${GUESTS[g.id].name} was after.`, label: 'Hand it over', act: 'treat', guest: g.id });
  }
  const N = nextShow(t);
  if (W.looked !== N.k && N.at - t < 7 * 24 * HOUR && N.classes.some((c) => !entryOf(s, N.k, c) && enterable(s, c).length)) {
    out.later.push({ id: `enter-${N.k}`, say: `The ${N.name}’s on Saturday. I’ll enter something if you don’t, but you’ve a better eye.`, label: 'Pick our entries', act: 'tab', tab: 'week' });
  }
  return out;
}
