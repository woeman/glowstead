// The shared shell for Glowstead's picture-card lessons: the overlay, turning cards, pictures,
// coins and confetti, and the check questions at the end. Each lesson (js/tutorial-*.js) brings
// its own cards, figures and hands-on panels. Styles are in tutorial.css.
import { XP_RIGHT, GRANT_RIGHT } from './state.js';

// ---------- words and numbers ----------
export const money = (x, keepCents) => {
  const v = keepCents ? Math.abs(x).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(Math.abs(x)).toLocaleString('en-AU');
  return `${x < 0 ? '−' : ''}$${v}`;
};
export const pct = (x, d = 1) => `${(x * 100).toFixed(d).replace(/\.0$/, '')}%`;
export const years = (m) => (m % 12 === 0 ? `${m / 12} years` : `about ${Math.round(m / 12)} years`);

// ---------- pictures ----------
let tilt = 0;
export function figure(P) {
  const cls = ['ct-fig', P.kind, P.spot ? 'spot' : '', P.small ? 'small' : '', P.left ? 'left' : '', P.kind === 'print' ? `tilt${tilt++ % 3}` : ''].filter(Boolean).join(' ');
  const cap = P.cap ? `<figcaption>${P.cap}${P.spot ? '' : '<span>Plate from The Cedent</span>'}</figcaption>` : '';
  const puff = P.puff ? '<i class="ct-puff" aria-hidden="true"></i><i class="ct-puff" aria-hidden="true"></i><i class="ct-puff" aria-hidden="true"></i>' : '';
  return `<figure class="${cls}"><div class="ct-frame"><img src="${P.src}" alt="${P.alt}" data-slot="${P.slot || ''}" decoding="async">${puff}</div>${cap}</figure>`;
}
const slotSeen = new Map(); // slot file -> true (it exists) or false (not yet)
// Swap in a slot's picture once it has arrived (as a full painting), and never show a broken picture.
function wirePictures(root) {
  root.querySelectorAll('.ct-fig img').forEach((img) => {
    img.onerror = () => { const f = img.closest('.ct-fig'); if (f) f.classList.add('empty'); img.remove(); };
    const slot = img.dataset.slot;
    if (!slot) return;
    const use = () => {
      img.src = slot;
      const f = img.closest('.ct-fig');
      if (f && f.classList.contains('print')) {
        f.className = 'ct-fig paint';
        f.querySelector('figcaption')?.remove();
      }
    };
    if (slotSeen.get(slot) === true) use();
    else if (!slotSeen.has(slot)) {
      slotSeen.set(slot, false);
      const probe = new Image();
      probe.onload = () => { slotSeen.set(slot, true); if (img.isConnected) use(); };
      probe.src = slot;
    }
  });
}

// A little harvester in cream and sage with glowing trim, drawn in code (side view, facing right).
export function harvester(cls = '') {
  const wheel = (cx, cy, r) => `<g class="wh"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#2a1d12" stroke="#120b06" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.45).toFixed(1)}" fill="#c9b98f"/>
    <path d="M${cx - r * 0.8} ${cy}H${cx + r * 0.8}M${cx} ${cy - r * 0.8}V${cy + r * 0.8}" stroke="#c9b98f" stroke-width="1.6"/></g>`;
  return `<svg class="ct-harv ${cls}" viewBox="0 0 130 72" aria-hidden="true">
    <path d="M30 14 L8 4" stroke="#9fb08a" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 22h52l6 8h18v24H22z" fill="#efe4c9" stroke="#3a2a18" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="44" y="4" width="24" height="20" rx="3" fill="#9fb08a" stroke="#3a2a18" stroke-width="1.5"/>
    <rect x="48" y="8" width="16" height="10" rx="1.5" fill="#ffd27a"/>
    <path d="M98 36h18l8 12v8H98z" fill="#9fb08a" stroke="#3a2a18" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M102 42h18M102 48h20" stroke="#3a2a18" stroke-width="1"/>
    <path class="trim" d="M24 50h72M98 54h24" stroke="#b6ff6a" stroke-width="2" stroke-linecap="round"/>
    ${wheel(80, 54, 14)}${wheel(32, 58, 10)}</svg>`;
}

export function readout(rows) {
  return `<dl class="ct-readout">${rows.map(([k, v, cls], i) => `<div style="--i:${i}"${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}


// Marks one button in a group as the picked one.
export const press = (btns, on) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

// The "Your call" card: buttons with a picture each, and a verdict that opens under them.
// picks: [{ id, name, sub, img, paint }] (paint: a colour picture, so no sepia filter).
export function choices(picks) {
  return `<div class="ct-choices">${picks.map((k) => `<button class="ct-choice" data-pick="${k.id}"><img src="${k.img}" alt=""${k.paint ? ' class="paint"' : ''}><span class="tx"><b>${k.name}</b><span>${k.sub}</span></span></button>`).join('')}</div>
    <div class="ct-verdict" hidden aria-live="polite"></div>`;
}
// Call from the card's wire function with its ctx. verdict(id) returns the HTML for a pick.
export function wireChoices({ $, $$, kick, later, mem, ready }, verdict) {
  const v = $('.ct-verdict');
  const show = (id, fresh) => {
    $$('.ct-choice').forEach((b) => {
      const mine = b.dataset.pick === id;
      b.setAttribute('aria-pressed', String(mine));
      b.classList.toggle('dim', !mine);
      if (mine && fresh) kick(b, 'lift');
    });
    v.hidden = false;
    v.innerHTML = verdict(id);
    if (!fresh) return;
    kick(v, 'grow');
    later(() => { if (v.isConnected) v.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }, 60);
  };
  $$('.ct-choice').forEach((b) => { b.onclick = () => { mem.picked = b.dataset.pick; ready(); show(mem.picked, true); }; });
  if (mem.picked) show(mem.picked, false);
}

// ---------- motion ----------
// Every animation is CSS transforms and opacity, plus small number tweens. With reduced motion,
// everything lands on its final state at once.
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = () => typeof innerWidth === 'number' && innerWidth < 560;
export const ease = (k) => 1 - Math.pow(1 - k, 3);

// ---------- the overlay ----------
let wrap = null;
export function isOpen() { return !!wrap; }

// api.credit(k, right): records question k's first answer as study, returning { xp, cash } or null
// if this phone already earned it. api.onClose(): called when the lesson is closed.
//
// lesson: { cards: [{ id, pic, kicker, title, body, choose?, quiz? }], pics, wire(ctx) -> { cardId: fn },
//   quiz: [{ q, o, a, x }], rider: svg, finish: { pic, line, url, link } }.
// A card with choose: true keeps Next off until ctx.mem.picked is set (call ctx.ready()).
export function openLesson(lesson, api = {}) {
  if (wrap) return;
  const list = lesson.cards;
  const QUIZ = lesson.quiz;
  const rider = lesson.rider || harvester();
  const mem = {}; // what the player has picked, kept while the lesson is open
  let at = 0;
  const quiz = { k: 0, right: 0, answered: false, done: false, earned: 0 };
  const opener = document.activeElement;
  // Timers and frames belonging to the card on screen; cleared whenever the card changes.
  let live = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); live.push(() => clearTimeout(t)); return t; };
  const stopLive = () => { live.forEach((f) => f()); live = []; };
  const tween = (ms, step, done) => {
    if (reduced() || ms <= 0 || typeof requestAnimationFrame !== 'function') { step(1); if (done) done(); return; }
    let t0 = null;
    let raf = 0;
    const f = (t) => {
      if (t0 == null) t0 = t;
      const k = Math.min(1, (t - t0) / ms);
      step(k);
      if (k < 1) raf = requestAnimationFrame(f); else if (done) done();
    };
    raf = requestAnimationFrame(f);
    live.push(() => cancelAnimationFrame(raf));
  };
  // Replays a one-shot CSS animation class on an element.
  const kick = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  wrap = document.createElement('div');
  wrap.className = 'ct-wrap';
  wrap.innerHTML = `<div class="ct-card" role="dialog" aria-modal="true" aria-labelledby="ctTitle">
    <div class="ct-top"><div class="ct-progress"><div class="ct-pips">${list.map(() => '<i></i>').join('')}</div>
      <div class="ct-rider" aria-hidden="true">${rider}</div></div>
      <span class="ct-count" aria-hidden="true"></span>
      <button class="ct-x" aria-label="Close the lesson">×</button></div>
    <div class="ct-scrollbox"><div class="ct-page"></div></div>
    <div class="ct-fxlayer" aria-hidden="true"></div>
    <div class="ct-nav"><button class="btn ghost ct-back">Back</button><button class="btn ct-next">Next</button></div></div>`;
  document.body.appendChild(wrap);
  const root = wrap;
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => root.querySelectorAll(s);
  const page = $('.ct-page');
  const close = () => {
    if (wrap !== root) return;
    stopLive();
    document.removeEventListener('keydown', onKey);
    root.remove();
    wrap = null;
    if (opener && opener.isConnected) opener.focus?.();
    if (api.onClose) api.onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.target.matches?.('input')) return; // the arrows belong to a slider
    else if (e.key === 'ArrowRight' && !$('.ct-next').disabled) $('.ct-next').click();
    else if (e.key === 'ArrowLeft' && at > 0) go(at - 1);
  };
  document.addEventListener('keydown', onKey);
  $('.ct-x').onclick = close;
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  $('.ct-back').onclick = () => go(at - 1);
  $('.ct-next').onclick = () => {
    const C = list[at];
    if (C.quiz && quiz.done) close();
    else if (C.quiz) { quiz.k++; quiz.answered = false; turn(1, drawQuiz); }
    else go(at + 1);
  };

  // Turning a card: the old one slides away, the new one slides in from the side you're heading.
  function turn(dir, draw) {
    stopLive();
    $('.ct-fxlayer').textContent = '';
    const show = () => {
      page.classList.remove('out', 'in-next', 'in-back');
      draw();
      if (!reduced()) {
        void page.offsetWidth;
        page.classList.add(dir < 0 ? 'in-back' : 'in-next');
        // Once everything has settled, drop the entrance class so the page's own motion takes over.
        later(() => page.classList.remove('in-next', 'in-back'), 1800);
      }
    };
    if (reduced() || !page.childElementCount) { show(); return; }
    page.classList.remove('in-next', 'in-back');
    page.classList.add('out', dir < 0 ? 'to-back' : 'to-next');
    later(() => { page.classList.remove('to-back', 'to-next'); show(); }, 140);
  }

  function progress() {
    $$('.ct-pips i').forEach((p, k) => { p.className = k < at ? 'done' : k === at ? 'on' : ''; });
    const pip = $$('.ct-pips i')[at];
    const ride = $('.ct-rider');
    if (pip && ride) ride.style.left = `${((at + 0.5) / list.length) * 100}%`;
    $('.ct-count').textContent = `${at + 1}/${list.length}`;
  }

  function go(i) {
    const dir = i < at ? -1 : 1;
    at = Math.max(0, Math.min(list.length - 1, i));
    progress();
    $('.ct-back').style.visibility = at === 0 ? 'hidden' : 'visible';
    turn(dir, drawCard);
  }

  function drawCard() {
    const C = list[at];
    if (C.quiz) { drawQuiz(); return; }
    tilt = at;
    page.innerHTML = `${figure(lesson.pics[C.pic])}<p class="ct-kicker"><span class="k">${C.kicker}</span> <span>${at + 1} of ${list.length}</span></p>
      <h2 id="ctTitle" tabindex="-1">${C.title}</h2>${C.body}`;
    page.dataset.card = C.id;
    wirePictures(page);
    $('.ct-next').textContent = 'Next';
    $('.ct-next').disabled = !!C.choose && !mem.picked;
    if (WIRE[C.id]) WIRE[C.id]();
    $('.ct-scrollbox').scrollTop = 0;
    $('#ctTitle').focus({ preventScroll: true });
  }

  // Coins: small gold discs that fall into (or fly out of) a container's fx layer.
  function coins(fx, n, dir) {
    if (!fx || reduced()) return;
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i');
      c.className = `ct-coin ${dir}`;
      c.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 40)}px`);
      c.style.setProperty('--r', `${Math.round((Math.random() - 0.5) * 400)}deg`);
      c.style.animationDelay = `${k * 70}ms`;
      fx.appendChild(c);
      later(() => c.remove(), 1100 + k * 70);
    }
  }
  function floatText(fx, text, cls) {
    if (!fx) return;
    const t = document.createElement('span');
    t.className = `ct-float ${cls || ''}`;
    t.textContent = text;
    fx.appendChild(t);
    later(() => t.remove(), reduced() ? 1600 : 1300);
  }

  const WIRE = lesson.wire({
    root, page, $, $$, later, stopLive, tween, kick, coins, floatText, mem,
    ready: () => { $('.ct-next').disabled = false; },
  });

  // The finish: confetti, sheaves of wheat, and the new harvester rolling across.
  function celebrate(big) {
    if (reduced()) return;
    const fx = $('.ct-fxlayer');
    const n = narrow() ? 18 : 30;
    const colours = ['#ffd27a', '#ee9327', '#b6ff6a', '#fbf1df', '#d8452a'];
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i');
      c.className = 'ct-confetti';
      c.style.left = `${8 + Math.random() * 84}%`;
      c.style.background = colours[k % colours.length];
      c.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 160)}px`);
      c.style.setProperty('--r', `${Math.round(360 + Math.random() * 540)}deg`);
      c.style.animationDelay = `${Math.round(Math.random() * 350)}ms`;
      fx.appendChild(c);
      later(() => c.remove(), 2600);
    }
    for (let k = 0; k < (big ? 5 : 3); k++) {
      const w = document.createElement('img');
      w.src = 'art/tutorials/credit/wheat-sheaf.webp';
      w.alt = '';
      w.className = 'ct-sheaf';
      w.style.setProperty('--x', `${Math.round((k - (big ? 2 : 1)) * 70)}px`);
      w.style.setProperty('--r', `${(k - 2) * 14}deg`);
      w.style.animationDelay = `${k * 90}ms`;
      fx.appendChild(w);
      later(() => w.remove(), 2400);
    }
    const roll = document.createElement('div');
    roll.className = 'ct-roll';
    roll.innerHTML = `${rider}<i class="dust"></i><i class="dust"></i><i class="dust"></i>`;
    fx.appendChild(roll);
    later(() => roll.remove(), 4200);
  }

  function drawQuiz() {
    const C = list[at];
    const head = `<p class="ct-kicker"><span class="k">${C.kicker}</span> <span>${at + 1} of ${list.length}</span></p>`;
    page.dataset.card = 'quiz';
    tilt = at;
    if (quiz.k >= QUIZ.length) {
      quiz.done = true;
      const verdict = quiz.right === QUIZ.length ? 'Spot on.' : quiz.right ? 'Good going.' : 'Worth another look.';
      page.innerHTML = `${figure(lesson.pics[lesson.finish.pic])}${head}<h2 id="ctTitle" tabindex="-1"><span class="ct-score">${quiz.right}</span> of ${QUIZ.length}. ${verdict}</h2>
        <div class="ct-medal" aria-hidden="true">${QUIZ.map((_, i) => `<i class="${i < quiz.right ? 'got' : ''}" style="--i:${i}"></i>`).join('')}</div>
        <p>${lesson.finish.line}</p>
        ${quiz.earned ? `<p class="ct-earned">+${quiz.earned} XP for the class competition, plus a study grant.</p>` : '<p class="muted">XP for this lesson is earned once, the first time through.</p>'}
        <div class="ct-notes" hidden><p>Want the full notes, with real Australian examples and more practice questions?</p>
        <a class="btn ct-margin" href="${lesson.finish.url}" target="_blank" rel="noopener">${lesson.finish.link}</a></div>`;
      if (api.notes) api.notes().then((ok) => { const el = $('.ct-notes'); if (ok && el) el.hidden = false; });
      wirePictures(page);
      $('.ct-next').textContent = 'Back to the farm';
      $('.ct-next').disabled = false;
      $('#ctTitle').focus({ preventScroll: true });
      if (quiz.right > 0) later(() => celebrate(quiz.right === QUIZ.length), 250);
      return;
    }
    const Q = QUIZ[quiz.k];
    page.innerHTML = `${figure(lesson.pics[C.pic])}${head}<h2 id="ctTitle" tabindex="-1">Question ${quiz.k + 1} of ${QUIZ.length}</h2>
      <p class="ct-q">${Q.q}</p>
      <div class="ct-opts">${Q.o.map((o, i) => `<button class="ct-opt" data-i="${i}" style="--i:${i}"><span class="ltr">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}</div>
      <div class="ct-explain" hidden></div>
      <p class="muted">First time through, each right answer earns ${XP_RIGHT} XP and a $${GRANT_RIGHT} study grant, like any study question.</p>`;
    wirePictures(page);
    $('.ct-next').textContent = quiz.k === QUIZ.length - 1 ? 'See how you went' : 'Next question';
    $('.ct-next').disabled = true;
    $$('.ct-opt').forEach((b) => {
      b.onclick = () => {
        if (quiz.answered) return;
        quiz.answered = true;
        const right = Number(b.dataset.i) === Q.a;
        if (right) quiz.right++;
        const got = api.credit ? api.credit(quiz.k, right) : null;
        if (got && got.xp) quiz.earned += got.xp;
        $$('.ct-opt').forEach((x) => {
          x.disabled = true;
          if (Number(x.dataset.i) === Q.a) x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
        });
        kick(b, right ? 'yes' : 'no');
        if (right && !reduced()) {
          const fx = $('.ct-fxlayer');
          const r = b.getBoundingClientRect();
          const base = fx.getBoundingClientRect();
          for (let k = 0; k < (narrow() ? 6 : 10); k++) {
            const g = document.createElement('i');
            g.className = 'ct-grain';
            g.style.left = `${r.left - base.left + r.width * (0.15 + Math.random() * 0.7)}px`;
            g.style.top = `${r.top - base.top + r.height / 2}px`;
            g.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 90)}px`);
            g.style.setProperty('--y', `${Math.round(-30 - Math.random() * 50)}px`);
            g.style.setProperty('--r', `${Math.round((Math.random() - 0.5) * 300)}deg`);
            fx.appendChild(g);
            later(() => g.remove(), 1000);
          }
        }
        const ex = $('.ct-explain');
        ex.hidden = false;
        ex.innerHTML = `<p><b>${right ? 'Right.' : 'Not quite.'}</b> ${Q.x}${got && got.xp ? ` <span class="ct-earned">+${got.xp} XP</span>` : ''}</p>`;
        kick(ex, 'grow');
        $('.ct-next').disabled = false;
      };
    });
    $('.ct-scrollbox').scrollTop = 0;
    $('#ctTitle').focus({ preventScroll: true });
  }

  go(0);
}
