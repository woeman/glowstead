// What happens in each run of watch mode (js/watch.js): chapters made of shots.
// A shot: s seconds; path [[x, up, z, look x, look up, look z], ...] in metres, heights above the ground
// (abs: as they are); hour, or [from, to] to let the light move; weather, or [from, to] to let it change;
// grow: farm hours that pass; act(state, scene): returns what to do each moment, by the game's own rules;
// cut: cut straight to it instead of fading; place: the creek, the mine or the lake; ads: the hoardings.
import {
  firstFarm, townFarm, lateFarm, fill, grown, strips, stock, raiseTown, plantForest, openAreas, DAY_MIX, GLOW_MIX, isTall,
  FIELD_POS, PADDOCKS, CROPS, PROJECTS, build, plant, water, harvest, isRipe, simulate, START, HOUR, DAY,
} from './watch-farm.js';
import { SITES } from './world/town.js';
import { HOARDINGS, roadX } from './watch-ads.js';
import { nextShow } from './weeks.js';

export const FARMS = {
  first: firstFarm,
  town: townFarm,
  late: () => lateFarm(GLOW_MIX),
  day: () => lateFarm(DAY_MIX),
};

// ---------- what a player does, a row at a time ----------
const rows = (ids) => ids.slice().sort((a, b) => { const p = FIELD_POS[a], q = FIELD_POS[b]; return p.r - q.r || (p.r % 2 ? q.c - p.c : p.c - q.c); });
const near = (x, z) => (ids) => ids.slice().sort((a, b) => Math.hypot(FIELD_POS[a].x - x, FIELD_POS[a].z - z) - Math.hypot(FIELD_POS[b].x - x, FIELD_POS[b].z - z));
const tiles = (p) => Array.from({ length: PADDOCKS[p].n }, (_, k) => PADDOCKS[p].start + k);
// Goes along a list of tiles from `at` seconds, taking `over` seconds, stopping for breath now and then.
function along(ids, at, over, fn) {
  let n = 0;
  return (sec, day) => {
    const u = Math.max(0, Math.min(1, (sec - at) / over));
    const want = Math.round(ids.length * (u + 0.018 * Math.sin(u * 19)));
    let burst = 0;
    while (n < Math.min(ids.length, want)) fn(ids[n++], day, burst++ < 6);
  };
}
const planting = (s, v, crop) => (i, t, show) => { stock(s, 9999); if (plant(s, t, i, crop) && show) v.burstTile('plant', i, '#a8703e', 7); };
const watering = (s, v) => (i, t, show) => { if (water(s, t, i) && show) v.burstTile('water', i, '#9fdcff', 6); };
const picking = (s, v, n = 9) => (i, t, show) => { const p = s.fields[i]; if (!isRipe(p)) return; const c = CROPS[p.crop]; if (harvest(s, t, i) && show) v.burstTile('harvest', i, c.glow || '#ffd860', n); };
const all = (...fs) => (sec, k, day) => { for (const f of fs) f(sec, day); };

// ---------- pieces used in more than one run ----------
const site = (id) => SITES[id];
// A place in town going up: the camera drifts across its front while it rises.
function raising(id, s, d, extra = {}) {
  const [x, z, ry] = site(id);
  const at = (a, r, up) => [x + Math.sin(ry + a) * r, up, z + Math.cos(ry + a) * r, x, d * (extra.look || 0.29), z];
  return {
    s, farm: 'town', fov: 36, path: [at(0.62, d, d * 0.34), at(0.2, d * 0.86, d * 0.27)],
    act: (S, v) => {
      let done = false;
      return (sec) => {
        if (done || sec < 1.1) return;
        done = true;
        S.cash = 1e7; S.town.goodwill = 5000; stock(S);
        // Whatever comes before it on the plan has to be up already; it is, unless the run started here.
        for (const p of PROJECTS) { if (p.id === id) break; if (!S.town.built[p.id]) build(S, S.now, p.id); }
        if (build(S, S.now, id)) v.burstPlace('site', id, '#ffd890');
      };
    },
    ...extra,
  };
}
// Close on one crop at the south edge of its strip, seen from the lane, turning slowly round it.
function portrait(p, part, crop, { s = 7, hour = 20.4, fov = 34, turn = 0.5, r, up, look, a = -0.3, ...rest } = {}) {
  const ids = strips(p, 3)[part];
  const south = Math.max(...ids.map((i) => FIELD_POS[i].r));
  const row = ids.filter((i) => FIELD_POS[i].r === south).sort((i, j) => FIELD_POS[i].c - FIELD_POS[j].c);
  const { x, z } = FIELD_POS[row[row.length >> 1]];
  const tall = isTall(crop);
  r = r || (tall ? 6 : 2.5); up = up || (tall ? 1.5 : 0.95); look = look || (tall ? 1.7 : 0.5);
  const at = (q, k) => [x + Math.sin(q) * r * k, up, z + Math.cos(q) * r * k, x, look, z];
  return { s, hour, fov, cut: true, path: [at(a, 1.15), at(a + turn, 0.92)], act: (S) => { grown(S, ids, crop); return null; }, ...rest };
}
function adShot(i, { s = 6.5, hour = 18.6, d = 5.4, ...rest } = {}) {
  const A = HOARDINGS[i];
  const mid = A.tall - 2.35;
  const at = (a, r, up, lk = 0) => [A.x + Math.sin(A.ry + a) * r, up, A.z + Math.cos(A.ry + a) * r, A.x, mid + lk, A.z];
  const t = i % 2 ? 1 : -1;
  return { s, hour, ads: true, cut: true, fov: 44, lens: 0, path: [at(0.36 * t, d * 1.22, mid - 0.9), at(0.1 * t, d, mid - 0.25)], shade: [A.x, A.z], ...rest };
}
const roadKey = (z, up, ahead, lookUp = 1.6) => [roadX(z), up, z, roadX(z - ahead), lookUp, z - ahead];

// ---------- chapters ----------
const firstLight = {
  title: 'First light', farm: 'first', shots: [
    { s: 13, hour: [4.9, 6.5], weather: 'fair', fov: 40, path: [[6, 2.2, 34, 2, 9, -10], [3, 4.2, 28, 2, 4.4, -10]] },
    { s: 9, hour: [6.3, 6.6], weather: 'fair', cut: true, path: [[17.5, 1.5, 2.6, 12.2, 2.5, -9], [12.6, 1.8, 3.4, 11.8, 2.6, -9]] },
    { s: 8, hour: [6.6, 6.8], weather: 'fair', cut: true, fov: 34, path: [[2.9, 1.35, 2.7, 6.0, 1.15, 0.9], [3.6, 1.45, 1.4, 6.0, 1.25, 0.9]] },
    { s: 9, hour: [6.8, 7.0], weather: 'fair', cut: true, path: [[-25.6, 1.6, 3.2, -31.8, 1.9, -3.2], [-27.2, 2.2, -0.4, -31.8, 2.0, -3.2]] },
    { s: 12, hour: [7.0, 7.6], weather: 'fair', fov: 40, path: [[-26, 7, 27, -4, 1, -4], [-6, 13, 32, 3, 0, -6], [14, 11, 27, 6, 0, -8]] },
  ],
};
const firstCrop = {
  title: 'The first crop', farm: 'first', shots: [
    { s: 12, t: 9, hour: 9.2, weather: 'clear', path: [[7.2, 3.4, 16.2, 7.0, 0.2, 9.0], [2.6, 3.0, 15.0, 6.6, 0.3, 9.2]],
      act: (s, v) => all(along(rows(tiles(0).filter((i) => s.fields[i].crop)), 1.5, 9, picking(s, v, 14))) },
    { s: 14, hour: 9.6, weather: 'clear', path: [[-4, 6.2, 22, 4, 0, 11], [10, 7.6, 23.5, 12, 0, 11], [22, 5.4, 21, 14, 0, 10.6]],
      act: (s, v) => { const P = strips(0, 4); return all(...P.map((ids, k) => along(rows(ids), 0.4 + k * 1.1, 9, planting(s, v, ['wheat', 'sparkbeet', 'rattlebean', 'saltbush'][k])))); } },
    { s: 9, hour: 10.2, weather: 'clear', cut: true, path: [[17, 1.9, 19.6, 14, 0.3, 12], [11, 1.7, 19.2, 11.5, 0.4, 12]],
      act: (s, v) => all(along(rows(tiles(0)), 0.2, 8.4, watering(s, v))) },
    { s: 14, hour: [10.5, 20.5], grow: 11, weather: ['clear', 'fair'], cut: true, fov: 36, path: [[13.4, 1.0, 17.4, 10.6, 0.5, 11], [11.8, 1.25, 16.6, 10.2, 0.5, 11]] },
    { s: 11, hour: [20.5, 21.2], grow: 16, weather: 'fair', path: [[6, 1.2, 18.6, 12, 0.5, 9], [16, 1.5, 18.6, 13, 0.6, 9]] },
    { s: 12, hour: [6.3, 7.1], weather: 'fair', path: [[27, 4.8, 20, 13, 0, 11], [16, 5.6, 21.5, 10, 0, 11]],
      act: (s, v) => { for (const i of tiles(0)) if (s.fields[i].crop) s.fields[i].growth = CROPS[s.fields[i].crop].growH; return all(along(rows(tiles(0)), 1, 10, picking(s, v))); } },
  ],
};
const filling = {
  title: 'Paddock by paddock', farm: 'first', shots: [
    { s: 16, t: 60, hour: [7.4, 8.6], weather: 'clear', fov: 42, path: [[-38, 15, 16, -16, 0, -2], [-20, 20, 24, -6, 0, -6], [6, 24, 30, 6, 0, -8]],
      act: (s, v) => { const m = ['duskspud', 'embercorn', 'lantern', 'wheat', 'sherbetpea', 'fairybread', 'torchcarrot', 'sparkbeet', 'miragemelon']; const out = []; [1, 2, 3].forEach((p, a) => strips(p, 3).forEach((ids, k) => out.push(along(rows(ids), 0.5 + a * 3 + k * 1.2, 7.5, planting(s, v, m[a * 3 + k]))))); return all(...out); } },
    { s: 16, hour: [8.6, 10], weather: 'clear', fov: 42, path: [[46, 13, 8, 26, 0, -8], [40, 19, -24, 18, 0, -20], [18, 22, -52, 8, 0, -24]],
      act: (s, v) => { const m = ['matinee', 'saltbush', 'grandfinal', 'cathedral', 'gossipfern', 'embercorn', 'billabonglily', 'postcard', 'wheat', 'rattlebean', 'lantern', 'sparkbeet']; const out = []; [6, 5, 4, 0].forEach((p, a) => strips(p, 3).forEach((ids, k) => out.push(along(rows(ids), 0.3 + a * 2.6 + k, 7, planting(s, v, m[a * 3 + k]))))); return all(...out); } },
    { s: 18, hour: [10, 34.5], grow: 70, weather: ['clear', 'fair'], flat: true, fov: 42, path: [[3, 27, 36, 2, 0, -8], [-2, 24, 33, 2, 0, -8]] },
    { s: 12, hour: [16.9, 17.6], weather: 'fair', fov: 36, path: [[-17.2, 1.5, 8, -17.2, 0.9, -12], [-17.0, 1.9, -8, -17.2, 1.2, -24]], act: (s) => { fill(s, DAY_MIX, 1); return null; } },
    { s: 14, hour: [17.7, 18.5], weather: 'fair', fov: 40, path: [[-30, 5, -20, -8, 0, -8], [-14, 8, -2, 4, 0, -6], [4, 10, 18, 8, 0, -8]] },
  ],
};
const mile = {
  title: 'Advertising mile', farm: 'day', shots: [
    { s: 15, t: 1450, hour: [16.4, 16.9], weather: 'fair', ads: true, flat: true, fov: 46, path: [roadKey(-80, 2.4, 14), roadKey(-98, 2.2, 14), roadKey(-116, 2.6, 14, 2.6)] },
    adShot(0, { hour: 16.9 }), adShot(1, { hour: 17 }), adShot(2, { hour: 17.1 }), adShot(3, { hour: 17.3 }), adShot(4, { hour: 17.5 }),
    { s: 12, hour: [17.6, 18.4], weather: 'fair', ads: true, cut: true, fov: 44, path: [[roadX(-116) + 7, 7.5, -112, roadX(-140), 2.4, -140], [roadX(-122) - 3, 5.0, -120, roadX(-146), 3.2, -146]] },
    adShot(5, { hour: 18.4 }), adShot(6, { hour: 18.8 }), adShot(7, { hour: 19.3 }), adShot(8, { hour: 19.9 }), adShot(9, { hour: 20.6 }),
    { s: 12, hour: [20.8, 21.4], weather: 'clear', ads: true, fov: 42, path: [[roadX(-84) - 2, 4.2, -84, roadX(-120), 3.6, -122], [roadX(-80) + 4, 7.5, -79, roadX(-120), 3, -120]] },
  ],
};
const town = {
  title: 'A town goes up', farm: 'town', shots: [
    { s: 11, t: 200, hour: [7.0, 7.5], weather: 'fair', farm: 'town', fov: 40, path: [[-14, 7, -26, -22, 0.6, -56], [-17, 9, -38, -21, 0.6, -70]] },
    raising('stall', 8, 9, { hour: 8 }), raising('kitchen', 8, 8, { hour: 9.5 }), raising('bench', 8, 12, { hour: 11 }),
    raising('boots', 8, 14, { hour: 13 }), raising('icecream', 8, 14, { look: 0.34, hour: 14.6 }), raising('pump', 8, 19, { look: 0.33, hour: 15.6 }),
    raising('bath', 9, 17, { hour: 16.8 }), raising('hall', 9, 17, { hour: 17.8 }), raising('station', 10, 19, { hour: 18.4 }),
    { s: 16, hour: [18.6, 20.6], weather: 'fair', fov: 44, path: [[-16.6, 1.8, -32, -21, 1.8, -50], [-20, 2.0, -50, -22, 2.0, -70], [-22, 2.4, -66, -17, 2.4, -82]] },
    { s: 12, hour: [20.8, 21.3], weather: 'clear', fov: 42, path: [[4, 16, -90, -20, 0, -60], [-4, 20, -100, -20, 0, -52]] },
  ],
};
const galah = {
  title: 'The Galah, after dark', farm: 'late', shots: [
    { s: 11, t: 300, hour: [18.9, 19.6], weather: 'fair', fov: 40, path: [[8, 1.6, -13.4, -1, 2.6, -25], [2, 1.5, -14.4, -1.4, 2.6, -25]] },
    { s: 9, hour: 20.4, weather: 'fair', cut: true, fov: 34, path: [[-3.6, 1.5, -13.4, -8.6, 4.6, -21.8], [-5.0, 1.7, -14.6, -8.6, 5.0, -21.8]] },
    { s: 9, hour: 20.6, weather: 'fair', cut: true, fov: 38, path: [[-7.2, 1.5, -20.4, -1.6, 1.9, -25.6], [-4.4, 1.6, -19.6, -0.6, 1.9, -25.6]] },
    { s: 9, hour: 21, weather: 'fair', cut: true, fov: 38, path: [[-4.6, 1.3, -9.6, -0.9, 0.6, -12.9], [-3.8, 1.4, -15.4, -0.9, 0.7, -12.9]] },
    { s: 9, hour: 21.2, weather: 'fair', cut: true, fov: 38, path: [[6.6, 1.5, -13.2, 2.85, 1.4, -16.6], [5.4, 1.6, -19.0, 2.85, 1.4, -16.6]] },
    { s: 13, hour: [21.4, 22], weather: 'clear', fov: 44, path: [[-1, 3, -6, -1.4, 4, -24], [-1, 9, 2, -1.4, 7, -30]] },
  ],
};
const weather = {
  title: 'Odd weather', farm: 'day', shots: [
    { s: 14, t: 400, hour: 15.4, weather: ['fair', 'storm'], fov: 40, path: [[-28, 2.6, 21, 2, 3.4, -14], [-18, 2.4, 22, 4, 3.4, -14]] },
    { s: 9, hour: 15.8, weather: 'storm', cut: true, fov: 38, path: [[-26.2, 1.8, 2.4, -31.8, 2.2, -3.2], [-27.4, 2.0, 1.0, -31.8, 2.2, -3.2]] },
    { s: 11, hour: 11, weather: 'rain', fov: 38, path: [[17.6, 1.5, 3.4, 11.8, 2.6, -9], [12.4, 1.7, 4.4, 11.6, 2.6, -9]] },
    { s: 9, hour: 11.4, weather: 'rain', cut: true, fov: 36, path: [[5.4, 1.0, -5.0, 1, 0.1, -8.6], [4.2, 1.1, -4.4, 0.6, 0.1, -8.6]] },
    { s: 10, hour: 14, weather: 'frogs', fov: 38, path: [[-6.8, 1.5, -17.4, -1.4, 2.2, -25.4], [-3.4, 1.6, -16.4, -0.8, 2.2, -25.4]] },
    { s: 11, hour: 9.4, weather: 'fluff', fov: 40, path: [[-17.6, 3.0, -30, -21.5, 1.6, -56], [-19.0, 3.0, -40, -22.5, 1.8, -66]] },
    { s: 10, hour: 7.4, weather: 'toast', fov: 40, path: [[-14, 4, 25, 2, 1.6, -4], [-2, 4.6, 27, 4, 1.6, -6]] },
    { s: 10, hour: 17.2, weather: 'encore', fov: 44, path: [[-6, 3.4, 30, 0, 7, -10], [4, 3.6, 31, 2, 7, -10]] },
    { s: 10, hour: 16, weather: 'floss', fov: 42, path: [[30, 3, 22, 8, 5, -6], [20, 3.4, 24, 6, 5, -6]] },
    { s: 12, hour: 22, weather: 'stars', fov: 46, path: [[4, 2, 26, 2, 12, -14], [0, 2.2, 27, 0, 13, -14]] },
    { s: 16, hour: [20.8, 22.4], weather: 'aurora', fov: 48, path: [[-10, 1.8, 24, 2, 11, -14], [2, 2.4, 27, 2, 10, -14], [14, 3.4, 26, 4, 8, -12]] },
  ],
};
const crops = {
  title: 'Things that glow', farm: 'late', shots: [
    { s: 12, t: 500, hour: [17.6, 18.4], weather: 'fair', fov: 40, path: [[-18.6, 1.6, 19.4, -14, 0.6, 8], [-10, 1.8, 20.4, -12, 0.6, 8]] },
    portrait(0, 0, 'lantern', { hour: 18.4 }), portrait(1, 0, 'discogourd', { hour: 18.4 }), portrait(1, 2, 'cometgourd', { hour: 18.5 }),
    portrait(3, 2, 'nightcap', { hour: 18.5 }), portrait(6, 2, 'littlesun', { hour: 18.4, up: 1.5, look: 1.0, r: 4 }), portrait(2, 2, 'sparkbeet', { hour: 18.8 }),
    portrait(5, 0, 'chandelier', { hour: 18.7 }), portrait(1, 0, 'torchcarrot', { hour: 19 }), portrait(0, 2, 'lighthouse', { hour: 18.8, r: 3.4 }),
    portrait(5, 1, 'moonbasil', { hour: 19.4 }), portrait(1, 1, 'milkyway', { hour: 20 }), portrait(0, 1, 'aurora', { hour: 20.6 }),
    { s: 16, hour: [21, 22], weather: 'clear', fov: 42, act: (s) => { fill(s, GLOW_MIX); return null; }, path: [[-30, 6, 18, -8, 0, 0], [-8, 9, 25, 2, 0, -4], [18, 12, 27, 8, 0, -8]] },
  ],
};
const creek = {
  title: 'Long Drink Creek', farm: 'late', shots: [
    { s: 14, t: 600, place: 'creek', abs: true, hour: [7.0, 7.8], weather: 'fair', fov: 40, path: [[7, 4.6, 14.6, 0.6, 1.2, -4], [-1, 5.4, 14.8, 0.4, 1.0, -5]] },
    { s: 10, place: 'creek', abs: true, cut: true, hour: 8.4, weather: 'fair', fov: 36, path: [[-3.2, 2.0, 9.4, 3.4, 0.8, 1.6], [-0.6, 1.9, 7.6, 3.6, 0.8, 1.2]] },
    { s: 10, place: 'creek', abs: true, cut: true, hour: 9, weather: 'fair', fov: 38, path: [[2.8, 2.4, 1.0, -4.8, 0.7, -6.4], [1.2, 2.2, -1.0, -5.2, 0.8, -7.0]] },
    { s: 11, place: 'creek', abs: true, cut: true, hour: 16.8, weather: 'fair', fov: 40, path: [[1.6, 2.4, -3.0, -3.6, 2.6, -14.6], [0.2, 2.8, -6.0, -3.8, 2.8, -15.0]] },
    { s: 13, place: 'creek', abs: true, hour: [18.6, 20.4], weather: 'clear', fov: 40, path: [[5.8, 3.2, 12, 0, 1.2, -4], [0.8, 3.4, 11.4, -1, 1.4, -6]] },
    { s: 11, place: 'creek', abs: true, cut: true, hour: 21, weather: 'clear', fov: 36, path: [[-3.8, 1.6, 6.6, 1.8, 0.8, -1], [-2.0, 1.7, 5.2, 1.6, 0.8, -2]] },
  ],
};
const mine = {
  title: 'The Second Thought Mine', farm: 'late', shots: [
    { s: 13, place: 'mine', abs: true, hour: 12, weather: 'clear', fov: 42, path: [[3.4, 4.6, 11.8, 0, 2.6, -5], [-1.4, 4.0, 9.6, 0, 2.6, -5.4]] },
    { s: 10, place: 'mine', abs: true, cut: true, hour: 12, weather: 'clear', fov: 38, path: [[-2.8, 3.4, 3.0, -0.4, 1.8, -7.2], [1.0, 3.0, 1.6, 0.4, 1.7, -7.2]] },
    { s: 10, place: 'mine', abs: true, cut: true, hour: 12, weather: 'clear', fov: 40, path: [[2.6, 2.6, 4.2, -6.6, 2.0, -3.4], [0.2, 2.4, 2.0, -6.8, 2.1, -3.6]] },
    { s: 11, place: 'mine', abs: true, cut: true, hour: 12, weather: 'clear', fov: 40, path: [[-1.2, 2.6, 7.6, 7.4, 1.6, 2.4], [1.6, 2.2, 6.6, 7.6, 1.6, 2.6]] },
    { s: 11, place: 'mine', abs: true, cut: true, hour: 12, weather: 'clear', fov: 50, path: [[0.8, 1.4, 5.6, 0.2, 5.6, -5], [-0.6, 1.6, 3.6, 0, 6.6, -5]] },
  ],
};
const lake = {
  title: 'Lake Perhaps', farm: 'late', shots: [
    { s: 14, place: 'lake', abs: true, hour: [17.6, 18.6], weather: 'fair', fov: 42, path: [[7, 3.8, 13.6, 0.4, 2.0, -6], [-1, 4.2, 13.8, 0.6, 2.0, -7]] },
    { s: 10, place: 'lake', abs: true, cut: true, hour: 18.6, weather: 'fair', fov: 38, path: [[1.4, 1.8, 2.4, -7.6, 1.8, -6.4], [-1.4, 1.7, 0.6, -7.8, 1.9, -6.6]] },
    { s: 10, place: 'lake', abs: true, cut: true, hour: 18.9, weather: 'fair', fov: 38, path: [[3.0, 2.4, 6.0, 9.4, 1.4, -5.6], [5.6, 2.2, 4.6, 9.8, 1.4, -5.8]] },
    { s: 12, place: 'lake', abs: true, hour: [19.4, 20.6], weather: 'clear', fov: 42, path: [[-4.6, 1.5, 2.2, 1.2, 5.0, -21], [-2.6, 1.6, 0.6, 1.4, 5.2, -21]] },
    { s: 14, place: 'lake', abs: true, hour: 21.6, weather: 'aurora', fov: 48, path: [[3.6, 2.2, 12.6, 0.6, 7.2, -14], [-1.4, 2.6, 12.0, 0.2, 7.4, -14]] },
  ],
};
const forest = {
  title: 'Where things don’t stop', farm: 'late', shots: [
    { s: 12, t: 700, hour: [8.2, 8.7], weather: 'fair', fov: 42, path: [[31, 2.0, -7, 40, 3.2, -2.6], [35, 1.9, -4, 44, 3.6, -2.5]] },
    { s: 16, hour: [8.8, 9.6], weather: 'fair', walk: true, fov: 50, path: [[40.5, 1.6, -2.5, 47, 3.0, -2.6], [46, 1.6, -2.4, 53, 3.4, -2.0], [52, 1.7, -2.5, 60, 3.8, -3]] },
    { s: 11, hour: [17.9, 18.3], weather: 'fair', fov: 48, path: [[44.6, 1.3, -2.4, 50, 5.2, -7], [46.4, 1.3, -2.4, 52, 5.6, 1]] },
    { s: 14, hour: [18.3, 19.0], weather: 'fair', fov: 42, path: [[30, 8, -22, 51, 2, 0], [27, 10, -6, 51, 2, 0], [32, 11, 14, 51, 2, 0]] },
  ],
};
// The show ground is only up in the week of the Show, so this goes to that Saturday's eve.
const SHOW_T = (nextShow(START + 800 * HOUR).at - START) / HOUR - 40;
const show = {
  title: 'Somebody’s in town', farm: 'late', shots: [
    { s: 9, t: 800, hour: [8.6, 9], weather: 'fair', fov: 42, path: [[-15.4, 2.0, -40.2, -8.4, 1.7, -43.4], [-16, 1.9, -43.6, -8.4, 1.7, -43.4]], act: guest('circus') },
    { s: 9, hour: [9.2, 9.6], weather: 'fair', fov: 42, path: [[-16, 1.9, -46.6, -8.4, 1.7, -43.4], [-15.4, 2.0, -42.4, -8.4, 1.7, -43.4]], act: guest('ferdie') },
    { s: 9, hour: [10, 10.5], weather: 'fair', fov: 42, path: [[-15.4, 2.0, -40.2, -8.4, 2.0, -43.4], [-16, 1.9, -43.6, -8.4, 2.0, -43.4]], act: guest('band') },
    { s: 14, t: SHOW_T, hour: [16.8, 17.6], weather: 'fair', fov: 44, path: [[-31, 2.2, -24, -43, 3.2, -42], [-38, 2.0, -23, -43.4, 3.4, -42]] },
    { s: 13, hour: [18.4, 19.2], weather: 'fair', fov: 42, path: [[-46, 1.8, -27, -43, 3.6, -42], [-41, 1.9, -28, -43, 3.6, -42]] },
  ],
};
function guest(id) { return (s) => { const W = s.town.wk; W.on = true; W.guests = [{ id, at: s.clock, met: false, done: false }]; return null; }; }
const harvestHome = {
  title: 'Bringing it in', farm: 'day', shots: [
    { s: 15, t: 900, hour: [16.4, 17.2], weather: 'fair', fov: 42, path: [[34, 9, 24, 14, 0, 8], [12, 12, 30, 4, 0, 4], [-14, 9, 28, -8, 0, 6]],
      act: (s, v) => all(along(rows(tiles(0)), 0.5, 9, picking(s, v, 7)), along(rows(tiles(1)), 6.5, 8, picking(s, v, 7))) },
    { s: 15, hour: [17.3, 18.2], weather: 'fair', fov: 42, path: [[-40, 12, 2, -20, 0, -8], [-34, 16, -26, -10, 0, -16], [-10, 18, -46, 6, 0, -26]],
      act: (s, v) => all(along(rows(tiles(3)), 0.3, 6, picking(s, v, 7)), along(rows(tiles(2)), 4, 6, picking(s, v, 7)), along(rows(tiles(4)), 7.5, 3.5, picking(s, v, 7)), along(rows(tiles(5)), 9, 6, picking(s, v, 7))) },
    { s: 18, hour: [18.3, 19.4], weather: 'fair', fov: 42, path: [[44, 10, -20, 26, 0, -10], [38, 16, 10, 12, 0, -6], [8, 26, 38, 2, 0, -8]],
      act: (s, v) => all(along(rows(tiles(6)), 0.3, 7, picking(s, v, 7)), ...[0, 1, 2, 3].map((p, a) => along(rows(tiles(p)), 8 + a * 0.7, 6.5, planting(s, v, ['lantern', 'sparkbeet', 'aurora', 'duskspud'][a])))) },
  ],
};
const goodnight = {
  title: 'Goodnight', farm: 'late', shots: [
    { s: 14, t: 1000, hour: [18.2, 19.4], weather: 'fair', fov: 38, act: (s) => { fill(s, GLOW_MIX); return null; }, path: [[4.6, 1.5, 4.6, 11.6, 2.2, -8.4], [8.4, 1.7, 3.6, 12, 2.4, -8.8]] },
    { s: 12, hour: 19.1, weather: 'fair', fov: 36, path: [[2.6, 1.3, 1.4, 6.05, 1.2, 1.2], [3.4, 1.35, 3.4, 6.05, 1.1, 1.3]] },
    { s: 26, hour: [20.8, 22.6], weather: 'clear', fov: 44, path: [[3, 4, 22, 2, 1, -6], [3, 18, 36, 2, 0, -8], [3, 30, 52, 2, 16, -40]] },
  ],
};

// A slow walk through the whole place, on foot, as the sun goes down.
const strollWest = {
  title: 'Down the lane', farm: 'day', shots: [
    { s: 20, t: 1100, hour: [16.0, 16.4], weather: 'fair', walk: true, flat: true, fov: 48, path: [[-4.6, 1.62, 17.6, -4.6, 1.4, 8], [-4.6, 1.62, 10, -5.4, 1.3, 1], [-4.6, 1.62, 3, -4.6, 1.5, -8]] },
    { s: 18, hour: [16.5, 16.9], weather: 'fair', walk: true, flat: true, fov: 48, path: [[-17.1, 1.62, 4, -20, 0.9, -4], [-17.1, 1.62, -4, -15, 1.0, -12], [-17.1, 1.62, -12, -17, 1.6, -24]] },
    { s: 14, hour: [17.0, 17.2], weather: 'fair', walk: true, fov: 46, path: [[-24, 1.6, 4.6, -31, 1.8, -2], [-28, 1.6, 2.4, -31.8, 1.9, -3.4]] },
  ],
};
const strollHouse = {
  title: 'Round the garden', farm: 'day', shots: [
    { s: 16, hour: [17.2, 17.5], weather: 'fair', walk: true, fov: 48, path: [[-3.6, 1.62, -2.75, 6, 1.6, -4], [3, 1.62, -2.75, 10.5, 2.0, -8], [7.4, 1.62, -2.9, 11.8, 2.4, -9]] },
    { s: 12, hour: 17.6, weather: 'fair', walk: true, cut: true, fov: 40, path: [[4.8, 1.4, -4.2, 0.8, 0.4, -8.4], [2.2, 1.45, -4.8, -0.4, 0.5, -8.8]] },
    { s: 12, hour: 17.8, weather: 'fair', walk: true, fov: 40, path: [[2.8, 1.45, 3.2, 6.05, 1.1, 1.3], [3.8, 1.45, 1.0, 6.05, 1.2, 1.1]] },
  ],
};
const strollTown = {
  title: 'Into town', farm: 'day', shots: [
    { s: 14, hour: [18.0, 18.3], weather: 'fair', walk: true, flat: true, fov: 48, path: [[-3.0, 1.62, -11, -1.6, 2.2, -24], [-1.4, 1.62, -17.4, -1.4, 2.4, -26]] },
    { s: 26, hour: [18.4, 19.6], weather: 'fair', walk: true, flat: true, fov: 50, path: [[-15.2, 1.62, -36, -19, 1.7, -46], [-18, 1.62, -46, -22, 1.9, -58], [-20.4, 1.62, -56, -24, 2.2, -68], [-22, 1.62, -66, -17, 2.4, -82]] },
    { s: 14, hour: [19.8, 20.2], weather: 'clear', walk: true, fov: 46, path: [[-20.6, 1.62, -66, -9.5, 1.4, -70], [-18.6, 1.62, -71, -9.5, 1.4, -70]] },
  ],
};
const strollForest = {
  title: 'Past the gate', farm: 'late', shots: [
    { s: 16, t: 1200, hour: [18.2, 18.5], weather: 'fair', walk: true, flat: true, fov: 50, path: [[33, 1.62, -4.6, 41, 2.8, -2.8], [40.4, 1.62, -2.6, 48, 3.6, -2.5]] },
    { s: 26, hour: [18.6, 19.4], weather: 'fair', walk: true, flat: true, fov: 52, path: [[42, 1.62, -2.5, 49, 4.4, -4], [48, 1.62, -2.5, 54, 4.4, 1], [54, 1.62, -2.5, 60, 5.4, -4]] },
  ],
};
// The night shift: the glow, close and wide, from dusk to first light.
const nightWide = {
  title: 'The glow comes up', farm: 'late', shots: [
    { s: 20, t: 1300, hour: [17.8, 20.8], weather: 'fair', flat: true, fov: 42, act: (s) => { fill(s, GLOW_MIX); return null; }, path: [[-30, 14, 26, -4, 0, -4], [-22, 13, 30, -2, 0, -4]] },
    { s: 12, hour: 21, weather: 'clear', cut: true, fov: 38, path: [[-26.0, 1.7, 1.8, -31.8, 2.0, -3.2], [-28, 1.9, 0.6, -31.8, 2.1, -3.2]] },
  ],
};
const dawn = {
  title: 'Before anyone’s up', farm: 'late', shots: [
    { s: 14, t: 1400, hour: [3.8, 4.6], weather: 'aurora', fov: 46, path: [[-20, 2, 24, 0, 9, -14], [-8, 2.4, 27, 2, 8, -14]] },
    { s: 22, hour: [4.6, 7.2], weather: 'fair', flat: true, fov: 42, path: [[10, 8, 32, 2, 3, -10], [2, 11, 34, 2, 2, -10]] },
  ],
};
const mainStreet = {
  title: 'Main Street', farm: 'day', shots: [
    { s: 14, t: 1500, hour: [16.4, 16.8], weather: 'fair', flat: true, fov: 46, path: [roadKey(-24, 1.7, 13), roadKey(-44, 1.8, 13), roadKey(-60, 1.8, 13)] },
    { s: 12, hour: [16.9, 17.2], weather: 'fair', flat: true, fov: 46, path: [roadKey(-60, 1.8, 13), roadKey(-84, 1.8, 13)] },
  ],
};

export const STYLES = {
  year: { chapters: [firstLight, firstCrop, filling, town, mile, weather, galah, crops, creek, mine, lake, show, forest, harvestHome, goodnight] },
  stroll: { chapters: [strollWest, strollHouse, strollTown, strollForest] },
  night: { chapters: [nightWide, crops, forest, galah, dawn] },
  road: { chapters: [mainStreet, mile, show] },
};
