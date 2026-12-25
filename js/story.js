// The locals' stories: letters that turn up at the farm, a few a day, each with either a special order
// to fill or something to say back. Ten chapters for each local and twenty for Nell. The words are in
// js/stories/; the facts they share are in docs/stories.md.
// Nothing here runs out or goes wrong with time: a letter waits as long as it has to.
// Pure logic, tested in tests/stories.test.mjs. (town.js and this file use each other's functions, but
// neither needs the other while it's loading, so the circle is harmless.)
import { STORIES } from './stories/index.js';
import { CROPS } from './crops.js';
import { isOpen, hasBuilt, canGrow, AREA_CROPS, ORDER_UNIT } from './areas.js';
import { good, earn } from './economy.js';
import { simulate, HOUR } from './state.js';
import { orderPay, FOLK } from './town.js';
import { guestNeeds, GUESTS } from './weeks.js';

export { STORIES };
export const GAP_H = 8; // between one letter and the next, whoever it's from
export const REST_H = 30; // before the same local writes again
export const NELL_REST_H = 36;
export const OPEN_MAX = 4; // locals' letters waiting on the player at once (Nell's is extra)
export const LETTER_GOODWILL = 3; // for an answer
export const SPECIAL_GOODWILL = 8; // for a special order
export const KEEP_SPARKS = 3; // with each keepsake

export const nameOf = (who) => (who === 'nell' ? 'Nell' : (FOLK[who] || GUESTS[who]).name);
export const chapterOf = (who, n) => STORIES[who].chapters[n - 1];
export const doneOf = (s, who) => s.town.story.done[who] || 0;
export const openLetter = (s, who) => s.town.story.open.find((l) => l.who === who) || null;
export const unread = (s) => s.town.story.open.filter((l) => !l.read).length;

// ---------------------------------------------------------------- the post
function canWrite(s, t, who, hurry) {
  const S = STORIES[who];
  const Y = s.town.story;
  const c = S.chapters[doneOf(s, who)];
  if (!c || openLetter(s, who) || !(S.area ? isOpen(s, S.area) : s.town.built[S.needs])) return false;
  if (c.built && !s.town.built[c.built]) return false;
  if (c.there && !hasBuilt(s, S.area, c.there)) return false;
  if (c.after && doneOf(s, c.after[0]) < c.after[1]) return false;
  if (who !== 'nell' && Y.open.filter((l) => l.who !== 'nell').length >= OPEN_MAX) return false;
  return hurry || !Y.at[who] || t >= Y.at[who] + (who === 'nell' ? NELL_REST_H : REST_H) * HOUR;
}
// Who writes next: Nell if she has something to say, then anyone new to town, then whoever has been
// quiet longest.
function nextWriter(s, t, hurry) {
  const Y = s.town.story;
  const up = Object.keys(STORIES).filter((who) => canWrite(s, t, who, hurry));
  if (up.includes('nell')) return 'nell';
  return up.sort((a, b) => (Y.at[a] || 0) - (Y.at[b] || 0))[0] || null;
}
// What a special order asks for: every everyday crop the chapter lists, and any spliced one the player
// has already bred, shared out over about as much ground as a big order on the board.
export function specialGoods(s, c) {
  const ids = c.want.filter((id) => (AREA_CROPS[id] ? canGrow(s, id) : !CROPS[id].parents || s.town.found[id]));
  const tiles = Math.max(2, Math.min(42, (3 + Math.sqrt(s.town.delivered) * 1.6) * c.size));
  return Object.fromEntries(ids.map((id) => [id, Math.max(1, Math.round(tiles / ids.length)) * (AREA_CROPS[id] ? ORDER_UNIT : CROPS[id].yield)]));
}
function write(s, t, who) {
  const n = doneOf(s, who) + 1;
  const c = chapterOf(who, n);
  const l = { who, n, t, read: false };
  if (c.want) {
    l.goods = specialGoods(s, c);
    // Nearly twice the market: these are favours for friends, and friends overpay.
    l.pay = Math.round(Object.entries(l.goods).reduce((a, [id, q]) => a + good(id).price * q, 0) * 1.9 + 10);
  }
  s.town.story.open.push(l);
  return l;
}
// Brings whatever post is due. After a long time away there are up to three waiting, never a pile.
// hurry (the test panel) brings the next one now.
export function bringPost(s, t, hurry = false) {
  const Y = s.town.story;
  const got = [];
  while (hurry ? !got.length : t >= Y.next) {
    const who = nextWriter(s, t, hurry);
    if (!who) break;
    got.push(write(s, t, who));
    Y.next = Y.next ? Math.max(Y.next + GAP_H * HOUR, t - 2 * GAP_H * HOUR) : t + GAP_H * HOUR;
  }
  return got;
}
export function readLetter(s, who) {
  const l = openLetter(s, who);
  if (l) l.read = true;
  return l;
}

// ---------------------------------------------------------------- finishing a chapter
function finish(s, t, l) {
  const Y = s.town.story;
  Y.open.splice(Y.open.indexOf(l), 1);
  Y.done[l.who] = l.n;
  Y.at[l.who] = t;
  const keep = STORIES[l.who].keeps[l.n] || null;
  if (keep) s.town.sparks += KEEP_SPARKS;
  return keep;
}
// Says one of the two things. Returns what comes back: { reply, goodwill, keep }.
export function answerLetter(s, t, who, k) {
  const l = openLetter(s, who);
  const c = l && chapterOf(who, l.n);
  if (!c || !c.say || !c.say[k]) return null;
  s.town.story.picks[`${who}-${l.n}`] = k;
  s.town.goodwill += LETTER_GOODWILL;
  return { reply: c.say[k][1], goodwill: LETTER_GOODWILL, keep: finish(s, t, l) };
}
export const specialPay = (s, l) => orderPay(s, l);
export const canSend = (s, l) => !!l.goods && Object.entries(l.goods).every(([id, q]) => (s.crate[id] || 0) >= q);
// Sends a special order off. Returns { reply, pay, goodwill, keep }.
export function sendSpecial(s, t, who) {
  simulate(s, t);
  const l = openLetter(s, who);
  if (!l || !canSend(s, l)) return null;
  const pay = specialPay(s, l);
  for (const [id, q] of Object.entries(l.goods)) s.crate[id] -= q;
  earn(s, pay, t, 'sales', `Special order for ${nameOf(who)}`);
  s.town.goodwill += SPECIAL_GOODWILL;
  return { reply: chapterOf(who, l.n).thanks, pay, goodwill: SPECIAL_GOODWILL, keep: finish(s, t, l) };
}
// Each crop a special order or a visiting traveller wants, shaped like an order on the board, so planting for one works the same.
export function specialNeeds(s) {
  return s.town.story.open.filter((l) => l.goods && l.read)
    .flatMap((l) => Object.entries(l.goods).map(([id, qty]) => ({ id: `special-${l.who}-${id}`, who: l.who, good: id, qty })))
    .concat(guestNeeds(s));
}

// Every keepsake earned so far: [{ who, n, name, text }].
export function keepsakes(s) {
  return Object.entries(STORIES).flatMap(([who, S]) => Object.entries(S.keeps)
    .filter(([n]) => doneOf(s, who) >= +n).map(([n, [name, text]]) => ({ who, n: +n, name, text })));
}
export const KEEPSAKES = Object.values(STORIES).reduce((a, S) => a + Object.keys(S.keeps).length, 0);

// ---------------------------------------------------------------- Nell mentions the post
export function storyAdvice(s) {
  const Y = s.town.story;
  const out = { first: [], later: [] };
  for (const l of Y.open) {
    const c = chapterOf(l.who, l.n);
    const key = `${l.who}-${l.n}`;
    const me = l.who === 'nell';
    if (!l.read) out.first.push({ id: `letter-${key}`, say: me ? 'I’ve left something on the kitchen table for you. When you’ve a minute.' : `There’s a letter from ${nameOf(l.who)}. “${c.t}”, it says on the front.`, label: 'Read it', act: 'letter', who: l.who });
    else if (canSend(s, l)) out.first.push({ id: `special-${key}`, say: me ? 'You’ve got everything I asked for. You are good.' : `That’s everything ${nameOf(l.who)} asked for in that letter, sitting in the crate.`, label: 'Send it', act: 'special', who: l.who });
    else if (c.say) out.later.push({ id: `answer-${key}`, say: me ? 'You never said, about that note I left you.' : `${nameOf(l.who)} would love an answer to that letter. No hurry.`, label: 'Answer it', act: 'letter', who: l.who });
  }
  return out;
}

// ---------------------------------------------------------------- on the wireless
// What the railway band sounds like, as far as Nell's story has got.
const BAND = 'Railway band, 4.10 pm';
const RADIO = [
  [3, 4, 'A woman’s voice, very clear. “Rainfall. Nil.” A click. That seems to be the whole programme.'],
  [5, 10, '“Rainfall, nil.” Then, very faint, a man: “Port Halcyon. Three millimetres.” A pause that goes on slightly longer than it needs to.'],
  [8, 10, '“Nil.” “Fog.” “How thick?” “Can’t see my tea.” Neither of them signs off for some time.'],
  [11, 12, 'Static. At ten past four, nothing. At eleven past, a man says, “Inland? You there?” He says it again at quarter past.'],
  [13, 18, 'The rainfall was read at 4.10. It is now 5.35 and they are discussing a frog.'],
  [16, 18, '“Letter six.” “Don’t.” “‘Dear Nell, I have attempted a poem.’” “Nell, don’t.” “‘The sea is big.’” “I was on a lot of medicine.”'],
  [19, 20, '“Rainfall.” “Nil.” “I was going to say nil.” Somebody puts a kettle on.'],
];
export function radioFor(s) {
  const n = doneOf(s, 'nell');
  return RADIO.filter(([from, to]) => n >= from && n <= to).map(([, , text]) => ({ from: BAND, text }));
}
