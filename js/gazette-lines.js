// Headlines for the Gazette's week-ahead box, picked from Grok's list (grok-bank/gazette-headlines.json).
// Only the lines that agree with what Glowstead's calendar will really do are kept, each with the
// outlook it fits, so a headline never points a player the wrong way. Most of Grok's 60 lines name
// real crops and pests that aren't in the game (canola, locusts), so they're left out for now.
export const HEADLINES = [
  { text: 'Wheat buyers circling after the dry spell lifts', tip: 'wheat' },
  { text: 'Seed costs jumping with the next order', seedsUp: true },
  { text: 'Diesel tax tweak expected in the next budget', seedsUp: true },
  { text: 'Cash rate hold tipped – but watch the next decision', rate: 'hold' },
  { text: 'Interest rates steady, good for the farm overdraft', rate: 'hold' },
  { text: 'Variable rates holding for the season ahead', rate: 'hold' },
  { text: 'Overdraft interest stable for next month', rate: 'hold' },
  { text: 'Loan rates tipped to stay put through harvest', rate: 'hold' },
  { text: 'Cash rate pause expected – time to plan ahead', rate: 'hold' },
  { text: 'Mortgage rates firm for the homestead', rate: 'hold' },
  { text: 'Borrowing costs may ease if the rains come', rate: 'down' },
  { text: 'Rate cut hopes fading with the dry', rate: 'up' },
  { text: 'Reserve watching inflation – rate call next week', reviewSoon: true },
  { text: 'Cash rate decision due – markets quiet so far', reviewSoon: true },
  { text: 'Savings rates low – better to invest in seed', any: true },
  { text: 'Business loan rates under the spotlight', any: true },
];

// Does a headline agree with the week ahead?
export function fits(h, o) {
  if (h.tip) return o.tip === h.tip;
  if (h.seedsUp) return o.newSeason && o.budget.seeds > 1;
  if (h.rate) return o.rateMove === h.rate;
  if (h.reviewSoon) return o.reviewIn === 1;
  return !!h.any;
}

// Up to two headlines for the week: the crop or budget line first if one fits, then a money line.
export function headlinesFor(o, week) {
  const ok = HEADLINES.filter((h) => fits(h, o));
  const lead = ok.filter((h) => h.tip || h.seedsUp);
  const money = ok.filter((h) => !h.tip && !h.seedsUp);
  const pick = (arr, k) => (arr.length ? arr[(((week * 7 + k) % arr.length) + arr.length) % arr.length] : null);
  return [pick(lead, 0), pick(money, 3)].filter(Boolean).map((h) => h.text);
}
