// Lesson: lending to the railway (WUCB105 week 6, debt markets: bonds).
// The town is selling bonds to build the Railway halt, and Nell has $1,000 to lend. Every figure on the
// cards is worked out below from the made-up terms (tested in tests/bonds.test.mjs). Shell: js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, reduced, choices, wireChoices, press } from './lesson.js';
import { seg, wireSeg, slide, slider, read, meters, say, bars, setBar, compare, minus, plus } from './lesson-bits.js';

const C = 'art/concept/';
const E = 'art/tutorials/credit/';

// ---------- the story's made-up numbers ----------
export const BOND = { face: 1000, coupon: 0.05, years: 3 };
export const JUNK = { coupon: 0.10, recover: 0.3 }; // Bellwether's bond, and what's left if it goes bust after a year
export const LONG = 10; // years on the long bond Nell could buy instead
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f6-notes';

// ---------- the maths ----------
// What a single payment n years away is worth today, when the market wants a return of y.
export const pv = (amount, n, y) => amount / (1 + y) ** n;

// A bond's price: every coupon and the face value, each brought back to today at the market's rate.
export function price({ face, coupon, years }, y) {
  let sum = pv(face, years, y);
  for (let n = 1; n <= years; n++) sum += pv(face * coupon, n, y);
  return sum;
}
export const currentYield = (bond, p) => (bond.face * bond.coupon) / p;

// What Nell holds after three years for each choice: coupons kept in the tin, plus what the bond is
// worth then, if market rates stay at 5% and if they have gone up to 7%.
export function outcomes() {
  const n = BOND.years;
  const c = BOND.face * BOND.coupon * n;
  const later = (y) => c + price({ ...BOND, years: LONG - n }, y);
  return {
    town: { calm: c + BOND.face, up: c + BOND.face, worst: c + BOND.face },
    long: { calm: later(0.05), up: later(0.07), worst: later(0.07) },
    junk: { calm: BOND.face * (1 + JUNK.coupon * n), up: BOND.face * (1 + JUNK.coupon * n), worst: BOND.face * (JUNK.coupon + JUNK.recover) },
    tin: { calm: BOND.face, up: BOND.face, worst: BOND.face },
  };
}

// ---------- pictures ----------
const PICS = {
  intro: { src: 'art/boot/panorama.webp', kind: 'paint', alt: 'The homestead and its red dirt track under a wide blue sky.' },
  iou: { src: `${E}across-the-desk.webp`, kind: 'print', alt: 'An engraving of two people passing a folded paper across a desk.', cap: 'One IOU, signed and sealed.' },
  wait: { src: `${E}diary.webp`, kind: 'print', spot: true, small: true, alt: 'An engraving of a desk calendar and a pencil.', cap: 'Not yet.' },
  pv: { src: `${E}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into envelopes at a kitchen table.', cap: 'Some for now, some for later.' },
  price: { src: `${E}adding-machine.webp`, kind: 'print', alt: 'An engraving of an old adding machine spilling paper tape.', cap: 'Four payments, four small sums.' },
  seesaw: { src: `${E}scales.webp`, kind: 'print', alt: 'An engraving of a grocer weighing loaves on a balance scale.', cap: 'One side up, the other side down.' },
  time: { src: 'art/boot/dusk-sky.webp', kind: 'paint', alt: 'A long violet and orange dusk over far-off ranges.' },
  yields: { src: `${E}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Three numbers, all called “the rate”.' },
  credit: { src: `${E}ledger-talk.webp`, kind: 'print', alt: 'An engraving of two men in bowler hats whispering over a huge ledger.', cap: '“Good for it, is he?”' },
  choose: { src: `${C}start-1.jpg`, kind: 'paint', alt: 'A small empty timber stand beside a red dirt road, waiting for something to happen.' },
  quiz: { src: `${E}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: `${C}dream-2.jpg`, kind: 'paint', alt: 'A tidy iron shed lit up at golden hour, with gardens all around it.' },
};
const figure = (key) => draw(PICS[key]);

// A little steam engine for the progress bar.
const ENGINE = `<svg class="ct-harv" viewBox="0 0 130 72" aria-hidden="true">
  <path d="M84 24V9h10v15z" fill="#3a2a18"/><path d="M80 9h18" stroke="#3a2a18" stroke-width="4" stroke-linecap="round"/>
  <rect x="40" y="22" width="66" height="26" rx="12" fill="#6f8f5a" stroke="#2a1d12" stroke-width="1.5"/>
  <path d="M58 22v26M74 22v26" stroke="#ffd27a" stroke-width="2.5"/>
  <path d="M12 10h34v40H12z" fill="#b8412a" stroke="#2a1d12" stroke-width="1.5"/><path d="M8 9h42" stroke="#3a2a18" stroke-width="5" stroke-linecap="round"/>
  <rect x="20" y="17" width="17" height="14" rx="2" fill="#ffd27a"/>
  <path d="M10 50h100l10 12H98" fill="#3a2a18"/>
  ${[24, 58, 88].map((x) => `<g class="wh"><circle cx="${x}" cy="58" r="11" fill="#2a1d12"/><circle cx="${x}" cy="58" r="8" fill="none" stroke="#c9b98f" stroke-width="2"/><path d="M${x - 8} 58h16M${x} 50v16" stroke="#c9b98f" stroke-width="1.6"/></g>`).join('')}
  <circle class="trim" cx="106" cy="35" r="4" fill="#b6ff6a"/></svg>`;

// ---------- the hands-on panels ----------
const c$ = (x) => money(x, true);

// The bond itself: a certificate with a ticket (coupon) to tear off each year.
function certBox() {
  const pay = BOND.face * BOND.coupon;
  return `<div class="ct-widget bn-cert"><div class="bn-paper"><b>Railway Halt Bond</b><span>Pays the holder ${money(BOND.face)} in ${BOND.years} years</span>
      <div class="bn-tix">${[1, 2, 3].map((y) => `<i data-y="${y}"><small>Year ${y}</small>${money(pay)}</i>`).join('')}<i data-y="face" class="big"><small>Year ${BOND.years}</small>${money(BOND.face)}</i></div></div>
    <div class="bn-foot"><p data-read="say" aria-live="polite">Four tickets, all still attached.</p><div class="ct-fx"></div><button class="btn small" data-go>Next year</button></div></div>`;
}

function shrinkBox() {
  return `<div class="ct-widget bn-shrink"><p class="ct-small">Try it: how long until the ${money(BOND.face)} arrives, and what could Nell earn elsewhere?</p>
    ${slide('n', 'Years to wait', { min: 0, max: 20, step: 1, value: 3 })}
    ${seg('y', 'Market rate', [[0.03, '3%'], [0.05, '5%'], [0.08, '8%']], 1)}
    <div class="bn-note"><div class="bn-bank" data-note><span data-read="worth"></span></div></div>
    <p class="rk-sum" data-read="sum" aria-live="polite"></p></div>`;
}

function stackBox() {
  return `<div class="ct-widget bn-stack">${seg('y', 'Market rate', [[0.03, 'Market pays 3%'], [0.05, '5%'], [0.07, '7%']], 1)}
    ${bars([['1', 'Year 1 coupon'], ['2', 'Year 2 coupon'], ['3', 'Year 3 coupon'], ['f', `${money(BOND.face)} at the end`]])}
    <div class="bn-total"><span>Worth today</span><b data-read="total"></b></div>${say()}</div>`;
}

function seesawBox() {
  return `<div class="ct-widget bn-see"><svg class="lx-svg" viewBox="0 0 320 170" role="img" aria-label="A seesaw with market rates on one end and the bond's price on the other.">
      <path d="M160 96l26 58h-52z" fill="#8a5a2a"/><path d="M60 156h200" stroke="rgba(255,240,220,.3)" stroke-width="2"/>
      <g class="plank"><rect x="18" y="88" width="284" height="10" rx="5" fill="#c9781e"/>
        <g class="hold"><circle cx="52" cy="58" r="29" fill="#a8301c"/><text x="52" y="53">Rates</text><text x="52" y="70" class="n" data-read="rate"></text></g>
        <g class="hold"><circle cx="268" cy="58" r="29" fill="#4f7f2a"/><text x="268" y="53">Price</text><text x="268" y="70" class="n" data-read="p"></text></g></g></svg>
    ${slide('y', 'Market rate', { min: 1, max: 9, step: 0.5, value: 5 })}${say()}</div>`;
}

const TERMS = [1, 3, 10, 30];
function swingBox() {
  return `<div class="ct-widget bn-swing">${seg('d', 'What rates do', [[0.01, 'Rates go up 1 point'], [-0.01, 'Rates go down 1 point']], 0)}
    ${TERMS.map((n) => `<div class="rk-row" data-n="${n}"><span class="nm">${n} year${n > 1 ? 's' : ''} left</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>`).join('')}
    ${say()}</div>`;
}

const SOLD = [['0.07', 'Below $1,000'], ['0.05', 'Exactly $1,000'], ['0.03', 'Above $1,000']];
function yieldBox() {
  return `<div class="ct-widget bn-yield"><p class="ct-small">Try it: what did the buyer pay for the bond?</p>${seg('y', 'Price paid', SOLD, 0)}
    ${bars([['c', 'Coupon rate'], ['cur', 'Current yield'], ['ytm', 'Yield to maturity']])}${say()}</div>`;
}

const LADDER = [
  { id: 'gov', name: 'The Commonwealth', y: 0.04, t: 'It can raise taxes to pay you back, so lenders ask for the least. Its bonds are sold by the Australian Office of Financial Management (AOFM).' },
  { id: 'state', name: 'A state', y: 0.045, t: 'Nearly as safe. State borrowing arms sell these, and traders call them “semis”, short for semi-government.' },
  { id: 'corp', name: 'A solid company', y: 0.06, t: 'Companies can fail, so lenders want a bit more. A ratings agency gives it a decent grade.' },
  { id: 'bell', name: 'Bellwether Holdings', y: JUNK.coupon, t: 'A low rating and a very high rate. The extra isn’t a gift. It’s what lenders demand for the real chance of not being paid back.' },
];
function ladderBox() {
  return `<div class="ct-widget bn-ladder"><p class="ct-small">Try it: tap a borrower.</p>
    <div class="lx-tiles two">${LADDER.map((l) => `<button data-id="${l.id}" aria-pressed="false">${l.name}<b>${pct(l.y)}</b></button>`).join('')}</div>${say('Four borrowers, four rates.')}</div>`;
}

const PICKS = [
  { id: 'town', name: 'The town’s 3-year bond', sub: `${pct(BOND.coupon)} a year, repaid in year 3`, img: `${C}buildings-10.jpg`, paint: true },
  { id: 'long', name: `A ${LONG}-year government bond`, sub: `${pct(BOND.coupon)} a year, sold after 3 years`, img: `${E}station.webp` },
  { id: 'junk', name: 'Bellwether’s 3-year bond', sub: `${pct(JUNK.coupon)} a year. Ten!`, img: `${E}the-tab.webp` },
  { id: 'tin', name: 'The biscuit tin', sub: 'No interest, no paperwork', img: `${E}till.webp` },
];
const verdict = (F) => ({
  town: `<b>A neat fit.</b> The bond ends in the very year Nell needs the money, so it doesn’t matter what rates do in between. She collects ${money(F.town.calm - BOND.face)} in coupons and gets her ${money(BOND.face)} back, as long as the town pays.`,
  long: `Safe borrower, wrong length. In year 3 she has to <b>sell</b> it, at whatever it fetches that day. If rates have risen to 7%, she ends up with ${money(F.long.up)} in all, ${money(F.town.up - F.long.up)} less than the town’s bond. If rates had fallen, she’d have come out ahead. That’s interest rate risk, both ways.`,
  junk: `If Bellwether pays, she’s well ahead with ${money(F.junk.calm)}. If it goes bust after a year and pays back 30c in the dollar, she has ${money(F.junk.worst)}, and no pump. The 10% is a price for that risk, not a bonus.`,
  tin: `Nothing can go wrong, and nothing goes right. She has the same ${money(BOND.face)} in three years, but prices will have crept up, so it buys less pump.`,
});

export const QUIZ = [
  {
    q: 'Stan owns a bond paying a 4% coupon. New bonds just like it now pay 6%. What has happened to the price of Stan’s bond?',
    o: ['It has gone up, because 4% is safer', 'It has fallen below face value', 'It hasn’t changed, because the coupon is fixed', 'It has fallen to zero'],
    a: 1,
    x: 'Nobody pays full price for 4% when 6% is on offer. The price falls until a buyer at the new price earns 6% too.',
  },
  {
    q: 'A bond pays no coupons, just $1,000 in two years. If the market wants 6% a year, what is it worth today?',
    o: ['$940.00', '$880.00', '$890.00', '$1,123.60'],
    a: 2,
    x: '$1,000 ÷ 1.06² = $1,000 ÷ 1.1236 = $890.00. Dividing twice matters: taking off 12% in one go gives $880, which is too little.',
  },
  {
    q: 'A $1,000 bond with a 5% coupon sells today for $950. What is its current yield?',
    o: ['5.26%', '5.00%', '4.75%', '10.26%'],
    a: 0,
    x: 'The coupon is $50 a year, and $50 ÷ $950 = 5.26%. Divide by the price today, not the face value.',
  },
];

function cards(F) {
  const P7 = price(BOND, 0.07);
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 6 · Bonds', title: 'Lending to the railway',
      body: `<p class="ct-lede">Glowstead wants a Railway halt: a platform, a bench and a sign, so that the 4.10 has a reason to slow down. The town hasn’t got the money, so it’s asking to borrow it, ${money(BOND.face)} at a time.</p>
        <p>Each lender gets a certificate. It’s called a <b>bond</b>, and it’s an IOU with rules.</p>
        ${readout([['You lend (face value)', money(BOND.face)], ['Interest (coupon)', `${pct(BOND.coupon)}, ${money(BOND.face * BOND.coupon)} a year`], ['You get it back (maturity)', `in ${BOND.years} years`], ['Selling them', 'Stan Whitlow, stationmaster', 'good']])}
        <p>Nell has ${money(BOND.face)} set aside for a new pump she’ll need in ${BOND.years} years. Should she lend it to the town until then?</p>
        <p class="quip">Stan has been stationmaster for twenty-two years. There is no station. He’d like to fix that.</p>`,
    },
    {
      id: 'iou', pic: 'iou', kicker: 'How a bond works', title: 'An IOU with tickets on it',
      body: `<p>Bonds used to be printed with paper tickets. Every year you tore one off and swapped it for your interest, which is why the interest is still called a <b>coupon</b>.</p>
        ${certBox()}
        <p>The coupon never changes. Neither does the ${money(BOND.face)} at the end. Remember that, because in a minute everything else will.</p>
        <p class="ct-tip"><b>A bond is a loan, and a share is a slice.</b> Bondholders are lenders. They get paid before shareholders, but they don’t get any extra if business booms.</p>`,
    },
    {
      id: 'pv', pic: 'pv', kicker: 'Present value', title: 'Money later is worth less',
      body: `<p>Would you rather have ${money(BOND.face)} today, or in three years? Today, of course: you could put it to work. So a promise of ${money(BOND.face)} later is worth <b>less</b> than ${money(BOND.face)} now.</p>
        ${shrinkBox()}
        <p>Some bonds are just this: no coupons, one payment at the end, sold cheap at the start. They’re called <b>zero-coupon bonds</b>.</p>
        <p class="rk-formula">Price = face value ÷ (1 + rate)<sup>years</sup></p>
        <p class="ct-tip"><b>Longer wait or higher rate, smaller price today.</b></p>`,
    },
    {
      id: 'price', pic: 'price', kicker: 'Pricing a bond', title: 'Four payments, one price',
      body: `<p>The town’s bond makes four payments: three coupons and the ${money(BOND.face)}. Shrink each one back to today, add them up, and that’s the price.</p>
        ${stackBox()}
        <p>The coupons are fixed at ${pct(BOND.coupon)}. The rate you shrink them by is whatever the <b>market</b> pays today, and that moves.</p>
        <details class="ct-more"><summary>The sum when the market pays 7%</summary>
          <p>$50 ÷ 1.07 = ${c$(pv(50, 1, 0.07))}<br>$50 ÷ 1.07² = ${c$(pv(50, 2, 0.07))}<br>$50 ÷ 1.07³ = ${c$(pv(50, 3, 0.07))}<br>$1,000 ÷ 1.07³ = ${c$(pv(1000, 3, 0.07))}<br>Total: <b>${c$(P7)}</b></p></details>`,
    },
    {
      id: 'seesaw', pic: 'seesaw', kicker: 'The big idea', title: 'Rates up, prices down',
      body: `<p>Say Nell buys the bond, and a month later new bonds pay 7%. Who’d give her ${money(BOND.face)} for one that pays 5%? Nobody. She’d have to drop the price until it was as good a deal as the new ones.</p>
        ${seesawBox()}
        <p>It works the other way too. If new bonds only paid 3%, people would pay extra for hers.</p>
        <p class="ct-tip"><b>If you remember one thing about bonds,</b> make it the seesaw.</p>`,
    },
    {
      id: 'time', pic: 'time', kicker: 'Interest rate risk', title: 'Long bonds swing further',
      body: `<p>If your bond ends next year, being stuck with a poor rate hardly matters. If it ends in thirty years, that’s a long time to be stuck.</p>
        ${swingBox()}
        <p class="ct-small">Each one is a 5% bond worth ${money(BOND.face)} before rates move.</p>
        <p>The swing only bites if you <b>sell early</b>. Keep a bond to the end and you get every coupon and the full face value, as long as the borrower pays.</p>`,
    },
    {
      id: 'yields', pic: 'yields', kicker: 'Yields', title: 'Three rates on one bond',
      body: `<p>Suppose someone buys the town’s bond second-hand, with all three years still to run. “What does it pay?” now has three answers.</p>
        ${yieldBox()}
        <p><b>Coupon rate</b> is printed on the bond. <b>Current yield</b> is this year’s coupon divided by today’s price. <b>Yield to maturity</b> is the whole return if you hold it to the end, including the gain or loss when the ${money(BOND.face)} comes back.</p>
        <p class="ct-tip"><b>Below face value is a “discount”, above it is a “premium”.</b> Yield to maturity is the fair one for comparing bonds.</p>`,
    },
    {
      id: 'credit', pic: 'credit', kicker: 'Credit risk', title: 'Will they pay you back?',
      body: `<p>Rates aren’t the only risk. The borrower might run out of money. Ratings agencies grade borrowers, and the lower the grade, the more interest lenders ask for.</p>
        ${ladderBox()}
        <p class="ct-small">The rates are made up for the lesson. Real ones change daily.</p>
        <p class="ct-tip"><b>A high rate is a warning label.</b> Ask why the borrower has to offer so much.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Where should Nell’s $1,000 go?', choose: true,
      body: `<p>She needs the money for a pump in exactly <b>${BOND.years} years</b>. Pick one.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, $$, later, kick, coins, floatText } = ctx;
  const F = outcomes();
  return {
    iou() {
      const box = $('.bn-cert');
      const go = box.querySelector('[data-go]');
      const fx = box.querySelector('.ct-fx');
      const pay = BOND.face * BOND.coupon;
      let y = 0;
      go.onclick = () => {
        const tear = (k) => box.querySelector(`[data-y="${k}"]`).classList.toggle('torn', y > 0);
        if (y === BOND.years) {
          y = 0;
          box.querySelectorAll('.torn').forEach((t) => t.classList.remove('torn'));
          read(box, 'say', 'Four tickets, all still attached.');
          go.textContent = 'Next year';
          return;
        }
        y++;
        tear(String(y));
        const end = y === BOND.years;
        if (end) tear('face');
        coins(fx, end ? 7 : 3, 'in');
        floatText(fx, `+${money(end ? pay + BOND.face : pay)}`, 'in');
        read(box, 'say', end ? `Year 3: the last ${money(pay)}, and the ${money(BOND.face)} back. All up, <b>${money(BOND.face + pay * y)}</b>.` : `Year ${y}: ${money(pay)}. So far, <b>${money(pay * y)}</b>.`);
        if (end) go.textContent = 'Start again';
      };
    },

    pv() {
      const box = $('.bn-shrink');
      const input = slider(box, 'n');
      let y = 0.05;
      const show = () => {
        const n = Number(input.value);
        const w = pv(BOND.face, n, y);
        read(box, 'n', String(n));
        read(box, 'worth', c$(w));
        box.querySelector('[data-note]').style.setProperty('--k', String(Math.sqrt(w / BOND.face)));
        read(box, 'sum', n ? `${money(BOND.face)} ÷ ${(1 + y).toFixed(2)}<sup>${n}</sup> = <b>${c$(w)}</b> today` : `No wait: worth the full <b>${money(BOND.face)}</b>`);
      };
      input.oninput = show;
      wireSeg(box, 'y', (v) => { y = Number(v); show(); });
      show();
    },

    price() {
      const box = $('.bn-stack');
      const show = (y) => {
        const total = price(BOND, y);
        for (const n of [1, 2, 3]) { const v = pv(50, n, y); setBar(box, String(n), v / BOND.face, c$(v)); }
        const f = pv(BOND.face, 3, y);
        setBar(box, 'f', f / BOND.face, c$(f));
        read(box, 'total', c$(total));
        kick(box.querySelector('.bn-total'), 'pop');
        read(box, 'say', y < BOND.coupon ? 'The market pays less than this bond does, so people pay extra for it.'
          : y > BOND.coupon ? 'The market pays more than this bond does, so it has to go cheap.' : 'The market pays the same as the coupon, so the price is exactly the face value.');
      };
      wireSeg(box, 'y', (v) => show(Number(v)));
      later(() => show(0.05), reduced() ? 0 : 250);
    },

    seesaw() {
      const box = $('.bn-see');
      const input = slider(box, 'y');
      const show = () => {
        const y = Number(input.value) / 100;
        const p = price(BOND, y);
        box.querySelector('.plank').style.transform = `rotate(${(Number(input.value) - 5) * 3.4}deg)`;
        box.querySelectorAll('.hold').forEach((h) => { h.style.transform = `rotate(${(5 - Number(input.value)) * 3.4}deg)`; });
        box.querySelector('text[data-read="rate"]').textContent = pct(y);
        box.querySelector('text[data-read="p"]').textContent = `$${Math.round(p).toLocaleString('en-AU')}`;
        box.querySelector('b[data-read="y"]').textContent = pct(y);
        read(box, 'say', Math.abs(p - BOND.face) < 0.01 ? 'Level: the bond pays what the market pays.' : `${p < BOND.face ? 'Nell’s bond is worth less than she paid' : 'Nell’s bond is worth more than she paid'}: ${plus((p - BOND.face) / BOND.face)}.`);
      };
      input.oninput = show;
      show();
      // Nudge it once, so it's plain that the slider moves the plank.
      later(() => { if (input.value === '5') { input.value = '7'; show(); } }, reduced() ? 0 : 900);
    },

    time() {
      const box = $('.bn-swing');
      const show = (d) => {
        for (const n of TERMS) {
          const x = price({ ...BOND, years: n }, BOND.coupon + d) / BOND.face - 1;
          const r = box.querySelector(`[data-n="${n}"]`);
          r.classList.toggle('loss', x < 0);
          r.querySelector('.fl').style.transform = `scaleX(${x / 0.2})`;
          r.querySelector('.vl').textContent = plus(x);
        }
        read(box, 'say', d > 0 ? 'Same bond, same news. The 30-year one takes the hardest knock.' : 'Good news travels the same way: the longest bond gains the most.');
      };
      wireSeg(box, 'd', (v) => show(Number(v)));
      later(() => show(0.01), reduced() ? 0 : 250);
    },

    yields() {
      const box = $('.bn-yield');
      const show = (y) => {
        const p = price(BOND, y);
        const cur = currentYield(BOND, p);
        const top = 0.08;
        setBar(box, 'c', BOND.coupon / top, pct(BOND.coupon, 2));
        setBar(box, 'cur', cur / top, pct(cur, 2));
        setBar(box, 'ytm', y / top, pct(y, 2), 'win');
        read(box, 'say', y === BOND.coupon ? `Paid ${c$(p)}. At face value, all three are the same.`
          : `Paid ${c$(p)}, so ${y > BOND.coupon ? `there’s a ${c$(BOND.face - p)} gain waiting at the end` : `${c$(p - BOND.face)} of it never comes back`}. $50 ÷ ${c$(p)} = ${pct(cur, 2)}.`);
      };
      wireSeg(box, 'y', (v) => show(Number(v)));
      later(() => show(0.07), reduced() ? 0 : 250);
    },

    credit() {
      const box = $('.bn-ladder');
      const btns = [...box.querySelectorAll('[data-id]')];
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          const L = LADDER.find((l) => l.id === b.dataset.id);
          const over = L.y - LADDER[0].y;
          read(box, 'say', `<b>${L.name}.</b> ${L.t}${over > 0 ? ` That’s ${(over * 100).toFixed(1).replace('.0', '')} points above the Commonwealth.` : ''}`);
        };
      });
    },

    choose() {
      const V = verdict(F);
      wireChoices(ctx, (id) => `<p>${V[id]}</p><h3>What she has after 3 years</h3>
        ${compare(['Choice', 'Rates stay at 5%', 'Rates rise to 7%', 'If it goes wrong'], PICKS.map((k) => ({ id: k.id, cells: [k.name, money(F[k.id].calm), money(F[k.id].up), money(F[k.id].worst)], bad: F[k.id].worst < BOND.face ? [3] : [] })), id)}
        <p class="muted">Coupons are kept, not reinvested. “Goes wrong” for the ${LONG}-year bond means having to sell after rates rise. Any borrower can fail, but Bellwether is far likelier to than the town or the government.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(outcomes()), pics: PICS, wire, rider: ENGINE, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Nell lends the town her $1,000, and Stan polishes a whistle. On your own farm, the tractor loan in Deals moves with the cash rate, and the Railway halt is waiting on the town plan.',
      url: MARGIN_URL, link: 'Open week 6 in Margin',
    },
  }, api);
}
