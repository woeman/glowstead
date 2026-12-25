// The letters: the Letters tab on the Town sheet, and the letter itself on its own bit of paper.
// The rules are in story.js. `h` is what it borrows from town-ui.js.
import { CROPS } from './crops.js';
import { good } from './economy.js';
import { formatDuration, HOUR } from './state.js';
import { FOLK, tilesNeeded } from './town.js';
import * as Y from './story.js';
import { sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);

export function createLetters(ctx, h) {
  const { esc, toast, haptic } = ctx;
  const { money, dot, need, btn, nellPic } = h;
  const st = () => ctx.state();
  const now = () => ctx.now();
  let shown = null; // whose old letters are unfolded on the tab
  const face = (who, big = '') => (who === 'nell' ? `<img class="tw-face ${big}" src="${nellPic}" alt="">` : h.face(who, big));
  const role = (who) => (who === 'nell' ? 'at the kitchen table' : FOLK[who].role);
  const paras = (text) => text.split('\n').map((p) => `<p>${esc(p)}</p>`).join('');

  // ---------- the tab ----------
  function tab(s, t) {
    const T = s.town;
    if (!T.built.stall) return '<div class="tw-lock"><p>No post yet. The farm hasn’t got a letterbox, or anybody to write to it.</p><p class="muted">Build the <b>Farm-gate stall</b> and Merv will bring it round.</p></div>';
    const open = [...T.story.open].sort((a, b) => a.read - b.read || b.t - a.t).map((l) => {
      const c = Y.chapterOf(l.who, l.n);
      const ok = Y.canSend(s, l);
      return `<article class="tw-order lt-item${ok || !l.read ? ' ready' : ''}"><header>${face(l.who)}<div><b>${Y.nameOf(l.who)}</b><span>${esc(role(l.who))}</span></div>${l.read ? '' : '<em class="lt-new">New</em>'}</header>
        <p class="lt-title">${esc(c.t)}</p>
        ${l.read && l.goods ? wants(s, l) : ''}
        <footer><span class="muted">${!l.read ? 'Not opened yet' : l.goods ? `${money(Y.specialPay(s, l))} · Goodwill +${Y.SPECIAL_GOODWILL}` : 'Waiting on an answer'}</span>${l.read && l.goods && ok ? btn('special', l.who, 'Send it') : ''}${btn('letter', l.who, l.read ? 'Read again' : 'Open it', true, l.read ? 'ghost' : '')}</footer></article>`;
    }).join('');
    const wait = T.story.next - t;
    const over = Object.keys(Y.STORIES).every((w) => Y.doneOf(s, w) === Y.STORIES[w].chapters.length);
    const post = over ? 'Everybody has said what they had to say. For now.' : open ? 'Letters keep. Answer them whenever you like.' : wait > 0 ? `Nothing on the mat. The next post is due in ${formatDuration(wait / HOUR)}.` : 'Nothing on the mat. Somebody will be along when they’ve worked out how to put it.';
    const folk = Object.keys(Y.STORIES).filter((w) => T.built[Y.STORIES[w].needs]).map((w) => {
      const S = Y.STORIES[w];
      const n = Y.doneOf(s, w);
      const pct = (n / S.chapters.length) * 100;
      const list = shown === w ? `<div class="lt-old">${S.chapters.slice(0, n).map((c, k) => `<button data-tw="oldletter" data-arg="${w}:${k + 1}"><i>${k + 1}</i>${esc(c.t)}</button>`).join('') || '<p class="muted">Nothing finished yet.</p>'}</div>` : '';
      return `<button class="lt-who" data-tw="letterswith" data-arg="${w}" aria-expanded="${shown === w}">${face(w)}<span><b>${esc(S.title)}</b><small>${Y.nameOf(w)} · ${n === S.chapters.length ? 'finished' : `${n} of ${S.chapters.length}`}</small><i class="lt-bar" style="--p:${pct}%"></i></span></button>${list}`;
    }).join('');
    const kept = Y.keepsakes(s);
    return `<p class="muted">${post}</p>${open}
      <h3>Everybody’s stories</h3>${folk}<p class="muted">Each chapter you see through with a local makes their orders pay 1% more from then on.</p>
      <h3>On the mantelpiece · ${kept.length} of ${Y.KEEPSAKES}</h3>
      ${kept.map((k) => `<div class="lt-keep"><b>${esc(k.name)}</b><span>${esc(k.text)}</span></div>`).join('') || '<p class="muted">Room for a few things. People tend to leave them.</p>'}`;
  }
  const wants = (s, l) => Object.entries(l.goods).map(([id, q]) => need(`${dot(id)}${esc(good(id).name)}`, s.crate[id] || 0, q)).join('');

  // ---------- one letter ----------
  function sheet(who, n, foot) {
    const c = Y.chapterOf(who, n);
    const S = Y.STORIES[who];
    ctx.modal(`<div class="lt lt-${c.look || 'letter'}"><button class="sheet-close" id="ltX" aria-label="Close">×</button>
      <header>${face(who, 'big')}<div><b>${Y.nameOf(who)}</b><span>${esc(S.title)} · ${n} of ${S.chapters.length}</span></div></header>
      <h2>${esc(c.t)}</h2><div class="lt-body">${paras(c.text)}</div>${foot}</div>`, 'post');
    $('ltX').onclick = shut;
    const card = $('modalCard');
    card.scrollTop = 0;
    return card;
  }
  function shut() { ctx.closeModal(); h.changed(); }
  const back = (text) => `<div class="lt-back">${paras(text)}</div>`;

  function open(who) {
    const s = st();
    const l = Y.readLetter(s, who);
    if (!l) return;
    sfx('page');
    haptic(8);
    ctx.save();
    const c = Y.chapterOf(who, l.n);
    if (c.say) {
      const card = sheet(who, l.n, `<div class="lt-say">${c.say.map(([say], k) => `<button class="btn" data-say="${k}">${esc(say)}</button>`).join('')}</div>`);
      card.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => answer(who, +b.dataset.say); });
      return;
    }
    const ok = Y.canSend(s, l);
    const empty = s.fields.filter((p) => !p.crop).length;
    const plants = Y.specialNeeds(s).filter((o) => o.who === who).map((o) => ({ o, k: tilesNeeded(s, o) })).filter((x) => x.k > 0);
    const card = sheet(who, l.n, `<div class="lt-ask"><p>“${esc(c.ask)}”</p>${wants(s, l)}
      <p class="lt-pay">${money(Y.specialPay(s, l))} and ${Y.SPECIAL_GOODWILL} goodwill. No hurry.</p>
      <div class="lt-say">${ok ? '<button class="btn" id="ltSend">Send it</button>' : plants.map(({ o, k }) => `<button class="btn" data-plant="${o.id}" ${empty >= k ? '' : 'disabled'}>Plant ${k} ${esc(CROPS[o.good].name)}</button>`).join('') || '<p class="lt-pay">There’s enough in the ground already. It only has to grow.</p>'}<button class="btn ghost" id="ltLater">${ok ? 'Not yet' : 'Right you are'}</button></div></div>`);
    if (ok) $('ltSend').onclick = () => send(who);
    $('ltLater').onclick = shut;
    card.querySelectorAll('[data-plant]').forEach((b) => { b.onclick = () => { if (h.plantFor(b.dataset.plant)) open(who); else { sfx('no'); toast('Not enough money for the seed just now.'); } }; });
  }
  // What came back, the keepsake if there is one, and that's the chapter done.
  function ending(who, n, r, line) {
    const c = Y.chapterOf(who, n);
    const said = c.say ? `<p class="lt-mine">${esc(c.say[st().town.story.picks[`${who}-${n}`]][0])}</p>` : '';
    const card = sheet(who, n, `${said}${back(r.reply)}
      ${r.keep ? `<div class="lt-gift"><i>For the mantelpiece</i><b>${esc(r.keep[0])}</b><span>${esc(r.keep[1])}</span><span>And ✦ ${Y.KEEP_SPARKS} sparks.</span></div>` : ''}
      <p class="lt-pay">${line}</p><div class="lt-say"><button class="btn" id="ltDone">${n === Y.STORIES[who].chapters.length ? 'The end' : 'Fold it up'}</button></div>`);
    $('ltDone').onclick = shut;
    const b = card.querySelector('.lt-back');
    card.scrollTop = Math.max(0, b.offsetTop - 90);
    if (r.keep) setTimeout(() => sfx('spark'), 400);
  }
  function answer(who, k) {
    const l = Y.openLetter(st(), who);
    const r = Y.answerLetter(st(), now(), who, k);
    if (!r) { sfx('no'); return; }
    sfx('page');
    haptic([10, 30, 10]);
    h.changed();
    ending(who, l.n, r, `Goodwill +${r.goodwill}.`);
  }
  function send(who) {
    const l = Y.openLetter(st(), who);
    const r = Y.sendSpecial(st(), now(), who);
    if (!r) { sfx('no'); return; }
    sfx('deliver');
    haptic([14, 40, 20]);
    ctx.coins(r.pay);
    h.changed();
    ending(who, l.n, r, `${money(r.pay)}. Goodwill +${r.goodwill}.`);
  }
  function old(who, n) {
    const c = Y.chapterOf(who, n);
    const k = st().town.story.picks[`${who}-${n}`] || 0;
    sfx('page');
    sheet(who, n, c.say ? `<p class="lt-mine">${esc(c.say[k][0])}</p>${back(c.say[k][1])}` : back(c.thanks));
  }

  let warned = Y.unread(st());
  return {
    tab, open, send,
    key: (s) => [s.town.story.open, s.town.story.done, shown],
    // Brings the post when it's due, and says so once.
    tick() {
      if (Y.bringPost(st(), now()).length) ctx.save();
      const n = Y.unread(st());
      if (n > warned) sfx('page');
      warned = n;
    },
    hurry() {
      const [l] = Y.bringPost(st(), now(), true);
      h.changed();
      toast(l ? `A letter from ${Y.nameOf(l.who)}.` : 'Nobody can write yet: finish what’s open, or build the next place.');
    },
    tap(what, arg) {
      if (what === 'letter') open(arg);
      else if (what === 'special') send(arg);
      else if (what === 'oldletter') { const [w, n] = arg.split(':'); old(w, +n); } else if (what === 'letterswith') { shown = shown === arg ? null : arg; sfx('tap'); return true; }
      return false;
    },
    waiting: () => Y.unread(st()) + st().town.story.open.filter((l) => l.read && Y.canSend(st(), l)).length,
  };
}
