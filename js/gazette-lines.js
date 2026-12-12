// Headlines for the Gazette's week-ahead box, written by Grok (grok-bank/gazette-*.json) for
// Glowstead's own crops, pests, budgets and cash rate. Each list is keyed by what it hints at, and
// a headline is only shown in a week when it agrees with what the calendar will really do.
// Five budget lines that named crops not in the game (barley, chickpeas, mint, melons) are left out.

// Crop lines, keyed "<crop id>:wanted" (buyers want it next week) or "<crop id>:glut" (too much of it next week).
export const CROP_LINES = {
  "saltbush:wanted": [
    "Chefs lining up for Saltbush Basil next week",
    "Saltbush Basil orders surge ahead of next week",
    "Next week's menus need more Saltbush Basil",
    "Buyers want Saltbush Basil in bigger loads next week",
    "Saltbush Basil looking scarce for next week's trade"
  ],
  "saltbush:glut": [
    "Too much Saltbush Basil planted, prices set to slip",
    "Saltbush Basil glut looms after big planting",
    "Growers overdid Saltbush Basil, market softens next week"
  ],
  "sparkbeet:wanted": [
    "Sparkbeet in demand for next week's specials",
    "Buyers chasing Sparkbeet supplies next week",
    "Sparkbeet shortfall expected next week",
    "Next week's tables calling for more Sparkbeet",
    "Sparkbeet orders firming ahead of next week"
  ],
  "sparkbeet:glut": [
    "Sparkbeet glut on the way after heavy planting",
    "Too many Sparkbeet in the ground, prices easing",
    "Sparkbeet oversupply tipped for next week"
  ],
  "rattlebean:wanted": [
    "Rattle Bean wanted in volume next week",
    "Buyers seeking extra Rattle Bean for next week",
    "Rattle Bean short as demand builds next week",
    "Next week's trade needs more Rattle Bean",
    "Rattle Bean orders climbing ahead of next week"
  ],
  "rattlebean:glut": [
    "Rattle Bean glut looms after too many plantings",
    "Too much Rattle Bean planted, prices set to fall",
    "Rattle Bean oversupply expected next week"
  ],
  "wheat:wanted": [
    "Dust Wheat in demand for next week's mills",
    "Buyers chasing Dust Wheat supplies next week",
    "Dust Wheat looking tight for next week",
    "Next week's orders firm for Dust Wheat",
    "Dust Wheat wanted in bigger loads next week"
  ],
  "wheat:glut": [
    "Dust Wheat glut on the way after big planting",
    "Too much Dust Wheat planted, market softens",
    "Dust Wheat oversupply tipped for next week"
  ],
  "duskspud:wanted": [
    "Dusk Spud in demand for next week's tables",
    "Buyers seeking extra Dusk Spud next week",
    "Dusk Spud shortfall expected next week",
    "Next week's kitchens need more Dusk Spud",
    "Dusk Spud orders climbing ahead of next week"
  ],
  "duskspud:glut": [
    "Dusk Spud glut looms after heavy planting",
    "Too many Dusk Spud in the ground, prices easing",
    "Dusk Spud oversupply tipped for next week"
  ],
  "lantern:wanted": [
    "Lantern Gourd wanted for next week's specials",
    "Buyers chasing Lantern Gourd supplies next week",
    "Lantern Gourd looking scarce next week",
    "Next week's trade needs more Lantern Gourd",
    "Lantern Gourd orders firming ahead of next week"
  ],
  "lantern:glut": [
    "Lantern Gourd glut on the way after big planting",
    "Too much Lantern Gourd planted, prices set to slip",
    "Lantern Gourd oversupply expected next week"
  ]
};
// Drop-ins (AI-GUIDE.md): Grok's extra lines in dropins/text/crop-lines/ join these lists.
if ((typeof window !== 'undefined' && window.DROPINS)) window.DROPINS.json('crop-lines').then((a) => a.forEach((o) => Object.entries(o || {}).forEach(([k, v]) => {
  if (!Array.isArray(v)) return;
  const list = CROP_LINES[k] || (CROP_LINES[k] = []);
  v.forEach((t) => { if (typeof t === 'string' && !list.includes(t)) list.push(t); });
})));


// Pest lines, keyed by the crop family the pest attacks.
export const PEST_LINES = {
  "root": [
    "Beet weevils tipped for next week – Sparkbeet may come in light",
    "Watch the roots: beet weevils expected next week on Sparkbeet",
    "Next week’s Sparkbeet could be lighter thanks to beet weevils",
    "Beet weevils on the prowl next week for root crops like Sparkbeet",
    "Farmers note: beet weevils may thin next week’s Sparkbeet dig",
    "Sparkbeet harvest next week at risk from expected beet weevils"
  ],
  "tuber": [
    "Spud moths forecast next week – Dusk Spud yields may lighten",
    "Dusk Spud diggers warned: spud moths expected next week",
    "Next week’s Dusk Spud could be a bit light with spud moths about",
    "Spud moths set to visit next week – keep an eye on Dusk Spud",
    "Tuber crops like Dusk Spud may lighten next week from spud moths",
    "Spud moths tipped next week; Dusk Spud harvests looking thinner"
  ],
  "gourd": [
    "Pumpkin beetles expected next week – Lantern Gourd may lighten",
    "Lantern Gourd next week could be lighter with pumpkin beetles",
    "Watch the gourds: pumpkin beetles tipped for next week",
    "Pumpkin beetles on the way next week for Lantern Gourd patches",
    "Next week’s Lantern Gourd harvest may thin thanks to beetles",
    "Pumpkin beetles forecast – Lantern Gourd yields could lighten"
  ],
  "herb": [
    "Basil aphids tipped next week – Saltbush Basil may come light",
    "Saltbush Basil next week at risk from expected basil aphids",
    "Herb beds note: basil aphids expected next week on Saltbush Basil",
    "Basil aphids set for next week – Saltbush Basil harvests thinner",
    "Next week’s Saltbush Basil could lighten with aphids about",
    "Basil aphids forecast next week for herbs like Saltbush Basil"
  ],
  "grain": [
    "Wheat rust expected next week – Dust Wheat may come in light",
    "Dust Wheat next week could thin out thanks to wheat rust",
    "Grain growers: wheat rust tipped for next week on Dust Wheat",
    "Wheat rust on the horizon next week – Dust Wheat yields lighter",
    "Next week’s Dust Wheat harvest may lighten from wheat rust",
    "Wheat rust forecast next week; Dust Wheat looking a bit light"
  ],
  "legume": [
    "Bean flies tipped for next week – Rattle Bean may come light",
    "Rattle Bean next week at risk from expected bean flies",
    "Legume paddocks: bean flies expected next week on Rattle Bean",
    "Bean flies set next week – Rattle Bean harvests could thin",
    "Next week’s Rattle Bean may lighten with bean flies about",
    "Bean flies forecast next week for legumes like Rattle Bean"
  ]
};

// Budget lines, keyed by the exact budget headline, shown the week before that season starts.
export const BUDGET_LINES = {
  "Drought relief for grain growers": [
    "Grain growers may smile as dry talk turns to better returns",
    "Dry paddocks could pay better once the new budget lands",
    "Silos filling with hope: grain prices tipped to lift",
    "Relief for the grain belt whispered as the season turns"
  ],
  "Fuel excise goes up": [
    "Seed orders might cost a little more once fuel change hits",
    "Planting time could see seed bags a tad dearer next week",
    "Farmers checking seed prices as fuel talk circles",
    "Next season's seed bill may creep up with the fuel news",
    "Seed merchants hinting at a small lift after the budget"
  ],
  "Pulses push for healthier soils": [
    "Beans and peas looking like a good earner if soils get a push",
    "Pulse crops tipped to fetch more for healthier soils",
    "Better returns whispered for the bean and pea paddocks",
    "Soil-loving pulses could pay a premium next season"
  ],
  "Levy on oversized produce": [
    "Big gourds and melons may fetch a bit less next market",
    "Giant produce could take a small hit once the levy arrives",
    "Large gourds looking a shade less lucrative next week"
  ],
  "Fresh food rebate": [
    "Herb patches could pay better and seeds come a little cheaper",
    "Fresh herbs tipped to sell well and planting seed lighter",
    "Kitchen garden favourites may earn more next season",
    "Seed bills easing and herb prices lifting – a nice combo"
  ],
  "A steady-as-she-goes budget": [
    "No big swings expected for the farms when the budget lands",
    "Steady paddock economics tipped for the new season",
    "Farm costs and prices looking much the same next week",
    "Business as usual for the station once the papers are out",
    "Nothing dramatic for growers in the coming budget talk"
  ]
};

// Cash rate lines: up, down or hold at the next review, and "review" when it's due next week.
export const RATE_LINES = {
  "up": [
    "Rate watchers tip a lift after dry spell",
    "Co-op loans may cost a bit more soon",
    "Farmers brace for possible rate rise",
    "Cash rate review could add a little",
    "Borrowing costs eyed for a gentle uptick",
    "Next review may nudge rates higher",
    "Drought talk points to rate increase",
    "Co-op follows if rates climb next"
  ],
  "down": [
    "Rain on the horizon, rates might ease",
    "Hints of a cut in the next review",
    "Farmers hope for cheaper co-op money",
    "Cash rate may dip after good season",
    "Borrowing could get a tad easier",
    "Review may bring a small rate drop",
    "Wetter outlook could lower rates",
    "Co-op rates might soften next month"
  ],
  "hold": [
    "Rate likely to stay put this review",
    "No change expected from the cash rate",
    "Co-op loans to hold steady for now",
    "Steady as she goes on borrowing costs",
    "Review set to keep rates unchanged",
    "Farmers see no shift in rates coming",
    "Cash rate tipped to hold firm",
    "Borrowing costs look set to stay level"
  ],
  "review": [
    "Cash rate review due next week",
    "Four-weekly rate check coming up",
    "Co-op rate follows next review soon",
    "Rate decision expected next week",
    "Farmers await the upcoming review",
    "Next cash rate call is due soon"
  ]
};

const pick = (arr, n) => (arr && arr.length ? arr[((n % arr.length) + arr.length) % arr.length] : null);

// Up to three headlines for the week ahead: what buyers want, the pest, then the budget if a new
// season starts next week, or else the cash rate.
export function headlinesFor(o, week) {
  const out = [pick(CROP_LINES[`${o.tip}:wanted`], week), pick(PEST_LINES[o.pest], week + 1)];
  if (o.newSeason) out.push(pick(BUDGET_LINES[o.budget.head], week + 2));
  else out.push(pick(RATE_LINES[o.reviewIn === 1 && week % 2 ? 'review' : o.rateMove], week + 3));
  return out.filter(Boolean);
}

// Does a headline agree with the week ahead? (Used by the tests.)
export function fits(text, o) {
  if ((CROP_LINES[`${o.tip}:wanted`] || []).includes(text)) return true;
  if ((PEST_LINES[o.pest] || []).includes(text)) return true;
  if (o.newSeason && (BUDGET_LINES[o.budget.head] || []).includes(text)) return true;
  if ((RATE_LINES[o.rateMove] || []).includes(text)) return true;
  return o.reviewIn === 1 && (RATE_LINES.review || []).includes(text);
}
