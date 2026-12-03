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
    fuel: FUEL_MAX_H,
    dormantSince: null,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { sparkbeet: 6, duskspud: 4, lantern: 2 },
    crate: {},
    harvests: 0,
    devOffset: 0,
    seen: {},
  };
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
