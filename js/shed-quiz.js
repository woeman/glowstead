// The shed quiz: Glowstead's own questions, so Study works with no internet and without Margin
// (v1.4, Will: "the game can run standalone regardless of margin"). They're about running a farm and the
// money side of one, written for this game. Course questions still come only from Margin (study.js);
// never copy those in here. Same shape as Margin's bank, so study.js can deal from either:
// T is the topics (mcq: [question, options, right one, why]), G makes a fresh question with new numbers.
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const of = (list) => list[rnd(0, list.length - 1)];
const $ = (n) => `$${Math.round(n).toLocaleString('en-AU')}`;
export function shuf(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// The right answer and three wrong ones, all different and none below zero.
function money(q, right, wrong, x, fmt = $) {
  const seen = new Set([fmt(right)]);
  const o = [fmt(right)];
  for (const w of [...wrong, right * 1.25, right * 0.75, right + 10, right + 25, right + 40]) {
    if (o.length < 4 && w >= 0 && !seen.has(fmt(w))) { seen.add(fmt(w)); o.push(fmt(w)); }
  }
  const mixed = shuf(o.slice());
  return { q, o: mixed, a: mixed.indexOf(fmt(right)), x };
}

const G = {
  profit() {
    const n = rnd(4, 12) * 10, p = rnd(3, 9), seed = rnd(3, 9) * 10, other = rnd(2, 6) * 10;
    return money(`Nell sells ${n} spuds at ${$(p)} each. Seed cost ${$(seed)} and the van cost ${$(other)}. What is the profit?`, n * p - seed - other,
      [n * p, n * p - seed, n * p + seed + other], `Sales are ${n} × ${$(p)} = ${$(n * p)}. Take off the costs, ${$(seed)} + ${$(other)} = ${$(seed + other)}, and ${$(n * p - seed - other)} is left.`);
  },
  breakeven() {
    const p = rnd(6, 12), v = rnd(2, 4), n = rnd(3, 12) * 10, fixed = (p - v) * n;
    return money(`A stall costs ${$(fixed)} for the season. Each jar of relish sells for ${$(p)} and costs ${$(v)} to make. How many jars does it take to break even?`, n,
      [fixed / p, fixed / v, n * 2], `Each jar leaves ${$(p)} − ${$(v)} = ${$(p - v)} towards the stall. ${$(fixed)} ÷ ${$(p - v)} = ${n} jars.`, (k) => `${Math.round(k)} jars`);
  },
  payback() {
    const y = rnd(3, 9), save = rnd(4, 15) * 100;
    return money(`A second-hand harvester costs ${$(y * save)} and brings in an extra ${$(save)} a season. How many seasons until it has paid for itself?`, y,
      [y + 1, y - 1, y * 2], `${$(y * save)} ÷ ${$(save)} = ${y} seasons. That is the payback period. It says nothing about what happens after.`, (k) => `${Math.round(k)} seasons`);
  },
  simple() {
    const P = rnd(2, 12) * 500, r = rnd(4, 10), n = rnd(2, 5);
    return money(`Merv lends ${$(P)} at ${r}% a year simple interest for ${n} years. How much interest does he get in all?`, (P * r * n) / 100,
      [(P * r) / 100, P + (P * r * n) / 100, (P * r * (n + 1)) / 100], `Simple interest is the loan × the rate × the years: ${$(P)} × ${r}% × ${n} = ${$((P * r * n) / 100)}.`);
  },
  compound() {
    const P = rnd(2, 9) * 1000, r = of([5, 10, 20]);
    const v = P * (1 + r / 100) ** 2;
    return money(`${$(P)} goes in the bank at ${r}% a year, compounding once a year. What is it worth after two years?`, v,
      [P * (1 + (2 * r) / 100), P * (1 + r / 100), P * (1 + r / 100) ** 3], `Year one: ${$(P * (1 + r / 100))}. Year two earns interest on that whole amount, which makes ${$(v)}.`);
  },
  margin() {
    const p = rnd(2, 10) * 10, m = of([20, 25, 40, 50]);
    return money(`A pumpkin sells for ${$(p)} and costs ${$(p * (1 - m / 100))} to grow. What is the profit as a share of the selling price?`, m,
      [100 - m, m / 2, (m / (100 - m)) * 100], `The profit is ${$((p * m) / 100)}, and ${$((p * m) / 100)} ÷ ${$(p)} = ${m}%. Sharing it by the cost instead gives the mark-up, which is a different number.`, (k) => `${Math.round(k)}%`);
  },
  yieldper() {
    const a = rnd(3, 9), t = rnd(4, 12), p = rnd(2, 5) * 100;
    return money(`A ${a} hectare paddock gives ${a * t} tonnes of wheat, sold at ${$(p)} a tonne. What does each hectare bring in?`, t * p,
      [a * t * p, a * p, (t * p) / 2], `${a * t} tonnes ÷ ${a} hectares = ${t} tonnes a hectare, and ${t} × ${$(p)} = ${$(t * p)}.`);
  },
  mixrisk() {
    const good = rnd(5, 9) * 100, bad = rnd(1, 4) * 100, k = of([25, 50, 75]);
    const v = (good * k + bad * (100 - k)) / 100;
    return money(`A crop makes ${$(good)} in a good season and ${$(bad)} in a poor one. The chance of a good season is ${k}%. What does it make on average?`, v,
      [(good + bad) / 2 === v ? good : (good + bad) / 2, good, bad], `${k}% × ${$(good)} plus ${100 - k}% × ${$(bad)} = ${$(v)}. That average is the expected value, though no single season ever pays exactly that.`);
  },
};

const T = {
  shedfarm: { s: 'x', w: 1, t: 'Running a paddock', gen: ['yieldper'], mcq: [
    ['Why do farmers grow beans or peas between crops of wheat?', ['They add nitrogen to the soil', 'They keep the wheat company', 'They need no sunlight', 'They stop the rain'], 0, 'Legumes host bacteria on their roots that fix nitrogen from the air, which feeds the next crop.'],
    ['What does crop rotation mostly protect against?', ['Tired soil, and pests that settle in', 'Falling prices', 'Frost', 'Strong wind'], 0, 'Pests and diseases that like one crop lose their home when the crop changes, and different crops draw on the soil differently.'],
    ['Why might a farmer leave the stubble standing after harvest?', ['It holds the soil and its moisture', 'It grows back as wheat', 'It is too heavy to move', 'It scares the galahs'], 0, 'Stubble slows the wind at ground level and shades the soil, so less of both soil and water is lost.'],
    ['When does watering lose the most to evaporation?', ['The middle of a hot, windy day', 'Just before dawn', 'After sunset', 'On a still, cloudy morning'], 0, 'Heat and wind both speed up evaporation, so irrigators prefer the night and the early morning.'],
    ['What is compost doing for the soil?', ['Adding organic matter that holds water and feeds soil life', 'Making it heavier', 'Killing the worms', 'Turning sand into clay'], 0, 'Organic matter holds water like a sponge and feeds the organisms that make nutrients available.'],
    ['Drip irrigation saves water mainly because it…', ['puts it right at the roots', 'uses colder water', 'only runs in winter', 'makes it rain'], 0, 'Very little lands on bare ground or blows away, so more of each litre reaches the plant.'],
  ] },
  shedmoney: { s: 'x', w: 2, t: 'The farm’s money', gen: ['profit', 'breakeven', 'margin'], mcq: [
    ['A farm made a profit this month but its cash went down. How can that be?', ['It bought a tractor, or is owed money', 'Someone has added it up wrong', 'Profit and cash are the same thing', 'It sold too much'], 0, 'Buying a tractor is cash out but not all a cost straight away, and a sale counts before the customer has paid.'],
    ['What is working capital for?', ['Paying for seed and wages before the harvest pays', 'Buying the neighbour’s farm', 'Paying tax on wages', 'Prizes at the show'], 0, 'The money goes out weeks or months before any comes in. Working capital covers the gap.'],
    ['Which of these is a fixed cost for a season?', ['Insurance on the shed', 'Seed', 'Fuel for the harvester', 'Bags for the grain'], 0, 'The insurance costs the same whether the farm grows one tonne or a hundred. The others rise with how much is grown.'],
    ['Milling wheat into flour before selling it is an example of…', ['value adding', 'depreciation', 'inflation', 'insurance'], 0, 'The flour is worth more than the wheat that went into it, and the farm keeps the difference, less the cost of milling.'],
    ['A tractor loses value each year. What do the books call that?', ['Depreciation', 'Interest', 'Dividends', 'Revenue'], 0, 'Depreciation spreads the cost of something long-lasting over the years it is useful.'],
    ['What belongs on a balance sheet?', ['What the farm owns and owes on one day', 'All of last year’s sales', 'Next year’s weather', 'The price of wheat in every town'], 0, 'A balance sheet is a photo of one moment. The profit and loss statement is the film of the whole year.'],
  ] },
  shedmarket: { s: 'x', w: 3, t: 'Markets and prices', gen: ['mixrisk'], mcq: [
    ['Everyone in the district plants pumpkins. What probably happens to the price?', ['It falls, because there are too many', 'It rises, because they are popular', 'Nothing', 'It doubles, then stops'], 0, 'More supply with the same number of buyers pushes the price down. Growing what others don’t can pay better.'],
    ['A frost ruins half the lettuce crop. What usually happens to the price of lettuce?', ['It goes up', 'It goes down', 'It stays exactly the same', 'Lettuce becomes free'], 0, 'There is less to go round, so buyers bid up what is left.'],
    ['Why would a farmer sign a contract that fixes the price before harvest?', ['To be safe from the price falling', 'To be sure of the highest price', 'To avoid harvesting', 'Because it is the law'], 0, 'The farmer gives up the chance of a better price in return for knowing what they will get.'],
    ['Growing six different crops rather than one mostly does what?', ['Spreads the risk', 'Doubles the profit', 'Removes the need for rain', 'Halves the work'], 0, 'One bad price or one pest only hits part of the farm. It is the same idea as not holding a single share.'],
    ['What is an opportunity cost?', ['What you gave up by not taking the next best choice', 'The price of a ticket to the show', 'A cost that comes as a surprise', 'A discount for buying early'], 0, 'A paddock of oats costs you the wheat it could have grown, even though no bill arrives for it.'],
    ['Bread goes up 50c and people buy almost as much as before. Demand for bread is…', ['inelastic', 'elastic', 'fixed by law', 'zero'], 0, 'When the amount bought hardly moves with the price, demand is inelastic. It is common for things people need.'],
  ] },
  shedloan: { s: 'x', w: 4, t: 'Borrowing and saving', gen: ['simple', 'compound', 'payback'], mcq: [
    ['Two loans have the same interest rate, but one has a bigger monthly fee. Which number shows the difference?', ['The comparison rate', 'The interest rate', 'The postcode', 'The loan number'], 0, 'A comparison rate rolls the interest and most fees into one figure, so loans can be compared fairly.'],
    ['What makes compound interest grow faster than simple interest?', ['It earns interest on earlier interest', 'It has a higher rate', 'It is paid in cash', 'It is only for banks'], 0, 'Each period’s interest joins the balance, so the next lot is worked out on a bigger number.'],
    ['Repaying a loan over a longer time usually means…', ['smaller repayments but more interest in all', 'less interest in all', 'no interest', 'bigger repayments'], 0, 'The balance stays higher for longer, so interest is charged on it for longer.'],
    ['Why does a lender ask for something as security?', ['So it can recover money if the loan isn’t repaid', 'To make the interest higher', 'To keep the paperwork dry', 'Because the borrower likes it'], 0, 'Security lowers the lender’s risk, which is why secured loans usually have lower rates.'],
    ['Prices rise 4% and your savings earn 3%. What has happened to what your savings can buy?', ['It has gone down', 'It has gone up', 'It has not changed', 'It has doubled'], 0, 'The balance grew, but more slowly than prices did. The real return is about minus 1%.'],
    ['What is an emergency fund best kept in?', ['Something safe and easy to get at', 'A single share', 'A locked ten-year deposit', 'Pumpkins'], 0, 'The point is that it is there, in full, on the day the pump breaks.'],
  ] },
};

export const SHED_BANK = { T, G, shuf };
export function shedDecks() {
  const ids = Object.keys(T);
  return [{ id: 'shed-all', name: 'All of the shed quiz', topics: ids }, ...ids.map((id) => ({ id, name: T[id].t, topics: [id] }))]
    .map((d) => Object.assign(d, { subject: 'The shed quiz', bank: SHED_BANK }));
}
