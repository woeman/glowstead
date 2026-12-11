// Save data, the real-time simulation and player actions.
// Pure logic: no DOM here, so it can be tested in Node.
import { CROPS } from './crops.js';

export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;
export const FUEL_MAX_H = 192; // 8 days
export const WATER_H = 24; // a watering lasts a day
export const WATER_BONUS = 0.5; // +50% growth while watered
export const PLOT_COUNT = 6;
export const SAVE_VERSION = 1;
// Study fuels Mabel. A right answer is worth half a day of fuel; a wrong one still counts for a little,
// because trying is studying. Focus time is on trust, so it is worth less than answers.
export const START_FUEL_H = 72; // a new farm starts with three days in the tank
export const FUEL_RIGHT_H = 4;
export const FUEL_TRY_H = 1;
export const FOCUS_FUEL_PER_MIN = 0.3; // 25 minutes: 7.5 h
export const XP_RIGHT = 10;
export const XP_TRY = 2;
export const XP_FOCUS_PER_MIN = 1; // 25 minutes: 25 XP
export const FOCUS_MAX_MIN = 60;
export const FOCUS_DAY_MAX_MIN = 120; // focus time beyond two hours a day still counts as study, but earns nothing more
const KEY = 'glowstead-save-v1';

// The game's clock. devOffset is only ever changed by the time-travel tool.
export function now(s) {
  return Date.now() + (s ? s.devOffset || 0 : 0);
}

export function newState(t) {
  return {
    version: SAVE_VERSION,
    created: t,
    lastSim: t,
    lastVisit: t,
    fuel: START_FUEL_H,
    dormantSince: null,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { sparkbeet: 6, duskspud: 4, lantern: 2 },
    crate: {},
    harvests: 0,
    devOffset: 0,
    seen: {},
    study: emptyStudy(),
  };
}

// What the player has studied. Kept on the phone only. days are local dates (2026-12-12).
export function emptyStudy() {
  return { xp: 0, right: 0, tries: 0, focusMin: 0, days: {}, topics: {}, focus: null };
}

export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// traits and size are room for later stages: seed splicing (bigger, faster, brighter)
// and size tiers, where a giant plant takes up more than one bed. Stage 1 leaves them empty.
function emptyPlot() {
  return { crop: null, growth: 0, wetUntil: 0, traits: {}, size: 1 };
}

export function isRipe(p) {
  return !!p.crop && p.growth >= CROPS[p.crop].growH - 1e-9;
}

export function isDormant(s) {
  return s.fuel <= 0;
}

// Bring the farm up to time t. Growth only happens while the reactor has fuel.
// Returns what happened, for the "while you were away" card.
export function simulate(s, t) {
  const from = s.lastSim;
  const result = { ripened: [], ranDryAt: null, hours: 0 };
  if (!(t > from)) return result;
  const dtH = (t - from) / HOUR;
  const activeH = Math.min(dtH, Math.max(0, s.fuel));
  const activeEnd = from + activeH * HOUR;
  result.hours = dtH;

  for (const p of s.plots) {
    if (!p.crop) continue;
    const grow = CROPS[p.crop].growH;
    if (p.growth >= grow) continue;
    const wetEnd = Math.min(activeEnd, p.wetUntil || 0);
    const wetH = Math.max(0, (wetEnd - from) / HOUR);
    const before = p.growth;
    p.growth = Math.min(grow, p.growth + activeH + WATER_BONUS * wetH);
    if (before < grow && p.growth >= grow) result.ripened.push(p.crop);
  }

  s.fuel = Math.max(0, s.fuel - activeH);
  if (s.fuel <= 1e-9) {
    s.fuel = 0;
    if (s.dormantSince == null) {
      s.dormantSince = activeEnd;
      result.ranDryAt = activeEnd;
    }
  }
  s.lastSim = t;
  return result;
}

// Hours of real time until a plot is ripe, assuming the reactor keeps running.
export function hoursLeft(p, t) {
  if (!p.crop) return 0;
  let left = CROPS[p.crop].growH - p.growth;
  if (left <= 0) return 0;
  const wetH = Math.max(0, ((p.wetUntil || 0) - t) / HOUR);
  const fastGrowth = wetH * (1 + WATER_BONUS);
  if (left <= fastGrowth) return left / (1 + WATER_BONUS);
  return wetH + (left - fastGrowth);
}

// ---- Player actions. Each one simulates to "now" first. ----

// Adds fuel (capped at a full tank). If Mabel had run dry, she starts again.
export function addFuel(s, t, hours) {
  simulate(s, t);
  const wasDormant = isDormant(s);
  const before = s.fuel;
  s.fuel = Math.min(FUEL_MAX_H, s.fuel + hours);
  if (s.fuel > 0) s.dormantSince = null;
  return { wasDormant: wasDormant && s.fuel > 0, added: s.fuel - before };
}

function studyDay(s, t) {
  const st = s.study || (s.study = emptyStudy());
  const k = dayKey(t);
  return st.days[k] || (st.days[k] = { right: 0, tries: 0, xp: 0, focusMin: 0 });
}

// One answered question. topic is Margin's topic id (or a deck name).
export function answer(s, t, topic, right) {
  const st = s.study || (s.study = emptyStudy());
  const fuel = addFuel(s, t, right ? FUEL_RIGHT_H : FUEL_TRY_H);
  const xp = right ? XP_RIGHT : XP_TRY;
  const d = studyDay(s, t);
  st.xp += xp;
  st.tries += 1;
  d.xp += xp;
  d.tries += 1;
  if (right) { st.right += 1; d.right += 1; }
  const tp = st.topics[topic] || (st.topics[topic] = { right: 0, tries: 0 });
  tp.tries += 1;
  if (right) tp.right += 1;
  return { xp, fuelH: fuel.added, wasDormant: fuel.wasDormant };
}

// Focus timer: started now, for a number of minutes. It is credited when it is finished.
export function startFocus(s, t, minutes) {
  const st = s.study || (s.study = emptyStudy());
  if (st.focus) return false;
  const m = Math.max(5, Math.min(FOCUS_MAX_MIN, Math.round(minutes)));
  st.focus = { start: t, minutes: m };
  return true;
}

export function focusLeftMin(s, t) {
  const f = s.study && s.study.focus;
  if (!f) return 0;
  return Math.max(0, f.minutes - (t - f.start) / 60000);
}

// Ends the focus session. Only time actually spent counts, up to the length chosen.
export function finishFocus(s, t) {
  const st = s.study || (s.study = emptyStudy());
  const f = st.focus;
  if (!f) return null;
  st.focus = null;
  const spent = Math.floor(Math.max(0, Math.min(f.minutes, (t - f.start) / 60000)));
  const d = studyDay(s, t);
  const mins = Math.min(spent, Math.max(0, FOCUS_DAY_MAX_MIN - d.focusMin));
  if (mins < 1) return { minutes: spent, counted: 0, xp: 0, fuelH: 0, wasDormant: false };
  const fuel = addFuel(s, t, mins * FOCUS_FUEL_PER_MIN);
  const xp = mins * XP_FOCUS_PER_MIN;
  st.xp += xp;
  st.focusMin += mins;
  d.xp += xp;
  d.focusMin += mins;
  return { minutes: spent, counted: mins, xp, fuelH: fuel.added, wasDormant: fuel.wasDormant };
}

// Days with any study on them. Not a streak: a missed day never takes anything away.
export function studyDays(s) {
  const days = (s.study && s.study.days) || {};
  return Object.values(days).filter((d) => d.tries > 0 || d.focusMin > 0).length;
}

export function refuel(s, t) {
  simulate(s, t);
  const wasDormant = isDormant(s);
  s.fuel = FUEL_MAX_H;
  s.dormantSince = null;
  return { wasDormant };
}

export function plant(s, t, i, cropId) {
  simulate(s, t);
  const p = s.plots[i];
  if (!p || p.crop || !CROPS[cropId] || (s.seeds[cropId] || 0) <= 0) return false;
  s.seeds[cropId] -= 1;
  s.plots[i] = { crop: cropId, growth: 0, wetUntil: 0, traits: {}, size: 1 };
  return true;
}

export function water(s, t, i) {
  simulate(s, t);
  const p = s.plots[i];
  if (!p || !p.crop || isRipe(p)) return false;
  p.wetUntil = t + WATER_H * HOUR;
  return true;
}

export function harvest(s, t, i) {
  simulate(s, t);
  const p = s.plots[i];
  if (!p || !isRipe(p)) return null;
  const c = CROPS[p.crop];
  s.crate[p.crop] = (s.crate[p.crop] || 0) + c.yield;
  s.seeds[p.crop] = (s.seeds[p.crop] || 0) + c.seedsBack;
  s.harvests += 1;
  const got = { crop: p.crop, amount: c.yield, seeds: c.seedsBack };
  s.plots[i] = emptyPlot();
  return got;
}

// ---- Saving ----

export function serialise(s) {
  return JSON.stringify(s);
}

export function parseSave(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || !Array.isArray(s.plots) || typeof s.fuel !== 'number') {
    throw new Error('That file does not look like a Glowstead save.');
  }
  const base = newState(s.created || Date.now());
  const merged = Object.assign(base, s);
  merged.seeds = Object.assign({}, s.seeds || {});
  merged.crate = Object.assign({}, s.crate || {});
  merged.seen = Object.assign({}, s.seen || {});
  merged.study = Object.assign(emptyStudy(), s.study || {});
  while (merged.plots.length < PLOT_COUNT) merged.plots.push(emptyPlot());
  // Older saves have no traits or size on their plots.
  merged.plots = merged.plots.map((p) => Object.assign(emptyPlot(), p));
  return merged;
}

export function loadLocal(storage) {
  try {
    const text = storage.getItem(KEY);
    return text ? parseSave(text) : null;
  } catch (e) {
    return null;
  }
}

export function saveLocal(storage, s) {
  try {
    storage.setItem(KEY, serialise(s));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearLocal(storage) {
  try { storage.removeItem(KEY); } catch (e) { /* ignore */ }
}

// ---- Friendly time text ----

export function formatDuration(h) {
  if (h < 1 / 60) return 'moments';
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 24) {
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return mm && hh < 10 ? `${hh} h ${mm} min` : `${Math.round(h)} h`;
  }
  const totalH = Math.round(h);
  const d = Math.floor(totalH / 24);
  const rh = totalH - d * 24;
  if (d >= 14) return `${Math.round(h / 24 / 7)} weeks`;
  return rh ? `${d} day${d > 1 ? 's' : ''} ${rh} h` : `${d} day${d > 1 ? 's' : ''}`;
}
