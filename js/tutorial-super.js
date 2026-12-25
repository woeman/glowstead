// Lesson: the slowest crop on the farm (WUCB105 week 11, superannuation).
// Nell takes on a nineteen-year-old farmhand, whose first payslip has a line on it that says SUPER. The
// returns, fees and balances are made up and worked out below (tested in tests/super.test.mjs). The rules
// (12%, Payday Super, 15% tax, access at 60 or 65, DASP) were checked against ato.gov.au and
// moneysmart.gov.au on 2026-12-25. Shell: js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, reduced, choices, wireChoices, press } from './lesson.js';
import { seg, wireSeg, slide, slider, read, meters, say, bars, setBar, compare, minus } from './lesson-bits.js';

const C = 'art/concept/';
const E = 'art/tutorials/credit/';

// ---------- the rules ----------
export const SG = 0.12; // super guarantee from 1 July 2025 (ATO)
export const FUND_TAX = 0.15; // on employer contributions going in
// ---------- the story's made-up numbers ----------
export const PAY = 500; // a week
export const EARN = 0.06; // a year, after fees
export const GROSS = 0.07; // a year, before fees
export const CAREER = 40;
export const OLD = { accounts: 3, each: 7000, fee: 150, years: 10 };
// Ten made-up years for three investment options.
export const OPTIONS = {
  growth: { name: 'Growth', r: [0.12, 0.18, -0.22, 0.16, 0.14, 0.09, -0.08, 0.20, 0.11, 0.13], t: 'Mostly shares and property. The bumpiest ride, and the biggest pile at the end of it.' },
  balanced: { name: 'Balanced', r: [0.08, 0.11, -0.12, 0.10, 0.09, 0.06, -0.04, 0.12, 0.08, 0.08], t: 'A bit of everything. Smaller falls, smaller rises.' },
  steady: { name: 'Conservative', r: [0.04, 0.05, 0.01, 0.04, 0.05, 0.03, 0.02, 0.05, 0.04, 0.04], t: 'Mostly cash and bonds. Hardly a bump, and hardly a hill.' },
};
// Four ways to handle it: return before fees, and the yearly fee.
export const FUNDS = {
  low: { gross: 0.07, fee: 0.006, worst: -0.22 }, dear: { gross: 0.07, fee: 0.018, worst: -0.22 },
  safe: { gross: 0.045, fee: 0.005, worst: 0.01 }, none: { gross: 0.062, fee: 0.008, worst: -0.12 },
};
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f11-notes';

// ---------- the maths ----------
export const guarantee = (pay) => pay * SG;
// A year's super after the 15% tax going in.
export const yearly = (pay = PAY) => guarantee(pay) * 52 * (1 - FUND_TAX);
// The same amount added at the end of every year, compounding at r.
export const pile = (perYear, years, r) => (r ? perYear * (((1 + r) ** years - 1) / r) : perYear * years);
// A balance left alone, less a flat fee each year.
export const alone = (start, fee, years, r) => start * (1 + r) ** years - pile(fee, years, r);
export const path = (rs, start = 10000) => rs.reduce((a, r) => a.concat(a[a.length - 1] * (1 + r)), [start]);
export const fundEnd = (id) => pile(yearly(), CAREER, FUNDS[id].gross - FUNDS[id].fee);

// ---------- pictures ----------
const PICS = {
  intro: { src: `${C}machines-2.jpg`, kind: 'paint', alt: 'An old green tractor parked in red dirt at sunset.' },
  slip: { src: `${E}envelopes.webp`, kind: 'print', alt: 'An engraving of hands sorting coins into pay envelopes.', cap: 'An extra envelope.' },
  tax: { src: `${E}adding-machine.webp`, kind: 'print', alt: 'An engraving of an old adding machine spilling paper tape.', cap: 'Less for the tax office, more for later.' },
  tree: { src: `${C}start-6.jpg`, kind: 'paint', alt: 'Empty timber garden beds in red dirt, waiting to be planted.' },
  fees: { src: `${E}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Only one per cent, it says.' },
  lost: { src: `${E}credit-files.webp`, kind: 'print', alt: 'An engraving of a small figure in a huge maze.', cap: 'It’s in here somewhere.' },
  option: { src: 'art/tutorials/risk/dust-storm.webp', kind: 'paint', alt: 'A red dust storm rolling over the farm and its covered beds.' },
  gate: { src: `${C}start-3.jpg`, kind: 'paint', alt: 'A fenced farmyard with its gate and an old tractor inside.' },
  choose: { src: `${E}checklist.webp`, kind: 'print', alt: 'An engraving of a cross little gavel ticking off a long list.', cap: 'One form. Ten minutes.' },
  quiz: { src: `${E}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: `${C}dream-1.jpg`, kind: 'paint', alt: 'Curved rows of glowing crops under tall gums at sunset.' },
};

// A seedling in a kerosene tin, for the progress bar.
const TIN = `<svg class="ct-harv" viewBox="0 0 72 72" aria-hidden="true">
  <path d="M20 42h32l-3 28H23z" fill="#b8412a" stroke="#4a1408" stroke-width="1.5"/><path d="M19 42h34" stroke="#e9c46a" stroke-width="4" stroke-linecap="round"/>
  <path d="M36 42V20" stroke="#5f7d34" stroke-width="4" stroke-linecap="round"/>
  <path class="trim" d="M36 26C22 26 16 16 17 7c12 0 19 7 19 19zM36 20c0-11 7-17 19-17 0 11-7 17-19 17z" fill="#8fd04a" stroke="#2f4a1a" stroke-width="1.5"/></svg>`;

const k$ = (x) => (x >= 1000 ? `$${Math.round(x / 1000).toLocaleString('en-AU')}k` : money(x));

// ---------- the hands-on panels ----------
function slipBox() {
  return `<div class="ct-widget su-slip">${slide('pay', 'Ordinary pay for the week', { min: 100, max: 1500, step: 50, value: PAY })}
    <div class="su-paper"><b>PAY SLIP</b><p><span>Wages</span><span data-read="wage"></span></p><p class="hi"><span>Super (${pct(SG)})</span><span data-read="sg"></span></p><p class="tot"><span>Cost to Nell</span><span data-read="all"></span></p></div>${say()}</div>`;
}

function taxBox() {
  return `<div class="ct-widget su-tax"><p class="ct-small">Try it: $100 of earnings. What tax rate would it get as pay?</p>${seg('r', 'Tax rate', [['0.15', '15%'], ['0.3', '30%'], ['0.45', '45%']], 1)}
    ${bars([['hand', 'Paid as wages'], ['fund', 'Paid into super']])}${say()}</div>`;
}

function treeBox() {
  return `<div class="ct-widget su-tree"><svg class="lx-svg" viewBox="0 0 320 190" role="img" aria-label="A tree that grows with the years.">
      <path d="M0 176h320" stroke="#a8502e" stroke-width="4"/>
      <g class="grow"><path d="M160 176c-3-30-4-52-2-84" stroke="#8a5a34" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M158 122L124 88M159 112L198 76" stroke="#8a5a34" stroke-width="7" stroke-linecap="round" fill="none"/>
        <g class="leaf"><circle cx="118" cy="78" r="30"/><circle cx="206" cy="68" r="32"/><circle cx="160" cy="48" r="42"/><circle cx="138" cy="98" r="20"/><circle cx="184" cy="96" r="20"/></g>
        <g class="fruit"><circle cx="112" cy="84" r="5"/><circle cx="150" cy="36" r="5"/><circle cx="178" cy="62" r="5"/><circle cx="214" cy="78" r="5"/><circle cx="140" cy="70" r="5"/></g></g></svg>
    ${slide('y', 'Years growing', { min: 1, max: 45, step: 1, value: 5 })}
    <div class="su-split" aria-hidden="true"><i class="in"></i><i class="gr"></i></div>
    <p class="ct-legend"><span class="sw pos"></span>Put in: <b data-read="put"></b> <span class="sw crop"></span>Growth: <b data-read="gain"></b></p>${say()}</div>`;
}

function feeBox() {
  return `<div class="ct-widget su-fee">${seg('f', 'Yearly fee', [['0.005', '0.5% fee'], ['0.01', '1%'], ['0.015', '1.5%'], ['0.02', '2%']], 0)}
    ${bars([['keep', 'At the end'], ['gone', 'Lost to fees']])}${say()}</div>`;
}

function jarsBox() {
  return `<div class="ct-widget su-jars"><div class="su-row">${['The bakery', 'The bottle shop', 'The car wash'].map((n) => `<div class="su-jar"><i></i><b>${money(OLD.each)}</b><span>${n}</span></div>`).join('')}</div>
    <div class="ct-step"><button class="btn small" data-go="apart">Leave them 10 years</button><button class="btn small" data-go="one">Combine, then 10 years</button></div>${say('Three old jobs, three forgotten accounts.')}</div>`;
}

const PW = 330;
const PH = 150;
const px = (i) => 10 + (i / 10) * (PW - 20);
const py = (v) => PH - 16 - ((v - 8000) / 13500) * (PH - 30);
function optionBox() {
  return `<div class="ct-widget su-opt">${seg('o', 'Investment option', Object.entries(OPTIONS).map(([id, o]) => [id, o.name]), 0)}
    <svg class="lx-svg" viewBox="0 0 ${PW} ${PH}" role="img" aria-label="What $10,000 became over ten made-up years in each option."><path d="M10 ${py(10000)}H${PW - 10}" class="base"/>
      ${Object.entries(OPTIONS).map(([id, o]) => `<polyline data-o="${id}" points="${path(o.r).map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}"/>`).join('')}
      <text x="12" y="${PH - 2}">Year 0</text><text x="${PW - 10}" y="${PH - 2}" text-anchor="end">Year 10</text></svg>
    ${meters([['$10,000 became', 'end'], ['Worst year', 'worst'], ['On $500,000', 'big']])}${say()}</div>`;
}

const ASK = [
  { t: 'I’m 24 and I’ve seen a ute', open: false, x: 'Closed. It’s a very nice ute. The money stays put until you’re at least 60, apart from a few serious exceptions such as severe financial hardship.' },
  { t: 'I’m 61 and I’ve just retired', open: true, x: 'Open. From 60, you can usually get at it once you retire or leave an employer.' },
  { t: 'I’m 66 and still working', open: true, x: 'Open. From 65 it’s yours, working or not.' },
  { t: 'I was here on a visa, and I’ve gone home', open: true, x: 'Open, once you’ve left and the visa has ended. It’s called a Departing Australia Superannuation Payment (DASP). Most of it is usually taxed at 35%, or 65% for working holiday makers.' },
  { t: 'A bloke online can get it out early, for a fee', open: false, x: 'Closed, and it’s a scam. Getting super out illegally can cost you the money, plus tax and penalties.' },
];
function gateBox() {
  return `<div class="ct-widget su-gate"><div class="su-yard"><span class="post"></span><span class="leafgate"><i></i><i></i><i></i></span><span class="post r"></span><b data-read="st">Shut</b></div>
    <div class="lx-tiles">${ASK.map((a, i) => `<button data-i="${i}" aria-pressed="false">“${a.t}”</button>`).join('')}</div>${say('Who’s asking?')}</div>`;
}

const PICKS = [
  { id: 'low', name: 'A low-fee growth fund', sub: `Earns ${pct(FUNDS.low.gross)}, charges ${pct(FUNDS.low.fee)}`, img: `${C}crops-10.jpg`, paint: true },
  { id: 'dear', name: 'The one with the lovely app', sub: `Earns ${pct(FUNDS.dear.gross)}, charges ${pct(FUNDS.dear.fee)}`, img: `${E}the-tab.webp` },
  { id: 'safe', name: 'A conservative option', sub: `Earns ${pct(FUNDS.safe.gross)}, charges ${pct(FUNDS.safe.fee)}`, img: `${E}wheat-silo.webp` },
  { id: 'none', name: 'Leave the form blank', sub: 'Take whatever comes', img: `${E}diary.webp` },
];
const VERDICT = {
  low: (F) => `Time does the heavy lifting: about <b>${money(F.low)}</b>. There’ll be horrible years on the way, but at nineteen there are forty more to recover in. The hard part is not panicking in the horrible ones.`,
  dear: (F) => `The same investments, with a bigger bite taken every year. The app costs <b>${money(F.low - F.dear)}</b> by the end. It would want to be a very good app.`,
  safe: (F) => `No scares, and not much growth: <b>${money(F.low - F.safe)}</b> less than the growth fund over forty years. A steady option makes more sense close to retirement, when there’s no time to wait out a bad patch.`,
  none: (F) => `Not a disaster. Your employer checks whether you already have a fund and pays into that, or uses its default if you don’t. Defaults are usually sensible, and this one ends up at <b>${money(F.none)}</b>. But ten minutes with the ATO’s YourSuper comparison tool might beat it.`,
};

export const QUIZ = [
  {
    q: 'The farmhand earns $650 this week in ordinary pay. How much super does Nell have to pay on top?',
    o: ['$65.00', '$78.00', '$97.50', '$12.00'],
    a: 1,
    x: '12% × $650 = $78. It’s paid by the employer as well as the wage, not taken out of it.',
  },
  {
    q: 'An employer pays $2,000 into a worker’s super fund. After the usual tax on contributions, how much is left to invest?',
    o: ['$2,000', '$1,400', '$1,760', '$1,700'],
    a: 3,
    x: 'Employer contributions are usually taxed at 15% going in: $2,000 × 15% = $300, which leaves $1,700.',
  },
  {
    q: 'Two funds earn the same return before fees. One charges 0.5% a year and the other 1.5%. Why is the gap after 40 years so much bigger than 1%?',
    o: ['The dearer fund pays more tax', 'The fee doubles every year', 'Money lost to fees each year also misses out on all its later growth', 'It isn’t: the gap is about 1%'],
    a: 2,
    x: 'Compounding works on fees too. Every dollar taken early would have kept growing for decades.',
  },
];

function cards() {
  const g = guarantee(PAY);
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 11 · Superannuation', title: 'The slowest crop on the farm',
      body: `<p class="ct-lede">Nell has taken on a farmhand, nineteen, good with a shovel and suspicious of paperwork. The first payslip has gone down well, apart from one line. “What’s SUPER, and why can’t I have it?”</p>
        ${readout([['Pay this week', money(PAY)], ['Super', money(g), 'good'], ['Can be spent', 'in about 41 years', 'hot']])}
        <p><b>Superannuation</b> is money put away for when you stop working. Think of it as a crop that takes forty years. Nobody would plant it by choice, so the law plants it for you.</p>
        <p class="quip">Nell has looked thirty-two since 1957. Her super fund has sent several letters.</p>`,
    },
    {
      id: 'slip', pic: 'slip', kicker: 'The super guarantee', title: 'Twelve per cent on top',
      body: `<p>Your employer has to pay <b>${pct(SG)}</b> of your ordinary earnings into a super fund. It’s <b>as well as</b> your wage, not out of it.</p>
        ${slipBox()}
        <p>Casual and part-time workers get it too. If you’re under 18, you only get it when you work more than 30 hours in the week.</p>
        <p class="ct-tip"><b>Check it’s really arriving.</b> Since 1 July 2026 it’s due with every pay, and should reach your fund within 7 business days of payday. You can see it in myGov, under the ATO.</p>`,
    },
    {
      id: 'tax', pic: 'tax', kicker: 'Tax', title: 'Why put it in there?',
      body: `<p>To make up for locking your money away, the government taxes it lightly. Employer contributions are usually taxed at <b>${pct(FUND_TAX)}</b> going in, and so is what they earn each year.</p>
        ${taxBox()}
        <p>That’s why some people ask for extra pay to go into super, which is called <b>salary sacrifice</b>. There’s a yearly cap on how much gets the low rate.</p>
        <p class="ct-small">Leaves out the Medicare levy, and the extra tax very high earners pay on contributions.</p>`,
    },
    {
      id: 'tree', pic: 'tree', kicker: 'Compounding', title: 'Plant it, then wait',
      body: `<p>Say the farmhand always earns ${money(PAY)} a week, and the fund earns ${pct(EARN)} a year after fees. ${money(yearly())} goes in each year, after tax. Slide the years along.</p>
        ${treeBox()}
        <p>For the first decade it’s mostly the money put in. After that the <b>growth starts growing</b>, and it never stops showing off.</p>
        <p class="ct-small">Prices rise too, so a big number in forty years will buy a lot less than it does today.</p>`,
    },
    {
      id: 'fees', pic: 'fees', kicker: 'Fees', title: 'The one per cent that isn’t',
      body: `<p>Every fund charges fees. A difference of 1% sounds like nothing. Here are ${CAREER} years of the same pay, with investments earning ${pct(GROSS)} before fees.</p>
        ${feeBox()}
        <p>You’d never notice it going. There’s no bill. It just quietly doesn’t grow.</p>
        <p class="ct-tip"><b>Compare before you pick.</b> The ATO’s YourSuper comparison tool lines up fees and returns, and it’s free.</p>`,
    },
    {
      id: 'lost', pic: 'lost', kicker: 'Lost accounts', title: 'Three jobs, three funds',
      body: `<p>Before the farm, the farmhand had three jobs and collected a super account at each. Every one charges ${money(OLD.fee)} a year, whether or not anything’s going in.</p>
        ${jarsBox()}
        <p>It’s less common now. Since November 2021 your fund is “stapled” to you, and follows you to the next job unless you choose another.</p>
        <p class="ct-tip"><b>Before you combine accounts,</b> check whether an old one has insurance you’d want to keep.</p>`,
    },
    {
      id: 'option', pic: 'option', kicker: 'Investment options', title: 'How bumpy do you want it?',
      body: `<p>Super isn’t an investment itself. It’s a shed you keep investments in, and most funds let you choose what goes in the shed.</p>
        ${optionBox()}
        <p>A fall at 25 is a bad year. The same fall at 64 is a different retirement. So people often start with growth and slowly steady the ship.</p>`,
    },
    {
      id: 'gate', pic: 'gate', kicker: 'Getting it out', title: 'The gate stays shut',
      body: `<p>The deal for all that low tax is that you leave it alone. Tap someone to see if the gate opens.</p>
        ${gateBox()}
        <p class="muted">These are the usual rules, not advice. The ATO and Moneysmart have the details.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'Which box do you tick?', choose: true,
      body: `<p>New job, new form. The farmhand is nineteen, and it’ll be <b>forty years</b> or more before the gate opens. Pick one.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, kick, later, tween, floatText } = ctx;
  return {
    slip() {
      const box = $('.su-slip');
      const input = slider(box, 'pay');
      const show = () => {
        const p = Number(input.value);
        const s = guarantee(p);
        read(box, 'pay', money(p)); read(box, 'wage', money(p, true)); read(box, 'sg', money(s, true)); read(box, 'all', money(p + s, true));
        read(box, 'say', `${pct(SG)} × ${money(p)} = <b>${money(s)}</b> a week, or ${money(s * 52)} a year.`);
      };
      input.oninput = show;
      show();
    },

    tax() {
      const box = $('.su-tax');
      const show = (r) => {
        const hand = 100 * (1 - r);
        const fund = 100 * (1 - FUND_TAX);
        setBar(box, 'hand', hand / 100, money(hand));
        setBar(box, 'fund', fund / 100, money(fund), 'win');
        read(box, 'say', fund - hand < 0.5 ? 'Level going in. The saving comes later, on what it earns, and you can’t touch it for decades.' : `${money(fund - hand)} more working for you, in return for not touching it for decades.`);
      };
      wireSeg(box, 'r', (v) => show(Number(v)));
      later(() => show(0.3), reduced() ? 0 : 250);
    },

    tree() {
      const box = $('.su-tree');
      const input = slider(box, 'y');
      const top = pile(yearly(), 45, EARN);
      const show = (y = Number(input.value)) => {
        const n = Math.round(y);
        const all = pile(yearly(), n, EARN);
        const put = yearly() * n;
        read(box, 'y', String(n));
        box.querySelector('.grow').style.transform = `scale(${0.13 + 0.87 * Math.sqrt(all / top)})`;
        box.querySelector('.fruit').style.opacity = n >= 25 ? '1' : '0';
        box.querySelector('.su-split .in').style.transform = `scaleX(${put / top})`;
        box.querySelector('.su-split .gr').style.transform = `scaleX(${all / top})`;
        read(box, 'put', k$(put)); read(box, 'gain', k$(all - put));
        read(box, 'say', `After ${n} year${n === 1 ? '' : 's'}: <b>${money(all)}</b>. ${all - put > put ? `Growth has overtaken everything ever put in.` : n < 10 ? 'Barely up to your knee.' : 'Now you can see it from the road.'}`);
      };
      let touched = false;
      input.oninput = () => { touched = true; show(); };
      show();
      // Grow it once, so it's plain what the slider does.
      later(() => tween(2200, (k) => { if (touched) return; input.value = String(Math.round(5 + 25 * k)); show(); }), reduced() ? 0 : 700);
    },

    fees() {
      const box = $('.su-fee');
      const free = pile(yearly(), CAREER, GROSS);
      const base = pile(yearly(), CAREER, GROSS - 0.005);
      const show = (f) => {
        const end = pile(yearly(), CAREER, GROSS - f);
        setBar(box, 'keep', end / free, k$(end));
        setBar(box, 'gone', (free - end) / free, k$(free - end), 'bad');
        read(box, 'say', f === 0.005 ? `Ends with ${money(end)}. Now try the others.` : `${((f - 0.005) * 100).toFixed(1).replace('.0', '')} point${f === 0.015 ? '' : 's'} more in fees than the first fund, and ${money(base - end)} less at the end. That’s ${pct((base - end) / base, 0)} of the pile.`);
      };
      wireSeg(box, 'f', (v) => show(Number(v)));
      later(() => show(0.005), reduced() ? 0 : 250);
    },

    lost() {
      const box = $('.su-jars');
      const jars = [...box.querySelectorAll('.su-jar')];
      const each = alone(OLD.each, OLD.fee, OLD.years, EARN);
      const one = alone(OLD.each * OLD.accounts, OLD.fee, OLD.years, EARN);
      const full = one;
      const set = (vals) => jars.forEach((j, i) => {
        j.classList.toggle('gone', vals[i] === 0);
        j.querySelector('i').style.transform = `scaleY(${Math.max(0.02, vals[i] / full)})`;
        j.querySelector('b').textContent = vals[i] ? money(vals[i]) : 'Closed';
      });
      set([OLD.each, OLD.each, OLD.each]);
      box.querySelectorAll('[data-go]').forEach((b) => {
        b.onclick = () => {
          const apart = b.dataset.go === 'apart';
          set(apart ? [each, each, each] : [0, one, 0]);
          kick(jars[1], 'pop');
          read(box, 'say', apart ? `Three lots of fees, ten times over. Together they come to <b>${money(each * 3)}</b>.` : `One lot of fees. It comes to <b>${money(one)}</b>, which is ${money(one - each * 3)} more for filling in one form.`);
        };
      });
    },

    option() {
      const box = $('.su-opt');
      const show = (id) => {
        const o = OPTIONS[id];
        const p = path(o.r);
        const w = Math.min(...o.r);
        box.querySelectorAll('[data-o]').forEach((l) => l.classList.toggle('on', l.dataset.o === id));
        read(box, 'end', money(p[p.length - 1]));
        read(box, 'worst', minus(w), w < 0 ? 'neg' : '');
        read(box, 'big', `${w < 0 ? '−' : '+'}${k$(Math.abs(w) * 500000)}`, w < 0 ? 'neg' : '');
        read(box, 'say', o.t);
      };
      wireSeg(box, 'o', show);
      show('growth');
    },

    gate() {
      const box = $('.su-gate');
      const btns = [...box.querySelectorAll('[data-i]')];
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          const a = ASK[Number(b.dataset.i)];
          box.classList.toggle('open', a.open);
          read(box, 'st', a.open ? 'Open' : 'Shut');
          read(box, 'say', a.x);
          if (!a.open) kick(box.querySelector('.su-yard'), 'rattle');
          // The gate is above the list, so on a small phone bring it back into view.
          later(() => box.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }), 60);
        };
      });
    },

    choose() {
      const F = Object.fromEntries(Object.keys(FUNDS).map((id) => [id, fundEnd(id)]));
      wireChoices(ctx, (id) => `<p>${VERDICT[id](F)}</p><h3>Forty years, side by side</h3>
        ${compare(['Choice', 'After fees', 'At the end', 'Worst year'], PICKS.map((k) => { const f = FUNDS[k.id]; return { id: k.id, cells: [k.name, pct(f.gross - f.fee), money(F[k.id]), minus(f.worst)], bad: [] }; }), id)}
        <p class="muted">Made-up returns on the same pay. Real ones jump about, and nobody can promise them.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(), pics: PICS, wire, rider: TIN, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'The farmhand ticks a box, shrugs, and goes back to the beans. On your own farm, the giants in the forest work the same way: plant one, leave it alone, and let time do the showing off.',
      url: MARGIN_URL, link: 'Open week 11 in Margin',
    },
  }, api);
}
