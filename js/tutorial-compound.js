// Lesson: three posters, one tin (WUCB105 week 5, compounding frequency, APR and EAR).
// Three accounts want Nell's $10,000, and the biggest number on a poster isn't the best one. Every
// figure is made up and worked out below (tested in tests/compound.test.mjs); the shell is js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, choices, wireChoices } from './lesson.js';
import { paint, print, spot, slider, onSlide, seg, onSeg, meters, setMeter, say, setSay, barRow, setBar, line, px, py, chart, CHART, roller } from './lesson-kit.js';

// ---------- the story's made-up numbers ----------
export const STAKE = 10000;
export const BANKS = {
  mutual: { name: 'Red Dirt Mutual', apr: 0.06, m: 1 },
  halt: { name: 'Halt Savings', apr: 0.059, m: 12 },
  bonus: { name: 'Harbour Bonus Saver', apr: 0.064, base: 0.01, m: 12 },
};
export const HARVESTS = [2, 6, 10]; // the months Nell has to take money out: March, July and November
export const CARD = { owes: 1500, apr: 0.2 };
export const MERV = { from: 5000, to: 7000, years: 6 };
export const ROOF = { from: 5000, to: 8000, rate: 0.06 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f5-notes';

// ---------- the sums ----------
export const ear = (apr, m) => (1 + apr / m) ** m - 1;
export const grow = (p, apr, m, years) => p * (1 + apr / m) ** (m * years);
export const rateFor = (from, to, n) => (to / from) ** (1 / n) - 1;
export const timeFor = (from, to, r) => Math.log(to / from) / Math.log(1 + r);
// The bonus account's true yearly rate when the bonus is missed in some of the twelve months.
export const bonusEar = (missed, { apr, base } = BANKS.bonus) => (1 + apr / 12) ** (12 - missed) * (1 + base / 12) ** missed - 1;
export function figures() {
  const e = {
    mutual: ear(BANKS.mutual.apr, BANKS.mutual.m),
    halt: ear(BANKS.halt.apr, BANKS.halt.m),
    bonus: bonusEar(HARVESTS.length),
  };
  return {
    ...e,
    perfect: bonusEar(0),
    card: ear(CARD.apr, 365),
    merv: rateFor(MERV.from, MERV.to, MERV.years),
    roof: timeFor(ROOF.from, ROOF.to, ROOF.rate),
  };
}

// ---------- the cards ----------
const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: paint(`${C}buildings-12.jpg`, 'A red barn with its doors open at golden hour.'),
  tab: spot(`${E}the-tab.webp`, 'An engraving of a smiling shopkeeper beside a counter bell.', '“Best rate in town.”'),
  slice: paint(`${C}crops-17.jpg`, 'A painting of a ripe cob of corn on aged paper.'),
  ear: print(`${E}fine-print.webp`, 'An engraving of a hand holding a magnifying glass over a page.', 'The rate behind the rate.'),
  race: paint(`${C}machines-2.jpg`, 'A restored sage green tractor in a dry paddock.'),
  card: print(`${E}till.webp`, 'An engraving of a woman at a cafe till on a rainy evening.', 'It works on debts too.'),
  bonus: print(`${E}checklist.webp`, 'An engraving of a cross little gavel reading down a long checklist.', 'Conditions apply. All of them.'),
  rate: print(`${E}ledger-talk.webp`, 'An engraving of two men in bowler hats whispering over a ledger.', '“What did he get?”'),
  time: paint(`${C}start-2.jpg`, 'An old iron shed with a patchy roof under gum trees.'),
  choose: paint(`${C}dream-3.jpg`, 'A harvester on the farm beside crates of produce.'),
  quiz: print(`${E}adding-machine.webp`, 'An engraving of an old adding machine spilling a long curl of paper tape.', 'Three quick ones.'),
  done: paint(`${C}dream-2.jpg`, 'The big farm shed with its lights on at dusk.'),
};
const figure = (key) => draw(PICS[key]);

// A clock for the progress bar.
const CLOCK = roller('<circle cx="36" cy="36" r="31" fill="#efe4c9" stroke="#a8502e" stroke-width="6"/><path d="M36 12v5M36 55v5M12 36h5M55 36h5" stroke="#3a2a18" stroke-width="3"/><path d="M36 36V19M36 36l12 8" stroke="#3a2a18" stroke-width="4" stroke-linecap="round"/><circle cx="36" cy="36" r="4" fill="#d8452a"/>');

const OFTEN = [[1, 'Yearly'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily']];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const B = BANKS;

const PICKS = [
  { id: 'bonus', name: B.bonus.name, sub: `${pct(B.bonus.apr, 2)} monthly, or ${pct(B.bonus.base)} in a month you take money out`, img: `${E}checklist.webp` },
  { id: 'mutual', name: B.mutual.name, sub: `${pct(B.mutual.apr)}, added once a year`, img: `${E}letters.webp` },
  { id: 'halt', name: B.halt.name, sub: `${pct(B.halt.apr)}, added every month`, img: `${E}envelopes.webp` },
];
const p2 = (x) => `${(x * 100).toFixed(2)}%`;
const VERDICT = (F) => ({
  halt: `The smallest number on any poster, and the best account for her. Monthly compounding lifts ${p2(B.halt.apr)} to a true <b>${p2(F.halt)}</b>, with nothing to remember.`,
  mutual: `Honest and simple: once a year means the APR and the EAR are the same, <b>${p2(F.mutual)}</b>. Halt Savings beats it by ${money(STAKE * (F.halt - F.mutual))} a year. Not a fortune. If Red Dirt Mutual has the nicer dog, that’s a reason too.`,
  bonus: `The best poster. If she never touched it she’d earn ${p2(F.perfect)}. But she takes money out ${HARVESTS.length} times a year for harvest, so she really gets <b>${p2(F.bonus)}</b>, the least of the three.`,
});

export const QUIZ = [
  {
    q: 'An account pays 8% a year, compounded quarterly. What is its effective annual rate?',
    o: ['2.00%', '8.00%', '8.24%', '8.30%'],
    a: 2,
    x: '(1 + 0.08 ÷ 4)⁴ − 1 = 1.02⁴ − 1 = 8.24%. Compounded monthly it would be 8.30%, so watch the number of periods.',
  },
  {
    q: 'Two loans both quote 9% a year. Loan A compounds yearly and Loan B compounds daily. Which costs the borrower more?',
    o: ['Loan A', 'Loan B', 'They cost the same', 'It depends on the size of the loan'],
    a: 1,
    x: 'Same APR, but daily compounding charges interest on interest far more often, so Loan B’s EAR is higher: 9.42% against 9.00%. That’s good on savings and bad on debts.',
  },
  {
    q: '$2,000 grows to $2,420 in 2 years, compounded yearly. What rate did it earn?',
    o: ['10%', '10.5%', '21%', '42%'],
    a: 0,
    x: '(2,420 ÷ 2,000)^(1/2) − 1 = √1.21 − 1 = 10%. Halving the 21% growth gives 10.5%, which forgets the compounding.',
  },
];

function cards(F) {
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 5 · Compounding, APR and EAR', title: 'Three posters, one tin',
      body: `<p class="ct-lede">Word gets around that Nell has <b>${money(STAKE)}</b> to put away. By morning, three savings accounts have put posters up on her fence. One is still wet.</p>
        ${figure('tab')}
        <p>Each has one number on it, painted as big as the fence allowed.</p>
        ${readout([[B.bonus.name, `${p2(B.bonus.apr)}*`], [B.mutual.name, p2(B.mutual.apr)], [B.halt.name, p2(B.halt.apr)]])}
        <p>Easy, take the biggest. But they don’t add interest equally often, and that star is there for a reason.</p>
        <p>There’s a way to put all three on the same footing. It takes one formula.</p>
        <p class="quip">*The star is also on the fence.</p>`,
    },
    {
      id: 'slice', pic: 'slice', kicker: 'Compounding frequency', title: 'Slicing up the year',
      body: `<p>A rate of 6% a year, <b>compounded monthly</b>, means 6% ÷ 12 = 0.5% is added every month. Then next month’s interest is worked out on the bigger balance.</p>
        <div class="ct-widget le-slice">${seg('How often', OFTEN, 'm')}<p class="le-work" data-work></p>${barRow('i', 'A year’s interest')}${meters([['per', 'Each time'], ['n', 'Times a year'], ['end', 'Balance']])}${say()}</div>
        <p>More often is better for a saver, but look how quickly it runs out of puff. Yearly to monthly matters. Monthly to daily hardly does.</p>
        <p class="ct-tip"><b>Two things change, not one.</b> Divide the rate by m, and multiply the years by m: FV = PV × (1 + r/m)<sup>m × n</sup>.</p>`,
    },
    {
      id: 'ear', pic: 'ear', kicker: 'APR and EAR', title: 'The rate behind the rate',
      body: `<p>The number on the poster is the <b>APR</b>, the annual percentage rate. It ignores compounding. The <b>EAR</b>, the effective annual rate, is what you really earn or pay in a year.</p>
        <p class="le-formula">EAR = (1 + APR/m)<sup>m</sup> − 1</p>
        <div class="ct-widget le-ear">${slider('apr', 'APR', 1, 30, 0.5, 6)}${seg('How often', OFTEN, 'm')}${barRow('apr', 'APR')}${barRow('ear', 'EAR')}${say()}</div>
        <p>Compounded once a year, the two are the same. Otherwise the EAR is always the bigger one.</p>`,
    },
    {
      id: 'race', pic: 'race', kicker: 'Comparing', title: 'Smaller number, more money',
      body: `<p>Take the two plain accounts. ${B.mutual.name} pays <b>${p2(B.mutual.apr)}</b> once a year. ${B.halt.name} pays <b>${p2(B.halt.apr)}</b> monthly.</p>
        <div class="ct-widget le-two">${slider('y', `${money(STAKE)} left in for`, 1, 30, 1, 1)}
          ${meters([['a', B.mutual.name], ['b', B.halt.name], ['gap', 'Ahead by']])}${say()}</div>
        ${readout([[`${B.mutual.name}: (1 + 0.06)¹ − 1`, p2(F.mutual)], [`${B.halt.name}: (1 + 0.059/12)¹² − 1`, p2(F.halt), 'good']])}
        <p class="ct-tip"><b>Compare EAR with EAR.</b> Comparing posters is how the posters win.</p>`,
    },
    {
      id: 'card', pic: 'card', kicker: 'The other side', title: 'When you’re the one paying',
      body: `<p>Bruno put ${money(CARD.owes)} of deckchairs on a credit card at <b>${pct(CARD.apr)}</b>, and the interest compounds daily. Say he pays nothing for a while.</p>
        <div class="ct-widget le-owe">${slider('y', 'He ignores it for', 1, 6, 1, 1)}${barRow('s', 'He expects')}${barRow('d', 'He owes')}${say()}</div>
        <p>The poster said ${pct(CARD.apr)}. The true yearly rate is <b>${p2(F.card)}</b>.</p>
        <p>Savings ads like to show the bigger rate, and lenders the smaller one. When you see a rate, ask which it is.</p>
        <p class="ct-small">Interest only. A real card would add late fees and send letters.</p>`,
    },
    {
      id: 'bonus', pic: 'bonus', kicker: 'The small print', title: 'What the star means',
      body: `<p>*${p2(B.bonus.apr)} is paid in any month with <b>no withdrawals</b>. Take money out and that month pays ${pct(B.bonus.base)}.</p>
        <div class="ct-widget le-bonus"><p class="ct-small">Try it: tap the months she takes money out.</p>
          <div class="le-months">${MONTHS.map((m, i) => `<button data-i="${i}" aria-pressed="false">${m}<small>bonus</small></button>`).join('')}</div>
          ${barRow('ear', 'What she earns')}${barRow('halt', B.halt.name)}${say()}</div>
        <p>It’s a common kind of account, and a fair one if you can keep the rules. When the ACCC looked in 2023, about <b>7 in 10</b> bonus accounts missed the bonus in an average month.</p>`,
    },
    {
      id: 'rate', pic: 'rate', kicker: 'Finding the rate', title: 'What did Merv get?',
      body: `<p>Merv put ${money(MERV.from)} away and took out ${money(MERV.to)} after ${MERV.years} years. He can’t remember the rate. Can you find it?</p>
        <div class="ct-widget le-find">${slider('r', 'Try a rate', 1, 12, 0.1, 3)}${barRow('got', 'You’d get')}${barRow('aim', 'Merv got')}${say()}</div>
        <p>Or turn the formula around:</p>
        <p class="le-formula">i = (FV ÷ PV)<sup>1/n</sup> − 1</p>
        <details class="ct-more"><summary>Work it through</summary><p>(7,000 ÷ 5,000)<sup>1/6</sup> − 1 = 1.4<sup>0.1667</sup> − 1 = <b>${p2(F.merv)}</b>.</p><p>It isn’t 40% ÷ 6 = 6.67%. That’s the simple interest answer, and Merv’s interest was earning interest.</p></details>`,
    },
    {
      id: 'time', pic: 'time', kicker: 'Finding the time', title: 'How long until the roof?',
      body: `<p>The shed needs a new roof: ${money(ROOF.to)}. Nell has ${money(ROOF.from)} set aside for it at ${pct(ROOF.rate)} a year. How long must she keep a bucket under it?</p>
        <div class="ct-widget le-wait">${chart('Savings growing towards the cost of the roof', '<polyline class="faint" data-aim/><polyline class="b" data-line/><circle class="b" r="4"/><text class="s" data-lab></text>')}${slider('n', 'Wait', 0, 12, 1, 0)}${say()}</div>
        <p class="le-formula">n = ln(FV ÷ PV) ÷ ln(1 + i)</p>
        <p class="le-work">ln(1.6) ÷ ln(1.06) = 0.4700 ÷ 0.0583 = <b>${F.roof.toFixed(2)} years</b></p>
        <p><b>ln</b> is a button on your calculator. It undoes a power, which is all you need to know about it today.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Which poster wins?', choose: true,
      body: `<p>${money(STAKE)} for a year. Nell takes a little out in ${HARVESTS.length} months of it, to pay for harvest. Which account?</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

const yrs = (v) => `${v} year${v === 1 ? '' : 's'}`;

function wire(ctx) {
  const { $, kick } = ctx;
  const F = figures();
  return {
    slice() {
      const box = $('.le-slice');
      const NOTE = { 1: 'Added once, at the end. $600 exactly.', 4: 'Four slices. Each one earns a little for the rest of the year.', 12: 'Twelve slices, and a few dollars more again.', 365: 'Three hundred and sixty-five slices, for about a dollar fifty more than monthly.' };
      onSeg(box, (v) => {
        const m = Number(v);
        const end = grow(STAKE, 0.06, m, 1);
        box.querySelector('[data-work]').innerHTML = `${STAKE.toLocaleString('en-AU')} × (1 + 0.06/${m})<sup>${m}</sup> = <b>${money(end, true)}</b>`;
        // Drawn from $590 up, so the small differences can be seen.
        setBar(box, 'i', (end - STAKE - 590) / 30, money(end - STAKE, true), 'good');
        setMeter(box, 'per', `${(6 / m).toFixed(m > 12 ? 3 : 2).replace(/\.?0+$/, '')}%`);
        setMeter(box, 'n', String(m));
        setMeter(box, 'end', money(end));
        setSay(box, `${NOTE[m]} <span class="muted">The bar is zoomed in, from $590 to $620.</span>`);
      }, 1, 'm');
    },
    ear() {
      const box = $('.le-ear');
      let apr = 0;
      let m = 12;
      const show = () => {
        const e = ear(apr, m);
        setBar(box, 'apr', apr / 0.36, p2(apr));
        setBar(box, 'ear', e / 0.36, p2(e), 'good');
        setSay(box, m === 1 ? 'Once a year: no difference at all.' : `Compounding adds <b>${((e - apr) * 100).toFixed(2)}</b> percentage points.${apr >= 0.18 ? ' The higher the rate, the wider the gap.' : ''}`);
      };
      onSlide(box, 'apr', (v) => `${v}%`, (v) => { apr = v / 100; show(); });
      onSeg(box, (v) => { m = Number(v); show(); }, 12, 'm');
    },
    race() {
      const box = $('.le-two');
      onSlide(box, 'y', yrs, (y) => {
        const a = grow(STAKE, B.mutual.apr, 1, y);
        const b = grow(STAKE, B.halt.apr, 12, y);
        setMeter(box, 'a', money(a));
        setMeter(box, 'b', money(b), 'good');
        setMeter(box, 'gap', money(b - a), 'good');
        setSay(box, y === 1 ? `${B.halt.name} has the lower number on its poster and ends up ahead.` : y < 15 ? 'A small lead that grows by itself.' : 'Still only a small gap in the rate. Time did the rest.');
      });
    },
    card() {
      const box = $('.le-owe');
      const top = grow(CARD.owes, CARD.apr, 365, 6);
      onSlide(box, 'y', yrs, (y) => {
        const s = CARD.owes * (1 + CARD.apr * y);
        const d = grow(CARD.owes, CARD.apr, 365, y);
        setBar(box, 's', s / top, money(s));
        setBar(box, 'd', d / top, money(d), 'bad');
        setSay(box, `He counted 20% of ${money(CARD.owes)} a year. Compounding added <b>${money(d - s)}</b> more.${y >= 4 ? ' The deckchairs have since perished.' : ''}`);
      });
    },
    bonus() {
      const box = $('.le-bonus');
      const btns = [...box.querySelectorAll('.le-months button')];
      const show = () => {
        const missed = btns.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
        const e = bonusEar(missed);
        setBar(box, 'ear', e / 0.07, p2(e), e > F.halt ? 'good' : 'bad');
        setBar(box, 'halt', F.halt / 0.07, p2(F.halt));
        setSay(box, missed === 0 ? 'A perfect year, and the best rate on the fence.' : e > F.halt ? `${missed} month missed. Still ahead, just.` : `${missed} months missed. Now plain old ${B.halt.name} pays more.`);
      };
      btns.forEach((b) => {
        b.onclick = () => {
          const out = b.getAttribute('aria-pressed') !== 'true';
          b.setAttribute('aria-pressed', String(out));
          b.querySelector('small').textContent = out ? pct(B.bonus.base) : 'bonus';
          show();
        };
      });
      show();
    },
    rate() {
      const box = $('.le-find');
      let found = false;
      const top = grow(MERV.from, 0.12, 1, MERV.years);
      setBar(box, 'aim', MERV.to / top, money(MERV.to));
      onSlide(box, 'r', (v) => `${v.toFixed(1)}%`, (v) => {
        const x = grow(MERV.from, v / 100, 1, MERV.years);
        const near = Math.abs(v / 100 - F.merv) < 0.0006;
        setBar(box, 'got', x / top, money(x), near ? 'good' : '');
        setSay(box, near ? `<b>That’s it.</b> About ${pct(v / 100)}, or ${p2(F.merv)} to be exact.` : x < MERV.to ? `${money(MERV.to - x)} short. Go higher.` : `${money(x - MERV.to)} too much. Come down a bit.`);
        if (near && !found) kick(box.querySelector('[data-bar="got"]'), 'pop');
        found = near;
      });
    },
    time() {
      const box = $('.le-wait');
      const lo = 4000;
      const hi = 10600;
      const at = (k) => [k, grow(ROOF.from, ROOF.rate, 1, k)];
      box.querySelector('[data-aim]').setAttribute('points', line([[0, ROOF.to], [12, ROOF.to]], 12, lo, hi));
      const lab = box.querySelector('[data-lab]');
      lab.textContent = `the roof, ${money(ROOF.to)}`;
      lab.setAttribute('x', CHART.l + 2);
      lab.setAttribute('y', py(ROOF.to, lo, hi) - 7);
      onSlide(box, 'n', yrs, (n) => {
        box.querySelector('[data-line]').setAttribute('points', line(Array.from({ length: n + 1 }, (_, k) => at(k)), 12, lo, hi));
        const x = at(n)[1];
        const dot = box.querySelector('circle');
        dot.setAttribute('cx', px(n, 12));
        dot.setAttribute('cy', py(x, lo, hi));
        setSay(box, `${money(x)} so far. ${x >= ROOF.to ? 'Get the ladder.' : n === 8 ? 'So close. About a month more.' : `${money(ROOF.to - x)} to go. Empty the bucket.`}`);
      });
    },
    choose() {
      wireChoices(ctx, (id) => `<p>${VERDICT(F)[id]}</p><h3>On the same footing</h3>
        <div class="ct-scroll"><table class="ct-table cmp le-cmp"><tr><th>Account</th><th>Poster</th><th>EAR</th><th>In a year</th></tr>
        ${PICKS.map((k, i) => `<tr class="${k.id === id ? 'mine' : ''}" style="--i:${i}"><th>${k.name}</th><td>${p2(B[k.id].apr)}</td><td class="${k.id === 'halt' ? 'good' : ''}">${p2(F[k.id])}</td><td>+${money(STAKE * F[k.id])}</td></tr>`).join('')}</table></div>
        <p class="muted">The order of the posters is exactly backwards. If she never needed the money at harvest, the bonus account would win, so the right answer depends on her as well as the bank.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: CLOCK, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Nell takes two posters down and leaves the wet one to dry. When you see a rate, ask how often it compounds, then ask what the star means.',
      url: MARGIN_URL, link: 'Open week 5 in Margin',
    },
  }, api);
}
