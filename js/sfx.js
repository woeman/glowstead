// The farm's own noises (v1.2), all made in code, so there is nothing to download: a pluck that
// climbs a scale as you pick, water, seed going in, coins, a hammer, a spark, a page. Quiet, soft
// at the edges, and never two on top of each other quickly enough to buzz. Phones only allow sound
// after a tap, so nothing is set up until the first one. On or off is kept in "glowstead-sfx".
const KEY = 'glowstead-sfx';
let ctx = null;
let out = null;
let noiseBuf = null;
let wanted = true;
try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* private mode */ }
export const sfxOn = () => wanted;
export function toggleSfx() {
  wanted = !wanted;
  try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (e) { /* private mode */ }
  if (wanted) { wake(); play.coin(); }
  return wanted;
}
function wake() {
  if (!wanted) return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    // Everything goes through one gentle limiter, so a big harvest can't clip a phone's speaker.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 6;
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(comp);
    comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
}
if (typeof document !== 'undefined') {
  addEventListener('pointerdown', () => { wake(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx && document.hidden) ctx.suspend().catch(() => {}); else if (ctx && wanted) ctx.resume().catch(() => {}); });
}

function tone(f, { at = 0, len = 0.25, vol = 0.2, type = 'sine', to = 0, attack = 0.004 } = {}) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.03);
}
function hiss({ at = 0, len = 0.12, vol = 0.1, freq = 2000, q = 0.8, to = 0, type = 'bandpass' } = {}) {
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.7, len + 0.05);
}
// Five notes that can't clash however fast they come.
const SCALE = [0, 2, 4, 7, 9];
const note = (k, base = 293.66) => base * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12);
let lastPick = 0;
let run = 0;
export function resetRun() { run = 0; }
const play = {
  // Each one picked in a run is a step up the scale, then it wanders about at the top.
  pick() {
    const now = performance.now();
    if (now - lastPick > 900) run = 0;
    if (now - lastPick < 34) return;
    lastPick = now;
    const k = run < 15 ? run : 10 + ((run * 7) % 6);
    run++;
    const f = note(k);
    tone(f, { len: 0.28, vol: 0.2, type: 'triangle' });
    tone(f * 2.01, { len: 0.14, vol: 0.05 });
    hiss({ len: 0.05, vol: 0.07, freq: 1800 + Math.random() * 900 });
    tone(130, { len: 0.07, vol: 0.12, to: 70 });
  },
  spark() { [12, 14, 17, 19].forEach((k, i) => tone(note(k), { at: i * 0.055, len: 0.5, vol: 0.09 })); },
  water() { for (let i = 0; i < 5; i++) hiss({ at: i * 0.05 + Math.random() * 0.03, len: 0.24, vol: 0.05, freq: 2600 - i * 260, to: 900, q: 0.6 }); tone(520, { at: 0.06, len: 0.12, vol: 0.05, to: 880 }); tone(430, { at: 0.18, len: 0.12, vol: 0.05, to: 760 }); },
  plant() { hiss({ len: 0.09, vol: 0.14, freq: 420, q: 0.7 }); tone(150, { len: 0.1, vol: 0.16, to: 80 }); tone(note(2), { at: 0.08, len: 0.16, vol: 0.06, type: 'triangle' }); },
  coin() { tone(1318, { len: 0.09, vol: 0.08, type: 'triangle' }); tone(1760, { at: 0.07, len: 0.42, vol: 0.09, type: 'triangle' }); },
  deliver() { play.thud(); [5, 7, 9, 12].forEach((k, i) => tone(note(k), { at: 0.06 + i * 0.08, len: 0.5, vol: 0.11, type: 'triangle' })); play.later(320, 'coin'); },
  thud() { hiss({ len: 0.1, vol: 0.14, freq: 300, q: 0.6 }); tone(110, { len: 0.16, vol: 0.24, to: 55 }); },
  // Hammering, then the chord when it's up.
  build() {
    [0, 0.17, 0.34, 0.62, 0.76].forEach((at, i) => { hiss({ at, len: 0.05, vol: 0.14, freq: 1500 + (i % 2) * 500, q: 2.5 }); tone(200 + (i % 2) * 40, { at, len: 0.08, vol: 0.14, to: 120 }); });
    [0, 5, 7, 9, 12].forEach((k, i) => tone(note(k), { at: 1.0 + i * 0.045, len: 1.4, vol: 0.08, type: 'triangle', attack: 0.02 }));
  },
  splice() { tone(180, { len: 0.9, vol: 0.07, to: 1400, type: 'sawtooth', attack: 0.2 }); hiss({ len: 0.9, vol: 0.05, freq: 600, to: 6000, q: 3 }); [10, 12, 14, 17, 19].forEach((k, i) => tone(note(k), { at: 0.85 + i * 0.06, len: 0.9, vol: 0.09 })); },
  sizzle() { hiss({ len: 1.1, vol: 0.08, freq: 5200, to: 3200, q: 0.5 }); hiss({ at: 0.12, len: 0.7, vol: 0.05, freq: 7000, q: 1 }); [5, 9, 12].forEach((k, i) => tone(note(k), { at: 0.7 + i * 0.07, len: 0.5, vol: 0.08, type: 'triangle' })); },
  grow() { tone(70, { len: 1.6, vol: 0.2, to: 140, attack: 0.3 }); [0, 4, 7, 10].forEach((k, i) => tone(note(k, 146.8), { at: 0.2 + i * 0.16, len: 1.6, vol: 0.09, attack: 0.08 })); },
  tap() { tone(700, { len: 0.045, vol: 0.05, type: 'triangle', to: 500 }); },
  page() { hiss({ len: 0.18, vol: 0.06, freq: 3000, to: 1200, q: 0.5 }); },
  no() { tone(220, { len: 0.12, vol: 0.09, type: 'triangle' }); tone(185, { at: 0.1, len: 0.2, vol: 0.09, type: 'triangle' }); },
  later(ms, k) { setTimeout(() => sfx(k), ms); },
};
export function sfx(kind) {
  if (!wanted || typeof document === 'undefined' || document.hidden || !ctx || !play[kind]) return;
  if (ctx.state !== 'running') { wake(); if (ctx.state !== 'running') return; }
  try { play[kind](); } catch (e) { /* a sound is never worth an error */ }
}
