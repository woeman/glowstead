// Lesson: what should Nell plant? (WUCB105 week 8, risk and return).
// Nell has $4,000 to plant and three crops to choose from. Every figure on the cards is worked
// out below from the made-up returns, so changing one changes every card. The maths functions
// are pure (tested in tests/risk.test.mjs); the cards need a page. The shell is js/lesson.js.
import { openLesson, figure as draw, money, pct, readout, reduced, ease } from './lesson.js';

// ---------- the story's made-up numbers ----------
export const STAKE = 4000; // seed and water money for the season
export const LIMIT = 300; // the most Nell can afford to lose
export const SEASONS = [
  { id: 'wet', name: 'Wet', p: 0.3 },
  { id: 'normal', name: 'Normal', p: 0.4 },
  { id: 'dry', name: 'Dry', p: 0.3 },
];
// Returns in a wet, a normal and a dry season.
export const CROPS = {
  wheat: { name: 'Dust Wheat', short: 'wheat', r: [0.10, 0.06, 0.02], img: 'art/crops/wheat.jpg' },
  salt: { name: 'Saltbush Basil', short: 'saltbush', r: [0, 0.10, 0.10], img: 'art/tutorials/risk/saltbush.webp' },
  gourd: { name: 'Lantern Gourds', short: 'gourds', r: [0.40, 0.15, -0.20], img: 'art/crops/lantern.jpg' },
};
export const SHARE = { sd: 0.24, corr: 0.25 }; // one share's swing, and how alike shares move
export const CAPM = { rf: 0.04, rm: 0.10 };
export const MARGIN_URL = 'https://woeman.github.io/margin/#t-f8-notes';

// ---------- the maths ----------
const P = SEASONS.map((s) => s.p);

// Expected return: each return times its chance, added up.
export function expected(r, p = P) {
  return r.reduce((sum, x, i) => sum + p[i] * x, 0);
}

// Standard deviation: the square root of the chance-weighted squared gaps from the expected return.
export function spread(r, p = P) {
  const m = expected(r, p);
  return Math.sqrt(r.reduce((sum, x, i) => sum + p[i] * (x - m) ** 2, 0));
}

// The mix's return in each season, with share w of the money in gourds and the rest in saltbush.
export function mix(w) {
  return CROPS.gourd.r.map((g, i) => w * g + (1 - w) * CROPS.salt.r[i]);
}

// The swing of n equal holdings that each swing by sd and move together by corr. Splits into the
// part spreading can remove and the part it can't (the market's own swing).
export function portfolioRisk(n, { sd, corr } = SHARE) {
  const total = sd * Math.sqrt(1 / n + (1 - 1 / n) * corr);
  const market = sd * Math.sqrt(corr);
  return { total, market, own: total - market };
}

export function capm(beta, { rf, rm } = CAPM) {
  return rf + beta * (rm - rf);
}

export function figures() {
  const one = (r) => ({ r, er: expected(r), sd: spread(r), worst: Math.min(...r) * STAKE });
  return {
    wheat: one(CROPS.wheat.r), salt: one(CROPS.salt.r), gourd: one(CROPS.gourd.r),
    half: one(mix(0.5)), fifth: one(mix(0.2)),
  };
}

// ---------- the cards ----------
const p1 = (x) => pct(x + 0).replace('-', '−'); // a proper minus sign
const signed = (x) => (Math.abs(x) < 1e-9 ? '$0' : `${x > 0 ? '+' : ''}${money(x)}`);

const C = 'art/concept/';
const E = 'art/tutorials/credit/'; // clippings shared with the credit lesson
const PICS = {
  intro: { src: `${C}start-6.jpg`, kind: 'paint', alt: 'Empty timber garden beds in red dirt, waiting to be planted.' },
  silo: { src: `${E}wheat-silo.webp`, kind: 'print', spot: true, alt: 'An engraving of a ripe wheat paddock with grain silos beyond.', cap: 'Steady old wheat.' },
  seasons: { src: 'art/boot/panorama.webp', kind: 'paint', alt: 'A sandstone homestead by a dry creek, with saltbush, gourds and beets growing in the sun.' },
  expected: { src: `${E}scales.webp`, kind: 'print', alt: 'An engraving of a grocer weighing two loaves on a balance scale.', cap: 'Weigh each season by its chance.' },
  risk: { src: `${E}fine-print.webp`, kind: 'print', alt: 'An engraving of a hand holding a magnifying glass over a page.', cap: 'Look past the average.' },
  ladder: { src: `${C}buildings-1.jpg`, kind: 'paint', alt: 'A red barn and a small glasshouse on the farm at golden hour.' },
  tab: { src: `${E}the-tab.webp`, kind: 'print', spot: true, alt: 'An engraving of a smiling shopkeeper beside a counter bell and a thick clipboard.', cap: '“Trust me, love. No risk at all.”' },
  mix: { src: `${C}dream-5.jpg`, kind: 'paint', alt: 'Raised garden beds with glowing pumpkins, blue beans and golden wheat side by side.' },
  market: { src: 'art/tutorials/risk/dust-storm.webp', kind: 'paint', alt: 'A red dust storm rolling over the whole farm, with Mabel and the glasshouse beds in the haze.' },
  beta: { src: `${E}adding-machine.webp`, kind: 'print', alt: 'An engraving of an old adding machine spilling a long curl of paper tape.', cap: 'One short sum.' },
  choose: { src: `${C}dream-1.jpg`, kind: 'paint', alt: 'Curved rows of many different glowing crops on the farm at sunset.' },
  quiz: { src: `${E}letters.webp`, kind: 'print', alt: 'An engraving of a tray of tied letters beside a fountain pen.', cap: 'Three quick ones.' },
  done: { src: `${C}buildings-2.jpg`, kind: 'paint', alt: 'A farm stall piled with many kinds of glowing produce under festoon lights.' },
};
const figure = (key) => draw(PICS[key]);

// A little lantern gourd that rolls along the progress bar.
const GOURD = `<svg class="ct-harv ct-gourd" viewBox="0 0 72 72" aria-hidden="true"><g class="wh">
  <circle cx="36" cy="36" r="35" fill="none"/>
  <path d="M36 15c2-6 1-9 5-12" stroke="#5f7d34" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="36" cy="40" rx="29" ry="25" fill="#cf6a1c" stroke="#3a1c08" stroke-width="2"/>
  <ellipse cx="36" cy="40" rx="16" ry="25" fill="#ee9327" stroke="#8a3f10" stroke-width="1.5"/>
  <ellipse cx="36" cy="40" rx="5" ry="25" fill="#ffc56b"/>
  <path d="M37 17c9-8 18-5 20-1-6 5-13 6-20 1z" fill="#6f9a3e" stroke="#2f4a1a" stroke-width="1.5"/></g></svg>`;

const WEATHER = {
  wet: '<path d="M7 15a5 5 0 0 1 .6-10A6.5 6.5 0 0 1 20 8a3.6 3.6 0 0 1-.4 7z"/><path d="M9 18l-1 3M14 18l-1 3M18.5 18l-1 3"/>',
  normal: '<circle cx="9" cy="9" r="3.5"/><path d="M9 2v1.5M2 9h1.5M4 4l1 1M14 4l-1 1"/><path d="M10 19a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 2 3 3 0 0 1-.3 6z"/>',
  dry: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
};
const icon = (id) => `<svg class="rk-ico" viewBox="0 0 24 24" aria-hidden="true">${WEATHER[id]}</svg>`;
const seasonSeg = (label) => `<div class="ct-seg" role="group" aria-label="${label}">${SEASONS.map((s) => `<button data-s="${s.id}" aria-pressed="false">${icon(s.id)}${s.name}</button>`).join('')}</div>`;

// A season's result for each crop: bars growing left (a loss) or right (a gain) from a centre line.
function resultBox() {
  return `<div class="ct-widget rk-results">
    <p class="ct-small">Try it: pick the season Nell gets.</p>${seasonSeg('Season')}
    ${Object.entries(CROPS).map(([id, k]) => `<div class="rk-row" data-id="${id}"><img src="${k.img}" alt=""><span class="nm">${k.name}</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>`).join('')}
    <p class="ct-small rk-note" aria-live="polite">&nbsp;</p></div>`;
}

// Playing seasons with gourds: a tally for each kind of season, and the running average.
function drawBox(F) {
  return `<div class="ct-widget rk-draws">
    <p class="ct-small">Try it: plant gourds and see what the sky does.</p>
    <div class="rk-tally">${SEASONS.map((s, i) => `<div data-s="${s.id}">${icon(s.id)}<b>0</b><span>${p1(CROPS.gourd.r[i])}</span></div>`).join('')}</div>
    <div class="rk-avg"><div class="rk-avgline"><i class="aim" style="left:${((F.gourd.er + 0.2) / 0.6) * 100}%"></i><i class="dot" style="left:50%"></i></div>
      <div class="rk-ends"><span>−20%</span><span>+40%</span></div></div>
    <p class="rk-avgtext" aria-live="polite">No seasons yet.</p>
    <div class="ct-step"><button class="btn small" data-n="1">Play 1 season</button><button class="btn small" data-n="100">Play 100</button><button class="btn ghost small" data-n="0">Clear</button></div></div>`;
}

// Each crop's three results as dots on one ruler, with a band one standard deviation either side.
const LO = -0.3;
const HI = 0.5;
const at = (x) => ((x - LO) / (HI - LO)) * 100;
function rangeBox(F) {
  return `<div class="ct-widget rk-ranges">
    ${['wheat', 'salt', 'gourd'].map((id) => {
    const f = F[id];
    return `<div class="rk-range" data-id="${id}"><p><b>${CROPS[id].name}</b><span>expected ${p1(f.er)}, spread ${p1(f.sd)}</span></p>
      <div class="rk-ruler"><i class="zero" style="left:${at(0)}%"></i><i class="band" style="left:${at(f.er - f.sd)}%;width:${(f.sd * 2 / (HI - LO)) * 100}%"></i>
      ${f.r.map((x, i) => `<i class="d ${SEASONS[i].id}" style="left:${at(x)}%"></i>`).join('')}<i class="mean" style="left:${at(f.er)}%"></i></div></div>`;
  }).join('')}
    <div class="rk-ends"><span>−30%</span><span style="position:absolute;left:${at(0)}%;transform:translateX(-50%)">0%</span><span>+50%</span></div>
    ${seasonSeg('Show a season')}
    <p class="ct-small" aria-live="polite" data-say>The line is the expected return. The band is one standard deviation each side.</p></div>`;
}

const RUNGS = [
  { id: 'cash', name: 'Cash', h: 22, t: 'Savings accounts and term deposits. Very low risk of losing money: the government guarantees deposits up to $250,000 for each person at each bank. But over time, rising prices can shrink what it buys.' },
  { id: 'bonds', name: 'Bonds', h: 42, t: 'Lending to a government or a company for regular interest. The borrower might not pay, and bond prices can fall when interest rates rise.' },
  { id: 'property', name: 'Property', h: 68, t: 'Rent, and perhaps a higher price later. Prices can fall and costs can beat the rent. It suits goals at least 5 years away.' },
  { id: 'shares', name: 'Shares', h: 94, t: 'Part-ownership of companies. The highest expected return on this ladder, and prices can fall quickly. Dividends are never guaranteed. Also at least 5 years.' },
];
function ladderBox() {
  return `<div class="ct-widget rk-ladder"><p class="ct-small">Try it: climb the ladder.</p>
    <div class="rk-rungs">${RUNGS.map((r, i) => `<button data-i="${i}" aria-pressed="false"><span class="bars" aria-hidden="true"><i class="ret" style="--h:${r.h}%"></i><i class="rsk" style="--h:${r.h}%"></i></span>${r.name}</button>`).join('')}</div>
    <p class="ct-legend"><span class="sw crop"></span>Expected return <span class="sw neg"></span>Risk</p>
    <p class="rk-say" aria-live="polite">The usual order, not exact figures.</p></div>`;
}

// The mix: a slider from all saltbush to all gourds, and where each mix sits on a risk/return chart.
const CW = 340;
const CH = 170;
const cx = (sd) => 40 + (sd / 0.25) * (CW - 56);
const cy = (er) => CH - 30 - ((er - 0.06) / 0.07) * (CH - 50);
function mixBox(F) {
  const pts = [];
  for (let k = 0; k <= 50; k++) { const r = mix(k / 50); pts.push(`${cx(spread(r)).toFixed(1)},${cy(expected(r)).toFixed(1)}`); }
  return `<div class="ct-widget rk-mix">
    <svg class="rk-chart" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Risk along the bottom, expected return up the side. Going from all saltbush to one-fifth gourds, risk falls while return rises. After that, both rise.">
      <path class="ax" d="M40 8V${CH - 24}H${CW - 8}"/>
      <text x="${CW - 8}" y="${CH - 8}" text-anchor="end">more risk (spread) →</text><text transform="translate(14 ${CH - 30}) rotate(-90)">more return →</text>
      <polyline points="${pts.join(' ')}"/>
      <circle class="end" cx="${cx(F.salt.sd)}" cy="${cy(F.salt.er)}" r="4"/><text x="${cx(F.salt.sd) + 9}" y="${cy(F.salt.er) + 4}">all saltbush</text>
      <circle class="end" cx="${cx(F.gourd.sd)}" cy="${cy(F.gourd.er)}" r="4"/><text x="${cx(F.gourd.sd) - 9}" y="${cy(F.gourd.er) - 2}" text-anchor="end">all gourds</text>
      <g class="you"><circle r="9"/><circle r="4.5"/></g></svg>
    <label class="rk-slide"><span>Money in gourds: <b data-w>0%</b></span><input type="range" min="0" max="100" step="10" value="100" aria-label="Share of the money in gourds"></label>
    <div class="ct-meters"><div><span>Expected</span><b data-er></b></div><div><span>Spread</span><b data-sd></b></div><div><span>Dry season</span><b data-dry></b></div></div>
    <p class="ct-small" aria-live="polite" data-say>&nbsp;</p></div>`;
}

const COUNTS = [1, 2, 5, 10, 20];
function marketBox() {
  return `<div class="ct-widget rk-market"><p class="ct-small">Try it: how many different shares does Nell own?</p>
    <div class="ct-seg" role="group" aria-label="Number of shares">${COUNTS.map((n) => `<button data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
    <div class="rk-stack" aria-hidden="true"><div class="own"></div><div class="mkt"></div></div>
    <div class="ct-legend"><span class="sw neg"></span>Company risk: <b data-own></b> <span class="sw pos"></span>Market risk: <b data-mkt></b></div>
    <p class="ct-small" aria-live="polite" data-say>&nbsp;</p></div>`;
}

function betaBox() {
  return `<div class="ct-widget rk-beta">
    <label class="rk-slide"><span>Beta: <b data-b>1.5</b></span><input type="range" min="0" max="2" step="0.1" value="1.5" aria-label="Beta"></label>
    <div class="ct-seg" role="group" aria-label="The market"><button data-m="0.1" aria-pressed="true">Market up 10%</button><button data-m="-0.1" aria-pressed="false">Market down 10%</button></div>
    <div class="rk-row" data-id="mkt"><span class="nm">The market</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>
    <div class="rk-row" data-id="shr"><span class="nm">This share</span><div class="rk-mid"><div class="fl"></div></div><span class="vl"></span></div>
    <p class="rk-sum" aria-live="polite" data-say></p></div>`;
}

const PICKS = [
  { id: 'gourd', name: 'All gourds', key: 'gourd', img: CROPS.gourd.img, sub: 'Shoot for the big season' },
  { id: 'half', name: 'Half gourds, half saltbush', key: 'half', img: `${C}dream-5.jpg`, sub: 'Spread the bet evenly' },
  { id: 'fifth', name: 'One-fifth gourds, the rest saltbush', key: 'fifth', img: CROPS.salt.img, sub: 'Mostly steady, a dash of glow' },
  { id: 'wheat', name: 'All wheat', key: 'wheat', img: CROPS.wheat.img, sub: 'Same as last year' },
];
const VERDICT = {
  gourd: (F) => `The highest expected return, ${p1(F.gourd.er)}. But in a dry season she loses ${money(-F.gourd.worst)}, far past the ${money(LIMIT)} she can afford. That's a ${pct(SEASONS[2].p)} chance of real trouble.`,
  half: (F) => `Fits her limit. She gives up ${((F.gourd.er - F.half.er) * 100).toFixed(1)} percentage points of expected return against all gourds, and the spread drops from ${p1(F.gourd.sd)} to ${p1(F.half.sd)}. A dry season costs ${money(-F.half.worst)}, which she can cover.`,
  fifth: (F) => `The smoothest ride: she makes money in every season, and expects ${p1(F.fifth.er)}. That's more return than all wheat (${p1(F.wheat.er)}) for slightly less spread. The price is missing most of a bumper wet season.`,
  wheat: (F) => `Safe, but not the best safe choice. One-fifth gourds with saltbush has a higher expected return (${p1(F.fifth.er)} against ${p1(F.wheat.er)}) and a slightly smaller spread. Wheat does still win one thing: it's simple.`,
};

export const QUIZ = [
  {
    q: 'A crop returns 10% in a good season (chance 0.5), 4% in a fair one (0.3) and −6% in a bad one (0.2). What is its expected return?',
    o: ['2.7%', '5.0%', '6.2%', '8.0%'],
    a: 1,
    x: '0.5 × 10% + 0.3 × 4% + 0.2 × (−6%) = 5% + 1.2% − 1.2% = 5.0%. The plain average of the three, 2.7%, ignores the chances.',
  },
  {
    q: 'Nell now grows ten different crops. Which risk is still there?',
    o: ['Grubs that only eat gourds', 'A blight that only hits wheat', 'A dust storm over the whole district', 'None: ten crops removes all risk'],
    a: 2,
    x: 'Spreading shrinks risks that hit one crop. A storm that hits everything at once is systematic risk, and it stays however many crops she grows.',
  },
  {
    q: 'The risk-free rate is 4% and the market’s expected return is 10%. What return does CAPM say a share with a beta of 1.5 should offer?',
    o: ['13%', '9%', '15%', '19%'],
    a: 0,
    x: '4% + 1.5 × (10% − 4%) = 4% + 9% = 13%. Take the risk-free rate off the market return before multiplying by beta.',
  },
];

function cards(F) {
  const g = CROPS.gourd.r;
  return [
    {
      id: 'intro', pic: 'intro', kicker: 'Week 8 · Risk and return', title: 'What should Nell plant?',
      body: `<p class="ct-lede">New season, empty paddocks. Nell has <b>${money(STAKE)}</b> for seed and water, and three crops to choose from. All she needs to know is what the weather will do.</p>
        ${figure('silo')}
        <p>Nobody knows that, so every choice is a <b>risk</b>: she could end up with more than she hoped, or less than she put in.</p>
        ${readout([['Dust Wheat', 'steady'], ['Saltbush Basil', 'happy in the dry'], ['Lantern Gourds', 'brilliant, if it rains', 'hot'], ['Most she can afford to lose', money(LIMIT)]])}
        <p>Investors face the same choice with shares, bonds and cash. The farm just has better scenery.</p>
        <p class="quip">The weather bureau says rain, or not.</p>`,
    },
    {
      id: 'seasons', pic: 'seasons', kicker: 'Return', title: 'Same money, three seasons',
      body: `<p>A <b>return</b> is what you gain or lose, as a share of what you put in. Put in ${money(STAKE)}, get back ${money(STAKE * (1 + CROPS.wheat.r[0]))}: that's ${money(STAKE * CROPS.wheat.r[0])} ÷ ${money(STAKE)} = <b>${p1(CROPS.wheat.r[0])}</b>.</p>
        ${resultBox()}
        <p>Gourds love rain and hate a dry year. Saltbush is the other way round. Hold that thought.</p>
        <p class="ct-small">These returns are made up for the lesson. Your own farm's prices are in the Market tab.</p>`,
    },
    {
      id: 'expected', pic: 'expected', kicker: 'Expected return', title: 'Weigh up the chances',
      body: `<p>The old-timers at the Galah reckon the chances are ${SEASONS.map((s) => `${pct(s.p)} ${s.name.toLowerCase()}`).join(', ')}. Multiply each return by its chance, then add them up. That's the <b>expected return</b>.</p>
        ${readout([...SEASONS.map((s, i) => [`${s.name}: ${s.p} × ${p1(g[i])}`, p1(s.p * g[i]), g[i] < 0 ? 'hot' : '']), ['Gourds, expected return', p1(F.gourd.er), 'good']])}
        ${drawBox(F)}
        <p>No single season ever pays exactly ${p1(F.gourd.er)}. It's the <b>long-run average</b>, and Nell only gets one season at a time.</p>
        <p class="ct-tip"><b>Weight each return by its chance.</b> Don't just average the three.</p>`,
    },
    {
      id: 'risk', pic: 'risk', kicker: 'Risk', title: 'How far could it swing?',
      body: `<p>Two crops can have similar averages and very different nights' sleep. Risk is usually measured by <b>standard deviation</b>: how far results spread around the expected return.</p>
        ${rangeBox(F)}
        <p>Gourds expect the most, and swing the most. In a dry season they lose <b>${money(-F.gourd.worst)}</b>. Wheat hardly moves.</p>
        <details class="ct-more"><summary>How to work out a standard deviation</summary>
          <p>For wheat, expected return ${p1(F.wheat.er)}:</p>
          <p>1. Take each return's gap from ${p1(F.wheat.er)}: +4%, 0%, −4%.<br>2. Square each gap: 0.0016, 0, 0.0016.<br>3. Weight by the chances and add: 0.3 × 0.0016 + 0.4 × 0 + 0.3 × 0.0016 = 0.00096.<br>4. Take the square root: √0.00096 = <b>${pct(F.wheat.sd, 2)}</b>.</p>
        </details>
        <p class="ct-tip"><b>Ask two questions, not one:</b> what do I expect, and how far off could it be?</p>`,
    },
    {
      id: 'ladder', pic: 'ladder', kicker: 'The trade-off', title: 'No free lunch',
      body: `<p>People don't like risk, so they want a reward for taking it. That's why investments with higher expected returns usually come with higher risk.</p>
        ${ladderBox()}
        ${figure('tab')}
        <p>“Expected” isn't “promised”. Shares can have a rotten year while cash plods along. The extra return is a reward for risk, on average, over a long time.</p>
        <p class="ct-tip"><b>High returns with little or no risk?</b> That's a warning sign of a scam. In Australia, anyone offering investments must have a financial services (AFS) licence or be authorised by someone who does. Check ASIC's registers and Moneysmart's investor alert list first.</p>`,
    },
    {
      id: 'mix', pic: 'mix', kicker: 'Diversification', title: "Don't plant it all in one crop",
      body: `<p>Gourds do well when saltbush doesn't, and the other way round. So what happens if Nell plants some of each?</p>
        ${mixBox(F)}
        <p>Go half and half: expected return slips from ${p1(F.gourd.er)} to <b>${p1(F.half.er)}</b>, but the spread falls from ${p1(F.gourd.sd)} to <b>${p1(F.half.sd)}</b>. That's <b>diversification</b>.</p>
        <p>Now start from all saltbush and add a few gourds. The return goes up <b>and</b> the risk goes down. Adding a risky crop made the farm safer, because it zigs when the other one zags.</p>
        <p class="ct-tip"><b>It works best when things don't move together</b> (low or negative correlation). Two crops that both need rain wouldn't help much.</p>`,
    },
    {
      id: 'market', pic: 'market', kicker: 'The limit', title: "What mixing can't fix",
      body: `<p>Grubs in the gourds hurt one crop. A dust storm hits <b>every</b> paddock at once.</p>
        ${readout([['Hits one crop', 'unsystematic risk'], ['Hits everything', 'systematic risk', 'hot']])}
        <p>Shares are the same. One company's bad news gets lost in a crowd. A recession or a jump in interest rates hits nearly all of them.</p>
        ${marketBox()}
        <p class="ct-small">Example: each share swings ${pct(SHARE.sd)} on its own, with a correlation of ${SHARE.corr} between them.</p>
        <p class="ct-tip"><b>Spreading removes company risk, not market risk.</b> The first few extra shares help the most.</p>`,
    },
    {
      id: 'beta', pic: 'beta', kicker: 'Beta and CAPM', title: 'The risk you get paid for',
      body: `<p>Anyone can get rid of company risk by spreading, so the market doesn't pay you to carry it. It only pays for <b>market risk</b>. <b>Beta</b> measures how much of that a share has: a beta of 1.5 tends to move 1.5 times as far as the market.</p>
        ${betaBox()}
        <p>The <b>CAPM</b> formula turns beta into the return a share should offer:</p>
        <p class="rk-formula">E(R) = r<sub>f</sub> + β × (R<sub>m</sub> − r<sub>f</sub>)</p>
        <p>Here the risk-free rate (r<sub>f</sub>) is ${pct(CAPM.rf)} and the market's expected return (R<sub>m</sub>) is ${pct(CAPM.rm)}, so each 1 of beta adds ${pct(CAPM.rm - CAPM.rf)}.</p>
        <p class="muted">CAPM is a model, not a promise. Real shares wander off it all the time.</p>`,
    },
    {
      id: 'choose', pic: 'choose', kicker: 'Your call', title: 'What should Nell plant?', choose: true,
      body: `<p>${money(STAKE)} to plant. She can afford to lose up to <b>${money(LIMIT)}</b> and still pay the bills. Pick one.</p>
        <div class="ct-choices">${PICKS.map((k) => `<button class="ct-choice" data-pick="${k.id}"><img src="${k.img}" alt="" class="paint"><span class="tx"><b>${k.name}</b><span>${k.sub}</span></span></button>`).join('')}</div>
        <div class="ct-verdict" hidden></div>`,
    },
    { id: 'quiz', pic: 'quiz', kicker: 'Quick check', title: 'Three questions', quiz: true, body: '' },
  ];
}

// ---------- the hands-on panels ----------
// Bars that grow either way from the middle. scale is the return that fills one side.
function midBar(row, x, scale, text) {
  const fl = row.querySelector('.fl');
  fl.style.transform = `scaleX(${x / scale})`;
  row.classList.toggle('loss', x < 0);
  row.querySelector('.vl').textContent = text;
}
const press = (btns, on) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

function wire({ page, $, $$, later, tween, kick, mem, ready }) {
  const F = figures();
  return {
    seasons() {
      const box = $('.rk-results');
      const btns = [...box.querySelectorAll('[data-s]')];
      const NOTE = {
        wet: `Gourds pay ${money(STAKE * CROPS.gourd.r[0])}. Saltbush sulks and breaks even.`,
        normal: 'Everyone makes a bit. Nobody writes a song about it.',
        dry: `Gourds lose ${money(-STAKE * CROPS.gourd.r[2])}. Saltbush hasn't noticed.`,
      };
      const show = (b) => {
        const i = SEASONS.findIndex((s) => s.id === b.dataset.s);
        press(btns, b);
        box.querySelectorAll('.rk-row').forEach((r) => {
          const x = CROPS[r.dataset.id].r[i];
          midBar(r, x, 0.4, signed(STAKE * x));
        });
        const n = box.querySelector('.rk-note');
        n.textContent = NOTE[b.dataset.s];
        kick(n, 'pop');
      };
      btns.forEach((b) => { b.onclick = () => show(b); });
      later(() => show(btns[1]), reduced() ? 0 : 300);
    },

    expected() {
      const box = $('.rk-draws');
      const count = [0, 0, 0];
      const btns = [...box.querySelectorAll('[data-n]')];
      const cells = [...box.querySelectorAll('.rk-tally > div')];
      const total = () => count[0] + count[1] + count[2];
      const paint = () => {
        const n = total();
        const avg = n ? count.reduce((s, c, i) => s + c * CROPS.gourd.r[i], 0) / n : 0.1;
        cells.forEach((c, i) => { c.querySelector('b').textContent = String(count[i]); });
        box.querySelector('.dot').style.left = `${((avg + 0.2) / 0.6) * 100}%`;
        box.classList.toggle('some', n > 0);
        box.querySelector('.rk-avgtext').innerHTML = n ? `${n} season${n === 1 ? '' : 's'}, average <b>${p1(avg)}</b> (expected ${p1(F.gourd.er)})` : 'No seasons yet.';
      };
      const one = () => {
        const u = Math.random();
        const i = u < P[0] ? 0 : u < P[0] + P[1] ? 1 : 2;
        count[i]++;
        return i;
      };
      btns.forEach((b) => {
        b.onclick = () => {
          const n = Number(b.dataset.n);
          if (!n) { count.fill(0); paint(); return; }
          if (n === 1) { const i = one(); paint(); kick(cells[i], 'pop'); return; }
          btns.forEach((x) => { x.disabled = true; });
          let done = 0;
          tween(1800, (k) => {
            const want = Math.round(n * k);
            while (done < want) { one(); done++; }
            paint();
          }, () => { btns.forEach((x) => { x.disabled = false; }); });
        };
      });
      paint();
    },

    risk() {
      const box = $('.rk-ranges');
      const btns = [...box.querySelectorAll('[data-s]')];
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          box.dataset.show = b.dataset.s;
          const i = SEASONS.findIndex((s) => s.id === b.dataset.s);
          box.querySelector('[data-say]').textContent = `${SEASONS[i].name} season: ${Object.values(CROPS).map((k) => `${k.short} ${p1(k.r[i])}`).join(', ')}.`;
        };
      });
    },

    ladder() {
      const btns = [...page.querySelectorAll('.rk-rungs button')];
      const say = $('.rk-say');
      btns.forEach((b) => {
        b.onclick = () => {
          press(btns, b);
          const R = RUNGS[Number(b.dataset.i)];
          say.innerHTML = `<b>${R.name}.</b> ${R.t}`;
          kick(say, 'rk-in');
        };
      });
    },

    mix() {
      const box = $('.rk-mix');
      const input = box.querySelector('input');
      const you = box.querySelector('.you');
      const set = (w) => {
        const r = mix(w);
        const er = expected(r);
        const sd = spread(r);
        you.setAttribute('transform', `translate(${cx(sd).toFixed(1)} ${cy(er).toFixed(1)})`);
        box.querySelector('[data-w]').textContent = `${Math.round(w * 100)}%`;
        box.querySelector('[data-er]').textContent = p1(er);
        box.querySelector('[data-sd]').textContent = p1(sd);
        const dry = box.querySelector('[data-dry]');
        dry.textContent = signed(STAKE * r[2]);
        dry.classList.toggle('neg', r[2] < -1e-9);
        box.querySelector('[data-say]').textContent = w >= 0.95 ? 'All gourds: the most return, and the wildest ride.'
          : w <= 0.05 ? 'All saltbush: calm. Now add a few gourds and watch the dot.'
            : Math.min(...r) >= -1e-9 ? 'With this mix she makes money in every season.'
              : -r[2] * STAKE <= LIMIT ? `A dry season hurts, but stays inside her ${money(LIMIT)} limit.` : `A dry season would cost more than the ${money(LIMIT)} she can afford.`;
      };
      let touched = false;
      input.oninput = () => { touched = true; set(Number(input.value) / 100); };
      set(1);
      // Slide from all gourds down to half and half once, to show what moves.
      if (!reduced()) {
        later(() => tween(1600, (k) => {
          if (touched) return;
          const w = 1 - 0.5 * ease(k);
          input.value = String(Math.round(w * 100));
          set(k < 1 ? w : 0.5);
        }), 700);
      } else { input.value = '50'; set(0.5); }
    },

    market() {
      const box = $('.rk-market');
      const btns = [...box.querySelectorAll('[data-n]')];
      const base = portfolioRisk(1).total;
      const show = (b) => {
        press(btns, b);
        const n = Number(b.dataset.n);
        const R = portfolioRisk(n);
        box.querySelector('.own').style.transform = `scaleX(${R.total / base})`;
        box.querySelector('.mkt').style.transform = `scaleX(${R.market / base})`;
        box.querySelector('[data-own]').textContent = p1(R.own);
        box.querySelector('[data-mkt]').textContent = p1(R.market);
        box.querySelector('[data-say]').textContent = `${n} share${n === 1 ? '' : 's'}: total spread ${p1(R.total)}.${n === 20 ? ' Nearly all of what is left is market risk.' : ''}`;
      };
      btns.forEach((b) => { b.onclick = () => show(b); });
      show(btns[0]);
    },

    beta() {
      const box = $('.rk-beta');
      const input = box.querySelector('input');
      const btns = [...box.querySelectorAll('[data-m]')];
      let m = 0.1;
      const show = () => {
        const b = Number(input.value);
        box.querySelector('[data-b]').textContent = b.toFixed(1);
        const pc = (x) => (Math.abs(x) < 1e-9 ? '0%' : `${x > 0 ? '+' : ''}${p1(x)}`);
        midBar(box.querySelector('[data-id="mkt"]'), m, 0.2, pc(m));
        midBar(box.querySelector('[data-id="shr"]'), m * b, 0.2, pc(m * b));
        box.querySelector('[data-say]').innerHTML = `CAPM return: ${pct(CAPM.rf)} + ${b.toFixed(1)} × ${pct(CAPM.rm - CAPM.rf)} = <b>${p1(capm(b))}</b>`;
      };
      input.oninput = show;
      btns.forEach((b) => { b.onclick = () => { press(btns, b); m = Number(b.dataset.m); show(); }; });
      show();
    },

    choose() {
      const show = (fresh) => {
        $$('.ct-choice').forEach((b) => {
          b.setAttribute('aria-pressed', String(b.dataset.pick === mem.picked));
          b.classList.toggle('dim', !!mem.picked && b.dataset.pick !== mem.picked);
        });
        if (!mem.picked) return;
        const v = $('.ct-verdict');
        v.hidden = false;
        v.innerHTML = `<p>${VERDICT[mem.picked](F)}</p>
          <h3>All four, side by side</h3>
          <div class="ct-scroll"><table class="ct-table cmp rk-cmp"><tr><th>Plan</th><th>Expected</th><th>Spread</th><th>Worst season</th></tr>
          ${PICKS.map((k, i) => { const f = F[k.key]; return `<tr class="${k.id === mem.picked ? 'mine' : ''}" style="--i:${i}"><th>${k.name}</th><td>${p1(f.er)}</td><td>${p1(f.sd)}</td><td class="${f.worst < -LIMIT ? 'over' : ''}">${signed(f.worst)}</td></tr>`; }).join('')}</table></div>
          <p class="muted">There's no single right answer. It depends on how much she could lose and still be all right. All gourds is the only plan that breaks her ${money(LIMIT)} limit.</p>`;
        if (fresh) kick(v, 'grow');
        ready();
      };
      $$('.ct-choice').forEach((b) => {
        b.onclick = () => {
          mem.picked = b.dataset.pick;
          show(true);
          kick(b, 'lift');
          const v = $('.ct-verdict');
          later(() => { if (v.isConnected) v.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }, 60);
        };
      });
      show(false);
    },
  };
}

export function openRiskTutorial(api = {}) {
  openLesson({
    cards: cards(figures()), pics: PICS, wire, rider: GOURD, quiz: QUIZ,
    finish: {
      pic: 'done',
      line: 'Nell plants a mix and sleeps through the forecast. Your own farm works the same way: each week’s pest goes for one family of crops, and too much of one crop drops its price.',
      url: MARGIN_URL, link: 'Open week 8 in Margin',
    },
  }, api);
}
