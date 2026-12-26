// Glowstead playing itself, for Will's TV channel (watch.html, reached by ?watch=1 on the usual page).
//   &style=year | stroll | night | road     which run (a different one each time without it)
//   &chapter=2    start at that chapter     &tv=1  inside the channel: keys and taps do nothing here
// It talks to the page around it with postMessage: ready, chapter, ended, failed; and minds play and pause.
// The runs are in watch-shots.js, the farms they're played on in watch-farm.js. Nothing is saved.
import { createScene } from './scene3d.js';
import { heightAt } from './world/ground.js';
import { WEATHER, PARAMS } from './weather.js';
import { FARMS, STYLES } from './watch-shots.js';
import { createHoardings } from './watch-ads.js';
import { START, HOUR, simulate } from './watch-farm.js';

const Q = new URLSearchParams(location.search);
const TV = Q.get('tv') === '1';
const $ = (id) => document.getElementById(id);
const HOMES = new Set(['https://woeman.github.io', location.origin]);
const OUTER = (() => {
  if (window.parent === window) return location.origin;
  if (location.ancestorOrigins && location.ancestorOrigins.length) return location.ancestorOrigins[0];
  try { return new URL(document.referrer).origin; } catch { return ''; }
})();
function tell(msg) {
  const m = { app: 'watch', game: 'glowstead', ...msg };
  // Straight to the page we're in, when the browser says which that is; otherwise to either.
  for (const o of HOMES.has(OUTER) ? [OUTER] : HOMES) { try { window.parent.postMessage(m, o); } catch { /* not that page */ } }
}
const ids = Object.keys(STYLES);
const style = STYLES[Q.get('style')] ? Q.get('style') : ids[Math.floor(Math.random() * ids.length)];
const run = STYLES[style];
const lengthOf = (c) => c.shots.reduce((n, s) => n + s.s, 0);
const first = Math.max(0, Math.min(run.chapters.length - 1, (parseInt(Q.get('chapter'), 10) || 1) - 1));

let paused = false;
window.addEventListener('message', (e) => {
  if (!HOMES.has(e.origin) || !e.data || e.data.app !== 'watch' || !e.data.do) return;
  if (e.data.do === 'pause') paused = true;
  if (e.data.do === 'play') paused = false;
});
// Outside the channel, any key, tap or stick hands the farm back.
const leave = () => { location.href = 'index.html'; };
if (!TV) {
  addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) leave(); });
  addEventListener('pointerdown', leave);
}
const stick = () => { if (!TV && navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && g.buttons.some((b) => b.pressed)) leave(); };

let scene;
try { scene = createScene($('scene')); } catch (err) { tell({ event: 'failed', reason: '3D would not start on this computer' }); throw err; }
addEventListener('error', (e) => { if (!live) tell({ event: 'failed', reason: String(e.message).slice(0, 120) }); });
const film = scene.film;
const cam = film.camera;
film.free();
scene.controls.minPolarAngle = 0.02;
scene.controls.maxPolarAngle = Math.PI - 0.03;
scene.controls.minDistance = 0.05;
scene.controls.maxDistance = 900;
let sized = '';
function size() { const k = `${innerWidth}x${innerHeight}`; if (k !== sized && innerWidth && innerHeight) { sized = k; scene.resize(innerWidth, innerHeight); film.free(); } }
size();
addEventListener('resize', size);

// A sky that can change while you watch: the scene is told to use this one, and its numbers are moved.
WEATHER.mix = { name: 'mix', chance: 0 };
function sky(w, k) {
  if (!Array.isArray(w)) { scene.setWeather(w || 'clear'); return; }
  const a = WEATHER[w[0]];
  const b = WEATHER[w[1]];
  const e = k * k * (3 - 2 * k);
  for (const p of PARAMS) WEATHER.mix[p] = a[p] + (b[p] - a[p]) * e;
  scene.setWeather('mix');
}

// ---------- the camera ----------
// A path is a list of [x, up, z, look x, look up, look z]; heights are above the ground unless the shot
// says abs. It runs through them on a smooth curve, starting and stopping gently.
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function pointOn(path, k, abs) {
  const n = path.length - 1;
  const u = Math.max(0, Math.min(n, k * n));
  const i = Math.min(n - 1, Math.floor(u));
  const at = (j) => path[Math.max(0, Math.min(n, j))];
  const o = [];
  for (let c = 0; c < 6; c++) o.push(n < 1 ? path[0][c] : cr(at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c], u - i));
  if (!abs) { o[1] += heightAt(o[0], o[2]); o[4] += heightAt(o[3], o[5]); }
  return o;
}
const lerp = (a, b, k) => a + (b - a) * k;
const span = (v, k) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v);
function aim(shot, k, sec) {
  const e = shot.flat ? k : lerp(k, k * k * (3 - 2 * k), 0.55);
  const p = pointOn(shot.path, e, shot.abs);
  // Held, not bolted: the least bit of drift, more on foot.
  const w = shot.walk ? 1 : 0.35;
  const hx = (Math.sin(sec * 0.61) + Math.sin(sec * 1.07 + 2)) * 0.018 * w;
  const hy = (Math.sin(sec * 0.83 + 1) + Math.sin(sec * 1.31)) * 0.014 * w + (shot.walk ? Math.abs(Math.sin(sec * 3.1)) * 0.028 : 0);
  cam.position.set(p[0] + hx, p[1] + hy, p[2]);
  const wide = innerWidth / innerHeight;
  // A phone held upright sees less to the sides, so it opens the lens and steps back.
  const fov = span(shot.fov || 38, e) * (wide < 0.9 ? 1.45 : wide < 1.5 ? 1.12 : 1);
  cam.fov = Math.min(74, fov);
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[9] = shot.lens === undefined ? 0.1 : shot.lens;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  scene.controls.target.set(p[3] + hx * 0.6, p[4] + hy * 0.6, p[5]);
}

// ---------- running order ----------
const farms = {};
const farm = (name) => { if (!farms[name]) { farms[name] = FARMS[name](); farms[name].clock = START; } return farms[name]; };
let ads = null;
let ci = first;
let si = -1;
let shot = null;
let state = null;
let act = null;
let sec = 0; // into this shot
let settle = 0; // pictures drawn since the cut, before the veil lifts
let busy = true;
let live = false;
let over = false;
let film0 = 0; // seconds of film so far, for the sway
let simmed = 0;

const veil = (on, quick) => { $('veil').style.transitionDuration = quick ? '0s' : ''; $('veil').classList.toggle('on', on); };
function caption(text) { const c = $('cap'); if (text) { c.textContent = text; c.classList.add('on'); clearTimeout(caption.t); caption.t = setTimeout(() => c.classList.remove('on'), 4600); } }
async function go(chapter, index) {
  busy = true;
  const C = run.chapters[chapter];
  const next = C.shots[index];
  if (index === 0 && live) tell({ event: 'chapter', title: C.title, chapter: chapter + 1 });
  const where = next.place || null;
  try {
    state = farm(next.farm || C.farm);
    if (where && scene.place() !== where) {
      $('card').style.backgroundImage = `url(art/areas/${where}.jpg)`;
      $('card').classList.add('on');
      await scene.visit(where, state);
      await new Promise((r) => setTimeout(r, live ? 900 : 200));
    } else if (!where && scene.place()) scene.leave();
  } catch (err) { console.warn('watch: skipping', C.title, err); si = index; busy = false; advance(true); return; }
  film.free();
  if (next.ads && !ads) ads = createHoardings(film.scene);
  if (ads) ads.root.visible = !!next.ads;
  ci = chapter; si = index; shot = next; sec = 0; settle = 0;
  if (next.t) state.clock = START + next.t * HOUR;
  state.lastSim = Math.min(state.lastSim, state.clock);
  act = next.act ? next.act(state, scene) : null;
  const m = pointOn(shot.path, 0.5, shot.abs);
  if (!where) film.shadowAt(...(shot.shade || [lerp(m[0], m[3], 0.75), lerp(m[2], m[5], 0.75)]));
  if (index === 0 || next.cap) caption(next.cap || C.title);
  busy = false;
}
function advance(skip) {
  const C = run.chapters[ci];
  if (si + 1 < C.shots.length && !skip) { go(ci, si + 1); return; }
  if (ci + 1 < run.chapters.length) { go(ci + 1, 0); return; }
  over = true;
  tell({ event: 'ended' });
}

let last = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000));
  last = ms;
  stick();
  if (!shot || busy) return;
  if (!over && !paused && settle > 3) { sec += dt; film0 += dt; }
  const k = Math.min(1, sec / shot.s);
  // The clock on the wall and the farm's own time can run at different speeds: hours for the light,
  // grow for how many farm hours go by in the shot.
  const hour = ((span(shot.hour, k) % 24) + 24) % 24;
  const day = state.clock + (shot.grow || (Array.isArray(shot.hour) ? Math.max(0, shot.hour[1] - shot.hour[0]) : 0)) * k * HOUR;
  state.now = day;
  if (shot.grow && !paused && Math.abs(sec - simmed) > 0.12) { simmed = sec; simulate(state, day); }
  sky(shot.weather, k);
  if (act && !paused && settle > 3) act(sec, k, day);
  aim(shot, k, film0);
  const night = Math.max(0, Math.min(1, hour < 12 ? (6.6 - hour) / 1.6 : (hour - 17.6) / 1.8));
  if (ads && ads.root.visible) ads.night(night);
  scene.render({ time: 40000 + film0 * 1000, hour, state, now: day, selected: -1, fieldSel: state.sel || null, wakeAt: 0, showcase: false, full: settle > 30 });
  settle++;
  if (settle === 4) {
    $('card').classList.remove('on');
    veil(false);
    if (!live) { live = true; tell({ event: 'ready', style, seconds: Math.round(run.chapters.slice(first).reduce((n, c) => n + lengthOf(c), 0)) }); tell({ event: 'chapter', title: run.chapters[ci].title, chapter: ci + 1 }); }
  }
  // Out through the dark between places; a plain cut inside a sequence.
  const after = run.chapters[ci].shots[si + 1];
  const fades = !after || !after.cut;
  if (fades && !over && sec > shot.s - 0.6 && (after || ci + 1 < run.chapters.length)) veil(true);
  if (!over && sec >= shot.s) { if (shot.end) shot.end(state, scene); state.sel = null; if (shot.grow) simulate(state, day); state.clock = day; simmed = 0; advance(); }
}
go(first, 0);
requestAnimationFrame(frame);

// For the tests: jump to a moment of a shot, playing whatever happens up to it.
window.__watch = {
  style, chapters: run.chapters.map((c) => [c.title, c.shots.length, lengthOf(c)]), memory: film.memory,
  at: () => ({ chapter: ci + 1, shot: si + 1, sec: +sec.toFixed(1), over }),
  async jump(c, i, k = 0.5) { over = false; await go(c - 1, i - 1); settle = 10; veil(false, true); $('card').classList.remove('on'); $('cap').classList.remove('on'); const S = shot.s * k; for (let s = 0; s < S; s += 0.25) { state.now = state.clock + (shot.grow || 0) * (s / shot.s) * HOUR; if (shot.grow) simulate(state, state.now); if (act) act(s, s / shot.s, state.now); } sec = S; paused = true; },
  play() { paused = false; },
};
