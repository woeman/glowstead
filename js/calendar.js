// The shared calendar (weeks): what is different about each week, for everybody at the same moment.
// Which visitor is in town, which day the odd weather comes and what sort it is, and when the Show is
// judged. All of it is worked out from the date, so nothing has to be saved and a class sees the same week.
// Pure numbers that import nothing, so weather.js, state.js and the papers can all use it.
// The words are in js/weeks/, what the player has done about it is in weeks.js.
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
export const EPOCH = Date.UTC(2026, 0, 4, 13); // Monday 5 January 2026, midnight in Sydney
const SPELL = 6 * HOUR; // weather.js changes in spells this long
export const WEEKS_AFTER_H = 4; // all this starts this long after the farm-gate stall goes up, so a new player isn't swamped
const weekOf = (t) => Math.floor((t - EPOCH) / WEEK);
const startOf = (w) => EPOCH + w * WEEK;

// What each visitor and each odd day does. Everything here helps: nothing is ever worse than an
// ordinary week. The keys are read by works.js (glow, grow, machines, plates, orders) and state.js
// (harvest, sparks), and it all works the same whether or not the farm is open.
export const GUEST_FX = {
  odette: { grow: 1.1 }, bernard: { plates: 1.5 }, circus: { orders: 1.15 }, coach: { glow: 1.08 },
  ferdie: { harvest: 1.1 }, ida: { sparks: 1.5 }, percival: { machines: 1.25 }, yasmin: { sparks: 1.5 },
  barber: { orders: 1.15 }, walter: { grow: 1.1 }, band: { plates: 1.5 }, harriet: { machines: 1.25 },
};
export const ODD_FX = {
  rain: { grow: 1.5 }, frogs: { harvest: 1.2 }, fluff: { harvest: 1.2 }, aurora: { sparks: 2 },
  toast: { plates: 2 }, static: { machines: 1.5 }, encore: { grow: 1.4 }, floss: { orders: 1.2 },
  yesterday: { machines: 1.5 }, stars: { sparks: 2 }, mirage: { harvest: 1.2 }, manners: { glow: 1.15 },
};
export const GUEST_IDS = Object.keys(GUEST_FX);
export const ODD_IDS = Object.keys(ODD_FX);

function hash(a, b) {
  let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b)) | 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
// Dealt like a pack of cards: everything turns up once before anything comes round again, and the last
// of one deal is never among the first three of the next.
function shuffled(ids, lap, salt) {
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(hash(lap * 64 + i, salt) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const packs = new Map();
function pack(ids, lap, salt) {
  const key = `${salt}:${lap}`;
  if (!packs.has(key)) {
    const out = shuffled(ids, lap, salt);
    // The end of a pack is never touched here, so looking back one pack is enough.
    const late = shuffled(ids, lap - 1, salt).slice(-3);
    for (let i = 0; i < 3; i++) if (late.includes(out[i])) { const j = out.findIndex((x, k) => k >= 3 && k < out.length - 3 && !late.includes(x)); [out[i], out[j]] = [out[j], out[i]]; }
    packs.set(key, out);
  }
  return packs.get(key);
}
function dealt(ids, w, salt) {
  const lap = Math.floor(w / ids.length);
  return pack(ids, lap, salt)[w - lap * ids.length];
}

export const guestOf = (w) => dealt(GUEST_IDS, w, 41);
// One odd day a week: four spells of weather running, somewhere wholly inside the week.
export const ODD_SPELLS = 4;
export function oddOf(w) {
  const first = Math.ceil(startOf(w) / SPELL);
  const from = first + Math.floor(hash(w, 77) * (28 - ODD_SPELLS));
  return { week: w, id: dealt(ODD_IDS, w, 59), spell: from, from: from * SPELL, to: (from + ODD_SPELLS) * SPELL };
}
// The odd weather in a given 6-hour spell, or null.
export function oddSpell(index) {
  const o = oddOf(weekOf(index * SPELL));
  return index >= o.spell && index < o.spell + ODD_SPELLS ? o.id : null;
}
export const oddAt = (t) => oddSpell(Math.floor(t / SPELL));

// The Show is judged at the start of the fair, on the Saturday of a season's second week.
export const showOf = (t) => Math.floor(weekOf(t) / 2);
export const showDay = (k) => startOf(k * 2 + 1) + 5 * DAY;

// Everything the week is doing to the farm at t, multiplied together. s.hazards is off in calm tests.
export function weekFx(s, t) {
  const at = s.hazards !== false && s.town && s.town.built.stall;
  return at && t >= at + WEEKS_AFTER_H * HOUR ? fxAt(t) : null;
}
export function fxAt(t) {
  const out = {};
  for (const fx of [GUEST_FX[guestOf(weekOf(t))], ODD_FX[oddAt(t)]]) for (const [k, v] of Object.entries(fx || {})) out[k] = (out[k] || 1) * v;
  return out;
}
