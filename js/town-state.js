// The empty shape of everything the town keeps in a save (v1.2), and how an older save is given one.
// Kept apart from town.js so state.js can use it without a circle of imports.
// The locals' stories (story.js): when the next letter is due, letters waiting on the player, chapters
// finished, when each local's last one was, what was said back, and how many order lines each has used.
export function emptyStory() { return { next: 0, open: [], done: {}, at: {}, picks: {}, said: {} }; }
// The week's goings-on (weeks.js): travellers in town and how many times each has called, parcels, the
// Show, and the kinds of odd weather in Nell's rain book. Numbers count weeks or shows already seen to.
export function emptyWeeks() {
  return { on: false, week: 0, odd: 0, show: 0, looked: -1, guests: [], calls: {}, step: 0, opened: 0, parcelAt: 0, entries: {}, results: [], rosettes: {}, rain: {} };
}
export function emptyTown(t) {
  return {
    goodwill: 0, // what the locals think of you; opens the next thing on the town plan
    delivered: 0, // orders filled
    seq: 0, // orders ever written, so each one is different
    orders: [], // the notices on the board now
    swapAt: 0, // when an order can next be swapped for another
    built: {}, // town plan: { id: when }
    decor: {}, // { spot: item }
    sparks: 0, // what the splicing bench runs on
    sparkDay: 0, // the day the last one was found, and how many that day
    sparkN: 0,
    picked: 0, // plants ever harvested
    strains: {}, // { crop: { quick, big, bright } }
    found: {}, // spliced crops bred so far: { id: when }
    meals: {}, // dishes worked out so far: { id: times cooked }
    menu: [], // on at the Galah now: { id, name, price, left, prog }
    forest: [], // giants: { slot, crop, t }
    hands: 0, // helping hands waiting to be used
    handAt: t, // when a neighbour last dropped in (or would have)
    learn: 0, // right answers towards the next hand
    learnDay: '', // the day study last counted for the town, and how much that day
    learnN: 0,
    given: {}, // what helping hands have brought for the next place on the plan: { good: n }
    tries: {}, // chances each stray has had to turn up (strays.js)
    clues: {}, // parents Pru has named for crops not bred yet: { id: [parent, ...] }
    pages: {}, // pages of the almanac and Dot's book already thanked for (almanac.js)
    news: [], // finds waiting to be shown, however they came about
    snooze: {}, // Nell's suggestions put off for now: { id: until }
    story: emptyStory(),
    wk: emptyWeeks(),
    since: t,
  };
}

// Study helps the town (Will, Dec 25). Each right answer is a point of goodwill, and every fifth one
// brings a neighbour round with a helping hand, to use on an order or the next place (town.js).
// Ten minutes of focus time counts as one right answer. Past the day's most, study still earns its
// XP and grant; the town just can't be built in one sitting, so the farm keeps mattering.
export const HAND_EVERY = 5;
export const TOWN_STUDY_DAY = 30;
export const FOCUS_PER_ANSWER = 10; // minutes
export function townStudyLeft(T, day) { return T.learnDay === day ? Math.max(0, TOWN_STUDY_DAY - T.learnN) : TOWN_STUDY_DAY; }
// n right answers' worth of study on this day. Returns what it did: { goodwill, hands }.
export function studyForTown(T, day, n) {
  const k = Math.min(n, townStudyLeft(T, day));
  if (T.learnDay !== day) { T.learnDay = day; T.learnN = 0; }
  T.learnN += k;
  T.goodwill += k;
  T.learn += k;
  const hands = Math.floor(T.learn / HAND_EVERY);
  T.learn -= hands * HAND_EVERY;
  T.hands += hands;
  return { goodwill: k, hands };
}

// A neighbour drops in about once a day to lend a hand, whether or not anyone is home, and three can be
// waiting at once. So nobody has to study, or turn up daily, to have hands to use (Will, Dec 25: the
// game stands on its own). Studying brings more. Returns how many turned up.
export const DROP_IN_MS = 24 * 3600 * 1000;
export const DROP_IN_MAX = 3;
export function dropIn(T, t) {
  const due = Math.floor((t - T.handAt) / DROP_IN_MS);
  if (due < 1) return 0;
  T.handAt += due * DROP_IN_MS;
  const n = Math.max(0, Math.min(due, DROP_IN_MAX - T.hands));
  T.hands += n;
  return n;
}

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// old laid over base, keeping only what's the right sort of thing.
function mended(base, old) {
  const out = Object.assign({}, base, old);
  for (const [k, v] of Object.entries(base)) {
    if (Array.isArray(v) ? !Array.isArray(out[k]) : plain(v) ? !plain(out[k]) : typeof v === 'number' ? !Number.isFinite(out[k]) : typeof out[k] !== typeof v) out[k] = v;
  }
  return out;
}
// Fills in whatever a save is missing. A farm from before the town gets two sparks for its trouble.
export function cleanTown(old, t) {
  const base = emptyTown(t);
  if (!plain(old)) return Object.assign(base, { sparks: 2 });
  const out = Object.assign({}, base, old);
  for (const [k, v] of Object.entries(base)) {
    if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = v;
    else if (plain(v) && !plain(out[k])) out[k] = v;
    else if (typeof v === 'number' && !Number.isFinite(out[k])) out[k] = v;
  }
  out.story = mended(emptyStory(), out.story);
  out.wk = mended(emptyWeeks(), out.wk);
  return out;
}
