// Lesson: five thousand now or six thousand later (WUCB105 week 4, the time value of money).
// The water board wants to run a pipe under the Front paddock and will pay $5,000 now or $6,000 in four
// years. Every figure is made up and worked out below (tested in tests/time.test.mjs); the shell is
// js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, choices, wireChoices } from './lesson.js';
import { paint, print, spot, slider, onSlide, seg, onSeg, meters, setMeter, say, setSay, barRow, setBar, line, px, py, chart, CHART, roller } from './lesson-kit.js';

// ---------- the story's made-up numbers ----------
export const NOW = 5000;
export const LATER = 6000;
export const WAIT = 4;
export const RATE = 0.05;
export const PUMP = { cost: 8000, years: 5 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f4-notes';

// ---------- the sums ----------
export const simple = (p, r, t) => p * r * t;
export const fv = (pv, r, n) => pv * (1 + r) ** n;
export const pv = (f, r, n) => f / (1 + r) ** n;
export const doubling = (r) => Math.log(2) / Math.log(1 + r);
export const seventyTwo = (r) => 72 / (r * 100);
export function figures() {
  return {
    grown: fv(NOW, RATE, WAIT),
    worth: pv(LATER, RATE, WAIT),
    even: (LATER / NOW) ** (1 / WAIT) - 1, // the rate at which the two offers are worth the same
    pump: pv(PUMP.cost, RATE, PUMP.years),
    simple4: NOW + simple(NOW, RATE, WAIT),
  };
}

// ---------- the cards ----------
const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: paint(`${C}start-6.jpg`, 'Empty timber beds in red dirt, waiting to be planted.'),
  letters: spot(`${E}letters.webp`, 'An engraving of a tray of tied letters beside a fountain pen.', 'An offer, in triplicate.'),
  today: print(`${E}envelopes.webp`, 'An engraving of hands sorting coins into envelopes.', 'A dollar in the hand.'),
  simple: print(`${E}ledger-talk.webp`, 'An engraving of two men in bowler hats sharing a secret over a ledger.', '“The same again next year.”'),
  compound: paint(`${C}crops-7.jpg`, 'A painting of a tied sheaf of golden wheat on aged paper.'),
  fv: print(`${E}adding-machine.webp`, 'An engraving of an old adding machine spilling a long curl of paper tape.', 'Or use the power button.'),
  pv: paint('art/boot/windmill.webp', 'A tall windmill turning against a blue sky.'),
  double: paint(`${C}crops-3.jpg`, 'A painting of a large pale blue pumpkin on aged paper.'),
  choose: paint(`${C}dream-5.jpg`, 'Raised garden beds full of glowing pumpkins, beans and wheat.'),
  quiz: print(`${E}scales.webp`, 'An engraving of a grocer weighing loaves on a balance scale.', 'Three quick ones.'),
  done: paint('art/boot/panorama.webp', 'A sandstone homestead with a windmill, a tank and garden beds in the sun.'),
};
const figure = (key) => draw(PICS[key]);

// A windmill head for the progress bar, seen front on.
const MILL = roller(`${Array.from({ length: 12 }, (_, i) => `<path d="M36 36L31 6h10z" transform="rotate(${i * 30} 36 36)" fill="${i % 2 ? '#c9b98f' : '#a8502e'}" stroke="#3a2a18" stroke-width="1.5"/>`).join('')}<circle cx="36" cy="36" r="7" fill="#ffd27a" stroke="#3a2a18" stroke-width="2"/>`);

const PICKS = [
  { id: 'now', name: `${money(NOW)} now`, sub: 'And put it in the bank', img: `${E}envelopes.webp` },
  { id: 'later', name: `${money(LATER)} in ${WAIT} years`, sub: 'A bigger number, a longer wait', img: `${E}letters.webp` },
];
const VERDICT = (F) => ({
  now: `At ${pct(RATE)}, ${money(NOW)} grows to <b>${money(F.grown)}</b> by the time the other cheque would turn up. That’s ${money(F.grown - LATER)} better, and she has the money in hand if the pump breaks.`,
  later: `At ${pct(RATE)}, ${money(LATER)} in ${WAIT} years is worth only <b>${money(F.worth)}</b> today, a bit less than the ${money(NOW)} on the table. If her bank paid less than ${pct(F.even, 2)}, waiting would win.`,
});

export const QUIZ = [
  {
    q: 'You put $3,000 in the bank at 4% a year, compounded once a year. What is it worth after 2 years?',
    o: ['$3,120.00', '$3,240.00', '$3,244.80', '$3,480.00'],
    a: 2,
    x: '$3,000 × 1.04² = $3,244.80. $3,240 is the simple interest answer: it misses the $4.80 earned on the first year’s interest.',
  },
  {
    q: 'You need $9,000 in 3 years. The bank pays 6% a year. Which sum gives the amount to put in today?',
    o: ['$9,000 × 1.06³', '$9,000 ÷ 1.06³', '$9,000 ÷ (1 + 6)³', '$9,000 − 3 × 6%'],
    a: 1,
    x: 'Going back in time, divide: $9,000 ÷ 1.06³ = $7,556.57. The answer has to be less than $9,000, because the money grows on the way.',
  },
  {
    q: 'Using the rule of 72, about how long does money take to double at 6% a year?',
    o: ['6 years', '8 years', '12 years', '16 years'],
    a: 2,
    x: '72 ÷ 6 = 12 years. The exact answer is 11.9 years, so the short cut is very close.',
  },
];

const yrs = (v) => `${v} year${v === 1 ? '' : 's'}`;

function cards(F) {
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 4 · The time value of money', title: 'Now, or more later?',
      body: `<p class="ct-lede">The water board wants to run a pipe under the Front paddock. Jan Rudd has walked over in person, with a letter and an apologetic magpie. Nell can have the money one of two ways.</p>
        ${figure('letters')}
        <p>It’s the same pipe either way, and both offers are in writing.</p>
        ${readout([['Offer one', `${money(NOW)} today`], ['Offer two', `${money(LATER)} in ${WAIT} years`, 'good']])}
        <p>Six is more than five. But Nell could put five thousand to work for four years, so it isn’t a fair race yet.</p>
        <p>To compare money at different times, you have to move it to the <b>same</b> time. This lesson is how.</p>
        <p class="quip">The magpie recommends a lawyer.</p>`,
    },
    {
      id: 'today', pic: 'today', kicker: 'The idea', title: 'A dollar today beats a dollar later',
      body: `<p>Would you take $1,000 today, or $1,000 in a year? Today, because you could bank it and have more than $1,000 by then.</p>
        <div class="ct-widget le-today">${slider('r', 'The bank pays', 0, 12, 1, 5)}${barRow('now', 'Take it now')}${barRow('wait', 'Wait a year')}${say()}</div>
        <p>That’s the <b>time value of money</b>. Loans, bonds, shares and super are all built on it.</p>
        <p class="ct-small">Prices usually rise too, and people do forget they promised. Two more reasons to take it now.</p>`,
    },
    {
      id: 'simple', pic: 'simple', kicker: 'Simple interest', title: 'The same again each year',
      body: `<p><b>Simple interest</b> is paid only on the money you started with, the <b>principal</b>. So it’s the same amount every year.</p>
        <p class="le-formula">I = P × r × t</p>
        <div class="ct-widget le-simple">${slider('r', 'Rate', 1, 12, 1, 5)}${slider('t', 'Time', 1, 10, 1, WAIT)}<p class="le-work" data-work></p>${barRow('p', 'Principal')}${barRow('i', 'Interest')}${say()}</div>
        <p class="ct-tip"><b>5% is 0.05.</b> Put 5 in the calculator and Nell owns the water board.</p>`,
    },
    {
      id: 'compound', pic: 'compound', kicker: 'Compound interest', title: 'Interest has pups',
      body: `<p>With <b>compound interest</b>, each year’s interest joins the balance and earns interest itself. It’s like keeping some of the crop for seed.</p>
        <div class="ct-widget le-race">${seg('Rate', [[3, '3%'], [5, '5%'], [8, '8%']], 'r')}
          ${chart('Simple and compound interest growing over time', '<polyline class="faint"/><polyline class="b"/><circle/><circle class="b"/><text class="e" data-t="s"></text><text class="e" data-t="c"></text>')}
          ${slider('n', `${money(NOW)} left alone for`, 1, 40, 1, 25)}
          ${meters([['s', 'Simple'], ['c', 'Compound'], ['gap', 'Extra']])}${say()}</div>
        <p>For the first few years you can hardly see it. Then you can’t miss it.</p>`,
    },
    {
      id: 'fv', pic: 'fv', kicker: 'Future value', title: 'Moving money forward',
      body: `<p>Each year multiplies the balance by (1 + r). Do that n times and you have the <b>future value</b>.</p>
        <p class="le-formula">FV = PV × (1 + r)<sup>n</sup></p>
        <p>So what would Nell’s ${money(NOW)} be worth in ${WAIT} years, at ${pct(RATE)}? Tap through it.</p>
        <div class="ct-widget le-steps">${barRow('b', 'Balance')}<p class="le-work" data-work></p>
          <div class="ct-step"><button class="btn small" data-go>Add a year</button><button class="btn ghost small" data-re>Start again</button></div></div>
        <p>On a calculator: 1.05, power button, ${WAIT}, times ${NOW.toLocaleString('en-AU')}. Same answer, fewer taps.</p>`,
    },
    {
      id: 'pv', pic: 'pv', kicker: 'Present value', title: 'Moving money back',
      body: `<p>Nell wants a new windmill pump. It’ll cost ${money(PUMP.cost)}. How much must she put away <b>today</b> to have it when she needs it? Run the sum backwards.</p>
        <p class="le-formula">PV = FV ÷ (1 + r)<sup>n</sup></p>
        <div class="ct-widget le-pv">${slider('r', 'The bank pays', 0, 12, 1, 5)}${slider('n', 'She needs it in', 1, 20, 1, PUMP.years)}${barRow('fv', 'The pump')}${barRow('pv', 'Needed today')}<p class="le-work" data-work></p>${say()}</div>
        <p>This is <b>discounting</b>. A higher rate, or a longer wait, means less is needed today.</p>
        <p class="ct-tip"><b>Check it makes sense.</b> With a positive rate, today’s amount is always the smaller one. If yours is bigger, you multiplied.</p>`,
    },
    {
      id: 'double', pic: 'double', kicker: 'The rule of 72', title: 'How long to double?',
      body: `<p>Divide 72 by the interest rate. That’s roughly how many years your money takes to double. No calculator, no paper, works at the Galah.</p>
        <div class="ct-widget le-72">${slider('r', 'Rate', 2, 12, 1, 6)}${meters([['rule', '72 ÷ rate'], ['true', 'Exact'], ['x', 'In 36 years']])}${barRow('x', '$1,000 becomes')}${say()}</div>
        <p>It works on debts as well. A card at 18% that nobody pays doubles what’s owed in about four years.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Which offer should she take?', choose: true,
      body: `<p>Jan is still at the gate. Nell’s bank pays <b>${pct(RATE)}</b> a year, compounded yearly. Pick one.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, kick } = ctx;
  const F = figures();
  return {
    today() {
      const box = $('.le-today');
      onSlide(box, 'r', (v) => `${v}%`, (v) => {
        const x = fv(1000, v / 100, 1);
        setBar(box, 'now', x / 1120, money(x), v ? 'good' : '');
        setBar(box, 'wait', 1000 / 1120, '$1,000');
        setSay(box, v ? `A year from now, taking it today leaves her <b>${money(x - 1000)}</b> ahead.` : 'At 0% there’s no difference, which is what the flour tin pays.');
      });
    },
    simple() {
      const box = $('.le-simple');
      let r = 0;
      let t = 0;
      const show = () => {
        const i = simple(NOW, r, t);
        const top = NOW * 2.2;
        box.querySelector('[data-work]').innerHTML = `${money(NOW)} × ${r.toFixed(2)} × ${t} = <b>${money(i)}</b>`;
        setBar(box, 'p', NOW / top, money(NOW));
        setBar(box, 'i', i / top, money(i), 'good');
        setSay(box, `${money(NOW * r)} every year. She ends with ${money(NOW + i)}.`);
      };
      onSlide(box, 'r', (v) => `${v}%`, (v) => { r = v / 100; show(); });
      onSlide(box, 't', yrs, (v) => { t = v; show(); });
    },
    compound() {
      const box = $('.le-race');
      let r = 0.05;
      let n = WAIT;
      const show = () => {
        const top = Math.max(fv(NOW, r, n), NOW * 1.3) * 1.12;
        const pts = Array.from({ length: n + 1 }, (_, k) => k);
        const s = pts.map((k) => [k, NOW + simple(NOW, r, k)]);
        const c = pts.map((k) => [k, fv(NOW, r, k)]);
        const [ls, lc] = box.querySelectorAll('polyline');
        ls.setAttribute('points', line(s, n, 0, top));
        lc.setAttribute('points', line(c, n, 0, top));
        const [ds, dc] = box.querySelectorAll('circle');
        [[ds, s], [dc, c]].forEach(([d, p]) => { d.setAttribute('cx', px(n, n)); d.setAttribute('cy', py(p[n][1], 0, top)); d.setAttribute('r', 4); });
        const words = (k, text, y) => { const el = box.querySelector(`[data-t="${k}"]`); el.textContent = text; el.setAttribute('x', CHART.w - 22); el.setAttribute('y', y); };
        const cy = py(c[n][1], 0, top);
        words('c', 'compound', Math.max(11, cy - 5));
        words('s', 'simple', py(s[n][1], 0, top) + 20);
        const S = s[n][1];
        const K = c[n][1];
        setMeter(box, 's', money(S));
        setMeter(box, 'c', money(K));
        setMeter(box, 'gap', money(K - S), 'good');
        setSay(box, K - S < 200 ? `After ${yrs(n)} the extra is still small. Slide it along.` : K > 3 * S ? 'Most of that is interest on interest on interest.' : `${money(K - S)} of it is interest that earned interest.`);
      };
      onSeg(box, (v) => { r = Number(v) / 100; show(); }, 5, 'r');
      onSlide(box, 'n', yrs, (v) => { n = v; show(); });
    },
    fv() {
      const box = $('.le-steps');
      const [go, re] = box.querySelectorAll('button');
      let k = 0;
      const show = () => {
        const x = fv(NOW, RATE, k);
        setBar(box, 'b', x / (F.grown * 1.02), money(x), k === WAIT ? 'good' : '');
        box.querySelector('[data-work]').innerHTML = k === 0 ? `Today: ${money(NOW)}`
          : `Year ${k}: ${money(fv(NOW, RATE, k - 1), true)} × 1.05 = ${money(x, true)}${k === WAIT ? `<br><b>${NOW.toLocaleString('en-AU')} × 1.05<sup>${WAIT}</sup> = ${money(F.grown, true)}</b>` : ''}`;
        go.disabled = k === WAIT;
      };
      go.onclick = () => { k++; show(); kick(box.querySelector('[data-bar]'), 'pop'); };
      re.onclick = () => { k = 0; show(); };
      show();
    },
    pv() {
      const box = $('.le-pv');
      let r = 0;
      let n = 1;
      const show = () => {
        const x = pv(PUMP.cost, r, n);
        setBar(box, 'fv', 1, money(PUMP.cost));
        setBar(box, 'pv', x / PUMP.cost, money(x), 'good');
        box.querySelector('[data-work]').innerHTML = `${PUMP.cost.toLocaleString('en-AU')} ÷ ${(1 + r).toFixed(2)}<sup>${n}</sup> = <b>${money(x, true)}</b>`;
        setSay(box, r ? `The bank adds the other ${money(PUMP.cost - x)} while she waits.` : 'At 0% she has to find all of it herself.');
      };
      onSlide(box, 'r', (v) => `${v}%`, (v) => { r = v / 100; show(); });
      onSlide(box, 'n', yrs, (v) => { n = v; show(); });
    },
    double() {
      const box = $('.le-72');
      onSlide(box, 'r', (v) => `${v}%`, (v) => {
        const r = v / 100;
        const x = fv(1000, r, 36);
        setMeter(box, 'rule', `${seventyTwo(r).toFixed(1).replace('.0', '')} yrs`);
        setMeter(box, 'true', `${doubling(r).toFixed(1)} yrs`);
        setMeter(box, 'x', `×${(x / 1000).toFixed(1)}`, 'good');
        setBar(box, 'x', x / fv(1000, 0.12, 36), money(x), 'good');
        const d = Math.round(36 / seventyTwo(r) * 10) / 10;
        setSay(box, `In 36 years it doubles about ${d} time${d === 1 ? '' : 's'}.${v === 12 ? ' Twice the rate of 6%, and about seven times the money.' : ''}`);
      });
    },
    choose() {
      const rates = [0.03, 0.04, 0.05, 0.06];
      wireChoices(ctx, (id) => `<p>${VERDICT(F)[id]}</p><h3>What ${money(LATER)} in ${WAIT} years is worth today</h3>
        <div class="ct-scroll"><table class="ct-table cmp le-cmp"><tr><th>If the bank pays</th><th>Worth today</th><th>Better offer</th></tr>
        ${rates.map((r, i) => { const w = pv(LATER, r, WAIT); return `<tr class="${r === RATE ? 'mine' : ''}" style="--i:${i}"><th>${pct(r)}</th><td>${money(w)}</td><td class="${w < NOW ? 'good' : ''}">${w < NOW ? 'now' : 'later'}</td></tr>`; }).join('')}</table></div>
        <p class="muted">Same two offers every time. The rate decides, and the two are level at about ${pct(F.even, 2)}. If Nell has a loan at 7%, paying that down earns her 7%, so taking the money now wins easily.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: MILL, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Nell takes the five thousand, Jan gets her pipe and the magpie gets nothing. Any time you’re offered money later, ask what it’s worth now.',
      url: MARGIN_URL, link: 'Open week 4 in Margin',
    },
  }, api);
}
