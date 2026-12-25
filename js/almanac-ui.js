// The almanac's screens: the page of eighty, a card for each crop with its family tree, Dot's recipe
// book, and the news when something turns up. The rules are in almanac.js. Used by town-ui.js.
import { CROPS, CROP_ORDER, HYBRIDS, STRAYS, depthOf } from './crops.js';
import { MEALS, COURSES } from './meals.js';
import { formatDuration, SEASONS, SEASON_FAVOURS, seasonOf } from './state.js';
import * as A from './almanac.js';
import * as T from './town.js';
import { glow, dollars as money, plateBonus } from './works.js';
import { cropPic, cropInfo } from './crop-art.js';
import { AREAS, AREA_CROPS, AREA_CROP_IDS, anyArea as anyOpen, isOpen, canGrow } from './areas.js';
import { sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ctx: { esc, haptic, state, now, modal, closeModal, quiet, changed, bench(pair), plant, close }
export function createAlmanacUI(ctx) {
  const { esc } = ctx;
  const st = () => ctx.state();
  let show = 'all';
  let course = 'ideas';

  const pic = (id, cls = '') => `<span class="al-pic ${cls}" style="background-image:url(${cropPic(id)});--c:${cropInfo(id).glow}"></span>`;
  const pipRow = (id) => { const n = A.pips(id); return `<i class="al-pips" aria-hidden="true">${'<u></u>'.repeat(n)}</i>`; };
  const progress = (n, of, label) => {
    const next = Math.min(of, (Math.floor(n / A.PAGE) + 1) * A.PAGE);
    return `<div class="al-prog"><p><b>${n}</b> of ${of} ${label}</p><span class="al-track" style="--p:${(n / of) * 100}%"></span><p class="muted">${n >= of ? 'That’s the lot. Pru has nothing further to add, which has never happened before.' : `${plural(next - n, 'more', 'more')} and the town says thank you with ${A.PAGE_SPARKS} sparks and ${A.PAGE_GOODWILL} goodwill.`}</p></div>`;
  };

  // ---------- the page of eighty ----------
  const GROUPS = [
    ['Everyday', (id) => !CROPS[id].parents && !CROPS[id].stray && CROPS[id].season == null, 'What the co-op sells all year.'],
    ['Seasonal', (id) => CROPS[id].season != null, 'In the shop for their own season, two weeks at a time. They come round again.'],
    ['Strays', (id) => !!CROPS[id].stray, 'Nobody sells these. They turn up while you’re farming.'],
    ['First crosses', (id) => depthOf(id) === 1, 'Two crops, crossed once.'],
    ['Rare', (id) => depthOf(id) === 2, 'You’ll need something you bred yourself.'],
    ['Very rare', (id) => depthOf(id) === 3, 'Pru has only seen drawings.'],
    ['Hardly ever', (id) => depthOf(id) > 3, 'Pru says these are theoretical. She’s put the kettle on regardless.'],
  ];
  function page(s, t) {
    const fams = (SEASON_FAVOURS[seasonOf(t)] || []).map((f) => A.FAMILY[f].toLowerCase()).join(' and ');
    const chip = (k, label) => `<button data-tw="alshow" data-arg="${k}" aria-pressed="${show === k}">${label}</button>`;
    const pass = (id) => (show === 'all' ? true : show === 'find' ? !A.known(s, id) : CROPS[id].family === show);
    const groups = GROUPS.map(([name, is, about]) => {
      const all = CROP_ORDER.filter(is);
      const got = all.filter((id) => A.known(s, id)).length;
      const cards = all.filter(pass).map((id) => {
        const k = A.known(s, id);
        const clue = !k && A.cluesFor(s, id).length;
        return `<button class="al-card${k ? '' : ' unknown'}" data-tw="crop" data-arg="${id}">${pic(id)}<b>${k ? esc(CROPS[id].name) : clue ? 'Clue in hand' : '? ? ?'}</b>${pipRow(id)}</button>`;
      }).join('');
      return cards ? `<h3>${name} <small>${got} of ${all.length}</small></h3><p class="muted al-about">${about}</p><div class="al-grid">${cards}</div>` : '';
    }).join('');
    const out = anyOpen(s) && ['all', 'find', 'further'].includes(show) ? `<h3>Further out <small>${A.furtherKnown(s).length} of ${AREA_CROP_IDS.length}</small></h3><p class="muted al-about">These only grow where they grow. Find them at the creek, the mine and the lake.</p><div class="al-grid">${AREA_CROP_IDS.filter((id) => show !== 'find' || !canGrow(s, id)).map((id) => { const k = canGrow(s, id); return `<button class="al-card${k ? '' : ' unknown'}" data-tw="crop" data-arg="${id}">${pic(id)}<b>${k ? esc(AREA_CROPS[id].name) : '? ? ?'}</b></button>`; }).join('')}</div>` : '';
    return `${progress(A.knownCount(s), CROP_ORDER.length, 'crops')}
      <p class="muted"><b>${SEASONS[seasonOf(t)]}:</b> ${esc(fams)} grow a quarter faster. Nothing grows slower.</p>
      <div class="fam-row al-row">${chip('all', 'All')}${chip('find', 'Still to find')}${Object.entries(A.FAMILY).filter(([k]) => k !== 'further' || anyOpen(s)).map(([k, v]) => chip(k, v)).join('')}</div>${groups + out || '<p>Nothing left to find here.</p>'}`;
  }

  // ---------- one crop ----------
  // A small crop in the family tree: the name if it's known, otherwise a question mark. Tap to go to it.
  const leaf = (s, id, more = '') => (id ? `<button class="al-leaf${A.known(s, id) ? '' : ' unknown'}" data-al="crop" data-arg="${id}">${pic(id)}<b>${A.known(s, id) ? esc(CROPS[id].name) : '? ? ?'}</b>${more}</button>` : `<span class="al-leaf unknown none">${more || '<b>?</b>'}</span>`);
  function tree(s, id) {
    const c = CROPS[id];
    if (!c.parents) return '';
    const k = A.known(s, id);
    const clues = A.cluesFor(s, id);
    const seen = k ? c.parents : [clues[0] || null, clues[1] || null];
    const half = (p) => {
      // Grandparents too, once the parent itself is known.
      const up = p && A.known(s, p) && CROPS[p].parents;
      return `<div class="al-half">${up ? `<div class="al-up">${up.map((g) => leaf(s, g)).join('<i>×</i>')}</div>` : ''}${leaf(s, p)}</div>`;
    };
    return `<h3>Family tree</h3><div class="al-tree">${half(seen[0])}<i>×</i>${half(seen[1])}</div>`;
  }
  // One from further out: no family tree, and no planting it at home.
  function farCrop(id) {
    const s = st();
    const c = AREA_CROPS[id];
    const k = canGrow(s, id);
    const D = A.dishesWith(s, id);
    const where = AREAS[c.area].name;
    ctx.modal(`<button class="sheet-close" data-al="close" aria-label="Close">×</button><div class="al-top${k ? '' : ' unknown'}">${pic(id, 'big')}<div><p class="tw-new">${isOpen(s, c.area) ? esc(where) : 'Somewhere else'}</p><h2>${k ? esc(c.name) : 'Not found yet'}</h2></div></div>
      ${k ? `<p>${esc(c.blurb)}</p><p class="al-facts"><span>Further out</span><span>${formatDuration(c.growH)}</span><span>${c.yield} a ${esc(AREAS[c.area].bed.toLowerCase())}</span><span>${money(c.price * glow(s))} each</span></p>${D.cooked.length || D.more ? `<p class="muted"><b>At the Galah:</b> ${D.cooked.map((m) => esc(m.name)).join(', ') || 'nothing yet'}${D.more ? `${D.cooked.length ? ', and' : '.'} ${plural(D.more, 'dish', 'dishes')} still to work out` : ''}.</p>` : ''}`
    : `<p class="muted">${!isOpen(s, c.area) ? 'It grows a fair way out. The road isn’t open yet.' : c.secret ? 'Somebody out there knows about it. Look about.' : 'There’s something to build there first.'}</p>`}
      <div class="row"><button class="btn ghost" data-al="close">Back</button></div>`, 'almanac');
    $('modalCard').querySelectorAll('[data-al]').forEach((b) => { b.onclick = () => { sfx('tap'); ctx.closeModal(); }; });
  }
  function crop(id) {
    if (AREA_CROPS[id]) { farCrop(id); return; }
    const s = st();
    const c = CROPS[id];
    const k = A.known(s, id);
    const fam = A.FAMILY[c.family];
    let html = `<button class="sheet-close" data-al="close" aria-label="Close">×</button><div class="al-top${k ? '' : ' unknown'}">${pic(id, 'big')}<div><p class="tw-new">${A.rarity(id)}</p><h2>${k ? esc(c.name) : 'Not found yet'}</h2>${pipRow(id)}</div></div>`;
    if (k) {
      const S = s.town.strains[id] || {};
      const traits = Object.keys(T.TRAITS).filter((x) => S[x]).map((x) => `<em>${T.TRAITS[x].name} ${S[x]}</em>`).join('');
      const kids = A.childrenOf(id);
      const found = kids.filter((h) => s.town.found[h]);
      const left = A.stillToFind(s, id);
      const D = A.dishesWith(s, id);
      const favoured = SEASON_FAVOURS.map((f, i) => (f.includes(c.family) ? SEASONS[i].toLowerCase() : '')).filter(Boolean);
      html += `<p>${esc(c.blurb)}</p>
        <p class="al-facts"><span>${esc(fam)}</span><span>${formatDuration(c.growH)}</span>${c.prize ? '' : `<span>${c.yield} a tile</span>`}<span>${money(c.price * glow(s))} each</span>${favoured.length ? `<span>Quicker in ${favoured.join(' and ')}</span>` : ''}</p>
        ${traits ? `<p class="al-traits">${traits}</p>` : ''}
        ${c.stray ? `<p class="muted">${esc(c.hint)}</p>` : ''}${tree(s, id)}
        ${kids.length ? `<h3>Goes on to make</h3><div class="al-kids">${found.map((h) => leaf(s, h)).join('')}${left.all ? `<span class="al-leaf unknown none"><b>${left.all} more to find</b></span>` : ''}</div>` : c.prize ? '' : '<p class="muted">The end of its line. Nothing has come of crossing it, so far as Pru knows.</p>'}
        ${D.cooked.length || D.more ? `<p class="muted"><b>At the Galah:</b> ${D.cooked.map((m) => esc(m.name)).join(', ') || 'nothing yet'}${D.more ? `${D.cooked.length ? ', and' : '.'} ${plural(D.more, 'dish', 'dishes')} still to work out` : ''}.</p>` : ''}
        <div class="row">${(s.seeds[id] || 0) > 0 ? `<button class="btn" data-al="plant">Plant some (${s.seeds[id]})</button>` : ''}<button class="btn ghost" data-al="close">Back</button></div>`;
    } else {
      const cost = A.clueCost(s, id);
      const clues = A.cluesFor(s, id);
      const both = clues.length === 2;
      const ready = both && c.parents.every((p) => (s.crate[p] || 0) >= T.PARENT_QTY);
      html += `<p class="al-hint">“${esc(c.hint)}”</p>`;
      if (c.stray) html += `<p class="muted">${T.has(s, 'bench') ? 'Not something you can breed. Keep farming and it’ll turn up; it always does in the end.' : 'Strays start turning up once Pru’s splicing shed is built.'}</p>`;
      else if (!T.has(s, 'bench')) html += '<p class="muted">Build the splicing shed on the town plan, and Pru can help with this one.</p>';
      else {
        html += `${tree(s, id)}<p class="muted">${both ? `That’s both of them. ${T.PARENT_QTY} of each and ✦ ${T.CROSS_COST[depthOf(id)]} at the bench.` : clues.length ? 'Pru has named one. She’s looking at you as if the other’s obvious.' : 'Work it out from the hint, or ask Pru. She’ll name one parent at a time.'}</p>`;
      }
      html += `<div class="row">${c.parents && cost && T.has(s, 'bench') ? `<button class="btn" data-al="ask" ${s.town.sparks >= cost ? '' : 'disabled'}>Ask Pru · ✦ ${cost}</button>` : ''}${both ? `<button class="btn" data-al="bench" ${ready ? '' : 'disabled'}>${ready ? 'To the bench' : 'Grow the parents first'}</button>` : ''}<button class="btn ghost" data-al="close">Back</button></div>${c.parents && cost && T.has(s, 'bench') ? `<p class="muted">You have ✦ ${s.town.sparks}.</p>` : ''}`;
    }
    ctx.modal(html, 'almanac');
    const card = $('modalCard');
    card.scrollTop = 0;
    card.querySelectorAll('[data-al]').forEach((b) => {
      b.onclick = () => {
        const what = b.dataset.al;
        if (what === 'close') { sfx('tap'); ctx.closeModal(); } else if (what === 'crop') { sfx('page'); crop(b.dataset.arg); } else if (what === 'plant') { ctx.closeModal(); ctx.close(); ctx.plant(); } else if (what === 'bench') { ctx.closeModal(); ctx.bench(CROPS[id].parents.slice()); } else if (what === 'ask') {
          const p = A.askPru(st(), id);
          if (!p) { sfx('no'); return; }
          sfx('spark');
          ctx.haptic([10, 40, 20]);
          ctx.changed();
          crop(id);
        }
      };
    });
  }

  // ---------- Dot's book ----------
  function book(s) {
    const cooked = (m) => !!s.town.meals[m.id];
    const far = A.furtherKnown(s);
    const lists = { ideas: MEALS.filter((m) => !cooked(m) && A.cookable(s, m)), again: MEALS.filter(cooked) };
    for (const k of Object.keys(COURSES)) lists[k] = MEALS.filter((m) => m.course === k);
    const chip = (k, label, n) => `<button data-tw="course" data-arg="${k}" aria-pressed="${course === k}">${label} ${n}</button>`;
    const done = (k) => `${lists[k].filter(cooked).length}/${lists[k].length}`;
    const sorted = course === 'ideas' ? lists.ideas : lists[course].slice().sort((a, b) => T.canPot(s, b.pot) - T.canPot(s, a.pot));
    const rows = sorted.map((m) => {
      if (cooked(m)) return `<div class="tw-meal"><b>${esc(m.name)}</b><span>${m.pot.map((id) => esc(cropInfo(id).name)).join(' + ')} · ${money(T.platePrice(m.pot) * glow(s) * plateBonus(s))} a plate</span><em>${esc(m.review)}</em><button class="btn small ghost" data-tw="repeat" data-arg="${m.id}" ${T.canPot(s, m.pot) ? '' : 'disabled'}>Again</button></div>`;
      if (A.cookable(s, m)) return `<div class="tw-meal unknown"><b>? ? ?</b><span>${esc(m.hint)}</span></div>`;
      const need = m.pot.filter((id, i) => m.pot.indexOf(id) === i && !(A.known(s, id) || far.includes(id))).length;
      return `<div class="tw-meal unknown far"><b>? ? ?</b><span>Needs ${plural(need, 'crop')} you haven’t met yet.</span></div>`;
    }).join('');
    const empty = course === 'ideas' ? '<p class="muted">Nothing new to try with the crops you know. Find some more and Dot will have ideas.</p>' : '<p class="muted">Nothing cooked yet. Dot’s pretending not to mind.</p>';
    return `<h3>Dot’s book</h3>${progress(A.mealCount(s), MEALS.length, 'dishes')}
      <div class="fam-row al-row">${chip('ideas', 'Ideas', lists.ideas.length)}${chip('again', 'Cooked', lists.again.length)}${Object.entries(COURSES).map(([k, v]) => chip(k, v, done(k))).join('')}</div>${rows || empty}`;
  }

  // ---------- news: something turned up, or a page was filled ----------
  const STRAY_SAY = {
    nightcap: 'It wasn’t there at teatime.', gritmelon: 'It came in with the dust and stayed for the soil.', billabonglily: 'It followed the water, right up to the gate.',
    paddocktruffle: 'The kelpie sat down next to it and wouldn’t move.', gossipfern: 'It had been listening to three crops at once.', leftoverbean: 'Dot chipped it off the pan with a chisel.',
    dropgourd: 'It missed Merv by a metre. Merv says two.', oldreliable: 'Five hundred plants picked, and there it was at the end of the row, as if it had been waiting.',
  };
  function tellNews() {
    const s = st();
    const x = s.town.news[0];
    if (!x || ctx.quiet()) return;
    s.town.news.shift();
    if (x.k === 'stray' && CROPS[x.id]) {
      const c = CROPS[x.id];
      sfx('splice');
      ctx.haptic([10, 40, 10, 80, 40]);
      ctx.modal(`<p class="tw-new">A stray</p>${pic(x.id, 'big')}<h2>${esc(c.name)}</h2><p>${STRAY_SAY[x.id] || ''} ${esc(c.blurb)}</p>
        <p class="muted">Four seeds in the tin, and the shop will stock it now. Pru says it can be crossed with something. She won’t say what. ${STRAYS.filter((id) => s.town.found[id]).length} of ${STRAYS.length} strays found.</p>
        <div class="row"><button class="btn" id="alOk">Keep it</button><button class="btn ghost" id="alSee">In the almanac</button></div>`);
      $('alOk').onclick = ctx.closeModal;
      $('alSee').onclick = () => crop(x.id);
    } else if (x.k === 'crops' || x.k === 'meals') {
      sfx('build');
      const whole = x.k === 'crops' ? CROP_ORDER.length : MEALS.length;
      const say = x.n >= whole ? (x.k === 'crops' ? 'That’s every crop there is. Pru has closed the almanac, opened it again to check, and gone for a walk.' : 'That’s every dish in the book. Dot has started a second book. It’s blank. She’s looking at you.')
        : x.k === 'crops' ? 'Pru turned the page and read it out at the Galah. People clapped, some of them for the crops.' : 'Dot turned the page and pinned the old one over the grill, where it immediately got gravy on it.';
      ctx.modal(`<p class="tw-new">${x.k === 'crops' ? 'The almanac' : 'Dot’s book'}</p><h2>${x.n} ${x.k === 'crops' ? 'crops' : 'dishes'}</h2><p>${say}</p><p class="tw-perk">✦ ${A.PAGE_SPARKS} sparks and ${A.PAGE_GOODWILL} goodwill, with the town’s thanks.</p><div class="row"><button class="btn" id="alOk">Lovely</button></div>`);
      $('alOk').onclick = ctx.closeModal;
    }
    ctx.changed(); // after the card is up, so the next bit of news waits its turn
  }

  return {
    page, crop, book, tellNews, pic,
    key: () => [show, course],
    set(what, k) { if (what === 'alshow') show = k; else course = k; },
    // What the bench says about the crop that's going to change.
    benchLine(s, id) {
      const n = A.stillToFind(s, id);
      if (!n.all) return '';
      return `Pru reckons ${esc(CROPS[id].name)} has ${plural(n.all, 'new cross', 'new crosses')} left in it${n.now ? `, ${n.now === n.all ? (n.all === 1 ? 'with a crop you already know' : 'all with crops you already know') : `${n.now} with a crop you already know`}` : ', with something you haven’t met'}.`;
    },
    foundLine: (s) => `${HYBRIDS.filter((id) => s.town.found[id]).length} of ${HYBRIDS.length} crosses bred.`,
  };
}
