// Lesson: where should the money live? (WUCB105 week 2, financial institutions).
// A good harvest leaves Nell with $20,000 in a flour tin and three jobs for it. Banks, insurers and
// funds each do one of them. Every figure is made up and worked out below (tested in
// tests/banks.test.mjs); the shell is js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, choices, wireChoices, reduced } from './lesson.js';
import { paint, print, spot, slider, onSlide, seg, onSeg, meters, setMeter, say, setSay, barRow, setBar, roller } from './lesson-kit.js';

// ---------- the story's made-up numbers ----------
export const TIN = 20000;
export const GUARANTEE = 250000; // Financial Claims Scheme, per person, per bank (APRA)
export const HAIL = { farms: 100, chance: 0.04, loss: 30000, premium: 1500 };
export const LIQUID = { deposits: 1000000, cash: 0.1, bonds: 0.15 }; // a small bank's rainy-day money
export const FUND = { start: 10000, grows: 0.07, cheap: 0.005, dear: 0.015 };
export const SAVER = 0.04; // the bank account
export const SPLIT = { bank: 8500, cover: HAIL.premium, fund: 10000 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f2-notes';

// ---------- the sums ----------
// How much of a deposit is guaranteed when it's spread evenly over n separately licensed banks.
export const covered = (amount, n = 1) => Math.min(amount, GUARANTEE * n);
// One year of insurance for a whole district when `hits` farms are hailed on.
export function pool(hits) {
  const inn = HAIL.farms * HAIL.premium;
  const out = hits * HAIL.loss;
  return { inn, out, left: inn - out };
}
export const fundAfter = (years, fee) => FUND.start * (1 + FUND.grows - fee) ** years;
// When a share of depositors want their money back at once: what's met from cash, then from bonds.
export function run(share) {
  const want = LIQUID.deposits * share;
  const cash = LIQUID.deposits * LIQUID.cash;
  const bonds = LIQUID.deposits * LIQUID.bonds;
  return { want, cash: Math.min(want, cash), bonds: Math.max(0, Math.min(want - cash, bonds)), short: Math.max(0, want - cash - bonds) };
}
export function figures() {
  const expected = HAIL.chance * HAIL.loss;
  const cheap = fundAfter(20, FUND.cheap);
  const dear = fundAfter(20, FUND.dear);
  // A bad year for each plan: hail on the farm and shares down 20%.
  const bad = {
    tin: -HAIL.loss,
    bank: TIN * SAVER - HAIL.loss,
    fund: TIN * -0.2 - HAIL.loss,
    split: SPLIT.bank * SAVER - SPLIT.cover - SPLIT.fund * 0.2,
  };
  // An ordinary year: no hail, and the fund grows as usual after the low fee.
  const net = FUND.grows - FUND.cheap;
  const good = { tin: 0, bank: TIN * SAVER, fund: TIN * net, split: SPLIT.bank * SAVER - SPLIT.cover + SPLIT.fund * net };
  return { expected, cheap, dear, gap: cheap - dear, bad, good };
}

// ---------- the cards ----------
const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: paint(`${C}dream-5.jpg`, 'Raised garden beds full of glowing pumpkins, beans and golden wheat.'),
  silo: spot(`${E}wheat-silo.webp`, 'An engraving of a wheat paddock with silos beyond.', 'A very good year.'),
  who: paint('art/boot/panorama.webp', 'A sandstone homestead with a windmill, a tank and garden beds in the sun.'),
  adi: print(`${E}till.webp`, 'An engraving of a woman at a till on a rainy evening.', 'Not everyone may take a deposit.'),
  safe: print(`${E}letters.webp`, 'An engraving of a tray of tied letters beside a fountain pen.', 'In writing, and guaranteed.'),
  run: print(`${E}ledger-talk.webp`, 'An engraving of two startled men in bowler hats reading a ledger.', '“They want it all on Tuesday.”'),
  hail: paint('art/boot/dust-storm.webp', 'A wall of red dust rolling in under a blue sky.'),
  fees: print(`${E}adding-machine.webp`, 'An engraving of an old adding machine spilling a long curl of paper tape.', 'A small number, many times.'),
  fringe: print(`${E}the-tab.webp`, 'An engraving of a smiling shopkeeper beside a counter bell and a clipboard.', '“Pay me in four goes.”'),
  choose: paint(`${C}start-2.jpg`, 'An old iron shed on red dirt under gum trees.'),
  quiz: print(`${E}checklist.webp`, 'An engraving of a cross little gavel reading down a long checklist.', 'Three quick ones.'),
  done: paint('art/boot/back-porch.webp', 'A sandstone cottage porch with a striped verandah in the afternoon sun.'),
};
const figure = (key) => draw(PICS[key]);

const TINNY = roller(`<rect x="14" y="8" width="44" height="56" rx="6" fill="#efe4c9" stroke="#3a2a18" stroke-width="3"/><rect x="14" y="8" width="44" height="11" rx="5" fill="#b8412a" stroke="#3a2a18" stroke-width="3"/>
  <path d="M36 28v26M29 34l7 5 7-5M29 43l7 5 7-5" stroke="#c98d22" stroke-width="4" fill="none" stroke-linecap="round"/>`);

const KINDS = [
  { id: 'bank', name: 'Bank', inn: 'Deposits from savers', out: 'Home loans and business loans', for: 'Keeping money safe and handy.' },
  { id: 'ins', name: 'Insurer', inn: 'A premium from everyone', out: 'Claims to the unlucky few', for: 'Losses too big to pay alone.' },
  { id: 'fund', name: 'Managed fund', inn: 'Savings from many investors', out: 'Shares, bonds and property, bought for all of them', for: 'Growth, if you can wait and can stand a bad year.' },
  { id: 'super', name: 'Super fund', inn: '12% of most workers’ pay, from the boss', out: 'Investments you mostly can’t touch until you retire', for: 'Being old, eventually.' },
];

const TAKERS = [
  { name: 'A big bank', a: 'y', why: 'Licensed as an ADI. The big four are CBA, Westpac, NAB and ANZ.' },
  { name: 'A credit union', a: 'y', why: 'An ADI too, but owned by its customers instead of shareholders.' },
  { name: 'A buy now, pay later app', a: 'n', why: 'It lends. It can’t take deposits.' },
  { name: 'An insurance company', a: 'n', why: 'It takes premiums. You can’t ask for those back on Friday.' },
  { name: 'Bazza’s esky', a: 'n', why: 'Not licensed. Not even level.' },
];

const PICKS = [
  { id: 'split', name: 'Give each job its own home', sub: `${money(SPLIT.bank)} bank, ${money(SPLIT.cover)} hail cover, ${money(SPLIT.fund)} fund`, img: 'art/concept/dream-1.jpg', paint: true },
  { id: 'bank', name: 'All in the bank', sub: `Guaranteed, at ${pct(SAVER)} a year`, img: `${E}letters.webp` },
  { id: 'fund', name: 'All in a managed fund', sub: 'The most growth, on average', img: `${E}scales.webp` },
  { id: 'tin', name: 'Leave it in the tin', sub: 'It has worked so far', img: `${E}envelopes.webp` },
];
const VERDICT = (F) => ({
  split: `Handy money in the bank, a hailstorm somebody else pays for, and the rest left to grow. An ordinary year leaves her ${money(-F.good.split)} down, because hail cover costs ${money(SPLIT.cover)}. A dreadful year costs ${money(-F.bad.split)}, not the farm.`,
  bank: `The deposit can’t be lost. But the bank doesn’t insure her crops: one bad hailstorm still costs ${money(HAIL.loss)}, more than everything she has.`,
  fund: `Best on average. But funds fall as well as rise, and the year she needs the money could be the year it’s down 20%. She’d be selling low to fix a fence.`,
  tin: 'No fees and no forms. No interest and no guarantee either, and every year prices rise the tin buys a bit less. Mice also like flour tins.',
});

export const QUIZ = [
  {
    q: 'Which of these can take deposits from the public in Australia?',
    o: ['A super fund', 'A buy now, pay later provider', 'A credit union', 'A general insurer'],
    a: 2,
    x: 'Only an authorised deposit-taking institution (ADI) can: a bank, a credit union or a building society. The others collect money in other ways, but not as deposits.',
  },
  {
    q: 'Someone has $300,000 in one Australian bank, in their own name. How much does the government guarantee cover?',
    o: ['$300,000', '$250,000', '$50,000', 'None of it'],
    a: 1,
    x: 'The Financial Claims Scheme covers up to $250,000 for each account holder at each ADI. The other $50,000 isn’t covered, unless it’s moved to a separately licensed one.',
  },
  {
    q: 'Two hundred farms each have a 3% chance of a $40,000 loss this year. What premium from each farm would just cover the expected claims?',
    o: ['$120', '$400', '$1,200', '$4,000'],
    a: 2,
    x: '3% × $40,000 = $1,200 a farm. The insurer charges a bit more than that, to cover its costs, its profit and the odd year with more hail than expected.',
  },
];

function cards(F) {
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 2 · Financial institutions', title: 'Twenty thousand in a flour tin',
      body: `<p class="ct-lede">The best harvest in years, and Nell has <b>${money(TIN)}</b> to show for it. It’s in the flour tin. The flour is now in a bucket.</p>
        ${figure('silo')}
        <p>That money has three jobs to do:</p>
        ${readout([['Be there', 'if the pump breaks on Friday'], ['Cope', 'if hail flattens everything'], ['Grow', 'for the years to come']])}
        <p>No tin does all three. That’s why there’s more than one kind of <b>financial institution</b>.</p>
        <p class="quip">Two scones were later found to contain a fifty.</p>`,
    },
    {
      id: 'who', pic: 'who', kicker: 'Who’s who', title: 'Four places money goes',
      body: `<p>They all do the same trick: collect a little from a lot of people, then put it to work. What changes is the promise they make you.</p>
        <div class="ct-widget le-kinds">${seg('Institution', KINDS.map((k) => [k.id, k.name]), 'k')}
          <dl class="le-io"><dt>Takes in</dt><dd data-in></dd><dt>Puts it into</dt><dd data-go></dd><dt>Good for</dt><dd data-for></dd></dl></div>
        <p>A bank promises your exact dollars back. An insurer promises to pay if things go wrong. A fund promises only to try.</p>
        <p class="ct-tip"><b>Same money, different promise.</b> Before you hand it over, ask what you’re owed and when.</p>`,
    },
    {
      id: 'adi', pic: 'adi', kicker: 'Banks', title: 'Who may take a deposit?',
      body: `<p>Taking deposits needs a licence. A business that has one is an <b>authorised deposit-taking institution</b>, or <b>ADI</b>, and the regulator APRA keeps an eye on it.</p>
        <div class="ct-widget le-adi"><p class="ct-small">Try it: could Nell open a savings account there?</p><div class="le-sort">${TAKERS.map((t, i) => `<div data-i="${i}"><div>${t.name}</div><div class="pk"><button data-a="y">Yes</button><button data-a="n">No</button></div><span class="why" aria-live="polite"></span></div>`).join('')}</div></div>
        <p>A bank with <b>shareholders</b> passes its profit to them. A <b>customer-owned</b> one has none to pay, so it can put the money into better rates or lower fees. Compare anyway: “can” isn’t “does”.</p>`,
    },
    {
      id: 'safe', pic: 'safe', kicker: 'The guarantee', title: 'What if the bank goes broke?',
      body: `<p>The government’s <b>Financial Claims Scheme</b> covers deposits up to <b>${money(GUARANTEE)}</b> for each person, at each ADI.</p>
        <div class="ct-widget le-safe">${slider('amt', 'In the bank', 10000, 600000, 10000, 400000)}${seg('How many banks', [[1, 'One bank'], [2, 'Two banks'], [3, 'Three banks']], 'n')}
          ${barRow('yes', 'Covered')}${barRow('no', 'Not covered')}${say()}</div>
        <p>Nell’s ${money(TIN)} is well inside. Shares, bonds and managed funds aren’t covered at all.</p>
        <p class="ct-tip"><b>Two names can be one bank.</b> Some brands share a licence, and then they share one ${money(GUARANTEE)} limit.</p>`,
    },
    {
      id: 'run', pic: 'run', kicker: 'Liquidity', title: 'Everybody wants it on Tuesday',
      body: `<p>A bank lends most of its deposits out, so it keeps some <b>liquid</b>: in cash, or in things it can sell the same day. This small bank holds ${money(LIQUID.deposits)} in deposits.</p>
        <div class="ct-widget le-run">${slider('run', 'Savers who want their money today', 0, 40, 1, 5)}
          ${barRow('cash', 'From cash')}${barRow('bonds', 'Sell bonds')}${barRow('short', 'Can’t pay yet')}${say()}</div>
        <p>A <b>super fund</b> has the opposite problem. Money arrives every payday, and most members can’t take it out until they retire. So it can buy toll roads, airports and other things you can’t sell on a Tuesday.</p>
        <p class="ct-small">Example figures. Real banks follow APRA’s liquidity rules, and solid ones can borrow from the Reserve Bank in a pinch.</p>`,
    },
    {
      id: 'hail', pic: 'hail', kicker: 'Insurance', title: 'A hundred farms and a hailstorm',
      body: `<p>Each year, a farm here has a ${pct(HAIL.chance)} chance of hail that costs ${money(HAIL.loss)}. On average that’s ${pct(HAIL.chance)} × ${money(HAIL.loss)} = <b>${money(F.expected)}</b> a year. But nobody has an average year. They have nothing, or disaster.</p>
        <div class="ct-widget le-hail"><p class="ct-small">All ${HAIL.farms} farms pay ${money(HAIL.premium)} each. Nell’s has the gold edge.</p>
          <div class="le-farms" aria-hidden="true">${Array.from({ length: HAIL.farms }, (_, i) => `<i${i === 47 ? ' class="le-mine"' : ''}></i>`).join('')}</div>
          <div class="ct-step"><button class="btn small" data-year>Play a year</button><button class="btn small" data-ten>Play ten</button></div>
          ${meters([['inn', 'Premiums'], ['out', 'Claims'], ['left', 'Insurer has']])}${say('No hail yet.')}</div>
        <p>That’s <b>risk pooling</b>. The many pay a little so the few don’t lose everything. The insurer can’t tell who’ll be hit, but it can guess how many.</p>`,
    },
    {
      id: 'fees', pic: 'fees', kicker: 'Managed funds', title: 'One per cent, for ever',
      body: `<p>A managed fund buys a bit of everything for you and takes a yearly <b>fee</b>. Two funds both grow ${pct(FUND.grows)} a year before fees. One charges ${pct(FUND.cheap)}, the other ${pct(FUND.dear)}. Nell puts in ${money(FUND.start)}.</p>
        <div class="ct-widget le-fees">${slider('yrs', 'Leave it for', 1, 40, 1, 1)}${barRow('cheap', `${pct(FUND.cheap)} fee`)}${barRow('dear', `${pct(FUND.dear)} fee`)}${say()}</div>
        <p>The fee comes out every year, and so does everything that money would have earned.</p>
        <p class="ct-small">Example only. No real fund grows by the same amount each year, and some years they lose money.</p>`,
    },
    {
      id: 'fringe', pic: 'fringe', kicker: 'Non-banks', title: 'Lenders without deposits',
      body: `<p>Not every lender is a bank. A <b>non-bank lender</b> borrows from big investors and lends that on. Finance companies and <b>buy now, pay later</b> apps work this way.</p>
        ${readout([['Take deposits?', 'no'], ['Covered by the guarantee?', 'nothing to cover'], ['Need a credit licence?', 'yes', 'good']])}
        <p>Buy now, pay later used to sit outside Australia’s credit law. Since <b>10 June 2025</b>, providers must hold a credit licence and belong to AFCA, the free complaints service.</p>
        <p class="ct-tip"><b>Borrowing from a non-bank isn’t less real.</b> Miss a payment and there are still fees, and it can still show on your credit report.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Where should it live?', choose: true,
      body: `<p>${money(TIN)}, three jobs: be there, cope, and grow. Pick a plan for Nell.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

const loss = (x) => (x < 0 ? 'bad' : x > 0 ? 'good' : '');

function wire(ctx) {
  const { $, $$, kick, later } = ctx;
  const F = figures();
  return {
    who() {
      const box = $('.le-kinds');
      onSeg(box, (id) => {
        const K = KINDS.find((k) => k.id === id);
        box.querySelector('[data-in]').textContent = K.inn;
        box.querySelector('[data-go]').textContent = K.out;
        box.querySelector('[data-for]').textContent = K.for;
        kick(box.querySelector('.le-io'), 'flip');
      }, 'bank', 'k');
    },
    adi() {
      $$('.le-adi [data-i]').forEach((el) => {
        const T = TAKERS[Number(el.dataset.i)];
        const btns = el.querySelectorAll('button');
        btns.forEach((b) => {
          b.onclick = () => {
            btns.forEach((x) => { x.disabled = true; if (x.dataset.a === T.a) x.classList.add('hit'); });
            if (b.dataset.a !== T.a) b.classList.add('miss');
            el.querySelector('.why').textContent = T.why;
          };
        });
      });
    },
    safe() {
      const box = $('.le-safe');
      let amt = 0;
      let n = 1;
      const show = () => {
        const ok = covered(amt, n);
        setBar(box, 'yes', ok / 600000, money(ok), 'good');
        setBar(box, 'no', (amt - ok) / 600000, money(amt - ok), amt > ok ? 'bad' : '');
        setSay(box, amt > ok ? `${money(amt - ok)} is on its own.${n < 3 ? ' Try splitting it between more banks.' : ''}` : n > 1 && amt > GUARANTEE ? `Split evenly over ${n} banks, every dollar is covered.` : 'All of it is covered.');
      };
      onSlide(box, 'amt', money, (v) => { amt = v; show(); });
      onSeg(box, (v) => { n = Number(v); show(); }, 1, 'n');
    },
    run() {
      const box = $('.le-run');
      const top = LIQUID.deposits * 0.4;
      onSlide(box, 'run', (v) => `${v}%`, (v) => {
        const R = run(v / 100);
        setBar(box, 'cash', R.cash / top, money(R.cash), 'good');
        setBar(box, 'bonds', R.bonds / top, money(R.bonds));
        setBar(box, 'short', R.short / top, money(R.short), R.short ? 'bad' : '');
        setSay(box, R.short ? 'Trouble. The rest is in home loans, and nobody can sell half a kitchen by lunch. This is a bank run.'
          : R.bonds ? 'The cash is gone, so it sells some government bonds. No drama yet.' : 'An ordinary day. Some take money out, others put it in.');
      });
    },
    hail() {
      const box = $('.le-hail');
      const farms = [...box.querySelectorAll('.le-farms i')];
      const btns = [...box.querySelectorAll('button')];
      const T = { years: 0, inn: 0, out: 0, nell: 0 };
      const show = (hits) => {
        setMeter(box, 'inn', money(T.inn));
        setMeter(box, 'out', money(T.out));
        setMeter(box, 'left', money(T.inn - T.out), loss(T.inn - T.out));
        if (!T.years) return;
        setSay(box, `Year ${T.years}: ${hits} farm${hits === 1 ? '' : 's'} hit. ${T.nell ? `Nell was hit ${T.nell === 1 ? 'once' : `${T.nell} times`} and paid only her premiums: ${money(HAIL.premium * T.years)} so far, for ${money(HAIL.loss * T.nell)} of damage.` : `Nell has paid ${money(HAIL.premium * T.years)} and slept well.`}`);
      };
      const year = () => {
        let hits = 0;
        farms.forEach((f, i) => {
          const hit = Math.random() < HAIL.chance;
          f.classList.toggle('hit', hit);
          if (hit) { hits++; if (i === 47) T.nell++; }
        });
        const P = pool(hits);
        T.years++;
        T.inn += P.inn;
        T.out += P.out;
        show(hits);
      };
      btns[0].onclick = year;
      btns[1].onclick = () => {
        if (reduced()) { for (let k = 0; k < 10; k++) year(); return; }
        btns.forEach((b) => { b.disabled = true; });
        for (let k = 0; k < 10; k++) later(() => { year(); if (k === 9) btns.forEach((b) => { b.disabled = false; }); }, k * 220);
      };
      show(0);
    },
    fees() {
      const box = $('.le-fees');
      onSlide(box, 'yrs', (v) => `${v} year${v === 1 ? '' : 's'}`, (v) => {
        const a = fundAfter(v, FUND.cheap);
        const b = fundAfter(v, FUND.dear);
        const top = fundAfter(40, FUND.cheap);
        setBar(box, 'cheap', a / top, money(a), 'good');
        setBar(box, 'dear', b / top, money(b));
        setSay(box, `The extra fee has cost her <b>${money(a - b)}</b>.${v >= 30 ? ' That’s a decent second-hand tractor and then some.' : ''}`);
      });
    },
    choose() {
      wireChoices(ctx, (id) => `<p>${VERDICT(F)[id]}</p><h3>All four, side by side</h3>
        <div class="ct-scroll"><table class="ct-table cmp le-cmp"><tr><th>Plan</th><th>Ordinary year</th><th>Dreadful year</th></tr>
        ${PICKS.map((k, i) => `<tr class="${k.id === id ? 'mine' : ''}" style="--i:${i}"><th>${k.name}</th><td class="${loss(F.good[k.id])}">${money(F.good[k.id])}</td><td class="${loss(F.bad[k.id])}">${money(F.bad[k.id])}</td></tr>`).join('')}</table></div>
        <p class="muted">A dreadful year here is ${money(HAIL.loss)} of hail and a 20% fall in the fund. With cover, the insurer pays for the hail. There’s no perfect plan, but only one of these survives the hail.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: TINNY, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'The flour goes back in the tin. On your own farm, storm cover in the Farm office works just like Nell’s: small and regular, until the day it isn’t.',
      url: MARGIN_URL, link: 'Open week 2 in Margin',
    },
  }, api);
}
