// Lesson: the rate went up (WUCB105 week 3, interest rates and the RBA, and foreign exchange).
// The wireless says the cash rate has risen. Nell has a loan, some savings and a buyer overseas, so she
// hears about it three times. Every figure is made up and worked out below (tested in
// tests/rates.test.mjs); the shell is js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, choices, wireChoices, reduced } from './lesson.js';
import { paint, print, spot, slider, onSlide, seg, onSeg, meters, setMeter, say, setSay, barRow, setBar, line, px, py, chart, CHART, coin } from './lesson-kit.js';

// ---------- the story's made-up numbers ----------
export const LOAN = { owes: 200000, rate: 0.07, months: 240 };
export const SAVED = { has: 10000, rate: 0.03 };
export const RISE = 0.0025;
export const SALE = 6500; // US dollars, for gourds
export const FX = { now: 0.65, low: 0.58, high: 0.74 }; // US dollars for one Australian dollar
export const BILL = 9000; // what the gourd money has to cover
export const YEN = 150; // yen for one US dollar
export const BORROWERS = [
  // the cash rate, a bit for waiting longer, a bit for the chance of not being paid, the lender's costs and profit
  { id: 'gov', name: 'Government', parts: [4, 0.5, 0, 0], t: 'Lending to the government for ten years. It’s almost certain to pay, so there’s next to nothing extra for risk.' },
  { id: 'farm', name: 'Nell’s farm', parts: [4, 0.5, 1, 1.5], t: 'A twenty-year loan with the farm as security. If she can’t pay, the bank can sell it.' },
  { id: 'card', name: 'Credit card', parts: [4, 0, 9, 7], t: 'No security at all, lots of small balances, and some people never pay. The people who do pay cover for them.' },
];
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f3-notes';

// ---------- the sums ----------
export function repayment(owes, rate, months) {
  const r = rate / 12;
  return (owes * r * (1 + r) ** months) / ((1 + r) ** months - 1);
}
export const realApprox = (nominal, inflation) => nominal - inflation;
export const realExact = (nominal, inflation) => (1 + nominal) / (1 + inflation) - 1;
export const toAud = (usd, rate) => usd / rate;
// Swap A$ to US$ and straight back again with a dealer who takes s off each side of the middle rate.
export function roundTrip(aud, s, mid = FX.now) {
  const bid = mid * (1 - s); // the dealer buys Australian dollars
  const ask = mid * (1 + s); // and sells them
  return { bid, ask, usd: aud * bid, back: (aud * bid) / ask };
}
export function figures() {
  const pay = repayment(LOAN.owes, LOAN.rate, LOAN.months);
  const more = repayment(LOAN.owes, LOAN.rate + RISE, LOAN.months);
  const plan = (locked) => Object.fromEntries(Object.entries({ low: FX.low, now: FX.now, high: FX.high })
    .map(([k, r]) => [k, locked * toAud(SALE, FX.now) + (1 - locked) * toAud(SALE, r)]));
  return { pay, more, extra: more - pay, aud: toAud(SALE, FX.now), wait: plan(0), half: plan(0.5), lock: plan(1) };
}

// ---------- the cards ----------
const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: paint('art/boot/dusk-sky.webp', 'A wide purple and gold dusk sky over a low horizon.'),
  station: spot(`${E}station.webp`, 'An engraving of a farm with a windmill, a shed and sheep.', 'Reception: patchy.'),
  price: print(`${E}scales.webp`, 'An engraving of a grocer weighing loaves on a balance scale.', 'What’s it worth to wait?'),
  real: print(`${E}till.webp`, 'An engraving of a woman at a cafe till on a rainy evening.', 'Same coins. Smaller pie.'),
  rba: print(`${E}across-the-desk.webp`, 'An engraving of papers passing across a table.', 'Eight meetings a year.'),
  farm: paint(`${C}start-3.jpg`, 'An old tractor parked on red dirt beside a shed and timber yards.'),
  curve: paint(`${C}start-1.jpg`, 'A red dirt road curving away past a farm gate.'),
  quote: paint(`${C}crops-10.jpg`, 'A painting of a big orange pumpkin on aged paper.'),
  link: paint('art/boot/windmill.webp', 'A tall windmill turning against a blue sky with small clouds.'),
  swap: print(`${E}the-tab.webp`, 'An engraving of a smiling shopkeeper beside a counter bell.', '“No fees!” There’s a fee.'),
  choose: paint(`${C}dream-3.jpg`, 'A new harvester on the farm beside crates of produce.'),
  quiz: print(`${E}letters.webp`, 'An engraving of a tray of tied letters beside a fountain pen.', 'Three quick ones.'),
  done: paint(`${C}dream-1.jpg`, 'Curved rows of many different glowing crops at sunset.'),
};
const figure = (key) => draw(PICS[key]);

const PARTS = ['Cash rate', 'For waiting', 'For risk', 'Costs and profit'];
const MOVES = {
  up: ['The RBA lifts its target.', 'Banks pay more for overnight money.', 'Loan rates rise. So do savings rates, sometimes.', 'People borrow less and spend less.', 'Shops find it harder to put prices up, and inflation slows.'],
  hold: ['The RBA leaves its target alone.', 'Overnight money costs what it did.', 'Loan and savings rates mostly sit still.', 'Earlier changes are still working their way through.', 'It waits for the next lot of figures.'],
  down: ['The RBA cuts its target.', 'Banks pay less for overnight money.', 'Loan rates fall, and savings rates follow.', 'People borrow more and spend more.', 'Businesses get busier and hire, and prices can rise faster.'],
};
const CURVES = {
  up: { y: [3.8, 3.9, 4.0, 4.2, 4.4, 4.7], t: '<b>Normal.</b> Lending for ten years pays more than lending for three months, because more can go wrong while you wait.' },
  flat: { y: [4.2, 4.2, 4.2, 4.2, 4.2, 4.2], t: '<b>Flat.</b> No extra for waiting. Investors aren’t sure which way things are going.' },
  down: { y: [4.8, 4.7, 4.5, 4.2, 4.0, 3.8], t: '<b>Inverted.</b> Short loans pay more than long ones. Investors often expect rates to be cut, usually because they think the economy will slow.' },
};
const TERMS = [[0.25, '3 mths'], [1, ''], [2, ''], [5, '5 yrs'], [7, ''], [10, '10 yrs']];
const DEALERS = [['app', 'Online app', 0.005], ['bank', 'Bank counter', 0.03], ['air', 'Airport booth', 0.08]];

const PICKS = [
  { id: 'lock', name: 'Lock in today’s rate', sub: `AUD/USD ${FX.now}, agreed now, paid in three months`, img: `${E}across-the-desk.webp` },
  { id: 'half', name: 'Lock in half', sub: 'And take her chances with the rest', img: `${E}scales.webp` },
  { id: 'wait', name: 'Wait and see', sub: 'Swap it when it arrives', img: 'art/boot/dusk-sky.webp', paint: true },
];
const VERDICT = (F) => ({
  lock: `She knows today she’ll get <b>${money(F.lock.now)}</b>, so the ${money(BILL)} is safe. If the Australian dollar falls she’ll miss out on up to ${money(F.wait.low - F.lock.low)} extra. She grows gourds. She isn’t a currency trader.`,
  half: `A fair compromise. Whatever happens she gets at least <b>${money(F.half.high)}</b>, enough for the bills, and she still gains something if the Australian dollar falls.`,
  wait: `It could pay ${money(F.wait.low)}. It could also pay ${money(F.wait.high)}, which doesn’t cover ${money(BILL)} of bills. Same gourds, same price. The only thing that moved was the dollar.`,
});

export const QUIZ = [
  {
    q: 'A term deposit pays 5.2% and inflation is 3.4%. Roughly what is the real return?',
    o: ['8.6%', '5.2%', '3.4%', '1.8%'],
    a: 3,
    x: 'Real ≈ nominal − inflation = 5.2% − 3.4% = 1.8%. That’s how much more she can buy, not how many more dollars she has.',
  },
  {
    q: 'What does the Reserve Bank actually set?',
    o: ['Every bank’s home loan rate', 'A target for the rate on overnight loans between banks', 'The inflation rate', 'The value of the Australian dollar'],
    a: 1,
    x: 'It sets a target for the cash rate, the overnight rate between banks. Banks then choose their own loan and savings rates, and markets set the dollar.',
  },
  {
    q: 'A pump part costs US$320 and AUD/USD is 0.64. What does it cost in Australian dollars?',
    o: ['A$204.80', 'A$320', 'A$500', 'A$564'],
    a: 2,
    x: 'AUD/USD says how many US dollars one Australian dollar buys, so divide: 320 ÷ 0.64 = A$500. Multiplying gives A$204.80, which would mean our dollar was the stronger one.',
  },
];

function cards(F) {
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 3 · Interest rates and the dollar', title: 'The rate went up',
      body: `<p class="ct-lede">The wireless coughs, finds the news and says the Reserve Bank has lifted the cash rate by a quarter of a per cent. Everyone at the Galah nods. Nobody asks what it is.</p>
        ${figure('station')}
        <p>Nell has reason to. She’ll feel it three ways:</p>
        ${readout([['Farm loan', `${money(LOAN.owes)}`, 'hot'], ['Savings', money(SAVED.has)], ['Gourds sold overseas', `US${money(SALE)}`]])}
        <p>By the last card you’ll know why one announcement moves all three.</p>
        <p class="quip">In sport, the announcer has lost the page.</p>`,
    },
    {
      id: 'price', pic: 'price', kicker: 'The price of money', title: 'What’s inside an interest rate?',
      body: `<p>An <b>interest rate</b> is the price of using someone else’s money for a year. Different borrowers pay different prices.</p>
        <div class="ct-widget le-price">${seg('Who’s borrowing', BORROWERS.map((b) => [b.id, b.name]), 'b')}
          <div class="le-stack" aria-hidden="true">${PARTS.map((_, i) => `<div class="c${i + 1}"></div>`).join('')}</div>
          <div class="le-key">${PARTS.map((p, i) => `<span><i class="c${i + 1}"></i>${p} <b data-p="${i}"></b></span>`).join('')}</div>${say()}</div>
        <p>Longer loans usually cost more: a <b>term premium</b>. Riskier ones cost more too: a <b>risk premium</b>.</p>
        <p class="ct-small">The figures are made up to show the parts. Real ones move about.</p>`,
    },
    {
      id: 'real', pic: 'real', kicker: 'Nominal and real', title: 'More dollars, same pie',
      body: `<p>Dot’s pies cost $10, and Nell has $1,000 saved: a hundred pies. A year later she has more dollars, but the pies have gone up too.</p>
        <div class="ct-widget le-real">${slider('nom', 'Savings pay', 0, 10, 0.5, 5)}${slider('inf', 'Prices rise', 0, 10, 0.5, 3)}
          ${meters([['usd', 'Dollars'], ['pie', 'A pie'], ['n', 'Pies she can buy']])}${say()}</div>
        <p class="le-formula">real ≈ nominal − inflation</p>
        <p>The rate on the poster is the <b>nominal</b> rate. The <b>real</b> rate is how much more you can buy.</p>
        <details class="ct-more"><summary>The exact version</summary><p>(1 + nominal) = (1 + real) × (1 + inflation). At 5% and 3%: 1.05 ÷ 1.03 − 1 = <b>${pct(realExact(0.05, 0.03), 2)}</b>. The short cut says 2%, which is close enough for a pie.</p></details>`,
    },
    {
      id: 'rba', pic: 'rba', kicker: 'The RBA', title: 'One rate to nudge the rest',
      body: `<p>Banks lend to each other overnight. The rate on those loans is the <b>cash rate</b>. Eight times a year, the Reserve Bank’s Monetary Policy Board meets to set a target for it.</p>
        <div class="ct-widget le-rba">${seg('What the RBA does', [['down', 'Cut'], ['hold', 'Hold'], ['up', 'Raise']], 'mv')}<ol class="le-chain"></ol></div>
        <p>It’s aiming to keep inflation between <b>2 and 3 per cent</b>, with as many people in work as it can manage. It takes a year or more for a change to do its work.</p>
        <p class="ct-tip"><b>The RBA doesn’t set your loan rate.</b> Banks do. They often pass a change on, but nobody makes them. Today’s target is on the front page of rba.gov.au.</p>`,
    },
    {
      id: 'farm', pic: 'farm', kicker: 'On the farm', title: 'What it does to Nell',
      body: `<p>She owes ${money(LOAN.owes)} over 20 years at a variable ${pct(LOAN.rate)}. Suppose her bank passes on the whole change, to loans and savings both.</p>
        <div class="ct-widget le-hit">${slider('ch', 'The cash rate moves', -2, 2, 0.25, RISE * 100)}
          ${meters([['pay', 'Repayment'], ['yr', 'Loan, a year'], ['sv', 'Savings, a year']])}${say()}</div>
        <p>A quarter of a per cent sounds like nothing. On this loan it’s <b>${money(F.extra)}</b> a month.</p>
        <p class="ct-tip"><b>Say “percentage points”.</b> ${pct(LOAN.rate)} to ${pct(LOAN.rate + RISE, 2)} is up 0.25 percentage points, or 25 basis points. It isn’t “up 0.25%”.</p>
        <p>Rises help people with savings and hurt people with loans. Cuts do the reverse. Most of us are a bit of both.</p>`,
    },
    {
      id: 'curve', pic: 'curve', kicker: 'The yield curve', title: 'What next year might bring',
      body: `<p>Plot what the government pays to borrow for three months, a year, ten years, and join the dots. That’s the <b>yield curve</b>.</p>
        <div class="ct-widget le-curve">${seg('Shape', [['up', 'Normal'], ['flat', 'Flat'], ['down', 'Inverted']], 'c')}
          ${chart('Interest rate against years to repay', `<polyline points=""/>${TERMS.map(([, t], i) => `<circle data-c="${i}" r="4"/>${t ? `<text x="${Math.max(26, Math.min(CHART.w - 26, px(TERMS[i][0], 10)))}" y="${CHART.h - 7}">${t}</text>` : ''}`).join('')}<text class="s" x="10" y="12">rate</text>`)}${say()}</div>
        <p>It’s the nearest thing finance has to a weather forecast, and it’s about as reliable.</p>`,
    },
    {
      id: 'quote', pic: 'quote', kicker: 'Foreign exchange', title: 'Paid in someone else’s dollars',
      body: `<p>The overseas buyer pays <b>US${money(SALE)}</b> for the gourds. <b>AUD/USD ${FX.now}</b> means one Australian dollar buys 65 US cents. So how many of ours does she get?</p>
        <div class="ct-widget le-quote">${slider('fx', 'AUD/USD', 0.5, 0.9, 0.01, FX.now)}${barRow('get', 'Gourds bring in')}${barRow('part', 'US$200 pump part')}<p class="le-work" data-work></p>${say()}</div>
        <p>The first currency is always the “one”. Ours into theirs: multiply. Theirs into ours: <b>divide</b>.</p>
        <details class="ct-more"><summary>What if they pay in yen?</summary><p>Go through the US dollar. If AUD/USD is ${FX.now} and USD/JPY is ${YEN}, then AUD/JPY = ${FX.now} × ${YEN} = <b>${(FX.now * YEN).toFixed(1)}</b>. That’s a <b>cross rate</b>.</p></details>`,
    },
    {
      id: 'link', pic: 'link', kicker: 'Rates and the dollar', title: 'Why the dollar moves',
      body: `<p>The dollar has <b>floated</b> since December 1983: buyers and sellers set its price, not the government. When our rates rise and others don’t, investors overseas want Australian dollars to earn them. More buyers, higher price.</p>
        <div class="ct-widget le-link">${seg('The Australian dollar', [['up', 'Rises (appreciates)'], ['down', 'Falls (depreciates)']], 'd')}
          ${barRow('nell', 'Nell, selling')}${barRow('jan', 'Buying a pump')}${barRow('viv', 'A trip away')}${barRow('tour', 'Visitors coming')}${say()}</div>
        <p>It isn’t only rates. What the world pays for our iron ore and wheat matters, and so does nerves: in a panic, investors tend to sell our dollar and buy US ones.</p>`,
    },
    {
      id: 'swap', pic: 'swap', kicker: 'The spread', title: 'There and back again',
      body: `<p>Dealers buy a currency at one price, the <b>bid</b>, and sell it at a higher one, the <b>ask</b>. The gap is the <b>spread</b>, and it’s how “no commission” makes money.</p>
        <div class="ct-widget le-swap"><p class="ct-small">Try it: swap A$1,000 into US dollars, then straight back.</p>${seg('Dealer', DEALERS.map(([id, n]) => [id, n]), 'dl')}
          ${meters([['q', 'Bid / ask'], ['us', 'US$'], ['bk', 'Back in A$']])}${barRow('lost', 'Gone')}${say()}</div>
        <p class="ct-small">Example spreads. They all quote the same middle rate, US$${FX.now.toFixed(2)}.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'What about the gourd money?', choose: true,
      body: `<p>The US${money(SALE)} arrives in three months. She needs <b>${money(BILL)}</b> of it for the loan and the pump. A bank will agree on a rate now for a swap later: a <b>forward contract</b>.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

const plus = (x) => `${x >= 0 ? '+' : '−'}${money(Math.abs(x))}`;

function wire(ctx) {
  const { $, later, kick } = ctx;
  const F = figures();
  return {
    price() {
      const box = $('.le-price');
      onSeg(box, (id) => {
        const B = BORROWERS.find((b) => b.id === id);
        const total = B.parts.reduce((s, x) => s + x, 0);
        B.parts.forEach((x, i) => {
          box.querySelector(`.le-stack .c${i + 1}`).style.width = `${(x / 20) * 100}%`;
          box.querySelector(`[data-p="${i}"]`).textContent = x ? `${x}%` : 'none';
        });
        setSay(box, `<b>${total}% in all.</b> ${B.t}`);
      }, 'farm', 'b');
    },
    real() {
      const box = $('.le-real');
      let nom = 0;
      let inf = 0;
      const show = () => {
        const cash = 1000 * (1 + nom);
        const pie = 10 * (1 + inf);
        const n = cash / pie;
        setMeter(box, 'usd', money(cash));
        setMeter(box, 'pie', money(pie, true));
        setMeter(box, 'n', n.toFixed(1), n > 100.05 ? 'good' : n < 99.95 ? 'bad' : '');
        const r = realApprox(nom, inf);
        setSay(box, `Real rate: ${pct(nom)} − ${pct(inf)} = about <b>${pct(r).replace('-', '−')}</b>. ${r < 0 ? 'She has more dollars and fewer pies.' : r === 0 ? 'All that waiting for the same number of pies.' : 'More dollars, and more pies.'}`);
      };
      onSlide(box, 'nom', (v) => `${v}%`, (v) => { nom = v / 100; show(); });
      onSlide(box, 'inf', (v) => `${v}%`, (v) => { inf = v / 100; show(); });
    },
    rba() {
      const box = $('.le-rba');
      const list = box.querySelector('.le-chain');
      let run = 0;
      onSeg(box, (m) => {
        const mine = ++run; // a new pick stops the last one lighting up
        list.innerHTML = MOVES[m].map((t) => `<li>${t}</li>`).join('');
        [...list.children].forEach((li, i) => later(() => { if (mine === run) li.classList.add('lit'); }, reduced() ? 0 : 150 + i * 480));
      }, 'up', 'mv');
    },
    farm() {
      const box = $('.le-hit');
      const signed = (v) => (v === 0 ? 'not at all' : `${v > 0 ? 'up' : 'down'} ${Math.abs(v)} points`);
      onSlide(box, 'ch', signed, (v) => {
        const pay = repayment(LOAN.owes, LOAN.rate + v / 100, LOAN.months);
        const yr = (pay - F.pay) * 12;
        const sv = (SAVED.has * v) / 100;
        const cls = (x) => (x > 0.5 ? 'good' : x < -0.5 ? 'bad' : '');
        setMeter(box, 'pay', money(pay));
        setMeter(box, 'yr', plus(yr), cls(-yr));
        setMeter(box, 'sv', plus(sv), cls(sv));
        setSay(box, v === 0 ? 'Nothing changes. Enjoy it.' : v > 0 ? `She pays ${money(yr)} more on the loan and earns ${money(sv)} more on her savings. The loan wins.` : `She pays ${money(-yr)} less on the loan and earns ${money(-sv)} less on her savings. Not a bad trade.`);
      });
    },
    curve() {
      const box = $('.le-curve');
      onSeg(box, (c) => {
        const pts = CURVES[c].y.map((y, i) => [TERMS[i][0], y]);
        box.querySelector('polyline').setAttribute('points', line(pts, 10, 3, 5.4));
        pts.forEach(([x, y], i) => {
          const dot = box.querySelector(`[data-c="${i}"]`);
          dot.setAttribute('cx', px(x, 10));
          dot.setAttribute('cy', py(y, 3, 5.4));
        });
        setSay(box, CURVES[c].t);
      }, 'up', 'c');
    },
    quote() {
      const box = $('.le-quote');
      onSlide(box, 'fx', (v) => v.toFixed(2), (v) => {
        const get = toAud(SALE, v);
        const part = toAud(200, v);
        setBar(box, 'get', get / 13000, `A${money(get)}`, 'good');
        setBar(box, 'part', part / 13000, `A${money(part)}`, 'bad');
        box.querySelector('[data-work]').innerHTML = `${SALE.toLocaleString('en-AU')} ÷ ${v.toFixed(2)} = <b>A${money(get)}</b>`;
        setSay(box, v < FX.now - 0.001 ? 'A weaker Australian dollar: more for her gourds, and a dearer pump part.' : v > FX.now + 0.001 ? 'A stronger Australian dollar: less for her gourds, and a cheaper pump part.' : 'This is today’s rate. Slide it and watch both bars.');
      });
    },
    link() {
      const box = $('.le-link');
      onSeg(box, (d) => {
        const up = d === 'up';
        const set = (k, better) => setBar(box, k, better ? 0.85 : 0.3, better ? 'better' : 'worse', better ? 'good' : 'bad');
        set('nell', !up);
        set('jan', up);
        set('viv', up);
        set('tour', !up);
        setSay(box, up ? 'Good for anyone buying from overseas. Hard on anyone selling to them.' : 'Good for exporters, and for the Galah’s visitor numbers, if there are ever visitors.');
      }, 'up', 'd');
    },
    swap() {
      const box = $('.le-swap');
      onSeg(box, (id) => {
        const D = DEALERS.find((x) => x[0] === id);
        const R = roundTrip(1000, D[2]);
        setMeter(box, 'q', `${R.bid.toFixed(3)}/${R.ask.toFixed(3)}`);
        setMeter(box, 'us', money(R.usd));
        setMeter(box, 'bk', money(R.back));
        setBar(box, 'lost', (1000 - R.back) / 200, money(1000 - R.back), 'bad');
        setSay(box, id === 'air' ? 'That’s a fair bit to pay for not reading the board.' : id === 'bank' ? 'Better, but look at what else is about.' : 'The narrower the spread, the more you keep.');
        kick(box.querySelector('[data-bar]'), 'pop');
      }, 'air', 'dl');
    },
    choose() {
      const cell = (x) => `<td class="${x < BILL ? 'bad' : 'good'}">${money(x)}</td>`;
      wireChoices(ctx, (id) => `<p>${VERDICT(F)[id]}</p><h3>What she gets, in our dollars</h3>
        <div class="ct-scroll"><table class="ct-table cmp le-cmp"><tr><th>AUD/USD in 3 months</th><th>${FX.low}</th><th>${FX.now}</th><th>${FX.high}</th></tr>
        ${PICKS.map((k, i) => `<tr class="${k.id === id ? 'mine' : ''}" style="--i:${i}"><th>${k.name}</th>${cell(F[k.id].low)}${cell(F[k.id].now)}${cell(F[k.id].high)}</tr>`).join('')}</table></div>
        <p class="muted">Red is less than the ${money(BILL)} she needs. Real forward rates differ a little from today’s, because interest rates differ between the two countries.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: coin('%'), quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Next time the wireless says the rate went up, you can tell the Galah what it is. On your farm, the cash rate sets what a tractor loan costs each week.',
      url: MARGIN_URL, link: 'Open week 3 in Margin',
    },
  }, api);
}
