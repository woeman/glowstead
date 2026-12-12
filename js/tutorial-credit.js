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
// If a path array is passed, each month's closing balance and interest so far are pushed onto it.
export function cardPayoff(balance, { rate, minPct = 0, minFloor = 0, fixed = 0 }, path = null) {
  let months = 0;
  let interest = 0;
  while (balance > 0.005 && months < 1200) {
    const i = cents(balance * rate / 12);
    balance = cents(balance + i);
    interest += i;
    const pay = Math.min(balance, fixed || Math.max(cents(minPct * balance), minFloor));
    balance = cents(balance - pay);
    months++;
    if (path) path.push([balance, cents(interest)]);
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
// Pictures. 'paint' is Glowstead's own painted style and runs to the card's edges; 'print' is an
// engraving from Will's paper The Cedent, shown as a taped-in clipping, warmed to sepia in CSS.
// A 'spot' is a smaller clipping set beside the text. A slot names a picture still to come from
// ChatGPT: until it arrives the stand-in shows, and once it does it becomes a full painting
// (docs/credit-tutorial-art.md has the prompts).
const PICS = {
  intro: { slot: 'nell-old-harvester.webp', src: 'art/concept/machines-10.jpg', kind: 'paint', alt: 'An old green harvester standing in a red-dirt paddock at golden hour.', puff: true },
  station: { src: `${ART}station.webp`, kind: 'print', spot: true, alt: 'An engraving of a farm with a windmill, a shed and sheep in a fenced paddock.', cap: 'Paid four times a year.' },
  cash: { src: 'art/concept/dream-5.jpg', kind: 'paint', alt: 'Raised garden beds full of glowing pumpkins, beans and golden wheat.' },
  silo: { src: `${ART}wheat-silo.webp`, kind: 'print', spot: true, alt: 'An engraving of a ripe wheat paddock with grain silos beyond.', cap: 'Harvest: the money arrives all at once.' },
  diary: { src: `${ART}diary.webp`, kind: 'print', spot: true, small: true, left: true, alt: 'A sketch of a desk calendar with a fountain pen marking a day.', cap: 'Due every month.' },
  dealer: { slot: 'dealer-yard.webp', src: 'art/concept/machines-9.jpg', kind: 'paint', alt: 'A new harvester with glowing trim, parked on red dirt.' },
  tab: { src: `${ART}the-tab.webp`, kind: 'print', spot: true, alt: 'An engraving of a smiling shopkeeper beside a counter bell and a clipboard thick with tabs.', cap: 'Easy to start. Read the conditions.' },
  loan: { src: `${ART}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Read past the big number.' },
  scales: { src: `${ART}scales.webp`, kind: 'print', spot: true, alt: 'An engraving of a grocer weighing two loaves on a balance scale.', cap: 'Weigh the whole cost.' },
  card: { src: `${ART}till.webp`, kind: 'print', alt: 'An engraving of a woman at a cafe till on a rainy evening.', cap: 'Easy to tap. Slow to clear.' },
  adder: { src: `${ART}adding-machine.webp`, kind: 'print', spot: true, alt: 'An engraving of an old adding machine spilling a long curl of paper tape.', cap: 'Interest keeps adding up.' },
  save: { slot: 'savings-tin.webp', src: `${ART}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into labelled envelopes.', cap: 'A little from every harvest.' },
  wattle: { src: `${ART}wattle.webp`, kind: 'print', spot: true, small: true, alt: 'A sketch of a sprig of wattle tied with twine.', cap: 'Patience.' },
  choose: { slot: 'new-harvester-home.webp', src: 'art/concept/dream-3.jpg', kind: 'paint', alt: 'A new harvester working beside crates of glowing produce on the farm.' },
  check: { slot: 'co-op-bank.webp', src: `${ART}across-the-desk.webp`, kind: 'print', alt: 'An engraving of a folded document passed across a table between two people.', cap: 'Show me the books, please.' },
  gavel: { src: `${ART}checklist.webp`, kind: 'print', spot: true, alt: 'A cartoon of a gavel ticking boxes on a long checklist.', cap: 'Checks first, money after.' },
  missed: { slot: 'late-notice.webp', src: `${ART}credit-files.webp`, kind: 'print', alt: 'An engraving of a man walking through a maze of filing cabinets.', cap: 'Every lender can look you up.' },
  ledger: { src: `${ART}ledger-talk.webp`, kind: 'print', spot: true, alt: 'A cartoon of two men in bowler hats peering into a huge ledger.', cap: 'The next lender reads it too.' },
  quiz: { src: `${ART}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: 'art/concept/dream-1.jpg', kind: 'paint', alt: 'The farm in full growth, rows of glowing crops in red dirt at sunset.' },
};
// Small pictures on the four "Your call" buttons.
const THUMBS = { dealer: 'art/concept/machines-9.jpg', loan: `${ART}fine-print.webp`, card: `${ART}till.webp`, save: `${ART}envelopes.webp` };

let tilt = 0;
function figure(key) {
  const P = PICS[key];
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
      img.src = ART + slot;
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
      probe.src = ART + slot;
    }
  });
}

// A little harvester in cream and sage with glowing trim, drawn in code (side view, facing right).
function harvester(cls = '') {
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

function readout(rows) {
  return `<dl class="ct-readout">${rows.map(([k, v, cls], i) => `<div style="--i:${i}"${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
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
    return `<g class="mo" data-m="${i + 1}" style="--i:${i}"><rect x="${(x - 3).toFixed(1)}" y="4" width="${bw + 6}" height="${H - 10}" rx="5" class="hi"/>`
      + `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(1, h).toFixed(1)}" rx="3" class="bar ${c < 0 ? 'neg' : 'pos'}"/>`
      + (harvest ? `<circle cx="${(x + bw / 2).toFixed(1)}" cy="${(bottom + 6).toFixed(1)}" r="4" class="crop"/>` : '')
      + `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - 2).toFixed(1)}" class="m">${i + 1}</text>`
      + (c < 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(base + h + 11).toFixed(1)}" class="v neg">${money(c)}</text>` : '')
      + '</g>';
  }).join('');
  return `<svg class="ct-chart" viewBox="0 0 ${W} ${H + 4}" role="img" aria-label="Nell's cash at the end of each month for a year. It drops below zero in month 2, then jumps at each harvest in months 3, 6, 9 and 12.">
    <line x1="4" x2="${W - 4}" y1="${base}" y2="${base}" class="zero"/>${bars}</svg>
    <p class="ct-legend"><span class="sw pos"></span>Cash at month end <span class="sw neg"></span>Short <span class="sw crop"></span>Harvest month</p>`;
}

// The biscuit tin: Nell's cash, a month at a time. Coins drop in at harvest and fly out for the bills.
function tinBox(F) {
  return `<div class="ct-widget ct-tinbox">
    <div class="ct-tin" aria-hidden="true"><div class="ct-pile"></div><div class="ct-iou">IOU</div><div class="ct-tin-body"><span>Cash tin</span></div><div class="ct-fx"></div></div>
    <div class="ct-tinread" aria-live="polite"><p class="ct-mo">Start of the year</p><p class="ct-cash">${money(START_CASH)}</p><p class="ct-flow">&nbsp;</p></div>
    <div class="ct-step"><button class="btn ghost small" data-step="-1" aria-label="Back a month">Back</button><button class="btn small" data-step="1">Next month</button><button class="btn ghost small" data-play>Play the year</button></div>
    <p class="ct-small">Each month: ${money(COSTS)} farm costs + ${money(F.coop.pay, true)} loan = ${money(COSTS + F.coop.pay, true)} out.</p></div>`;
}

function loanTable(F) {
  const head = '<tr><th></th><th>Interest rate</th><th>Fees</th><th>Comparison rate</th><th>Each month</th><th>Total cost</th></tr>';
  const rows = F.loans.map((l) => `<tr class="${l.id === 'coop' ? 'best' : ''}"><th>${l.name}</th><td>${pct(l.rate)}</td>
    <td>${money(l.setup)} set-up${l.monthly ? ` + ${money(l.monthly)} a month` : ''}</td><td><b>${pct(l.comparison)}</b></td>
    <td>${money(l.monthlyOut, true)}</td><td>${money(l.extra)}</td></tr>`).join('');
  return `<div class="ct-scroll"><table class="ct-table">${head}${rows}</table></div>`;
}

// The two loans side by side, measured three ways. Tap a measure and the bars move.
function loanBars(F) {
  return `<div class="ct-widget ct-bars">
    <div class="ct-seg" role="group" aria-label="Compare the loans by"><button data-k="rate" aria-pressed="true">Interest rate</button><button data-k="comparison" aria-pressed="false">Comparison rate</button><button data-k="extra" aria-pressed="false">Total cost</button></div>
    ${F.loans.map((l) => `<div class="ct-barrow" data-id="${l.id}"><span class="nm">${l.name}</span><div class="tr"><div class="fl"></div></div><span class="vl"></span></div>`).join('')}
    <p class="ct-small ct-barnote" aria-live="polite">&nbsp;</p></div>`;
}

// The 0% deal's year, paid two ways: the balance drains, and what's left at month 12 starts at 24%.
function raceBox(F) {
  const row = (pay, lab) => `<div class="ct-race-row" data-pay="${pay}"><span class="nm">${lab}</span><div class="tr"><div class="fl"></div></div><span class="vl">${money(PRICE)}</span><span class="tag"></span></div>`;
  return `<div class="ct-widget ct-race">
    ${row(PRICE / DEALER.freeMonths, `${money(PRICE / DEALER.freeMonths)} a month`)}${row(DEALER.slowPay, `${money(DEALER.slowPay)} a month`)}
    <div class="ct-race-foot"><p class="ct-race-m" aria-live="polite">Month <b>0</b> of ${DEALER.freeMonths}</p><button class="btn small" data-run>Run the 12 months</button></div></div>`;
}

// Paying the card off three ways: the balance ticks down, the months and the interest tick up.
const CARD_WAYS = [
  { id: 'min', lab: 'Minimum only', opts: () => CARD },
  { id: 'steady', lab: `${money(CARD.steady)} a month`, opts: () => ({ rate: CARD.rate, fixed: CARD.steady }) },
  { id: 'big', lab: '$500 a month', opts: () => ({ rate: CARD.rate, fixed: 500 }) },
];
function payoffBox() {
  return `<div class="ct-widget ct-payoff">
    <p class="ct-small">Try it: pick a monthly repayment.</p>
    <div class="ct-seg" role="group" aria-label="Monthly repayment">${CARD_WAYS.map((w) => `<button data-way="${w.id}" aria-pressed="false">${w.lab}</button>`).join('')}</div>
    <div class="ct-meters" aria-live="polite">
      <div><span>Owing</span><b class="ow">${money(PRICE)}</b></div>
      <div><span>Months</span><b class="mo">0</b></div>
      <div><span>Interest</span><b class="in">$0</b></div></div>
    <p class="ct-small ct-years">&nbsp;</p>
    <div class="ct-drain"><div class="fl"></div></div>
    <div class="ct-intbar"><div class="fl"></div><i class="mark" title="The harvester's price"></i></div>
    <p class="ct-small">Bar: interest paid. The line marks the harvester's price, ${money(PRICE)}.</p></div>`;
}

// Saving up: four harvests, each leaving a lump in the jar.
function jarBox(F) {
  const lump = HARVEST - 3 * COSTS;
  return `<div class="ct-widget ct-jarbox">
    <div class="ct-jar" aria-hidden="true"><div class="ct-jar-fill"></div><div class="ct-jar-glass"></div><div class="ct-fx"></div></div>
    <div class="ct-jarread" aria-live="polite"><p class="ct-mo">Month 0</p><p class="ct-cash">$0 saved</p><p class="ct-flow">Contractor so far: $0</p>
      <button class="btn small" data-save>Save for a year</button><p class="ct-small">Each harvest leaves about ${money(lump)} after three months of costs.</p></div>
    <div class="ct-jar-road" aria-hidden="true">${harvester('mini')}</div></div>`;
}

function compareRows(F) {
  return [
    ['0% deal, paid in 12 months', money(F.onTime.extra), `12 months, ${money(PRICE / 12 + DEALER.monthly)} a month`, F.onTime.extra, 'dealer'],
    [`0% deal, ${money(DEALER.slowPay)} a month`, money(F.slow.extra), `${F.slow.months} months`, F.slow.extra, 'dealer'],
    [`Co-op loan (${pct(F.coop.comparison)})`, money(F.coop.extra), `${TERM} months`, F.coop.extra, 'loan'],
    [`Dustbowl loan (${pct(F.dust.comparison)})`, money(F.dust.extra), `${TERM} months`, F.dust.extra, 'loan'],
    [`Card, ${money(CARD.steady)} a month`, money(F.cardSteady.interest), `${F.cardSteady.months} months`, F.cardSteady.interest, 'card'],
    ['Card, minimum only', money(F.cardMin.interest), years(F.cardMin.months), F.cardMin.interest, 'card'],
    ['Wait and save', money(F.saveCost), `Harvester in ${F.saveMonths} months`, F.saveCost, 'save'],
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
      id: 'intro', pic: 'intro', kicker: 'Week 9 · Consumer credit', title: 'Nell needs a harvester',
      body: `<p class="ct-lede">The old harvester coughed, shook and stopped for good. Nell needs a new one before the next harvest, and the dealer in town wants <b>${money(PRICE)}</b>.</p>
        ${readout([['Cash in the tin', money(START_CASH)], ['Harvest pays', `${money(HARVEST)} every 3 months`], ['Farm costs', `${money(COSTS)} every month`], ['New harvester', money(PRICE), 'hot']])}
        ${figure('station')}
        <p>She can't pay cash today, so she needs <b>credit</b>: money borrowed now and paid back later, usually with interest. She has four ways to pay. One card each.</p>
        <p class="quip">The old harvester has been promoted to garden ornament.</p>`,
    },
    {
      id: 'cash', pic: 'cash', kicker: 'The catch', title: 'Cash comes in lumps',
      body: `${figure('silo')}<p>A farm is paid at harvest, four times a year. Repayments are due <b>every month</b>. That gap is where people get caught.</p>
        ${chart(F.year)}
        ${tinBox(F)}
        ${figure('diary')}
        <p>Here Nell pays ${money(F.coop.pay, true)} a month on a loan. In month 2, before the first harvest, she is <b>${money(-Math.min(...F.year))} short</b>.</p>
        <p class="ct-tip"><b>Plan for the lean months.</b> Keep a buffer from each harvest, or ask for the first repayment to fall after harvest.</p>`,
    },
    {
      id: 'dealer', pic: 'dealer', kicker: 'Way 1 of 4', title: '0% interest-free at the dealer',
      body: `<div class="ct-sign" aria-hidden="true"><i></i><i></i><span>0% interest free<sup>*</sup></span><small>for 12 months</small></div>
        <p>The sign in the yard says <b>0% INTEREST FREE FOR 12 MONTHS</b>. A good deal, if you read the conditions.</p>
        ${readout([['Set-up fee', money(DEALER.setup)], ['Account fee', `${money(DEALER.monthly)} a month`], ['Interest', '0% for 12 months'], ['After 12 months', `${pct(DEALER.after, 0)} a year on what's left`, 'hot']])}
        ${figure('tab')}
        <p>To clear it in time: ${money(PRICE)} ÷ 12 = <b>${money(PRICE / 12)} a month</b>, plus the fee. Do that and it costs only ${money(F.onTime.extra)} in fees.</p>
        <p>But Nell only has about ${money(F.spare)} spare a month, and it comes in lumps. If she manages ${money(DEALER.slowPay)} a month, <b>${money(F.slow.left)}</b> is still owing at month 12. The ${pct(DEALER.after, 0)} rate starts, she pays for ${F.slow.months - 12} more months, and the extra cost grows to <b>${money(F.slow.extra)}</b>.</p>
        ${raceBox(F)}
        <p class="ct-tip"><b>Interest-free only works if you pay it all off in time.</b> And interest-free isn't always fee-free.</p>`,
    },
    {
      id: 'loan', pic: 'loan', kicker: 'Way 2 of 4', title: 'A personal loan',
      body: `<p>Two lenders offer ${money(PRICE)} over ${TERM / 12} years, paid back in equal monthly amounts.</p>
        ${loanTable(F)}
        ${figure('scales')}
        <p>Dustbowl's interest rate looks lower. But the <b>comparison rate</b> adds most of the fees into one yearly rate, so it shows the real cost. Co-op Bank costs <b>${money(F.dust.extra - F.coop.extra)} less</b>.</p>
        ${loanBars(F)}
        <p class="ct-tip"><b>Compare comparison rates, not interest rates.</b></p>
        <details class="ct-more"><summary>How the numbers work</summary>
          <p>Monthly repayment = L × r ÷ (1 − (1 + r)<sup>−n</sup>). For Co-op Bank: L = ${money(PRICE)}, r = ${pct(F.coop.rate)} ÷ 12, n = ${TERM}, so ${money(F.coop.pay, true)} a month. ${TERM} × ${money(F.coop.pay, true)} = ${money(F.coop.pay * TERM, true)}, so ${money(F.coop.interest, true)} is interest.</p>
          <p>In real ads the comparison rate is worked out for one example loan (for personal loans, $30,000 over 5 years), so it's only exact for that example. Here it's worked out for Nell's own loan.</p>
          <p>A loan <b>secured</b> against the harvester usually has a lower rate, but the lender can take and sell the harvester if she stops paying.</p>
        </details>`,
    },
    {
      id: 'card', pic: 'card', kicker: 'Way 3 of 4', title: 'The credit card',
      body: `<p>Nell's card has a ${money(PRICE)} limit and charges ${pct(CARD.rate, 0)} a year. Interest-free days only apply if she pays the <b>whole balance</b> by the due date. She can't, so interest starts at once.</p>
        ${figure('adder')}
        <p>The card only asks for a <b>minimum repayment</b>: ${pct(CARD.minPct, 0)} of what's owed, or ${money(CARD.minFloor)}, whichever is more.</p>
        ${readout([['Minimum only', `${years(F.cardMin.months)} to clear`], ['Interest paid', `${money(F.cardMin.interest)}: more than the harvester`, 'hot'], [`Paying ${money(CARD.steady)} a month`, `${F.cardSteady.months} months, ${money(F.cardSteady.interest)} interest`]])}
        ${payoffBox()}
        <p class="ct-tip"><b>The minimum keeps you out of trouble, not out of debt.</b> Always pay more than the minimum.</p>`,
    },
    {
      id: 'save', pic: 'save', kicker: 'Way 4 of 4', title: 'Wait and save',
      body: `<p>Nell could put her spare harvest cash aside until she has ${money(PRICE)}. At about ${money(F.spare)} a month, that's <b>${F.saveMonths} months</b>: four harvests.</p>
        ${jarBox(F)}
        ${readout([['Interest', '$0'], ['Fees', '$0'], ['Contractor at each harvest', `${money(CONTRACTOR)} × ${F.saveCost / CONTRACTOR} = ${money(F.saveCost)}`, 'hot']])}
        ${figure('wattle')}
        <p>No debt and nothing on her credit report. But waiting isn't free: a contractor brings in each harvest meanwhile. And if a harvest goes badly, the wait gets longer.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'How should Nell pay?', choose: true,
      body: `<p>Pick one. You'll see what it costs her, set against the others.</p>
        <div class="ct-choices">
          <button class="ct-choice" data-pick="dealer"><img src="${THUMBS.dealer}" alt="" class="paint"><span class="tx"><b>0% at the dealer</b><span>${money(tight)} a month for 12 months</span></span></button>
          <button class="ct-choice" data-pick="loan"><img src="${THUMBS.loan}" alt=""><span class="tx"><b>Personal loan</b><span>from ${money(F.coop.pay, true)} a month for 2 years</span></span></button>
          <button class="ct-choice" data-pick="card"><img src="${THUMBS.card}" alt=""><span class="tx"><b>Credit card</b><span>minimum from ${money(CARD.minPct * PRICE)} a month</span></span></button>
          <button class="ct-choice" data-pick="save"><img src="${THUMBS.save}" alt=""><span class="tx"><b>Wait and save</b><span>${F.saveMonths} months, no debt</span></span></button>
        </div>
        <div class="ct-verdict" hidden></div>`,
    },
    {
      id: 'check', pic: 'check', kicker: 'Before the money', title: 'The lender must check',
      body: `${figure('gavel')}<p>Nell applies for the Co-op loan. Before saying yes, the bank must check she can afford it. This is <b>responsible lending</b>, and it's the law. The lender must:</p>
        <ol class="ct-steps">
          <li>Ask about her income, her costs and what the loan is for.</li>
          <li>Check what she says, for example with bank statements or the farm's books.</li>
          <li>Decide the loan is <b>not unsuitable</b>: she can repay it without substantial hardship, and it does what she needs.</li>
          <li>Give her a written copy of that assessment if she asks.</li>
        </ol>
        <button class="btn small ct-checkbtn" data-check>Tick off step 1</button>
        <div class="ct-stampzone">${readout([['Spare cash (average)', `${money(F.spare)} a month`], ['Loan repayment', `${money(F.coop.pay, true)} a month`], ['Result', 'It fits, with a buffer for the lean months', 'good']])}<div class="ct-stamp" aria-hidden="true">Approved</div></div>
        <p>Buy now pay later counts as credit too. Since 10 June 2025, those providers need an Australian credit licence and must follow responsible lending rules (a lighter version).</p>
        <p class="quip">Your own Farm office has a Books tab. That's the sort of thing a lender asks to see.</p>`,
    },
    {
      id: 'missed', pic: 'missed', kicker: 'If it goes wrong', title: 'A missed repayment',
      body: `<p>Say a harvest comes in late and Nell misses a repayment. Here's what follows:</p>
        <div class="ct-widget ct-report">
          <div class="ct-report-head"><b>Credit report</b><span>Repayment history · Co-op Bank</span></div>
          <ol class="ct-report-rows">${[1, 2, 3, 4].map((m) => `<li><span>Month ${m}</span><em class="ok">Paid on time</em></li>`).join('')}</ol>
          <div class="ct-latetag" aria-hidden="true"><i></i><span>Late fee</span><b>${money(LATE_FEE)}</b></div>
          <button class="btn small" data-miss>Miss month 5</button></div>
        ${figure('ledger')}
        <ul class="ct-list">
          <li>A <b>late fee</b> (the Co-op charges ${money(LATE_FEE)}).</li>
          <li><b>Default interest</b>: a higher rate on the overdue amount.</li>
          <li>It shows on her <b>credit report</b>. Repayment history stays for <b>2 years</b>. If the debt becomes a <b>default</b>, that stays for <b>5 years</b>.</li>
          <li>Next time she borrows, lenders see it. That can mean a higher rate, or a no.</li>
        </ul>
        <p class="ct-tip"><b>If you can't pay, call the lender early</b> and ask for hardship help. A hardship arrangement doesn't lower your credit score. You can check your own credit report free every 3 months, and the National Debt Helpline (1800 007 007) offers free financial counselling.</p>`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

// ---------- motion ----------
// Every animation is CSS transforms and opacity, plus small number tweens. With reduced motion,
// everything lands on its final state at once.
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => typeof innerWidth === 'number' && innerWidth < 560;
const ease = (k) => 1 - Math.pow(1 - k, 3);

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
      <div class="ct-rider" aria-hidden="true">${harvester()}</div></div>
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
    const rider = $('.ct-rider');
    if (pip && rider) rider.style.left = `${((at + 0.5) / list.length) * 100}%`;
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
    page.innerHTML = `${figure(C.pic)}<p class="ct-kicker"><span class="k">${C.kicker}</span> <span>${at + 1} of ${list.length}</span></p>
      <h2 id="ctTitle" tabindex="-1">${C.title}</h2>${C.body}`;
    page.dataset.card = C.id;
    wirePictures(page);
    $('.ct-next').textContent = 'Next';
    $('.ct-next').disabled = !!C.choose && !picked;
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

  const WIRE = {
    // The cash tin: step through the year a month at a time.
    cash() {
      const box = $('.ct-tinbox');
      const fx = box.querySelector('.ct-fx');
      const out = COSTS + F.coop.pay;
      const top = Math.max(...F.year);
      let m = 0;
      let playing = false;
      const cashAt = (k) => (k === 0 ? START_CASH : F.year[k - 1]);
      const paint = (prev) => {
        const c = cashAt(m);
        box.querySelector('.ct-mo').textContent = m === 0 ? 'Start of the year' : `End of month ${m}${m % 3 === 0 ? ' · harvest' : ''}`;
        const cashEl = box.querySelector('.ct-cash');
        cashEl.classList.toggle('neg', c < 0);
        tween(450, (k) => { cashEl.textContent = money(prev + (c - prev) * ease(k), true); });
        box.querySelector('.ct-flow').innerHTML = m === 0 ? '&nbsp;' : `${m % 3 === 0 ? `<span class="in">Harvest +${money(HARVEST)}</span> ` : ''}<span class="out">Bills −${money(out, true)}</span>`;
        box.querySelector('.ct-pile').style.setProperty('--h', `${Math.max(0, c / top) * 100}%`);
        box.querySelector('.ct-tin').classList.toggle('short', c < 0);
        $$('.ct-chart .mo').forEach((g) => g.classList.toggle('cur', Number(g.dataset.m) === m));
        box.querySelector('[data-step="-1"]').disabled = m === 0;
        box.querySelector('[data-step="1"]').disabled = m === 12;
      };
      const step = (d) => {
        const prev = cashAt(m);
        m = Math.max(0, Math.min(12, m + d));
        if (d > 0) {
          if (m % 3 === 0) { coins(fx, narrow() ? 4 : 6, 'in'); floatText(fx, `+${money(HARVEST)}`, 'in'); }
          later(() => { coins(fx, 2, 'out'); floatText(fx, `−${money(out)}`, 'out'); }, m % 3 === 0 ? 420 : 0);
        }
        paint(prev);
      };
      box.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => { playing = false; step(Number(b.dataset.step)); }; });
      box.querySelector('[data-play]').onclick = () => {
        if (playing) return;
        playing = true;
        const prev = cashAt(m);
        m = 0;
        paint(prev);
        const tick = () => { if (!playing || m >= 12) { playing = false; return; } step(1); later(tick, reduced() ? 60 : 900); };
        later(tick, 300);
      };
      paint(START_CASH);
    },

    // The 0% race: run the year and watch what's left at month 12.
    dealer() {
      const box = $('.ct-race');
      const rows = [...box.querySelectorAll('.ct-race-row')];
      const run = box.querySelector('[data-run]');
      const months = DEALER.freeMonths;
      const set = (mm) => {
        rows.forEach((r) => {
          const left = Math.max(0, PRICE - Number(r.dataset.pay) * mm);
          r.querySelector('.fl').style.transform = `scaleX(${left / PRICE})`;
          r.querySelector('.vl').textContent = money(left);
        });
        box.querySelector('.ct-race-m b').textContent = String(Math.round(mm));
      };
      run.onclick = () => {
        run.disabled = true;
        rows.forEach((r) => { r.classList.remove('cleared', 'hot'); r.querySelector('.tag').textContent = ''; });
        tween(2600, (k) => set(months * k), () => {
          rows.forEach((r) => {
            const left = Math.max(0, PRICE - Number(r.dataset.pay) * months);
            const tag = r.querySelector('.tag');
            if (left <= 0) { r.classList.add('cleared'); tag.textContent = `Cleared: ${money(F.onTime.extra)} in fees`; } else { r.classList.add('hot'); tag.textContent = `${money(left)} left: ${pct(DEALER.after, 0)} starts`; }
          });
          run.disabled = false;
          run.textContent = 'Run it again';
        });
      };
      set(0);
    },

    // The loans measured three ways.
    loan() {
      const box = $('.ct-bars');
      const NOTE = {
        rate: `On the interest rate alone, ${F.dust.name} looks cheaper.`,
        comparison: `Add the fees in, and ${F.coop.name} is cheaper.`,
        extra: `Over ${TERM / 12} years, ${F.coop.name} costs ${money(F.dust.extra - F.coop.extra)} less.`,
      };
      const val = (l, k) => (k === 'extra' ? l.extra : l[k]);
      const fmt = (l, k) => (k === 'extra' ? money(l.extra) : pct(l[k]));
      const show = (k) => {
        box.querySelectorAll('.ct-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
        const top = Math.max(...F.loans.map((l) => val(l, k)));
        const low = Math.min(...F.loans.map((l) => val(l, k)));
        F.loans.forEach((l) => {
          const r = box.querySelector(`[data-id="${l.id}"]`);
          r.querySelector('.fl').style.transform = `scaleX(${val(l, k) / top})`;
          r.querySelector('.vl').textContent = fmt(l, k);
          r.classList.toggle('win', val(l, k) === low);
        });
        const note = box.querySelector('.ct-barnote');
        note.textContent = NOTE[k];
        kick(note, 'pop');
      };
      box.querySelectorAll('.ct-seg button').forEach((b) => { b.onclick = () => show(b.dataset.k); });
      // Bars grow from nothing the first time.
      box.querySelectorAll('.fl').forEach((f) => { f.style.transform = 'scaleX(0)'; });
      later(() => show('rate'), reduced() ? 0 : 250);
    },

    // The card: ticks the balance down for the repayment picked.
    card() {
      const box = $('.ct-payoff');
      const ow = box.querySelector('.ow');
      const mo = box.querySelector('.mo');
      const ins = box.querySelector('.in');
      const yr = box.querySelector('.ct-years');
      const drain = box.querySelector('.ct-drain .fl');
      const ib = box.querySelector('.ct-intbar');
      const top = Math.max(F.cardMin.interest, PRICE) * 1.05;
      box.querySelector('.mark').style.left = `${(PRICE / top) * 100}%`;
      const pick = (id) => {
        stopLive();
        const W = CARD_WAYS.find((w) => w.id === id);
        box.querySelectorAll('.ct-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.way === id)));
        const path = [];
        const res = cardPayoff(PRICE, W.opts(), path);
        ib.classList.remove('over');
        const setAt = (k) => {
          const idx = Math.min(path.length - 1, Math.floor(k * path.length));
          const [bal, int] = k >= 1 ? [0, res.interest] : path[Math.max(0, idx)];
          ow.textContent = money(bal);
          mo.textContent = String(k >= 1 ? res.months : idx + 1);
          yr.textContent = k >= 1 && res.months >= 24 ? `That's ${years(res.months)} of repayments.` : '\u00a0';
          ins.textContent = money(int);
          drain.style.transform = `scaleX(${bal / PRICE})`;
          ib.querySelector('.fl').style.transform = `scaleX(${int / top})`;
          ib.classList.toggle('over', int > PRICE);
        };
        tween(900 + Math.min(1, res.months / 120) * 2100, setAt, () => kick(box.querySelector('.ct-meters'), 'pop'));
      };
      box.querySelectorAll('.ct-seg button').forEach((b) => { b.onclick = () => pick(b.dataset.way); });
    },

    // Saving: the jar fills at each harvest, then the harvester rolls in.
    save() {
      const box = $('.ct-jarbox');
      const fx = box.querySelector('.ct-fx');
      const lump = HARVEST - 3 * COSTS;
      const btn = box.querySelector('[data-save]');
      const set = (mm, saved, paid) => {
        box.querySelector('.ct-mo').textContent = `Month ${mm}`;
        box.querySelector('.ct-cash').textContent = `${money(saved)} saved`;
        box.querySelector('.ct-flow').textContent = `Contractor so far: ${money(paid)}`;
        box.querySelector('.ct-jar-fill').style.transform = `scaleY(${Math.min(1, saved / PRICE)})`;
      };
      btn.onclick = () => {
        btn.disabled = true;
        box.classList.remove('bought');
        set(0, 0, 0);
        let mm = 0;
        let saved = 0;
        let paid = 0;
        const tick = () => {
          mm++;
          if (mm % 3 === 0) {
            saved += lump;
            paid += CONTRACTOR;
            coins(fx, narrow() ? 3 : 5, 'in');
            floatText(fx, `+${money(lump)}`, 'in');
          }
          set(mm, saved, paid);
          if (saved >= PRICE) {
            box.querySelector('.ct-mo').textContent = `Month ${mm}: harvester bought`;
            box.style.setProperty('--run', `${box.clientWidth}px`);
            box.classList.add('bought');
            btn.disabled = false;
            btn.textContent = 'Save again';
            return;
          }
          later(tick, reduced() ? 0 : 420);
        };
        later(tick, 150);
      };
      set(0, 0, 0);
    },

    // Your call: the picked card lifts and glows, and the costs table grows its bars.
    choose() { wireChoices(); },

    // Responsible lending: tick the steps in turn, then the stamp comes down.
    check() {
      const steps = [...page.querySelectorAll('.ct-steps li')];
      const btn = page.querySelector('[data-check]');
      let n = 0;
      steps.forEach((li) => li.classList.add('pending'));
      btn.onclick = () => {
        if (n < steps.length) {
          steps[n].classList.remove('pending');
          steps[n].classList.add('ticked');
          n++;
        }
        if (n < steps.length) btn.textContent = `Tick off step ${n + 1}`;
        else {
          btn.textContent = 'All four checked';
          btn.disabled = true;
          later(() => {
            const zone = page.querySelector('.ct-stampzone');
            kick(zone, 'stamped');
          }, reduced() ? 0 : 250);
        }
      };
    },

    // Missing a repayment: the late-fee tag swings in and a red line lands on the credit report.
    missed() {
      const box = page.querySelector('.ct-report');
      const btn = box.querySelector('[data-miss]');
      btn.onclick = () => {
        btn.disabled = true;
        btn.textContent = 'Month 5 missed';
        const li = document.createElement('li');
        li.className = 'miss';
        li.innerHTML = '<span>Month 5</span><em>Missed</em>';
        box.querySelector('.ct-report-rows').appendChild(li);
        kick(box, 'missed');
      };
    },
  };

  function wireChoices() {
    const rows = compareRows(F);
    const top = Math.max(...rows.map((r) => r[3]));
    const show = (fresh) => {
      $$('.ct-choice').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.pick === picked));
        b.classList.toggle('dim', !!picked && b.dataset.pick !== picked);
      });
      if (!picked) return;
      const v = $('.ct-verdict');
      v.hidden = false;
      v.innerHTML = `<p>${CHOICES[picked](F)}</p>
        <h3>Cost on top of the ${money(PRICE)} price</h3>
        <div class="ct-scroll"><table class="ct-table cmp"><tr><th>Way to pay</th><th>Extra cost</th><th>How long</th></tr>
        ${rows.map(([a, b, c, n, way], i) => `<tr class="${way === picked ? 'mine' : ''}" style="--i:${i}"><th>${a}<span class="ct-cbar" style="--w:${(n / top).toFixed(3)}"></span></th><td>${b}</td><td>${c}</td></tr>`).join('')}</table></div>
        <p class="muted">There's no single right answer. It depends on how sure her harvests are, and how much risk she can carry.</p>`;
      if (fresh) kick(v, 'grow');
      $('.ct-next').disabled = false;
    };
    $$('.ct-choice').forEach((b) => {
      b.onclick = () => {
        picked = b.dataset.pick;
        show(true);
        kick(b, 'lift');
        const v = $('.ct-verdict');
        later(() => { if (v.isConnected) v.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }, 60);
      };
    });
    show(false);
  }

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
      w.src = `${ART}wheat-sheaf.webp`;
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
    roll.innerHTML = `${harvester()}<i class="dust"></i><i class="dust"></i><i class="dust"></i>`;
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
      page.innerHTML = `${figure('done')}${head}<h2 id="ctTitle" tabindex="-1"><span class="ct-score">${quiz.right}</span> of ${QUIZ.length}. ${verdict}</h2>
        <div class="ct-medal" aria-hidden="true">${QUIZ.map((_, i) => `<i class="${i < quiz.right ? 'got' : ''}" style="--i:${i}"></i>`).join('')}</div>
        <p>Nell gets her harvester, and the farm gets its harvests in on time.</p>
        ${quiz.earned ? `<p class="ct-earned">+${quiz.earned} XP for the class competition, plus a study grant.</p>` : '<p class="muted">XP for this lesson is earned once, the first time through.</p>'}
        <p>Want the full notes, with real Australian examples and more practice questions?</p>
        <a class="btn ct-margin" href="${MARGIN_URL}" target="_blank" rel="noopener">Open week 9 in Margin</a>`;
      wirePictures(page);
      $('.ct-next').textContent = 'Back to the farm';
      $('.ct-next').disabled = false;
      $('#ctTitle').focus({ preventScroll: true });
      if (quiz.right > 0) later(() => celebrate(quiz.right === QUIZ.length), 250);
      return;
    }
    const Q = QUIZ[quiz.k];
    page.innerHTML = `${figure('quiz')}${head}<h2 id="ctTitle" tabindex="-1">Question ${quiz.k + 1} of ${QUIZ.length}</h2>
      <p class="ct-q">${Q.q(F)}</p>
      <div class="ct-opts">${Q.o(F).map((o, i) => `<button class="ct-opt" data-i="${i}" style="--i:${i}"><span class="ltr">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}</div>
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
