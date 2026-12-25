// What the save keeps about the places further out (v1.5), the clock their beds run on, and the four
// ways they help the farm. Kept apart from areas.js so state.js, works.js and economy.js can use it
// without a circle of imports.
import { AREAS, AREA_IDS, AREA_CROPS, AREA_BEDS, START_BEDS, KEEPS } from './areas-data.js';

const HOUR = 3600 * 1000;
export function emptyAreas() {
  return {
    open: {}, // { area: when }
    beds: {}, // { area: [{ crop, at }] }: what each bed grows and when its next lot began
    built: {}, // { area: { building: when } }
    found: {}, // { area: { secret: when } }
    picked: {}, // { crop: how many, ever }
    seen: {}, // areas visited, so the first arrival gets its welcome once
  };
}
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Mends a save: anything missing is filled in, anything unknown is dropped, nothing real is lost.
export function cleanAreas(old, t) {
  const out = emptyAreas();
  if (!plain(old)) return out;
  for (const k of Object.keys(out)) if (plain(old[k])) out[k] = old[k];
  for (const a of Object.keys(out.open)) if (!AREAS[a]) delete out.open[a];
  for (const a of AREA_IDS) {
    if (!out.open[a]) { delete out.beds[a]; delete out.built[a]; delete out.found[a]; continue; }
    if (!plain(out.built[a])) out.built[a] = {};
    if (!plain(out.found[a])) out.found[a] = {};
    const beds = Array.isArray(out.beds[a]) ? out.beds[a] : [];
    out.beds[a] = Array.from({ length: bedCount({ areas: out }, a) }, (_, i) => {
      const b = beds[i];
      const ok = plain(b) && AREA_CROPS[b.crop] && AREA_CROPS[b.crop].area === a;
      return ok ? { crop: b.crop, at: Number.isFinite(b.at) ? Math.min(b.at, t) : t } : { crop: AREAS[a].crops[0], at: t };
    });
  }
  return out;
}

export const isOpen = (s, area) => !!(s.areas && s.areas.open[area]);
export const hasBuilt = (s, area, id) => !!(isOpen(s, area) && s.areas.built[area] && s.areas.built[area][id]);
export const foundIn = (s, area) => Object.keys((s.areas && s.areas.found[area]) || {}).length;
export const foundAll = (s, area) => isOpen(s, area) && foundIn(s, area) >= AREAS[area].secrets.length;
export function bedCount(s, area) {
  return Math.min(AREA_BEDS, AREAS[area].builds.reduce((n, b) => n + (b.opens && hasBuilt(s, area, b.id) ? b.opens : 0), START_BEDS));
}
export const SECRETS_FOR_CROP = 4; // found in a place before its secret crop shows itself
export function canGrow(s, id) {
  const c = AREA_CROPS[id];
  if (!c || !isOpen(s, c.area)) return false;
  if (c.secret) return foundIn(s, c.area) >= SECRETS_FOR_CROP;
  return !c.from || hasBuilt(s, c.area, c.from);
}

// Whole harvests waiting on a bed: it holds three and then waits, for as long as it has to.
export const lotsOn = (b, t) => Math.max(0, Math.min(KEEPS, Math.floor((t - b.at) / (AREA_CROPS[b.crop].growH * HOUR) + 1e-9)));
export const FOUND_ALL_BONUS = 1.25;
// One harvest off one bed. The Big Heap helps here as much as it does at home.
export const lotSize = (s, crop, bounty) => Math.max(1, Math.round(AREA_CROPS[crop].yield * bounty * (foundAll(s, AREA_CROPS[crop].area) ? FOUND_ALL_BONUS : 1)));

// Places with a way of sending things home do it by themselves, for as long as the player's away.
// Returns { crop: how many }.
export function bringHome(s, t, bounty) {
  const got = {};
  if (!s.areas) return got;
  for (const a of AREA_IDS) {
    if (!isOpen(s, a) || !AREAS[a].builds.some((b) => b.brings && hasBuilt(s, a, b.id))) continue;
    for (const b of s.areas.beds[a]) {
      const each = AREA_CROPS[b.crop].growH * HOUR;
      const lots = Math.floor((t - b.at) / each + 1e-9);
      if (lots < 1) continue;
      b.at += lots * each;
      const n = lots * lotSize(s, b.crop, bounty);
      s.crate[b.crop] = (s.crate[b.crop] || 0) + n;
      s.areas.picked[b.crop] = (s.areas.picked[b.crop] || 0) + n;
      got[b.crop] = (got[b.crop] || 0) + n;
    }
  }
  return got;
}

// ---- what the big ones do for the whole farm
export const WHEEL_SPEED = 1.1;
export const TEAROOM_GLOW = 1.1;
export const LIGHT_ORDERS = 1.25;
export const areaSpeed = (s) => (hasBuilt(s, 'creek', 'wheel') ? WHEEL_SPEED : 1);
export const areaGlow = (s) => (hasBuilt(s, 'mine', 'tearoom') ? TEAROOM_GLOW : 1);
export const areaOrders = (s) => (hasBuilt(s, 'lake', 'light') ? LIGHT_ORDERS : 1);
