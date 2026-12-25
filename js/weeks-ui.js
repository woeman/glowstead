// What's on: the Town sheet's tab for the week's traveller, the odd weather, the Show and the parcels,
// and the cards for each. The rules are in weeks.js. `h` is what it borrows from town-ui.js.
import { CROPS } from './crops.js';
import { good } from './economy.js';
import { formatDuration, HOUR, DAY } from './state.js';
import { tilesNeeded } from './town.js';
import { oddOf, oddAt } from './calendar.js';
import { weekIndex } from './state.js';
import * as K from './weeks.js';
import { cropArt } from './crop-art.js';
import { sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const PLACE = ['blue', 'red', 'yellow', 'green'];

export function createWeeks(ctx, h) {
  const { esc, toast, haptic, scene } = ctx;
  const { money, dot, need, btn, nellPic } = h;
  const st = () => ctx.state();
  const now = () => ctx.now();
  let picking = null; // the class whose entry is being chosen
  let shown = ''; // which collection is unfolded
  const G = K.GUESTS;
  const face = (id, big = '') => `<span class="tw-face wk-face ${big}" style="--c:${G[id].colour}" aria-hidden="true">${G[id].name.replace(/^(Mr|Dr|Captain|The) /, '')[0]}</span>`;
  const paras = (text) => text.split('\n').map((p) => `<p>${esc(p)}</p>`).join('');
  const wants = (s, g) => Object.entries(g.goods).map(([id, q]) => need(`${dot(id)}${esc(good(id).name)}`, s.crate[id] || 0, q)).join('');
  const rosette = (p, label) => `<i class="wk-ros ${p == null ? 'none' : PLACE[p]}" title="${esc(label)}">${p == null ? '' : p < 3 ? p + 1 : '★'}</i>`;
  const dayName = (at) => new Date(at).toLocaleDateString('en-AU', { weekday: 'long', timeZone: 'Australia/Sydney' });
  const prizeLine = (g) => [g.goodwill && `Goodwill +${g.goodwill}`, g.sparks && `✦ ${g.sparks} spark${g.sparks > 1 ? 's' : ''}`, g.hand && 'and a helping hand, for the trouble'].filter(Boolean).join(', ');

  // ---------- the tab ----------
  function tab(s, t) {
    const W = s.town.wk;
    if (!W.on) return `<div class="tw-lock"><p>${s.town.built.stall ? 'Word’s getting round about the stall. Somebody will turn up soon.' : 'Nobody’s passing through just yet. There’s nothing to stop for.'}</p><p class="muted">${s.town.built.stall ? 'Travellers, odd weather, parcels and the Show start in a few hours.' : 'Build the <b>Farm-gate stall</b> and they’ll start pulling in.'}</p></div>`;
    const N = K.nextShow(t);
    W.looked = N.k;
    return `${W.step ? step(s) : ''}${guests(s, t)}${weather(s, t)}${show(s, t, N)}${collections(s, t)}`;
  }
  function step(s) {
    const n = s.town.wk.step;
    return `<article class="tw-order ready wk-parcel"><header><span class="wk-box" aria-hidden="true"></span><div><b>${n === 1 ? 'A parcel on the step' : `${n} parcels on the step`}</b><span>${esc(K.nextParcel(s).label)}</span></div></header><footer><span class="muted">They keep.</span>${btn('parcel', '', 'Open it')}</footer></article>`;
  }
  function guests(s, t) {
    const list = [...s.town.wk.guests].reverse();
    const here = K.guestHere(s, list[0] && list[0].id);
    const one = (g, k) => {
      const ok = K.canTreat(s, g);
      const V = G[g.id];
      const act = !g.met ? btn('guest', g.id, 'Say hello') : ok ? btn('treat', g.id, 'Hand it over') : '';
      return `<article class="tw-order${!g.done && (ok || !g.met) ? ' ready' : ''}"><header>${face(g.id)}<div><b>${esc(V.name)}</b><span>${esc(V.role)}</span></div>${g.met ? '' : '<em class="lt-new">New</em>'}</header>
        <p>${k ? '' : `${esc(V.arrives)} `}</p>
        ${k ? '' : `<p class="tw-perk">${esc(V.does)}</p>`}
        ${g.met && !g.done ? wants(s, g) : ''}
        <footer><span class="muted">${g.done ? 'Happy as anything' : g.met ? `${money(K.guestPay(s, g))} · Goodwill +${K.GUEST_GOODWILL}` : 'Hasn’t met you yet'}</span>${act}${g.met && !g.done ? btn('guest', g.id, 'Chat', true, 'ghost') : ''}</footer></article>`;
    };
    const rest = list.slice(1);
    return `<h3>In town this week</h3>${here ? one(here, 0) : ''}
      <div class="row">${btn('look', 'guest:now', 'See them', true, 'ghost')}</div>
      ${rest.length ? `<h3>Staying on at the Galah</h3><p class="muted">Not going anywhere till they’ve had what they came for. If the rooms fill up they’ll come round again.</p>${rest.map((g) => one(g, 1)).join('')}` : ''}`;
  }
  function weather(s, t) {
    const o = oddOf(weekIndex(t));
    const on = oddAt(t);
    const W = on ? K.ODD[on] : null;
    const line = W ? `<b>${W.icon} ${esc(W.name)}</b><span>${esc(W.quip)}</span><span class="tw-perk">${esc(W.does)}</span><small>Easing in about ${formatDuration((o.to - t) / HOUR)}.</small>${btn('look', 'sky:now', 'Look up')}`
      : t < o.from ? `<b>Something odd on ${dayName(o.from)}</b><span>The bureau says to expect weather, and won’t be drawn on what sort.</span>`
        : `<b>${K.ODD[o.id].icon} ${esc(K.ODD[o.id].name)}, ${dayName(o.from)}</b><span>That was this week’s. Nell’s written it up: “${esc(K.ODD[o.id].book)}”</span>`;
    return `<h3>Odd weather</h3><div class="wk-sky${on ? ' on' : ''}">${line}</div>`;
  }
  function show(s, t, N) {
    const days = Math.ceil((N.at - t) / DAY);
    const rows = N.classes.map((c) => {
      const C = K.CLASSES[c];
      const id = K.entryOf(s, N.k, c);
      const open = picking === c;
      const can = open ? K.enterable(s, c) : [];
      const chips = open ? (can.length ? `<div class="chips">${can.slice(0, 24).map((x) => `<button class="chip${x === id ? ' on' : ''}" data-tw="enter" data-arg="${c}:${x}" style="--c:${CROPS[x].glow}">${esc(CROPS[x].name)} <i>${K.scoreOf(s, c, x)}</i></button>`).join('')}</div><p class="muted">The number’s Nell’s guess at the judge’s marks. Seventy-odd usually wins.</p>` : `<p class="muted">Nothing in the crate suits. It takes ${K.ENTRY_QTY} of one crop, and you get them back.</p>`) : '';
      return `<div class="wk-class"><div class="wk-row">${id ? cropArt(id) : '<span class="wk-plate" aria-hidden="true">?</span>'}<div><b>${esc(C.name)}</b><span>${id ? `${esc(CROPS[id].name)} is going in` : esc(C.hint)}</span></div>${btn('class', c, open ? 'Close' : id ? 'Change' : 'Enter', true, id || open ? 'ghost' : '')}</div>${chips}</div>`;
    }).join('');
    const last = s.town.wk.results[s.town.wk.results.length - 1];
    return `<h3>The ${N.name}</h3><p class="muted">Judged ${days <= 1 ? 'tomorrow' : days < 7 ? `on ${dayName(N.at)}` : `on ${new Date(N.at).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Australia/Sydney' })}`}, whether you’re about or not. Leave a class empty and Nell puts something in.</p>${rows}
      <div class="row">${days <= 5 ? btn('look', 'show:now', 'See the show ground', true, 'ghost') : ''}${last ? btn('results', last.k, 'Last time’s card', true, 'ghost') : ''}</div>`;
  }
  function collections(s) {
    const W = s.town.wk;
    const shelf = K.shelf(s);
    const met = K.souvenirs(s);
    const rain = K.ODD_IDS.filter((id) => W.rain[id]).sort((a, b) => W.rain[a] - W.rain[b]);
    const fold = (k, name, n, of, body) => `<button class="lt-who" data-tw="fold" data-arg="${k}" aria-expanded="${shown === k}"><span><b>${name}</b><small>${n} of ${of}</small><i class="lt-bar" style="--p:${(n / of) * 100}%"></i></span></button>${shown === k ? body || '<p class="muted">Nothing yet. It’ll come.</p>' : ''}`;
    const keep = (b, x) => `<div class="lt-keep"><b>${esc(b)}</b><span>${esc(x)}</span></div>`;
    return `<h3>Put away safely</h3>
      ${fold('shelf', 'The parcel shelf', shelf.length, K.PARCELS.length, [...shelf].reverse().map((p) => keep(p.name, p.text) + (p.note ? `<div class="wk-note">${paras(p.note)}</div>` : '')).join(''))}
      ${fold('gifts', 'Left by travellers', met.length, K.GUEST_IDS.length, met.map((id) => keep(`${G[id].keep[0]}, from ${G[id].name}`, G[id].keep[1])).join(''))}
      ${fold('rain', 'Nell’s rain book', rain.length, K.ODD_IDS.length, rain.map((id) => keep(`${K.ODD[id].icon} ${K.ODD[id].name}, ${new Date(W.rain[id]).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' })}`, K.ODD[id].book)).join(''))}
      ${fold('ros', 'Show rosettes', Object.keys(W.rosettes).length, K.CLASS_IDS.length, `<div class="wk-board">${K.CLASS_IDS.map((c) => `<div>${rosette(W.rosettes[c], W.rosettes[c] == null ? 'Not yet' : K.ROSETTES[W.rosettes[c]])}<span>${esc(K.CLASSES[c].name)}</span></div>`).join('')}</div>`)}`;
  }

  // ---------- the cards ----------
  function card(head, title, body, look = 'letter') {
    ctx.modal(`<div class="lt lt-${look}"><button class="sheet-close" id="wkX" aria-label="Close">×</button><header>${head}</header><h2>${esc(title)}</h2>${body}</div>`, 'post');
    $('wkX').onclick = shut;
    $('modalCard').scrollTop = 0;
  }
  function shut() { ctx.closeModal(); h.changed(); }
  const guestHead = (id) => { const n = K.callsOf(st(), id); return `${face(id, 'big')}<div><b>${esc(G[id].name)}</b><span>${esc(G[id].role)}${n ? ` · visit ${n + (K.guestHere(st(), id).done ? 0 : 1)}` : ''}</span></div>`; };
  function guest(id) {
    const s = st();
    const g = K.meet(s, id);
    if (!g || g.done) return;
    sfx('page');
    haptic(8);
    ctx.save();
    const c = K.callOf(s, id);
    const ok = K.canTreat(s, g);
    const empty = s.fields.filter((p) => !p.crop).length;
    const plants = K.guestNeeds(s).filter((o) => o.who === id).map((o) => ({ o, k: tilesNeeded(s, o) })).filter((x) => x.k > 0);
    card(guestHead(id), c.again ? 'Back again' : K.callsOf(s, id) ? 'Pull up a chair' : 'Just passing through', `<div class="lt-body">${paras(c.say)}</div><div class="lt-ask"><p>“${esc(c.ask)}”</p>${wants(s, g)}
      <p class="lt-pay">${money(K.guestPay(s, g))} and ${K.GUEST_GOODWILL} goodwill. They’ll wait.</p>
      <div class="lt-say">${ok ? '<button class="btn" id="wkGive">Hand it over</button>' : plants.map(({ o, k }) => `<button class="btn" data-plant="${o.id}" ${empty >= k ? '' : 'disabled'}>Plant ${k} ${esc(CROPS[o.good].name)}</button>`).join('') || '<p class="lt-pay">There’s enough in the ground already. It only has to grow.</p>'}<button class="btn ghost" id="wkLater">${ok ? 'Not yet' : 'Right you are'}</button></div></div>`);
    if (ok) $('wkGive').onclick = () => treat(id);
    $('wkLater').onclick = shut;
    $('modalCard').querySelectorAll('[data-plant]').forEach((b) => { b.onclick = () => { if (h.plantFor(b.dataset.plant)) guest(id); else { sfx('no'); toast('Not enough money for the seed just now.'); } }; });
  }
  function treat(id) {
    const s = st();
    const r = K.treat(s, now(), id);
    if (!r) { sfx('no'); return; }
    sfx('deliver');
    haptic([14, 40, 20]);
    ctx.coins(r.pay);
    h.changed();
    if (r.sparks) setTimeout(() => sfx('spark'), 400);
    card(guestHead(id), 'Much obliged', `<div class="lt-body">${paras(r.thanks)}</div>
      ${r.keep ? `<div class="lt-gift"><i>They left you something</i><b>${esc(r.keep[0])}</b><span>${esc(r.keep[1])}</span></div>` : ''}
      <p class="lt-pay">${money(r.pay)}. ${prizeLine(r)}.</p><div class="lt-say"><button class="btn" id="wkDone">Any time</button></div>`);
    $('wkDone').onclick = shut;
  }
  function parcel() {
    const s = st();
    const P = K.openParcel(s, now());
    if (!P) { sfx('no'); return; }
    sfx('page');
    haptic([10, 30, 10, 30, 20]);
    h.changed();
    const g = P.gift;
    const got = { sparks: `✦ ${g.n} sparks`, cash: money(g.n), hand: 'A helping hand, who came with it', goodwill: `${g.n} goodwill`, seeds: g.crop ? `${g.n} ${CROPS[g.crop].name} seeds` : '' }[g.k];
    const more = s.town.wk.step;
    card(`<span class="wk-box open" aria-hidden="true"></span><div><b>A parcel</b><span>${esc(P.label)}</span></div>`, P.name || 'Something from Winifred', `<div class="lt-body"><p>${esc(P.text)}</p></div>
      ${P.note ? `<div class="lt-back lt-note">${paras(P.note)}</div>` : ''}
      <div class="lt-gift"><i>${P.name ? 'Also in the box' : 'In the box'}</i><b>${esc(got)}</b></div>
      <div class="lt-say">${more ? '<button class="btn" id="wkMore">Open the next one</button>' : ''}<button class="btn${more ? ' ghost' : ''}" id="wkDone">${P.name ? 'Put it on the shelf' : 'Lovely'}</button></div>`);
    if (more) $('wkMore').onclick = parcel;
    $('wkDone').onclick = shut;
    setTimeout(() => sfx('spark'), 350);
  }
  function results(k) {
    const s = st();
    const r = s.town.wk.results.find((x) => x.k === k) || K.freshResult(s);
    if (!r) return;
    const fresh = !r.read;
    r.read = true;
    ctx.save();
    sfx(fresh ? 'deliver' : 'page');
    const rows = Object.entries(r.classes).map(([c, e]) => {
      const C = K.CLASSES[c];
      const line = e.place === 0 ? C.win : e.place < 3 ? C.place : C.also;
      const field = [{ who: 'You', what: CROPS[e.crop].name, score: e.score, me: true }, ...K.rivalsOf(r.k, c)].sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
      return `<section class="wk-res"><div class="wk-row">${rosette(e.place, K.ROSETTES[e.place])}<div><b>${esc(C.name)}</b><span>${K.ROSETTES[e.place]}${e.cash ? `, ${money(e.cash)}` : ''}</span></div></div>
        <p>“${esc(line)}”</p><ol>${field.map((f) => `<li${f.me ? ' class="me"' : ''}><span>${esc(f.who)}, ${f.me ? esc(f.what) : esc(f.what)}${f.me && e.nell ? ' (Nell’s pick)' : ''}</span><i>${f.score}</i></li>`).join('')}</ol></section>`;
    }).join('');
    card(`<img class="tw-face big" src="${nellPic}" alt=""><div><b>The judge’s card</b><span>${new Date(r.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'Australia/Sydney' })}</span></div>`, `The ${showName(r.k)}`, `${rows}<p class="lt-pay">Everything you entered is back in the crate, slightly admired.</p><div class="lt-say"><button class="btn" id="wkDone">Pin it up</button></div>`, 'press');
    $('wkDone').onclick = shut;
  }
  const showName = (k) => ['Spring', 'Summer', 'Autumn', 'Winter'][K.seasonOfShow(k)] + ' Show';

  let warned = 0;
  let sky = oddAt(now());
  return {
    tab, guest, treat, parcel, results,
    key: (s) => [s.town.wk, picking, shown],
    tick() {
      const s = st();
      const t = now();
      K.turnWeeks(s, t);
      const n = this.waiting();
      if (n > warned) { sfx('page'); ctx.save(); }
      warned = n;
      // The odd weather gets one line when it blows in, and no more.
      const o = oddAt(t);
      if (o !== sky && o && s.town.wk.on && !ctx.quiet()) toast(`${K.ODD[o].icon} ${K.ODD[o].name}. ${K.ODD[o].does}`, 4600);
      sky = o;
    },
    // The test panel: the next parcel now.
    hurry() { const W = st().town.wk; if (!W.on) { toast('Build the stall first, and give it four hours.'); return; } W.step = Math.min(K.STEP_MAX, W.step + 1); h.changed(); },
    tap(what, arg) {
      if (what === 'guest') guest(arg);
      else if (what === 'treat') treat(arg);
      else if (what === 'parcel') parcel();
      else if (what === 'results') results(+arg);
      else if (what === 'class') { picking = picking === arg ? null : arg; sfx('tap'); return true; }
      else if (what === 'enter') {
        const [c, id] = arg.split(':');
        if (!K.enterShow(st(), now(), c, id)) { sfx('no'); return false; }
        picking = null;
        sfx('plant');
        haptic(10);
        toast(`${CROPS[id].name} is down for ${K.CLASSES[c].name}.`);
        h.changed();
      } else if (what === 'fold') { shown = shown === arg ? '' : arg; sfx('tap'); return true; }
      return false;
    },
    waiting() { const s = st(); const W = s.town.wk; return W.step + W.guests.filter((g) => !g.met || K.canTreat(s, g)).length + W.results.filter((r) => !r.read).length; },
  };
}
