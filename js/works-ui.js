// The Works sheet (v1.4): the farm's machines, what each one does now and what one more level would do,
// and the Line, the towns down the railway to light up. The rules are in works.js and idle.js; this
// file only draws them and passes taps on. `ctx` is what it needs from main.js.
import { formatDuration } from './state.js';
import {
  WORKS, WORK_IDS, LINE, LINE_GLOW, level, running, maxed, nextStepLevel, roverRate, vanRate, plateRate,
  speed, bounty, glow, stopAt, dollars, short,
} from './works.js';
import {
  hourly, heldUp, unlocked, quoteWork, buyWork, restWork, bestWork, nextStop, lightStop, lineOpen,
} from './idle.js';
import { projectById } from './town.js';
import { sfx } from './sfx.js';

const ICON = {
  rover: '<path d="M3 16h11l2-6h-6l-2 3H3z"/><circle cx="6.5" cy="18.5" r="2"/><circle cx="14" cy="18" r="2.5"/><path d="M16 10l3-4 2 1M19 6l1-2"/>',
  van: '<path d="M2 7h12v10H2zM14 10h4l3 4v3h-7z"/><circle cx="6.5" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  drip: '<path d="M3 5h18M7 5v3M12 5v3M17 5v3"/><path d="M7 12c1.2 1.6 1.8 2.6 1.8 3.5a1.8 1.8 0 0 1-3.6 0c0-.9.6-1.9 1.8-3.5zM17 12c1.2 1.6 1.8 2.6 1.8 3.5a1.8 1.8 0 0 1-3.6 0c0-.9.6-1.9 1.8-3.5zM12 15.500c1 1.400 1.500 2.200 1.500 3a1.500 1.500 0 0 1-3 0c0-.8.5-1.600 1.500-3z"/>',
  heap: '<path d="M2 20c3-1 4-9 10-9s7 8 10 9z"/><path d="M9 8c-1.500-1.500 1.500-2.500 0-4.500M14 8c-1.500-1.500 1.500-2.500 0-4.500"/>',
  grill: '<path d="M4 11h16M6 11a6 6 0 0 1 12 0M12 5V3.500M3 15h18M8 15v5M16 15v5"/>',
  kelpie: '<path d="M4 20v-6l2-3h7l3-5 1.500 2 3 1-1 3h-3l-1 3v5M8 20v-4h5"/>',
  tune: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 5v5M12 14v5M5 12h5M14 12h5"/>',
};
const n0 = (n) => (n < 10 && n % 1 ? n.toFixed(1) : short(n));
const pc = (n) => `${Math.round(n * 100)}%`;
// What each machine is doing, at level L.
function does(s, k, L) {
  const was = s.works.lv[k];
  s.works.lv[k] = L;
  const say = {
    rover: () => `${n0(roverRate(s))} tiles an hour`,
    van: () => `${n0(vanRate(s))} goods an hour`,
    drip: () => `+${pc(speed(s) - 1)} growing speed`,
    heap: () => `+${pc(bounty(s) - 1)} at harvest`,
    grill: () => `${n0(plateRate(s))} plates an hour, each dish`,
    kelpie: () => (L ? 'Brings in every windfall' : 'Not trained yet'),
    tune: () => `×${(1.25 ** L).toFixed(L > 12 ? 0 : 2)} on every sale`,
  }[k]();
  if (was == null) delete s.works.lv[k]; else s.works.lv[k] = was;
  return say;
}

export function createWorksUI(ctx) {
  const { esc, toast, haptic } = ctx;
  const st = () => ctx.state();
  const now = () => ctx.now();
  const $ = (id) => document.getElementById(id);
  let tab = 'works';
  let many = 1; // 1, 10, or 0 for as many as the cash runs to
  let lastKey = '';

  function open(which) {
    if (which) tab = which;
    sfx('page');
    haptic(8);
    ctx.openSheet();
    draw(true);
  }

  function machine(s, k, best) {
    const W = WORKS[k];
    const L = level(s, k);
    if (!unlocked(s, k)) return `<article class="wk locked"><span class="wk-ico"><svg viewBox="0 0 24 24">${ICON[k]}</svg></span><div class="wk-main"><b>${esc(W.name)}</b><p>Comes with ${esc(projectById(W.needs).name.replace(/^The /, 'the '))} in town.</p></div></article>`;
    const full = maxed(s, k);
    const q = quoteWork(s, k, many);
    const can = !full && s.cash >= q.cost;
    const step = (k === 'rover' || k === 'van') ? nextStepLevel(L) : null;
    const resting = L > 0 && s.works.off[k];
    const rests = L > 0 && ['rover', 'van', 'grill', 'kelpie'].includes(k);
    return `<article class="wk${best ? ' best' : ''}${resting ? ' resting' : ''}">
      <span class="wk-ico"><svg viewBox="0 0 24 24">${ICON[k]}</svg></span>
      <div class="wk-main"><b>${esc(W.name)}${L ? ` <i>Lv ${L}</i>` : ''}${best ? ' <em>Nell’s pick</em>' : ''}</b>
        ${L ? '' : `<p>${esc(W.text)}</p>`}
        <p class="wk-does">${L ? `${resting ? 'Having a rest' : does(s, k, L)}${full ? '' : ` <span aria-label="then">→</span> <strong>${does(s, k, L + q.n)}</strong>`}` : `<strong>${does(s, k, q.n)}</strong>`}</p>
        ${step ? `<span class="wk-step" style="--p:${pc(L / step)}"><i></i><small>Doubles at level ${step}</small></span>` : ''}
      </div>
      <div class="wk-btns">${full ? '<span class="wk-done">Done</span>' : `<button class="btn small wk-buy" data-wk="buy" data-arg="${k}" ${can ? '' : 'disabled'}><b>${dollars(q.cost)}</b><small>${many === 1 ? (L ? 'Level up' : 'Get it') : `+${q.n}`}</small></button>`}
        ${rests ? `<button class="wk-rest" data-wk="rest" data-arg="${k}">${resting ? 'Start' : 'Rest'}</button>` : ''}</div></article>`;
  }

  const DRAW = {
    works(s, t) {
      const best = bestWork(s, t);
      const held = heldUp(s, t);
      const going = running(s, 'rover') && running(s, 'van');
      const line = !level(s, 'rover') ? 'Get these going and the farm looks after itself: picked, planted and sold, whether you’re here, asleep or in Queensland.'
        : !going ? (level(s, 'van') ? 'Something’s having a rest, so the farm isn’t earning by itself.' : 'The Rustler is filling the crate. The van would sell it for you.')
          : held === 'rover' ? 'More is ripe than the Rustler can get to. You can pick the rest yourself, or give it another arm.'
            : held === 'van' ? 'The crate’s filling faster than the van can clear it. Sell some yourself, or get a bigger van.'
              : 'Everything’s keeping up. It works just as hard while you’re away.';
      const plan = `<div class="wk-plan"><span>The Rustler plants</span><div class="seg">${[['mix', 'What pays'], ['same', 'Same again']].map(([k, n]) => `<button data-wk="plan" data-arg="${k}" aria-pressed="${s.works.plan === k}">${n}</button>`).join('')}</div>
        <p class="muted">${s.works.plan === 'mix' ? 'Orders and the town first, then a mix of whatever earns most, changing crops so the soil stays rich. It buys seed when it needs to.' : 'Whatever grew there last. Simple, but the soil gets tired of it.'}</p></div>`;
      return `<p class="muted wk-line">${line}</p>
        <div class="seg wk-many" role="group" aria-label="How many levels to buy">${[[1, 'One level'], [10, 'Ten'], [0, 'All I can']].map(([k, n]) => `<button data-wk="many" data-arg="${k}" aria-pressed="${many === k}">${n}</button>`).join('')}</div>
        ${WORK_IDS.map((k) => machine(s, k, best && best.id === k)).join('')}
        ${level(s, 'rover') ? plan : ''}
        <p class="muted">The Rustler never notices sparks, so they only turn up when you pick by hand. Levels stay until you send the machines down the line.</p>`;
    },
    line(s, t) {
      const N = nextStop(s);
      const is = lineOpen(s);
      const h = hourly(s, t);
      const left = Math.max(0, N.need - N.earned);
      let top;
      if (!is) top = `<article class="tw-next"><p class="tw-new">After the town</p><h3>The line runs on past here</h3><p>Once the Railway halt is built, the glow can go by train. Each small town you light makes everything you sell worth half as much again, for good.</p><div class="row"><button class="btn small ghost" data-wk="town">See the town plan</button></div></article>`;
      else {
        const eta = left && h > 0 ? left / h : 0;
        top = `<article class="tw-next"><p class="tw-new">Next stop</p><h3>${esc(N.stop.name)}</h3><p>${esc(N.stop.text)}</p>
          <p class="tw-perk">Everything sells for ×${LINE_GLOW} on top. ${esc(N.stop.perk)}</p>
          <span class="tw-need${left ? '' : ' ok'}" style="--p:${Math.min(100, (N.earned / N.need) * 100)}%"><span>Earned this run</span><b>${left ? '' : '✓ '}${dollars(Math.min(N.earned, N.need))} / ${dollars(N.need)}</b></span>
          ${left ? `<p class="muted">${eta && eta < 24 * 200 ? `About ${formatDuration(Math.max(1, eta))} at the rate the machines are going. Orders and picking make it sooner.` : 'Get the machines going and it adds up by itself.'}</p>` : s.econ.loan > 0 ? '<p class="muted">Stan won’t take a farm that owes on its tractor. Pay the loan off first, in the Farm office under Deals.</p>' : ''}
          <div class="row"><button class="btn small" data-wk="light" ${N.ready ? '' : 'disabled'}>${N.ready ? 'Light it up' : 'Not yet'}</button></div></article>
          <p class="muted"><b>Goes on the train:</b> your cash, the machines and Mabel’s tuning. <b>Stays put:</b> the paddocks, the crate, the town, the forest, the animals, the tractor and everything you’ve bred or cooked. There’s no rush. The town will wait.</p>`;
      }
      const done = s.works.line;
      const show = Math.max(LINE.length, done + 1);
      const stops = Array.from({ length: show }, (_, k) => {
        const S = stopAt(k);
        const lit = k < done;
        const next = is && k === done;
        return `<li class="${lit ? 'lit' : next ? 'next' : ''}"><i aria-hidden="true"></i><div><b>${lit || next || k <= done + 1 ? esc(S.name) : '? ? ?'}</b><span>${lit ? esc(S.done) : next ? 'The driver is looking at his watch' : k === LINE.length - 1 ? 'The end of the line, near the sea' : ''}</span>${lit ? `<em>${esc(S.perk)}</em>` : ''}</div></li>`;
      }).join('');
      return `${top}<ol class="wk-rail"><li class="lit home"><i aria-hidden="true"></i><div><b>Home</b><span>Where it started, in a shed</span></div></li>${stops}</ol>`;
    },
  };

  function draw(force) {
    const s = st();
    const t = now();
    const sum = $('wkSum');
    const h = hourly(s, t);
    const sums = `<span>Cash <b>${dollars(s.cash)}</b></span><span>Earning <b>${dollars(h)}/h</b></span><span>Prices <b>×${glow(s) < 100 ? glow(s).toFixed(2) : short(glow(s))}</b></span>`;
    // The figures at the top tick over by themselves; the cards are only redrawn when a button changes,
    // so nothing moves from under a thumb.
    const key = JSON.stringify([tab, many, s.works.lv, s.works.off, s.works.plan, s.works.line, s.town.built, heldUp(s, t), nextStop(s).ready,
      tab === 'line' ? Math.floor(t / 20000) : 0, tab === 'works' ? WORK_IDS.map((k) => { const q = quoteWork(s, k, many); return [q.n, s.cash >= q.cost]; }) : 0]);
    if (!force && key === lastKey) { if (sum && sum.innerHTML !== sums) sum.innerHTML = sums; return; }
    lastKey = key;
    const el = $('sheet');
    const y = el.dataset.wk === tab && !el.hidden ? el.scrollTop : 0;
    ctx.show(`<h2>${tab === 'works' ? 'The Works' : 'The line'}</h2><p class="of-sum" id="wkSum">${sums}</p>
      <div class="seg of-tabs wk-tabs">${[['works', 'Machines'], ['line', `The line${s.works.line ? ` · ${s.works.line} lit` : ''}`]].map(([k, n]) => `<button data-wk="tab" data-arg="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
      <div class="of-body tw wks">${DRAW[tab](s, t)}</div>`);
    el.dataset.wk = tab;
    el.scrollTop = y;
    el.querySelectorAll('[data-wk]').forEach((b) => { if (b !== el) b.onclick = () => tap(b.dataset.wk, b.dataset.arg); });
  }
  function changed() { ctx.save(); ctx.updateHUD(); if (ctx.isOpen()) draw(true); }

  function buy(k, n = 1) {
    const s = st();
    const first = !level(s, k);
    const before = nextStepLevel(level(s, k));
    const got = buyWork(s, now(), k, n);
    if (!got) { sfx('no'); return false; }
    const doubled = (k === 'rover' || k === 'van') && before && level(s, k) >= before;
    sfx(first || doubled ? 'build' : 'coin');
    haptic(first || doubled ? [14, 40, 20, 40, 30] : 10);
    if (first) toast({ rover: 'The Rustler coughs, waves an arm and heads for the paddock.', van: 'The van’s off. It knows the way.', drip: 'It’s dripping. Nobody has ever been so pleased about a leak.', heap: 'The Heap is under way. Upwind is best.', grill: 'He’s wearing the apron. Dot is watching him wear it.', kelpie: 'She already knew how. She was waiting to be asked.', tune: 'A quarter-turn. Mabel’s hum went up a note.' }[k], 4200);
    else if (doubled) toast(`${WORKS[k].name} is level ${level(s, k)}, and twice as quick for it.`, 4200);
    changed();
    return true;
  }

  function light() {
    const N = nextStop(st());
    if (!N.ready) { sfx('no'); return; }
    ctx.modal(`<h2>Send it down the line?</h2><p>The machines, Mabel’s tuning and ${dollars(st().cash)} go on the train to <b>${esc(N.stop.name)}</b>, and the lights come on.</p>
      <p class="tw-perk">Everything sells for ×${LINE_GLOW} on top, for good. ${esc(N.stop.perk)}</p>
      <p class="muted">Prices dip until you’ve bought the machines and the tuning again, and then they go higher than before. Your paddocks, crate, town and forest don’t change.</p>
      <div class="row"><button class="btn" id="wkYes">Light it up</button><button class="btn ghost" id="wkNo">Not today</button></div>`);
    $('wkNo').onclick = ctx.closeModal;
    $('wkYes').onclick = () => {
      const r = lightStop(st(), now());
      ctx.closeModal();
      if (!r) { sfx('no'); return; }
      ctx.close();
      changed();
      sfx('grow');
      setTimeout(() => sfx('splice'), 700);
      haptic([20, 60, 20, 60, 20, 60, 60]);
      ctx.modal(`<div class="wk-lamp" aria-hidden="true"><i></i></div><p class="tw-new">Lights on</p><h2>${esc(r.stop.name)}</h2><p>${esc(r.stop.done)}</p>
        <p class="tw-perk">The towns you’ve lit now lift every price by ×${(() => { const v = LINE_GLOW ** st().works.line; return v < 100 ? v.toFixed(2) : short(v); })()}, for good. ${esc(r.stop.perk)}</p>
        <p class="muted">That run took ${formatDuration(Math.max(1, r.days * 24))}. ${dollars(st().cash)} from the co-op to start again with.</p>
        <div class="row"><button class="btn" id="wkOk">Start again</button></div>`, 'built');
      $('wkOk').onclick = () => { ctx.closeModal(); open('works'); };
    };
  }

  function tap(what, arg) {
    const s = st();
    if (what === 'tab') { tab = arg; sfx('tap'); draw(true); } else if (what === 'many') { many = +arg; sfx('tap'); draw(true); } else if (what === 'buy') buy(arg, many);
    else if (what === 'rest') { restWork(s, now(), arg, !s.works.off[arg]); sfx('tap'); changed(); } else if (what === 'plan') { s.works.plan = arg; sfx('tap'); changed(); } else if (what === 'light') light();
    else if (what === 'town') ctx.town();
  }

  return {
    open,
    buy,
    tick() { if (ctx.isOpen()) draw(false); },
    // Is there something here worth a look? Lights the badge on the bottom bar.
    ready() { const s = st(); if (nextStop(s).ready) return true; const b = bestWork(s, now()); return !!b && s.cash >= b.cost; },
    rate: () => hourly(st(), now()),
  };
}
