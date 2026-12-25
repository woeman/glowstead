// The weather. It changes every few hours of real time, the same for everyone at the same moment,
// and blends smoothly from one spell to the next. Pure logic, so it can be tested without a screen.

import { oddSpell } from './calendar.js';
import { ODD } from './weeks/odd.js';

const SPELL_H = 6; // a spell of weather lasts 6 real hours
const BLEND_H = 1.5; // and takes 1.5 hours to drift into the next one

export const WEATHER = {
  clear: {
    name: 'Clear', icon: '☀️', chance: 0.32,
    cover: 0.15, cloudDark: 0, haze: 0.15, dust: 0, wind: 0.7, sunDim: 0,
    quip: 'Not a cloud for a thousand kilometres. Slip, slop, slap.',
  },
  fair: {
    name: 'Fair, scattered cloud', icon: '⛅', chance: 0.3,
    cover: 0.42, cloudDark: 0.1, haze: 0.25, dust: 0, wind: 0.9, sunDim: 0.05,
    quip: 'A few clouds, wandering about with no clear plan. Relatable.',
  },
  overcast: {
    name: 'Overcast', icon: '☁️', chance: 0.12,
    cover: 0.86, cloudDark: 0.55, haze: 0.4, dust: 0, wind: 1.1, sunDim: 0.55,
    quip: 'Grey skies. No rain, though. Let’s not get ahead of ourselves.',
  },
  haze: {
    name: 'Dust haze', icon: '🌫️', chance: 0.17,
    cover: 0.25, cloudDark: 0.2, haze: 0.75, dust: 0.45, wind: 1.3, sunDim: 0.3,
    quip: 'Dust haze. The bureau recommends goggles and low expectations.',
  },
  storm: {
    name: 'Red dust storm', icon: '🌪️', chance: 0.09,
    cover: 0.7, cloudDark: 0.6, haze: 1, dust: 1, wind: 2.4, sunDim: 0.7,
    quip: 'Red dust storm. Crops are fine. Your washing is in the next town.',
  },
};
const ORDER = Object.keys(WEATHER);
// One day a week it does something odd instead (calendar.js says when). Never by chance.
for (const [id, w] of Object.entries(ODD)) WEATHER[id] = Object.assign({ chance: 0 }, w);
export const PARAMS = ['cover', 'cloudDark', 'haze', 'dust', 'wind', 'sunDim'];

function hash(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  x = Math.imul(x, 0x27d4eb2f);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

// Which kind of weather a given 6-hour spell has. Storms never follow storms.
export function spellKind(index) {
  const odd = oddSpell(index);
  if (odd) return odd;
  const r = hash(index + 7919);
  let acc = 0;
  for (const k of ORDER) {
    acc += WEATHER[k].chance;
    if (r < acc) {
      if (k === 'storm' && spellKindRaw(index - 1) === 'storm') return 'haze';
      return k;
    }
  }
  return 'clear';
}
function spellKindRaw(index) {
  const r = hash(index + 7919);
  let acc = 0;
  for (const k of ORDER) {
    acc += WEATHER[k].chance;
    if (r < acc) return k;
  }
  return 'clear';
}

// The weather at a moment: the current kind, and blended numbers for the scene.
// force: a kind name to use instead (the private test tools use this).
export function weatherAt(t, force) {
  if (force && WEATHER[force]) {
    const w = WEATHER[force];
    const out = { kind: force, name: w.name, icon: w.icon, quip: w.quip };
    for (const p of PARAMS) out[p] = w[p];
    out.odd = ODD[force] ? { id: force, k: 1 } : null;
    return out;
  }
  const hours = t / 3600000;
  const index = Math.floor(hours / SPELL_H);
  const into = hours - index * SPELL_H;
  const kind = spellKind(index);
  const prev = spellKind(index - 1);
  let k = Math.min(1, into / BLEND_H);
  k = k * k * (3 - 2 * k);
  const a = WEATHER[prev];
  const b = WEATHER[kind];
  const out = { kind, name: b.name, icon: b.icon, quip: b.quip };
  for (const p of PARAMS) out[p] = a[p] + (b[p] - a[p]) * k;
  // How much of an odd day's look is showing (sky.js and world/oddsky.js): it comes and goes with the blend.
  out.odd = ODD[kind] ? { id: kind, k: prev === kind ? 1 : k } : ODD[prev] && k < 1 ? { id: prev, k: 1 - k } : null;
  return out;
}
