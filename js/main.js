// Start-up, input, the main loop and all the on-screen panels.
import { CROPS, CROP_ORDER } from './crops.js';
import {
  HOUR, FUEL_MAX_H, now, newState, simulate, plant, water, harvest, refuel,
  isRipe, isDormant, hoursLeft, loadLocal, saveLocal, clearLocal, serialise, parseSave,
  formatDuration, answer, startFocus, finishFocus, focusLeftMin, studyDays,
  FUEL_RIGHT_H, FUEL_TRY_H, XP_RIGHT, FOCUS_FUEL_PER_MIN,
} from './state.js';
import { loadBank, decks, nextQuestion } from './study.js';
import { createScene } from './scene3d.js';
import { randomBulletin } from './gags.js';
import { renderPaper, editionDay, PAPERS, wirePost } from './paper.js';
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
  isNew = true;
}

const canvas = $('scene');
// A word from the wireless while the farm is put together, then a breath so the screen can show it.
const bootBulletin = randomBulletin();
$('bootMsg').innerHTML = `<b>${bootBulletin.from.toUpperCase()}</b><br>${bootBulletin.text}`;
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
const scene = createScene(canvas);
let selected = -1;
let wakeAt = 0;
let verandah = null; // { start, fromHour }
let deferredInstall = null;

function save() {
  state.lastVisit = now(state);
  saveLocal(store, state);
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
canvas.addEventListener('pointerdown', (e) => {
  if (verandah) { stopVerandah(); return; }
  down = { x: e.clientX, y: e.clientY, at: performance.now() };
});
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
  const quick = performance.now() - down.at < 600;
  down = null;
  // Fixed cameras: a sideways swipe flicks to the next camera.
  const dx = e.clientX - down.x;
  if (scene.camMode() === 'fixed' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - down.y) * 1.3 && performance.now() - down.at < 900) {
    down = null;
    switchCam(dx < 0 ? 1 : -1);
    return;
  }
  if (moved > 10 || !quick) return;
  const hit = scene.pick(e.clientX, e.clientY);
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
  else openPlot(hit.index);
});
canvas.addEventListener('pointercancel', () => { down = null; });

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
  const reading = !$('paper').hidden;
  // The fixed cameras run at a security camera's pace on phones: smooth enough, and easy on the battery.
  const cctv = PHONE && scene.camMode() === 'fixed' && !scene.busy() && !verandah;
  // While the focus timer runs with the study sheet open, the farm only needs the odd frame.
  const focusing = sheetFor && sheetFor.kind === 'study' && state.study && state.study.focus;
  if ((idle && ms - lastDrawn < (cctv ? 60 : 28)) || (cctv && ms - lastDrawn < 40) || (reading && ms - lastDrawn < 500) || (focusing && ms - lastDrawn < 250)) {
    requestAnimationFrame(frame);
    return;
  }
  lastDrawn = ms;
  if (!booted) {
    booted = true;
    // Leave the start-up screen long enough to read the bulletin; a tap skips it.
    const hide = () => { $('boot').classList.add('done'); setTimeout(() => { $('boot').hidden = true; }, 700); };
    $('boot').addEventListener('pointerdown', hide, { once: true });
    setTimeout(hide, Math.max(600, 3200 - (performance.now() - bootAt)));
  }
  const t = now(state);
  let hour = localHour(t);
  if (verandah) {
    const k = (ms - verandah.start) / 20000;
    if (k >= 1) stopVerandah();
    else hour = (verandah.fromHour + k * 24) % 24;
  }
  scene.render({ time: ms, hour, state, now: t, selected, wakeAt, full: !idle && !reading });
  placeTags();
  requestAnimationFrame(frame);
}

function localHour(t) {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

// Keep the farm ticking while the page is open.
setInterval(() => {
  simulate(state, now(state));
  updateHUD();
  if (sheetFor) refreshSheet();
}, 1000);
setInterval(() => { if (!document.hidden) save(); }, 30000);

// ---------- HUD ----------
function updateHUD() {
  updateTagText();
  const t = now(state);
  const fuelFrac = state.fuel / FUEL_MAX_H;
  $('fuelFill').style.width = `${Math.max(0, fuelFrac * 100)}%`;
  $('fuelFill').classList.toggle('low', fuelFrac < 0.2);
  const dormant = isDormant(state);
  $('fuelBtn').classList.toggle('dormant', dormant);
  $('fuelText').textContent = dormant ? (window.innerWidth < 600 ? 'Empty' : 'Out of fuel') : window.innerWidth < 600 ? shortDur(state.fuel) : `${formatDuration(state.fuel)} left`;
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
  const ripe = state.plots.filter(isRipe).length;
  $('ripeCount').hidden = ripe === 0;
  $('ripeCount').textContent = ripe;
  $('actHarvest').disabled = ripe === 0;
  const empty = state.plots.filter((p) => !p.crop).length;
  $('actPlant').disabled = empty === 0;
  const thirsty = state.plots.filter((p) => p.crop && !isRipe(p) && !(p.wetUntil > t)).length;
  $('actWater').disabled = thirsty === 0;
  if (!$('dev').hidden) updateDev();
}

// ---------- messages ----------
let toastTimer = 0;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---------- bottom sheet: a plot or the reactor ----------
let sheetFor = null;
function closeSheet() {
  const was = sheetFor;
  $('sheet').hidden = true;
  sheetFor = null;
  selected = -1;
  if (was) scene.unfocus();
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
  b.setAttribute('aria-label', kind === 'reactor' ? 'Mabel' : `Garden bed ${i + 1}`);
  b.innerHTML = `<svg viewBox="0 0 40 40" class="ring"><circle cx="20" cy="20" r="17" class="track"/><circle cx="20" cy="20" r="17" class="fill" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><span class="dot"></span><span class="txt"></span><span class="drop" hidden>DRY</span>`;
  b.onclick = (e) => { e.stopPropagation(); if (kind === 'reactor') openReactor(); else openPlot(i); };
  $('tags').appendChild(b);
  tags.push({ kind, i, el: b, fill: b.querySelector('.fill'), dot: b.querySelector('.dot'), txt: b.querySelector('.txt'), drop: b.querySelector('.drop') });
}
state.plots.forEach((p, i) => makeTag('plot', i));
makeTag('reactor', 0);

function shortDur(h) {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  const hh = Math.round(h);
  if (hh < 24) return `${hh}h`;
  const d = Math.floor(hh / 24);
  const r = hh - d * 24;
  return r ? `${d}d ${r}h` : `${d}d`;
}

function updateTagText() {
  const t = now(state);
  const dormant = isDormant(state);
  for (const tg of tags) {
    let pct = 0;
    let txt = '';
    let cls = '';
    let col = '#c8b48a';
    let dry = false;
    if (tg.kind === 'reactor') {
      pct = Math.max(0, state.fuel / FUEL_MAX_H);
      txt = dormant ? 'Out' : shortDur(state.fuel);
      cls = dormant ? 'warn' : pct < 0.2 ? 'low' : 'fuel';
      col = '#ffa64a';
    } else {
      const p = state.plots[tg.i];
      if (!p.crop) { txt = 'Plant'; cls = 'empty'; } else {
        const c = CROPS[p.crop];
        col = c.glow;
        pct = Math.min(1, p.growth / c.growH);
        if (isRipe(p)) { txt = 'Ripe'; cls = 'ripe'; } else if (dormant) { txt = 'Paused'; cls = 'paused'; } else {
          txt = shortDur(hoursLeft(p, t));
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

function placeTags() {
  const hide = !!verandah;
  for (const tg of tags) {
    const at = scene.project(tg.kind, tg.i);
    const focusedHere = sheetFor && ((sheetFor.kind === 'plot' && tg.kind === 'plot' && sheetFor.i === tg.i) || (sheetFor.kind === 'reactor' && tg.kind === 'reactor'));
    const show = at.on && !hide && (!sheetFor || focusedHere);
    // Only touch the page when something actually changed: each write costs the phone a little.
    if (show !== tg.shown) {
      tg.shown = show;
      tg.el.style.opacity = show ? '1' : '0';
      tg.el.style.pointerEvents = show ? 'auto' : 'none';
    }
    if (!show) continue;
    const sc = Math.max(0.72, Math.min(1.15, 10 / at.d));
    const tf = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%) scale(${sc.toFixed(2)})`;
    if (tf !== tg.tf) {
      tg.tf = tf;
      tg.el.style.transform = tf;
    }
  }
}

function seedButtons(onPick) {
  const html = CROP_ORDER.map((id) => {
    const c = CROPS[id];
    const n = state.seeds[id] || 0;
    return `<button class="seed" data-crop="${id}" ${n ? '' : 'disabled'}>
      <b>${c.name}</b><span class="count">${n} seed${n === 1 ? '' : 's'}</span>
      <span class="info">Ready in ${formatDuration(c.growH)}. ${esc(c.blurb)}</span></button>`;
  }).join('');
  return { html: `<div class="seeds">${html}</div>`, wire: () => document.querySelectorAll('.seed').forEach((b) => { b.onclick = () => onPick(b.dataset.crop); }) };
}

// Re-draws the open sheet. Skips if nothing changed, so buttons stay put.
let lastSheetKey = '';
function refreshSheet(force) {
  if (!sheetFor || sheetFor.kind === 'plantAll' || sheetFor.kind === 'study') return;
  const t = now(state);
  if (sheetFor.kind === 'reactor') {
    const key = `r${Math.floor(state.fuel * 6)}`;
    if (!force && key === lastSheetKey) return;
    lastSheetKey = key;
    const dormant = isDormant(state);
    const runsOut = new Date(t + state.fuel * HOUR);
    showSheet(`<h2>Mabel, the farm reactor</h2>
      <div class="bar fuelbar"><span style="width:${(state.fuel / FUEL_MAX_H) * 100}%"></span></div>
      <p>${dormant ? '<b>Out of fuel.</b> The farm is dormant: nothing grows, and nothing is lost.' : `<b>${formatDuration(state.fuel)}</b> of fuel left. She'll run dry around ${runsOut.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' })}, ${runsOut.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}.`}</p>
      <p class="muted">Study fuels her: every right answer is ${FUEL_RIGHT_H} hours of fuel, and a full tank lasts 8 days.</p>
      <p class="quip">Runs on knowledge now. Cleaner than the old stuff, and it doesn't glow. Much.</p>
      <div class="row"><button class="btn" id="sheetRefuel">${dormant ? 'Study to start her up' : 'Study to top her up'}</button></div>`);
    $('sheetRefuel').onclick = openStudy;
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
    });
    showSheet(`<h2>An empty plot</h2><p class="muted">Good soil, for once. What shall we plant?</p>${sb.html}`);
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
  else if (dormant) status = '<b>Paused.</b> The reactor is out of fuel, so nothing is growing. Study to fuel her up and carry on.';
  else status = `Ready in about <b>${formatDuration(hoursLeft(p, t))}</b>.`;
  showSheet(`<h2>${c.name}</h2>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <p>${status}</p>
    ${ripe ? '' : `<p class="muted">${wet ? `Watered. Growing 50% faster for another ${formatDuration((p.wetUntil - t) / HOUR)}.` : 'Dry. Water it to grow 50% faster for a day.'}</p>`}
    <p class="quip">${esc(c.blurb)}</p>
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

// ---------- study: answering course questions and focus time fuel Mabel ----------
let studyTab = 'q';
let studyBank = null;
let studyQ = null;
let sitting = { right: 0, tries: 0, fuelH: 0, xp: 0 };
function openStudy() {
  haptic(8);
  if (sheetFor && sheetFor.kind !== 'study') closeSheet();
  selected = -1;
  sheetFor = { kind: 'study' };
  sitting = { right: 0, tries: 0, fuelH: 0, xp: 0 };
  if (state.study && state.study.focus) studyTab = 'f';
  drawStudy();
}

function studyHead() {
  const st = state.study;
  const pct = Math.max(0, (state.fuel / FUEL_MAX_H) * 100);
  return `<h2>Study to fuel Mabel</h2>
    <div class="bar fuelbar"><span id="stBar" style="width:${pct}%"></span></div>
    <p class="muted st-line" id="stLine">${isDormant(state) ? '<b>Out of fuel.</b>' : `<b>${formatDuration(state.fuel)}</b> of fuel.`} ${st.xp.toLocaleString('en-AU')} XP · studied on ${studyDays(state)} day${studyDays(state) === 1 ? '' : 's'}</p>
    <div class="seg" role="tablist"><button data-tab="q" aria-pressed="${studyTab === 'q'}">Questions</button><button data-tab="f" aria-pressed="${studyTab === 'f'}">Focus timer</button></div>`;
}

function wireStudyTabs() {
  $('sheet').querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => { studyTab = b.dataset.tab; haptic(5); drawStudy(); };
  });
}

function updateStudyHead() {
  if (!sheetFor || sheetFor.kind !== 'study') return;
  const bar = $('stBar');
  if (bar) bar.style.width = `${Math.max(0, (state.fuel / FUEL_MAX_H) * 100)}%`;
  const line = $('stLine');
  if (line) line.innerHTML = `${isDormant(state) ? '<b>Out of fuel.</b>' : `<b>${formatDuration(state.fuel)}</b> of fuel.`} ${state.study.xp.toLocaleString('en-AU')} XP · studied on ${studyDays(state)} day${studyDays(state) === 1 ? '' : 's'}`;
}

function drawStudy() {
  if (studyTab === 'f') { drawFocus(); return; }
  if (!studyBank) {
    showSheet(`${studyHead()}<p class="muted" id="stLoad">Fetching the course questions…</p>`);
    wireStudyTabs();
    loadBank().then((b) => {
      studyBank = { b, decks: decks(b) };
      if (sheetFor && sheetFor.kind === 'study' && studyTab === 'q') drawStudy();
    }).catch(() => {
      const el = $('stLoad');
      if (el) el.innerHTML = "Couldn't reach the course questions. Check you're online, then try again. <button class=\"btn ghost small\" id=\"stRetry\">Try again</button>";
      const r = $('stRetry');
      if (r) r.onclick = drawStudy;
    });
    return;
  }
  const ds = studyBank.decks;
  const pickId = state.study.deck && ds.some((d) => d.id === state.study.deck) ? state.study.deck : ds[0] && ds[0].id;
  const groups = {};
  for (const d of ds) (groups[d.subject] = groups[d.subject] || []).push(d);
  const select = `<label class="st-deck"><span>Questions from</span><select id="stDeck">${Object.entries(groups).map(([g, list]) => `<optgroup label="${esc(g)}">${list.map((d) => `<option value="${esc(d.id)}" ${d.id === pickId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  showSheet(`${studyHead()}${select}
    <div id="stQ" class="st-q"></div>
    <p class="muted st-sit" id="stSit">${sittingLine()}</p>`);
  wireStudyTabs();
  $('stDeck').onchange = (e) => { state.study.deck = e.target.value; save(); askQuestion(); };
  state.study.deck = pickId;
  if (studyQ && studyQ.deck === pickId && !studyQ.done) showQuestion();
  else askQuestion();
}

function sittingLine() {
  if (!sitting.tries) return `Each right answer: +${FUEL_RIGHT_H} h fuel and +${XP_RIGHT} XP. A wrong one still earns ${FUEL_TRY_H} h.`;
  return `This sitting: ${sitting.right} of ${sitting.tries} right, +${formatDuration(sitting.fuelH)} fuel, +${sitting.xp} XP.`;
}

function askQuestion() {
  const deck = studyBank.decks.find((d) => d.id === state.study.deck) || studyBank.decks[0];
  const q = nextQuestion(studyBank.b, deck);
  studyQ = q ? { ...q, deck: deck.id, done: false, picked: -1 } : null;
  showQuestion();
}

function showQuestion() {
  const el = $('stQ');
  if (!el) return;
  const Q = studyQ;
  if (!Q) { el.innerHTML = '<p class="muted">No questions in this deck yet.</p>'; return; }
  // Margin's questions are written as HTML (bold, fractions and the like), so they go in as they are.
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
      const r = answer(state, now(state), Q.topic, right);
      sitting.tries += 1;
      if (right) sitting.right += 1;
      sitting.fuelH += r.fuelH;
      sitting.xp += r.xp;
      haptic(right ? [10, 30, 14] : 20);
      floatText('reactor', 0, r.fuelH > 0.01 ? `+${formatDuration(r.fuelH)} fuel` : 'Tank full', right ? '#b6ff6a' : '#ffd37a');
      if (r.wasDormant) { wakeAt = performance.now() / 1000; toast('Mabel clanks, rattles and hums back to life.'); }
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
      <p class="muted">Every minute is ${Math.round(FOCUS_FUEL_PER_MIN * 60)} min of fuel and 1 XP, up to two hours a day. Answers earn more, because they show what you know.</p>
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
    <div class="row"><button class="btn" id="stFocusEnd">${focusLeftMin(state, t) > 0 ? 'Stop early' : 'Collect the fuel'}</button></div>`);
  wireStudyTabs();
  $('stFocusEnd').onclick = endFocus;
}

function clockText(mins) {
  const secs = Math.max(0, Math.round(mins * 60));
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
}

function endFocus() {
  const r = finishFocus(state, now(state));
  if (!r) return;
  persistOnce();
  save();
  updateHUD();
  if (r.wasDormant) wakeAt = performance.now() / 1000;
  if (r.counted > 0) {
    haptic([10, 30, 14]);
    floatText('reactor', 0, `+${formatDuration(r.fuelH || 0.0001)} fuel`, '#b6ff6a');
    toast(`${r.counted} minutes of focus: +${formatDuration(r.fuelH)} fuel and +${r.xp} XP.${r.wasDormant ? ' Mabel is running again.' : ''}`);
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
  if (wasDormant) {
    wakeAt = performance.now() / 1000;
    toast('Mabel clanks, rattles and hums back to life.');
  } else {
    toast('Tank topped up. Eight days of fuel.');
  }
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
    toast(`${got.amount} ${CROPS[got.crop].name} into the crate, plus ${got.seeds} seeds.`);
    refreshSheet(true);
    updateHUD();
    maybeInstallTip();
  }
}

$('actRefuel').onclick = openStudy;
$('fuelBtn').onclick = openReactor;

$('actHarvest').onclick = () => {
  const t = now(state);
  const tally = {};
  let seeds = 0;
  state.plots.forEach((p, i) => {
    const got = harvest(state, t, i);
    if (got) {
      tally[got.crop] = (tally[got.crop] || 0) + got.amount;
      seeds += got.seeds;
      scene.burst('harvest', i, CROPS[got.crop].glow);
      setTimeout(() => floatText('plot', i, `+${got.amount}`, CROPS[got.crop].glow), i * 90);
    }
  });
  const parts = Object.entries(tally).map(([id, n]) => `${n} ${CROPS[id].name}`);
  if (!parts.length) return;
  haptic([12, 40, 18]);
  save();
  toast(`Harvested ${parts.join(', ')}. Plus ${seeds} seeds.`);
  updateHUD();
  if (sheetFor) refreshSheet(true);
  maybeInstallTip();
};

$('actWater').onclick = () => {
  const t = now(state);
  let n = 0;
  state.plots.forEach((p, i) => {
    if (!(p.wetUntil > t) && water(state, t, i)) {
      n++;
      scene.burst('water', i, '#8ad0ff');
      setTimeout(() => floatText('plot', i, '+50% growth', '#8ad0ff'), i * 90);
    }
  });
  if (!n) return;
  haptic(15);
  save();
  toast(`Watered ${n} plot${n > 1 ? 's' : ''}. They'll grow faster for a day.`);
  updateHUD();
  if (sheetFor) refreshSheet(true);
};

$('actPlant').onclick = () => {
  const empty = state.plots.map((p, i) => (p.crop ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return;
  selected = -1;
  sheetFor = { kind: 'plantAll' };
  const sb = seedButtons((id) => {
    const t = now(state);
    let n = 0;
    for (const i of state.plots.map((p, k) => (p.crop ? -1 : k)).filter((k) => k >= 0)) {
      if (plant(state, t, i, id)) {
        n++;
        scene.burst('harvest', i, '#d8b070');
      }
    }
    haptic(10);
    persistOnce();
    save();
    closeSheet();
    toast(n ? `Planted ${n} ${CROPS[id].name}.` : 'Out of seeds for that one.');
    updateHUD();
  });
  showSheet(`<h2>Plant the empty plots</h2><p class="muted">${empty.length} plot${empty.length > 1 ? 's' : ''} empty. Pick a crop to fill them.</p>${sb.html}`);
  sb.wire();
};

// ---------- welcome back ----------
function showModal(html) {
  $('modalCard').innerHTML = html;
  $('modal').hidden = false;
}
function closeModal() { $('modal').hidden = true; }
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) closeModal(); });

function welcomeBack(awayH, result) {
  const t = now(state);
  const lines = [];
  const ripe = state.plots.filter(isRipe).length;
  if (result.ripened.length) lines.push(`${result.ripened.length} crop${result.ripened.length > 1 ? 's' : ''} ripened while you were gone.`);
  else if (ripe) lines.push(`${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe and waiting.`);
  const dormant = isDormant(state);
  if (dormant && state.dormantSince) {
    const since = new Date(state.dormantSince);
    lines.push(`Mabel ran out of fuel on ${since.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' })}. The farm has been dormant for ${formatDuration((t - state.dormantSince) / HOUR)}, with everything paused exactly as you left it.`);
  } else {
    lines.push(`Mabel has ${formatDuration(state.fuel)} of fuel left.`);
  }
  const quip = dormant
    ? 'A fine layer of dust has settled on everything. Nobody minded.'
    : awayH > 72 ? 'The paddock kept busy. It did not write.' : 'The kettle is where you left it.';
  showModal(`<h2>Welcome back</h2>
    <p>You were away ${formatDuration(awayH)}.</p>
    <ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <p class="quip">${quip}</p>
    <div class="row">${dormant ? '<button class="btn" id="wbWake">Study to start Mabel up</button>' : '<button class="btn" id="wbOk">Righto</button>'}</div>`);
  if (dormant) $('wbWake').onclick = () => { closeModal(); openStudy(); };
  else $('wbOk').onclick = closeModal;
}

function firstVisit() {
  showModal(`<h2>Welcome to Glowstead</h2>
    <p>The world ended a while back. Out here it mostly stayed ended. But Mabel, the old farm reactor, has been coaxed back to life, and the paddock beside her has started to grow things again. Strange things. Glowing things.</p>
    <ul>
      <li>Tap a plot to plant, water and harvest.</li>
      <li>Study to keep Mabel fuelled. Each right answer to a course question is ${FUEL_RIGHT_H} hours of fuel, and a full tank lasts 8 days.</li>
      <li>If she runs dry, the farm simply pauses until you're back. Nothing dies.</li>
      <li>Swipe or tap the arrows to flick between the farm's cameras. Free look lets you move about yourself.</li>
    </ul>
    <p class="quip">In the event of survival, please enjoy your farm.</p>
    <div class="row"><button class="btn" id="fvGo">Get started</button></div>`);
  $('fvGo').onclick = closeModal;
}

// ---------- menu ----------
$('menuBtn').onclick = () => {
  const crate = Object.entries(state.crate).filter(([, n]) => n > 0).map(([id, n]) => `${n} ${CROPS[id].name}`);
  const seeds = CROP_ORDER.map((id) => `${state.seeds[id] || 0} ${CROPS[id].name}`);
  showModal(`<button class="sheet-close" id="mClose" aria-label="Close">×</button>
    <h2>The shed</h2>
    <h3>In the crate</h3><p>${crate.length ? esc(crate.join(', ')) : 'Nothing yet. The crate lives in hope.'}</p>
    <p class="muted">Buyers will come by in a later update. For now, it's a very satisfying pile.</p>
    <h3>Seeds</h3><p>${esc(seeds.join(', '))}</p>
    <div class="list">
      <button class="btn ghost" id="mPaper">Read the paper</button>
      <button class="btn ghost" id="mWireless">Tune the wireless</button>
      <button class="btn ghost" id="mVerandah">Sit on the verandah (watch a day go by)</button>
      <button class="btn ghost" id="mInstall">Add to your home screen</button>
      <button class="btn ghost" id="mExport">Save a backup file</button>
      <button class="btn ghost" id="mImport">Load a backup file</button>
    </div>
    <p class="muted">Your farm is saved on this device automatically. There are no accounts and nothing is tracked.</p>`);
  $('mClose').onclick = closeModal;
  $('mVerandah').onclick = () => { closeModal(); startVerandah(); };
  $('mWireless').onclick = wireless;
  $('mPaper').onclick = () => { closeModal(); openPaper(); };
  $('mInstall').onclick = installHelp;
  $('mExport').onclick = exportSave;
  $('mImport').onclick = () => $('importFile').click();
};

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
  if (isStandalone() || state.seen.installTip || !$('sheet').hidden) return;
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
$('clock').onclick = () => { const w = scene.weather(); toast(`${w.name.toUpperCase()}. ${w.quip}`); };

// Test tool: step through each kind of weather, then back to the real forecast.
const WX = [null, 'clear', 'fair', 'overcast', 'haze', 'storm'];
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
  $('devNow').innerHTML = `Game time: ${new Date(t).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}<br>Skipped ahead: ${off ? formatDuration(off / HOUR) : 'none'}<br>Fuel: ${state.fuel.toFixed(1)} h${isDormant(state) ? ' (dormant)' : ''}`;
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
$('devEmpty').onclick = () => { simulate(state, now(state)); state.fuel = 0.01; save(); toast('Tank nearly empty. She’ll run dry in a moment.'); };
$('devReset').onclick = () => {
  clearLocal(store);
  state = newState(Date.now());
  save();
  closeSheet();
  closeModal();
  updateHUD();
  toast('Fresh farm. Time travel reset.');
};

// ---------- start ----------
function start() {
  resize();
  window.addEventListener('resize', resize);
  const t = now(state);
  const awayH = (t - (state.lastVisit || t)) / HOUR;
  const result = simulate(state, t);
  updateHUD();
  if (isNew) firstVisit();
  else if (awayH > 0.5 || isDormant(state)) welcomeBack(awayH, result);
  save();
  if (new URLSearchParams(location.search).has('dev')) openDev();
  requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); return; }
    const t2 = now(state);
    const away = (t2 - state.lastVisit) / HOUR;
    const r = simulate(state, t2);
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
  const b = randomBulletin(lastBulletin);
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
  const harvested = Object.values(state.crate || {}).reduce((a, n) => a + n, 0);
  $('paperScroll').innerHTML = renderPaper({ which, weather: scene.weather().kind, farm: { harvested, fuelH: state.fuel } });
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
