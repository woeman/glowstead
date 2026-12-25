// Start-up, input, the main loop and all the on-screen panels.
import { CROPS, CROP_ORDER } from './crops.js';
import { CROP_CARDS, cardFor } from './crop-cards.js';
import {
  HOUR, FUEL_MAX_H, now, newState, simulate, plant, water, harvest, refuel,
  isRipe, isDormant, hoursLeft, growRate, loadLocal, saveLocal, clearLocal, serialise, parseSave,
  formatDuration, answer, startFocus, finishFocus, focusLeftMin, studyDays, dayKey,
  XP_RIGHT, XP_TRY, GRANT_RIGHT, GRANT_TRY, GRANT_FOCUS_PER_MIN,
  SEASONS, seasonOf, weekIndex, fairOpen, nextFair, ANIMALS, INSURE_PREMIUM, INSURE_PAYOUT, TRACTOR_PRICE,
  soilWord, neighbours, yieldOf, list, loanRate, INCOME, COSTS, FIELD_POS, FIELDS, PADDOCKS, SPLITS,
  tilesOf, fieldOf, plantMany, waterMany, harvestMany, clearMany, splitPaddock,
} from './state.js';
import { spanOf, tileAtSquare, fieldBox, GRID } from './farmland.js';
import { LANES, LANE_W } from './world/lanes.js';
import {
  good, sell, quote, demand, sellAllAtStall, stallValue, seedPrice, inShop, buySeeds, RECIPES, canCook, cook,
  animalCount, buyAnimal, offers, acceptContract, deliver, insure, buyTractor, repay, contractPay, PRIZES, rivals, enterFair,
  miseWants, miseRoom, supplyMise, MISE_PREMIUM, netWorth, totalXP, profile, gazette, outlook, glut, plantedShare,
  books, cashDays, balance, WHENS, THENS, MAX_RULES, ruleCode, checkRule, addRule, runRules,
  challengeFor, challengeDone, tryChallenge, querySQL, runQuery, QUERY_AGGS, QUERY_KINDS, CHALLENGE_XP,
} from './economy.js';
import { loadBank, decks, nextQuestion } from './study.js';
import { shedDecks } from './shed-quiz.js';
import { isOpen as lessonOpen } from './lesson.js';
import { LESSONS, lessonById, topicFor } from './lessons.js';
import { createScene } from './scene3d.js';
import { randomBulletin } from './gags.js';
import { musicOn, toggleMusic } from './music.js';
import { sfx, sfxOn, toggleSfx } from './sfx.js';
import { createTownUI } from './town-ui.js';
import { createWorksUI } from './works-ui.js';
import { createAreasUI } from './areas-ui.js';
import { glow, dollars, level, running } from './works.js';
import { hourly } from './idle.js';
import { radioFor } from './story.js';
import { known, furtherKnown } from './almanac.js';
import { cropArt, cropInfo, famList } from './crop-art.js';
import {
  fillBoard, starterPatch, nextProject, shortOf, handBrings, townStudyLeft, HAND_EVERY, TOWN_STUDY_DAY, FOCUS_PER_ANSWER,
} from './town.js';
import { weatherAt, WEATHER } from './weather.js';
import { ODD } from './weeks/odd.js';
import { renderPaper, editionDay, PAPERS, wirePost } from './paper.js';
import { farmNews } from './paper-farm.js';
import { PHONE } from './world/quality.js';

const $ = (id) => document.getElementById(id);
// Some browsers (private windows, embedded previews) block storage; fall back to memory.
const store = (() => {
  try {
    const ls = window.localStorage;
    ls.setItem('glowstead-test', '1');
    ls.removeItem('glowstead-test');
    return ls;
  } catch (e) {
    const mem = {};
    return { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  }
})();

// ---------- state ----------
let state = loadLocal(store);
let isNew = false;
if (!state) {
  state = newState(Date.now());
  // Whoever was here last left a corner ripe, so there's something to pick in the first minute.
  starterPatch(state, now(state));
  isNew = true;
}
fillBoard(state, now(state));

const canvas = $('scene');
// The start-up screen's meter (index.html) follows the real steps; a breath first so it can show.
const bootStep = (part, text) => { if (window.glowBoot) window.glowBoot(part, text); };
bootStep(0.45, 'Raising the ranges');
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
// If this browser can't start 3D at all (no WebGL, or the graphics driver refuses), the farm still
// runs: a stand-in with no picture keeps the HUD, the bottom bar, the Farm office and study working.
let no3D = false;
let scene;
try {
  scene = createScene(canvas);
} catch (err) {
  console.error('Glowstead: 3D would not start', err);
  no3D = true;
  scene = flatScene();
}
bootStep(0.8, 'Waking Mabel');
function flatScene() {
  let camMode = 'fixed';
  let dragMode = 'move';
  let forced = null;
  const nothing = () => {};
  let place = null;
  return {
    setDragMode: (m) => { dragMode = m; }, dragMode: () => dragMode, goHome: nothing,
    resize: nothing, render: nothing, pick: () => null,
    weather: () => weatherAt(Date.now(), forced),
    busy: () => false,
    setCam: nothing, nextCam: nothing, camIndex: () => 0, camCount: 1, camName: () => 'NO PICTURE',
    camMode: () => camMode, setCamMode: (m) => { camMode = m; },
    focusOn: nothing, zoomAt: nothing, unfocus: nothing,
    project: () => ({ x: 0, y: 0, on: false, d: 0 }),
    burst: nothing, burstTile: nothing, burstAt: nothing, burstPlace: nothing, placeAt: () => null, camNamed: () => -1,
    visit: async (id) => { place = id; return true; }, leave: () => { place = null; }, place: () => place, burstThere: nothing,
    setWeather: (kind) => { forced = kind || null; },
  };
}
// The start-up screen goes once the first picture is drawn (see frame). Safe to call more than once.
let bootGone = false;
function hideBoot() {
  if (bootGone) return;
  bootGone = true;
  clearTimeout(window.glowBootSlow);
  clearInterval(window.glowBootTurn);
  $('boot').classList.add('done');
  setTimeout(() => { $('boot').hidden = true; }, 700);
}
let selected = -1;
let wakeAt = 0;
let verandah = null; // { start, fromHour }
let deferredInstall = null;

function save() {
  state.lastVisit = now(state);
  saveLocal(store, state);
  // The study profile, for Margin's profile page to read (same website, same phone). Nothing leaves the phone.
  try { store.setItem('glowstead-profile', JSON.stringify(profile(state, state.lastVisit))); } catch (e) { /* fine */ }
}

// Bring the farm up to now, machines and all, then run the shed computer's rules.
function tick() {
  const t = now(state);
  const r = simulate(state, t);
  r.rules = runRules(state, t);
  return r;
}

// ---------- layout ----------
// Phones fire bursts of resize events (the browser's bars, the keyboard, turning the phone). Each
// real resize rebuilds the finishing pass's buffers, so skip any that don't change the size.
let sized = '';
let resizeTimer = 0;
function resizeNow() {
  const key = `${window.innerWidth}x${window.innerHeight}`;
  if (key === sized) return;
  sized = key;
  scene.resize(window.innerWidth, window.innerHeight);
}
function resize() {
  // At most once per frame, so a burst of events costs one rebuild and the picture never stretches.
  if (!sized) { resizeNow(); return; }
  if (resizeTimer) return;
  resizeTimer = requestAnimationFrame(() => { resizeTimer = 0; resizeNow(); });
}
// If the phone runs short of graphics memory it can drop the 3D picture. The farm is saved after
// every action, so quietly reload once rather than leave a broken screen.
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  try {
    const last = +sessionStorage.getItem('glowstead-reloaded') || 0;
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem('glowstead-reloaded', String(Date.now()));
  } catch { /* private mode */ }
  setTimeout(() => location.reload(), 300);
});

// ---------- input: drag to look around (handled by the 3D camera), tap to act ----------
let down = null;
let lastEmptyTap = null;
canvas.addEventListener('pointermove', (e) => { if (picking) pickMove(e); });
canvas.addEventListener('pointerdown', (e) => {
  if (verandah) { stopVerandah(); return; }
  if (picking) { pickDown(e); return; }
  down = { x: e.clientX, y: e.clientY, at: performance.now() };
});
canvas.addEventListener('pointerup', (e) => {
  if (picking) { pickUp(); return; }
  if (!down) return;
  const moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
  const quick = performance.now() - down.at < 600;
  const was = down;
  down = null;
  // Fixed cameras: a sideways swipe flicks to the next camera.
  const dx = e.clientX - was.x;
  if (scene.camMode() === 'fixed' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - was.y) * 1.3 && performance.now() - was.at < 900) {
    switchCam(dx < 0 ? 1 : -1);
    return;
  }
  if (moved > 10 || !quick) return;
  const hit = scene.pick(e.clientX, e.clientY);
  if (scene.place()) { if (!areasUI.pick(hit)) closeSheet(); return; }
  if (!hit && scene.camMode() === 'fixed') {
    down = null;
    closeSheet();
    return;
  }
  if (!hit) {
    // Two quick taps on open ground zoom in there (or back out).
    const at = performance.now();
    if (lastEmptyTap && at - lastEmptyTap.at < 350 && Math.hypot(e.clientX - lastEmptyTap.x, e.clientY - lastEmptyTap.y) < 40) {
      lastEmptyTap = null;
      scene.zoomAt(e.clientX, e.clientY);
      haptic(6);
      return;
    }
    lastEmptyTap = { at, x: e.clientX, y: e.clientY };
    closeSheet();
    return;
  }
  if (hit.kind === 'reactor') openReactor();
  else if (hit.kind === 'field') openField(hit.index, hit.tile);
  else openPlot(hit.index);
});
canvas.addEventListener('pointercancel', () => { down = null; if (picking) pickUp(); });

// ---------- the main loop ----------
let booted = false;
const bootAt = performance.now();
// On phones, when nobody has touched the screen for a few seconds and the camera is still, the
// farm is drawn at half rate: the drifting spores look the same, and the phone stays cool, which
// keeps it fast for when you next drag about. Any touch brings it straight back to full speed.
let lastInput = performance.now() + 8000;
let lastDrawn = 0;
const poke = () => { lastInput = Math.max(lastInput, performance.now()); };
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'touchmove']) window.addEventListener(ev, poke, { passive: true, capture: true });
function frame(ms) {
  const idle = PHONE && !verandah && performance.now() - lastInput > 4000 && !scene.busy();
  // While a newspaper covers the screen, the farm behind it barely needs drawing: give the phone
  // all its time for smooth scrolling.
  const reading = !$('paper').hidden || lessonOpen();
  // The fixed cameras run at a security camera's pace on phones: smooth enough, and easy on the battery.
  const cctv = PHONE && scene.camMode() === 'fixed' && !scene.busy() && !verandah && !picking && performance.now() > lively;
  // While the focus timer runs with the study sheet open, the farm only needs the odd frame.
  const focusing = sheetFor && sheetFor.kind === 'study' && state.study && state.study.focus;
  if ((idle && ms - lastDrawn < (cctv ? 60 : 28)) || (cctv && ms - lastDrawn < 40) || (reading && ms - lastDrawn < 500) || (focusing && ms - lastDrawn < 250)) {
    requestAnimationFrame(frame);
    return;
  }
  lastDrawn = ms;
  if (!booted) {
    booted = true;
    bootStep(1, 'Mabel is warm');
    // Leave the start-up screen long enough to read its line from town; a tap skips it (?boot keeps it up).
    $('boot').addEventListener('pointerdown', hideBoot, { once: true });
    if (!new URLSearchParams(location.search).has('boot')) setTimeout(hideBoot, Math.max(600, 3200 - (performance.now() - bootAt)));
  }
  const t = now(state);
  let hour = localHour(t);
  if (verandah) {
    const k = (ms - verandah.start) / 20000;
    if (k >= 1) stopVerandah();
    else hour = (verandah.fromHour + k * 24) % 24;
  }
  scene.render({ time: ms, hour, state, now: t, selected, fieldSel: sheetFor && !picking && sheetFor.kind === 'field' ? { field: sheetFor.f, tiles: fieldPick } : null, wakeAt, showcase, full: !idle && !reading });
  placeTags();
  requestAnimationFrame(frame);
}

// The finished farm (Will, Dec 12): a picture of every tile planted and ripe, so the end goal is
// on show. It's only a picture: the save underneath is untouched. Since the even fields (Will, Dec 17:
// the auto-filled tiles were in odd places and couldn't be touched) the farm opens on your own farm,
// where every field can be planted; the switch still shows the finished farm, field by field.
// A choice made with the switch is kept on this device; the key is new, so every phone opens on its own farm once.
const SHOWCASE_KEY = 'glowstead-showcase-v3';
let showcase = (() => { try { return store.getItem(SHOWCASE_KEY) === 'on'; } catch (e) { return false; } })();
function setShowcase(on, keep = true) {
  showcase = on;
  if (keep) { try { store.setItem(SHOWCASE_KEY, on ? 'on' : 'off'); } catch (e) { /* ignore */ } }
  const b = document.getElementById('showcaseBtn');
  if (b) {
    b.classList.toggle('on', on);
    b.textContent = on ? 'Finished farm preview · tap for your farm' : 'Your farm · tap to see the finished farm';
  }
}
{
  const b = document.createElement('button');
  b.id = 'showcaseBtn';
  b.className = 'showcase-btn';
  b.onclick = () => setShowcase(!showcase);
  document.body.appendChild(b);
  setShowcase(showcase, false);
}

function localHour(t) {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

// Keep the farm ticking while the page is open.
setInterval(() => {
  const r = simulate(state, now(state));
  if (r.hours < 0.05) showRound(r);
  updateHUD();
  if (sheetFor) refreshSheet();
}, 1000);
setInterval(() => { if (!document.hidden) save(); }, 30000);

// ---------- HUD ----------
function updateHUD() {
  updateTagText();
  coachCheck();
  townUI.tick();
  const t = now(state);
  const fuelFrac = state.fuel / FUEL_MAX_H;
  $('fuelFill').style.width = `${Math.max(0, fuelFrac * 100)}%`;
  $('fuelFill').classList.toggle('low', fuelFrac < 0.2);
  const dormant = isDormant(state);
  $('fuelBtn').classList.toggle('dormant', dormant);
  const rate = hourly(state, t);
  $('fuelText').textContent = rate >= 1 ? `${dollars(rate)}/h` : window.innerWidth < 600 ? 'On' : 'Running';
  $('worksDue').hidden = !worksUI.ready();
  worksUI.tick();
  areasUI.tick();
  $('studyBtn').hidden = !studyShown();
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
  const wx = scene.weather();
  const dark = d.getHours() < 6 || d.getHours() >= 20;
  // The weather station's readout: short codes, like the old gear printed.
  const code = { clear: dark ? 'CLR NIGHT' : 'CLEAR', fair: 'FAIR', overcast: 'OVERCAST', haze: 'DUST HAZE', storm: 'DUST STORM' }[wx.kind] || wx.name;
  $('clock').textContent = window.innerWidth < 600
    ? time
    : `${d.toLocaleDateString('en-AU', { weekday: 'short', day: '2-digit', month: 'short' })} · ${time} · ${code}`;
  $('clock').title = wx.name;
  // The bottom bar works on the whole farm: every paddock.
  const all = state.plots.concat(state.fields);
  const ripe = all.filter(isRipe).length;
  $('ripeCount').hidden = ripe === 0;
  $('ripeCount').textContent = ripe;
  $('actHarvest').disabled = ripe === 0;
  const empty = all.filter((p) => !p.crop).length;
  $('actPlant').disabled = empty === 0;
  const thirsty = all.filter((p) => p.crop && !isRipe(p) && !(p.wetUntil > t)).length;
  $('actWater').disabled = thirsty === 0;
  const due = townUI.ready();
  $('townDue').hidden = !due;
  $('townDue').textContent = due;
  $('officeCash').textContent = dollars(state.cash);
  $('actOffice').setAttribute('aria-label', `Farm office. Cash ${dollars(state.cash)}`);
  if (!$('dev').hidden) updateDev();
}

// ---------- messages ----------
let toastTimer = 0;
function toast(msg, ms = 3200) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---------- bottom sheet: a plot or the reactor ----------
let sheetFor = null;
function closeSheet() {
  const was = sheetFor;
  if (picking) endPicking(false);
  $('sheet').hidden = true;
  if (coach === 'pick' && state.fields.filter((p) => p.crop).length <= coachFrom) coachShow('plant');
  sheetFor = null;
  selected = -1;
  if (was || visitingPlace) scene.unfocus();
  visitingPlace = false;
}

// Drag the sheet down to put it away, like a phone's own panels.
(() => {
  const el = $('sheet');
  let start = null;
  el.addEventListener('pointerdown', (e) => {
    // The grab bar and the heading can be dragged; the rest of the sheet scrolls as usual.
    if (e.pointerType === 'mouse' || !e.target.closest('.sheet-grab, h2')) return;
    start = { y: e.clientY, id: e.pointerId, dy: 0 };
    // Hold on to the finger: the sheet's text is redrawn now and then, which would otherwise lose it.
    try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    start.dy = Math.max(0, e.clientY - start.y);
    if (start.dy > 6) {
      el.style.transition = 'none';
      el.style.transform = `translate(-50%, ${start.dy}px)`;
    }
  });
  const end = () => {
    if (!start) return;
    const dy = start.dy;
    start = null;
    el.style.transition = 'transform 0.2s ease';
    el.style.transform = '';
    if (dy > 70) closeSheet();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
})();

function showSheet(html) {
  const el = $('sheet');
  el.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="sheet-close" aria-label="Close">×</button>${html}`;
  el.hidden = false;
  el.querySelector('.sheet-close').onclick = closeSheet;
  $('installTip').hidden = true;
}

function openPlot(i) {
  haptic(8);
  selected = i;
  sheetFor = { kind: 'plot', i };
  scene.focusOn('plot', i);
  refreshSheet(true);
}

function openReactor() {
  haptic(8);
  selected = -1;
  sheetFor = { kind: 'reactor' };
  scene.focusOn('reactor');
  refreshSheet(true);
}

// ---------- feel: a buzz under the thumb, and words that float up from where things happened ----------
function haptic(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* not on this device */ }
}
function floatText(kind, i, text, colour) {
  const at = scene.project(kind, i);
  if (!at.on) return;
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = text;
  el.style.left = `${at.x}px`;
  el.style.top = `${at.y}px`;
  if (colour) el.style.setProperty('--glow', colour);
  $('floats').appendChild(el);
  setTimeout(() => el.remove(), 1800);
}

// ---------- tags that float over each bed and over Mabel, showing how things are going ----------
const RING = 2 * Math.PI * 17;
const tags = [];
function makeTag(kind, i) {
  const b = document.createElement('button');
  b.className = 'tag';
  const F = kind === 'field' ? FIELDS[i] : null;
  b.setAttribute('aria-label', kind === 'reactor' ? 'Mabel' : F ? F.name : `Garden bed ${i + 1}`);
  b.innerHTML = `<svg viewBox="0 0 40 40" class="ring"><circle cx="20" cy="20" r="17" class="track"/><circle cx="20" cy="20" r="17" class="fill" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><span class="dot"></span><span class="txt"></span><span class="drop" hidden>DRY</span>${F ? `<span class="nm">${esc(F.short)}</span>` : ''}`;
  b.onclick = (e) => { e.stopPropagation(); if (kind === 'reactor') openReactor(); else if (kind === 'field') openField(i); else openPlot(i); };
  $('tags').appendChild(b);
  const tg = { kind, i, el: b, fill: b.querySelector('.fill'), dot: b.querySelector('.dot'), txt: b.querySelector('.txt'), drop: b.querySelector('.drop') };
  if (kind !== 'field') tags.push(tg);
  return tg;
}
state.plots.forEach((p, i) => makeTag('plot', i));
makeTag('reactor', 0);
// A tag over every paddock (or every section of a cut paddock), so the whole farm shows what to
// plant, what's growing and what's ripe. Rebuilt whenever a paddock is cut or joined up again.
let fieldTags = [];
let fieldTagsFor = null;
function syncFieldTags() {
  if (fieldTagsFor === FIELDS) return;
  fieldTagsFor = FIELDS;
  for (const tg of fieldTags) tg.el.remove();
  fieldTags = FIELDS.map((F) => makeTag('field', F.f));
}
syncFieldTags();

function shortDur(h) {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  const hh = Math.round(h);
  if (hh < 24) return `${hh}h`;
  const d = Math.floor(hh / 24);
  const r = hh - d * 24;
  return r ? `${d}d ${r}h` : `${d}d`;
}

// The crop most of these tiles hold (for a field tag's colour).
function mainCrop(ids) {
  const n = {};
  let best = null;
  for (const i of ids) {
    const c = state.fields[i] && state.fields[i].crop;
    if (!c) continue;
    n[c] = (n[c] || 0) + 1;
    if (!best || n[c] > n[best]) best = c;
  }
  return best;
}

function updateTagText() {
  syncFieldTags();
  const t = now(state);
  const dormant = isDormant(state);
  for (const tg of tags.concat(fieldTags)) {
    let pct = 0;
    let txt = '';
    let cls = '';
    let col = '#c8b48a';
    let dry = false;
    if (tg.kind === 'reactor') {
      pct = Math.max(0, state.fuel / FUEL_MAX_H);
      txt = 'On';
      cls = dormant ? 'warn' : pct < 0.2 ? 'low' : 'fuel';
      col = '#ffa64a';
    } else if (tg.kind === 'field') {
      const ids = tilesOf(tg.i);
      const n = countTiles(ids, t);
      const top = mainCrop(n.ripe.length ? n.ripe : ids);
      if (top) col = CROPS[top].glow;
      if (n.ripe.length) {
        txt = n.ripe.length === ids.length ? 'Ripe' : `${n.ripe.length} ripe`;
        cls = 'ripe';
        pct = 1;
      } else if (n.growing.length) {
        let sum = 0;
        let left = Infinity;
        for (const i of n.growing) {
          const p = state.fields[i];
          sum += Math.min(1, p.growth / CROPS[p.crop].growH);
          left = Math.min(left, hoursLeft(p, t, growRate(state, p, t)));
        }
        pct = sum / n.growing.length;
        if (dormant) { txt = 'Paused'; cls = 'paused'; } else { txt = shortDur(left); dry = n.dry.length > 0; }
        if (n.empty.length) cls += ' part';
      } else { txt = 'Plant'; cls = 'empty'; }
      cls += ' ftag';
    } else {
      const p = state.plots[tg.i];
      if (!p.crop) { txt = 'Plant'; cls = 'empty'; } else {
        const c = CROPS[p.crop];
        col = c.glow;
        pct = Math.min(1, p.growth / c.growH);
        if (isRipe(p)) { txt = 'Ripe'; cls = 'ripe'; } else if (dormant) { txt = 'Paused'; cls = 'paused'; } else {
          txt = shortDur(hoursLeft(p, t, growRate(state, p, t)));
          dry = !(p.wetUntil > t);
        }
      }
    }
    tg.el.className = `tag ${cls}`;
    tg.el.style.setProperty('--glow', col);
    tg.fill.setAttribute('stroke-dashoffset', String(RING * (1 - pct)));
    tg.txt.textContent = txt;
    tg.drop.hidden = !dry;
  }
}

function placeTag(tg, show, at) {
  // Only touch the page when something actually changed: each write costs the phone a little.
  if (show !== tg.shown) {
    tg.shown = show;
    tg.el.style.opacity = show ? '1' : '0';
    tg.el.style.pointerEvents = show ? 'auto' : 'none';
  }
  if (!show) return;
  const sc = Math.max(0.72, Math.min(1.15, 10 / at.d));
  const tf = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%) scale(${sc.toFixed(2)})`;
  if (tf !== tg.tf) {
    tg.tf = tf;
    tg.el.style.transform = tf;
  }
}
function placeTags() {
  const hide = !!verandah || areasUI.away();
  areasUI.placeTags(!!verandah || !$('modal').hidden);
  const taken = [];
  for (const tg of tags) {
    const at = scene.project(tg.kind, tg.i);
    const focusedHere = sheetFor && ((sheetFor.kind === 'plot' && tg.kind === 'plot' && sheetFor.i === tg.i) || (sheetFor.kind === 'reactor' && tg.kind === 'reactor'));
    const show = at.on && !hide && (!sheetFor || focusedHere);
    if (show) taken.push(at);
    placeTag(tg, show, at);
  }
  // Field tags: nearest first, and one that would sit on top of another tag stays hidden.
  const cand = fieldTags.map((tg) => ({ tg, at: scene.project('field', tg.i) })).sort((a, b) => a.at.d - b.at.d);
  for (const { tg, at } of cand) {
    const focusedHere = sheetFor && sheetFor.kind === 'field' && sheetFor.f === tg.i;
    let show = at.on && !hide && at.d < 80 && (!sheetFor || focusedHere);
    if (show && !focusedHere && taken.some((o) => Math.abs(o.x - at.x) < 76 && Math.abs(o.y - at.y) < 40)) show = false;
    if (show) taken.push(at);
    placeTag(tg, show, at);
  }
}

function seedButtons(onPick, plot) {
  const have = CROP_ORDER.filter((id) => (state.seeds[id] || 0) > 0);
  const html = have.map((id) => {
    const c = CROPS[id];
    const n = state.seeds[id] || 0;
    return `<button class="seed has-art" data-fam="${c.family}" data-crop="${id}" ${n ? '' : 'disabled'}>
      ${cropArt(id)}<b>${c.name}</b><span class="count">${n} seed${n === 1 ? '' : 's'}</span>
      <span class="info">Ready in ${formatDuration(c.growH)}.${plot && plot.last && plot.last === c.family && c.family !== 'legume' ? ' <em>Same kind as last time: the soil will tire.</em>' : ''} ${esc(c.blurb)}</span></button>`;
  }).join('');
  return { html: `${famList('seeds', have, `<div class="seeds">${html || '<p>No seeds left.</p>'}</div>`)}<div class="row"><button class="btn ghost small" id="seedShop">Buy more seeds</button></div>`, wire: () => { document.querySelectorAll('.seed').forEach((b) => { b.onclick = () => onPick(b.dataset.crop); }); $('seedShop').onclick = () => openOffice('shop'); } };
}

// Re-draws the open sheet. Skips if nothing changed, so buttons stay put.
let lastSheetKey = '';
function refreshSheet(force) {
  if (!sheetFor || sheetFor.kind === 'plantAll' || sheetFor.kind === 'study' || sheetFor.kind === 'office' || sheetFor.kind === 'town' || sheetFor.kind === 'works' || sheetFor.kind === 'areas' || sheetFor.kind === 'pick') return;
  if (sheetFor.kind === 'field') { drawField(force); return; }
  const t = now(state);
  if (sheetFor.kind === 'reactor') {
    const key = `r${Math.floor(t / 20000)}`;
    if (!force && key === lastSheetKey) return;
    lastSheetKey = key;
    const dormant = isDormant(state);
    showSheet(`<h2>Mabel, the farm reactor</h2>
      <div class="bar fuelbar"><span style="width:${(state.fuel / FUEL_MAX_H) * 100}%"></span></div>
      <p><b>Running.</b> She looks after herself now: the farm grows day and night, whether you're here or not.</p>
      <p>The farm is earning about <b>${dollars(hourly(state, t))} an hour</b> by itself, and what it sells is worth <b>×${glow(state).toFixed(2)}</b> the usual.</p>
      <p class="muted">Tuning her, lighting towns down the line and a good name with the locals all push that up.</p>
      <p class="quip">A fusion reactor the size of a water tank, built in a shed. Hums when she's happy, which is most of the time.</p>
      <div class="row"><button class="btn" id="sheetWorks">The Works</button></div>`);
    $('sheetWorks').onclick = () => worksUI.open('works');
    return;
  }
  const i = sheetFor.i;
  const p = state.plots[i];
  if (!p.crop) {
    const key = `e${i}${JSON.stringify(state.seeds)}`;
    if (!force && key === lastSheetKey) return;
    lastSheetKey = key;
    const sb = seedButtons((id) => {
      if (plant(state, now(state), i, id)) {
        haptic(10);
        scene.burst('harvest', i, '#d8b070');
        floatText('plot', i, `Planted ${CROPS[id].name}`, CROPS[id].glow);
        persistOnce();
        save();
        toast(`Planted ${CROPS[id].name}.`);
        refreshSheet(true);
        updateHUD();
      }
    }, p);
    showSheet(`<h2>An empty bed</h2><p class="muted">The soil is <b>${soilWord(p.soil)}</b>${p.lastCrop ? `. It last grew ${esc(CROPS[p.lastCrop].name)}` : ''}. What shall we plant?</p>${sb.html}`);
    sb.wire();
    return;
  }
  const c = CROPS[p.crop];
  const ripe = isRipe(p);
  const pct = Math.min(100, (p.growth / c.growH) * 100);
  const wet = p.wetUntil > t;
  const dormant = isDormant(state);
  const key = `g${i}${p.crop}${Math.floor(pct)}${wet}${dormant}${ripe}`;
  if (!force && key === lastSheetKey) return;
  lastSheetKey = key;
  let status;
  if (ripe) status = '<b>Ready to harvest.</b> It will wait for you as long as it takes.';
  else status = `Ready in about <b>${formatDuration(hoursLeft(p, t, growRate(state, p, t)))}</b>.`;
  showSheet(`<h2>${c.name}</h2>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <p>${status}</p>
    ${ripe ? '' : `<p class="muted">${wet ? `Watered. Growing 50% faster for another ${formatDuration((p.wetUntil - t) / HOUR)}.` : 'Dry. Water it to grow 50% faster for a day.'}</p>`}
    <p class="muted">Soil ${soilWord(p.soil)}. ${c.prize ? 'One big pumpkin for the fair.' : `Harvest will be about ${yieldOf(state, i)}.`}${!c.prize && neighbours(i).some((j) => state.plots[j].crop && CROPS[state.plots[j].crop].family === 'herb') ? ' The basil next door is helping.' : ''}</p>
    <p class="quip">${esc(c.blurb)}</p>
    ${cropFactHTML(p.crop, ripe)}
    <div class="row">${ripe ? '<button class="btn" id="sheetHarvest">Harvest</button>' : `<button class="btn" id="sheetWater" ${wet ? 'disabled' : ''}>Water</button>`}</div>`);
  if (ripe) $('sheetHarvest').onclick = () => { doHarvestOne(i); };
  else if (!wet) {
    $('sheetWater').onclick = () => {
      water(state, now(state), i);
      haptic(15);
      scene.burst('water', i, '#8ad0ff');
      floatText('plot', i, '+50% growth', '#8ad0ff');
      save();
      toast('Watered. Lovely.');
      refreshSheet(true);
      updateHUD();
    };
  }
}

// ---------- study: course questions and focus time earn XP and a small study grant ----------
let studyTab = 'q';
let studyBank = null;
let studyQ = null;
let sitting = { right: 0, tries: 0, cash: 0, xp: 0 };
function openStudy() {
  haptic(8);
  if (sheetFor && sheetFor.kind !== 'study') closeSheet();
  selected = -1;
  sheetFor = { kind: 'study' };
  sitting = { right: 0, tries: 0, cash: 0, xp: 0 };
  if (state.study && state.study.focus) studyTab = 'f';
  drawStudy();
}

function studyHead() {
  const st = state.study;
  return `<h2>Study</h2>
    <p class="muted st-line" id="stLine">${studyLine()}</p>
    <div class="seg" role="tablist"><button data-tab="q" aria-pressed="${studyTab === 'q'}">Questions</button><button data-tab="f" aria-pressed="${studyTab === 'f'}">Focus timer</button></div>
    <div class="st-town" id="stTown">${studyTown()}</div>`;
}

// What studying is doing for the town: the next place, how close it is, and the next helping hand.
function studyTown() {
  const T = state.town;
  const P = nextProject(state);
  const S = P && shortOf(state, P);
  let line = 'The town is finished. Helping hands still work on orders.';
  if (P) {
    const what = `<b>${esc(P.name)}</b>`;
    if (T.goodwill < P.need) line = `${what}<span>Goodwill ${T.goodwill} of ${P.need}</span>`;
    else if (S) line = `${what}<span>${[S.cash ? `$${S.cash.toLocaleString('en-AU')}` : '', ...Object.entries(S.goods).map(([id, n]) => `${n} ${good(id).name}`)].filter(Boolean).join(', ')} to go</span>`;
    else line = `${what}<span>Ready to build</span>`;
  }
  const pct = P ? Math.min(100, (T.goodwill / Math.max(1, P.need)) * 100) : 100;
  const left = HAND_EVERY - T.learn;
  const pips = Array.from({ length: HAND_EVERY }, (_, k) => `<i class="${k < T.learn ? 'on' : ''}"></i>`).join('');
  const say = !townStudyLeft(T, dayKey(now(state))) ? `That’s ${TOWN_STUDY_DAY} for the town today. XP and grants carry on.`
    : `${left === 1 ? 'One more right answer' : `${left} more right answers`} brings a helping hand`.replace('answers brings', 'answers bring');
  return `<div class="st-place">${line}</div><div class="st-bar"><i style="width:${pct}%"></i></div>
    <div class="st-hands"><span class="st-pips" aria-hidden="true">${pips}</span><span>${say}</span>${T.hands ? `<button class="btn ghost small" id="stHand">Use ${T.hands === 1 ? 'a hand' : `${T.hands} hands`}</button>` : ''}</div>`;
}
// Where a hand does most good: the next place if its goodwill is there, otherwise the order board.
function wireHands() {
  const b = $('stHand');
  if (!b) return;
  const P = nextProject(state);
  b.onclick = () => townUI.open(P && state.town.goodwill >= P.need && handBrings(state, P) ? 'town' : 'orders');
}
// Says so when studying brings a neighbour round, or gets the town ready for its next place.
function studyTownNews(r, before) {
  const P = nextProject(state);
  const ready = P && before < P.need && state.town.goodwill >= P.need;
  const hand = r.town.hands ? (r.town.hands === 1 ? 'A neighbour has turned up to help. That’s a helping hand to use.' : `${r.town.hands} neighbours have turned up to help.`) : '';
  if (!hand && !ready) return '';
  setTimeout(() => sfx('spark'), 250);
  return [hand, ready ? `The town’s keen to start on the ${P.name.replace(/^The /, '')}.` : ''].filter(Boolean).join(' ');
}

function wireStudyTabs() {
  wireHands();
  $('sheet').querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => { studyTab = b.dataset.tab; haptic(5); drawStudy(); };
  });
}

function updateStudyHead() {
  if (!sheetFor || sheetFor.kind !== 'study') return;
  const line = $('stLine');
  if (line) line.innerHTML = studyLine();
  const town = $('stTown');
  if (town) { town.innerHTML = studyTown(); wireHands(); }
}

function studyLine() {
  const st = state.study;
  return `<b>${st.xp.toLocaleString('en-AU')} XP</b> · $${(st.grant || 0).toFixed(2)} in study grants · studied on ${studyDays(state)} day${studyDays(state) === 1 ? '' : 's'}`;
}

// Margin's course questions if they can be reached, and the shed quiz always. Nothing waits on Margin.
function drawStudy() {
  if (studyTab === 'f') { drawFocus(); return; }
  if (!studyBank) {
    showSheet(`${studyHead()}<p class="muted" id="stLoad">Fetching the questions…</p>`);
    wireStudyTabs();
    loadBank().then((b) => ({ margin: true, decks: decks(b).map((d) => Object.assign(d, { bank: b })).concat(shedDecks()) }))
      .catch(() => ({ margin: false, decks: shedDecks() }))
      .then((bank) => {
        studyBank = bank;
        if (sheetFor && sheetFor.kind === 'study' && studyTab === 'q') drawStudy();
      });
    return;
  }
  const ds = studyBank.decks;
  const pickId = ds.some((d) => d.id === state.study.deck) ? state.study.deck : ds[0].id;
  const groups = {};
  for (const d of ds) (groups[d.subject] = groups[d.subject] || []).push(d);
  const select = `<label class="st-deck"><span>Questions from</span><select id="stDeck">${Object.entries(groups).map(([g, list]) => `<optgroup label="${esc(g)}">${list.map((d) => `<option value="${esc(d.id)}" ${d.id === pickId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  showSheet(`${studyHead()}${select}
    <div id="stQ" class="st-q"></div>
    <p class="muted st-sit" id="stSit">${sittingLine()}</p>
    <div class="row"><button class="btn ghost small" id="stCourse">Finance course: ${LESSONS.length} lessons</button></div>
    ${studyBank.margin ? '<div class="row"><button class="btn ghost small" id="stTour">Economics tour in Margin (inflation and jobs)</button></div>'
    : '<p class="muted">The course questions come from Margin, which can’t be reached just now, so this is the shed quiz. <button class="btn ghost small" id="stRetry">Try Margin again</button></p>'}`);
  wireStudyTabs();
  $('stDeck').onchange = (e) => { state.study.deck = e.target.value; save(); askQuestion(); };
  $('stCourse').onclick = openCourse;
  if ($('stRetry')) $('stRetry').onclick = () => { studyBank = null; drawStudy(); };
  // Margin's guided macro tour (AD/AS told through Glowstead and Mise); #tour-glowstead makes its back link return here.
  if ($('stTour')) $('stTour').onclick = () => {
    location.href = location.hostname === 'woeman.github.io'
      ? new URL('../margin/#tour-glowstead', location.href).href
      : 'https://woeman.github.io/margin/#tour-glowstead';
  };
  if (studyQ && studyQ.deck === pickId && !studyQ.done) showQuestion();
  else askQuestion();
}

// Grants grow with what the farm's goods sell for (glow), so they never stop being worth having.
function grantText(n) { const v = n * glow(state); return v < 100 ? `$${v % 1 ? v.toFixed(2) : v}` : dollars(v); }
function sittingLine() {
  if (!sitting.tries) return `Each right answer: +${XP_RIGHT} XP, a ${grantText(GRANT_RIGHT)} study grant and a point of goodwill in town. A wrong one still earns ${XP_TRY} XP and ${grantText(GRANT_TRY)}.`;
  return `This sitting: ${sitting.right} of ${sitting.tries} right, +${sitting.xp} XP, +$${sitting.cash.toFixed(2)} in grants.`;
}

function askQuestion() {
  const deck = studyBank.decks.find((d) => d.id === state.study.deck) || studyBank.decks[0];
  const q = nextQuestion(deck.bank, deck);
  studyQ = q ? { ...q, deck: deck.id, done: false, picked: -1 } : null;
  showQuestion();
}

function showQuestion() {
  const el = $('stQ');
  if (!el) return;
  const Q = studyQ;
  if (!Q) { el.innerHTML = '<p class="muted">No questions in this deck yet.</p>'; return; }
  // The questions are written as HTML (bold, fractions and the like), so they go in as they are.
  el.innerHTML = `<div class="st-topic">${esc(Q.title)}</div><div class="st-qq">${Q.q}</div>
    ${Q.o.map((o, i) => `<button class="opt${Q.done ? (i === Q.a ? ' right' : i === Q.picked ? ' wrong' : '') : ''}" data-i="${i}" ${Q.done ? 'disabled' : ''}><span class="k">${'ABCD'[i] || ''}</span><span>${o}</span></button>`).join('')}
    ${Q.done ? `<div class="st-x"><b>${Q.picked === Q.a ? 'Correct.' : 'Not quite.'}</b> ${Q.x || ''}</div><div class="row"><button class="btn" id="stNext">Next question</button></div>` : ''}`;
  if (Q.done) { $('stNext').onclick = () => { haptic(5); askQuestion(); }; return; }
  el.querySelectorAll('.opt').forEach((b) => {
    b.onclick = () => {
      if (Q.done) return;
      Q.done = true;
      Q.picked = +b.dataset.i;
      const right = Q.picked === Q.a;
      const goodwill = state.town.goodwill;
      const r = answer(state, now(state), Q.topic, right);
      const news = studyTownNews(r, goodwill);
      if (news) toast(news, 4600);
      sitting.tries += 1;
      if (right) sitting.right += 1;
      sitting.cash += r.cash || 0;
      sitting.xp += r.xp;
      haptic(right ? [10, 30, 14] : 20);
      floatText('reactor', 0, `+${r.xp} XP · +$${(r.cash || 0).toFixed(2)}`, right ? '#b6ff6a' : '#ffd37a');
      persistOnce();
      save();
      updateHUD();
      updateStudyHead();
      const sit = $('stSit');
      if (sit) sit.textContent = sittingLine();
      showQuestion();
    };
  });
}

function drawFocus() {
  const t = now(state);
  const f = state.study.focus;
  if (!f) {
    showSheet(`${studyHead()}
      <p>Put the phone down and study from your notes, the textbook or the tutorial sheet. Come back when the time is up.</p>
      <p class="muted">Every minute is 1 XP and ${grantText(GRANT_FOCUS_PER_MIN)} of study grant, up to two hours a day, and every ${FOCUS_PER_ANSWER} minutes counts as one right answer for the town. Answers earn more, because they show what you know.</p>
      <div class="row st-mins">${[10, 25, 45].map((m) => `<button class="btn ghost" data-min="${m}">${m} min</button>`).join('')}</div>`);
    wireStudyTabs();
    $('sheet').querySelectorAll('[data-min]').forEach((b) => {
      b.onclick = () => {
        if (startFocus(state, now(state), +b.dataset.min)) { haptic(10); save(); drawFocus(); }
      };
    });
    return;
  }
  showSheet(`${studyHead()}
    <div class="st-clock crt" id="stClock">${clockText(focusLeftMin(state, t))}</div>
    <p class="muted" id="stFocusLine">${focusLeftMin(state, t) > 0 ? `Focus time running: ${f.minutes} minutes. You can leave Glowstead and come back.` : 'Time is up. Well done.'}</p>
    <div class="row"><button class="btn" id="stFocusEnd">${focusLeftMin(state, t) > 0 ? 'Stop early' : 'Collect it'}</button></div>`);
  wireStudyTabs();
  $('stFocusEnd').onclick = endFocus;
}

function clockText(mins) {
  const secs = Math.max(0, Math.round(mins * 60));
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
}

function endFocus() {
  const goodwill = state.town.goodwill;
  const r = finishFocus(state, now(state));
  if (!r) return;
  persistOnce();
  save();
  updateHUD();
  if (r.wasDormant) wakeAt = performance.now() / 1000;
  if (r.counted > 0) {
    haptic([10, 30, 14]);
    floatText('reactor', 0, `+${r.xp} XP · +$${(r.cash || 0).toFixed(2)}`, '#b6ff6a');
    const news = studyTownNews(r, goodwill);
    toast(`${r.counted} minutes of focus: +${r.xp} XP and a $${(r.cash || 0).toFixed(2)} study grant.${news ? ` ${news}` : ''}`, news ? 5200 : undefined);
  } else if (r.minutes > 0) {
    toast("That's two hours of focus time today already. Lovely work, but it earns nothing more today.");
  } else {
    toast('Stopped before a full minute. No harm done.');
  }
  if (sheetFor && sheetFor.kind === 'study') drawFocus();
}

// Ticks the focus clock while the study sheet is open, and collects finished sessions.
function tickFocus() {
  const f = state.study && state.study.focus;
  if (!f) return;
  const left = focusLeftMin(state, now(state));
  if (sheetFor && sheetFor.kind === 'study' && studyTab === 'f') {
    const c = $('stClock');
    if (c) c.textContent = clockText(left);
  }
  if (left <= 0) endFocus();
}
setInterval(tickFocus, 1000);

// ---------- actions ----------
function doRefuel() {
  const { wasDormant } = refuel(state, now(state));
  persistOnce();
  save();
  if (wasDormant) wakeAt = performance.now() / 1000;
  toast('Mabel is humming along on her own.');
  updateHUD();
  if (sheetFor) refreshSheet(true);
}

function doHarvestOne(i) {
  const got = harvest(state, now(state), i);
  if (got) {
    haptic([12, 40, 18]);
    scene.burst('harvest', i, CROPS[got.crop].glow);
    floatText('plot', i, `+${got.amount} ${CROPS[got.crop].name}`, CROPS[got.crop].glow);
    save();
    toast(got.kg ? `A ${got.kg} kg prize pumpkin, kept for the fair.` : `${got.amount} ${CROPS[got.crop].name} into the crate, plus ${got.seeds} seeds.`);
    refreshSheet(true);
    updateHUD();
    maybeInstallTip();
  }
}

$('actWorks').onclick = () => worksUI.open('works');
$('studyBtn').onclick = openStudy;
$('fuelBtn').onclick = openReactor;

// The bottom bar works on the whole farm at once: every paddock.
$('actHarvest').onclick = () => {
  const ripe = state.fields.map((p, i) => (isRipe(p) ? i : -1)).filter((i) => i >= 0);
  if (ripe.length) harvestWave(ripe);
};

$('actWater').onclick = () => {
  const t = now(state);
  let n = 0;
  n += waterMany(state, t, state.fields.map((q, i) => (q.wetUntil > t ? -1 : i)).filter((i) => i >= 0));
  if (!n) return;
  haptic(15);
  sfx('water');
  splash(state.fields.map((q, i) => (q.crop && !isRipe(q) ? i : -1)).filter((i) => i >= 0), 'water');
  save();
  toast(`Watered ${n} tile${n > 1 ? 's' : ''}. They'll grow faster for ${state.town.built.pump ? 'two days' : 'a day'}.`);
  updateHUD();
  if (sheetFor) refreshSheet(true);
};

$('actPlant').onclick = () => {
  const emptyTiles = state.fields.filter((p) => !p.crop).length;
  if (!emptyTiles) return;
  selected = -1;
  sheetFor = { kind: 'plantAll' };
  const sb = seedButtons((id) => {
    const t = now(state);
    let n = 0;
    const at = state.fields.map((p, k) => (p.crop ? -1 : k)).filter((k) => k >= 0);
    n += plantMany(state, t, at, id);
    haptic(10);
    sfx('plant');
    splash(at.slice(0, n), 'plant');
    persistOnce();
    save();
    closeSheet();
    const left = state.fields.filter((p) => !p.crop).length;
    toast(n ? `Planted ${n} ${CROPS[id].name}.${left ? ' The rest stays grass until you have more seed.' : ''}` : 'Out of seeds for that one.');
    updateHUD();
  });
  showSheet(`<h2>Plant everything empty</h2><p class="muted">${emptyTiles} paddock tile${emptyTiles > 1 ? 's' : ''} empty. Pick a crop: each paddock fills in turn while the seed lasts. To plant one paddock, tap it on the farm.</p>${sb.html}`);
  sb.wire();
  if (coach === 'plant') coachShow('pick');
};

// ---------- picking: the good bit (v1.2) ----------
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const knownCrop = (id) => known(state, id);
let lively = 0; // full frame rate until then, so a harvest never plays at a security camera's pace
let visitingPlace = false; // looking at a place in town, with no sheet open
// Sparks or splashes over a lot of tiles at once: a spread of them, however many there are.
function splash(ids, kind) {
  lively = performance.now() + 1500;
  const step = Math.max(1, Math.ceil(ids.length / 36));
  for (let k = 0; k < ids.length; k += step) scene.burstTile(kind, ids[k], kind === 'water' ? '#8ad0ff' : '#c89060', 7);
}
// A crop flying from where it grew into the farm office's button.
let flying = 0;
function flyHome(i, colour) {
  if (calm || flying > 26 || document.hidden || !document.body.animate) return;
  const at = scene.project('tile', i);
  if (!at.on) return;
  const to = $('actOffice').getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'flyer';
  el.style.setProperty('--glow', colour);
  $('floats').appendChild(el);
  flying++;
  const x1 = to.left + to.width / 2;
  const y1 = to.top + 14;
  const mx = (at.x + x1) / 2 + (Math.random() - 0.5) * 120;
  const my = Math.min(at.y, y1) - 60 - Math.random() * 70;
  const T3 = (x, y, s) => `translate(${x}px, ${y}px) scale(${s})`;
  const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const q = 1 - k;
    return { transform: T3(q * q * at.x + 2 * q * k * mx + k * k * x1, q * q * at.y + 2 * q * k * my + k * k * y1, k === 0 ? 0.4 : k < 1 ? 1.15 - k * 0.3 : 0.5) };
  });
  el.animate(pts, { duration: 620 + Math.random() * 260, easing: 'ease-in' }).onfinish = () => {
    el.remove();
    flying--;
    const b = $('actOffice');
    if (!b.classList.contains('bump')) { b.classList.add('bump'); setTimeout(() => b.classList.remove('bump'), 170); }
  };
}
const newTally = () => ({ crops: {}, seeds: 0, kg: 0, sparks: 0, n: 0 });
function addTally(A, g) {
  if (g.kg) A.kg++; else A.crops[g.crop] = (A.crops[g.crop] || 0) + g.amount;
  A.seeds += g.seeds;
  A.sparks += g.spark || 0;
  A.n++;
}
function tellTally(A) {
  const parts = Object.entries(A.crops).map(([id, n]) => `${n} ${CROPS[id].name}`);
  if (A.kg) parts.push(`${A.kg} prize pumpkin${A.kg > 1 ? 's' : ''}`);
  if (!parts.length) return;
  toast(`Harvested ${parts.join(', ')}. Plus ${A.seeds} seeds${A.sparks ? ` and ${A.sparks} spark${A.sparks > 1 ? 's' : ''}` : ''}.`);
}
// Picks one tile, with everything that goes with it.
function pickTile(i, A, show = true) {
  const g = harvest(state, now(state), i, 'fields');
  if (!g) return false;
  addTally(A, g);
  if (show) {
    scene.burstTile('harvest', i, CROPS[g.crop].glow, PHONE ? 7 : 10);
    flyHome(i, CROPS[g.crop].glow);
    sfx('pick');
  }
  if (g.spark) {
    sfx('spark');
    scene.burstTile('harvest', i, '#fff2a0', 26);
    floatText('tile', i, '✦ Spark', '#fff2a0');
  }
  return true;
}
// Harvest all: it sweeps across the farm in a second or so rather than vanishing at once. The crops
// are really picked as the sweep passes, so shutting the game halfway leaves the rest ripe.
let waving = 0;
function harvestWave(ids) {
  if (waving) return;
  const A = newTally();
  const order = ids.slice().sort((a, b) => (FIELD_POS[a].x + FIELD_POS[a].z * 0.4) - (FIELD_POS[b].x + FIELD_POS[b].z * 0.4));
  const ms = calm ? 0 : Math.min(1900, 260 + order.length * 22);
  const every = Math.max(1, Math.round(order.length / 46));
  const from = performance.now();
  let k = 0;
  lively = from + ms + 1600;
  haptic(12);
  const run = () => {
    const upTo = ms && !document.hidden ? Math.ceil(order.length * Math.min(1, (performance.now() - from + 16) / ms)) : order.length;
    for (; k < upTo; k++) pickTile(order[k], A, k % every === 0);
    if (k < order.length) { waving = setTimeout(run, 40); return; }
    waving = 0;
    haptic([12, 40, 18]);
    const fs = [...new Set(order.map((i) => fieldOf(i)))];
    if (fs.length < 4) floatFields(fs, `+${Object.values(A.crops).reduce((a, n) => a + n, 0)}`);
    save();
    tellTally(A);
    updateHUD();
    if (sheetFor) refreshSheet(true);
    maybeInstallTip();
  };
  waving = 1;
  run();
}
// Pick by hand: the sheet gets out of the way and a finger drawn across the paddock picks whatever it
// passes over, each one a note higher than the last.
let picking = null;
function startPicking(f) {
  $('sheet').hidden = true;
  sheetFor = { kind: 'pick', f };
  picking = { f, A: newTally(), at: null, r: 0 };
  scene.focusOn('field', f, { hands: tilesOf(f).filter((i) => isRipe(state.fields[i])) });
  document.body.classList.add('picking');
  $('pickBar').hidden = false;
  pickLine();
  townUI.tick();
}
function pickLine() {
  const left = tilesOf(picking.f).filter((i) => isRipe(state.fields[i])).length;
  $('pickText').innerHTML = picking.A.n ? `<b>${picking.A.n}</b> picked · ${left} to go` : 'Draw your finger across the crops';
  $('pickRest').hidden = !left;
  if (!left && picking.A.n) setTimeout(() => { if (picking) endPicking(); }, 700);
}
function pickAt(x, y) {
  const hit = scene.pick(x, y);
  if (!hit || hit.kind !== 'field' || hit.tile == null) return;
  const c = FIELD_POS[hit.tile];
  // A finger covers more than one tile when the paddock is far off.
  if (!picking.r) {
    const a = scene.project('tile', hit.tile);
    const n = tileAtSquare(c.c + 1, c.r) >= 0 ? tileAtSquare(c.c + 1, c.r) : tileAtSquare(c.c - 1, c.r);
    if (n >= 0) { const b = scene.project('tile', n); picking.r = Math.max(0.5, Math.min(2.2, 17 / Math.max(4, Math.hypot(a.x - b.x, a.y - b.y)))); }
  }
  const r = Math.floor(picking.r || 0);
  let any = false;
  for (let dr = -r; dr <= r; dr++) for (let dc = -r; dc <= r; dc++) {
    if (Math.hypot(dr, dc) > (picking.r || 0) + 0.3) continue;
    const i = tileAtSquare(c.c + dc, c.r + dr);
    if (i >= 0 && isRipe(state.fields[i]) && pickTile(i, picking.A)) any = true;
  }
  if (any) { haptic(7); pickLine(); updateHUD(); }
}
function pickDown(e) { picking.at = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } picking.r = 0; pickAt(e.clientX, e.clientY); }
function pickMove(e) {
  const from = picking.at;
  if (!from || e.pointerId !== from.id) return;
  const n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(e.clientX - from.x, e.clientY - from.y) / 9)));
  for (let k = 1; k <= n && picking; k++) pickAt(from.x + ((e.clientX - from.x) * k) / n, from.y + ((e.clientY - from.y) * k) / n);
  if (picking) picking.at = { x: e.clientX, y: e.clientY, id: from.id };
}
function pickUp() { if (picking) { picking.at = null; save(); } }
function endPicking(close = true) {
  const A = picking.A;
  picking = null;
  document.body.classList.remove('picking');
  $('pickBar').hidden = true;
  save();
  if (A.n) tellTally(A);
  if (coach === 'harvest' && state.fields.some(isRipe)) coachShow('harvest');
  if (close) { closeSheet(); updateHUD(); if (A.n) maybeInstallTip(); }
}
$('pickDone').onclick = () => endPicking();
$('pickRest').onclick = () => {
  const ids = tilesOf(picking.f).filter((i) => isRipe(state.fields[i]));
  const A = picking.A;
  const was = coach;
  coach = null; // the rest is coming in on its own, so no "tap Harvest all" card
  endPicking(false);
  coach = was;
  sheetFor = { kind: 'pick' };
  A.n = 0;
  harvestWave(ids);
  setTimeout(() => { if (sheetFor && sheetFor.kind === 'pick' && !picking) closeSheet(); }, 2100);
};

// ---------- the town ----------
const townUI = createTownUI({
  esc, scene, toast, haptic,
  state: () => state,
  now: () => now(state),
  save, updateHUD,
  // Nell keeps out of the way of anything else that's open.
  quiet: () => !!(sheetFor || areasUI.away() || coach || verandah || showcase || visitingPlace || waving || !bootGone || !$('modal').hidden || !$('paper').hidden || !$('installTip').hidden || lessonOpen()),
  isOpen: () => !!(sheetFor && sheetFor.kind === 'town'),
  openSheet: () => { if (sheetFor && sheetFor.kind !== 'town') closeSheet(); if (showcase) setShowcase(false); selected = -1; sheetFor = { kind: 'town' }; },
  show: showSheet,
  close: closeSheet,
  visiting: () => { visitingPlace = true; toast('Tap the picture to go back.'); },
  modal: showModal,
  closeModal,
  camera: (name) => { const i = scene.camNamed(name); if (i >= 0) { if (scene.camMode() !== 'fixed') setFree(false); scene.setCam(i); camLabel(); saveCam(); } },
  harvest: () => { const f = bestToPick(); if (f >= 0) { openFieldForPicking(f); } else $('actHarvest').onclick(); },
  water: () => $('actWater').onclick(),
  plant: () => $('actPlant').onclick(),
  study: openStudy,
  works: (tab) => worksUI.open(tab),
  areas: (id, tab) => (id ? areasUI.go(id, tab) : areasUI.openMap()),
  buyWork: (k) => worksUI.buy(k),
  office: (tab) => openOffice(tab),
  coins: (n) => { lively = performance.now() + 1200; const r = $('actOffice').getBoundingClientRect(); const el = document.createElement('div'); el.className = 'float'; el.textContent = `+${dollars(n)}`; el.style.left = `${r.left + r.width / 2}px`; el.style.top = `${r.top}px`; el.style.setProperty('--glow', '#ffd27a'); $('floats').appendChild(el); setTimeout(() => el.remove(), 1800); },
  planted: (r) => { splash(r.tiles, 'plant'); persistOnce(); },
  // The empty tiles of the paddock with the most room, so an order goes in as one patch.
  roomiest: (n) => {
    const best = FIELDS.map((F) => tilesOf(F.f).filter((i) => !state.fields[i].crop)).sort((a, b) => b.length - a.length)[0];
    return best && best.length >= n ? best.slice(0, n) : null;
  },
});
// ---------- the Works: the machines and the line ----------
const worksUI = createWorksUI({
  esc, toast, haptic,
  state: () => state,
  now: () => now(state),
  save, updateHUD,
  isOpen: () => !!(sheetFor && sheetFor.kind === 'works'),
  openSheet: () => { if (sheetFor && sheetFor.kind !== 'works') closeSheet(); if (showcase) setShowcase(false); selected = -1; sheetFor = { kind: 'works' }; },
  show: showSheet,
  close: closeSheet,
  modal: showModal,
  closeModal,
  town: () => townUI.open('town'),
});
// ---------- further out: the creek, the mine and the salt lake ----------
const areasUI = createAreasUI({
  esc, scene, toast, haptic,
  state: () => state,
  now: () => now(state),
  hour: () => localHour(now(state)),
  save, updateHUD,
  flat: () => no3D,
  isOpen: () => !!(sheetFor && sheetFor.kind === 'areas'),
  openSheet: () => { if (sheetFor && sheetFor.kind !== 'areas') closeSheet(); if (showcase) setShowcase(false); selected = -1; sheetFor = { kind: 'areas' }; },
  show: showSheet,
  close: closeSheet,
  modal: showModal,
  closeModal,
  float: floatText,
  lively: (ms) => { lively = Math.max(lively, performance.now() + ms); },
  pointing: () => { visitingPlace = true; },
  // Free look is only for the farm: places further out have their own cameras.
  moved: () => {
    const free = scene.camMode() === 'free';
    $('camFree').setAttribute('aria-pressed', String(free));
    $('camTurn').hidden = !free;
    $('camHome').hidden = !free;
    document.body.classList.toggle('free-look', free);
    camLabel();
  },
});
// What the machines just did, while you're watching: a few of the picked crops fly home and the
// van's money floats up. Nothing to tap and nothing to read.
function showRound(r) {
  if (document.hidden || calm || picking || !$('modal').hidden || !$('paper').hidden || lessonOpen()) return;
  for (const [i, id] of (r.tiles || []).slice(0, 5)) flyHome(i, CROPS[id].glow);
  if (r.vanPaid >= 1 && !sheetFor) {
    const at = $('actOffice').getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float';
    el.textContent = `+${dollars(r.vanPaid)}`;
    el.style.left = `${at.left + at.width / 2}px`;
    el.style.top = `${at.top}px`;
    el.style.setProperty('--glow', '#ffd27a');
    $('floats').appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }
}
// When everything ripe is in one or two paddocks, Nell hands you the picking; a whole farm of it sweeps in.
function bestToPick() {
  const n = FIELDS.map((F) => [F.f, tilesOf(F.f).filter((i) => isRipe(state.fields[i])).length]).filter((x) => x[1]);
  return n.length && n.length <= 2 && n[0][1] + (n[1] ? n[1][1] : 0) <= 90 ? n.sort((a, b) => b[1] - a[1])[0][0] : -1;
}
function openFieldForPicking(f) { haptic(8); startPicking(f); }

// Words floating up over fields (by number), for batch actions.
function floatFields(fs, text, colour = '#d8ff9a') {
  fs.slice(0, 8).forEach((f, k) => setTimeout(() => floatText('field', f, text, colour), k * 80));
}

// ---------- a field: tap a paddock in 3D to see its tiles and work them all at once ----------
// A field is a whole paddock, or one section of it when the paddock is cut up (Will, Dec 17).
// Nothing picked means the whole field. Tap tiles or drag across them to pick some; the buttons then
// work on just those. Every action is the same as doing each tile by hand.
let fieldPick = new Set();
let fieldPlanting = false;
let fieldDrag = null;
function openField(f, tile = -1) {
  if (f < 0 || f >= FIELDS.length) return;
  haptic(8);
  if (showcase) { setShowcase(false); toast('Showing your own farm.'); }
  selected = -1;
  const same = sheetFor && sheetFor.kind === 'field' && sheetFor.f === f;
  sheetFor = { kind: 'field', f };
  if (!same) { fieldPick = new Set(); fieldPlanting = false; }
  if (tile >= 0 && same) fieldPick.has(tile) ? fieldPick.delete(tile) : fieldPick.add(tile);
  scene.focusOn('field', f);
  drawField(true);
}
const initials = (id) => CROPS[id].name.split(' ').map((w) => w[0]).join('');
function tileHTML(i, t, cls = '') {
  const p = state.fields[i];
  let style = '';
  let label = '';
  let more = '';
  if (p.crop) {
    const c = CROPS[p.crop];
    const f = Math.min(1, p.growth / c.growH);
    style = `--c:${c.glow};--f:${Math.round(12 + f * 88)}%`;
    label = initials(p.crop);
    if (isRipe(p)) more += ' ripe';
    else if (!(p.wetUntil > t)) more += ' dry';
  } else more += ' empty';
  const name = p.crop ? `${CROPS[p.crop].name}${isRipe(p) ? ', ripe' : ''}` : 'empty';
  return `<button class="tile${more}${cls}" style="${style}" data-tile="${i}" aria-label="Tile ${i + 1}, ${name}">${label}</button>`;
}
// What a set of tiles holds: ripe, dry (growing, unwatered), growing, empty.
function countTiles(ids, t) {
  const n = { ripe: [], dry: [], growing: [], empty: [] };
  for (const i of ids) {
    const p = state.fields[i];
    if (!p.crop) n.empty.push(i);
    else if (isRipe(p)) n.ripe.push(i);
    else { n.growing.push(i); if (!(p.wetUntil > t)) n.dry.push(i); }
  }
  return n;
}
function fieldActions(ids, t, where) {
  const n = countTiles(ids, t);
  const have = CROP_ORDER.filter((id) => (state.seeds[id] || 0) > 0);
  const chips = fieldPlanting ? `<p class="muted">Plant ${n.empty.length} empty tile${n.empty.length === 1 ? '' : 's'} ${where} with:</p>${famList('chips', have, `<div class="chips">${have.map((id) => {
    const k = Math.min(state.seeds[id], n.empty.length);
    return `<button class="chip" data-fam="${CROPS[id].family}" data-fa="plant" data-crop="${id}" style="--c:${CROPS[id].glow}">${esc(CROPS[id].name)} <i>${state.seeds[id]}</i>${k < n.empty.length ? ` <small>fills ${k}</small>` : ''}</button>`;
  }).join('') || 'No seeds. Buy some in the Shop.'}</div>`)}` : '';
  return `<div class="fa-row">
    ${where === 'on the farm' || where.startsWith('in ') && !where.includes('the paddock') && !where.includes('this section') || !n.ripe.length ? '' : '<button class="btn small fa-pick" data-fa="pick">Pick by hand</button>'}
    <button class="btn small" data-fa="harvest" ${n.ripe.length ? '' : 'disabled'}>Harvest ${n.ripe.length} ripe</button>
    <button class="btn small" data-fa="water" ${n.dry.length ? '' : 'disabled'}>Water ${n.dry.length} dry</button>
    <button class="btn small${fieldPlanting ? ' on' : ''}" data-fa="planting" ${n.empty.length ? '' : 'disabled'}>Plant ${n.empty.length} empty</button>
    <button class="btn small ghost" data-fa="clear" ${n.growing.length ? '' : 'disabled'}>Clear ${n.growing.length} growing</button>
  </div>${chips}`;
}
// Runs a batch action over tiles and says what happened. Returns true if anything changed.
function doFieldAction(act, ids, crop, fs) {
  const t = now(state);
  const n = countTiles(ids, t);
  if (act === 'harvest') {
    if (!n.ripe.length) return false;
    harvestWave(n.ripe);
    return true;
  } else if (act === 'water') {
    const k = waterMany(state, t, n.dry);
    if (!k) return false;
    haptic(15);
    sfx('water');
    splash(n.dry, 'water');
    floatFields(fs, '+50% growth', '#8ad0ff');
    toast(`Watered ${k} tile${k > 1 ? 's' : ''}. They'll grow faster for a day.`);
  } else if (act === 'plant') {
    const k = plantMany(state, t, n.empty, crop);
    if (!k) { toast('Out of seeds for that one.'); return false; }
    haptic(10);
    sfx('plant');
    splash(n.empty.slice(0, k), 'plant');
    persistOnce();
    floatFields(fs, `Planted ${CROPS[crop].name}`, CROPS[crop].glow);
    const left = n.empty.length - k;
    toast(`Planted ${k} ${CROPS[crop].name}.${left ? ` ${left} still empty: out of seed.` : ''}`);
    fieldPlanting = false;
  } else if (act === 'clear') {
    if (!n.growing.length) return false;
    if (!confirm(`Dig out ${n.growing.length} growing crop${n.growing.length > 1 ? 's' : ''}? Nothing is harvested and the seed is lost.`)) return false;
    const k = clearMany(state, t, n.growing);
    toast(`Cleared ${k} tile${k > 1 ? 's' : ''}.`);
  } else return false;
  save();
  updateHUD();
  return true;
}
// Lets the player drag a finger across tiles to pick (or unpick) them all.
function wireDragPick(box, onChange) {
  const tileUnder = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const b = el && el.closest('[data-tile]');
    return b && box.contains(b) ? +b.dataset.tile : null;
  };
  // A drag picks the whole box of tiles between where it started and the tile under the finger, so a
  // sweep from one corner to the other takes the lot. Starting on a picked tile unpicks the box instead.
  const boxPick = (i) => {
    const a = FIELD_POS[fieldDrag.start];
    const b = FIELD_POS[i];
    const f = fieldOf(fieldDrag.start);
    fieldPick.clear();
    for (const j of fieldDrag.before) fieldPick.add(j);
    for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) {
      for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) {
        const j = tileAtSquare(c, r);
        if (j < 0 || fieldOf(j) !== f) continue;
        fieldDrag.add ? fieldPick.add(j) : fieldPick.delete(j);
      }
    }
  };
  box.addEventListener('pointerdown', (e) => {
    const i = tileUnder(e);
    if (i == null) return;
    e.preventDefault();
    fieldDrag = { add: !fieldPick.has(i), start: i, last: i, before: new Set(fieldPick), id: e.pointerId };
    try { box.setPointerCapture(e.pointerId); } catch { /* fine */ }
    boxPick(i);
    onChange(false);
  });
  box.addEventListener('pointermove', (e) => {
    if (!fieldDrag || e.pointerId !== fieldDrag.id) return;
    const i = tileUnder(e);
    if (i == null || i === fieldDrag.last) return;
    fieldDrag.last = i;
    boxPick(i);
    haptic(3);
    onChange(false);
  });
  box.addEventListener('pointerup', (e) => {
    // Some pointers only report where they let go, so pick up to that tile too.
    if (fieldDrag && e.pointerId === fieldDrag.id) { const i = tileUnder(e); if (i != null && i !== fieldDrag.last) boxPick(i); }
  });
  const end = () => { if (!fieldDrag) return; fieldDrag = null; onChange(true); };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}
function drawField(force) {
  if (fieldDrag) return;
  const f = sheetFor.f;
  const F = FIELDS[f];
  if (!F) { closeSheet(); return; }
  const P = PADDOCKS[F.p];
  const t = now(state);
  const all = tilesOf(f);
  for (const i of [...fieldPick]) if (fieldOf(i) !== f) fieldPick.delete(i);
  const ids = fieldPick.size ? all.filter((i) => fieldPick.has(i)) : all;
  const key = `f${f}|${FIELDS.length}|${[...fieldPick].join(',')}|${fieldPlanting}|${JSON.stringify(state.seeds)}|${all.map((i) => { const p = state.fields[i]; return p.crop ? `${p.crop}${Math.floor((p.growth / CROPS[p.crop].growH) * 20)}${isRipe(p) ? 'r' : ''}${p.wetUntil > t ? 'w' : ''}` : '-'; }).join('')}`;
  if (!force && key === lastSheetKey) return;
  lastSheetKey = key;
  const c = countTiles(all, t);
  const sum = [c.ripe.length && `${c.ripe.length} ripe`, (c.growing.length) && `${c.growing.length} growing`, c.empty.length && `${c.empty.length} empty`].filter(Boolean).join(' · ');
  // The tiles as they lie on the ground, north at the top. A square inside the field's outline that
  // isn't one of its tiles (a lane, the rim, a tree) shows as lawn.
  const S = spanOf(all);
  const W = S.c1 - S.c0 + 1;
  let grid = '';
  for (let r = S.r0; r <= S.r1; r++) {
    for (let cc = S.c0; cc <= S.c1; cc++) {
      const i = tileAtSquare(cc, r);
      grid += i < 0 || fieldOf(i) !== f ? '<span class="tile lawn" aria-hidden="true"></span>' : tileHTML(i, t, fieldPick.has(i) ? ' sel' : '');
    }
  }
  const size = W > 16 ? ' tiny' : W > 9 ? ' small' : '';
  const where = fieldPick.size ? 'picked' : F.of > 1 ? 'in this section' : 'in the paddock';
  const cut = F.of;
  const splitRow = `<div class="fsplit"><span>Cut ${esc(P.name)} into</span><div class="seg">${SPLITS.map((n) => `<button data-split="${n}" aria-pressed="${cut === n}">${n === 1 ? 'Whole' : n}</button>`).join('')}</div></div>`;
  showSheet(`<h2>${esc(F.name)}</h2>
    <div class="fnav"><button class="btn small ghost" data-fn="-1" aria-label="Previous field">‹</button><span>${all.length} tiles · ${sum || 'all empty'}</span><button class="btn small ghost" data-fn="1" aria-label="Next field">›</button></div>
    ${fieldActions(ids, t, where)}
    <div class="fgrid${size}" style="grid-template-columns:repeat(${W},1fr)">${grid}</div>
    <div class="fpick"><span>${fieldPick.size ? `${fieldPick.size} of ${all.length} tiles picked` : `Whole ${F.of > 1 ? 'section' : 'paddock'}. Tap tiles, or drag across to pick a block.`}</span>
      <button class="btn small ghost" data-fp="all">All</button><button class="btn small ghost" data-fp="none" ${fieldPick.size ? '' : 'disabled'}>None</button></div>
    ${splitRow}`);
  const box = document.querySelector('#sheet .fgrid');
  wireDragPick(box, (done) => {
    // While the finger moves, only the tiles' outlines change; the sheet is redrawn when it lifts.
    box.querySelectorAll('[data-tile]').forEach((b) => b.classList.toggle('sel', fieldPick.has(+b.dataset.tile)));
    if (done) drawField(true);
  });
  document.querySelectorAll('#sheet [data-fp]').forEach((b) => {
    b.onclick = () => { fieldPick = b.dataset.fp === 'all' ? new Set(all) : new Set(); drawField(true); };
  });
  document.querySelectorAll('#sheet [data-fn]').forEach((b) => {
    b.onclick = () => openField((f + +b.dataset.fn + FIELDS.length) % FIELDS.length);
  });
  document.querySelectorAll('#sheet [data-split]').forEach((b) => {
    b.onclick = () => {
      const n = +b.dataset.split;
      if (n === cut) return;
      // Stay on the section that holds this field's middle tile; the crops stay where they are.
      const mid = tileAtPoint3(fieldBox(f));
      splitPaddock(state, F.p, n);
      save();
      haptic(10);
      syncFieldTags();
      updateTagText();
      toast(n === 1 ? `${P.name} is one paddock again.` : `${P.name} is now ${n} sections. Each one plants and harvests on its own.`);
      openField(Math.max(0, fieldOf(mid)));
    };
  });
  wireFieldActions(ids, [f], () => drawField(true));
}
const tileAtPoint3 = (b) => tileAtSquare(Math.round((b.x - GRID.x0) / GRID.step), Math.round((b.z - GRID.z0) / GRID.step));
function wireFieldActions(ids, fs, redraw) {
  document.querySelectorAll('#sheet [data-fa]').forEach((b) => {
    b.onclick = () => {
      const act = b.dataset.fa;
      if (act === 'pick') { startPicking(fs[0]); return; }
      if (act === 'planting') { fieldPlanting = !fieldPlanting; redraw(); return; }
      if (doFieldAction(act, ids, b.dataset.crop, fs)) redraw();
    };
  });
}

// ---------- the farm office: selling, the shop, the kitchen, animals, deals and the fair ----------
// Every part is a short list of rows with one or two buttons. Nothing here needs typing.
let officeTab = 'fields';
const money = dollars;
function openOffice(tab) {
  haptic(8);
  fieldPlanting = false;
  selected = -1;
  if (tab) officeTab = tab;
  sheetFor = { kind: 'office' };
  drawOffice();
}
function officeAct(msg, colour) {
  if (msg === null) msg = '';
  haptic(12);
  save();
  if (msg) toast(msg);
  if (colour) floatText('reactor', 0, msg.split('.')[0], colour);
  updateHUD();
  drawOffice();
}
function drawOffice() {
  const t = now(state);
  simulate(state, t);
  const E = state.econ;
  const tabs = [['fields', 'Fields'], ['sell', 'Market'], ['shop', 'Shop'], ['kitchen', 'Kitchen'], ['animals', 'Animals'], ['deals', 'Deals'], ['fair', 'Fair'], ['books', 'Books'], ['computer', 'Computer']];
  const head = `<h2>Farm office</h2>
    <p class="of-sum"><span>Cash <b>${money(state.cash)}</b></span><span>Worth <b>${money(netWorth(state))}</b></span><span>Earning <b>${money(hourly(state, t))}/h</b></span>${state.study.xp ? `<span>XP <b>${totalXP(state)}</b></span>` : ''}</p>
    <p class="muted of-season">${SEASONS[seasonOf(t)]}, week ${((weekIndex(t) % 2) + 2) % 2 + 1} of 2.${fairOpen(t) ? ' <b>The county fair is on.</b>' : ''}</p>
    <div class="seg of-tabs">${tabs.map(([k, n]) => `<button data-t="${k}" aria-pressed="${officeTab === k}">${n}</button>`).join('')}</div>`;
  const body = { fields: officeFields, sell: officeSell, shop: officeShop, kitchen: officeKitchen, animals: officeAnimals, deals: officeDeals, fair: officeFair, books: officeBooks, computer: officeComputer }[officeTab](t, E);
  const keepScroll = $('sheet').scrollTop;
  const oldMap = document.querySelector('#sheet .fieldmap');
  const keepMap = oldMap ? oldMap.scrollTop : 0;
  showSheet(head + `<div class="of-body">${body.html}</div>
    <div class="of-reset"><button class="btn ghost danger" id="ofReset">Reset farm (start again)</button>
    <p class="muted">Clears this farm, your cash and your study progress, and starts again from day one. It asks first.</p></div>`);
  $('ofReset').onclick = confirmReset;
  $('sheet').scrollTop = keepScroll;
  const newMap = document.querySelector('#sheet .fieldmap');
  if (newMap) newMap.scrollTop = keepMap;
  document.querySelectorAll('.of-tabs button').forEach((b) => { b.onclick = () => { officeTab = b.dataset.t; drawOffice(); }; });
  document.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => body.act[b.dataset.do](b.dataset.arg); });
  if (body.wire) body.wire();
}
function row(title, sub, buttons, fam = '') {
  return `<div class="of-row"${fam ? ` data-fam="${fam}"` : ''}><div class="of-what"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div><div class="of-btns">${buttons}</div></div>`;
}
const ob = (act, arg, label, on = true, cls = '') => `<button class="btn small ${cls}" data-do="${act}" data-arg="${esc(arg)}" ${on ? '' : 'disabled'}>${label}</button>`;
function trend(d) {
  return d >= 1.15 ? `<i class="up">▲ ${d.toFixed(1)}×</i>` : d <= 0.85 ? `<i class="down">▼ ${d.toFixed(1)}×</i>` : `<i>${d.toFixed(1)}×</i>`;
}

// The fields: a map of the whole farm, every field where it lies, with a dot per tile, the house
// and the Galah to find your way. Tap fields (or drag across them) to pick them; the buttons
// work on the picked fields, or on every field when none is picked.
let officePick = new Set();
// The map is drawn to scale, one square per tile, with the farm lanes between the paddocks.
const MAP = (() => {
  const xs = FIELD_POS.map((q) => q.c);
  const ys = FIELD_POS.map((q) => q.r);
  return { c0: Math.min(...xs) - 1, c1: Math.max(...xs) + 1, r0: Math.min(...ys) - 1, r1: Math.max(...ys) + 1 };
})();
const toC = (x) => (x - GRID.x0) / GRID.step;
const toR = (z) => (z - GRID.z0) / GRID.step;
// The homestead and the Galah, to find your way.
const LANDMARKS = [
  { name: 'House', x: 12.5, z: -10.5 },
  { name: 'Galah', x: -1.6, z: -26.2 },
];
function farmMapHTML(t) {
  const n1 = (v) => +v.toFixed(2);
  let rects = '';
  FIELD_POS.forEach((q, i) => {
    const p = state.fields[i];
    const f = fieldOf(i);
    const cls = [officePick.has(f) ? 'sel' : '', p && isRipe(p) ? 'r' : '', p && p.crop ? 'g' : ''].filter(Boolean).join(' ');
    rects += `<rect x="${q.c - 0.46}" y="${q.r - 0.46}" width="0.92" height="0.92" data-mf="${f}"${cls ? ` class="${cls}"` : ''}${p && p.crop ? ` style="--c:${CROPS[p.crop].glow}"` : ''}/>`;
  });
  const lanes = LANES.map((L) => `<polyline points="${L.pts.map(([x, z]) => `${n1(toC(x))},${n1(toR(z))}`).join(' ')}"/>`).join('');
  const labels = FIELDS.map((F) => {
    const b = fieldBox(F.f);
    const n = countTiles(F.tiles, t);
    const note = n.ripe.length ? `${n.ripe.length} ripe` : n.growing.length ? `${n.growing.length} growing` : 'empty';
    return `<text x="${n1(toC(b.x))}" y="${n1(toR(b.z))}" class="ml${officePick.has(F.f) ? ' sel' : ''}">${esc(F.short)}<title>${esc(F.name)}, ${F.tiles.length} tiles, ${note}</title></text>`;
  }).join('');
  const marks = LANDMARKS.map((L) => `<text x="${n1(toC(L.x))}" y="${n1(toR(L.z))}" class="mk">${L.name}</text>`).join('');
  const W = MAP.c1 - MAP.c0;
  const H = MAP.r1 - MAP.r0;
  return `<div class="fieldmap"><svg class="farmmap" viewBox="${MAP.c0} ${MAP.r0} ${W} ${H}" role="group" aria-label="Your paddocks"><g class="lanes" style="stroke-width:${n1((LANE_W * 2) / GRID.step)}">${lanes}</g><g class="tiles">${rects}</g><g class="labels">${labels}${marks}</g></svg></div>`;
}
function officeFields(t) {
  const F = state.fields;
  // Gemini's painted top-down view of the whole farm, from bare ground to the dream farm, by how much is planted.
  const plantedN = F.filter((f) => f.crop).length;
  const stage = plantedN === 0 ? 1 : plantedN < F.length * 0.3 ? 2 : plantedN < F.length * 0.7 ? 3 : 4;
  const stageFile = `art/map/stage-${stage}.jpg`;
  const stageSrc = (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[stageFile]) || stageFile;
  const stageWord = ['Bare ground', 'First shoots', 'Filling out', 'The dream farm'][stage - 1];
  const stagePic = `<figure class="farmstage"><img src="${stageSrc}" alt="Painted view of the farm from above: ${stageWord.toLowerCase()}" loading="lazy"><figcaption>${stageWord} · ${plantedN} of ${F.length} tiles growing</figcaption></figure>`;
  // The mix: what share of the planted ground each crop has, with a warning past a quarter.
  const planted = {};
  state.plots.concat(F).forEach((p) => { if (p.crop) planted[p.crop] = (planted[p.crop] || 0) + 1; });
  const mix = Object.keys(planted).sort((a, b) => planted[b] - planted[a]).map((id) => {
    const g = glut(state, id);
    return `<span class="mix${g < 1 ? ' over' : ''}" style="--c:${CROPS[id].glow}">${esc(CROPS[id].name)} ${Math.round(plantedShare(state, id) * 100)}%${g < 1 ? ` · price ×${g.toFixed(2)}` : ''}</span>`;
  }).join('');
  const fs = officePick.size ? [...officePick].sort((a, b) => a - b) : FIELDS.map((Q) => Q.f);
  const ids = fs.flatMap((f) => tilesOf(f));
  const where = officePick.size ? `in ${fs.length === 1 ? FIELDS[fs[0]].name : `${fs.length} paddocks`}` : 'on the farm';
  const emptyN = F.filter((q) => !q.crop && q.lastCrop).length;
  // Each crop growing in the picked paddocks (or the whole farm), with its own buttons.
  const cropIds = (id) => ids.filter((i) => F[i].crop === id);
  const byCrop = CROP_ORDER.filter((id) => ids.some((i) => F[i].crop === id)).map((id) => {
    const n = countTiles(cropIds(id), t);
    const bits = [n.ripe.length && `${n.ripe.length} ripe`, n.growing.length && `${n.growing.length} growing`, n.dry.length && `${n.dry.length} dry`].filter(Boolean).join(' · ');
    return row(`<i class="cdot" style="--c:${CROPS[id].glow}"></i>${esc(CROPS[id].name)}`, bits,
      ob('cropDo', `harvest:${id}`, 'Harvest', n.ripe.length > 0) + ob('cropDo', `water:${id}`, 'Water', n.dry.length > 0) + ob('cropDo', `clear:${id}`, 'Clear', n.growing.length > 0, 'ghost'));
  }).join('');
  const pickLine = officePick.size
    ? `${officePick.size === 1 ? FIELDS[fs[0]].name : `${officePick.size} paddocks`} picked.`
    : 'The whole farm. Tap paddocks on the map, or drag across them, to pick some.';
  return {
    html: `${stagePic}${farmMapHTML(t)}
      <div class="fpick"><span>${pickLine}</span>${officePick.size === 1 ? ob('openField', fs[0], 'Open') : ''}${ob('pickNone', '', 'None', officePick.size > 0, 'ghost')}</div>
      ${fieldActions(ids, t, where)}
      <div class="row">${ob('replant', '1', `Replant ${emptyN} with what grew last`, emptyN > 0, 'ghost')}</div>
      ${byCrop ? `<h3 class="of-h">Crop by crop ${where}</h3>${byCrop}` : ''}
      ${mix ? `<p class="mixes">${mix}</p>` : ''}
      <p class="muted">A mix pays best. Past a quarter of the ground, a crop floods the market. The same crop twice tires the soil, and each week's pest only hits one kind of crop.</p>`,
    act: {
      openField: (f) => { officePick = new Set(); openField(+f); },
      pickNone: () => { officePick = new Set(); drawOffice(); },
      cropDo: (arg) => { const [act, id] = arg.split(':'); if (doFieldAction(act, cropIds(id), null, fs)) drawOffice(); },
      replant: () => { const n = replantEmpty('fields'); officeAct(n ? `Replanted ${n} tile${n === 1 ? '' : 's'} with what grew there last.` : 'No seeds for what grew there last.'); },
    },
    wire: () => {
      wireFieldActions(ids, fs, () => drawOffice());
      // Tap a field to pick it; drag across fields to pick (or unpick) them all.
      const box = document.querySelector('#sheet .farmmap');
      if (!box) return;
      let drag = null;
      const under = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const b = el && el.closest('[data-mf]'); return b && box.contains(b) ? +b.dataset.mf : null; };
      const show = () => box.querySelectorAll('[data-mf]').forEach((b) => b.classList.toggle('sel', officePick.has(+b.dataset.mf)));
      box.addEventListener('pointerdown', (e) => {
        const f = under(e);
        if (f == null) return;
        e.preventDefault();
        drag = { add: !officePick.has(f), seen: new Set([f]), id: e.pointerId };
        try { box.setPointerCapture(e.pointerId); } catch { /* fine */ }
        drag.add ? officePick.add(f) : officePick.delete(f);
        haptic(6);
        show();
      });
      box.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const f = under(e);
        if (f == null || drag.seen.has(f)) return;
        drag.seen.add(f);
        drag.add ? officePick.add(f) : officePick.delete(f);
        haptic(3);
        show();
      });
      const end = () => { if (!drag) return; drag = null; drawOffice(); };
      box.addEventListener('pointerup', end);
      box.addEventListener('pointercancel', end);
    },
  };
}

// Fill empty beds or tiles with whatever grew there last, while the seeds last.
function replantEmpty(where) {
  const t = now(state);
  let n = 0;
  list(state, where).forEach((p, i) => { if (!p.crop && p.lastCrop && plant(state, t, i, p.lastCrop, where)) n++; });
  return n;
}

function officeSell(t) {
  const G = gazette(t);
  const O = outlook(t);
  const paper = `<div class="gz"><b>The Glowstead Gazette</b>
    <p>Editor's tip: <b>${esc(good(G.tip).name)}</b> is the one to grow. ${G.glut !== G.tip ? `Last week's tip, ${esc(good(G.glut).name)}, is in glut.` : ''}</p>
    <p>${esc(G.pestName)} are about: ${G.pest} crops lose 30% at harvest this week.</p>
    <p>${esc(G.budget.head)}. ${esc(G.budget.text)}</p>
    <p>The cash rate is ${G.cashRate.toFixed(2)}%, so the co-op lends at ${(G.loanRate * 100).toFixed(1)}% a week.</p>
    <p><i>On the land:</i> ${esc(G.lesson)}</p>
    <div class="gz-ahead"><b>The week ahead</b>
    ${O.headlines.map((h) => `<p class="gz-head">${esc(h)}</p>`).join('')}
    <p>Whispers at the co-op: buyers will be after <b>${esc(good(O.tip).name)}</b> next week${O.glutNext !== O.tip ? `, and this week's tip, ${esc(good(O.glutNext).name)}, will be in glut` : ''}.</p>
    <p>${esc(O.pestName)} are expected next week, so ${O.pest} crops coming in then will be light.</p>
    <p>${O.newSeason ? `${esc(O.season)} starts next week. The talk in Canberra: ${esc(O.budget.head.toLowerCase())}. ${esc(O.budget.text.replace('this season', 'next season'))}` : `This season's budget holds for one more week.`}</p>
    <p>The cash rate is reviewed ${O.reviewIn === 1 ? 'next week' : `in ${O.reviewIn} weeks`}. ${O.rateMove === 'hold' ? 'Economists expect it to hold.' : `Economists expect it to go ${O.rateMove}.`}</p>
    <p>Blake's restaurant will want ${O.blake.map((id) => esc(good(id).name)).join(', ')} next week.</p></div></div>`;
  const priced = CROP_ORDER.filter((id) => !CROPS[id].prize && knownCrop(id)).concat(furtherKnown(state));
  const prices = priced.concat(['egg', 'milk', 'pear', 'flour', 'bread', 'cheese', 'soup'])
    .map((id) => `<span class="pr" data-fam="${cropInfo(id) ? cropInfo(id).family : ''}"><b>${esc(good(id).name)}</b> ${money(good(id).price * demand(t, id) * glut(state, id) * glow(state))} ${trend(demand(t, id))}</span>`).join('');
  const items = Object.entries(state.crate).filter(([, n]) => n > 0);
  const wants = miseWants(t);
  const rows = items.map(([id, n]) => {
    const g = good(id);
    const blake = wants.includes(id) && miseRoom(state, t, id) > 0;
    const bq = Math.min(n, miseRoom(state, t, id));
    return row(`${esc(g.name)} <span class="of-n">×${n}</span>`, `Market this week ${trend(demand(t, id))}`,
      ob('stall', id, `Stall ${money(quote(state, t, id, n, 'stall'))}`) + ob('market', id, `Market ${money(quote(state, t, id, n, 'market'))}`)
      + (blake ? ob('blake', id, `Blake ${money(Math.round(g.price * MISE_PREMIUM * glow(state) * bq))}`, true, 'of-blake') : ''));
  }).join('');
  const pk = state.econ.pumpkins.length ? `<p class="muted">${state.econ.pumpkins.length} prize pumpkin${state.econ.pumpkins.length > 1 ? 's' : ''} waiting for the fair (heaviest ${Math.max(...state.econ.pumpkins)} kg).</p>` : '';
  return {
    html: `${paper}<h3>Your crate</h3>${items.length ? rows : '<p>The crate is empty. Harvest something first.</p>'}${pk}
      <h3>Today's prices</h3>${famList('prices', priced, `<div class="prices">${prices}</div>`)}
      <p class="muted">The stall pays a steady ${state.town.built.stall ? '90%, thanks to Merv' : '80%'}. The market pays this week's price, and it drops the more you sell. Nothing spoils, so you can keep crops for a better week. Blake's restaurant wants ${wants.map((id) => esc(good(id).name)).join(', ')} this week, at a quarter over the usual.</p>`,
    act: {
      stall: (id) => { const d = sell(state, now(state), id, state.crate[id], 'stall'); officeAct(`Sold at the stall for ${money(d)}.`); },
      market: (id) => { const d = sell(state, now(state), id, state.crate[id], 'market'); officeAct(`Sold at the market for ${money(d)}.`); },
      blake: (id) => { const d = supplyMise(state, now(state), id, state.crate[id]); writeMise(); officeAct(`Sent to Blake's kitchen for ${money(d)}.`); },
    },
  };
}

function officeShop(t, E) {
  const ids = CROP_ORDER.filter((id) => inShop(id, t, state));
  const rows = ids.map((id) => {
    const c = CROPS[id];
    const odd = c.season != null ? ' <span class="of-tag">this season only</span>' : '';
    return row(`${cropArt(id)}${esc(c.name)}${odd}`, `${formatDuration(c.growH)} · sells ~${money(c.price * glow(state))} · you have ${state.seeds[id] || 0}`,
      ob('seed', `${id}:1`, `1 for ${money(seedPrice(id, t))}`, state.cash >= seedPrice(id, t)) + ob('seed', `${id}:5`, `5 for ${money(seedPrice(id, t) * 5)}`, state.cash >= seedPrice(id, t) * 5)
      + (cardFor(id) ? ob('card', id, 'Crop card', true, 'ghost') : ''), c.family);
  }).join('');
  return {
    html: `<h3>Seeds</h3>${famList('shop', ids, rows)}<p class="muted">Rotate: the same kind of crop twice on a tile tires the soil. Beans feed it, and Saltbush Basil helps the tiles beside it.</p>`,
    act: {
      seed: (arg) => { const [id, n] = arg.split(':'); if (buySeeds(state, now(state), id, +n)) officeAct(`Bought ${n} ${CROPS[id].name} seed${n > 1 ? 's' : ''}.`); },
      card: (id) => {
        const cc = cardFor(id);
        if (!cc) return;
        showModal(`<button class="sheet-close" id="ccClose" aria-label="Close">×</button>${cropCardHTML(cc)}<div class="row"><button class="btn" id="ccBack">Back to the shop</button></div>`);
        $('ccClose').onclick = closeModal;
        $('ccBack').onclick = closeModal;
      },
    },
  };
}

function officeKitchen() {
  const rows = Object.entries(RECIPES).map(([rid, R]) => {
    const needs = Object.entries(R.needs).map(([id, n]) => `${n} ${esc(good(id).name)} (${state.crate[id] || 0})`).join(' + ');
    return row(`${esc(R.name)}`, `${needs} → 1 ${esc(good(R.makes).name)}, worth ~${money(good(R.makes).price * glow(state))}`, ob('cook', rid, 'Make', canCook(state, rid)) + ob('cookAll', rid, 'All', canCook(state, rid)));
  }).join('');
  return {
    html: `${rows}<p class="muted">Turning raw crops into food is worth more than selling them raw. Eggs and milk come from the animals.</p>`,
    act: {
      cook: (rid) => { if (cook(state, now(state), rid)) officeAct(`Made 1 ${good(RECIPES[rid].makes).name}.`); },
      cookAll: (rid) => { let n = 0; while (cook(state, now(state), rid)) n++; officeAct(`Made ${n} ${good(RECIPES[rid].makes).name}.`); },
    },
  };
}

function officeAnimals(t, E) {
  const rows = Object.entries(ANIMALS).map(([k, A]) => {
    const n = animalCount(state, k);
    let sub = `${n} of ${A.max}. ${k === 'trees' ? `A pear a day each, once grown (${formatDuration(A.growH)} of power).` : `One ${good(A.good).name.toLowerCase().replace(/s$/, '')} every ${A.everyH} hours each.`}`;
    if (k === 'trees' && n) sub += ` ${E.animals.trees.filter((a) => a >= A.growH).length} fruiting.`;
    return row(esc(A.name), sub, ob('buy', k, `Buy ${money(A.price)}`, n < A.max && state.cash >= A.price));
  }).join('');
  return {
    html: `${rows}<p class="muted">They live off the land and work while Mabel hums, which is always.</p>`,
    act: { buy: (k) => { if (buyAnimal(state, now(state), k)) officeAct(`A new ${ANIMALS[k].one} for the farm.`); } },
  };
}

function officeDeals(t, E) {
  const open = E.contracts.filter((c) => !c.done);
  const taken = new Set(E.contracts.map((c) => c.id));
  const offerRows = offers(t).filter((o) => !taken.has(o.id)).map((o) => row(`${o.qty} ${esc(good(o.good).name)} for ${money(contractPay(state, o))}`, `Deliver by Sunday night. Miss it and the fee is ${money(o.price * 0.1)}.`, ob('accept', o.id, 'Accept'))).join('');
  const openRows = open.map((c) => row(`${c.qty} ${esc(good(c.good).name)} for ${money(contractPay(state, c))}`, `You have ${state.crate[c.good] || 0}. Due ${c.week === weekIndex(t) ? 'Sunday night' : 'now'}.`, ob('deliver', c.id, 'Deliver', (state.crate[c.good] || 0) >= c.qty))).join('');
  const covered = E.insured === weekIndex(t);
  return {
    html: `<h3>Forward contracts</h3>${openRows}${offerRows || (openRows ? '' : '<p class="muted">No more offers this week.</p>')}
      <p class="muted">A fixed price now, whatever the market does.</p>
      <h3>Storm cover</h3>
      ${row(covered ? 'Covered this week' : 'Not covered', `${money(INSURE_PREMIUM)} a week. Pays ${money(INSURE_PAYOUT)} for each dust storm while crops grow. Storms halve growth.`,
        covered ? ob('renew', E.renew ? '0' : '1', E.renew ? 'Stop renewing' : 'Renew weekly', true, 'ghost') : ob('insure', '1', `Cover ${money(INSURE_PREMIUM)}`, state.cash >= INSURE_PREMIUM))}
      ${officeLessons('cover')}
      <h3>Tractor</h3>
      ${E.tractor ? row(E.loan > 0 ? `Loan ${money(E.loan)}` : 'Tractor paid off', E.loan > 0 ? `${(loanRate(t) * 100).toFixed(1)}% interest a week, set by the cash rate. One more crop from every harvest.` : 'One more crop from every harvest.',
        E.loan > 0 ? ob('repay', '50', 'Repay $50', state.cash >= 1) + ob('repay', 'all', 'Repay all', state.cash >= 1) : '')
        : row(`Tractor ${money(TRACTOR_PRICE)}`, `One more crop from every harvest. Pay cash, or borrow at ${(loanRate(t) * 100).toFixed(1)}% a week.`, ob('tractor', 'cash', 'Pay cash', state.cash >= TRACTOR_PRICE) + ob('tractor', 'loan', 'Borrow'))}
      ${officeLessons('tractor')}
      <p class="muted">The picker and the market runner have hung up their hats. The machines in the Works do their jobs now, and they don’t want wages.</p>`,
    act: {
      accept: (id) => { const o = offers(now(state)).find((x) => x.id === id); if (o && acceptContract(state, now(state), o)) officeAct('Contract signed with the co-op.'); },
      deliver: (id) => { if (deliver(state, now(state), id)) officeAct('Delivered. The co-op paid up.'); },
      insure: () => { if (insure(state, now(state), false)) officeAct('Covered for this week.'); },
      renew: (v) => { E.renew = v === '1'; officeAct(v === '1' ? 'Cover will renew each Monday while there is cash.' : 'Cover ends on Sunday.'); },
      tractor: (how) => { if (buyTractor(state, now(state), how === 'loan')) officeAct(how === 'loan' ? 'Tractor bought on a loan.' : 'Tractor bought outright.'); },
      repay: (v) => { const d = repay(state, now(state), v === 'all' ? Infinity : 50); if (d) officeAct(`Repaid ${money(d)}.`); },
      lesson: (id) => startLesson(id, () => drawOffice()),
    },
  };
}

function officeFair(t, E) {
  const nf = new Date(nextFair(t));
  const best = E.pumpkins.length ? Math.max(...E.pumpkins) : 0;
  const open = fairOpen(t);
  const entered = E.fairs[weekIndex(t)];
  let html;
  if (open && entered) html = `<p>You entered a ${entered.kg} kg pumpkin and came ${['first', 'second', 'third'][entered.place] || 'fourth'}.${entered.prize ? ` ${entered.ribbon}, and ${money(entered.prize)}.` : ''}</p>`;
  else if (open) html = `<p><b>The fair is on.</b> The heaviest pumpkins so far: ${rivals(t).map((k) => `${k} kg`).join(', ')}.</p>
    ${row(best ? `Your best: ${best} kg` : 'No prize pumpkin yet', best ? 'Enter it for a ribbon and prize money.' : 'Grow a Prize Pumpkin in time for the next fair.', ob('enter', '1', 'Enter', !!best))}`;
  else html = `<p>The next county fair is ${nf.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}.</p>
    <p class="muted">${best ? `Your heaviest pumpkin so far is ${best} kg.` : 'A Prize Pumpkin takes a week to grow. Rich soil and watering make it heavier.'}</p>`;
  const rib = E.ribbons.length ? `<h3>Ribbons</h3><p>${E.ribbons.map((r) => `${esc(r.ribbon)} (${r.kg} kg)`).join(', ')}</p>` : '';
  return {
    html: `${html}<p class="muted">Prizes: ${PRIZES.map((p) => money(p * glow(state))).join(', ')} for first, second and third.</p><p class="muted">The Show’s judged the same Saturday. Its classes are in Town, under What’s on.</p>${rib}`,
    act: { enter: () => { const r = enterFair(state, now(state)); if (r) officeAct(r.ribbon ? `${r.ribbon}! ${money(r.prize)} for a ${r.kg} kg pumpkin.` : `${r.kg} kg wasn't quite enough this time.`); } },
  };
}

// The books: profit and loss for the week, cash in and out by day, and what the farm owns.
function officeBooks(t) {
  const B = books(state, t);
  const L = books(state, t, weekIndex(t) - 1);
  const bal = balance(state);
  const days = cashDays(state, t);
  const top = Math.max(10, ...days.map((d) => Math.max(d.in, d.out)));
  const chart = `<div class="cashchart">${days.map((d) => `<div class="cd"><i class="in" style="height:${(d.in / top) * 100}%"></i><i class="out" style="height:${(d.out / top) * 100}%"></i><span>${new Date(d.at + 12 * 3600 * 1000).toLocaleDateString('en-AU', { weekday: 'narrow' })}</span></div>`).join('')}</div>`;
  const line = (a, b, cls = '') => `<div class="bk${cls ? ` ${cls}` : ''}"><span>${a}</span><b>${b}</b></div>`;
  const pl = Object.entries(B.income).map(([k, v]) => line(INCOME[k], money(v))).join('')
    + Object.entries(B.costs).map(([k, v]) => line(COSTS[k], `−${money(v)}`)).join('');
  return {
    html: `<h3>Cash in and out, last 7 days</h3>${chart}
      <p class="muted">Green is money in, red is money out. Farms spend first and get paid at harvest, so the gaps are normal.</p>
      <h3>This week's profit and loss</h3>
      ${pl || '<p class="muted">Nothing yet this week.</p>'}
      ${line('Profit', `${B.profit < 0 ? '−' : ''}${money(Math.abs(B.profit))}`, 'tot')}
      ${line('Cash change', `${B.net < 0 ? '−' : ''}${money(Math.abs(B.net))}`, 'tot')}
      <p class="muted">Profit and cash differ: a tractor or a tile is cash out but not a cost, because you still own it. Loan interest is a cost that takes no cash until you repay.${L.rows.length ? ` Last week's profit was ${L.profit < 0 ? '−' : ''}${money(Math.abs(L.profit))}.` : ''}</p>
      <h3>Balance sheet</h3>
      ${line('Cash', money(bal.cash))}${line('Stock in the crate', money(bal.stock))}${line('Crops still growing', money(bal.growing))}${line('Tractor, animals and land', money(bal.kit))}
      ${line('Owes on the loan', `−${money(bal.loan)}`)}${line('Equity (what is yours)', money(bal.equity), 'tot')}`,
    act: {},
  };
}

// The shed computer: tap a condition and an action together, see the code, and let it run the fields.
let draftRule = { when: 'ripe', then: 'harvest', crop: 'wheat' };
let draftQuery = { agg: 'sum', kind: 'sales' };
let queryOut = null;
function officeComputer() {
  const t = now(state);
  const R = state.econ.rules || [];
  const C = challengeFor(t);
  const done = challengeDone(state, t);
  const weekly = `<div class="challenge${done ? ' done' : ''}"><b>This week's challenge</b><p>${esc(C.ask)}</p>
    <p class="muted">${done ? `Done. +${CHALLENGE_XP} XP. A new one comes on Monday.` : `Worth ${CHALLENGE_XP} XP. A new one every Monday.`}</p></div>`;
  const qpick = (kind, opts, lab) => opts.map((k) => `<button class="chip${draftQuery[kind] === k ? ' on' : ''}" data-do="qset" data-arg="${kind}:${k}">${lab(k)}</button>`).join('');
  const query = `<h3>Ask the books (SQL)</h3>
      <div class="chips">${qpick('agg', Object.keys(QUERY_AGGS), (k) => QUERY_AGGS[k])}</div>
      <div class="chips">${qpick('kind', QUERY_KINDS, (k) => `'${k}'`)}</div>
      <pre class="code-box">${esc(querySQL(draftQuery))}</pre>
      <div class="row">${ob('query', '1', 'Run query')}</div>
      ${queryOut != null ? `<pre class="code-box out">${esc(queryOut)}</pre>` : ''}`;
  const err = checkRule(draftRule);
  const pick = (kind, obj, lab) => Object.keys(obj).map((k) => `<button class="chip${draftRule[kind] === k ? ' on' : ''}" data-do="set" data-arg="${kind}:${k}">${lab(k)}</button>`).join('');
  const crops = draftRule.then === 'plant' ? `<p class="muted">Which crop?</p><div class="chips">${CROP_ORDER.filter((id) => !CROPS[id].prize && knownCrop(id)).map((id) => `<button class="chip${draftRule.crop === id ? ' on' : ''}" data-fam="${CROPS[id].family}" data-do="set" data-arg="crop:${id}" style="--c:${CROPS[id].glow}">${esc(CROPS[id].name)}</button>`).join('')}</div>` : '';
  return {
    html: `${weekly}<h3>Rules for the fields</h3><p class="muted">The old shed computer runs simple rules over your fields every time you open the farm. Tap the pieces to write one.</p>
      <p class="muted">When</p><div class="chips">${pick('when', WHENS, (k) => esc(WHENS[k].say))}</div>
      <p class="muted">Do</p><div class="chips">${pick('then', THENS, (k) => k)}</div>${crops}
      <pre class="code-box">${esc(ruleCode(draftRule))}</pre>
      ${err ? `<p class="code-err">${esc(err)}</p>` : '<p class="code-ok">Compiles. Ready to run.</p>'}
      <div class="row">${ob('add', '1', 'Save rule', !err && R.length < MAX_RULES)}${ob('run', '1', 'Run now', R.length > 0, 'ghost')}</div>
      <h3>Saved rules (${R.length} of ${MAX_RULES})</h3>
      ${R.map((r, k) => row(`<code>${esc(ruleCode(r).replace(/\s+/g, ' '))}</code>`, '', ob('del', k, 'Delete', true, 'ghost'))).join('') || '<p class="muted">None yet.</p>'}
      ${query}`,
    act: {
      set: (arg) => { const [k, v] = arg.split(':'); draftRule[k] = v; drawOffice(); },
      add: () => {
        if (!addRule(state, draftRule)) return;
        officeAct(tryChallenge(state, now(state)) ? `Rule saved, and that's this week's challenge done. +${CHALLENGE_XP} XP.` : 'Rule saved. It runs each time you open the farm.');
      },
      qset: (arg) => { const [k, v] = arg.split(':'); draftQuery[k] = v; queryOut = null; drawOffice(); },
      query: () => {
        const v = runQuery(state, now(state), draftQuery);
        queryOut = `${QUERY_AGGS[draftQuery.agg]}\n${draftQuery.agg === 'sum' ? `${v < 0 ? '-' : ''}$${Math.abs(v).toFixed(2)}` : v}\n(1 row)`;
        officeAct(tryChallenge(state, now(state), draftQuery) ? `Correct, that's this week's challenge done. +${CHALLENGE_XP} XP.` : null);
      },
      run: () => { const d = runRules(state, now(state)); officeAct(`The rules harvested ${d.harvest}, watered ${d.water} and planted ${d.plant}.`); },
      del: (k) => { state.econ.rules.splice(+k, 1); officeAct('Rule deleted.'); },
    },
  };
}

// Deliveries to Blake, for the Mise restaurant game to read later (same website, same phone).
function writeMise() {
  try {
    const old = JSON.parse(store.getItem('glowstead-to-mise') || '{}');
    old.updated = now(state);
    old.week = state.econ.mise.week;
    old.thisWeek = state.econ.mise.n;
    store.setItem('glowstead-to-mise', JSON.stringify(old));
  } catch (e) { /* fine */ }
}
$('actOffice').onclick = () => openOffice();

// ---------- welcome back ----------
let plantHintDue = false; // set by the first welcome: closing it shows the planting hint once
// look: 'welcome' sits the card low with a light backdrop, so the farm stays in view.
function showModal(html, look) {
  $('modalCard').innerHTML = html;
  $('modal').classList.toggle('welcoming', look === 'welcome');
  $('modalCard').classList.toggle('welcome', look === 'welcome');
  $('modal').classList.toggle('built', look === 'built');
  $('modal').classList.toggle('post', look === 'post'); // a letter, on its own paper
  $('modalCard').classList.toggle('almanac', look === 'almanac');
  $('modal').hidden = false;
}
function closeModal() {
  $('modal').hidden = true;
  if (plantHintDue) { plantHintDue = false; setTimeout(plantHint, 500); }
  else if (flatNoteDue) { flatNoteDue = false; flatNote(); }
}
// Said once a session when there's no 3D picture, after any card in the way is closed.
let flatNoteDue = false;
function flatNote() {
  toast('This browser can’t show the farm in 3D. Everything else works: use the bottom bar and the Farm office.', 9000);
}
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) closeModal(); });

function welcomeBack(awayH, result) {
  const t = now(state);
  const lines = [];
  const ripe = state.plots.concat(state.fields).filter(isRipe).length;
  if (running(state, 'rover')) { if (ripe) lines.push(`${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe and waiting.`); } else if (result.ripened.length) lines.push(`${result.ripened.length} crop${result.ripened.length > 1 ? 's' : ''} ripened while you were gone.`);
  else if (ripe) lines.push(`${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe and waiting.`);
  const count = (n, one) => `${n.toLocaleString('en-AU')} ${one}${n === 1 ? '' : 's'}`;
  const picked = Object.entries(result.picked || {}).sort((a, b) => b[1] - a[1]);
  if (picked.length) lines.push(`The Rustler picked and replanted: ${picked.slice(0, 3).map(([id, n]) => `${n.toLocaleString('en-AU')} ${CROPS[id].name}`).join(', ')}${picked.length > 3 ? ` and ${count(picked.length - 3, 'other crop')}` : ''}.`);
  if (result.sown) lines.push(`It also planted ${count(result.sown, 'bare tile')}.`);
  if (result.vanPaid) lines.push(`The van sold ${count(result.vanSold, 'thing')} for ${money(result.vanPaid)}.`);
  const brought = Object.entries(result.further || {}).sort((a, b) => b[1] - a[1]);
  if (brought.length) lines.push(`From further out came ${brought.slice(0, 3).map(([id, n]) => `${n.toLocaleString('en-AU')} ${good(id).name}`).join(', ')}${brought.length > 3 ? ` and ${count(brought.length - 3, 'other thing')}` : ''}.`);
  if (result.fell) lines.push(`The kelpie brought in ${count(result.fell, 'windfall')}.`);
  if (result.dropIns) lines.push(result.dropIns === 1 ? 'A neighbour dropped in to lend a hand.' : `${result.dropIns} neighbours dropped in to lend a hand.`);
  const made = Object.entries(result.made || {}).map(([id, n]) => `${n} ${good(id).name.toLowerCase()}`);
  if (made.length) lines.push(`The animals and trees gave ${made.join(', ')}.`);
  if (result.storms) lines.push(`${result.storms} dust storm${result.storms > 1 ? 's' : ''} slowed things down${result.paid ? `, and storm cover paid $${result.paid}` : ''}.`);
  const rd = result.rules || {};
  if (rd.harvest || rd.water || rd.plant) lines.push(`Your shed computer's rules harvested ${rd.harvest}, watered ${rd.water} and planted ${rd.plant} tiles.`);
  if (result.plates) lines.push(`The Galah sold ${result.plates} plate${result.plates > 1 ? 's' : ''} of your cooking for ${money(result.platesPaid)}.`);
  for (const n of result.notes || []) lines.push(n);
  lines.push('Mabel hummed along the whole time.');
  // One-tap choices: sell or keep, replant, study.
  // With the van running, only what's ready to go counts as spare; the rest is held for orders.
  const value = running(state, 'van') ? 0 : stallValue(state);
  const replantable = state.plots.concat(state.fields).filter((p) => !p.crop && p.owned !== false && p.lastCrop && (state.seeds[p.lastCrop] || 0) > 0).length;
  const choices = [];
  if (value > 0) choices.push(`<button class="btn ghost" id="wbSell">Sell the crate at the stall (${money(value)})</button>`, '<button class="btn ghost" id="wbMarket">Check the market first</button>');
  if (replantable) choices.push(`<button class="btn ghost" id="wbReplant">Replant ${replantable} empty tile${replantable > 1 ? 's' : ''}</button>`);
  // Orders and the town plan want what's in the crate, so carrying on is the main choice, not selling.
  choices.unshift('<button class="btn" id="wbOk">Back to it</button>');
  const earned = (result.vanPaid || 0) + (result.platesPaid || 0);
  if (worksUI.ready()) choices.splice(1, 0, '<button class="btn ghost" id="wbWorks">Spend some in the Works</button>');
  const quip = awayH > 72 ? 'The paddock kept busy. It did not write.' : 'The kettle is where you left it.';
  showModal(`<h2>While you were away</h2>
    <p>You were away ${formatDuration(awayH)}.</p>
    ${earned ? `<p class="wb-earned"><b id="wbCount">${money(earned)}</b><span>earned while you were out</span></p>` : ''}
    <ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <p class="quip">${quip}</p>
    <div class="wb-choices">${choices.join('')}</div>`);
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  const hide = (id) => { const el = $(id); if (el) el.hidden = true; };
  on('wbWorks', () => { closeModal(); worksUI.open('works'); });
  if (earned) countUp($('wbCount'), earned);
  on('wbOk', closeModal);
  on('wbSell', () => { const d = sellAllAtStall(state, now(state)); save(); updateHUD(); toast(`Sold the crate at the stall for ${money(d)}.`); hide('wbSell'); hide('wbMarket'); });
  on('wbMarket', () => { closeModal(); openOffice('sell'); });
  on('wbReplant', () => { const n = replantEmpty('fields'); save(); updateHUD(); toast(`Replanted ${n}.`); hide('wbReplant'); });
}

// Runs a figure up from nothing, for the good news.
function countUp(el, to) {
  if (!el || calm) return;
  const from = performance.now();
  const go = () => {
    const k = Math.min(1, (performance.now() - from) / 1100);
    el.textContent = money(to * (1 - (1 - k) ** 3));
    if (k < 1 && el.isConnected) requestAnimationFrame(go);
  };
  go();
}

// First visit: a short welcome over the farm. The full explanation lives in the Field guide.
function firstVisit() {
  plantHintDue = true;
  showModal(`<h2 class="welcome-title">Welcome to the farm</h2>
    <p class="welcome-line">A small farm, a fusion reactor and a town that needs feeding. Somebody left a corner ripe for you.</p>
    <button class="btn big" id="fvGo">Pick my first crop</button>
    <button class="link-btn" id="fvGuide">Field guide</button>
    <p class="quip">Please do not lick the produce.</p>`, 'welcome');
  $('fvGo').onclick = closeModal;
  $('fvGuide').onclick = () => fieldGuide(true);
}

// The Field guide: how the farm works. Opened from the welcome, and any time from the shed (Menu).
function fieldGuide(fromWelcome) {
  showModal(`<button class="sheet-close" id="fgClose" aria-label="Close">×</button>
    <h2>Field guide</h2>
    <p>A sleepy country town where a few locals with a shed full of tools and a clever computer cracked fusion. Now the town runs off-grid on Mabel, the little fusion reactor out the back, and her glow grows crops nobody has seen before. Bigger, faster, and a bit luminous.</p>
    <p>That patch of green round the farm is their work too. They bioengineered the soil, and within reach of the homestead the dust has turned back into ground that grows things again. Every bit of it can be planted.</p>
    <ul>
      <li>Mabel runs on her own, day and night, and nothing here ever needs you in a hurry.</li>
      <li><b>The Works</b> has the machines. The Rustler picks and replants, the van sells, and both keep going while you’re away. Spend what they earn on making them better.</li>
      <li><b>The line:</b> once the town has its Railway halt, send the machines down the track to light up the next town. You start the machines again, and everything you sell is worth more for good.</li>
      <li><b>Helping hands:</b> a neighbour drops in about once a day. Use them on an order, where they bring half, or on the next place in town.</li>
      <li><b>Study</b> is an extra, never a chore. Each right answer earns XP, a small grant and a point of goodwill, and every ${HAND_EVERY} bring another helping hand. If it’s not for you, hide it from the menu.</li>
      <li><b>To plant:</b> tap Plant all on the bottom bar and pick a crop. Tap Water all to speed it up, and Harvest all when it’s ripe. To work one paddock, tap it on the farm. The Farm office has the market and the rest.</li>
      <li>Grow a mix. One crop everywhere floods the market and tires the soil.</li>
      <li>Nothing dies, and the farm keeps growing while you're away.</li>
      <li>To start over, tap the menu button (three lines, top of the screen) and choose Reset farm. It's also at the foot of the Farm office. Both ask first.</li>
      <li><b>Nell</b> sits above the bottom bar and says what’s worth doing next. Her button does it. Tap her face for the order board and the town.</li>
      <li><b>Orders</b> pay better than the market and earn goodwill. Goodwill, cash and crops build the town up the road, and each place brings somebody back and something useful.</li>
      <li><b>Letters</b> come a few a day once the stall is up. Everybody in town has a story, and Nell has a long one. Letters keep, so nothing is missed. They’re under Town.</li>
      <li><b>Sparks</b> turn up when you pick. They run the splicing bench, where two crops make a new one, and the forest, where one crop makes an enormous one.</li>
      <li>Swipe to flick between the farm's cameras.</li>
    </ul>
    <p class="quip">Please do not lick the produce.</p>
    <div class="row"><button class="btn" id="fgGo">${fromWelcome ? 'Enter the farm' : 'Back to the farm'}</button><button class="btn ghost" id="fgCards">Crop cards</button></div>`);
  $('fgClose').onclick = closeModal;
  $('fgGo').onclick = closeModal;
  $('fgCards').onclick = () => cropCards(fromWelcome);
}

// ---------- crop cards: real Australian crops, a farming fact each, and what Mabel says ----------
function cropCardHTML(cc) {
  const here = cc.game && CROPS[cc.game];
  return `<article class="crop-card">
    <div class="cc-pic"><img src="art/crop-cards/${esc(cc.pic)}.webp" alt="" width="360" height="360" loading="lazy" decoding="async"></div>
    <h3>${esc(cc.name)}${here ? ` <span class="cc-tag">grown here as ${esc(here.name)}</span>` : ''}</h3>
    <p>${esc(cc.desc)}</p>
    <p class="muted">${esc(cc.season)} About ${esc(cc.days)} days on a real farm.</p>
    <p class="cc-fact"><b>Farming fact</b> ${esc(cc.fact)}</p>
    <p class="quip">Mabel: “${esc(cc.mabel)}”</p>
  </article>`;
}
// A crop's farming fact where the player looks at it, and Mabel's line once it's ripe.
function cropFactHTML(id, ripe) {
  const cc = cardFor(id);
  if (!cc) return '';
  return `<p class="cc-fact"><b>Farming fact</b> ${esc(cc.fact)}</p>${ripe ? `<p class="quip">Mabel: “${esc(cc.mabel)}”</p>` : ''}`;
}
function cropCards(fromWelcome) {
  showModal(`<button class="sheet-close" id="ccClose" aria-label="Close">×</button>
    <h2>Crop cards</h2>
    <p class="muted">Real crops from Australian paddocks. Mabel's glow grows the farm's own odd varieties, but the farming is the same.</p>
    ${CROP_CARDS.map(cropCardHTML).join('')}
    <div class="row"><button class="btn ghost" id="ccGuide">Back to the Field guide</button></div>`);
  $('ccClose').onclick = closeModal;
  $('ccGuide').onclick = () => fieldGuide(fromWelcome);
}

// ---------- your first crop: a three-step guide (Will, Dec 17: "really, really clear how to plant") ----------
// After the first welcome, a small panel above the bottom bar walks a new player through it: tap
// Plant all, pick a crop, tap Water all, then come back when it's ripe. The button to press glows.
// It moves on by itself as the player does each thing, any way they do it (bottom bar or a paddock's
// own sheet), and Skip ends it. Shown once per phone; the Menu has "Show me how to plant" to see it again.
const PLANT_HINT_KEY = 'glowstead-hint-plant';
let coach = null; // the step showing: 'plant', 'pick', 'water' or 'done'
let coachFrom = 0; // tiles already planted when the guide began, so it waits for a new planting
function plantHint() {
  if (store.getItem(PLANT_HINT_KEY) || !state.fields.some((p) => !p.crop)) {
    townUI.refresh();
    if (no3D) flatNote();
    return;
  }
  startCoach();
}
function startCoach() {
  if (state.fields.some(isRipe)) {
    // The first minute is the best bit: straight in close to the ripe corner, picking by hand.
    coach = 'harvest';
    const f = bestToPick();
    if (f >= 0) startPicking(f); else coachShow('harvest');
    return;
  }
  if (!state.fields.some((p) => !p.crop)) { toast('Every tile is planted already. Tap Harvest all when the crops are ripe.'); return; }
  coachFrom = state.fields.filter((p) => p.crop).length;
  coachShow('plant');
}
function quickestTwo() {
  return CROP_ORDER.filter((id) => (state.seeds[id] || 0) > 0)
    .sort((a, b) => CROPS[a].growH - CROPS[b].growH).slice(0, 2)
    .map((id) => { const h = CROPS[id].growH; return `${CROPS[id].name} is ripe in ${h < 1 ? `${Math.round(h * 60)} minutes` : h < 24 ? `${h} hours` : formatDuration(h)}`; });
}
function coachShow(step) {
  coach = step;
  let el = $('coach');
  if (!el) {
    el = document.createElement('div');
    el.id = 'coach';
    el.className = 'coach';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="coach-step"></span><p class="coach-text"></p><div class="coach-row"><button class="btn small" id="coachOk" hidden>Got it</button><button class="btn ghost small" id="coachSkip">Skip</button></div>';
    document.body.appendChild(el);
    $('coachSkip').onclick = () => coachEnd();
    $('coachOk').onclick = () => coachEnd();
  }
  document.querySelectorAll('.coach-glow').forEach((b) => b.classList.remove('coach-glow'));
  const quick = quickestTwo();
  const S = {
    harvest: ['First things first', 'Somebody left a corner ripe. Tap Harvest all and watch it come in.', 'actHarvest'],
    plant: ['Step 1 of 3', 'Tap Plant all to sow your first crop.', 'actPlant'],
    pick: ['Step 2 of 3', `Pick a crop.${quick.length ? ` ${quick.join(', ')}.` : ''}`, null],
    water: ['Step 3 of 3', 'Tap Water all. Watered crops grow half again as fast for a day.', 'actWater'],
    done: ['That’s the lot', 'It grows while you’re away, even with the app shut. Nell will take it from here: she’ll always say what’s worth doing next.', null],
  }[step];
  el.querySelector('.coach-step').textContent = S[0];
  el.querySelector('.coach-text').textContent = S[1];
  $('coachOk').hidden = step !== 'done';
  $('coachSkip').hidden = step === 'done';
  // With the sheet open, the panel sits up top so it doesn't cover the crops.
  el.classList.toggle('high', step === 'pick');
  const target = S[2] && $(S[2]);
  el.classList.toggle('pointing', !!target);
  el.hidden = false;
  if (target) {
    target.classList.add('coach-glow');
    // Point at the button: its middle, measured from the panel's own left edge, kept inside the panel.
    const r = target.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    el.style.setProperty('--ax', `${Math.round(Math.min(box.width - 16, Math.max(16, r.left + r.width / 2 - box.left)))}px`);
  }
}
function coachEnd() {
  coach = null;
  try { store.setItem(PLANT_HINT_KEY, '1'); } catch (e) { /* fine */ }
  document.querySelectorAll('.coach-glow').forEach((b) => b.classList.remove('coach-glow'));
  if ($('coach')) $('coach').hidden = true;
  townUI.refresh();
  if (no3D) flatNote();
}
// Moves the guide on when the player has done the step, however they did it. Called from updateHUD.
function coachCheck() {
  if (!coach || coach === 'done') return;
  const t = now(state);
  const planted = state.fields.filter((p) => p.crop);
  if (coach === 'harvest') { if (!waving && !picking && !state.fields.some(isRipe)) { coachFrom = planted.length; coachShow('plant'); } return; }
  if ((coach === 'plant' || coach === 'pick') && planted.length > coachFrom) coachShow('water');
  else if (coach === 'water' && planted.length && planted.every((p) => p.wetUntil > t)) coachShow('done');
}

// ---------- lessons ----------
// Picture-card lessons for Will's finance course (js/tutorial-*.js). Their check questions
// count as study through answer(), like any question, but only the first time through on this
// phone: state.study.lessons.<id> keeps which questions have been credited.
function lessonsDone(id) {
  const L = state.study && state.study.lessons;
  return !!(L && L[id] && L[id].done);
}
const lessonRow = (l) => row(`${esc(l.title)}`, `Week ${l.week}. ${esc(l.sub)}${lessonsDone(l.id) ? ' <b class="done">Done.</b>' : ''}`, ob('lesson', l.id, lessonsDone(l.id) ? 'Again' : 'Start', true, lessonsDone(l.id) ? 'ghost' : ''));
function officeLessons(spot) {
  return LESSONS.filter((l) => l.office === spot).map((l) => lessonRow({ ...l, title: `Lesson: ${l.title}` })).join('');
}
// The whole course on one card, week by week. Opened from the Menu and from Study.
function openCourse() {
  const done = LESSONS.filter((l) => lessonsDone(l.id)).length;
  showModal(`<button class="sheet-close" id="cClose" aria-label="Close">×</button>
    <h2>Finance course</h2>
    <p>One lesson a week, each about something on the farm. Ten or so short cards, then three questions.</p>
    <p class="muted">${done ? `${done} of ${LESSONS.length} done. ` : ''}Take them in any order. The farm carries on without you.</p>
    <div class="course">${LESSONS.map(lessonRow).join('')}</div>`);
  $('cClose').onclick = closeModal;
  $('modalCard').scrollTop = 0;
  $('modalCard').querySelectorAll('[data-do="lesson"]').forEach((b) => { b.onclick = () => startLesson(b.dataset.arg, openCourse); });
}
let lessonLoading = false; // a second tap while a lesson is being fetched does nothing
async function startLesson(id, after) {
  if (lessonLoading || lessonOpen()) return;
  const lesson = lessonById(id);
  if (!lesson) return;
  haptic(8);
  lessonLoading = true;
  let open;
  try {
    ({ open } = await lesson.load());
  } catch (e) {
    toast('That lesson would not load. Check the connection and try again.');
    return;
  } finally {
    lessonLoading = false;
  }
  open({
    credit(k, right) {
      const st = state.study;
      const L = st.lessons || (st.lessons = {});
      const rec = L[id] || (L[id] = { asked: [], done: false });
      if (rec.asked[k] != null) return null;
      rec.asked[k] = right ? 1 : 0;
      if (rec.asked.filter((x) => x != null).length >= 3) rec.done = true;
      const r = answer(state, now(state), topicFor(lesson, k), right);
      save();
      updateHUD();
      return r;
    },
    // The notes at the end of a lesson are in Margin, so the link only shows if Margin is there.
    notes: () => loadBank().then(() => true, () => false),
    onClose() { save(); updateHUD(); if (after) after(); },
  });
}

// Study is an extra. Its button on the farm can be put away from the menu.
function studyShown() { return !state.seen.noStudyKey; }

// ---------- menu ----------
$('menuBtn').onclick = () => {
  const crate = Object.entries(state.crate).filter(([, n]) => n > 0).map(([id, n]) => `${n} ${good(id).name}`);
  const seeds = CROP_ORDER.filter((id) => state.seeds[id] > 0).map((id) => `${state.seeds[id]} ${CROPS[id].name}`);
  const pf = profile(state, now(state));
  showModal(`<button class="sheet-close" id="mClose" aria-label="Close">×</button>
    <h2>The shed</h2>
    <h3>In the crate</h3><p>${crate.length ? esc(crate.join(', ')) : 'Nothing yet. The crate lives in hope.'}</p>
    <p class="muted">Sell it in the Farm office.</p>
    <h3>Seeds</h3><p>${esc(seeds.join(', ') || 'None. The shop has more.')}</p>
    ${pf.studyXP ? `<h3>Class competition</h3>
    <p>XP <b>${pf.xp}</b> (study ${pf.studyXP}, farm ${pf.farmXP}) · ${pf.studyDays} day${pf.studyDays === 1 ? '' : 's'} studied · ${pf.right} right answers</p>
    <p>Check code for ${esc(pf.date)}: <span class="code">${pf.code}</span></p>
    <p class="muted">If your class runs a competition, show your XP and this code. It stays on this phone; nothing is sent anywhere.</p>` : ''}
    <div class="list">
      <button class="btn ghost" id="mStudy">Study</button>
      <button class="btn ghost" id="mStudyKey">Study button on the farm: ${studyShown() ? 'on' : 'off'}</button>
      <button class="btn ghost" id="mHowPlant">Show me how to plant</button>
      <button class="btn ghost" id="mGuide">Field guide</button>
      <button class="btn ghost" id="mCourse">Finance course (${LESSONS.length} lessons)</button>
      <button class="btn ghost" id="mPaper">Read the paper</button>
      <button class="btn ghost" id="mWireless">Tune the wireless</button>
      <button class="btn ghost" id="mMusic">Music: ${musicOn() ? 'on' : 'off'}</button>
      <button class="btn ghost" id="mSfx">Farm sounds: ${sfxOn() ? 'on' : 'off'}</button>
      <button class="btn ghost" id="mShowcase">${showcase ? 'Show my own farm' : 'Show the finished farm (preview)'}</button>
      <button class="btn ghost" id="mVerandah">Sit on the verandah (watch a day go by)</button>
      <button class="btn ghost" id="mInstall">Add to your home screen</button>
      <button class="btn ghost" id="mExport">Save a backup file</button>
      <button class="btn ghost" id="mImport">Load a backup file</button>
      <button class="btn ghost danger" id="mReset">Reset farm (start again)</button>
    </div>
    <p class="muted">Your farm is saved on this device automatically. There are no accounts and nothing is tracked.</p>`);
  $('mClose').onclick = closeModal;
  $('mGuide').onclick = () => fieldGuide(false);
  $('mHowPlant').onclick = () => { closeModal(); startCoach(); };
  $('mCourse').onclick = openCourse;
  $('mShowcase').onclick = () => { closeModal(); setShowcase(!showcase); };
  $('mVerandah').onclick = () => { closeModal(); startVerandah(); };
  $('mWireless').onclick = wireless;
  $('mMusic').onclick = () => { $('mMusic').textContent = 'Music: ' + (toggleMusic() ? 'on' : 'off'); };
  $('mSfx').onclick = () => { $('mSfx').textContent = 'Farm sounds: ' + (toggleSfx() ? 'on' : 'off'); };
  $('mPaper').onclick = () => { closeModal(); openPaper(); };
  $('mStudy').onclick = () => { closeModal(); openStudy(); };
  $('mStudyKey').onclick = () => { state.seen.noStudyKey = studyShown(); save(); updateHUD(); $('mStudyKey').textContent = `Study button on the farm: ${studyShown() ? 'on' : 'off'}`; };
  $('mInstall').onclick = installHelp;
  $('mExport').onclick = exportSave;
  $('mImport').onclick = () => $('importFile').click();
  $('mReset').onclick = confirmReset;
};

// Starting again, for players: asks first, because it can't be undone (unless they saved a backup file).
function confirmReset() {
  showModal(`<button class="sheet-close" id="rsClose" aria-label="Close">×</button>
    <h2>Reset the farm?</h2>
    <p>This wipes your farm on this device: crops, seeds, money, and your farm and study XP. You start again from day one.</p>
    <p class="muted">It can't be undone. If you might want this farm back, save a backup file from the shed first.</p>
    <div class="list">
      <button class="btn danger" id="rsYes">Yes, wipe it and start again</button>
      <button class="btn ghost" id="rsNo">No, keep my farm</button>
    </div>`);
  $('rsClose').onclick = closeModal;
  $('rsNo').onclick = closeModal;
  $('rsYes').onclick = resetFarm;
}

function resetFarm() {
  clearLocal(store);
  try { store.removeItem(PLANT_HINT_KEY); } catch (e) { /* ignore */ }
  state = newState(Date.now());
  starterPatch(state, now(state));
  fillBoard(state, now(state));
  save();
  closeSheet();
  closeModal();
  updateHUD();
  firstVisit();
}

function exportSave() {
  simulate(state, now(state));
  const blob = new Blob([serialise(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `glowstead-save-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup saved. Keep it somewhere dry.');
}

$('importFile').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const loaded = parseSave(await file.text());
    state = loaded;
    simulate(state, now(state));
    fillBoard(state, now(state));
    save();
    closeModal();
    closeSheet();
    updateHUD();
    toast('Backup loaded. Welcome home.');
  } catch (err) {
    toast(err.message || 'That file would not load.');
  }
});

// ---------- installing ----------
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function maybeInstallTip() {
  if (isStandalone() || state.seen.installTip || !$('sheet').hidden || coach) return;
  state.seen.installTip = true;
  save();
  $('installTip').hidden = false;
}
$('installNo').onclick = () => { $('installTip').hidden = true; };
$('installHow').onclick = () => { $('installTip').hidden = true; installHelp(); };

async function installHelp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    deferredInstall = null;
    closeModal();
    return;
  }
  showModal(`<button class="sheet-close" id="iClose" aria-label="Close">×</button>
    <h2>Add Glowstead to your home screen</h2>
    <p>It then opens like an app, works offline, and your phone keeps your farm safe.</p>
    <h3>iPhone or iPad (Safari)</h3>
    <ul><li>Tap the Share button (the square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ul>
    <h3>Android (Chrome)</h3>
    <ul><li>Tap the ⋮ menu at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ul>
    <h3>Computer (Chrome or Edge)</h3>
    <ul><li>Click the install icon at the right of the address bar.</li></ul>
    <p class="muted">${isStandalone() ? "You're already playing the installed version. Good on you." : 'You only need to do this once.'}</p>`);
  $('iClose').onclick = closeModal;
}

let persistAsked = false;
function persistOnce() {
  if (persistAsked) return;
  persistAsked = true;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

// ---------- the verandah ----------
function startVerandah() {
  closeSheet();
  verandah = { start: performance.now(), fromHour: localHour(now(state)) };
  $('verandah').hidden = false;
  document.querySelector('.hud-bottom').hidden = true;
}
function stopVerandah() {
  verandah = null;
  $('verandah').hidden = true;
  document.querySelector('.hud-bottom').hidden = false;
}
$('verandah').addEventListener('pointerdown', stopVerandah);

// ---------- time-travel tool (private, for testing) ----------
let versionTaps = 0;
let versionTimer = 0;
$('version').onclick = () => {
  versionTaps++;
  clearTimeout(versionTimer);
  versionTimer = setTimeout(() => { versionTaps = 0; }, 1500);
  if (versionTaps >= 5) { versionTaps = 0; openDev(); }
};
function openDev() { $('dev').hidden = false; updateDev(); }
$('devClose').onclick = () => { $('dev').hidden = true; };

// Tap the clock for the weather report.
$('clock').onclick = () => { const w = scene.weather(); toast(`${w.name.toUpperCase()}. ${w.quip}${ODD[w.kind] ? ` ${ODD[w.kind].does}` : ''}`); };

// Test tool: step through each kind of weather, then back to the real forecast.
const WX = [null, ...Object.keys(WEATHER)];
let wxAt = 0;
$('devWeather').onclick = () => {
  wxAt = (wxAt + 1) % WX.length;
  scene.setWeather(WX[wxAt]);
  $('devWeather').textContent = `Weather: ${WX[wxAt] || 'real'}`;
  updateHUD();
};
function updateDev() {
  const t = now(state);
  const off = state.devOffset || 0;
  $('devNow').innerHTML = `Game time: ${new Date(t).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}<br>Skipped ahead: ${off ? formatDuration(off / HOUR) : 'none'}`;
}
document.querySelectorAll('[data-skip]').forEach((b) => {
  b.onclick = () => {
    const hours = Number(b.dataset.skip);
    const before = now(state);
    // Save first, so the jump looks exactly like being away.
    saveLocal(store, state);
    state.devOffset = (state.devOffset || 0) + hours * HOUR;
    const result = simulate(state, now(state));
    const awayH = (now(state) - before) / HOUR;
    updateHUD();
    closeSheet();
    welcomeBack(awayH, result);
    save();
  };
});
$('devReset').onclick = confirmReset;
$('devArea').onclick = () => areasUI.hurry();
$('devPost').onclick = () => townUI.hurryPost();
$('devParcel').onclick = () => townUI.hurryParcel();

// ---------- start ----------
function start() {
  resize();
  window.addEventListener('resize', resize);
  const t = now(state);
  const awayH = (t - (state.lastVisit || t)) / HOUR;
  const result = tick();
  updateHUD();
  if (isNew) firstVisit();
  if (no3D) {
    if (!new URLSearchParams(location.search).has('boot')) hideBoot();
    if ($('modal').hidden) flatNote();
    else if (!plantHintDue) flatNoteDue = true;
  }
  else if (awayH > 0.5 || isDormant(state)) welcomeBack(awayH, result);
  save();
  if (new URLSearchParams(location.search).has('dev')) openDev();
  // A link from Margin (?lesson=credit, or any id in js/lessons.js) opens that lesson straight away. The query is
  // dropped from the address so a reload goes back to the farm.
  const wanted = new URLSearchParams(location.search).get('lesson');
  if (lessonById(wanted)) {
    history.replaceState(null, '', location.pathname + location.hash);
    setTimeout(() => { if (!lessonOpen()) startLesson(wanted); }, 300);
  }
  requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); return; }
    const t2 = now(state);
    const away = (t2 - state.lastVisit) / HOUR;
    const r = tick();
    updateHUD();
    if (away > 0.5) welcomeBack(away, r);
    save();
  });
  window.addEventListener('pagehide', save);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

start();

// ---------- security cameras: flick between fixed views; Free look hands the camera back ----------
let camClock = 0;
function camLabel() {
  $('camName').textContent = scene.camMode() === 'fixed' ? `CAM ${scene.camIndex() + 1} · ${scene.camName()}` : 'FREE LOOK';
}
function camTime() {
  const d = new Date(now(state));
  $('camTime').textContent = d.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}
function saveCam() {
  if (scene.place()) return; // only the farm's own cameras are remembered
  try { store.setItem('glowstead-cam', JSON.stringify({ mode: scene.camMode(), ix: scene.camIndex() })); } catch { /* fine */ }
}
function switchCam(d) {
  closeSheet();
  if (scene.camMode() !== 'fixed') setFree(false);
  scene.nextCam(d);
  haptic(6);
  camLabel();
  saveCam();
}
function setFree(on) {
  closeSheet();
  scene.setCamMode(on ? 'free' : 'fixed');
  $('camFree').setAttribute('aria-pressed', String(on));
  $('camTurn').hidden = !on;
  $('camHome').hidden = !on;
  document.body.classList.toggle('free-look', on);
  camLabel();
  saveCam();
}
$('townBtn').onclick = () => townUI.open();
$('camPrev').onclick = () => switchCam(-1);
$('camNext').onclick = () => switchCam(1);
$('camFree').onclick = () => {
  const on = scene.camMode() !== 'free';
  setFree(on);
  haptic(6);
  toast(on ? 'Free look. Drag to move about, pinch to zoom. Tap Free again for the cameras.' : 'Back on the cameras. Swipe to change view.');
};
(() => {
  let saved = null;
  try { saved = JSON.parse(store.getItem('glowstead-cam') || 'null'); } catch { /* fine */ }
  if (saved && Number.isInteger(saved.ix) && saved.ix > 0 && saved.ix < scene.camCount) scene.setCam(saved.ix);
  if (saved && saved.mode === 'free') setFree(true);
  camLabel();
  camTime();
  camClock = setInterval(camTime, 1000);
})();

// ---------- camera keys (free look): one finger moves by default; the Turn key swaps it to turning ----------
$('camTurn').onclick = () => {
  const turning = scene.dragMode() !== 'turn';
  scene.setDragMode(turning ? 'turn' : 'move');
  $('camTurn').setAttribute('aria-pressed', String(turning));
  haptic(6);
  toast(turning ? 'Drag to turn the camera. Tap Turn again to move about.' : 'Drag to move about. Pinch to zoom.');
};
$('camHome').onclick = () => {
  closeSheet();
  scene.goHome();
  haptic(6);
};

// ---------- the wireless: what's left of broadcasting ----------
let lastBulletin = null;
function wireless() {
  const b = randomBulletin(lastBulletin, radioFor(state));
  lastBulletin = b;
  showModal(`<button class="sheet-close" id="mClose" aria-label="Close">×</button>
    <h2>The wireless</h2>
    <p class="muted">Crackle. Hiss. A voice that has been cheerful since 1953.</p>
    <p class="quip"><b>${esc(b.from.toUpperCase())}:</b> ${esc(b.text)}</p>
    <div class="row"><button class="btn" id="wNext">Next station</button><button class="btn ghost" id="wOff">Switch off</button></div>`);
  $('mClose').onclick = closeModal;
  $('wOff').onclick = closeModal;
  $('wNext').onclick = () => { haptic(5); wireless(); };
}

// ---------- the newspaper ----------
const PAPER_KEY = 'glowstead-paper-read';
function paperUnread() {
  let read = 0;
  try { read = Number(store.getItem(PAPER_KEY)) || 0; } catch (e) { /* no storage */ }
  return read < editionDay();
}
// Four papers reach the farm. The news stand along the top switches between them, and the
// game remembers which one you last read.
const WHICH_KEY = 'glowstead-paper-which';
let whichPaper = 'courier';
try { whichPaper = store.getItem(WHICH_KEY) || 'courier'; } catch (e) { /* no storage */ }
if (!PAPERS.some((p) => p.id === whichPaper)) whichPaper = 'courier';
function showPaper(which) {
  whichPaper = which;
  try { store.setItem(WHICH_KEY, which); } catch (e) { /* no storage */ }
  $('paperScroll').innerHTML = renderPaper({ which, now: now(state), weather: scene.weather().kind, farm: { news: farmNews(state, now(state)), fuelH: state.fuel, market: (() => { const g = gazette(now(state)); const o = outlook(now(state)); return Object.assign(g, { tip: good(g.tip).name, glut: good(g.glut).name, ahead: Object.assign(o, { tip: good(o.tip).name, glutNext: good(o.glutNext).name, blake: o.blake.map((id) => good(id).name) }) }); })() } });
  if (which === 'post') wirePost($('paperScroll'));
  $('paperScroll').scrollTop = 0;
  $('paper').dataset.paper = which;
  $('paperTabs').innerHTML = PAPERS.map((p) => `<button class="pt pt-${p.id}" data-p="${p.id}" aria-pressed="${p.id === which}">${p.short}</button>`).join('');
  $('paperTabs').querySelectorAll('button').forEach((b) => { b.onclick = () => { if (b.dataset.p !== whichPaper) { haptic(5); showPaper(b.dataset.p); } }; });
}
function openPaper() {
  closeSheet();
  showPaper(whichPaper);
  $('paper').hidden = false;
  try { store.setItem(PAPER_KEY, String(editionDay())); } catch (e) { /* no storage */ }
  $('paperDot').hidden = true;
  haptic(6);
}
$('paperBtn').onclick = openPaper;
$('paperClose').onclick = () => { $('paper').hidden = true; };
$('paperDot').hidden = !paperUnread();
setInterval(() => { if ($('paper').hidden) $('paperDot').hidden = !paperUnread(); }, 60000);
