// How hard the picture works. Phones and slow computers step down a ladder of settings until the
// frame rate is smooth, and the step that worked is remembered for next time.
// Each rung: pixel ratio cap, bloom size divisor (0 = no glow pass), fine lens detail (sharpen and
// fringe), how often the sun's shadows are redrawn (every Nth frame), and anti-aliasing samples.
export const PHONE = (() => {
  try {
    const coarse = matchMedia('(pointer: coarse)').matches;
    const small = Math.min(screen.width, screen.height) < 900;
    return (coarse && small) || /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent);
  } catch {
    return false;
  }
})();

export const LEVELS = [
  { pr: 2, bloom: 2, fine: true, shadowEvery: 1, msaa: 4 },
  { pr: 1.75, bloom: 2, fine: true, shadowEvery: 1, msaa: 4 },
  { pr: 1.5, bloom: 3, fine: false, shadowEvery: 2, msaa: 4 },
  { pr: 1.35, bloom: 4, fine: false, shadowEvery: 2, msaa: 2 },
  { pr: 1.2, bloom: 4, fine: false, shadowEvery: 3, msaa: 2 },
  { pr: 1.05, bloom: 0, fine: false, shadowEvery: 3, msaa: 2 },
  { pr: 0.9, bloom: 0, fine: false, shadowEvery: 4, msaa: 0 },
  { pr: 0.75, bloom: 0, fine: false, shadowEvery: 4, msaa: 0 },
];

// Phones never climb above this rung: the extra sharpness isn't visible on a small screen, and the
// heat it makes would slow the phone down a few minutes later.
export const BEST = PHONE ? 2 : 0;
const START = PHONE ? 2 : 0;
const KEY = 'glowstead-quality';

// Lighter scenery on phones: fewer grass clumps (each a little bigger), and the tiny stones and
// far spinifex don't cast shadows.
export const SCENERY = PHONE
  ? { grass: 0.62, grassScale: 1.18, smallShadows: false, shadowMap: 1536 }
  : { grass: 1, grassScale: 1, smallShadows: true, shadowMap: 2048 };

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.phone === PHONE && Number.isInteger(v.level)) return v;
  } catch { /* private mode: just start fresh */ }
  return null;
}
function store(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* fine */ }
}

// Watches frame times while the picture runs at full speed and moves up or down the ladder.
// Steps down quickly when frames are dropped; steps up only after a long smooth stretch, and if a
// step up turns out to be too much, it goes back and stops trying.
export function createGovernor(apply) {
  const saved = load();
  // Phones don't step up while running, so each start tries one rung better than last time.
  let level = saved ? Math.max(BEST, Math.min(LEVELS.length - 1, saved.level - (PHONE ? 1 : 0))) : START;
  let ceiling = saved ? Math.max(BEST, Math.min(level, saved.ceiling ?? BEST)) : BEST;
  let samples = [];
  let last = 0;
  let calm = 0;
  let cooldown = 45;
  let probing = -1;
  let probeGood = 0;
  let force = null;
  let wasFull = false;
  let slowRuns = 0;
  apply(LEVELS[level], level);

  function set(l, why) {
    if (l === level) return;
    level = l;
    samples = [];
    calm = 0;
    cooldown = PHONE ? 120 : 45;
    apply(LEVELS[level], level, why);
    store({ phone: PHONE, level, ceiling });
  }

  // Called once per rendered frame. `full` is false while the picture is idling at a lower rate.
  function tick(now, full) {
    const dt = now - last;
    last = now;
    const was = wasFull;
    wasFull = full;
    if (!full || !was || force !== null || dt > 250) return;
    if (cooldown > 0) { cooldown--; return; }
    samples.push(dt);
    if (samples.length < 45) return;
    const sorted = samples.slice().sort((a, b) => a - b);
    const median = sorted[sorted.length >> 1];
    const slow = samples.filter((d) => d > 24).length / samples.length;
    samples = [];
    const isSlow = median > 21 || slow > 0.22;
    slowRuns = isSlow ? slowRuns + 1 : 0;
    // Every change of rung rebuilds the picture's buffers, which flashes on phones, so a phone only
    // steps down after two slow stretches in a row (not for one busy moment, like a camera glide),
    // and never steps back up while it's running: it tries a better rung next time it starts.
    if (isSlow && PHONE && slowRuns < 2) return;
    if (isSlow && level < LEVELS.length - 1) {
      slowRuns = 0;
      // A step up that didn't hold: go back and don't try again.
      if (probing === level) ceiling = level + 1;
      probing = -1;
      set(level + 1, 'slow');
      return;
    }
    if (probing === level && slow < 0.05 && ++probeGood >= 4) probing = -1;
    if (median < 17.6 && slow < 0.04) calm++;
    else calm = 0;
    if (calm >= 6 && level > ceiling && !PHONE) {
      probing = level - 1;
      probeGood = 0;
      set(level - 1, 'smooth');
    }
  }

  return {
    tick,
    level: () => level,
    // For the test panel: pin a rung, or null to let it choose again.
    force(l) {
      force = l;
      if (l !== null) {
        level = Math.max(0, Math.min(LEVELS.length - 1, l));
        apply(LEVELS[level], level, 'forced');
      }
    },
  };
}
