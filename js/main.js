// Start-up, input, the main loop and all the on-screen panels.
import { CROPS, CROP_ORDER } from './crops.js';
import {
  HOUR, FUEL_MAX_H, now, newState, simulate, plant, water, harvest, refuel,
  isRipe, isDormant, hoursLeft, loadLocal, saveLocal, clearLocal, serialise, parseSave,
  formatDuration,
} from './state.js';
import { createScene, hitTest, W, H, SKY_TOP } from './scene.js';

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
const ctx = canvas.getContext('2d');
const scene = createScene();
const view = { scale: 1, camX: 0, camY: 0, vw: 0, vh: 0, dpr: 1 };
let selected = -1;
let wakeAt = 0;
let verandah = null; // { start, fromHour }
let deferredInstall = null;

function save() {
  state.lastVisit = now(state);
  saveLocal(store, state);
}

// ---------- layout and camera ----------
function resize() {
  view.dpr = Math.min(2, window.devicePixelRatio || 1);
  view.vw = window.innerWidth;
  view.vh = window.innerHeight;
  canvas.width = Math.round(view.vw * view.dpr);
  canvas.height = Math.round(view.vh * view.dpr);
  // Fill the screen with the scene, so there are never empty edges.
  // Fill the screen with the scene, so there are never empty edges.
  // Tall phone screens zoom out a little and show extra sky, so the reactor and field fit side by side.
  const portrait = view.vw / view.vh < 0.9;
  view.scale = portrait
    ? Math.max(view.vw / 540, view.vh / (H - SKY_TOP))
    : Math.max(view.vh / (H * 0.82), view.vw / W);
  if (!resize.done) {
    // Start looking at the reactor and the field.
    view.camX = 835 - view.vw / view.scale / 2;
    if (portrait) view.camX = 572;
    view.camY = H - view.vh / view.scale - (portrait ? 10 : 40);
    resize.done = true;
  }
  clampCam();
}

function clampCam() {
  const visW = view.vw / view.scale;
  const visH = view.vh / view.scale;
  view.camX = Math.max(0, Math.min(W - visW, view.camX));
  view.camY = Math.max(SKY_TOP, Math.min(H - visH, view.camY));
}

function toWorld(px, py) {
  return [view.camX + px / view.scale, view.camY + py / view.scale];
}

// ---------- input: drag to pan, tap to act ----------
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (verandah) { stopVerandah(); return; }
  drag = { x: e.clientX, y: e.clientY, cx: view.camX, cy: view.camY, moved: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 8) {
    drag.moved = true;
    canvas.classList.add('dragging');
  }
  if (drag.moved) {
    view.camX = drag.cx - dx / view.scale;
    view.camY = drag.cy - dy / view.scale;
    clampCam();
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const wasDrag = drag.moved;
  drag = null;
  canvas.classList.remove('dragging');
  if (wasDrag) return;
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  const hit = hitTest(wx, wy);
  if (!hit) { closeSheet(); return; }
  if (hit.kind === 'reactor') openReactor();
  else openPlot(hit.index);
});
canvas.addEventListener('pointercancel', () => { drag = null; canvas.classList.remove('dragging'); });
window.addEventListener('wheel', (e) => {
  view.camX += (e.deltaX || e.deltaY) / view.scale;
  clampCam();
}, { passive: true });

// ---------- the main loop ----------
function frame(ms) {
  const t = now(state);
  let hour = localHour(t);
  if (verandah) {
    const k = (ms - verandah.start) / 20000;
    if (k >= 1) stopVerandah();
    else hour = (verandah.fromHour + k * 24) % 24;
  }
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, -view.camX * view.dpr * view.scale, -view.camY * view.dpr * view.scale);
  scene.draw(ctx, view, { time: ms, hour, state, now: t, selected, wakeAt: wakeAt ? wakeAt : 0 });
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
  const t = now(state);
  const fuelFrac = state.fuel / FUEL_MAX_H;
  $('fuelFill').style.width = `${Math.max(0, fuelFrac * 100)}%`;
  $('fuelFill').classList.toggle('low', fuelFrac < 0.2);
  const dormant = isDormant(state);
  $('fuelBtn').classList.toggle('dormant', dormant);
  $('fuelText').textContent = dormant ? 'Asleep' : `${formatDuration(state.fuel)} left`;
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
  $('clock').textContent = view.vw < 600
    ? `${d.toLocaleDateString('en-AU', { weekday: 'short' })} ${time}`
    : `${d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}, ${time}`;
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
  $('sheet').hidden = true;
  sheetFor = null;
  selected = -1;
}

function showSheet(html) {
  const el = $('sheet');
  el.innerHTML = `<button class="sheet-close" aria-label="Close">×</button>${html}`;
  el.hidden = false;
  el.querySelector('.sheet-close').onclick = closeSheet;
  $('installTip').hidden = true;
}

function openPlot(i) {
  selected = i;
  sheetFor = { kind: 'plot', i };
  refreshSheet(true);
}

function openReactor() {
  selected = -1;
  sheetFor = { kind: 'reactor' };
  refreshSheet(true);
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
  if (!sheetFor || sheetFor.kind === 'plantAll') return;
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
      <p class="quip">A full tank lasts 8 days. Genuine reactor fuel. Probably.</p>
      <div class="row"><button class="btn" id="sheetRefuel">${dormant ? 'Wake Mabel up' : 'Top up the tank'}</button></div>`);
    $('sheetRefuel').onclick = doRefuel;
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
  else if (dormant) status = '<b>Paused.</b> The reactor is out of fuel, so nothing is growing. Refuel to carry on.';
  else status = `Ready in about <b>${formatDuration(hoursLeft(p, t))}</b>.`;
  showSheet(`<h2>${c.name}</h2>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <p>${status}</p>
    ${ripe ? '' : `<p class="muted">${wet ? `Watered. Growing 50% faster for another ${formatDuration((p.wetUntil - t) / HOUR)}.` : 'Dry. Water it to grow 50% faster for a day.'}</p>`}
    <p class="quip">${esc(c.blurb)}</p>
    <div class="row">${ripe ? '<button class="btn" id="sheetHarvest">Harvest</button>' : `<button class="btn" id="sheetWater" ${wet ? 'disabled' : ''}>Water</button>`}</div>`);
  if (ripe) $('sheetHarvest').onclick = () => { doHarvestOne(i); };
  else if (!wet) $('sheetWater').onclick = () => { water(state, now(state), i); save(); toast('Watered. Lovely.'); refreshSheet(true); updateHUD(); };
}

// ---------- actions ----------
function doRefuel() {
  const { wasDormant } = refuel(state, now(state));
  persistOnce();
  save();
  if (wasDormant) {
    wakeAt = performance.now() / 1000;
    toast('Mabel coughs, blinks and hums back to life.');
  } else {
    toast('Tank topped up. Eight days of fuel.');
  }
  updateHUD();
  if (sheetFor) refreshSheet(true);
}

function doHarvestOne(i) {
  const got = harvest(state, now(state), i);
  if (got) {
    save();
    toast(`${got.amount} ${CROPS[got.crop].name} into the crate, plus ${got.seeds} seeds.`);
    refreshSheet(true);
    updateHUD();
    maybeInstallTip();
  }
}

$('actRefuel').onclick = () => {
  if (state.fuel > FUEL_MAX_H - 0.5) { toast("Mabel's already full. She appreciates the thought."); return; }
  doRefuel();
};
$('fuelBtn').onclick = openReactor;

$('actHarvest').onclick = () => {
  const t = now(state);
  const tally = {};
  let seeds = 0;
  state.plots.forEach((p, i) => {
    const got = harvest(state, t, i);
    if (got) { tally[got.crop] = (tally[got.crop] || 0) + got.amount; seeds += got.seeds; }
  });
  const parts = Object.entries(tally).map(([id, n]) => `${n} ${CROPS[id].name}`);
  if (!parts.length) return;
  save();
  toast(`Harvested ${parts.join(', ')}. Plus ${seeds} seeds.`);
  updateHUD();
  if (sheetFor) refreshSheet(true);
  maybeInstallTip();
};

$('actWater').onclick = () => {
  const t = now(state);
  let n = 0;
  state.plots.forEach((p, i) => { if (!(p.wetUntil > t) && water(state, t, i)) n++; });
  if (!n) return;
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
      if (plant(state, t, i, id)) n++;
    }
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
    <div class="row">${dormant ? '<button class="btn" id="wbWake">Wake Mabel up</button>' : '<button class="btn" id="wbOk">Righto</button>'}</div>`);
  if (dormant) $('wbWake').onclick = () => { closeModal(); doRefuel(); };
  else $('wbOk').onclick = closeModal;
}

function firstVisit() {
  showModal(`<h2>Welcome to Glowstead</h2>
    <p>The world ended a while back. Out here it mostly stayed ended. But Mabel, the old farm reactor, has been coaxed back to life, and the paddock beside her has started to grow things again. Strange things. Glowing things.</p>
    <ul>
      <li>Tap a plot to plant, water and harvest.</li>
      <li>Keep Mabel fuelled. A full tank lasts 8 days.</li>
      <li>If she runs dry, the farm simply sleeps until you're back. Nothing dies.</li>
      <li>Swipe to look around.</li>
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
      <button class="btn ghost" id="mVerandah">Sit on the verandah (watch a day go by)</button>
      <button class="btn ghost" id="mInstall">Add to your home screen</button>
      <button class="btn ghost" id="mExport">Save a backup file</button>
      <button class="btn ghost" id="mImport">Load a backup file</button>
    </div>
    <p class="muted">Your farm is saved on this device automatically. There are no accounts and nothing is tracked.</p>`);
  $('mClose').onclick = closeModal;
  $('mVerandah').onclick = () => { closeModal(); startVerandah(); };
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
$('devEmpty').onclick = () => { simulate(state, now(state)); state.fuel = 0.01; save(); toast('Tank nearly empty. She will nod off in a moment.'); };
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
