// Lesson: paying for a harvester (WUCB105 week 9, consumer credit).
// A short run of cards: Nell needs a $6,000 harvester and has four ways to pay. Every figure on
// the cards is worked out below from the made-up terms, so changing a term changes every card.
// The maths functions are pure (tested in tests/credit.test.mjs); the cards need a page.
import { XP_RIGHT, GRANT_RIGHT } from './state.js';

// ---------- the story's made-up numbers ----------
export const PRICE = 6000; // the new harvester
export const START_CASH = 1000; // in the tin today
export const HARVEST = 3000; // paid every third month
export const COSTS = 500; // the farm's running costs, every month
export const CONTRACTOR = 150; // hiring a harvest contractor while she saves
export const DEALER = { setup: 100, monthly: 5, freeMonths: 12, after: 0.24, slowPay: 300 };
export const LENDERS = [
  { id: 'dust', name: 'Dustbowl Finance', rate: 0.075, setup: 300, monthly: 10 },
  { id: 'coop', name: 'Co-op Bank', rate: 0.085, setup: 100, monthly: 0 },
];
export const TERM = 24; // months, for both personal loans
export const CARD = { rate: 0.2, minPct: 0.03, minFloor: 30, steady: 280 };
export const LATE_FEE = 20;
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-fcc-notes';

// ---------- the maths ----------
const cents = (x) => Math.round(x * 100) / 100;

// The standard loan repayment (amortisation) formula: L × r / (1 − (1 + r)^−n), r a month.
export function repayment(L, annualRate, n) {
  const r = annualRate / 12;
  return r ? (L * r) / (1 - Math.pow(1 + r, -n)) : L / n;
}

// The comparison rate: the yearly rate (charged monthly) at which everything Nell pays back,
// fees included, is worth exactly the cash she actually gets. Found by halving the gap.
export function comparisonRate(L, upfrontFees, monthlyOut, n) {
  const net = L - upfrontFees;
  let lo = 0;
  let hi = 0.2; // a month
  for (let k = 0; k < 100; k++) {
    const m = (lo + hi) / 2;
    const pv = (monthlyOut * (1 - Math.pow(1 + m, -n))) / m;
    if (pv > net) lo = m; else hi = m;
  }
  return ((lo + hi) / 2) * 12;
}

export function personalLoan(Ld) {
  const pay = cents(repayment(PRICE, Ld.rate, TERM));
  const fees = Ld.setup + Ld.monthly * TERM;
  const interest = cents(pay * TERM - PRICE);
  return {
    ...Ld, pay, fees, interest, monthlyOut: pay + Ld.monthly,
    total: cents(pay * TERM + fees), extra: cents(interest + fees),
    comparison: comparisonRate(PRICE, Ld.setup, pay + Ld.monthly, TERM),
  };
}

// Paying a card off month by month: interest is added on what's owing, then the payment comes off.
export function cardPayoff(balance, { rate, minPct = 0, minFloor = 0, fixed = 0 }) {
  let months = 0;
  let interest = 0;
  while (balance > 0.005 && months < 1200) {
    const i = cents(balance * rate / 12);
    balance = cents(balance + i);
    interest += i;
    const pay = Math.min(balance, fixed || Math.max(cents(minPct * balance), minFloor));
    balance = cents(balance - pay);
    months++;
  }
  return { months, interest: cents(interest) };
}

// The dealer's 0% deal, paying the same amount each month: free for 12 months, then 24% a year
// (2% a month) on whatever is left, plus the set-up fee and the account fee while anything is owed.
export function dealerPayoff(monthly) {
  let balance = PRICE;
  let months = 0;
  let interest = 0;
  while (balance > 0.005 && months < 600) {
    if (months >= DEALER.freeMonths) {
      const i = cents(balance * DEALER.after / 12);
      balance = cents(balance + i);
      interest += i;
    }
    balance = cents(balance - Math.min(balance, monthly));
    months++;
  }
  const fees = DEALER.setup + DEALER.monthly * months;
  const left = Math.max(0, PRICE - monthly * DEALER.freeMonths);
  return { months, interest: cents(interest), fees, extra: cents(interest + fees), left };
}

// Nell's cash at the end of each month for a year, with harvests every third month.
export function cashYear(repay) {
  const out = [];
  let c = START_CASH;
  for (let m = 1; m <= 12; m++) {
    c = cents(c + (m % 3 === 0 ? HARVEST : 0) - COSTS - repay);
    out.push(c);
  }
  return out;
}

export function figures() {
  const loans = LENDERS.map(personalLoan);
  const coop = loans.find((l) => l.id === 'coop');
  const dust = loans.find((l) => l.id === 'dust');
  const onTime = dealerPayoff(PRICE / DEALER.freeMonths);
  const slow = dealerPayoff(DEALER.slowPay);
  const cardMin = cardPayoff(PRICE, CARD);
  const cardSteady = cardPayoff(PRICE, { rate: CARD.rate, fixed: CARD.steady });
  const spare = (HARVEST * 4 - COSTS * 12) / 12; // a month, on average
  const saveMonths = Math.ceil(PRICE / spare);
  const saveCost = CONTRACTOR * Math.ceil(saveMonths / 3);
  const year = cashYear(coop.pay);
  return { loans, coop, dust, onTime, slow, cardMin, cardSteady, spare, saveMonths, saveCost, year };
}

// ---------- the cards ----------
const money = (x, keepCents) => {
  const v = keepCents ? Math.abs(x).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(Math.abs(x)).toLocaleString('en-AU');
  return `${x < 0 ? '−' : ''}$${v}`;
};
const pct = (x, d = 1) => `${(x * 100).toFixed(d).replace(/\.0$/, '')}%`;
const years = (m) => (m % 12 === 0 ? `${m / 12} years` : `about ${Math.round(m / 12)} years`);

const ART = 'art/tutorials/credit/';
// Pictures: 'paint' is Glowstead's own painted style; 'print' is an engraving from Will's paper
// The Cedent, shown as a clipping. A slot names a picture still to come from ChatGPT; until it
// arrives the fallback shows (docs/credit-tutorial-art.md has the prompts).
const PICS = {
  intro: { slot: 'nell-old-harvester.webp', src: 'art/concept/machines-10.jpg', kind: 'paint', alt: 'An old green harvester standing in a red-dirt paddock at golden hour.' },
  cash: { src: `${ART}wheat-silo.webp`, kind: 'print', alt: 'An engraving of a ripe wheat paddock with grain silos beyond.', cap: 'Harvest: the money arrives all at once.' },
  dealer: { slot: 'dealer-yard.webp', src: 'art/concept/machines-9.jpg', kind: 'paint', alt: 'A new harvester with glowing trim, parked on red dirt.' },
  loan: { src: `${ART}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Read past the big number.' },
  card: { src: `${ART}till.webp`, kind: 'print', alt: 'An engraving of a woman at a cafe till on a rainy evening.', cap: 'Easy to tap. Slow to clear.' },
  save: { src: `${ART}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into labelled envelopes.', cap: 'A little from every harvest.' },
  choose: { slot: 'new-harvester-home.webp', src: 'art/concept/dream-3.jpg', kind: 'paint', alt: 'A new harvester working beside crates of glowing produce on the farm.' },
  check: { src: `${ART}across-the-desk.webp`, kind: 'print', alt: 'An engraving of a folded document passed across a table between two people.', cap: 'Show me the books, please.' },
  missed: { src: `${ART}credit-files.webp`, kind: 'print', alt: 'An engraving of a man walking through a maze of filing cabinets.', cap: 'Every lender can look you up.' },
  quiz: { src: `${ART}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: 'art/concept/dream-1.jpg', kind: 'paint', alt: 'The farm in full growth, rows of glowing crops in red dirt at sunset.' },
};

const slotSeen = new Map(); // slot file -> true (it exists) or false (not yet)
function figure(key) {
  const P = PICS[key];
  const cls = P.kind === 'print' ? 'ct-fig print' : 'ct-fig paint';
  return `<figure class="${cls}"><img src="${P.src}" alt="${P.alt}" data-slot="${P.slot || ''}" decoding="async">${P.cap ? `<figcaption>${P.cap}<span>Plate from The Cedent</span></figcaption>` : ''}</figure>`;
}
// Swap in a slot's picture once it has arrived, and never show a broken picture.
function wirePictures(root) {
  root.querySelectorAll('.ct-fig img').forEach((img) => {
    img.onerror = () => { img.closest('.ct-fig').classList.add('empty'); img.remove(); };
    const slot = img.dataset.slot;
    if (!slot) return;
    const use = () => { img.src = ART + slot; };
    if (slotSeen.get(slot) === true) use();
    else if (!slotSeen.has(slot)) {
      slotSeen.set(slot, false);
      const probe = new Image();
      probe.onload = () => { slotSeen.set(slot, true); if (img.isConnected) use(); };
      probe.src = ART + slot;
    }
  });
}

function readout(rows) {
  return `<dl class="ct-readout">${rows.map(([k, v, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

function chart(year) {
  const W = 340, H = 170, top = 14, base = 120, bottom = 150;
  const max = Math.max(...year, 0), min = Math.min(...year, 0);
  const scale = (base - top) / Math.max(max, 1);
  const neg = (bottom - base - 8) / Math.max(-min, 1);
  const k = Math.min(scale, neg);
  const bw = 20, gap = (W - 20 - 12 * bw) / 11;
  const bars = year.map((c, i) => {
    const x = 10 + i * (bw + gap);
    const h = Math.abs(c) * k;
    const y = c >= 0 ? base - h : base;
    const harvest = (i + 1) % 3 === 0;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(1, h).toFixed(1)}" rx="3" class="${c < 0 ? 'neg' : 'pos'}"/>`
      + (harvest ? `<circle cx="${(x + bw / 2).toFixed(1)}" cy="${(bottom + 6).toFixed(1)}" r="4" class="crop"/>` : '')
      + `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - 2).toFixed(1)}" class="m">${i + 1}</text>`
      + (c < 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(base + h + 11).toFixed(1)}" class="v neg">${money(c)}</text>` : '');
  }).join('');
  return `<svg class="ct-chart" viewBox="0 0 ${W} ${H + 4}" role="img" aria-label="Nell's cash at the end of each month for a year. It drops below zero in month 2, then jumps at each harvest in months 3, 6, 9 and 12.">
    <line x1="4" x2="${W - 4}" y1="${base}" y2="${base}" class="zero"/>${bars}</svg>
    <p class="ct-legend"><span class="sw pos"></span>Cash at month end <span class="sw neg"></span>Short <span class="sw crop"></span>Harvest month</p>`;
}

function loanTable(F) {
  const head = '<tr><th></th><th>Interest rate</th><th>Fees</th><th>Comparison rate</th><th>Each month</th><th>Total cost</th></tr>';
  const rows = F.loans.map((l) => `<tr class="${l.id === 'coop' ? 'best' : ''}"><th>${l.name}</th><td>${pct(l.rate)}</td>
    <td>${money(l.setup)} set-up${l.monthly ? ` + ${money(l.monthly)} a month` : ''}</td><td><b>${pct(l.comparison)}</b></td>
    <td>${money(l.monthlyOut, true)}</td><td>${money(l.extra)}</td></tr>`).join('');
  return `<div class="ct-scroll"><table class="ct-table">${head}${rows}</table></div>`;
}

function compareRows(F) {
  return [
    ['0% deal, paid in 12 months', money(F.onTime.extra), `12 months, ${money(PRICE / 12 + DEALER.monthly)} a month`],
    [`0% deal, ${money(DEALER.slowPay)} a month`, money(F.slow.extra), `${F.slow.months} months`],
    [`Co-op loan (${pct(F.coop.comparison)})`, money(F.coop.extra), `${TERM} months`],
    [`Dustbowl loan (${pct(F.dust.comparison)})`, money(F.dust.extra), `${TERM} months`],
    [`Card, ${money(CARD.steady)} a month`, money(F.cardSteady.interest), `${F.cardSteady.months} months`],
    ['Card, minimum only', money(F.cardMin.interest), years(F.cardMin.months)],
    ['Wait and save', money(F.saveCost), `Harvester in ${F.saveMonths} months`],
  ];
}

const CHOICES = {
  dealer: (F) => `Cheapest on paper: just ${money(F.onTime.extra)} in fees, if she clears it in 12 months. But that needs ${money(PRICE / 12 + DEALER.monthly)} every month, and her spare cash is about ${money(F.spare)} a month, in lumps. Slip to ${money(DEALER.slowPay)} a month and the 24% rate starts on what's left.`,
  loan: (F) => `A sound pick, if it's the Co-op loan: the lowest comparison rate, ${money(F.coop.pay, true)} a month fits her spare cash, and the harvester works from day one. The cheaper-looking Dustbowl loan would cost ${money(F.dust.extra - F.coop.extra)} more.`,
  card: (F) => `The dearest way here. Paying only the minimum, she'd still be paying in ${years(F.cardMin.months)}, and the interest (${money(F.cardMin.interest)}) is more than the harvester. Cards suit small things you clear each month.`,
  save: (F) => `No debt, no interest, nothing on her credit report. Waiting costs ${money(F.saveCost)} in contractor fees and a year without the harvester, and one poor harvest makes the wait longer.`,
};

const QUIZ = [
  {
    q: (F) => `Two loans for the same $6,000. ${F.dust.name}: ${pct(F.dust.rate)} interest, ${pct(F.dust.comparison)} comparison rate. ${F.coop.name}: ${pct(F.coop.rate)} interest, ${pct(F.coop.comparison)} comparison rate. Which is likely to cost less?`,
    o: (F) => [F.dust.name, F.coop.name, 'They cost the same', "You can't tell"],
    a: 1,
    x: 'The comparison rate counts the interest and most fees, so it shows the real cost. Compare comparison rates, not the interest rate on its own.',
  },
  {
    q: () => 'A $6,000 machine is 0% interest-free for 12 months. How much a month (before any fees) clears it in time?',
    o: () => ['$300', '$500', '$600', '$6,000'],
    a: 1,
    x: '$6,000 ÷ 12 months = $500 a month. Pay less, and whatever is left after month 12 is charged the higher rate.',
  },
  {
    q: () => 'Nell misses a repayment. How long can it stay in the repayment history on her credit report?',
    o: () => ['3 months', '1 year', '2 years', '7 years'],
    a: 2,
    x: 'Repayment history stays for 2 years. If the debt goes on to a default, that stays for 5 years.',
  },
];

function cards(F) {
  const tight = PRICE / 12 + DEALER.monthly;
  return [
    {
      pic: 'intro', kicker: 'Week 9 · Consumer credit', title: 'Nell needs a harvester',
      body: `<p>The old harvester coughed, shook and stopped for good. Nell needs a new one before the next harvest, and the dealer in town wants <b>${money(PRICE)}</b>.</p>
        ${readout([['Cash in the tin', money(START_CASH)], ['Harvest pays', `${money(HARVEST)} every 3 months`], ['Farm costs', `${money(COSTS)} every month`], ['New harvester', money(PRICE), 'hot']])}
        <p>She can't pay cash today, so she needs <b>credit</b>: money borrowed now and paid back later, usually with interest. She has four ways to pay. One card each.</p>
        <p class="quip">The old harvester has been promoted to garden ornament.</p>`,
    },
    {
      pic: 'cash', kicker: 'The catch', title: 'Cash comes in lumps',
      body: `<p>A farm is paid at harvest, four times a year. Repayments are due <b>every month</b>. That gap is where people get caught.</p>
        ${chart(F.year)}
        <p>Here Nell pays ${money(F.coop.pay, true)} a month on a loan. In month 2, before the first harvest, she is <b>${money(-Math.min(...F.year))} short</b>.</p>
        <p class="ct-tip"><b>Plan for the lean months.</b> Keep a buffer from each harvest, or ask for the first repayment to fall after harvest.</p>`,
    },
    {
      pic: 'dealer', kicker: 'Way 1 of 4', title: '0% interest-free at the dealer',
      body: `<p>The sign in the yard says <b>0% INTEREST FREE FOR 12 MONTHS</b>. A good deal, if you read the conditions.</p>
        ${readout([['Set-up fee', money(DEALER.setup)], ['Account fee', `${money(DEALER.monthly)} a month`], ['Interest', '0% for 12 months'], ['After 12 months', `${pct(DEALER.after, 0)} a year on what's left`, 'hot']])}
        <p>To clear it in time: ${money(PRICE)} ÷ 12 = <b>${money(PRICE / 12)} a month</b>, plus the fee. Do that and it costs only ${money(F.onTime.extra)} in fees.</p>
        <p>But Nell only has about ${money(F.spare)} spare a month, and it comes in lumps. If she manages ${money(DEALER.slowPay)} a month, <b>${money(F.slow.left)}</b> is still owing at month 12. The ${pct(DEALER.after, 0)} rate starts, she pays for ${F.slow.months - 12} more months, and the extra cost grows to <b>${money(F.slow.extra)}</b>.</p>
        <p class="ct-tip"><b>Interest-free only works if you pay it all off in time.</b> And interest-free isn't always fee-free.</p>`,
    },
    {
      pic: 'loan', kicker: 'Way 2 of 4', title: 'A personal loan',
      body: `<p>Two lenders offer ${money(PRICE)} over ${TERM / 12} years, paid back in equal monthly amounts.</p>
        ${loanTable(F)}
        <p>Dustbowl's interest rate looks lower. But the <b>comparison rate</b> adds most of the fees into one yearly rate, so it shows the real cost. Co-op Bank costs <b>${money(F.dust.extra - F.coop.extra)} less</b>.</p>
        <p class="ct-tip"><b>Compare comparison rates, not interest rates.</b></p>
        <details class="ct-more"><summary>How the numbers work</summary>
          <p>Monthly repayment = L × r ÷ (1 − (1 + r)<sup>−n</sup>). For Co-op Bank: L = ${money(PRICE)}, r = ${pct(F.coop.rate)} ÷ 12, n = ${TERM}, so ${money(F.coop.pay, true)} a month. ${TERM} × ${money(F.coop.pay, true)} = ${money(F.coop.pay * TERM, true)}, so ${money(F.coop.interest, true)} is interest.</p>
          <p>In real ads the comparison rate is worked out for one example loan (for personal loans, $30,000 over 5 years), so it's only exact for that example. Here it's worked out for Nell's own loan.</p>
          <p>A loan <b>secured</b> against the harvester usually has a lower rate, but the lender can take and sell the harvester if she stops paying.</p>
        </details>`,
    },
    {
      pic: 'card', kicker: 'Way 3 of 4', title: 'The credit card',
      body: `<p>Nell's card has a ${money(PRICE)} limit and charges ${pct(CARD.rate, 0)} a year. Interest-free days only apply if she pays the <b>whole balance</b> by the due date. She can't, so interest starts at once.</p>
        <p>The card only asks for a <b>minimum repayment</b>: ${pct(CARD.minPct, 0)} of what's owed, or ${money(CARD.minFloor)}, whichever is more.</p>
        ${readout([['Minimum only', `${years(F.cardMin.months)} to clear`], ['Interest paid', `${money(F.cardMin.interest)}: more than the harvester`, 'hot'], [`Paying ${money(CARD.steady)} a month`, `${F.cardSteady.months} months, ${money(F.cardSteady.interest)} interest`]])}
        <p class="ct-tip"><b>The minimum keeps you out of trouble, not out of debt.</b> Always pay more than the minimum.</p>`,
    },
    {
      pic: 'save', kicker: 'Way 4 of 4', title: 'Wait and save',
      body: `<p>Nell could put her spare harvest cash aside until she has ${money(PRICE)}. At about ${money(F.spare)} a month, that's <b>${F.saveMonths} months</b>: four harvests.</p>
        ${readout([['Interest', '$0'], ['Fees', '$0'], ['Contractor at each harvest', `${money(CONTRACTOR)} × ${F.saveCost / CONTRACTOR} = ${money(F.saveCost)}`, 'hot']])}
        <p>No debt and nothing on her credit report. But waiting isn't free: a contractor brings in each harvest meanwhile. And if a harvest goes badly, the wait gets longer.</p>`,
    },
    {
      pic: 'choose', kicker: 'Your call', title: 'How should Nell pay?', choose: true,
      body: `<p>Pick one. You'll see what it costs her, set against the others.</p>
        <div class="ct-choices">
          <button class="ct-choice" data-pick="dealer"><b>0% at the dealer</b><span>${money(tight)} a month for 12 months</span></button>
          <button class="ct-choice" data-pick="loan"><b>Personal loan</b><span>from ${money(F.coop.pay, true)} a month for 2 years</span></button>
          <button class="ct-choice" data-pick="card"><b>Credit card</b><span>minimum from ${money(CARD.minPct * PRICE)} a month</span></button>
          <button class="ct-choice" data-pick="save"><b>Wait and save</b><span>${F.saveMonths} months, no debt</span></button>
        </div>
        <div class="ct-verdict" hidden></div>`,
    },
    {
      pic: 'check', kicker: 'Before the money', title: 'The lender must check',
      body: `<p>Nell applies for the Co-op loan. Before saying yes, the bank must check she can afford it. This is <b>responsible lending</b>, and it's the law. The lender must:</p>
        <ol class="ct-steps">
          <li>Ask about her income, her costs and what the loan is for.</li>
          <li>Check what she says, for example with bank statements or the farm's books.</li>
          <li>Decide the loan is <b>not unsuitable</b>: she can repay it without substantial hardship, and it does what she needs.</li>
          <li>Give her a written copy of that assessment if she asks.</li>
        </ol>
        ${readout([['Spare cash (average)', `${money(F.spare)} a month`], ['Loan repayment', `${money(F.coop.pay, true)} a month`], ['Result', 'It fits, with a buffer for the lean months', 'good']])}
        <p>Buy now pay later counts as credit too. Since 10 June 2025, those providers need an Australian credit licence and must follow responsible lending rules (a lighter version).</p>
        <p class="quip">Your own Farm office has a Books tab. That's the sort of thing a lender asks to see.</p>`,
    },
    {
      pic: 'missed', kicker: 'If it goes wrong', title: 'A missed repayment',
      body: `<p>Say a harvest comes in late and Nell misses a repayment. Here's what follows:</p>
        <ul class="ct-list">
          <li>A <b>late fee</b> (the Co-op charges ${money(LATE_FEE)}).</li>
          <li><b>Default interest</b>: a higher rate on the overdue amount.</li>
          <li>It shows on her <b>credit report</b>. Repayment history stays for <b>2 years</b>. If the debt becomes a <b>default</b>, that stays for <b>5 years</b>.</li>
          <li>Next time she borrows, lenders see it. That can mean a higher rate, or a no.</li>
        </ul>
        <p class="ct-tip"><b>If you can't pay, call the lender early</b> and ask for hardship help. A hardship arrangement doesn't lower your credit score. You can check your own credit report free every 3 months, and the National Debt Helpline (1800 007 007) offers free financial counselling.</p>`,
    },
    { pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

// ---------- the overlay ----------
let wrap = null;
export function isOpen() { return !!wrap; }

// api.credit(k, right): records question k's first answer as study, returning { xp, cash } or null
// if this phone already earned it. api.onClose(): called when the lesson is closed.
export function openCreditTutorial(api = {}) {
  if (wrap) return;
  const F = figures();
  const list = cards(F);
  let at = 0;
  let picked = null;
  const quiz = { k: 0, right: 0, answered: false, done: false, earned: 0 };
  const opener = document.activeElement;

  wrap = document.createElement('div');
  wrap.className = 'ct-wrap';
  wrap.innerHTML = `<div class="ct-card" role="dialog" aria-modal="true" aria-labelledby="ctTitle">
    <div class="ct-top"><div class="ct-pips">${list.map(() => '<i></i>').join('')}</div>
      <button class="ct-x" aria-label="Close the lesson">×</button></div>
    <div class="ct-scrollbox"><div class="ct-page"></div></div>
    <div class="ct-nav"><button class="btn ghost ct-back">Back</button><button class="btn ct-next">Next</button></div></div>`;
  document.body.appendChild(wrap);
  const root = wrap;
  const $ = (s) => root.querySelector(s);
  const close = () => {
    if (wrap !== root) return;
    document.removeEventListener('keydown', onKey);
    root.remove();
    wrap = null;
    if (opener && opener.isConnected) opener.focus?.();
    if (api.onClose) api.onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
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
    else if (C.quiz) { quiz.k++; quiz.answered = false; drawQuiz(); }
    else go(at + 1);
  };

  function go(i) {
    at = Math.max(0, Math.min(list.length - 1, i));
    const C = list[at];
    root.querySelectorAll('.ct-pips i').forEach((p, k) => { p.className = k < at ? 'done' : k === at ? 'on' : ''; });
    $('.ct-back').style.visibility = at === 0 ? 'hidden' : 'visible';
    if (C.quiz) { drawQuiz(); return; }
    $('.ct-page').innerHTML = `${figure(C.pic)}<p class="ct-kicker">${C.kicker} <span>${at + 1} of ${list.length}</span></p>
      <h2 id="ctTitle" tabindex="-1">${C.title}</h2>${C.body}`;
    wirePictures($('.ct-page'));
    $('.ct-next').textContent = 'Next';
    $('.ct-next').disabled = !!C.choose && !picked;
    if (C.choose) wireChoices();
    $('.ct-scrollbox').scrollTop = 0;
    $('#ctTitle').focus({ preventScroll: true });
  }

  function wireChoices() {
    const show = () => {
      root.querySelectorAll('.ct-choice').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === picked)));
      if (!picked) return;
      const v = $('.ct-verdict');
      v.hidden = false;
      v.innerHTML = `<p>${CHOICES[picked](F)}</p>
        <h3>Cost on top of the ${money(PRICE)} price</h3>
        <div class="ct-scroll"><table class="ct-table cmp"><tr><th>Way to pay</th><th>Extra cost</th><th>How long</th></tr>
        ${compareRows(F).map(([a, b, c]) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</table></div>
        <p class="muted">There's no single right answer. It depends on how sure her harvests are, and how much risk she can carry.</p>`;
      $('.ct-next').disabled = false;
    };
    root.querySelectorAll('.ct-choice').forEach((b) => {
      b.onclick = () => {
        picked = b.dataset.pick;
        show();
        const v = $('.ct-verdict');
        setTimeout(() => { if (v.isConnected) v.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
      };
    });
    show();
  }

  function drawQuiz() {
    const C = list[at];
    const head = `<p class="ct-kicker">${C.kicker} <span>${at + 1} of ${list.length}</span></p>`;
    if (quiz.k >= QUIZ.length) {
      quiz.done = true;
      $('.ct-page').innerHTML = `${figure('done')}${head}<h2 id="ctTitle" tabindex="-1">${quiz.right} of ${QUIZ.length}. ${quiz.right === QUIZ.length ? 'Spot on.' : quiz.right ? 'Good going.' : 'Worth another look.'}</h2>
        <p>Nell gets her harvester, and the farm gets its harvests in on time.</p>
        ${quiz.earned ? `<p class="ct-earned">+${quiz.earned} XP for the class competition, plus a study grant.</p>` : '<p class="muted">XP for this lesson is earned once, the first time through.</p>'}
        <p>Want the full notes, with real Australian examples and more practice questions?</p>
        <a class="btn ct-margin" href="${MARGIN_URL}" target="_blank" rel="noopener">Open week 9 in Margin</a>`;
      wirePictures($('.ct-page'));
      $('.ct-next').textContent = 'Back to the farm';
      $('.ct-next').disabled = false;
      $('#ctTitle').focus({ preventScroll: true });
      return;
    }
    const Q = QUIZ[quiz.k];
    $('.ct-page').innerHTML = `${figure('quiz')}${head}<h2 id="ctTitle" tabindex="-1">Question ${quiz.k + 1} of ${QUIZ.length}</h2>
      <p class="ct-q">${Q.q(F)}</p>
      <div class="ct-opts">${Q.o(F).map((o, i) => `<button class="ct-opt" data-i="${i}">${o}</button>`).join('')}</div>
      <div class="ct-explain" hidden></div>
      <p class="muted">First time through, each right answer earns ${XP_RIGHT} XP and a $${GRANT_RIGHT} study grant, like any study question.</p>`;
    wirePictures($('.ct-page'));
    $('.ct-next').textContent = quiz.k === QUIZ.length - 1 ? 'See how you went' : 'Next question';
    $('.ct-next').disabled = true;
    root.querySelectorAll('.ct-opt').forEach((b) => {
      b.onclick = () => {
        if (quiz.answered) return;
        quiz.answered = true;
        const right = Number(b.dataset.i) === Q.a;
        if (right) quiz.right++;
        const got = api.credit ? api.credit(quiz.k, right) : null;
        if (got && got.xp) quiz.earned += got.xp;
        root.querySelectorAll('.ct-opt').forEach((x) => {
          x.disabled = true;
          if (Number(x.dataset.i) === Q.a) x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
        });
        const ex = $('.ct-explain');
        ex.hidden = false;
        ex.innerHTML = `<p><b>${right ? 'Right.' : 'Not quite.'}</b> ${Q.x}${got && got.xp ? ` <span class="ct-earned">+${got.xp} XP</span>` : ''}</p>`;
        $('.ct-next').disabled = false;
      };
    });
    $('.ct-scrollbox').scrollTop = 0;
    $('#ctTitle').focus({ preventScroll: true });
  }

  go(0);
}
