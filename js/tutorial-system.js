// Lesson: Kev's freezer (WUCB105 week 1, the Australian financial system).
// Kev needs $5,000 for a freezer and the town has it in jars. How does the money get from one to the
// other? Every figure is made up and worked out below (tested in tests/system.test.mjs); the shell is
// js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, choices, wireChoices } from './lesson.js';
import { paint, print, spot, slider, onSlide, seg, onSeg, say, setSay, barRow, setBar, coin } from './lesson-kit.js';

// ---------- the story's made-up numbers ----------
export const FREEZER = 5000;
export const YEARS = 3;
export const LENDERS = [
  { id: 'merv', name: 'Merv', has: 2000, back: 3, ok: true, says: 'Fine by me. Three years, five years, whatever suits.' },
  { id: 'dot', name: 'Dot', has: 1500, back: 1, ok: false, says: 'Love to, but the oven’s on its last legs. I’d want it back by Christmas.' },
  { id: 'stan', name: 'Stan', has: 1200, back: 3, ok: false, says: 'What if nobody buys ice cream? I’d lose the lot.' },
  { id: 'ilse', name: 'Ilse', has: 1000, back: 3, ok: true, says: 'Yes. In return, one lemon ice a week. Put that in writing.' },
];
export const BANK = { deposit: 0.04, loan: 0.08 };
export const SHARES = { n: 1000, price: 2, later: 2.6, lot: 100 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f1-notes';

// ---------- the sums ----------
export function figures() {
  const direct = LENDERS.filter((l) => l.ok).reduce((s, l) => s + l.has, 0);
  return {
    town: LENDERS.reduce((s, l) => s + l.has, 0),
    direct,
    short: FREEZER - direct,
    ...spread(BANK.deposit, BANK.loan),
    raised: SHARES.n * SHARES.price,
  };
}
// What the bank pays savers, charges Kev, and keeps, in a year on the freezer money.
export function spread(deposit, loan, on = FREEZER) {
  return { pays: on * deposit, charges: on * loan, keeps: on * loan - on * deposit, points: (loan - deposit) * 100 };
}

// ---------- the cards ----------
const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: paint(`${C}buildings-11.jpg`, 'A small timber stall on red dirt, stacked with produce at golden hour.'),
  tab: spot(`${E}the-tab.webp`, 'An engraving of a shopkeeper beside a counter bell and a thick clipboard.', 'Flavours, planned. Freezer, not.'),
  sort: print(`${E}envelopes.webp`, 'An engraving of hands sorting coins into envelopes.', 'Some have it. Some need it.'),
  direct: print(`${E}across-the-desk.webp`, 'An engraving of a document passing from one hand to another across a table.', 'Straight from saver to borrower.'),
  bank: paint(`${C}buildings-1.jpg`, 'A red barn with a lit glasshouse beside it at golden hour.'),
  spread: print(`${E}adding-machine.webp`, 'An engraving of an old adding machine spilling a long curl of paper tape.', 'What’s left in the middle.'),
  turn: print(`${E}scales.webp`, 'An engraving of a grocer weighing loaves on a balance scale.', 'Small in, large out.'),
  shares: print(`${E}letters.webp`, 'An engraving of a tray of tied letters beside a fountain pen.', 'Signed, sealed, sold on.'),
  time: paint(`${C}start-1.jpg`, 'A red dirt road winding away past a farm gate into the distance.'),
  choose: paint(`${C}dream-2.jpg`, 'A big farm shed with its lights on at dusk, with garden beds around it.'),
  quiz: print(`${E}fine-print.webp`, 'An engraving of a hand holding a magnifying glass over a page.', 'Three quick ones.'),
  done: paint(`${C}buildings-2.jpg`, 'A busy farm stall under festoon lights, piled with glowing produce.'),
};
const figure = (key) => draw(PICS[key]);

const WHO = [
  { id: 'merv', name: 'Merv', line: 'Earns $900 a month at the honesty box. Spends $600.', a: 's', why: 'He has $300 a month to spare, so he’s a surplus unit.' },
  { id: 'kev', name: 'Kev', line: 'Has $400. Wants a $5,000 freezer.', a: 'd', why: 'He wants to spend more than he has, so he’s a deficit unit.' },
  { id: 'dot', name: 'Dot', line: 'Puts a bit away from the kitchen every week.', a: 's', why: 'Spending less than she earns makes her a saver.' },
  { id: 'shire', name: 'The water board', line: 'Is laying forty miles of new pipe.', a: 'd', why: 'Firms and governments often spend on big things long before the money comes back, so they’re often deficit units.' },
];

const TURNS = [
  ['Size', 'Lots of small deposits', 'One $5,000 loan'],
  ['Maturity', 'Savers can take it out any day', 'Kev has three years to pay'],
  ['Risk', 'Kev might not pay back', 'Savers’ deposits don’t depend on Kev'],
  ['Liquidity', 'A freezer can’t buy the groceries', 'Savers can spend their balance today'],
];

const PAPERS = [
  ['Bank bill, due in 90 days', 'm', 'Debt of a year or less: money market.'],
  ['Government bond, due in 10 years', 'c', 'Debt of more than a year: capital market.'],
  ['Shares in a company', 'c', 'Shares have no end date at all, so they belong in the capital market.'],
  ['Treasury note, due in 6 months', 'm', 'The government borrowing for a few months: money market.'],
];

// Rows with two buttons each; the right one lights up and says why.
const sorter = (rows, A, B) => `<div class="le-sort">${rows.map((r, i) => `<div data-i="${i}"><div>${r.name}${r.line ? `<small>${r.line}</small>` : ''}</div><div class="pk"><button data-a="${A[0]}">${A[1]}</button><button data-a="${B[0]}">${B[1]}</button></div><span class="why" aria-live="polite"></span></div>`).join('')}</div>`;
function wireSorter(box, rows, kick, done) {
  let left = rows.length;
  let right = 0;
  box.querySelectorAll('[data-i]').forEach((el) => {
    const R = rows[Number(el.dataset.i)];
    const btns = el.querySelectorAll('button');
    btns.forEach((b) => {
      b.onclick = () => {
        btns.forEach((x) => { x.disabled = true; if (x.dataset.a === R.a) x.classList.add('hit'); });
        if (b.dataset.a === R.a) right++; else b.classList.add('miss');
        el.querySelector('.why').textContent = R.why;
        kick(el, 'pop');
        if (!--left) done(right);
      };
    });
  });
}

const PICKS = [
  { id: 'bank', name: 'Borrow from the bank', sub: `${money(FREEZER)} at ${pct(BANK.loan)} a year`, img: `${E}across-the-desk.webp` },
  { id: 'town', name: 'Borrow from the town', sub: 'IOUs, straight to each neighbour', img: `${E}envelopes.webp` },
  { id: 'shares', name: 'Sell shares', sub: `${SHARES.n.toLocaleString('en-AU')} of them at ${money(SHARES.price)}`, img: `${E}letters.webp` },
  { id: 'wait', name: 'Wait and save', sub: 'Out of $100 a month', img: `${E}scales.webp` },
];
const VERDICT = (F) => ({
  bank: `One form, one lender, the whole ${money(FREEZER)}. That’s indirect finance. It costs up to ${money(F.charges)} in interest in the first year, and the bank will check he can afford it.`,
  town: `Direct finance, and it might be cheaper: Kev and his neighbours can split the ${money(F.keeps)} the bank would keep. But only ${money(F.direct)} suits him, so he’s still ${money(F.short)} short.`,
  shares: `No repayments, and no interest. But it raises only ${money(F.raised)}, and whoever buys them owns part of the business and a share of every profit from now on.`,
  wait: 'No debt and nobody to answer to. It also takes about four years, and the summers come once each.',
});

export const QUIZ = [
  {
    q: 'Merv puts $2,000 in a term deposit. His bank lends the money to Kev. What is this?',
    o: ['Direct finance', 'Indirect finance', 'A secondary market trade', 'A share issue'],
    a: 1,
    x: 'The bank stands in the middle: Merv has a claim on the bank, and the bank has a claim on Kev. If Kev sold Merv an IOU himself, that would be direct finance.',
  },
  {
    q: 'You buy 50 shares in a big company on the ASX from another investor. How much of your money does the company get?',
    o: ['All of it', 'Half of it', 'Only the brokerage', 'None of it'],
    a: 3,
    x: 'That’s the secondary market: the money goes to the investor who sold. The company was paid once, when the shares were first sold in the primary market.',
  },
  {
    q: 'A bank pays savers 3% a year and lends the same $20,000 at 7.5%. What is its spread in dollars for the year?',
    o: ['$600', '$900', '$1,500', '$2,100'],
    a: 1,
    x: 'It charges 7.5% × $20,000 = $1,500 and pays 3% × $20,000 = $600. The gap is $900, which has to cover staff, bad loans and profit.',
  },
];

function cards(F) {
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 1 · The financial system', title: 'Kev needs a freezer',
      body: `<p class="ct-lede">Kev has forty-one flavours of ice cream worked out and nowhere cold to put them. A proper freezer costs <b>${money(FREEZER)}</b>. Kev has $400 and a spoon.</p>
        ${figure('tab')}
        <p>The town has the money. It’s in jars, tins and one boot, doing nothing.</p>
        ${readout([...LENDERS.map((l) => [l.name, money(l.has)]), ['All together', money(F.town), 'good']])}
        <p>Getting spare money from people who have it to people who can use it is the whole job of the <b>financial system</b>.</p>
        <p class="quip">The boot declined to comment.</p>`,
    },
    {
      id: 'sort', pic: 'sort', kicker: 'Savers and borrowers', title: 'Who has it, who needs it?',
      body: `<p>Anyone with more money than they need right now is a <b>surplus unit</b>: a saver. Anyone who needs more than they have is a <b>deficit unit</b>: a borrower.</p>
        <div class="ct-widget le-who"><p class="ct-small">Try it: sort these four.</p>${sorter(WHO, ['s', 'Saver'], ['d', 'Borrower'])}${say()}</div>
        <p>In most years, households as a group are savers. Companies and governments are often borrowers.</p>
        <p class="ct-tip"><b>It isn’t about being rich.</b> A big company that borrows to build is a deficit unit. A pensioner with $20 to spare is a surplus unit.</p>`,
    },
    {
      id: 'direct', pic: 'direct', kicker: 'Direct finance', title: 'Kev goes door to door',
      body: `<p>Kev’s first idea: borrow straight from the neighbours for ${YEARS} years, and write each one an IOU. That’s <b>direct finance</b>. Nobody stands in between.</p>
        <div class="ct-widget le-ask"><p class="ct-small">Try it: knock on each door.</p>
          <div class="le-sort">${LENDERS.map((l, i) => `<div data-i="${i}"><div>${l.name}<small>Has ${money(l.has)}</small></div><div class="pk"><button>Knock</button></div><span class="why" aria-live="polite"></span></div>`).join('')}</div>
          ${barRow('got', 'Raised so far')}${say(`He needs ${money(FREEZER)}.`)}</div>
        <p>Big companies and governments do this every day, selling <b>bonds</b> and <b>shares</b> to investors. It works because thousands of people know their name. Forty-one people know Kev.</p>`,
    },
    {
      id: 'bank', pic: 'bank', kicker: 'Indirect finance', title: 'Someone in the middle',
      body: `<p>Kev’s second idea: the bank. Savers lend to the bank, and the bank lends to Kev. The bank is a <b>financial intermediary</b>, and this is <b>indirect finance</b>.</p>
        <div class="ct-widget le-mid">
          ${seg('How the money gets there', [['bank', 'Through the bank'], ['direct', 'Straight to Kev']], 'way')}
          <div class="le-flow"><div class="who" data-w="saver">Merv<span>lends $2,000</span></div><i class="ar"></i><div class="who mid" data-w="bank">The bank<span></span></div><i class="ar"></i><div class="who" data-w="kev">Kev<span></span></div></div>
          ${seg('How the summer goes', [['ok', 'Good summer'], ['bust', 'Kev can’t pay']], 'luck')}
          ${say()}</div>
        <p>Deposits at Australian banks, credit unions and building societies are also guaranteed by the government, up to <b>$250,000</b> for each person at each one. Shares and bonds aren’t.</p>`,
    },
    {
      id: 'spread', pic: 'spread', kicker: 'The bank’s cut', title: 'What the middle costs',
      body: `<p>The bank pays savers one rate and charges borrowers a higher one. The gap is the <b>spread</b>.</p>
        <div class="ct-widget le-spread">${slider('dep', 'It pays savers', 0, 8, 0.5, BANK.deposit * 100)}${slider('loan', 'It charges Kev', 4, 14, 0.5, BANK.loan * 100)}
          ${barRow('pays', 'To savers')}${barRow('keeps', 'The spread')}${barRow('charges', 'From Kev')}${say()}</div>
        <p>That isn’t all profit. It pays for staff and branches, and covers the borrowers who never pay back.</p>
        <p class="ct-small">One year on ${money(FREEZER)}, before any of the loan is paid off. The rates are made up for the lesson.</p>`,
    },
    {
      id: 'turn', pic: 'turn', kicker: 'Asset transformation', title: 'Turning one thing into another',
      body: `<p>A bank doesn’t just pass money along. It turns what savers want to give into what borrowers want to get.</p>
        <div class="ct-widget le-tf"><p class="ct-small">Try it: tap each one to turn it over.</p><div class="le-turns">${TURNS.map(([n, a], i) => `<button data-i="${i}" aria-pressed="false"><b>${n}</b><span>${a}</span></button>`).join('')}</div>${say('Four to turn.')}</div>
        <p>It can do this because it has thousands of savers. They don’t all want their money back on the same day, and most borrowers do pay.</p>
        <p class="ct-tip"><b>Size, maturity, risk, liquidity.</b> If an exam asks what banks do, that’s the list.</p>`,
    },
    {
      id: 'shares', pic: 'shares', kicker: 'Primary and secondary', title: 'New shares, second-hand shares',
      body: `<p>Suppose Kev’s ices take off and he sells ${SHARES.n.toLocaleString('en-AU')} shares in the business at ${money(SHARES.price)} each.</p>
        <div class="ct-widget le-shares">${seg('Which sale', [['new', '1. Kev sells new shares'], ['old', '2. Merv sells his to Viv']], 'sale')}
          ${barRow('kev', 'Kev gets')}${barRow('merv', 'Merv gets')}${say()}</div>
        ${readout([['Primary market', 'new, sold the first time'], ['Secondary market', 'already sold, sold again']])}
        <p>So why does Kev care about the second sale? Because nobody would buy his new shares if they could never sell them. The biggest secondary market for shares here is the <b>ASX</b>.</p>`,
    },
    {
      id: 'time', pic: 'time', kicker: 'Money and capital', title: 'How long is the loan?',
      body: `<p>Markets are also sorted by time. The <b>money market</b> is for debt of up to a year. The <b>capital market</b> is for longer debt, and for shares.</p>
        <div class="ct-widget le-when"><p class="ct-small">Try it: which market?</p>${sorter(PAPERS.map(([name, a, why]) => ({ name, a, why })), ['m', 'Money'], ['c', 'Capital'])}${say()}</div>
        <p class="ct-tip"><b>Match the loan to the thing.</b> Seed is paid back at harvest, so borrow for months. A freezer lasts for years, so borrow for years.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'How should Kev pay for it?', choose: true,
      body: `<p>He needs ${money(FREEZER)} before the first hot day. Pick one for him.</p>${choices(PICKS)}`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

function wire(ctx) {
  const { $, $$, kick } = ctx;
  const F = figures();
  return {
    sort() {
      const box = $('.le-who');
      wireSorter(box, WHO, kick, (n) => setSay(box, n === WHO.length ? 'All four. The money now knows which way to go.' : `${n} of ${WHO.length}. Ask: is there money left over, or not enough?`));
    },
    direct() {
      const box = $('.le-ask');
      let got = 0;
      let asked = 0;
      setBar(box, 'got', 0, '$0');
      $$('.le-ask [data-i]').forEach((el) => {
        const L = LENDERS[Number(el.dataset.i)];
        const b = el.querySelector('button');
        b.onclick = () => {
          b.disabled = true;
          b.textContent = L.ok ? 'Yes' : 'No';
          b.classList.add(L.ok ? 'hit' : 'miss');
          el.querySelector('.why').textContent = `“${L.says}”`;
          if (L.ok) got += L.has;
          asked++;
          setBar(box, 'got', got / FREEZER, money(got));
          setSay(box, asked < LENDERS.length ? `He needs ${money(FREEZER)}.` : `<b>${money(F.short)} short.</b> The money is there. The time, the size and the risk don’t suit.`);
        };
      });
    },
    bank() {
      const box = $('.le-mid');
      const flow = box.querySelector('.le-flow');
      const at = (w) => box.querySelector(`[data-w="${w}"]`);
      let way = 'bank';
      let luck = 'ok';
      const show = () => {
        const bust = luck === 'bust';
        const mid = way === 'bank';
        flow.classList.toggle('direct', !mid);
        flow.classList.toggle('stop', bust);
        const set = (w, text, cls) => { at(w).className = `who ${w === 'bank' ? 'mid ' : ''}${cls}`; at(w).querySelector('span').textContent = text; };
        set('saver', bust ? (mid ? 'still has $2,000' : 'loses $2,000') : 'gets paid', bust ? (mid ? 'safe' : 'hurt') : '');
        set('bank', bust ? 'takes the loss' : 'checks and lends', bust ? 'hurt' : '');
        set('kev', bust ? 'can’t pay' : 'pays it back', '');
        setSay(box, !bust ? (mid ? 'Merv never has to work out whether Kev is good for it. The bank does that.' : 'Merv earns more, because nobody takes a cut. He also has to trust the ice cream.')
          : mid ? 'The bank takes the loss, spread across everyone it lends to. Merv’s deposit is still there.' : 'Merv lent to Kev, so Merv takes the loss. All of it.');
      };
      onSeg(box, (v) => { way = v; show(); }, 'bank', 'way');
      onSeg(box, (v) => { luck = v; show(); }, 'ok', 'luck');
    },
    spread() {
      const box = $('.le-spread');
      let dep = BANK.deposit;
      let loan = BANK.loan;
      const show = () => {
        const S = spread(dep, loan);
        const top = FREEZER * 0.14;
        setBar(box, 'pays', S.pays / top, money(S.pays));
        setBar(box, 'charges', S.charges / top, money(S.charges));
        setBar(box, 'keeps', S.keeps / top, money(S.keeps), S.keeps > 0 ? 'good' : 'bad');
        setSay(box, S.keeps <= 0 ? (S.keeps < 0 ? 'The bank is paying more than it earns. It won’t be a bank for long.' : 'No gap, no bank. Somebody has to pay for the pens.')
          : `${pct(loan)} − ${pct(dep)} = <b>${S.points.toFixed(1)} percentage points</b>, or ${money(S.keeps)} a year.`);
      };
      onSlide(box, 'dep', (v) => pct(v / 100), (v) => { dep = v / 100; show(); });
      onSlide(box, 'loan', (v) => pct(v / 100), (v) => { loan = v / 100; show(); });
    },
    turn() {
      const box = $('.le-tf');
      const seen = new Set();
      box.querySelectorAll('[data-i]').forEach((b) => {
        b.onclick = () => {
          const on = b.getAttribute('aria-pressed') !== 'true';
          b.setAttribute('aria-pressed', String(on));
          const s = b.querySelector('span');
          s.textContent = TURNS[Number(b.dataset.i)][on ? 2 : 1];
          kick(s, 'flip');
          seen.add(b.dataset.i);
          setSay(box, seen.size < TURNS.length ? `${TURNS.length - seen.size} to turn.` : 'That’s all four, and why the middle gets paid.');
        };
      });
    },
    shares() {
      const box = $('.le-shares');
      onSeg(box, (v) => {
        const isNew = v === 'new';
        const sale = SHARES.lot * SHARES.later;
        setBar(box, 'kev', isNew ? 1 : 0, isNew ? money(F.raised) : '$0', isNew ? 'good' : '');
        setBar(box, 'merv', isNew ? 0 : sale / F.raised, isNew ? '$0' : money(sale), isNew ? '' : 'good');
        setSay(box, isNew ? `Primary market. ${SHARES.n.toLocaleString('en-AU')} × ${money(SHARES.price)} goes to the business.`
          : `Secondary market. Merv sells ${SHARES.lot} shares at ${money(SHARES.later, true)}. Viv pays Merv, and Kev gets nothing.`);
      }, 'new', 'sale');
    },
    time() {
      const box = $('.le-when');
      wireSorter(box, PAPERS.map(([name, a, why]) => ({ name, a, why })), kick, (n) => setSay(box, n === PAPERS.length ? 'All four.' : `${n} of ${PAPERS.length}. The line is one year.`));
    },
    choose() {
      wireChoices(ctx, (id) => `<p>${VERDICT(F)[id]}</p><p class="muted">For most small businesses the bank is the usual road, because it’s hard to find strangers who’ll lend to you directly. Big, well-known borrowers can do both.</p>`);
    },
  };
}

export function open(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: coin('$'), quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Kev gets his freezer, and the jars finally do something. You use the same system: the farm’s tractor loan is somebody else’s savings.',
      url: MARGIN_URL, link: 'Open week 1 in Margin',
    },
  }, api);
}
