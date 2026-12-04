// Small helpers shared by the three newspapers.
export const DAY = 86400000;

// A repeatable random sequence from a number, so each day's edition is the same for everyone.
export function seeded(n) {
  let s = (n * 2654435761) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Pick n different things from a list.
export function pickN(R, arr, n) {
  const a = arr.slice();
  const out = [];
  for (let i = 0; i < n && a.length; i++) out.push(a.splice(Math.floor(R() * a.length), 1)[0]);
  return out;
}

// Rotate through a list by day, so the same picture doesn't come round two days running.
export function rotate(arr, day, k = 0, step = 1) {
  return arr[(((day * step + k) % arr.length) + arr.length) % arr.length];
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Pictures: the single-file preview swaps in inlined copies.
export const imgSrc = (f) => (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[f]) || f;
