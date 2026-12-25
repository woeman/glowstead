// Lesson: who do you call? (WUCB105 week 10, regulators).
// Nell is treasurer of the growers' co-op, with money to look after and a worrying pile of mail. The bank,
// the adviser and Trevor are made up, and so are their figures, which are worked out below (tested in
// tests/watchdogs.test.mjs). What each regulator does was checked against its own site. Shell: js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, reduced, choices, wireChoices, press } from './lesson.js';
import { seg, wireSeg, slide, slider, read, meters, say, bars, setBar, compare } from './lesson-bits.js';

const C = 'art/concept/';
const E = 'art/tutorials/credit/';

// ---------- the story's made-up numbers ----------
export const BANK = { loans: 100, deposits: 90, capital: 10 }; // $ million
export const LIMIT = 250000; // the Financial Claims Scheme, per account holder per licensed bank (APRA)
export const COOP = 400000; // what the co-op has to look after, for six months
export const ADVICE = { amount: 20000, years: 10, gross: 0.06, plain: 0.005, fancy: 0.02, commission: 900 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f10-notes';

// ---------- the maths ----------
// When some loans go bad, the owners' capital takes the loss first. Depositors only lose once it's gone.
export function losses(share, bank = BANK) {
  const bad = bank.loans * share;
  return { bad, capital: Math.max(0, bank.capital - bad), short: Math.max(0, bad - bank.capital) };
}
// How much of a deposit is protected when it's split evenly over a number of separate licences.
export function covered(amount, licences) {
  const safe = Math.min(amount, LIMIT * licences);
  return { safe, over: amount - safe };
}
export const grown = (fee, A = ADVICE) => A.amount * (1 + A.gross - fee) ** A.years;

export function parking() {
  const half = (r) => (COOP * r) / 2;
  return {
    one: { rate: 0.045, interest: half(0.045), ...covered(COOP, 1) },
    two: { rate: 0.042, interest: half(0.042), ...covered(COOP, 2) },
    same: { rate: 0.044, interest: half(0.044), ...covered(COOP, 1) },
    trevor: { rate: 0.14, interest: half(0.14), safe: 0, over: COOP },
  };
}

// ---------- pictures ----------
const PICS = {
  intro: { src: `${E}letters.webp`, kind: 'print', alt: 'An engraving of a tray stacked with tied letters beside a fountain pen.', cap: 'Three of these are trouble.' },
  buffer: { src: `${E}wheat-silo.webp`, kind: 'print', alt: 'An engraving of tall grain silos behind a paddock of wheat.', cap: 'Something put by for a bad year.' },
  peaks: { src: 'art/boot/homestead.jpg', kind: 'paint', alt: 'The farmhouse and windmill at golden hour with red ranges behind.' },
  cover: { src: `${E}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into envelopes.', cap: 'Not all in the one envelope.' },
  council: { src: `${E}across-the-desk.webp`, kind: 'print', alt: 'An engraving of people around a table passing a paper across.', cap: 'Four chairs, one table.' },
  conduct: { src: `${E}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Read the small bit.' },
  scam: { src: `${E}the-tab.webp`, kind: 'print', alt: 'An engraving of a smiling man beside a counter bell and a thick clipboard.', cap: '“Call me Trevor.”' },
  sort: { src: `${E}checklist.webp`, kind: 'print', alt: 'An engraving of a cross little gavel ticking off a long list.', cap: 'Order, please.' },
  choose: { src: `${C}buildings-12.jpg`, kind: 'paint', alt: 'A red timber barn in the late afternoon.' },
  quiz: { src: `${E}credit-files.webp`, kind: 'print', alt: 'An engraving of a person walking through a maze.', cap: 'Three quick ones.' },
  done: { src: `${C}dream-2.jpg`, kind: 'paint', alt: 'A tidy iron shed glowing at golden hour, with gardens all around it.' },
};

// The red kelpie on patrol along the progress bar.
const DOG = `<svg class="ct-harv" viewBox="0 0 110 72" aria-hidden="true">
  <path d="M24 34C10 30 6 18 9 9" stroke="#8a3a1a" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M22 28h44l12-12 4-13 9 11 12 5 1 8-15 6-9 15H30c-8 0-12-12-8-20z" fill="#b5532a" stroke="#4a1c0a" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M30 44l-5 24M42 46l3 22M66 46l-3 22M76 44l5 24" stroke="#a04622" stroke-width="7" stroke-linecap="round"/>
  <circle cx="90" cy="18" r="2.2" fill="#1a0c04"/><circle cx="103" cy="21" r="2.4" fill="#1a0c04"/>
  <path class="trim" d="M72 30l12 6" stroke="#b6ff6a" stroke-width="4" stroke-linecap="round"/></svg>`;

const m$ = (x) => `$${x.toFixed(1).replace('.0', '')}m`;

// ---------- the hands-on panels ----------
function bufferBox() {
  return `<div class="ct-widget wd-buffer">${slide('bad', 'Loans that are never repaid', { min: 0, max: 20, step: 1, value: 3 })}
    ${bars([['cap', 'Owners’ money'], ['dep', 'Depositors’ money']])}${say()}</div>`;
}

const PEAKS = {
  apra: { name: 'APRA', full: 'Australian Prudential Regulation Authority', q: '“Is it safe?”', t: 'Watches banks, insurers and most super funds. Makes them hold enough capital, lend sensibly and be able to keep their promises. This is called <b>prudential</b> regulation.' },
  asic: { name: 'ASIC', full: 'Australian Securities and Investments Commission', q: '“Is it fair?”', t: 'Watches companies, markets, advisers and lenders. Goes after misleading ads, bad advice and dodgy dealing, and can take firms to court. This is called <b>conduct</b> regulation.' },
};
function peaksBox() {
  return `<div class="ct-widget wd-peaks"><p class="ct-small">Try it: tap a peak.</p>
    <div class="wd-hills"><svg class="lx-svg" viewBox="0 0 340 130" aria-hidden="true"><path d="M0 130L95 22L150 82L245 14L340 130z" fill="#6e2f1c"/><path data-hill="apra" d="M0 130L95 22L170 130z" fill="#a8502e"/><path data-hill="asic" d="M140 130L245 14L340 130z" fill="#c9672f"/></svg>
      ${Object.entries(PEAKS).map(([id, p]) => `<button data-id="${id}" aria-pressed="false"><b>${p.name}</b>${p.q}</button>`).join('')}</div>${say('Two regulators, two questions.')}</div>`;
}

function coverBox() {
  return `<div class="ct-widget wd-cover">${slide('amt', 'Savings', { min: 50000, max: 600000, step: 25000, value: 400000 })}
    ${seg('n', 'How it is held', [['1', 'One bank'], ['2', 'Two banks'], ['same', 'Two names, one licence']], 0)}
    <div class="wd-pile"><div class="safe"></div></div>${meters([['Protected', 'safe'], ['Not protected', 'over']])}${say()}</div>`;
}

const SEATS = [
  { id: 'rba', name: 'RBA', in: true, t: '<b>Reserve Bank of Australia.</b> Sets the cash rate, runs the backbone of the payments system, prints the banknotes, and keeps an eye on the stability of the whole system.' },
  { id: 'apra', name: 'APRA', in: true, t: '<b>Safety.</b> Banks, insurers and super funds, one institution at a time.' },
  { id: 'asic', name: 'ASIC', in: true, t: '<b>Fairness.</b> How firms and markets treat people.' },
  { id: 'tsy', name: 'Treasury', in: true, t: '<b>The government’s advisers.</b> Treasury advises on the laws the others work under.' },
  { id: 'accc', name: 'ACCC', in: false, t: '<b>Not on the council.</b> The Australian Competition and Consumer Commission looks after competition across the whole economy, banks included. If two banks secretly agreed on a price, this is who’d come knocking.' },
];
function councilBox() {
  return `<div class="ct-widget wd-seats"><p class="ct-small">Try it: who sits where?</p><div class="lx-tiles seats">${SEATS.map((s) => `<button data-id="${s.id}" aria-pressed="false"${s.in ? '' : ' class="out"'}>${s.name}</button>`).join('')}</div>${say('Four at the table, one down the hall.')}</div>`;
}

function adviceBox() {
  return `<div class="ct-widget wd-advice">${seg('v', 'What you see', [['said', 'What he says'], ['print', 'What the small print says']], 0)}
    <div class="wd-two"><div><span>Plain Fund</span><b data-read="plain"></b></div><div class="hot"><span>Prestige Fund</span><b data-read="fancy"></b></div></div>${say()}</div>`;
}

// Trevor's call. The marked bits are the warning signs.
const CALL = [
  ['G’day Nell! Trevor here, from Bellwether Premium Opportunities.'],
  ['You don’t know me, but I picked you out specially.', 'He called out of the blue. Real advisers rarely ring strangers.'],
  ['I can get you 14% a year, guaranteed.', 'Nobody can guarantee a return like that.'],
  ['There’s no risk at all.', 'High return with no risk doesn’t exist. See “What should Nell plant?”'],
  ['It’s only open until five o’clock today.', 'The rush is there to stop you checking.'],
  ['Just pop the money into my cousin’s account.', 'Money for a real investment doesn’t go to a stranger’s personal account.'],
  ['How’s the weather out there?'],
];
const SIGNS = CALL.filter((c) => c[1]).length;
function scamBox() {
  return `<div class="ct-widget wd-call"><p class="ct-small">Try it: tap every line that smells wrong. There are ${SIGNS}.</p>
    <div class="wd-lines">${CALL.map((c, i) => `<button data-i="${i}" aria-pressed="false">${c[0]}</button>`).join('')}</div>
    <p class="wd-found"><b data-read="n">0</b> of ${SIGNS} found</p>${say('Trevor is very friendly.')}</div>`;
}

export const MAIL = [
  { t: 'The Paddock Bank has made a lot of risky loans and has very little of its own money left.', a: 'APRA', x: 'That’s about safety: is the bank strong enough?' },
  { t: 'An adviser has been telling all his clients that a risky product is “as safe as a bank”.', a: 'ASIC', x: 'That’s misleading conduct, and there’s a pattern of it.' },
  { t: 'The bank charged Jan $90 by mistake. She complained to the bank, and it said no.', a: 'AFCA', x: 'One customer, one unfair fee, and she’s already tried the bank. AFCA is free.' },
  { t: 'Two banks have secretly agreed to charge the same for home loans.', a: 'ACCC', x: 'Fixing prices with a rival is about competition.' },
  { t: 'Kev says the cash rate is too high and wants to tell somebody.', a: 'RBA', x: 'The Reserve Bank sets it. It will not be changing it for Kev.' },
  { t: 'An insurer might not have enough put by to pay out after a big flood.', a: 'APRA', x: 'Insurers have to keep their promises too, so APRA watches them.' },
];
const DESKS = ['APRA', 'ASIC', 'RBA', 'ACCC', 'AFCA'];
function sortBox() {
  return `<div class="ct-widget wd-sort"><div class="wd-letter"><small data-read="k"></small><p data-read="t" aria-live="polite"></p></div>
    <div class="wd-desks" role="group" aria-label="Send it to">${DESKS.map((d) => `<button data-d="${d}">${d}</button>`).join('')}</div>
    ${say()}<button class="btn small" data-go hidden>Next letter</button></div>`;
}

const PICKS = [
  { id: 'one', name: 'All in one bank', sub: '4.5% a year', img: `${E}till.webp` },
  { id: 'two', name: 'Half in each of two separate banks', sub: '4.2% a year', img: `${E}scales.webp` },
  { id: 'same', name: 'Half each in two brands of one bank', sub: '4.4% a year', img: `${E}ledger-talk.webp` },
  { id: 'trevor', name: 'Trevor', sub: '14% a year, guaranteed by Trevor', img: `${E}the-tab.webp` },
];
const VERDICT = {
  one: (F) => `Simple, and the best honest rate. But the guarantee stops at ${money(LIMIT)}, so ${money(F.one.over)} is riding on this one bank staying healthy. APRA works hard to see that it does. For growers’ wages, though, why wonder?`,
  two: (F) => `Every dollar is inside the guarantee, for ${money(F.one.interest - F.two.interest)} less interest over six months. For money that has to be there on payday, that’s cheap peace of mind.`,
  same: (F) => `It looks spread out, but it isn’t. The limit is for each <b>licence</b>, not each name over the door, so both halves share one ${money(LIMIT)}. APRA’s website lists who holds a licence and which names they use.`,
  trevor: () => 'He’s charming, he’s fast, and he isn’t licensed. The 14% exists only in the brochure. If the money goes, no guarantee covers it, and getting it back is very unlikely.',
};

export const QUIZ = [
  {
    q: 'Jan has $180,000 in a savings account and $120,000 in a term deposit, both in her name at the same bank. If the bank failed and the Financial Claims Scheme was switched on, how much would be protected?',
    o: ['$180,000', '$300,000', '$250,000', '$500,000'],
    a: 2,
    x: 'The accounts are added together: $300,000. The limit is $250,000 for each account holder at each licensed bank, so $50,000 is over it.',
  },
  {
    q: 'A bank has $200 million in loans and $16 million of its owners’ capital. If 5% of the loans are never repaid, what happens?',
    o: ['Capital absorbs the $10 million loss, and $6 million is left', 'Depositors lose $10 million', 'The bank has run out of capital', 'The RBA pays for the loss'],
    a: 0,
    x: '5% of $200 million is $10 million. The owners’ money takes the hit first, so $6 million is left and depositors lose nothing. That’s why APRA cares about capital.',
  },
  {
    q: 'Merv’s bank charged him a fee it had promised not to. He made a formal complaint, and the bank refused to fix it. Who should he take it to next?',
    o: ['The RBA', 'APRA', 'Treasury', 'AFCA'],
    a: 3,
    x: 'AFCA sorts out disputes between customers and financial firms, for free. ASIC would like to hear about bad conduct too, but it doesn’t usually settle one person’s complaint.',
  },
];

function cards() {
  const A = ADVICE;
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 10 · Regulators', title: 'Who do you call?',
      body: `<p class="ct-lede">The growers’ co-op has made Nell its treasurer. She missed the meeting, which is how treasurers are chosen. It comes with ${money(COOP)} of harvest money to look after, and a tray of mail.</p>
        ${readout([['The bank', 'has made some risky loans', 'hot'], ['An adviser', 'has a “special” product', 'hot'], ['A man called Trevor', 'has rung twice', 'hot'], ['The co-op’s money', money(COOP)]])}
        <p>Finance runs on trust. You can’t see inside a bank, and you can’t taste an investment before you buy it. So Australia pays some people to look for you. The trick is knowing <b>which one does what</b>.</p>
        <p class="quip">The kelpie has been made assistant treasurer. She has already bitten the cheque book.</p>`,
    },
    {
      id: 'buffer', pic: 'buffer', kicker: 'Why watch a bank?', title: 'Whose money goes first?',
      body: `<p>Here’s a small bank. It has lent out ${m$(BANK.loans)}. Of that, ${m$(BANK.deposits)} came from people’s deposits and ${m$(BANK.capital)} from its owners. The owners’ part is called <b>capital</b>.</p>
        ${bufferBox()}
        <p>Capital is a cushion. When loans go bad, the owners lose first. The thicker the cushion, the safer the depositors.</p>
        <p class="ct-tip"><b>Owners like a thin cushion,</b> because it makes profits look bigger. That’s why somebody else has to set the minimum.</p>`,
    },
    {
      id: 'peaks', pic: 'peaks', kicker: 'Twin peaks', title: 'One for safe, one for fair',
      body: `<p>A bank can be rock solid and still treat people badly. Or lovely to everyone and about to go broke. Those are different problems, so since 1998 Australia has had two main regulators. It’s called the <b>twin peaks</b> model.</p>
        ${peaksBox()}
        <p class="ct-tip"><b>Stuck on which is which?</b> Ask whether the trouble is “they might run out of money” (APRA) or “they did the wrong thing by someone” (ASIC).</p>`,
    },
    {
      id: 'cover', pic: 'cover', kicker: 'The guarantee', title: 'If a bank did fail',
      body: `<p>The <b>Financial Claims Scheme</b> protects deposits up to <b>${money(LIMIT)}</b> for each account holder, at each licensed bank, building society or credit union. The government switches it on if one fails, and it aims to pay people within seven days.</p>
        ${coverBox()}
        <p>Shares, managed funds and crypto aren’t deposits, so it doesn’t cover them, even if you bought them through your bank.</p>
        <p class="ct-small">A licensed deposit-taker is called an ADI: an authorised deposit-taking institution.</p>`,
    },
    {
      id: 'council', pic: 'council', kicker: 'The big picture', title: 'Who watches the lot?',
      body: `<p>Trouble spreads. One shaky bank can frighten people out of the healthy ones. So four agencies meet to compare notes, as the <b>Council of Financial Regulators</b>.</p>
        ${councilBox()}
        <p>A common mix-up: APRA doesn’t set the cash rate, and the RBA doesn’t handle complaints about your bank.</p>`,
    },
    {
      id: 'conduct', pic: 'conduct', kicker: 'Conduct', title: 'What’s in it for him?',
      body: `<p>An adviser suggests the co-op put ${money(A.amount)} into the Prestige Fund for ${A.years} years. Nell asks about the Plain Fund. He pulls a face.</p>
        ${adviceBox()}
        <p>When a seller is paid more to push one product, the advice bends. The banking <b>Royal Commission</b> of 2017 to 2019 found plenty of that, along with fees charged for no service, some of them to customers who had died. The rules got tougher afterwards.</p>
        <p class="ct-tip"><b>Two questions for any adviser:</b> are you licensed, and how are you paid? ASIC’s Moneysmart site has a register you can check.</p>`,
    },
    {
      id: 'scam', pic: 'scam', kicker: 'Scams', title: 'Trevor rings back',
      body: `<p>Regulators can only catch so many. The best watchdog in the house is you.</p>
        ${scamBox()}
        <p><b>If you’ve already paid someone like Trevor,</b> ring your bank straight away. Then report it to Scamwatch, so the next person gets a warning.</p>`,
    },
    {
      id: 'sort', pic: 'sort', kicker: 'Sort the mail', title: 'Six letters, five desks',
      body: `<p>One more desk to know: <b>AFCA</b>, the Australian Financial Complaints Authority. It isn’t a regulator. It settles disputes between customers and financial firms, for free. Complain to the firm first, in writing. If that fails, go to AFCA.</p>
        ${sortBox()}`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Where should the co-op’s money sit?', choose: true,
      body: `<p>${money(COOP)}, needed in <b>six months</b> to pay the growers. Pick one.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, kick, later } = ctx;
  return {
    buffer() {
      const box = $('.wd-buffer');
      const input = slider(box, 'bad');
      const show = () => {
        const L = losses(Number(input.value) / 100);
        read(box, 'bad', `${input.value}%`);
        setBar(box, 'cap', L.capital / BANK.loans * 4, m$(L.capital));
        setBar(box, 'dep', (BANK.deposits - L.short) / BANK.deposits, m$(BANK.deposits - L.short), L.short ? 'bad' : '');
        read(box, 'say', !L.bad ? 'Everyone pays. Nothing to see here.' : L.short ? `The cushion is gone, and depositors are ${m$(L.short)} short. This is what APRA exists to prevent.`
          : L.capital ? `${m$(L.bad)} lost. The owners wear all of it. Depositors don’t feel a thing.` : `${m$(L.bad)} lost. The cushion is exactly used up. One more and depositors start losing.`);
      };
      input.oninput = show;
      show();
    },

    peaks() {
      const box = $('.wd-peaks');
      const btns = [...box.querySelectorAll('[data-id]')];
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          const p = PEAKS[b.dataset.id];
          box.querySelectorAll('[data-hill]').forEach((h) => h.classList.toggle('on', h.dataset.hill === b.dataset.id));
          read(box, 'say', `<b>${p.full}.</b> ${p.t}`);
        };
      });
    },

    cover() {
      const box = $('.wd-cover');
      const input = slider(box, 'amt');
      let how = '1';
      const show = () => {
        const amt = Number(input.value);
        const c = covered(amt, how === '2' ? 2 : 1);
        read(box, 'amt', money(amt));
        read(box, 'safe', money(c.safe)); read(box, 'over', money(c.over), c.over ? 'neg' : '');
        box.querySelector('.safe').style.transform = `scaleX(${c.safe / amt})`;
        read(box, 'say', how === 'same' ? 'Some banks trade under more than one name. If they share a licence, they share one limit.'
          : c.over ? `Anything over ${money(LIMIT)} at one bank isn’t guaranteed.` : 'All of it is inside the guarantee.');
      };
      input.oninput = show;
      wireSeg(box, 'n', (v) => { how = v; show(); });
      show();
    },

    council() {
      const box = $('.wd-seats');
      const btns = [...box.querySelectorAll('[data-id]')];
      btns.forEach((b) => { b.onclick = () => { press(btns, b); read(box, 'say', SEATS.find((s) => s.id === b.dataset.id).t); }; });
    },

    conduct() {
      const box = $('.wd-advice');
      const A = ADVICE;
      const show = (v) => {
        const p = v === 'print';
        read(box, 'plain', p ? `${pct(A.plain)} fee a year` : '“Bit dull”');
        read(box, 'fancy', p ? `${pct(A.fancy)} fee a year` : '“Exclusive!”');
        read(box, 'say', p ? `Both earn ${pct(A.gross)} before fees. After ${A.years} years, Plain leaves <b>${money(grown(A.plain))}</b> and Prestige leaves <b>${money(grown(A.fancy))}</b>. The adviser gets a ${money(A.commission)} commission on Prestige, and nothing on Plain.`
          : '“Between you and me, Prestige is where the smart money goes.”');
      };
      wireSeg(box, 'v', show);
      show('said');
    },

    scam() {
      const box = $('.wd-call');
      let n = 0;
      box.querySelectorAll('[data-i]').forEach((b) => {
        b.onclick = () => {
          const why = CALL[Number(b.dataset.i)][1];
          if (!why) { kick(b, 'no'); read(box, 'say', 'Nothing wrong with that line on its own. Keep looking.'); return; }
          if (!b.classList.contains('caught')) { b.classList.add('caught'); b.setAttribute('aria-pressed', 'true'); n++; read(box, 'n', String(n)); }
          read(box, 'say', n === SIGNS ? `${why} <b>That’s all ${SIGNS}. Hang up.</b>` : why);
        };
      });
    },

    sort() {
      const box = $('.wd-sort');
      const go = box.querySelector('[data-go]');
      const desks = [...box.querySelectorAll('[data-d]')];
      let k = 0;
      let right = 0;
      const letter = () => {
        read(box, 'k', `Letter ${k + 1} of ${MAIL.length}`);
        read(box, 't', MAIL[k].t);
        read(box, 'say', 'Which desk?');
        desks.forEach((d) => { d.disabled = false; d.className = ''; });
        go.hidden = true;
      };
      desks.forEach((d) => {
        d.onclick = () => {
          const M = MAIL[k];
          const ok = d.dataset.d === M.a;
          if (ok) right++;
          desks.forEach((x) => { x.disabled = true; if (x.dataset.d === M.a) x.classList.add('right'); });
          if (!ok) d.classList.add('wrong');
          kick(d, ok ? 'yes' : 'no');
          const last = k === MAIL.length - 1;
          read(box, 'say', `<b>${ok ? 'Yes' : 'Not quite'}, ${M.a}.</b> ${M.x}${last ? ` <b>${right} of ${MAIL.length} on the right desk.</b>` : ''}`);
          go.textContent = last ? 'Sort them again' : 'Next letter';
          go.hidden = false;
          // The button appears below the answer, so make sure it can be seen.
          later(() => { if (go.isConnected) go.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }, 60);
        };
      });
      go.onclick = () => { k++; if (k === MAIL.length) { k = 0; right = 0; } letter(); };
      letter();
    },

    choose() {
      const F = parking();
      wireChoices(ctx, (id) => `<p>${VERDICT[id](F)}</p><h3>Six months, side by side</h3>
        ${compare(['Choice', 'Interest', 'Protected', 'Not protected'], PICKS.map((k) => ({ id: k.id, cells: [k.name, k.id === 'trevor' ? `${money(F.trevor.interest)}, he says` : money(F[k.id].interest), money(F[k.id].safe), money(F[k.id].over)], bad: F[k.id].over ? [3] : [] })), id)}
        <p class="muted">Made-up rates. A bank failure in Australia is rare, and the regulators mean to keep it that way.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(), pics: PICS, wire, rider: DOG, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'The growers are paid on time, the adviser finds another town, and Trevor is on hold with the kelpie. On your own farm, the storm cover in Deals is a promise too, and promises like that are what APRA checks.',
      url: MARGIN_URL, link: 'Open week 10 in Margin',
    },
  }, api);
}
