// Lesson: a slice of the Galah (WUCB105 week 7, equity markets).
// Dot sells shares in the Galah Roadhouse to pay for new ovens. Every figure on the cards is worked out
// below from the made-up company (tested in tests/shares.test.mjs). Shell: js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, reduced, choices, wireChoices, press } from './lesson.js';
import { seg, wireSeg, slide, slider, read, meters, say, bars, setBar, compare, minus, plus, signed } from './lesson-bits.js';

const C = 'art/concept/';
const E = 'art/tutorials/credit/';

// ---------- the story's made-up numbers ----------
export const GALAH = { shares: 10000, sold: 4000, price: 4, profit: 3200, dividend: 0.20 };
export const NELL = { cash: 2000, shares: 500 };
// Three companies to size up: price, dividend and earnings for each share.
export const FIRMS = {
  galah: { name: 'The Galah', p: 4, d: 0.20, e: 0.32 },
  bell: { name: 'Bellwether Fusion', p: 30, d: 0.30, e: 0.60 },
  rail: { name: 'Inland Rail & Freight', p: 8, d: 0.64, e: 0.80 },
};
export const COMPANY_TAX = 0.25; // the rate for smaller companies; the full rate is 30% (ATO)
export const OWED = [['Wages owed to staff', 4000], ['The bank loan', 20000]]; // paid before shareholders, in this order
// A made-up year for a made-up index of five companies: size in millions, and the year's price change.
export const INDEX = [
  { name: 'Big Bank', size: 50, r: 0.06 }, { name: 'Big Mine', size: 30, r: -0.05 },
  { name: 'Grocer', size: 12, r: 0.10 }, { name: 'Phones', size: 6, r: 0.02 }, { name: 'Tiny Tech', size: 2, r: 0.60 },
];
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f7-notes';

// ---------- the maths ----------
// Holding period return: the price change plus the dividend, as a share of what you paid.
export const hpr = (p0, p1, d) => (p1 - p0 + d) / p0;
export const divYield = (p, d) => d / p;
export const pe = (p, e) => p / e;
export const eps = () => GALAH.profit / GALAH.shares;

// $100 of company profit, paid out as a fully franked dividend to someone taxed at rate r.
export function franked(r, tc = COMPANY_TAX, profit = 100) {
  const credit = profit * tc;
  const cash = profit - credit;
  return { credit, cash, taxable: profit, due: profit * r - credit, keep: profit * (1 - r) };
}
// What's left for shareholders when everything is sold, and what each earlier claim gets.
export function lastInLine(raised) {
  let left = raised;
  const paid = OWED.map(([name, owed]) => { const got = Math.min(owed, left); left -= got; return { name, owed, got }; });
  return { paid, owners: left, each: left / GALAH.shares };
}
export function indexReturn(bySize = true) {
  const w = bySize ? INDEX.reduce((s, x) => s + x.size, 0) : INDEX.length;
  return INDEX.reduce((s, x) => s + x.r * (bySize ? x.size : 1), 0) / w;
}
// Nell's $2,000 after one year: [bad, middling, good], dividends included.
export const YEAR = { galah: [-0.6, 0.12, 0.7], index: [-0.2, 0.08, 0.22], bank: [0.04, 0.04, 0.04] };
export function plans() {
  const one = (w) => [0, 1, 2].map((k) => NELL.cash * (w.galah * YEAR.galah[k] + w.index * YEAR.index[k] + w.bank * YEAR.bank[k]));
  return {
    all: one({ galah: 1, index: 0, bank: 0 }), fund: one({ galah: 0, index: 1, bank: 0 }),
    both: one({ galah: 0.1, index: 0.9, bank: 0 }), bank: one({ galah: 0, index: 0, bank: 1 }),
  };
}

// ---------- pictures ----------
const PICS = {
  intro: { src: `${C}buildings-2.jpg`, kind: 'paint', alt: 'A stall piled high with glowing produce under festoon lights.' },
  slice: { src: `${E}across-the-desk.webp`, kind: 'print', alt: 'An engraving of two people passing a folded paper across a desk.', cap: 'Part of the business, on paper.' },
  market: { src: `${E}ledger-talk.webp`, kind: 'print', alt: 'An engraving of two men in bowler hats whispering over a ledger.', cap: 'Buyers and sellers, talking.' },
  ret: { src: `${E}adding-machine.webp`, kind: 'print', alt: 'An engraving of an old adding machine spilling paper tape.', cap: 'Two ways to earn, one sum.' },
  ratios: { src: `${E}scales.webp`, kind: 'print', alt: 'An engraving of a grocer weighing loaves on a balance scale.', cap: 'Is it worth its weight?' },
  news: { src: 'art/boot/dust-storm.webp', kind: 'paint', alt: 'A red dust cloud rolling across a blue sky.' },
  frank: { src: `${E}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into envelopes.', cap: 'One for the tax office, once.' },
  last: { src: `${E}till.webp`, kind: 'print', alt: 'An engraving of a cafe owner looking into the till after closing.', cap: 'Counting what’s left.' },
  index: { src: `${C}dream-5.jpg`, kind: 'paint', alt: 'Garden beds of pumpkins, blue beans and wheat growing side by side.' },
  choose: { src: `${C}dream-1.jpg`, kind: 'paint', alt: 'Curved rows of many different glowing crops at sunset.' },
  quiz: { src: `${E}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: 'art/boot/back-porch.webp', kind: 'paint', alt: 'A sandstone cottage with a striped verandah on a bright blue day.' },
};

// Dot's pie, with a slice out, for the progress bar.
const PIE = `<svg class="ct-harv" viewBox="0 0 72 72" aria-hidden="true"><g class="wh"><circle cx="36" cy="36" r="35" fill="none"/>
  <path d="M36 36L66 26A31 31 0 1 1 46 7z" fill="#b8702a" stroke="#4a2408" stroke-width="2" stroke-linejoin="round"/>
  <path d="M36 36L60 28A25 25 0 1 1 44 12z" fill="#eeb45c"/>
  <path d="M20 30c5-6 11-6 14-10M18 44c7 0 12-4 17-3M32 56c1-6 6-9 12-9" stroke="#8a4a14" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M41 30L52 5A33 33 0 0 1 68 21z" fill="#d8452a" stroke="#4a1408" stroke-width="2" stroke-linejoin="round"/></g></svg>`;

const c$ = (x) => money(x, true);

// ---------- the hands-on panels ----------
const arc = (from, to, r = 70) => {
  const pt = (k) => `${(90 + r * Math.sin(k * 2 * Math.PI)).toFixed(2)} ${(84 - r * Math.cos(k * 2 * Math.PI)).toFixed(2)}`;
  return `M90 84L${pt(from)}A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${pt(to)}Z`;
};
function pieBox() {
  const others = (GALAH.sold / GALAH.shares);
  return `<div class="ct-widget sh-pie"><div class="sh-pierow"><svg class="lx-svg" viewBox="0 0 180 168" role="img" aria-label="The Galah as a pie, cut between Dot, other shareholders and Nell.">
      <circle cx="90" cy="84" r="78" fill="#8a4a14"/><path d="${arc(others, 0.99999)}" fill="#eeb45c"/><path data-others d="" fill="#c98540"/><path data-nell d="" fill="#b6ff6a" stroke="#23180f" stroke-width="1.5"/></svg>
      <ul class="lx-key"><li><i style="background:#eeb45c"></i>Dot, ${pct(1 - others)}</li><li><i style="background:#c98540"></i>Others, <span data-read="others"></span></li><li><i style="background:#b6ff6a"></i>Nell, <span data-read="nell"></span></li></ul></div>
    ${slide('n', 'Shares Nell buys', { min: 100, max: 2000, step: 100, value: NELL.shares })}
    ${meters([['She pays', 'cost'], ['Her votes', 'votes'], ['Dividends', 'div']])}</div>`;
}

function marketBox() {
  return `<div class="ct-widget sh-market"><div class="lx-tiles two"><button data-m="1" aria-pressed="false">Dot sells Nell brand-new shares</button><button data-m="2" aria-pressed="false">Nell sells her shares to Kev</button></div>
    <div class="sh-tills"><div data-t="galah"><span>The Galah’s till</span><b>$0</b><div class="ct-fx"></div></div><div data-t="nell"><span>Nell’s pocket</span><b>${money(NELL.cash)}</b><div class="ct-fx"></div></div></div>
    ${say('Try it: do them in order, and watch who gets the money.')}</div>`;
}

function returnBox() {
  return `<div class="ct-widget sh-ret">${slide('p', 'She sells at', { min: 2, max: 6, step: 0.2, value: 4.6 })}
    ${seg('d', 'Dividend', [['0.2', '20c dividend'], ['0', 'No dividend this year']], 0)}
    <div class="rk-row"><span class="nm">Price change</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>
    <div class="rk-row"><span class="nm">Dividend</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>
    <p class="rk-sum" data-read="sum" aria-live="polite"></p></div>`;
}

function ratioBox() {
  return `<div class="ct-widget sh-ratio">${seg('k', 'Which ratio', [['y', 'Dividend yield'], ['pe', 'P/E ratio']], 0)}
    ${bars(Object.entries(FIRMS).map(([id, f]) => [id, f.name]))}${say()}</div>`;
}

const NEWS = [
  { t: 'New ovens double the pie trade', r: 0.15, x: 'More profit expected from here on, so each slice is worth more.' },
  { t: 'A bypass will take the trucks round town', r: -0.25, x: 'Fewer customers expected. The price drops today, though the bypass is two years off.' },
  { t: 'The cash rate goes up', r: -0.05, x: 'Safe money now pays more, so shares have to be a bit cheaper to tempt anyone.' },
  { t: 'Dot wins the pie contest, as everyone expected', r: 0, x: 'Good news, but no surprise. It was already in the price.' },
];
function newsBox() {
  return `<div class="ct-widget sh-news"><p class="ct-small">Try it: tap a headline.</p><div class="lx-tiles">${NEWS.map((n, i) => `<button data-i="${i}" aria-pressed="false">${n.t}</button>`).join('')}</div>
    <div class="sh-tick"><span>Galah shares</span><b data-read="p">${c$(GALAH.price)}</b><em data-read="d">&nbsp;</em></div>${say()}</div>`;
}

function frankBox() {
  return `<div class="ct-widget sh-frank"><p class="ct-small">Try it: pick the shareholder’s own tax rate.</p>${seg('r', 'Tax rate', [['0', '0%'], ['0.15', '15%'], ['0.3', '30%'], ['0.45', '45%']], 2)}
    <div class="sh-flow"><div class="a"><span>Dividend paid</span><b>$75</b></div><div class="b"><span>Franking credit</span><b>$25</b></div></div>
    <dl class="ct-readout"><div><dt>Tax on the $100 of profit</dt><dd data-read="tax"></dd></div><div><dt>Less the credit</dt><dd>−$25</dd></div><div><dt data-read="lab"></dt><dd data-read="due"></dd></div></dl>${say()}</div>`;
}

function lineBox() {
  return `<div class="ct-widget sh-line">${slide('a', 'Everything the Galah owns sells for', { min: 0, max: 60000, step: 2000, value: 40000 })}
    ${bars([['0', OWED[0][0]], ['1', OWED[1][0]], ['own', 'Shareholders']])}${say()}</div>`;
}

function indexBox() {
  const top = Math.max(...INDEX.map((x) => x.size));
  return `<div class="ct-widget sh-index"><div class="sh-cols">${INDEX.map((x) => `<div><i style="--h:${Math.max(6, (x.size / top) * 100)}px" class="${x.r < 0 ? 'neg' : ''}"></i><b>${plus(x.r)}</b><span>${x.name}</span></div>`).join('')}</div>
    <p class="ct-small">The taller the bar, the bigger the company. The figure is its year.</p>
    ${seg('w', 'How to average', [['eq', 'Count them all the same'], ['size', 'Count big ones more']], 0)}
    <div class="bn-total"><span>The market’s year</span><b data-read="r"></b></div>${say()}</div>`;
}

const PICKS = [
  { id: 'all', name: 'All in the Galah', sub: 'Back the pies', img: `${C}buildings-11.jpg`, paint: true },
  { id: 'fund', name: 'All in an index fund', sub: 'A sliver of 200 companies', img: `${C}dream-5.jpg`, paint: true },
  { id: 'both', name: 'Mostly the fund, a little Galah', sub: `${money(NELL.cash * 0.9)} and ${money(NELL.cash * 0.1)}`, img: `${C}dream-1.jpg`, paint: true },
  { id: 'bank', name: 'Leave it in the bank', sub: `${pct(YEAR.bank[0])} interest`, img: `${E}wheat-silo.webp` },
];
const VERDICT = {
  all: (F) => `The biggest upside, and the biggest hole: a bad year takes ${money(-F.all[0])} of her ${money(NELL.cash)}. Everything rides on one kitchen, and it’s in the same town as her farm. If the trucks stop coming, both suffer at once.`,
  fund: (F) => `One purchase, hundreds of companies. No single flop can sink her. The whole market can still fall, and a bad year costs ${money(-F.fund[0])}, but she has ten years to wait it out.`,
  both: (F) => `She’s spread out, and still gets to argue with Dot about the pastry at the annual meeting. If the Galah shuts, it costs her ${money(NELL.cash * 0.1)} at most. A bad year for both costs ${money(-F.both[0])}.`,
  bank: () => 'She can’t lose dollars this way, and if she needed the money next year it would be the sensible pick. Over ten years, the price of safety is probably a smaller pile, and rising prices nibble at it.',
};

export const QUIZ = [
  {
    q: 'Nell buys a share for $10. A year later she has been paid a 50c dividend and sells it for $11. What is her holding period return?',
    o: ['5%', '10%', '15%', '13.6%'],
    a: 2,
    x: '($11 − $10 + $0.50) ÷ $10 = 15%. Count the dividend as well as the price change, and divide by what she paid, not what she sold for.',
  },
  {
    q: 'A company’s shares sell for $18 and it earns $1.20 a share. What is its P/E ratio?',
    o: ['15', '6.7', '21.6', '16.8'],
    a: 0,
    x: '$18 ÷ $1.20 = 15. Investors are paying $15 for each $1 of yearly profit.',
  },
  {
    q: 'Nell sells her Galah shares to Kev on the share market for $2,300. How much of that goes to the Galah?',
    o: ['All of it', 'The $300 gain', 'Half of it', 'None of it'],
    a: 3,
    x: 'That’s the secondary market: one investor paying another. The company only raises money when it issues new shares, such as in an IPO.',
  },
];

function cards() {
  const G = GALAH;
  const Y = divYield(G.price, G.dividend);
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 7 · Shares', title: 'A slice of the Galah',
      body: `<p class="ct-lede">Dot wants new ovens for the Galah Roadhouse. The old one has two settings, off and cremate. New ones cost ${money(G.sold * G.price)}.</p>
        <p>She could borrow the money, but then she’d owe repayments every month, busy or quiet. So she tries something else: she cuts the business into ${G.shares.toLocaleString('en-AU')} equal slices, keeps ${(G.shares - G.sold).toLocaleString('en-AU')}, and sells the rest.</p>
        ${readout([['Slices (shares)', G.shares.toLocaleString('en-AU')], ['For sale', G.sold.toLocaleString('en-AU')], ['Price each', c$(G.price)], ['Raised for ovens', money(G.sold * G.price), 'good']])}
        <p>Nell has ${money(NELL.cash)} she won’t need for ten years. Is a slice of the Galah a good place for it?</p>
        <p class="ct-small">The numbers are made up. A real roadhouse would be far too small for the share market, but the ideas are the same as for a big company.</p>`,
    },
    {
      id: 'slice', pic: 'slice', kicker: 'What a share is', title: 'You own a bit of it',
      body: `<p>A <b>share</b> makes you a part-owner. You get a vote at the annual meeting and a share of any profit that’s paid out, which is called a <b>dividend</b>.</p>
        ${pieBox()}
        <p>The Galah made ${money(G.profit)} this year after tax. It pays out ${money(G.dividend * G.shares)} (${Math.round(G.dividend * 100)}c a share) and keeps the rest to grow.</p>
        <p class="ct-tip"><b>Dividends aren’t promised.</b> In a bad year Dot can pay nothing, and Nell can’t complain. Well, she can.</p>`,
    },
    {
      id: 'market', pic: 'market', kicker: 'Primary and secondary', title: 'Who gets the money?',
      body: `<p>There are two ways to buy a share, and they send your money to very different places.</p>
        ${marketBox()}
        <p>The first sale of new shares to the public is an <b>initial public offering</b> (IPO). That’s the <b>primary market</b>. After that, investors trade with each other on the <b>secondary market</b>. In Australia that’s mostly the Australian Securities Exchange (ASX).</p>
        <p class="ct-tip"><b>So why does Dot care about the price later?</b> She still owns most of the shares, and a good price makes it easier to sell more one day.</p>`,
    },
    {
      id: 'return', pic: 'ret', kicker: 'Measuring return', title: 'Two ways to earn',
      body: `<p>Shares can pay you twice: the <b>dividend</b>, and a <b>capital gain</b> if you sell for more than you paid. Nell bought at ${c$(G.price)}. A year goes by.</p>
        ${returnBox()}
        <p class="rk-formula">Return = (P<sub>1</sub> − P<sub>0</sub> + D) ÷ P<sub>0</sub></p>
        <p>That’s the <b>holding period return</b>. Always divide by what you <b>paid</b>.</p>`,
    },
    {
      id: 'ratios', pic: 'ratios', kicker: 'Sizing up a share', title: 'Is $4 a lot?',
      body: `<p>A ${c$(4)} share isn’t “cheaper” than a ${c$(30)} one. It depends what comes with it. Two quick ratios help.</p>
        ${ratioBox()}
        <p><b>Dividend yield</b> is the dividend divided by the price: for the Galah, ${Math.round(G.dividend * 100)}c ÷ ${c$(G.price)} = ${pct(Y)}.</p>
        <p><b>P/E</b> is the price divided by earnings per share: ${c$(G.price)} ÷ ${Math.round(eps() * 100)}c = ${pe(G.price, eps())}. Buyers pay ${c$(pe(G.price, eps()))} for each $1 of yearly profit.</p>
        <p class="ct-tip"><b>Neither one says “buy”.</b> A high yield can just mean the price has crashed. A high P/E can mean big hopes, or silly ones.</p>`,
    },
    {
      id: 'news', pic: 'news', kicker: 'Why prices move', title: 'The price is a guess about later',
      body: `<p>Nobody pays for last year’s pies. They pay for the profit they <b>expect</b>, so the price moves when expectations do.</p>
        ${newsBox()}
        <p>This is the idea behind <b>efficient markets</b>: known news is already in the price, so only surprises move it. It’s also why beating the market is so hard.</p>`,
    },
    {
      id: 'franking', pic: 'frank', kicker: 'Franking credits', title: 'Taxed once, not twice',
      body: `<p>The Galah pays tax on its profit before Dot pays a dividend. If Nell paid full tax on that dividend too, the same dollar would be taxed twice. So Australia sends the dividend with a <b>franking credit</b>: a receipt for the tax already paid.</p>
        <p>Take $100 of profit. The company pays ${pct(COMPANY_TAX)} tax, $25, and $75 goes to the shareholder.</p>
        ${frankBox()}
        <p class="ct-small">For Australian residents, with a fully franked dividend, leaving out the Medicare levy. Smaller companies pay 25% tax and bigger ones 30%.</p>`,
    },
    {
      id: 'last', pic: 'last', kicker: 'The risk', title: 'Last in the queue',
      body: `<p>Owners get the good years. They also go last in the bad ones. If the Galah shut for good, everything would be sold, and the money handed out in order.</p>
        ${lineBox()}
        <p>The good news is that Nell can’t lose more than she paid. Nobody can come after her farm for the Galah’s debts. That’s <b>limited liability</b>.</p>
        <p class="ct-tip"><b>Last in the queue is why shares should pay more over time.</b> People want a reward for standing there.</p>`,
    },
    {
      id: 'index', pic: 'index', kicker: 'The index', title: 'How did “the market” do?',
      body: `<p>When the news says the market rose, it means an <b>index</b>: a scoreboard of many companies at once. Australia’s best known is the S&amp;P/ASX 200, which follows about 200 of the largest companies on the ASX.</p>
        ${indexBox()}
        <p>An <b>index fund</b> simply buys the lot, so your return is the market’s, less a small fee. No genius required.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'What should Nell do?', choose: true,
      body: `<p>${money(NELL.cash)}, and she won’t need it for <b>ten years</b>. Pick one.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, later, kick, coins, floatText } = ctx;
  return {
    slice() {
      const box = $('.sh-pie');
      const input = slider(box, 'n');
      const others = GALAH.sold / GALAH.shares;
      const show = () => {
        const n = Number(input.value);
        const w = n / GALAH.shares;
        box.querySelector('[data-nell]').setAttribute('d', arc(0, w, 76));
        box.querySelector('[data-others]').setAttribute('d', arc(w, others));
        read(box, 'n', n.toLocaleString('en-AU'));
        read(box, 'nell', pct(w)); read(box, 'others', pct(others - w));
        read(box, 'cost', money(n * GALAH.price)); read(box, 'votes', pct(w)); read(box, 'div', `${money(n * GALAH.dividend)}/yr`);
      };
      input.oninput = show;
      show();
    },

    market() {
      const box = $('.sh-market');
      const btns = [...box.querySelectorAll('[data-m]')];
      const till = (id, x) => { box.querySelector(`[data-t="${id}"] b`).textContent = money(x); };
      const fx = (id) => box.querySelector(`[data-t="${id}"] .ct-fx`);
      const sale = 2300;
      btns[0].onclick = () => {
        press(btns, btns[0]);
        till('galah', NELL.cash); till('nell', 0);
        coins(fx('galah'), 5, 'in'); floatText(fx('galah'), `+${money(NELL.cash)}`, 'in');
        read(box, 'say', `<b>Primary market.</b> The Galah gets ${money(NELL.cash)} towards its ovens. Nell gets ${NELL.shares} new shares.`);
        btns[1].disabled = false;
      };
      btns[1].onclick = () => {
        press(btns, btns[1]);
        till('galah', NELL.cash); till('nell', sale);
        coins(fx('nell'), 5, 'in'); floatText(fx('nell'), `+${money(sale)}`, 'in');
        read(box, 'say', `<b>Secondary market.</b> Kev pays Nell ${money(sale)} and takes over her slice. The Galah gets nothing: it just has a new part-owner, with ice cream on his sleeve.`);
      };
      btns[1].disabled = true;
    },

    return() {
      const box = $('.sh-ret');
      const input = slider(box, 'p');
      const rows = [...box.querySelectorAll('.rk-row')];
      let d = 0.2;
      const bar = (r, x) => {
        r.classList.toggle('loss', x < -1e-9);
        r.querySelector('.fl').style.transform = `scaleX(${x / 0.5})`;
        r.querySelector('.vl').textContent = plus(x);
      };
      const show = () => {
        const p = Number(input.value);
        read(box, 'p', c$(p));
        bar(rows[0], (p - GALAH.price) / GALAH.price);
        bar(rows[1], d / GALAH.price);
        const r = hpr(GALAH.price, p, d);
        read(box, 'sum', `(${p.toFixed(2)} − ${GALAH.price.toFixed(2)} + ${d.toFixed(2)}) ÷ ${GALAH.price.toFixed(2)} = <b>${minus(r)}</b><br>On ${NELL.shares} shares, that’s ${signed(r * NELL.cash)}.`);
      };
      input.oninput = show;
      wireSeg(box, 'd', (v) => { d = Number(v); show(); });
      later(show, reduced() ? 0 : 250);
      show();
    },

    ratios() {
      const box = $('.sh-ratio');
      const show = (k) => {
        for (const [id, f] of Object.entries(FIRMS)) {
          const v = k === 'y' ? divYield(f.p, f.d) : pe(f.p, f.e);
          setBar(box, id, k === 'y' ? v / 0.1 : v / 55, k === 'y' ? pct(v) : v.toFixed(1).replace('.0', ''));
        }
        read(box, 'say', k === 'y' ? 'The railway pays the most income for each dollar. Bellwether pays almost none.'
          : 'Buyers pay $50 for each $1 Bellwether earns. They’re expecting it to grow a lot. It had better.');
      };
      wireSeg(box, 'k', show);
      later(() => show('y'), reduced() ? 0 : 250);
    },

    news() {
      const box = $('.sh-news');
      const btns = [...box.querySelectorAll('[data-i]')];
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          const n = NEWS[Number(b.dataset.i)];
          read(box, 'p', c$(GALAH.price * (1 + n.r)));
          read(box, 'd', n.r ? `${n.r > 0 ? '▲' : '▼'} ${pct(Math.abs(n.r))}` : 'no change', n.r > 0 ? 'up' : n.r < 0 ? 'down' : '');
          read(box, 'say', n.x);
          kick(box.querySelector('.sh-tick'), 'pop');
        };
      });
    },

    franking() {
      const box = $('.sh-frank');
      const show = (r) => {
        const f = franked(r);
        read(box, 'tax', money(100 * r));
        read(box, 'lab', f.due < 0 ? 'Refund' : 'Still to pay');
        read(box, 'due', money(Math.abs(f.due)));
        read(box, 'say', `Keeps ${money(f.keep)} of the $100 in all: ${r === 0 ? 'no tax at all, because the credit is refunded.' : `taxed at ${pct(r)}, exactly once.`}`);
      };
      wireSeg(box, 'r', (v) => show(Number(v)));
      show(0.3);
    },

    last() {
      const box = $('.sh-line');
      const input = slider(box, 'a');
      const show = () => {
        const R = lastInLine(Number(input.value));
        read(box, 'a', money(Number(input.value)));
        R.paid.forEach((p, i) => setBar(box, String(i), p.got / 36000, money(p.got), p.got >= p.owed ? 'win' : ''));
        setBar(box, 'own', R.owners / 36000, money(R.owners));
        read(box, 'say', R.owners > 0 ? `Everyone owed is paid in full. Each share gets ${c$(R.each)}, and Nell’s ${NELL.shares} get ${money(R.each * NELL.shares)}. She paid ${money(NELL.cash)}.`
          : `Nothing left for the owners. Nell loses her ${money(NELL.cash)}, and not a cent more.`);
      };
      input.oninput = show;
      show();
    },

    index() {
      const box = $('.sh-index');
      const show = (w) => {
        const r = indexReturn(w === 'size');
        read(box, 'r', plus(r));
        kick(box.querySelector('.bn-total'), 'pop');
        read(box, 'say', w === 'size' ? 'This is how the ASX 200 works: by the value of the shares people can trade. Tiny Tech hardly moves it, however wild its year.'
          : 'A plain average lets Tiny Tech’s amazing year drag the lot up. But hardly any money was in Tiny Tech.');
      };
      wireSeg(box, 'w', show);
      show('eq');
    },

    choose() {
      const F = plans();
      wireChoices(ctx, (id) => `<p>${VERDICT[id](F)}</p><h3>One year from now</h3>
        ${compare(['Plan', 'Bad year', 'So-so', 'Good year'], PICKS.map((k) => ({ id: k.id, cells: [k.name, ...F[k.id].map((x) => signed(x))], bad: F[k.id][0] < -500 ? [1] : [] })), id)}
        <p class="muted">Made-up years, with dividends counted. Buying shares usually costs a broker’s fee as well, which bites hardest on small amounts.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(), pics: PICS, wire, rider: PIE, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'The ovens arrive on a Tuesday and Dot’s first pie sells before it’s cool. On your own farm the Market does the same thing: prices move with what everyone is growing, so don’t bet the paddock on one crop.',
      url: MARGIN_URL, link: 'Open week 7 in Margin',
    },
  }, api);
}
