// Further out (v1.5): the map of the three places, the trip out and back, and everything on the screen
// while you're there: a bar along the bottom in place of the farm's, a tag over each bed, and one sheet
// with the beds, the next building and what there is to find. The rules are in areas.js and the places
// themselves in js/world/areas/. `ctx` is what it needs from main.js.
import { good } from './economy.js';
import { formatDuration } from './state.js';
import * as R from './areas.js';
import { bounty, glow, dollars } from './works.js';
import { FOLK, projectById } from './town.js';
import { cropPic } from './crop-art.js';
import { sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const RING = 2 * Math.PI * 17;
const PICS = Object.fromEntries(R.AREA_IDS.map((a) => [a, `art/areas/${a}.jpg`]));
const pic = (a) => (window.__glowAssets && window.__glowAssets[PICS[a]]) || PICS[a];
const CLUE_WHEN = [['night', 'Try after dark.'], ['grey', 'Try when it’s cloudy.'], ['dust', 'Try when there’s dust about.']];
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const lower = (x) => x.replace(/^(The|A) /, (m) => m.toLowerCase());

export function createAreasUI(ctx) {
  const { esc, toast, haptic, scene } = ctx;
  const st = () => ctx.state();
  const now = () => ctx.now();
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tab = 'beds'; // beds, build, look
  let one = -1; // the bed the sheet is about, or -1 for the lot
  let map = false; // the sheet is showing the map
  let going = false;
  let tags = [];
  let lastKey = '';

  const dot = (id) => `<i class="cdot" style="--c:${R.AREA_CROPS[id] ? R.AREA_CROPS[id].glow : '#e8d8b0'}"></i>`;
  const nm = (id) => esc(good(id).name);
  const face = (who) => `<span class="tw-face" style="--c:${FOLK[who].colour}" aria-hidden="true">${FOLK[who].name[0]}</span>`;
  const people = (A) => `<div class="fo-folk">${A.people.map((w) => `<span>${face(w)}<span><b>${esc(FOLK[w].name)}</b>${esc(FOLK[w].role)}</span></span>`).join('')}</div>`;
  const need = (label, have, want, isMoney) => {
    const ok = have >= want;
    const f = isMoney ? dollars : (n) => Math.floor(n).toLocaleString('en-AU');
    return `<span class="tw-need${ok ? ' ok' : ''}" style="--p:${Math.min(100, (have / Math.max(1, want)) * 100)}%"><span>${label}</span><b>${ok ? '✓ ' : `${f(Math.min(have, want))} / `}${f(want)}</b></span>`;
  };
  const cost = (s, x) => need('Cash', s.cash, R.cashFor(s, x), true) + Object.entries(x.goods).map(([id, n]) => need(`${dot(id)}${nm(id)}`, s.crate[id] || 0, n)).join('');
  const btn = (act, arg, label, on = true, cls = '') => `<button class="btn small ${cls}" data-fo="${act}" data-arg="${esc(String(arg))}" ${on ? '' : 'disabled'}>${label}</button>`;
  const here = () => scene.place();
  const beds = (n, A) => `${n} ${n === 1 ? A.bed.toLowerCase() : A.beds}`;
  // When a bed next has something to pick.
  const readyIn = (s, b, t) => (1 - R.bedGrowth(b, t)) * R.AREA_CROPS[b.crop].growH;

  // ---------- what's on the screen while you're out ----------
  const bar = document.createElement('nav');
  bar.className = 'hud-bottom panel away-bar';
  bar.hidden = true;
  bar.innerHTML = `
    <button class="act" data-aw="home"><svg class="ico" viewBox="0 0 24 24"><path d="M10 6l-6 6 6 6M4 12h16"/></svg><span>The farm</span></button>
    <button class="act" data-aw="pick"><svg class="ico" viewBox="0 0 24 24"><path d="M3 11h18l-2 9H5z"/><path d="M7 11l3-6M17 11l-3-6"/><path d="M9 14v3M12 14v3M15 14v3"/></svg><span>Pick all</span><b class="badge" id="awRipe" hidden>0</b></button>
    <button class="act" data-aw="beds"><svg class="ico" viewBox="0 0 24 24"><path d="M12 21v-9"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2.500-5-6-5 0 3 2.500 5 6 5z"/><path d="M7 21h10"/></svg><span id="awBeds">Beds</span></button>
    <button class="act" data-aw="build"><svg class="ico" viewBox="0 0 24 24"><path d="M14 4l6 6-3 3-6-6z"/><path d="M12.500 8.500L4 17v3h3l8.500-8.500"/></svg><span>Build</span><b class="badge badge-dot" id="awBuild" hidden></b></button>
    <button class="act" data-aw="look"><svg class="ico" viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/></svg><span>Look about</span><b class="badge badge-dot" id="awLook" hidden></b></button>`;
  document.body.appendChild(bar);
  bar.querySelectorAll('[data-aw]').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.aw;
      if (k === 'home') home();
      else if (k === 'pick') pickAll();
      else if (ctx.isOpen() && tab === k && one < 0 && !map) ctx.close();
      else open(k);
    };
  });
  const tagBox = document.createElement('div');
  tagBox.className = 'tags away-tags';
  document.body.appendChild(tagBox);
  const curtain = document.createElement('div');
  curtain.className = 'fo-curtain';
  curtain.hidden = true;
  curtain.setAttribute('role', 'status');
  document.body.appendChild(curtain);

  function makeTags() {
    const n = here() ? R.bedsOf(st(), here()).length : 0;
    while (tags.length > n) tags.pop().el.remove();
    while (tags.length < n) {
      const i = tags.length;
      const el = document.createElement('button');
      el.className = 'tag';
      el.innerHTML = `<svg viewBox="0 0 40 40" class="ring"><circle cx="20" cy="20" r="17" class="track"/><circle cx="20" cy="20" r="17" class="fill" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><span class="dot"></span><span class="txt"></span>`;
      el.onclick = (e) => { e.stopPropagation(); tapBed(i); };
      tagBox.appendChild(el);
      tags.push({ el, fill: el.querySelector('.fill'), txt: el.querySelector('.txt'), shown: null, tf: '' });
    }
  }
  // Once a second: the words on the tags, the badges on the bar and the key by the cameras.
  function tick() {
    const s = st();
    const t = now();
    const key = $('farBtn');
    const any = R.anyArea(s);
    if (key.hidden === any) key.hidden = !any;
    if (any) {
      const a = R.nextArea(s);
      const lots = R.AREA_IDS.some((x) => R.isOpen(s, x) && R.waiting(s, x, t) >= R.bedCount(s, x));
      $('farDue').hidden = !(lots || (a && !R.areaShort(s, R.AREAS[a])));
    }
    const id = here();
    if (id) {
      makeTags();
      const A = R.AREAS[id];
      R.bedsOf(s, id).forEach((b, i) => {
        const lots = R.lotsOn(b, t);
        const tg = tags[i];
        const h = readyIn(s, b, t);
        const cls = `tag${lots ? ' ripe' : ''}`;
        if (tg.el.className !== cls) tg.el.className = cls;
        tg.el.style.setProperty('--glow', R.AREA_CROPS[b.crop].glow);
        tg.fill.setAttribute('stroke-dashoffset', String(RING * (1 - (lots ? 1 : R.bedGrowth(b, t)))));
        const txt = lots >= R.KEEPS ? 'Full' : lots ? (lots > 1 ? `Ripe ×${lots}` : 'Ripe') : h < 1 ? `${Math.max(1, Math.round(h * 60))}m` : `${Math.round(h)}h`;
        if (tg.txt.textContent !== txt) { tg.txt.textContent = txt; tg.el.setAttribute('aria-label', `${A.bed} ${i + 1}, ${R.AREA_CROPS[b.crop].name}, ${lots ? 'ripe' : `ready in ${txt}`}`); }
      });
      const ripe = R.bedsOf(s, id).filter((b) => R.lotsOn(b, t)).length;
      $('awRipe').hidden = !ripe;
      $('awRipe').textContent = ripe;
      const B = R.nextBuild(s, id);
      $('awBuild').hidden = !(B && !R.areaShort(s, B));
      $('awLook').hidden = !R.toFind(s, t, id, ctx.hour()).length;
    }
    if (ctx.isOpen()) draw();
  }
  // Every frame while you're out: the tags follow their beds.
  function placeTags(hide) {
    const id = here();
    if (!id) return;
    tags.forEach((tg, i) => {
      const at = scene.project('bed', i);
      const show = at.on && !hide && !going && (!ctx.isOpen() || one === i);
      if (show !== tg.shown) { tg.shown = show; tg.el.style.opacity = show ? '1' : '0'; tg.el.style.pointerEvents = show ? 'auto' : 'none'; }
      if (!show) return;
      const tf = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%) scale(${Math.max(0.68, Math.min(1.05, 10 / at.d)).toFixed(2)})`;
      if (tf !== tg.tf) { tg.tf = tf; tg.el.style.transform = tf; }
    });
  }

  // ---------- getting there and back ----------
  function dressed() {
    const id = here();
    document.body.classList.toggle('away', !!id);
    bar.hidden = !id;
    if (id) $('awBeds').textContent = R.AREAS[id].beds[0].toUpperCase() + R.AREAS[id].beds.slice(1);
    makeTags();
    ctx.moved();
    tick();
  }
  async function trip(where, name, line, move) {
    if (going) return false;
    going = true;
    ctx.close();
    sfx('page');
    haptic(10);
    curtain.innerHTML = `${where ? `<i style="background-image:url(${pic(where)})"></i>` : ''}<div><b>${esc(name)}</b><span>${esc(line)}</span></div>`;
    curtain.hidden = false;
    void curtain.offsetWidth;
    curtain.classList.add('on');
    const from = performance.now();
    let ok = true;
    try {
      await wait(calm ? 30 : 360);
      ok = await move() !== false;
    } catch (e) {
      ok = false;
      console.error(e);
    }
    dressed();
    await wait(Math.max(calm ? 200 : 500, (where ? 1300 : 700) - (performance.now() - from)));
    curtain.classList.remove('on');
    going = false;
    setTimeout(() => { if (!going) curtain.hidden = true; }, calm ? 0 : 420);
    if (!ok) toast('The road’s out. Have another go in a minute.', 4200);
    return ok;
  }
  async function go(id, which) {
    if (!R.isOpen(st(), id)) { openMap(); return false; }
    if (here() !== id) {
      const A = R.AREAS[id];
      if (!await trip(id, A.name, A.where, () => scene.visit(id, st()))) return false;
    }
    if (which || ctx.flat()) open(which || 'beds');
    return true;
  }
  function home() {
    if (!here()) return Promise.resolve(true);
    return trip(null, 'Home again', 'The kettle can hear you coming.', () => { scene.leave(); });
  }

  // ---------- picking ----------
  function gather(id, list) {
    // list: [bed, crop, how many], in the order the eye would go round them.
    ctx.lively(900 + list.length * 90);
    list.forEach(([i, crop, n], k) => setTimeout(() => {
      if (here() !== id) return;
      scene.burstThere('bed', i, R.AREA_CROPS[crop].glow, 26);
      ctx.float('bed', i, `+${n} ${R.AREA_CROPS[crop].name}`, R.AREA_CROPS[crop].glow);
      sfx('pick');
      haptic(8);
    }, calm ? 0 : k * 90));
  }
  function pickAll() {
    const id = here();
    const s = st();
    const t = now();
    const list = [];
    R.bedsOf(s, id).forEach((b, i) => { const r = R.pickBed(s, t, id, i); if (r) list.push([i, r.crop, r.n]); });
    if (!list.length) {
      const h = R.nextLotH(s, id, t);
      sfx('no');
      toast(`Nothing’s ready. The next one’s about ${formatDuration(Math.max(1 / 60, h))} off.`);
      return;
    }
    gather(id, list);
    const sum = {};
    for (const [, c, n] of list) sum[c] = (sum[c] || 0) + n;
    toast(`${Object.entries(sum).map(([c, n]) => `${n.toLocaleString('en-AU')} ${R.AREA_CROPS[c].name}`).join(', ')} into the crate.`, 3600);
    changed();
  }
  // A ripe bed is picked with the tap; one still growing opens its sheet.
  function tapBed(i) {
    const id = here();
    const r = R.pickBed(st(), now(), id, i);
    if (r) { gather(id, [[i, r.crop, r.n]]); changed(); return; }
    haptic(8);
    openBed(i);
  }
  function openBed(i) {
    ctx.openSheet();
    map = false;
    one = i;
    scene.focusOn('bed', i);
    draw(true);
  }

  // ---------- secrets ----------
  function found(which) {
    const id = here();
    const r = R.findSecret(st(), now(), id, which, ctx.hour());
    if (!r) return;
    ctx.close();
    scene.focusOn('secret', which);
    ctx.pointing();
    haptic([12, 40, 12]);
    setTimeout(() => { sfx('spark'); scene.burstThere('secret', which, '#fff2b8', 46); }, 500);
    changed();
    const A = R.AREAS[id];
    const n = A.secrets.filter((x) => R.isFound(st(), id, x.id)).length;
    setTimeout(() => {
      ctx.modal(`<p class="tw-new">${n} of ${A.secrets.length} at ${esc(lower(A.short))}</p><h2>${esc(r.secret.name)}</h2><p>${esc(r.secret.text)}</p>
        <p class="tw-perk">+${R.SECRET_SPARKS} sparks, +${R.SECRET_GOODWILL} goodwill</p>
        ${r.crop ? `<p class="fo-new"><span class="al-pic" style="background-image:url(${cropPic(r.crop)});--c:${R.AREA_CROPS[r.crop].glow}"></span><span><b>${nm(r.crop)}</b>${esc(R.AREA_CROPS[r.crop].blurb)} It’ll grow here now.</span></p>` : ''}
        <div class="row"><button class="btn" id="foOk">${r.all ? 'And then' : 'Well, well'}</button></div>`, 'built');
      $('foOk').onclick = () => {
        ctx.closeModal();
        scene.unfocus();
        if (!r.all) return;
        sfx('build');
        ctx.modal(`<p class="tw-new">Everything found</p><h2>${esc(r.all.name)}</h2><p>${esc(r.all.text)}</p><p class="tw-perk">+${R.ALL_SPARKS} sparks, +${R.ALL_GOODWILL} goodwill</p><div class="row"><button class="btn" id="foOk">Lovely</button></div>`);
        $('foOk').onclick = ctx.closeModal;
      };
    }, ctx.flat() ? 0 : 1500);
  }

  // ---------- opening roads, putting things up ----------
  async function openRoad(id) {
    if (!R.openArea(st(), now(), id)) { sfx('no'); return; }
    changed();
    sfx('build');
    haptic([20, 60, 20, 60, 40]);
    if (!await go(id)) return;
    const A = R.AREAS[id];
    ctx.close();
    await wait(ctx.flat() ? 0 : 1600);
    ctx.modal(`<h2>${esc(A.name)}</h2><p>${esc(A.done)}</p>${people(A)}
      <p class="tw-perk">${R.START_BEDS} ${esc(A.beds)} to pick, already planted with ${nm(A.crops[0])}. They look after themselves, and each holds ${R.KEEPS} harvests until you come by.</p>
      <p class="muted">Have a look about, too. If something glints, tap it.</p>
      <div class="row"><button class="btn" id="foOk">Have a look round</button></div>`, 'built');
    $('foOk').onclick = ctx.closeModal;
  }
  function build(which) {
    const id = here();
    if (!R.buildThere(st(), now(), id, which)) { sfx('no'); return; }
    const B = R.buildOf(id, which);
    haptic([20, 60, 20, 60, 40]);
    ctx.close();
    changed();
    ctx.lively(3500);
    scene.focusOn('build', which);
    ctx.pointing();
    setTimeout(() => sfx('build'), 250);
    setTimeout(() => scene.burstThere('build', which, '#ffe0a0', 60), 1150);
    setTimeout(() => {
      ctx.modal(`<h2>${esc(B.name)}</h2><p>${esc(B.done)}</p><p class="tw-perk">${esc(B.perk)}</p><div class="row"><button class="btn" id="foOk">Lovely</button></div>`, 'built');
      $('foOk').onclick = () => { ctx.closeModal(); scene.unfocus(); };
    }, ctx.flat() ? 0 : 2700);
  }

  // ---------- the sheets ----------
  function open(which = 'beds') {
    sfx('tap');
    haptic(8);
    if (one >= 0) ctx.close();
    ctx.openSheet();
    map = false;
    one = -1;
    tab = which;
    draw(true);
  }
  function openMap() {
    sfx('page');
    haptic(8);
    ctx.openSheet();
    map = true;
    one = -1;
    draw(true);
  }
  function bedLine(s, b, t) {
    const lots = R.lotsOn(b, t);
    if (lots >= R.KEEPS) return 'Full. It’s stopped until somebody picks it';
    const next = `${lots ? 'the next' : 'ready'} in ${formatDuration(readyIn(s, b, t))}`;
    return lots ? `${lots} of ${R.KEEPS} waiting, ${next}` : next[0].toUpperCase() + next.slice(1);
  }
  // Every crop that will grow here, with the one growing marked.
  function choose(s, id, i) {
    const b = R.bedsOf(s, id)[i];
    return R.AREAS[id].crops.map((c) => {
      const C = R.AREA_CROPS[c];
      if (!R.canGrow(s, c)) return `<div class="fo-crop locked"><span class="al-pic unknown"></span><span><b>? ? ?</b><small>${C.from ? `Comes with ${esc(lower(R.buildOf(id, C.from).name))}` : 'Somebody knows about it. Look about.'}</small></span></div>`;
      const lot = R.lotSize(s, c, bounty(s));
      return `<button class="fo-crop${c === b.crop ? ' on' : ''}" data-fo="set" data-arg="${c}" aria-pressed="${c === b.crop}"><span class="al-pic" style="background-image:url(${cropPic(c)});--c:${C.glow}"></span><span><b>${nm(c)}</b><small>${lot.toLocaleString('en-AU')} every ${formatDuration(C.growH)} · about ${dollars(C.price * lot * glow(s))}</small></span></button>`;
    }).join('');
  }
  const DRAW = {
    map(s, t) {
      return `<p class="muted">There’s more country than there is farm. These places look after their own beds, and what you pick goes in the crate.</p>${R.AREA_IDS.map((id) => {
        const A = R.AREAS[id];
        const known = R.isOpen(s, id) || R.canReach(s, id);
        const art = `<span class="fo-pic${R.isOpen(s, id) ? '' : ' far'}" style="background-image:url(${pic(id)})"></span>`;
        if (!known) {
          const before = R.AREA_IDS[R.AREA_IDS.indexOf(id) - 1];
          const why = before && !R.isOpen(s, before) ? `after ${lower(R.AREAS[before].short)}` : `once the town has ${lower(projectById(A.needs).name)}`;
          return `<article class="fo-place shut">${art}<div><h3>Somewhere else</h3><p class="muted">${esc(A.where)} Nell will bring it up ${esc(why)}.</p></div></article>`;
        }
        if (!R.isOpen(s, id)) return `<article class="fo-place">${art}<div><h3>${esc(A.name)}</h3><p>${esc(A.text)}</p>${cost(s, A)}<div class="row">${btn('road', id, R.areaShort(s, A) ? 'Not yet' : 'Open the road', !R.areaShort(s, A))}</div></div></article>`;
        const ripe = R.bedsOf(s, id).filter((b) => R.lotsOn(b, t)).length;
        const up = A.builds.filter((b) => R.hasBuilt(s, id, b.id)).length;
        const got = A.secrets.filter((x) => R.isFound(s, id, x.id)).length;
        return `<article class="fo-place open">${art}<div><h3>${esc(A.name)}</h3><p class="fo-bits"><span>${beds(R.bedsOf(s, id).length, A)}${ripe ? `, <b>${ripe} ready</b>` : ''}</span><span>${up} of ${A.builds.length} built</span><span>${got} of ${A.secrets.length} found</span></p><div class="row">${here() === id ? '<span class="muted">You’re here</span>' : btn('go', id, 'Go there')}</div></div></article>`;
      }).join('')}`;
    },
    bed(s, t, id) {
      const b = R.bedsOf(s, id)[one];
      const lots = R.lotsOn(b, t);
      return `<p class="muted">${nm(b.crop)}. ${bedLine(s, b, t)}.</p>${lots ? `<div class="row">${btn('pickone', one, 'Pick it')}</div>` : ''}
        <h3>What grows here</h3>${choose(s, id, one)}<p class="muted">Changing it picks anything ripe first. Seeds are free out here; they were growing before we turned up.</p>`;
    },
    beds(s, t, id) {
      const list = R.bedsOf(s, id);
      const brings = R.AREAS[id].builds.find((b) => b.brings);
      return `<p class="muted">${R.hasBuilt(s, id, brings.id) ? `${esc(brings.name)} takes it all home, so there’s no need to pick. You can if you like it.` : `Each one holds ${R.KEEPS} harvests, then waits for you. Nothing goes off.`}</p>
        <div class="row">${btn('share', '', 'Let Nell share them out', true, 'ghost')}</div>
        <div class="fo-beds">${list.map((b, i) => `<button data-fo="bed" data-arg="${i}" style="--c:${R.AREA_CROPS[b.crop].glow}"><span class="al-pic" style="background-image:url(${cropPic(b.crop)});--c:${R.AREA_CROPS[b.crop].glow}"></span><span><b>${nm(b.crop)}</b><small>${bedLine(s, b, t)}</small></span></button>`).join('')}</div>`;
    },
    build(s, t, id) {
      const A = R.AREAS[id];
      const B = R.nextBuild(s, id);
      const up = A.builds.filter((b) => R.hasBuilt(s, id, b.id));
      const after = A.builds[up.length + 1];
      return `${B ? `<article class="tw-next"><p class="tw-new">${B.wonder ? 'The big one' : 'Next'}</p><h3>${esc(B.name)}</h3><p>${esc(B.text)}</p><p class="tw-perk">${esc(B.perk)}</p>${cost(s, B)}<div class="row">${btn('build', B.id, R.areaShort(s, B) ? 'Not yet' : 'Build it', !R.areaShort(s, B))}</div></article>` : '<p>That’s everything up. Sit down for a minute.</p>'}
        ${after ? `<p class="muted">After that: ${esc(lower(after.name))}.</p>` : ''}
        ${up.length ? `<h3>Already up</h3>${up.map((b) => `<div class="fo-up"><b>${esc(b.name)}</b><span>${esc(b.perk)}</span></div>`).join('')}` : ''}`;
    },
    look(s, t, id) {
      const A = R.AREAS[id];
      const about = R.toFind(s, t, id, ctx.hour());
      const rows = A.secrets.map((x) => {
        if (R.isFound(s, id, x.id)) return `<div class="fo-find got"><b>${esc(x.name)}</b><p>${esc(x.text)}</p></div>`;
        const is = about.includes(x.id);
        const w = CLUE_WHEN.find(([k]) => x.when[k]);
        return `<div class="fo-find"><b>? ? ?</b><p>${esc(x.clue)}</p>${is ? btn(ctx.flat() ? 'find' : 'point', x.id, ctx.flat() ? 'Go and look' : 'Point it out', true, 'ghost') : `<small>${w ? w[1] : 'Not yet. Keep at it here and it’ll turn up.'}</small>`}</div>`;
      });
      return `${people(A)}<p class="muted">${about.length ? 'Something’s about right now. Look for a glint and tap it, or have it pointed out.' : 'Nothing new to find this minute. None of it’s going anywhere.'}</p>
        <h3>Things people have mentioned · ${A.secrets.filter((x) => R.isFound(s, id, x.id)).length} of ${A.secrets.length}</h3>${rows.join('')}
        ${R.foundAll(s, id) ? `<div class="fo-find got all"><b>${esc(A.all.name)}</b><p>${esc(A.all.text)}</p></div>` : ''}`;
    },
  };
  function draw(force) {
    const s = st();
    const t = now();
    const id = here();
    if (!map && (!id || one >= R.bedsOf(s, id).length)) return;
    const what = map ? 'map' : one >= 0 ? 'bed' : tab;
    // Redrawn only when something on it has changed, so nothing moves from under a thumb.
    const body = DRAW[what](s, t, id);
    const key = `${what}|${one}|${id}|${body}`;
    if (!force && key === lastKey) return;
    lastKey = key;
    const el = $('sheet');
    const sig = `${what}${one}`;
    const y = el.dataset.fo === sig && !el.hidden ? el.scrollTop : 0;
    const A = id && R.AREAS[id];
    const title = map ? 'Further out' : one >= 0 ? `${A.bed} ${one + 1}` : A.name;
    const tabs = map || one >= 0 ? '' : `<div class="seg of-tabs">${[['beds', A.beds[0].toUpperCase() + A.beds.slice(1)], ['build', 'Build'], ['look', 'Look about']].map(([k, n]) => `<button data-fo="tab" data-arg="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>`;
    ctx.show(`<h2>${esc(title)}</h2>${tabs}<div class="of-body tw fo">${body}</div>`);
    el.dataset.fo = sig;
    el.scrollTop = y;
    el.querySelectorAll('[data-fo]').forEach((b) => { if (b !== el) b.onclick = () => tap(b.dataset.fo, b.dataset.arg); });
  }
  function changed() { ctx.save(); ctx.updateHUD(); if (ctx.isOpen()) draw(true); }

  function tap(what, arg) {
    const s = st();
    const id = here();
    if (what === 'tab') { sfx('tap'); tab = arg; draw(true); } else if (what === 'go') go(arg);
    else if (what === 'road') openRoad(arg);
    else if (what === 'build') build(arg);
    else if (what === 'find') found(arg);
    else if (what === 'bed') openBed(+arg);
    else if (what === 'pickone') {
      const r = R.pickBed(s, now(), id, +arg);
      if (r) { gather(id, [[+arg, r.crop, r.n]]); changed(); }
    } else if (what === 'point') {
      ctx.close();
      scene.focusOn('secret', arg);
      ctx.pointing();
      toast('There. Give it a tap.', 3200);
    } else if (what === 'share') {
      const n = R.nellsBeds(s, now(), id);
      sfx(n ? 'plant' : 'tap');
      toast(n ? `Nell changed ${n}, going by what the next building wants.` : 'Nell had a look and wouldn’t change a thing.', 3600);
      changed();
    } else if (what === 'set') {
      const got = R.setBed(s, now(), id, one, arg);
      if (!got) return;
      sfx('plant');
      haptic(10);
      if (got.n) gather(id, [[one, got.crop, got.n]]);
      toast(`${R.AREA_CROPS[arg].name} it is.`);
      changed();
    }
  }

  // A tap on the picture while you're out. Returns true if it was about something.
  function pick(hit) {
    if (!hit) return false;
    if (hit.kind === 'secret') found(hit.id);
    else if (hit.kind === 'bed') tapBed(hit.index);
    else if (hit.kind === 'build') { const B = R.buildOf(here(), hit.id); haptic(8); toast(`${B.name}. ${B.done}`, 4600); }
    return true;
  }

  // The test panel: the next road opened for nothing.
  function hurry() {
    const s = st();
    const id = R.AREA_IDS.find((a) => !R.isOpen(s, a));
    if (!id) { toast('They’re all open.'); return; }
    s.town.built[R.AREAS[id].needs] = s.town.built[R.AREAS[id].needs] || now();
    s.cash = Math.max(s.cash, R.cashFor(s, R.AREAS[id]));
    for (const [g, n] of Object.entries(R.AREAS[id].goods)) s.crate[g] = Math.max(s.crate[g] || 0, n);
    openRoad(id);
  }

  $('farBtn').onclick = () => { if (ctx.isOpen()) ctx.close(); else openMap(); };
  return { tick, placeTags, openMap, go, home, pick, hurry, away: () => !!here() || going };
}
