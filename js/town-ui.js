// The town's screens (v1.2): Nell's line above the bottom bar (the one thing to do next, with one
// button that does it), and the Town sheet with the order board, the town plan, the Galah's kitchen,
// the splicing bench, making it pretty, the forest and the almanac. The rules are all in town.js;
// this file only draws them and passes taps on. `ctx` is what it needs from main.js.
import { CROPS, CROP_ORDER, HYBRIDS } from './crops.js';
import { good } from './economy.js';
import { formatDuration, HOUR, DAY, SEASONS, seasonOf, SEASON_FAVOURS } from './state.js';
import * as T from './town.js';
import { createLetters } from './story-ui.js';
import { sfx } from './sfx.js';
import { glow, dollars, plateBonus, windfallBonus } from './works.js';

const $ = (id) => document.getElementById(id);
const NELL = 'art/nell-portrait.jpg';
const FAMILY = { root: 'roots', tuber: 'tubers', gourd: 'gourds', herb: 'herbs', grain: 'grains', legume: 'legumes' };

export function createTownUI(ctx) {
  const { esc, scene, toast, haptic } = ctx;
  const st = () => ctx.state();
  const now = () => ctx.now();
  let tab = 'orders';
  let pot = [];
  let pair = [null, null];
  let spot = null;
  let lastKey = '';
  const money = dollars;
  const plate = (p) => money(p * glow(st()) * plateBonus(st())); // what a plate sells for now
  const dot = (id) => `<i class="cdot" style="--c:${CROPS[id] ? CROPS[id].glow : '#e8d8b0'}"></i>`;
  const face = (who, big = '') => `<span class="tw-face ${big}" style="--c:${T.FOLK[who].colour}" aria-hidden="true">${T.FOLK[who].name[0]}</span>`;
  const nm = (id) => esc(good(id).name);
  const btn = (act, arg, label, on = true, cls = '') => `<button class="btn small ${cls}" data-tw="${act}" data-arg="${esc(String(arg))}" ${on ? '' : 'disabled'}>${label}</button>`;
  // A need, ticked off or showing how far along it is.
  const need = (label, have, want, isMoney) => {
    const ok = have >= want;
    const f = isMoney ? money : (n) => Math.floor(n).toLocaleString('en-AU');
    return `<span class="tw-need${ok ? ' ok' : ''}" style="--p:${Math.min(100, (have / Math.max(1, want)) * 100)}%"><span>${label}</span><b>${ok ? '✓ ' : `${f(Math.min(have, want))} / `}${f(want)}</b></span>`;
  };

  const letters = createLetters(ctx, {
    money, dot, face, need, btn, changed,
    nellPic: (window.__glowAssets && window.__glowAssets[NELL]) || NELL,
    plantFor: (id) => act({ act: 'plantfor', order: id }),
  });

  // ---------- Nell's line ----------
  const bar = document.createElement('div');
  bar.id = 'nell';
  bar.className = 'nell panel';
  bar.hidden = true;
  bar.innerHTML = `<button class="nell-face" aria-label="Nell. Open the town"><img src="${(window.__glowAssets && window.__glowAssets[NELL]) || NELL}" alt="" width="46" height="46"></button>
    <div class="nell-body"><p class="nell-say" role="status"></p><div class="nell-row"><button class="btn small nell-do"></button><button class="nell-later" aria-label="Not now">Not now</button></div></div>`;
  document.body.appendChild(bar);
  const say = bar.querySelector('.nell-say');
  const doIt = bar.querySelector('.nell-do');
  let step = null;
  let stepKey = '';
  let hold = 0;
  bar.querySelector('.nell-face').onclick = () => open('orders');
  bar.querySelector('.nell-later').onclick = () => { if (step) { T.snooze(st(), now(), step.id); sfx('tap'); ctx.save(); hold = 0; tickNell(); } };
  doIt.onclick = () => { if (step) act(step); };
  function tickNell() {
    const quiet = ctx.quiet();
    if (bar.hidden !== quiet) bar.hidden = quiet;
    document.body.classList.toggle('has-nell', !quiet);
    if (quiet || performance.now() < hold) return;
    step = T.nextStep(st(), now());
    let line = step.say;
    if (step.id === 'rest' && step.hours) line = line.replace(' is next.', ` is ready in ${formatDuration(step.hours)}.`);
    const key = `${step.id}|${line}|${step.label}`;
    if (key === stepKey) return;
    stepKey = key;
    say.textContent = line;
    doIt.textContent = step.label;
    bar.querySelector('.nell-later').hidden = step.id === 'rest';
    bar.classList.remove('new');
    void bar.offsetWidth;
    bar.classList.add('new');
  }
  function act(a) {
    const s = st();
    const t = now();
    haptic(10);
    if (a.act === 'deliver') deliver(a.order);
    else if (a.act === 'build') build(a.project);
    else if (a.act === 'harvest') ctx.harvest();
    else if (a.act === 'water') ctx.water();
    else if (a.act === 'plant') ctx.plant();
    else if (a.act === 'study') ctx.study();
    else if (a.act === 'works') ctx.works('works');
    else if (a.act === 'line') ctx.works('line');
    else if (a.act === 'buywork') ctx.buyWork(a.work);
    else if (a.act === 'office') ctx.office(a.tab);
    else if (a.act === 'tab') open(a.tab);
    else if (a.act === 'decor') decorate(a.spot, a.item);
    else if (a.act === 'letter') letters.open(a.who);
    else if (a.act === 'special') letters.send(a.who);
    else if (a.act === 'handorder') helpOrder(a.order);
    else if (a.act === 'handplace') helpPlace();
    else if (a.act === 'cook') cook(a.pot);
    else if (a.act === 'windfall') gather();
    else if (a.act === 'plantfor') {
      const r = T.plantForOrder(s, t, a.order, ctx.roomiest);
      if (r) {
        sfx('plant');
        ctx.planted(r);
        toast(`Planted ${r.n} ${CROPS[r.crop].name}.${r.bought ? ` Bought ${r.bought} seed.` : ''}`);
      }
      changed();
      return !!r;
    }
    return true;
  }
  function changed() {
    ctx.save();
    ctx.updateHUD();
    stepKey = '';
    hold = 0;
    tickNell();
    if (ctx.isOpen()) draw(true);
  }

  // ---------- what the taps do ----------
  function deliver(id) {
    const r = T.deliverOrder(st(), now(), id);
    if (!r) { sfx('no'); return; }
    sfx('deliver');
    if (r.spark) setTimeout(() => sfx('spark'), 500);
    haptic([14, 40, 20]);
    ctx.coins(r.pay);
    toast(`${T.FOLK[r.order.who].name} paid ${money(r.pay)}. Goodwill +${r.goodwill}.${r.spark ? ' And a spark, for the fifth one.' : ''}`);
    changed();
  }
  // A helping hand, earned by studying: a neighbour covers half an order, or some of the next place.
  function helpOrder(id) {
    const r = T.helpOrder(st(), id);
    if (!r) { sfx('no'); return; }
    sfx('deliver');
    haptic([14, 40, 20]);
    const o = r.order;
    toast(`A neighbour brought ${r.n} ${good(o.good).name}. ${T.canDeliver(st(), o) ? 'That’s the lot, ready to deliver.' : `${o.qty} left for you, same pay.`}`);
    changed();
  }
  function helpPlace() {
    const r = T.helpPlace(st());
    if (!r) { sfx('no'); return; }
    sfx('deliver');
    haptic([14, 40, 20]);
    toast(`The neighbours brought ${Object.entries(r.got).map(([id, n]) => `${n} ${good(id).name}`).join(' and ')} for the ${r.place.name.replace(/^The /, '')}.`);
    changed();
  }
  function build(id) {
    if (!T.build(st(), now(), id)) { sfx('no'); return; }
    const p = T.projectById(id);
    haptic([20, 60, 20, 60, 40]);
    ctx.close();
    changed();
    // Go and watch it go up.
    scene.focusOn('site', id);
    setTimeout(() => { sfx('build'); }, 250);
    setTimeout(() => { scene.burstPlace('site', id, '#ffe0a0'); }, 1150);
    setTimeout(() => {
      ctx.modal(`<h2>${esc(p.name)}</h2><p>${esc(p.done)}</p>${p.who ? `<p class="tw-who">${face(p.who, 'big')}<span><b>${T.FOLK[p.who].name}</b>${esc(T.FOLK[p.who].role)}</span></p>` : ''}
        <p class="tw-perk">${esc(p.perk)}</p>
        <div class="row"><button class="btn" id="twOk">${{ kitchen: 'Cook something', bench: 'Try the bench', gate: 'See the forest' }[id] || 'Lovely'}</button></div>`, 'built');
      $('twOk').onclick = () => { ctx.closeModal(); scene.unfocus(); const go = { kitchen: 'kitchen', bench: 'splice', gate: 'forest' }[id]; if (go) open(go); };
    }, 2700);
  }
  function decorate(where, item) {
    if (!T.decorate(st(), now(), where, item)) { sfx('no'); return; }
    ctx.close();
    changed();
    scene.focusOn('spot', where);
    sfx('build');
    haptic([14, 40, 14]);
    setTimeout(() => scene.burstPlace('spot', where, '#ffd0e8'), 900);
    toast(`${T.DECOR[item].name}: ${T.DECOR[item].text}`, 4600);
    setTimeout(() => { if (!ctx.isOpen()) scene.unfocus(); }, 5200);
  }
  function cook(p) {
    const r = T.cookPot(st(), now(), p);
    if (!r) { sfx('no'); return; }
    sfx('sizzle');
    haptic([8, 30, 8, 30, 20]);
    pot = [];
    changed();
    if (r.isNew) {
      ctx.modal(`<p class="tw-new">New on the menu</p><h2>${esc(r.meal.name)}</h2><p>${esc(r.meal.text)}</p><p class="quip">${esc(r.meal.review)}</p>
        <p class="muted">${T.PLATES} plates at ${plate(r.dish.price)}, selling one an hour whether you’re here or not. Goodwill +5.</p><div class="row"><button class="btn" id="twOk">Order up</button></div>`);
      $('twOk').onclick = ctx.closeModal;
    } else toast(`${r.dish.name} is on. ${T.PLATES} plates at ${plate(r.dish.price)}.`);
  }
  function splice(a, b) {
    const r = T.splice(st(), now(), a, b);
    if (!r) { sfx('no'); return; }
    sfx('splice');
    haptic([10, 40, 10, 40, 10, 80, 40]);
    changed();
    if (r.kind === 'new') {
      const c = CROPS[r.crop];
      ctx.modal(`<p class="tw-new">Something new</p><div class="tw-orb" style="--c:${c.glow}"></div><h2>${esc(c.name)}</h2><p>${esc(c.blurb)}</p>
        <p class="muted">${T.NEW_SEEDS} seeds in the tin. Ripe in ${formatDuration(c.growH)}, worth about ${money(c.price * glow(st()))} each. The shop will stock it now too.</p>
        <div class="row"><button class="btn" id="twOk">Plant it</button><button class="btn ghost" id="twNo">Back to the bench</button></div>`);
      $('twOk').onclick = () => { ctx.closeModal(); ctx.close(); ctx.plant(); };
      $('twNo').onclick = ctx.closeModal;
    } else toast(`${CROPS[r.crop].name} is now ${T.TRAITS[r.trait].name} ${r.level}. New plantings only.`);
  }
  function giant(id) {
    const g = T.growGiant(st(), now(), id);
    if (!g) { sfx('no'); return; }
    ctx.close();
    changed();
    sfx('grow');
    haptic([30, 60, 60]);
    scene.focusOn('giant', g.slot);
    setTimeout(() => scene.burstPlace('giant', g.slot, CROPS[id].glow), 1100);
    toast(`It’s in. ${CROPS[id].name} the size of a house by this time next week.`, 4600);
    setTimeout(() => { if (!ctx.isOpen()) scene.unfocus(); }, 5400);
  }
  function gather() {
    const got = T.gatherWindfalls(st(), now());
    const parts = Object.entries(got).map(([id, n]) => `${n} ${CROPS[id].name}`);
    if (!parts.length) return;
    sfx('deliver');
    toast(`Gathered ${parts.join(', ')} from under the giants.`);
    changed();
  }

  // ---------- the sheet ----------
  const TABS = [['orders', 'Orders'], ['letters', 'Letters'], ['town', 'Town'], ['kitchen', 'Galah'], ['splice', 'Splice'], ['pretty', 'Pretty'], ['forest', 'Forest'], ['almanac', 'Almanac']];
  function open(which) {
    if (which) tab = which;
    sfx('page');
    haptic(8);
    ctx.openSheet();
    draw(true);
  }
  const locked = (id, line) => {
    const p = T.projectById(id);
    return `<div class="tw-lock"><p>${line}</p><p class="muted">Build the <b>${esc(p.name)}</b> on the town plan first${T.nextProject(st()).id === id ? '. It’s next' : ''}.</p>${btn('tab', 'town', 'See the town plan')}</div>`;
  };
  // Where helping hands come from, wherever they can be used. Studying only comes up with people who study.
  const handsNote = (s) => {
    const studies = s.study.tries > 0 || s.study.focusMin > 0;
    const n = s.town.hands;
    const left = T.HAND_EVERY - s.town.learn;
    return `<div class="tw-hand tw-study"><span><b>${n ? `${n} helping hand${n === 1 ? '' : 's'} waiting.` : 'No helping hands just now.'}</b> A neighbour drops in about once a day.${studies ? ` Studying brings more: ${left === 1 ? 'one more right answer' : `${left} more right answers`} to the next.` : ''}</span>${studies ? btn('study', '', 'Study', true, 'ghost') : ''}</div>`;
  };
  const DRAW = {
    orders(s, t) {
      T.fillBoard(s, t);
      const rows = s.town.orders.map((o) => {
        const have = s.crate[o.good] || 0;
        const ok = have >= o.qty;
        const short = CROPS[o.good] ? T.tilesNeeded(s, o) : 0;
        const inGround = !ok && CROPS[o.good] && !short;
        return `<article class="tw-order${ok ? ' ready' : ''}">
          <header>${face(o.who)}<div><b>${T.FOLK[o.who].name}</b><span>${T.FOLK[o.who].role}</span></div><strong>${money(T.orderPay(s, o))}</strong></header>
          <p class="tw-why">“${esc(o.why)}”</p>
          ${need(`${dot(o.good)}${nm(o.good)}`, have, o.qty)}
          <footer><span class="muted">Goodwill +${o.goodwill}${inGround ? ' · enough in the ground' : ''}</span>${ok ? btn('deliver', o.id, 'Deliver') : short ? btn('plantfor', o.id, `Plant ${short}`, s.fields.filter((p) => !p.crop).length >= short) : ''}${ok ? '' : btn('swap', o.id, 'Swap', t >= s.town.swapAt, 'ghost')}</footer>
          ${T.canHelpOrder(s, o) ? `<div class="tw-hand"><span>A neighbour could bring half of it. Same pay.</span>${btn('handorder', o.id, 'Use a hand', true, 'ghost')}</div>` : ''}</article>`;
      }).join('');
      const wait = t < s.town.swapAt ? ` You can swap one again in ${formatDuration((s.town.swapAt - t) / HOUR)}.` : '';
      return `<p class="muted">Pinned up at the Galah. They pay about half as much again as the market, and they never run out of patience.${wait}</p>${rows}
        <p class="muted">${s.town.delivered} delivered so far. Every fifth one comes with a spark.</p>${handsNote(s)}`;
    },
    letters: (s, t) => letters.tab(s, t),
    town(s) {
      const next = T.nextProject(s);
      let html = '';
      if (next) {
        const S = T.shortOf(s, next);
        const lockedBy = s.town.goodwill < next.need;
        const brings = T.handBrings(s, next);
        html += `<article class="tw-next"><p class="tw-new">Next on the plan</p><h3>${esc(next.name)}</h3><p>${esc(next.text)}</p><p class="tw-perk">${esc(next.perk)}</p>
          ${lockedBy ? need('Goodwill', s.town.goodwill, next.need) : ''}${need('Cash', s.cash, next.cash, true)}
          ${Object.entries(T.goodsFor(s, next)).map(([id, n]) => need(`${dot(id)}${nm(id)}`, s.crate[id] || 0, n)).join('')}
          ${s.town.hands > 0 && brings ? `<div class="tw-hand"><span>The neighbours could bring ${Object.entries(brings).map(([id, n]) => `${n} ${nm(id)}`).join(' and ')}.</span>${btn('handplace', '', 'Use a hand', true, 'ghost')}</div>` : ''}
          <div class="row">${btn('build', next.id, S ? 'Not yet' : 'Build it', !S)}${btn('look', `site:${next.id}`, 'See the spot', true, 'ghost')}</div></article>`;
      } else html += '<article class="tw-next"><h3>The town is finished</h3><p>Ten places, nine people and one good boot. Nell says it needs a bin. The railway runs on past here, though.</p><div class="row"><button class="btn small" data-tw="line">See the line</button></div></article>';
      if (next) html += handsNote(s);
      html += T.PROJECTS.map((p) => {
        const up = !!s.town.built[p.id];
        if (p === next) return '';
        return `<div class="tw-place${up ? ' up' : ''}"><span class="tw-tick">${up ? '✓' : ''}</span><div><b>${esc(p.name)}</b><span>${up ? esc(p.perk) : `Goodwill ${p.need}`}</span></div>${up ? btn('look', `site:${p.id}`, 'Visit', true, 'ghost') : ''}</div>`;
      }).join('');
      return html;
    },
    kitchen(s) {
      if (!T.has(s, 'kitchen')) return locked('kitchen', 'Dot has the recipes. Dot does not have a grill.');
      const slots = T.menuSlots(s);
      const menu = Array.from({ length: slots }, (_, k) => {
        const d = s.town.menu[k];
        return d ? `<div class="tw-dish"><b>${esc(d.name)}</b><span>${plate(d.price)} a plate · ${d.left ? `${d.left} left` : `waiting for ${Object.entries(d.needs || {}).filter(([id, n]) => (s.crate[id] || 0) < n).map(([id]) => nm(id)).join(' and ') || 'the grill'}`}</span><i style="--p:${(d.left / T.PLATES) * 100}%"></i>${d.needs && s.works.lv.grill ? `<button class="tw-off" data-tw="offmenu" data-arg="${k}">Take it off</button>` : ''}</div>` : '<div class="tw-dish empty"><b>Nothing on</b><span>Cook something below</span></div>';
      }).join('');
      const have = CROP_ORDER.filter((id) => !CROPS[id].prize && (s.crate[id] || 0) >= T.PER_POT);
      const pots = [0, 1, 2].map((k) => (pot[k] ? `<button class="tw-slot full" data-tw="unpot" data-arg="${k}" style="--c:${CROPS[pot[k]].glow}">${esc(CROPS[pot[k]].name)}</button>` : '<span class="tw-slot">?</span>')).join('');
      const m = pot.length === 3 ? T.mealFor(pot) : null;
      const known = m && s.town.meals[m.id];
      const after = T.potNeeds(pot);
      const guess = pot.length < 3 ? 'Pick three. The same thing twice is allowed, and sometimes wise.' : known ? `${m.name}, ${plate(T.platePrice(pot))} a plate.` : 'Dot has not seen this one before.';
      const full = s.town.menu.length >= slots;
      const book = T.MEALS.map((x) => {
        const done = s.town.meals[x.id];
        return `<div class="tw-meal${done ? '' : ' unknown'}"><b>${done ? esc(x.name) : '? ? ?'}</b><span>${done ? x.pot.map((id) => CROPS[id].name).join(' + ') : esc(x.hint)}</span>${done ? `<em>${esc(x.review)}</em>${btn('repeat', x.id, 'Again', T.canPot(s, x.pot), 'ghost')}` : ''}</div>`;
      }).join('');
      return `<div class="tw-menu">${menu}</div>
        <h3>In the pot</h3><div class="tw-pot">${pots}</div><p class="muted">${guess}</p>
        <div class="chips">${have.map((id) => { const left = (s.crate[id] || 0) - (after[id] || 0); return `<button class="chip" data-tw="pot" data-arg="${id}" style="--c:${CROPS[id].glow}" ${pot.length < 3 && left >= T.PER_POT ? '' : 'disabled'}>${esc(CROPS[id].name)} <i>${left}</i></button>`; }).join('') || '<p class="muted">The crate’s empty. Bring Dot something.</p>'}</div>
        <div class="row">${btn('cook', '', full ? 'Menu’s full' : 'Cook it', T.canPot(s, pot))}</div>
        <p class="muted">Each thing in the pot uses ${T.PER_POT} from the crate and the pot makes ${T.PLATES} plates.</p>
        <h3>Dot’s book · ${T.MEALS.filter((x) => s.town.meals[x.id]).length} of ${T.MEALS.length}</h3>${book}`;
    },
    splice(s) {
      if (!T.has(s, 'bench')) return locked('bench', 'Two crops, one spark and a retired scientist with a point to prove.');
      const have = CROP_ORDER.filter((id) => !CROPS[id].prize && (s.crate[id] || 0) >= T.PARENT_QTY);
      pair = pair.map((id) => (have.includes(id) ? id : null));
      const [a, b] = pair;
      const p = a && b ? T.splicePlan(s, a, b) : null;
      let line = 'Pick two. The first is the one that changes, the second is what it learns from.';
      if (p && p.kind === 'new') line = `Pru has gone very quiet. These two have never met. Costs ${p.cost} sparks.`;
      else if (p && p.kind === 'trait') line = `${CROPS[a].name} becomes ${T.TRAITS[p.trait].name} ${p.level} (${T.TRAITS[p.trait].each}). Costs ${p.cost} spark${p.cost > 1 ? 's' : ''}.`;
      else if (p) line = `${CROPS[a].name} can’t get any ${{ quick: 'quicker', big: 'bigger', bright: 'brighter' }[p.trait]}. Pru checked.`;
      const slot = (id, k) => (id ? `<button class="tw-slot full" data-tw="unpair" data-arg="${k}" style="--c:${CROPS[id].glow}">${esc(CROPS[id].name)}</button>` : `<span class="tw-slot">${k ? 'learns from' : 'changes'}</span>`);
      return `<p class="tw-sparks"><b>✦ ${s.town.sparks}</b> spark${s.town.sparks === 1 ? '' : 's'}. Plants leave one behind now and then when you pick them.</p>
        <div class="tw-pot two">${slot(a, 0)}<span class="tw-x">×</span>${slot(b, 1)}</div><p class="tw-line${p && p.kind === 'new' ? ' hot' : ''}">${line}</p>
        <div class="row">${btn('splice', '', 'Splice', !!p && T.canSplice(s, a, b))}</div>
        <div class="chips">${have.map((id) => { const S = s.town.strains[id] || {}; const lv = Object.values(S).reduce((x, y) => x + y, 0); return `<button class="chip${pair.includes(id) ? ' on' : ''}" data-tw="pair" data-arg="${id}" style="--c:${CROPS[id].glow}">${esc(CROPS[id].name)}${lv ? ` <i>+${lv}</i>` : ''}</button>`; }).join('') || `<p class="muted">You need ${T.PARENT_QTY} each of two crops in the crate.</p>`}</div>
        <p class="muted">Uses ${T.PARENT_QTY} of each from the crate. Herbs and roots teach Quick, gourds and grains teach Big, tubers and beans teach Bright. ${T.has(s, 'boots') ? '' : 'Better boots would find more sparks.'}</p>
        <div class="row">${btn('tab', 'almanac', 'Open the almanac', true, 'ghost')}</div>`;
    },
    pretty(s) {
      const B = T.beauty(s);
      const n = T.stars(s);
      const pick = T.nellSpot(s);
      const bars = [['Planted', B.full, 14], ['Colour', B.colour, 16], ['Bits and pieces', B.decor, 45], ['Town', B.town, 15], ['Giants', B.forest, 15]]
        .map(([l, v, m]) => `<span class="tw-need" style="--p:${Math.min(100, (v / m) * 100)}%"><span>${l}</span><b>${v}</b></span>`).join('');
      const S = spot && T.spotById(spot);
      const list = T.SPOTS.map((x) => {
        const it = s.town.decor[x.id];
        const hers = it && x.suits === it;
        return `<button class="tw-spot${it ? ' done' : ''}${spot === x.id ? ' on' : ''}" data-tw="spot" data-arg="${x.id}"><b>${esc(x.name)}</b><span>${it ? `${T.DECOR[it].name}${hers ? ' ♥' : ''}` : 'Empty'}</span></button>`;
      }).join('');
      const items = S ? `<div class="tw-next"><h3>${esc(S.name)}</h3><p class="tw-nell"><img src="${(window.__glowAssets && window.__glowAssets[NELL]) || NELL}" alt="">“${esc(S.why)}”</p>${Object.entries(T.DECOR).sort((x, y) => (y[0] === S.suits) - (x[0] === S.suits)).map(([id, D]) => {
        const on = s.town.decor[spot] === id;
        return `<div class="of-row"><div class="of-what"><b>${esc(D.name)}${id === S.suits ? ' <span class="of-tag">Nell’s pick</span>' : ''}</b><span>${esc(D.text)}</span></div><div class="of-btns">${on ? btn('clearspot', spot, 'Put away', true, 'ghost') : btn('decor', `${spot}:${id}`, money(D.cash), s.cash >= D.cash)}</div></div>`;
      }).join('')}</div>` : '';
      return `<p class="tw-stars" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></p>
        <p class="tw-nell"><img src="${(window.__glowAssets && window.__glowAssets[NELL]) || NELL}" alt="">“${esc(T.prettyAdvice(s))}”</p>${bars}
        <p class="muted">Every star makes orders pay 4% more. People pay for a view.</p>
        ${pick && !S ? `<article class="tw-next"><p class="tw-new">What I’d do next</p><h3>${esc(T.DECOR[pick.suits].name)}, ${esc(pick.name.replace(/^(The|By|Beside|Where) /, (m) => m.toLowerCase()))}</h3><p>“${esc(pick.why)}”</p><div class="row">${btn('decor', `${pick.id}:${pick.suits}`, `Do it for ${money(T.DECOR[pick.suits].cash)}`, s.cash >= T.DECOR[pick.suits].cash)}${btn('look', `spot:${pick.id}`, 'See the spot', true, 'ghost')}</div></article>` : ''}
        <h3>Spots</h3><div class="tw-spots">${list}</div>${items}`;
    },
    forest(s, t) {
      if (!T.has(s, 'gate')) return locked('gate', 'Out east the soil goes strange and things do not stop growing.');
      const F = s.town.forest;
      const fall = T.windfalls(s, t);
      const can = CROP_ORDER.filter((id) => !CROPS[id].prize && (!CROPS[id].parents || s.town.found[id]) && (s.crate[id] || 0) >= T.GIANT_FEED);
      const grown = F.filter((g) => T.giantAge(g, t) >= 1).length;
      const soon = F.filter((g) => T.giantAge(g, t) < 1).sort((a, b) => a.t - b.t)[0];
      return `<p class="tw-stars small">${F.length} of ${T.FOREST_SLOTS} giants</p>
        <p>Feed one plant ${T.GIANT_FEED} of its own kind and ${T.GIANT_SPARKS} sparks, and it won’t stop until it’s taller than the pub. They take a week, then drop windfalls for good.</p>
        ${soon ? `<p class="muted">${grown} full grown. ${esc(CROPS[soon.crop].name)} gets there in ${formatDuration(((soon.t + T.GIANT_DAYS * DAY) - t) / HOUR)}.</p>` : ''}
        <div class="row">${btn('gather', '', fall ? `Gather ${fall * windfallBonus(s)} windfall${fall === 1 ? '' : 's'}` : 'No windfalls yet', fall > 0)}${btn('cam', 'THE FOREST', 'Look at it', true, 'ghost')}</div>
        <h3>Grow a giant · ✦ ${s.town.sparks}</h3>
        <div class="chips">${can.map((id) => `<button class="chip" data-tw="giant" data-arg="${id}" style="--c:${CROPS[id].glow}" ${T.canGiant(s, id) ? '' : 'disabled'}>${esc(CROPS[id].name)} <i>${s.crate[id]}</i></button>`).join('') || `<p class="muted">You need ${T.GIANT_FEED} of something in the crate.</p>`}</div>`;
    },
    almanac(s, t) {
      const fams = (SEASON_FAVOURS[seasonOf(t)] || []).map((f) => FAMILY[f] || f).join(' and ');
      const cards = CROP_ORDER.filter((id) => !CROPS[id].prize).map((id) => {
        const c = CROPS[id];
        const known = !c.parents || s.town.found[id];
        const S = s.town.strains[id] || {};
        const tr = Object.keys(T.TRAITS).filter((k) => S[k]).map((k) => `<em>${T.TRAITS[k].name} ${S[k]}</em>`).join('');
        return `<div class="tw-card${known ? '' : ' unknown'}" style="--c:${c.glow}"><span class="tw-orb"></span><b>${known ? esc(c.name) : '? ? ?'}</b><span>${known ? `${formatDuration(c.growH)} · ${money(c.price)}${c.parents ? ` · ${c.parents.map((p) => CROPS[p].name).join(' × ')}` : ''}` : esc(c.hint)}</span>${tr}</div>`;
      }).join('');
      return `<p><b>${SEASONS[seasonOf(t)]}:</b> ${esc(fams)} grow a quarter faster. Nothing grows slower.</p><p class="muted">${HYBRIDS.filter((id) => s.town.found[id]).length} of ${HYBRIDS.length} new crops bred.</p><div class="tw-cards">${cards}</div>`;
    },
  };
  function draw(force) {
    const s = st();
    const t = now();
    // Only redrawn when something on it has changed, so a button never moves from under a thumb.
    const T0 = s.town;
    const key = JSON.stringify([tab, pot, pair, spot, s.crate, Math.floor(s.cash), T0.goodwill, T0.hands, T0.learn, T0.sparks, T0.orders.map((o) => [o.id, o.qty]), T0.menu, T0.built, T0.decor, T0.forest.length, Math.floor(t / 600000), t < T0.swapAt, s.fields.filter((p) => p.crop).length, letters.key(s)]);
    if (!force && key === lastKey) return;
    lastKey = key;
    const el = $('sheet');
    const same = el.dataset.tw === tab && !el.hidden;
    const y = same ? el.scrollTop : 0;
    const oldTabs = el.querySelector('.tw-tabs');
    const x = oldTabs ? oldTabs.scrollLeft : 0;
    ctx.show(`<h2>${{ orders: 'The order board', letters: 'Letters', town: 'The town plan', kitchen: 'The Galah’s kitchen', splice: 'The splicing bench', pretty: 'Making it pretty', forest: 'The forest', almanac: 'The almanac' }[tab]}</h2>
      <p class="of-sum"><span>Cash <b>${money(s.cash)}</b></span><span>Goodwill <b>${T0.goodwill}</b></span><span>Sparks <b>✦ ${T0.sparks}</b></span></p>
      <div class="seg of-tabs tw-tabs">${TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}${k === 'letters' && letters.waiting() ? '<i class="tab-dot"></i>' : ''}</button>`).join('')}</div>
      <div class="of-body tw">${DRAW[tab](s, t)}</div>`);
    el.dataset.tw = tab;
    el.scrollTop = y;
    const tabs = el.querySelector('.tw-tabs');
    tabs.scrollLeft = x;
    if (!same) { const on = tabs.querySelector('[aria-pressed="true"]'); if (on) tabs.scrollLeft = Math.max(0, on.offsetLeft - tabs.clientWidth / 2 + on.clientWidth / 2); }
    tabs.querySelectorAll('button').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; sfx('tap'); draw(true); }; });
    el.querySelectorAll('[data-tw]').forEach((b) => { b.onclick = () => tap(b.dataset.tw, b.dataset.arg); });
  }
  function tap(what, arg) {
    const s = st();
    if (what === 'tab') { tab = arg; sfx('tap'); draw(true); } else if (what === 'deliver') deliver(arg);
    else if (what === 'swap') { if (T.swapOrder(s, now(), arg)) { sfx('page'); changed(); } } else if (what === 'plantfor') act({ act: 'plantfor', order: arg });
    else if (what === 'handorder') helpOrder(arg);
    else if (what === 'handplace') helpPlace();
    else if (what === 'offmenu') { s.town.menu.splice(+arg, 1); sfx('thud'); changed(); }
    else if (what === 'study') ctx.study();
    else if (what === 'line') ctx.works('line');
    else if (what === 'build') build(arg);
    else if (what === 'look') { const [k, id] = arg.split(':'); ctx.close(); scene.focusOn(k, id); ctx.visiting(); } else if (what === 'cam') { ctx.close(); ctx.camera(arg); } else if (what === 'pot') { if (pot.length < 3) pot.push(arg); sfx('tap'); haptic(6); draw(true); } else if (what === 'unpot') { pot.splice(+arg, 1); sfx('tap'); draw(true); } else if (what === 'cook') cook(pot);
    else if (what === 'repeat') cook(T.MEALS.find((m) => m.id === arg).pot);
    else if (what === 'pair') {
      const k = pair.indexOf(arg);
      if (k >= 0) pair[k] = null; else if (!pair[0]) pair[0] = arg; else pair[1] = arg;
      sfx('tap');
      haptic(6);
      draw(true);
    } else if (what === 'unpair') { pair[+arg] = null; draw(true); } else if (what === 'splice') splice(pair[0], pair[1]);
    else if (what === 'spot') { spot = spot === arg ? null : arg; sfx('tap'); draw(true); } else if (what === 'decor') { const [a, b] = arg.split(':'); decorate(a, b); } else if (what === 'clearspot') { T.clearSpot(s, arg); sfx('thud'); changed(); } else if (what === 'giant') giant(arg);
    else if (what === 'gather') gather();
    else if (letters.tap(what, arg)) draw(true);
  }
  return {
    open,
    tick() { letters.tick(); tickNell(); if (ctx.isOpen()) draw(false); },
    refresh() { stepKey = ''; hold = 0; tickNell(); },
    hurryPost: letters.hurry,
    ready: () => st().town.orders.filter((o) => T.canDeliver(st(), o)).length + letters.waiting(),
  };
}
