// Small helpers shared by the three newspapers.
export const DAY = 86400000;

// A repeatable random sequence from a number, so each day's edition is the same for everyone.
export function seeded(n) {
  let s = (n * 2654435761) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Rotate through a list by day, so the same picture doesn't come round two days running.
export function rotate(arr, day, k = 0, step = 1) {
  return arr[(((day * step + k) % arr.length) + arr.length) % arr.length];
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Pictures: the single-file preview swaps in inlined copies.
export const imgSrc = (f) => (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[f]) || f;

// Deal n things from a list for a day, like cards off one shuffled pack: nothing comes round again until
// everything else has had its turn, so a list of 110 dealt five a day lasts three weeks.
const packs = new Map();
export function deal(arr, day, n = 1, salt = 1) {
  const size = arr.length;
  const key = `${size}/${salt}`;
  if (!packs.has(key)) {
    const R = seeded(salt * 7919 + 13);
    R(); R(); // the generator's first numbers follow the seed too closely
    const a = Array.from({ length: size }, (_, i) => i);
    for (let i = size - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    packs.set(key, a);
  }
  const pack = packs.get(key);
  return Array.from({ length: Math.min(n, size) }, (_, k) => arr[pack[(((day * n + k) % size) + size) % size]]);
}
