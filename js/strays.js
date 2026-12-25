// Strays: eight crops nobody sells, which turn up by themselves while you farm. Each has its own
// circumstance, and each is certain in the end: every time the circumstance comes round the chance
// is one in `odds`, and by twice that many goes it always happens. Nothing here can be missed.
// They start once Pru's splicing shed is up, since she's the one who knows what they are.
// Pure logic, used by state.js, so it must not import state.js or town.js.
import { CROPS, STRAYS } from './crops.js';
import { turnPages } from './almanac.js';

export const STRAY_SEEDS = 4;
export const STRAY_ODDS = { night: 30, dust: 30, wet: 40, rich: 60, mixed: 40, pan: 2, giant: 8, miles: 1 };
export const MILES = 500; // plants picked before Old Reliable turns up
// Watered all its life, a plant is wet for two thirds of its growing time, and less in its season or as
// a quick strain, so this is "nearly always wet" for any of them.
export const WET_SHARE = 0.36;

// What was special about a plant just picked. `near` is the crops growing on the tiles beside it.
export function circumstances(s, p, t, { weather, near }) {
  const h = new Date(t).getHours();
  const c = CROPS[p.crop];
  const out = [];
  if (h >= 21 || h < 5) out.push('night');
  if (weather === 'haze' || weather === 'storm') out.push('dust');
  if (c.growH >= 10 && (p.wetH || 0) >= c.growH * WET_SHARE) out.push('wet');
  if ((p.soil || 1) >= 1.15) out.push('rich');
  if (new Set(near.filter((id) => id && id !== p.crop)).size >= 3) out.push('mixed');
  if (s.town.picked >= MILES) out.push('miles');
  return out;
}

// Rolls for the strays that go with these circumstances. roll is 0 to 1. Finds at most one, puts its
// seed in the tin and queues the news for the town screens to show. Returns its id, or null.
export function lookForStray(s, t, when, roll) {
  const T = s.town;
  if (!T.built.bench) return null;
  let got = null;
  for (const id of STRAYS) {
    const kind = CROPS[id].stray;
    if (T.found[id] || !when.includes(kind)) continue;
    const n = (T.tries[id] || 0) + 1;
    T.tries[id] = n;
    if (got || (n < STRAY_ODDS[kind] * 2 && roll >= 1 / STRAY_ODDS[kind])) continue;
    got = id;
  }
  if (!got) return null;
  delete T.tries[got];
  T.found[got] = t;
  s.seeds[got] = (s.seeds[got] || 0) + STRAY_SEEDS;
  T.news.push({ k: 'stray', id: got });
  turnPages(s);
  return got;
}
