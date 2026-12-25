// The papers' stories about the player's own farm. farmNews(save, now) looks at what has been done and
// returns two sorts of story:
//   dated: something that happened on a day we know (a place built, a new crop bred, a giant planted).
//          It runs in that day's edition, and stays there when the edition becomes a back issue.
//   standing: true of the farm as it is now (how much is growing, what's cooking). Today's edition only.
// Each story has wordings for the papers that would run it: courier and shout [head, body], hours a line.
// Things that happen often (giants, new crops) have several wordings, used in turn; none runs twice in a week.
// Names of crops, dishes, places and decorations come from the game's own lists, so new ones added there
// get stories too. Pure logic, no DOM, tested in tests/papers.test.mjs.
import { DAY } from './paper-util.js';
import { CROPS } from './crops.js';
import { good, RECIPES } from './economy.js';
import { PADDOCKS, paddockOf } from './farmland.js';
import { areaStories } from './paper-areas.js';
import { guestOf, oddOf, EPOCH } from './calendar.js';
import { GUESTS, ODD, CLASSES, begun, seasonOfShow } from './weeks.js';
import { PROJECTS, projectById, MEALS, DECOR, SPOTS, GIANT_DAYS, stars } from './town.js';

const dayOf = (t) => Math.floor(t / DAY);
const up = (x) => String(x).toUpperCase();
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const low = (x) => good(x).name.toLowerCase();
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const num = (n) => WORDS[Math.floor(n)] || Math.floor(n).toLocaleString('en-AU');
const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
const an = (x) => (/^[aeiou]/i.test(x) ? 'an' : 'a');
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// A decoration as it reads in a sentence: "a scarecrow", "beehives", "the Big Pumpkin".
const thing = (name) => (/^The /.test(name) ? `the ${name.slice(4)}` : /s$/.test(name) ? name.toLowerCase() : `${an(name)} ${name.toLowerCase()}`);

// ---- Places going up on the town plan ----
const BUILT = {
  stall: {
    courier: ['STALL OPENS; COMMERCE RETURNS TO LANE', 'A farm-gate stall has opened with four posts, an awning and a box for the money. Merv is minding it. In its first hour it sold a bunch of saltbush basil to Merv, who gave himself the right change. Economists are calling it a start.'],
    shout: ['MERV GIVEN CHAIR, AUTHORITY', 'There’s a stall at the farm gate and Merv’s in charge of it. He’s got an apron. He’s got a pencil behind each ear. If you want a bargain, get in before he works out the pencil.'],
  },
  kitchen: {
    courier: ['GRILL LIT AT GALAH', 'The kitchen at the Galah Roadhouse is serving hot meals again. The first plate went out at noon to a man who had not said he was hungry. He finished it. Dot watched him do it. She has asked that this article not say she smiled, and it does not.'],
    shout: ['HOT TUCKER. REPEAT, HOT TUCKER', 'The grill’s on at the Galah. BAZZA-9 has waited years to say “do you want sauce with that” and mean it. A few of us got a bit emotional. That was the onions. There were a lot of onions.'],
  },
  bench: {
    courier: ['RETIRED SCIENTIST NO LONGER RETIRED', 'A splicing shed has gone up at the farm, and Pru has moved in with a kettle and forty labelled drawers. Asked what she means to do there, she said “introduce some vegetables to each other”. Your correspondent asked about the drawer marked “do not” and was told that it could read.'],
    shout: ['PRU’S BACK. LOCK UP YOUR TURNIPS', 'The splicing shed is open. It’s where a beet and a bean go in as mates and come out as something with a name. Pru says it’s perfectly safe and she’d know, she’s written most of the warnings.'],
    hours: 'We hear that a glasshouse has been lit in the red country, where a lady of science is marrying vegetables. The Concierge has sent a toast rack.',
  },
  gate: {
    courier: ['GATE ERECTED; SOMETHING LEANS ON IT', 'A gate now stands at the edge of the bare ground east of the farm, where things that are planted do not know when to stop. The gate is to keep people out, or possibly to keep something in. The committee split evenly on the wording and the sign simply says GATE.'],
    shout: ['NEW GATE OUT EAST, DON’T ASK', 'There’s a big gate up at the odd ground out east. The dirt’s strange there. A bloke dropped a sultana on it in winter and now he’s got shade.'],
  },
  boots: {
    courier: ['TOWN MEASURED', 'Ilse has opened the boot workshop, and has the size of every foot in the district written in a book. She will not say who has the smallest. A crowd of large men has been in to ask whether it is private. It is private.'],
    shout: ['EVERYONE’S GOT NEW BOOTS, NOBODY CAN WALK', 'The boot workshop’s open and the whole town’s breaking them in. Main Street looks like a parade of newborn foals. Ilse says give it a week. Then give it forty years.'],
  },
  icecream: {
    courier: ['ICE CREAM ARRIVES INLAND', 'An ice-cream counter has opened under the management of Kev. The queue on the first afternoon was thirty-nine people long, which left two to serve and hold the door. Your correspondent cannot eat ice cream, and has written a review of the freezer. It has a fine low voice.'],
    shout: ['KEV’S OPEN. PENDING’S NICE', 'Fourteen flavours, and the best one hasn’t got a name yet. The dog had vanilla. It was 43 degrees. You had about eleven seconds from scoop to elbow, and not one person minded.'],
  },
  pump: {
    courier: ['WATER GOES UP, COMES DOWN', 'The sprinkler tower is finished and does by itself what used to take a morning. Jan turned the valve at six. Everybody stood back, and then everybody stood under it. Asked where all of the pipe came from, Jan admired the weather.'],
    shout: ['SPRINKLER THE SIZE OF A CHURCH', 'It ticks, it sprays, and it got Trevor on the way round AND on the way back. If your place used to have more pipe than it does now, BAZZA-9 didn’t see anything.'],
  },
  bath: {
    courier: ['TOWN SWIMS', 'The swimming bath the town has wanted since 1961 opened on a clear morning. Several people who voted for it as children were first in. The water is cold and green and twenty-five metres long. Bruno blew his whistle once, for the occasion, and had to go and stand by himself for a minute.'],
    shout: ['BOMB OF THE CENTURY: OFFICIAL', 'The pool’s open! First bomb went to a pensioner of 74 who’s been planning it for sixty-odd years. She wet the front three rows, a pie and a councillor. The sign says no bombing. The sign was drenched.'],
    hours: 'A town four hundred kilometres from the sea has built itself a swimming bath. The Concierge finds that this has improved the whole week.',
  },
  hall: {
    courier: ['LIGHTS GO DOWN; TOWN HUSHES', 'The picture hall had its opening night with all forty seats taken and somebody’s nephew at the piano. It has been a long while since the town all looked in one direction. When the lights came up, no one stood for a bit. Viv says the second film may also be good, and she will know when it is finished.'],
    shout: ['MOVIES! IN TOWN! WITH CHOC TOPS!', 'Forty seats, forty bums. The hero got a cheer, the villain got a gourd, and Merv told everyone the ending in the first ten minutes. It wasn’t the ending. He’d never seen it. He just had a feeling.'],
    hours: 'A picture hall has opened inland, with one screen and a piano. Our projectionist has posted them a reel of a kiss, in case theirs is worn.',
  },
  station: {
    courier: ['THE 4.10 STOPS', 'At eleven minutes past four yesterday’s timetable became wrong for the best of reasons. The train stopped here. Stan had the flag, the whistle and a clean collar. Six people got down with their bags and looked about them. Your correspondent has reported a good deal of news over the years, and was not sure until then what it had been waiting for.'],
    shout: ['TRAIN STOPS. ON PURPOSE!', 'It’s been going past us for years like we owed it money. Not any more. Stan stuck the flag out, the driver hit the brakes, and the whole town was on the platform pretending to be there for something else. The veggies are off to the coast. Wave!'],
    hours: 'Crates have begun arriving off the inland train, glowing at the slats. The porters have stopped using lamps in the goods yard. We have put the farm’s name on the menu, in the good ink.',
  },
};
function builtStory(id, t) {
  const p = projectById(id);
  if (!p) return null;
  const words = BUILT[id] || {
    courier: [`${up(p.name)} OPENS`, `The ${p.name.toLowerCase()} is finished and the whole town has been to look at it, some of them twice. ${p.done || ''}`],
    shout: [`${up(p.name)}: DONE!`, `It’s up, it’s open, and nobody’s fallen off it. That’s the ${p.name.toLowerCase()} ticked off. What’s next?`],
  };
  const out = { day: dayOf(t), kind: `built-${id}` };
  for (const [k, v] of Object.entries(words)) out[k] = [v];
  return out;
}

// ---- New crops off the splicing bench ----
function bredStory(id, t) {
  const c = CROPS[id];
  if (!c) return null;
  const [a, b] = (c.parents || []).map(low);
  const from = a && b ? `${a} and ${b}` : 'two paddock crops';
  const N = c.name; const n = N.toLowerCase();
  return {
    day: dayOf(t),
    kind: 'bred',
    courier: [
      [`${up(N)} DECLARED A PLANT`, `A plant that did not exist on Monday has been bred at the farm out of ${from}. It is to be called ${n}. Your correspondent was present when it came up, and it had the look of something that had always meant to. The botanical register has been sent a leaf, and has asked for a chair.`],
      [`BIRTH NOTICE: ${up(N)}`, `To ${from}, at the splicing shed: ${n}. All are doing well. Visitors welcome, but please don’t tap the glass. It has been said that it has its mother’s glow. Nobody is sure which is the mother.`],
      [`${up(a || 'Beet')} AND ${up(b || 'bean')} “MORE THAN FRIENDS”`, `Months of speculation ended at the splicing shed when ${from} were found to have produced ${n}. The families have been told. The farm has saved the seed, and the encyclopaedia has been asked to leave a gap.`],
    ],
    shout: [
      [`WHAT IN THE BLAZES IS ${an(N).toUpperCase()} ${up(N)}?`, `It’s ${from}, that’s what. They’ve been shut in a shed together and here we are. It’s got leaves, it’s got a glow, and it’s got no idea what it’s in for. Dot’s sharpening something.`],
      [`NEW VEGGIE JUST DROPPED`, `${N}! Half ${a || 'one thing'}, half ${b || 'another'}, all attitude. BAZZA-9 asked if you can eat it. Pru said “eventually”. That’s good enough for the car park.`],
      [`SCIENCE GOES TOO FAR, COMES BACK WITH ${up(N)}`, `Nobody asked for ${from} to be crossed. Nobody asked for the moon either and look how that’s worked out. First crop’s due as soon as it’s in the ground.`],
    ],
    hours: [
      `A new plant is announced from the interior, by the name of ${n}. We have reserved it a table.`,
      `The florist asks what ${an(N)} ${n} looks like. The Concierge has replied that it did not exist until this week, and that she must be patient.`,
      `Word comes by wireless of a thing called ${n}. Two guests claim to have tried it already. They are being fashionable.`,
    ],
  };
}

// ---- Giants in the forest ----
function giantStories(g, now) {
  const N = good(g.crop).name; const n = N.toLowerCase();
  const out = [{
    day: dayOf(g.t),
    kind: 'giant',
    courier: [
      [`${up(N)} PLANTED, WITH CAUTION`, `${cap(an(N))} ${n} has been put in out east, past the gate, in the ground where things do not stop. It was the size of a thumb at planting. Those present walked home fairly quickly.`],
      ['EASTERN HORIZON EXPECTS COMPANY', `The farm has planted ${an(N)} ${n} in the strange soil and intends to let it grow. It is expected to be visible from the road in four days, and from the next shire in seven.`],
      [`${up(N)} GIVEN ROOM`, `Ground has been cleared in the east for ${an(N)} ${n}, and then a bit more ground, and then the people clearing it had a talk and moved the truck. It goes in as a seed like anything else. That is what makes it hard to look at.`],
    ],
    shout: [
      [`GIANT ${up(N)} ON THE WAY`, 'It’s gone in out past the gate and it’s got seven days to do something stupid. The Galah’s running a sweep on the height. “Taller than Merv” has been closed.'],
      ['STAND BACK, SHE’S PLANTED ANOTHER', `There’s ${an(N)} ${n} in the funny dirt now. Yesterday it fitted in a pocket. Don’t put it in your pocket.`],
      [`${up(N)} TOLD TO “GO FOR IT”`, 'Worst thing you can say to a plant out there. It’s already had a look over the gate.'],
    ],
  }];
  const grown = g.t + GIANT_DAYS * DAY;
  if (grown <= now) {
    out.push({
      day: dayOf(grown),
      kind: 'grown',
      courier: [
        [`${up(N)} REACHES FULL HEIGHT, BLOCKS SUNSET`, `The giant ${n} in the eastern forest has stopped growing, to general relief. A family of galahs has moved in upstairs. It drops something every few hours. Hats are suggested, and a bucket.`],
        [`LANDMARK GROWS IN WEEK`, `What was a seed eight days ago is now the tallest ${n} your correspondent has any record of, and possibly the tallest thing in the shire with leaves. Pilots have been told. Children have been told not to. They are already halfway up.`],
        [`BIRDS REVISE ROUTE AROUND ${up(N)}`, `A line of ibis that has crossed the district at the same height since records began went round something on Tuesday. It was the farm’s ${n}, which is now fully grown. The ibis looked back twice.`],
      ],
      shout: [
        [`${up(N)} NOW HAS ITS OWN WEATHER`, `She’s fully grown and she’s a monster. There’s shade under it at noon you could park four utes in, and by Saturday somebody had.`],
        [`HEADS! GIANT ${up(N)} DROPPING LUNCH`, `The big one out east is finished growing and has started on the windfalls. One landed next to a bloke who’d just said that he was peckish. He’s now being careful what he says.`],
        [`YOU CAN SEE THE ${up(N)} FROM THE DUNNY`, 'Which one? All of them. It’s done growing and it’s visible from every dunny in the shire. Property values are up.'],
      ],
      hours: [
        `From the ninetieth floor, on the clearest night of the year, a guest saw a small green light far inland. The Concierge believes it to be ${an(N)} ${n}.`,
        `A traveller from the interior asked for a room with a high ceiling. She had been standing under ${an(N)} ${n} and has got used to it.`,
      ],
    });
  }
  return out;
}

// ---- Things in the farm's books, which keep the day they happened ----
function ledgerStories(E) {
  const out = [];
  const seen = new Set();
  const add = (key, t, story) => {
    const k = `${key}@${dayOf(t)}`;
    if (seen.has(k)) return;
    seen.add(k);
    const x = { day: dayOf(t), kind: key };
    // One wording on its own is a [head, body] pair or a line; make it a list of one.
    for (const [paper, v] of Object.entries(story)) x[paper] = Array.isArray(v[0]) ? v : [v];
    out.push(x);
  };
  const decor = Object.fromEntries(Object.values(DECOR).map((d) => [d.name, d]));
  for (const { t, a, k, w } of E.ledger || []) {
    if (k === 'capital' && w === 'Tractor') {
      add('tractor', t, {
        courier: ['TRACTOR ARRIVES', 'The farm has a tractor. It came up the lane at the speed of a parade, and people treated it as one. The kelpie has sat on the seat and will need to be asked before anybody else does.'],
        shout: ['VROOM. EVENTUALLY', 'New tractor at the farm! It took nine goes to start and then wouldn’t stop. It’s in now, it’s red with dust already, and eleven blokes are standing round it with their hands in their back pockets.'],
      });
    } else if (k === 'loan' && a < 0) {
      add('repaid', t, {
        courier: ['DEBT SHRINKS', 'A payment has been made on the farm’s loan. The bank acknowledged it with a letter, and the letter was nearly warm. Your correspondent finds that a loan is much like a goat: manageable, provided that somebody deals with it before it eats more.'],
        shout: ['BANK PAID, BANK SURPRISED', 'The farm’s knocked a chunk off its loan. The bloke at the bank had to look up what the button does.'],
      });
    } else if (k === 'insurance') {
      add('storm', t, {
        courier: ['STORM PAYS OUT', 'A red dust storm came through and the farm’s storm cover paid up without an argument. The insurer has asked that this not be widely reported, in case it is thought to be a habit.'],
        shout: ['GOT DUSTED, GOT PAID', 'The storm took half the topsoil to New Zealand and the insurance came good the same day. The assessor drove out, opened his car door, and shut it again. Approved!'],
      });
    } else if (k === 'prize') {
      add('prize', t, {
        courier: ['RIBBON FOR FARM BESIDE REACTOR', 'The farm beside Mabel has come home from the fair with a ribbon. The judges walked round the pumpkin twice, for reasons of scale, and one of them needed a rest. The ribbon has been hung in the kitchen, where it can be seen by accident from nearly anywhere.'],
        shout: ['WE WON SOMETHING! WE WON SOMETHING!', `${w}! It’s ours, it’s shiny, and the pumpkin came home in its own trailer with its elbow out the window. The next town over says it’s only a pumpkin. Righto, next town over.`],
        hours: 'A ribbon has been won by a pumpkin of our acquaintance. A telegram has been sent, addressed to the pumpkin.',
      });
    } else if (k === 'capital' && w === 'A chook') {
      add('chook', t, {
        courier: ['CHOOK TAKES UP POSITION', 'The farm has engaged a chook. She inspected the yard, found it adequate, and laid down some conditions and then an egg.'],
        shout: ['CHOOK ALERT', 'New chook at the farm. She’s been there an hour and she’s running it.'],
      });
    } else if (k === 'capital' && w === 'A goat') {
      add('goat', t, {
        courier: ['GOAT ACQUIRED; HEDGE NOTIFIED', 'A goat has come to live at the farm. It has been shown which things are food. It has nodded, and gone on with the washing.'],
        shout: ['GOAT 1, CLIPBOARD 0', 'The farm’s got a goat. The bloke who dropped it off had paperwork. Had.'],
      });
    } else if (k === 'capital' && w === 'A tree') {
      add('tree', t, {
        courier: ['GLOWPEAR TREE PLANTED', 'A glowpear tree has gone in at the farm. There’s an old saying that whoever plants a tree doesn’t do it for themselves. This one fruits in four days, so the saying will need some work.'],
        shout: ['TREE IN GROUND, LIGHTS ON', 'There’s a glowpear in at the farm. It’s about the height of the dog. Give it a week and you’ll be able to read the paper under it, and why wouldn’t you.'],
      });
    } else if (k === 'capital' && decor[w]) {
      const l = thing(w);
      add('decor', t, {
        courier: [
          [`${up(w)} INSTALLED; MOTIVE UNCLEAR`, `The farm has gone and put in ${l}. This does not produce anything, repair anything, or cost less than it should. Eleven people have already been out to stand near it. Your correspondent suspects that this is the point.`],
          ['FARM GETS PRETTIER', `Travellers on the lane will notice an addition: ${l}. One motorist has slowed down, which on that road has not been done since the cattle.`],
          [`COUNCIL ASKED TO RULE ON ${up(w)}`, `The farm did not apply for permission to have ${l}, because there is no form for it. Council drove out to raise the matter, stayed until dark, and has written back asking where one might get another.`],
        ],
        shout: [
          ['OOH, FANCY', `Have you seen what’s gone in out at the farm? ${cap(l)}! ${decor[w].text || ''} It’s only a matter of time until someone gets married out there.`],
          [`${up(w)}! WHY NOT!`, `${decor[w].text || 'It’s a beauty.'} That’s the farm for you. You go past for a look at the beetroot and come home wanting to paint something.`],
          ['STICKYBEAKS WELCOME', `Farm’s got ${l} now. Bring a thermos. ${decor[w].text || ''}`],
        ],
      });
    }
  }
  return out;
}

// ---- The farm as it stands today ----
function standing(s, t) {
  const c = []; const sh = []; const h = [];
  const add = (when, courier, shout, hours) => {
    if (!when) return;
    if (courier) c.push(courier);
    if (shout) sh.push(shout);
    if (hours) h.push(hours);
  };
  const T = s.town; const E = s.econ;
  const has = (id) => !!T.built[id];

  // What is in the ground.
  const planted = s.fields.filter((f) => f.crop);
  const kinds = {};
  const paddocks = PADDOCKS.map((P) => ({ name: P.name, n: 0, of: P.n }));
  s.fields.forEach((f, i) => {
    if (!f.crop) return;
    kinds[f.crop] = (kinds[f.crop] || 0) + 1;
    const P = paddocks[paddockOf(i)];
    if (P) P.n++;
  });
  const n = planted.length;
  const all = s.fields.length;
  const top = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0];
  const variety = Object.keys(kinds).length;
  const bare = paddocks.filter((P) => P.n === 0);
  const fullest = paddocks.filter((P) => P.n >= P.of * 0.95)[0];
  const share = top ? top[1] / n : 0;

  add(!s.harvests && !n,
    ['PADDOCKS NOTICED', 'Seven paddocks lie ready near the reactor, mown and empty. Several people have found a reason to walk past. No pressure is intended.'],
    ['NEW FARMER IN TOWN', 'There’s someone on the old place by the reactor! Nobody’s been over to stickybeak. Forty people have been over to say hello, and had a stickybeak while they were there.'],
    'A farm beside a small star has a new farmer. We have a suite with a good light if it doesn’t work out, and a toast ready for when it does.');
  add(!n && s.harvests > 0,
    ['PADDOCKS RESTING', 'There is nothing in the ground at the farm beside Mabel. The soil is understood to be having a think. Seed is on sale at the usual place, and the soil has been told.'],
    ['NOTHING IN GROUND, GROUND BORED', 'The paddocks are empty as a politician’s esky. Chuck something in, would you? The galahs have got nothing to talk about.']);
  add(n > 0 && n < 60,
    ['SOMETHING IS COMING UP', `The farm has ${many(n, 'plant')} in the ground. Your correspondent has counted them, and has been counting them again, as it’s a pleasant thing to do in the evening.`],
    ['IT’S GREEN! IT’S LITTLE! IT’S GREEN!', `${cap(many(n, 'plant'))} up at the farm. We’ve had people go past slowly in both directions.`]);
  add(n >= 200 && n < all * 0.9,
    ['FARM VISIBLE FROM ROAD', `With ${num(n)} plants growing, the farm beside Mabel can now be seen after dark from the highway. Two motorists have pulled over to ask if it was the city. They were given directions, and a beetroot.`],
    ['TURN IT DOWN', `There’s ${num(n)} plants out there going off like a servo sign. The moths have hired a bus.`],
    `They have ${num(n)} plants alight in the red country tonight. From our roof it is only a smudge, but the astronomer has asked us to dust the lens and it is still there.`);
  add(n >= all * 0.9,
    ['EVERY PADDOCK PLANTED', 'There is not a bare square left at the farm beside Mabel. It was walked from gate to gate by your correspondent, on wheels, at dusk, with everything lit. There is nothing funny about it. It was simply very beautiful, and somebody ought to have written it down.'],
    ['FULL HOUSE', 'The farm’s chockers. Every patch, fence to fence. If you’ve got a seed in your pocket, you’ll have to hang on to it.'],
    'The whole of the farm is planted, we are told, and glows from one end to the other. The Concierge has turned down the lobby lamps by a third, out of respect.');
  add(n >= 60 && share > 0.7,
    [`TOWN FACES ${up(good(top ? top[0] : 'wheat').name)}`, `Most of what is growing at the farm is ${top ? low(top[0]) : ''}. It is a fine crop. The Courier merely notes, as one who has read a great many market reports, that a buyer who has plenty of something is not in a hurry for more of it.`],
    [`HOPE YOU LIKE ${up(good(top ? top[0] : 'wheat').name)}`, `Because that’s what’s coming. Paddocks of it. Dot’s working on a pie, a soup and a hat.`]);
  add(variety >= 6,
    ['EGGS NOT ALL IN ONE BASKET', `The farm has ${num(variety)} different crops growing at once. The co-op calls this diversification. Your correspondent’s grandmother, had it had one, would have called it sense.`],
    ['BIT OF EVERYTHING', `${cap(num(variety))} sorts of crop going at the farm. It looks like a lolly shop with a fence round it.`]);
  add(!!fullest,
    fullest && [`${up(fullest.name)} FULL`, `The ${fullest.name} has been planted right to the edges. A walk along the lane beside it of an evening takes four minutes, or an hour if done properly.`],
    fullest && [`NOT ONE SPARE INCH IN THE ${up(fullest.name)}`, 'A mouse tried to get in and had to go round.']);
  add(n > 60 && bare.length > 0,
    bare.length ? [`${up(bare[0].name)} FEELS LEFT OUT`, `With crops coming up on the other side of the lane, the ${bare[0].name} has only grass. It’s very good grass. The ducks have asked that nothing be said, but it has been looking over.`] : null,
    bare.length ? [`WHAT’D THE ${up(bare[0].name)} DO WRONG?`, 'It’s just sitting there. Mown. Waiting. Somebody give it a bean.'] : null);
  add(Object.keys(s.splits || {}).length > 0,
    ['PADDOCK DIVIDED, AMICABLY', 'The farm has cut a paddock into sections. No fence was moved and no words were exchanged. It is the first division of land in the district’s history not to involve a solicitor.'],
    ['PADDOCK SPLITS UP', 'It’s mutual. They’re still seeing the same tractor.']);

  // What has come out of it.
  const H = s.harvests || 0;
  add(H > 0 && H < 100,
    ['LOCAL FARMER HARVESTS AGAIN', `The farm beside Mabel has now brought in ${many(H, 'harvest')}. Your correspondent watched from a respectful distance and was offered a beetroot.`],
    ['FARMER FARMS', `${cap(many(H, 'pick'))} so far. She bends, she picks, she says “there you are”. It’s better than the telly.`]);
  for (const [lo, hi, a, b, d] of [
    [100, 1000,
      ['HUNDREDTH HARVEST PASSES WITHOUT INCIDENT', `The farm’s tally stands at ${num(H)}. A small ceremony was held at the hundredth. It was a cup of tea, but everybody stood up for it.`],
      ['TON UP!', `${num(H)} picks and not out. Bat raised, helmet off, back to it.`], null],
    [1000, 5000,
      ['FARM PASSES ONE THOUSAND', `${num(H)} plants have now been picked at the farm. Laid end to end they would reach the Galah, and Dot would have to be asked where she wanted them.`],
      ['OVER A THOUSAND AND STILL BENDING', `${num(H)} picked. Her knees have been approached for comment.`], null],
    [5000, 25000,
      ['TALLY REQUIRES SECOND NOTEBOOK', `The number of plants picked at the farm now stands at ${num(H)}. Your correspondent, who keeps the count, has begun a new page and is a little proud of the handwriting.`],
      ['THAT’S A LOT OF VEG', `${num(H)}. BAZZA-9 tried to picture it and had to have a sit down on the ice machine.`],
      `An inland farm is said to have picked ${num(H)} plants. We have never had that many of anything, except umbrellas.`],
    [25000, Infinity,
      ['COUNT PASSES INTO LEGEND', `The farm has picked ${num(H)} plants. There were forty-one people here to feed when it began. There are people eating it now who could not find us on a map, and would be welcome.`],
      ['SHE’S FED THE LOT OF US', `${num(H)}! If there’s someone in this state who hasn’t had one of our beetroots, they’re hiding.`], null],
  ]) add(H >= lo && H < hi, a, b, d);
  const crate = Object.entries(s.crate || {}).filter(([, k]) => k > 0).sort((x, y) => y[1] - x[1]);
  add(crate.length > 0 && crate[0][1] >= 80,
    crate.length ? ['SHED FILLS', `There are ${num(crate[0][1])} ${low(crate[0][0])} in the farm’s crates, and the door has to be spoken to. Nothing in there will spoil. It would, however, quite like to meet someone.`] : null,
    crate.length ? [`${num(crate[0][1])} ${up(good(crate[0][0]).name)}, ONE SHED`, 'If it goes, stand well back. Or bring a fork.'] : null);

  // Money.
  add(s.cash >= 1000 && s.cash < 10000,
    ['FARM SOLVENT; BANK CURIOUS', 'It is understood that the farm beside Mabel has more money coming in than going out. The bank has rung to ask what we are doing differently. We told them, growing things.'],
    ['THERE’S MONEY IN BEETROOT', 'She shouted the bar on Friday. It was only four people and a dog, but nobody asked her to.']);
  add(s.cash >= 10000,
    ['FARMER BUYS NOTHING, MENDS BUCKET', 'With well over ten thousand dollars put by, the farmer beside Mabel has been seen mending a bucket. Residents find this reassuring. Money comes and goes, but you can tell a good deal about a person from the bucket.'],
    ['RICHEST BUCKET IN THE SHIRE', 'She’s loaded. You’d never know it. The dog’s got a new collar and that’s your lot.'],
    'We understand that the farm inland is now quite comfortable. The Concierge has moved it, in the book, from “charming” to “expected”.');
  add(s.cash < 20 && H > 0,
    ['CASH LOW, SPIRITS FAIR', 'The farm is short of ready money, though not of anything else. This is known as cash flow, and mostly it flows back. Your correspondent recommends the quick crops, and tea.'],
    ['BIT SKINT', 'We’ve all been there. Some of us live there. Chuck in something quick and check the couch.']);
  add(E.loan > 0,
    ['LOAN REMAINS POLITE', `The farm owes the co-op $${Math.floor(E.loan).toLocaleString('en-AU')} and gets a letter about it now and then. The letters begin “Dear Valued”, and go downhill from there.`],
    ['OWES A BIT, NOT WORRIED', 'It’s a tractor, not a yacht. She’ll have it paid off before Merv gives back that ladder.']);

  // Who works there.
  const A = E.animals || {};
  const trees = Array.isArray(A.trees) ? A.trees.length : 0;
  add(A.chooks >= 3,
    ['CHOOKS FORM COMMITTEE', `The farm’s ${num(A.chooks)} chooks met under the tank stand on Tuesday. No minutes were taken. All decisions were unanimous, except for one, and she has been spoken to.`],
    ['CHOOKS: STILL IN CHARGE', `There’s ${num(A.chooks)} of them now. They’ve got a roster. The dog’s on it.`]);
  add(A.goats >= 1,
    ['GOAT CONTINUES', 'The goat at the farm gave milk on Thursday and took a glove in return. On balance this is considered fair. The glove’s partner has been put on a high shelf.'],
    ['GOAT EATS THIS NEWSPAPER', 'Not this one, you’re holding it. The one before. She liked the footy.']);
  add(trees > 0,
    ['GLOWPEARS RIPEN BY OWN LIGHT', 'The glowpear trees at the farm no longer wait for morning. A pear was seen to ripen at 2 a.m., by itself, with nobody making a fuss. Your correspondent made a small one.'],
    ['PEAR SO BRIGHT IT WOKE THE ROOSTER', 'The rooster’s been given the day off. The pear’s been given a talking to.']);
  const lv = (s.works && s.works.lv) || {};
  add(lv.rover >= 1,
    ['MOWER GROWS ARMS; FARMER SITS DOWN', 'The farm has put a picking machine on. It is a ride-on mower with arms, and it answers to the Rustler. On the first morning the farmer was seen to sit down before noon. She got up again directly, and looked round to see whether anybody had noticed. We had.'],
    ['RUSTLER SEEN OUT AT 3 A.M.', 'It’s only the farm’s machine, picking in the dark. It waved. We waved. Nobody’s made it weird.']);
  add(lv.van >= 1,
    null, ['VAN MAN RUNS ON TIME', 'The co-op van’s doing the farm run day and night. He takes what she can spare and not a bean more. He’s got a list. He’s laminated it.']);
  add(E.insured >= 0 && E.renew,
    ['FARM INSURED AGAINST DUST', 'The farm has storm cover renewed every week. It has not made the storms any smaller. It has made them easier to watch.']);

  // The town.
  const d = T.delivered || 0;
  const builtN = PROJECTS.filter((p) => has(p.id)).length;
  add(d >= 1 && d < 10,
    ['ORDER FILLED', `${cap(many(d, 'order'))} from the board at the Galah ${d === 1 ? 'has' : 'have'} been filled by the farm. A notice was taken down and the pin was put back for the next person, which tells you all you need to know about us.`],
    ['SOMEBODY READ THE BOARD', 'And did what it said! Drove it round and everything! The pins haven’t moved since autumn and now look at them.']);
  add(d >= 10 && d < 50,
    ['BOARD RUNS SHORT OF PINS', `The farm has now filled ${num(d)} orders off the board at the Galah. People who used to say “I don’t like to ask” have begun, in a small way, to ask.`],
    [`${num(d)} ORDERS, NO COMPLAINTS`, 'Well, one. He wanted it to be bigger. It was a pumpkin. It took three of us to get it in the ute.']);
  add(d >= 50,
    ['TOWN HAS FORGOTTEN HOW IT MANAGED', `With ${num(d)} orders filled, it is getting hard to find anybody who has not had something from the farm on the table this month. We did find one. He was away.`],
    [`ORDER NUMBER ${num(d)}`, 'If she charged for petrol, she’d own the highway.'],
    'It is said that the farm inland has never once sent the wrong order. The Concierge would like to meet her, and compare notes.');
  add(T.goodwill >= 60,
    ['FARMER WAVED AT', 'The farmer beside Mabel cannot now go down the main street in under forty minutes. It’s two hundred metres. People come out. This has been measured by your correspondent, who also came out.'],
    ['TWO FINGERS OFF THE WHEEL', 'That’s what she’s getting now. The two-finger wave. You can live here for thirty years and only get the one.']);
  add(builtN >= 3 && builtN < PROJECTS.length,
    ['MAIN STREET HAS CORNER AGAIN', `${cap(many(builtN, 'place has', 'places have'))} opened in town since the farm got going. You can now arrange to meet someone on the corner, and need to say which.`],
    ['TOWN GETTING BIG FOR ITS BOOTS', `${cap(num(builtN))} new places! At this rate we’ll need a second parking spot in the shade.`]);
  add(builtN === PROJECTS.length,
    ['TOWN COMPLETE, SAYS PLAN; TOWN DISAGREES', 'Every place on the town plan is up. The plan has been taken down from the hall wall and framed. By evening somebody had pinned up a fresh sheet of paper where it had been, and somebody else had left a pencil.'],
    ['WE’RE A PROPER TOWN', 'Pool. Pictures. Train. Ice cream. BAZZA-9 used to say “you’re nearly there” to people driving through. Now it’s “you’re here”.'],
    'The late train inland has begun to sell out. Several of our regulars have gone for the weekend, and one has written to say that she’s stopping on.');
  const spots = Object.entries(T.decor || {}).filter(([k, x]) => DECOR[x] && SPOTS.some((q) => q.id === k));
  if (spots.length) {
    const [spot, item] = spots[dayOf(t) % spots.length];
    const S = SPOTS.find((q) => q.id === spot);
    const place = S.name.charAt(0).toLowerCase() + S.name.slice(1);
    add(true,
      ['VISITOR PAUSES', `A visitor to the farm stopped ${/^(by|beside|where)/i.test(S.name) ? place : `at ${place}`} on Sunday to look at what has been put there (${thing(DECOR[item].name)}). They stayed for eleven minutes. Asked what they had been thinking about, they said nothing, and that it was marvellous.`],
      ['SELFIE SPOT NAMED', `It’s ${/^(by|beside|where)/i.test(S.name) ? place : `${place}`}, out at the farm. There’s a queue. ${DECOR[item].text || ''}`]);
  }
  add(stars(s) >= 3,
    ['FARM DESCRIBED AS “PRETTY” BY MAN', 'A shearer passing the farm on Friday said that it looked pretty. He was asked to repeat it and he did. He has not said it about anything since his wedding.'],
    ['IT’S GONE ALL NICE', `${cap(num(stars(s)))} stars, that place. You’d wipe your feet before you went in, and it’s a paddock.`],
    'A painter on the forty-first floor has given up on the harbour and asked for a train ticket to a farm.');

  // The Galah's kitchen. Dishes that have been worked out get their reviews printed.
  const known = MEALS.filter((m) => T.meals && T.meals[m.id]);
  if (known.length) {
    const m = known[dayOf(t) % known.length];
    const times = T.meals[m.id];
    add(true,
      [`ON THE MENU: ${up(m.name)}`, `The Galah is known for its ${m.name}, which has been made ${times === 1 ? 'once' : times === 2 ? 'twice' : `${num(times)} times`}. One diner wrote: ${m.review || '“I would eat it again.”'} The plate came back clean, and has been described as dishwashing by other means.`],
      [`BAZZA EATS OUT: ${up(m.name)}`, `${m.text || 'It’s hot and it’s on a plate.'} BAZZA-9 hasn’t got a mouth, but watched eleven people eat it and would give it four spoons out of a possible five. The fifth spoon’s missing.`],
      `The chef has asked the Concierge to find out how one makes a dish called ${m.name}. We’ve been sent a list of three things and a warning.`);
  }
  add(known.length >= 4 && known.length < MEALS.length,
    ['MENU TURNS OVER', `The Galah’s kitchen has ${num(known.length)} dishes of its own now. Dot has had to buy a second piece of chalk. It is thought that there are more to be found by anybody with three crops and an open mind.`],
    null);
  add(!!(T.meals && T.meals.surprise),
    null, ['PADDOCK SURPRISE LIVES UP TO NAME', 'We had it. We were surprised. We’re not allowed to say which way.']);
  add(T.menu && T.menu.length > 0,
    null, T.menu && T.menu[0] ? ['LUNCH RUSH', `It’s ${T.menu[0].name} at the Galah and there’s a plate with your name on it. It’s a clean plate. Trevor’s name was on it before.`] : null);

  // The bench and the forest.
  const found = Object.keys(T.found || {}).filter((id) => CROPS[id]);
  add(found.length >= 3,
    ['SPECIES ADDED AT KITCHEN TABLE', `The farm has bred ${num(found.length)} plants that the world didn’t have before. ${cap(list(found.slice(0, 3).map(low)))} are among them. The botanical gardens have written, asking us to slow down.`],
    ['NATURE ASKED TO KEEP UP', `${cap(num(found.length))} new plants out of one shed. The seed catalogue’s had to go to a second page, and there’s a drawing on it of Pru winking.`]);
  const strains = Object.keys(T.strains || {}).filter((id) => CROPS[id]);
  if (strains.length) {
    const id = strains[dayOf(t) % strains.length];
    add(true, [`${up(good(id).name)} “BETTER THAN IT WAS”`, `Work at the splicing bench has improved the farm’s ${low(id)}. Your correspondent held the old one up beside the new one. The old one took it well.`]);
  }
  const F = (T.forest || []).length;
  add(F >= 5,
    ['FOREST ALTERS SKYLINE', `There are ${num(F)} giants standing east of the farm, where the map says “nil”. Birds have come that nobody here has names for. They have been given some to be going on with.`],
    [`${up(num(F))} GIANTS AND A GATE`, 'It’s a forest. In the desert. You can get lost in it now. Trevor did, and he came out with a pear and a new outlook.'],
    'A guest back from the interior speaks of walking under a forest that was lit from within. She has not stopped talking quietly since.');

  // Study.
  const S2 = s.study || {};
  add(S2.right >= 10,
    ['LIGHT ON LATE AT KITCHEN TABLE', `There have been ${num(S2.right)} right answers given at the farm’s kitchen table. It’s economics, mostly. The kelpie sits in, and is believed to be ahead on opportunity cost.`],
    ['BOOKS CRACKED', `${num(S2.right)} right answers! She knows what a bond is. She explained it to the bar. Half the bar now knows what a bond is, and the other half has bought one.`]);
  add(S2.focusMin >= 60,
    ['SILENCE KEPT ON PURPOSE', 'The farmer beside Mabel has been sitting still and concentrating, for whole stretches at a time. Passers-by took their boots off to go past the window. The clock was asked to do what it could.']);
  return { courier: c, shout: sh, hours: h };
}

// Settle on a wording for each story, oldest first: each kind takes its wordings in turn, and one that
// has already run in the past week is left out, so the back issues never carry the same article twice.
function worded(stories) {
  const turn = {}; const ran = {};
  return stories.map((x) => {
    const out = { day: x.day };
    for (const paper of ['courier', 'shout', 'hours']) {
      if (!x[paper]) continue;
      const key = `${paper}/${x.kind}`;
      const w = (turn[key] || 0) % x[paper].length;
      if (x.day - (ran[`${key}/${w}`] ?? -99) < 7) continue;
      out[paper] = x[paper][w];
      ran[`${key}/${w}`] = x.day;
      turn[key] = w + 1;
    }
    return out;
  });
}

// Everything the papers can say about this farm. Never throws at a save that is missing something:
// a paper with no farm news is better than no paper.
// ---- The week's goings-on: who's in town, what the sky did, and how the Show went ----
function weekStories(s, t) {
  const out = [];
  const W = Math.floor((t - EPOCH) / (7 * DAY));
  for (let w = W - 2; w <= W; w++) {
    const at = EPOCH + (w * 7 + 1.4) * DAY; // Tuesday, once everybody's had a look
    if (at <= t && begun(s, at)) { const id = guestOf(w); out.push({ day: dayOf(at), kind: `guest-${id}`, courier: [GUESTS[id].courier], shout: [GUESTS[id].shout] }); }
    const o = oddOf(w);
    if (o.from <= t && begun(s, o.from)) out.push({ day: dayOf(o.from), kind: `odd-${o.id}`, courier: [ODD[o.id].courier], shout: [ODD[o.id].shout] });
  }
  for (const r of s.town.wk.results) {
    const [c, e] = Object.entries(r.classes).sort((a, b) => a[1].place - b[1].place)[0] || [];
    if (!e || !CLASSES[c] || !CROPS[e.crop]) continue;
    const N = CROPS[e.crop].name; const n = N.toLowerCase(); const C = CLASSES[c].name;
    const show = `${['Spring', 'Summer', 'Autumn', 'Winter'][seasonOfShow(r.k)]} Show`;
    out.push({ day: dayOf(r.at), kind: 'show',
      courier: [e.place === 0 ? [`${up(n)} TAKES BLUE AT ${up(show)}`, `The farm’s ${n} has won ${C} at the ${show}. The judge wrote: “${CLASSES[c].win}” The losing entries shook hands, where they had them.`]
        : [`${up(show)} JUDGED; NOBODY BITTEN`, `The farm’s ${n} was among the placings in ${C} at the ${show}. The judge wrote: “${e.place < 3 ? CLASSES[c].place : CLASSES[c].also}” Your correspondent entered a paragraph and was told that it wasn’t a vegetable.`]],
      shout: [e.place === 0 ? [`${up(N)} WINS! TOWN UNBEARABLE!`, `BLUE ROSETTE! ${C}! We’re not going to go on about it. We ARE going to go on about it. It’s pinned up over the bar and you’ve got to salute it.`]
        : [`${up(N)} WAS ROBBED`, `${C}. We had it! Ask anyone! The judge had a cold! Anyway it was a lovely day, there was cake, and that ${n} held its head up the whole way home.`]] });
  }
  return out;
}
export function farmNews(s, t) {
  try {
    if (!s || !s.town || !s.econ || !Array.isArray(s.fields)) return { dated: [], standing: { courier: [], shout: [], hours: [] } };
    const dated = [
      ...Object.entries(s.town.built).map(([id, when]) => builtStory(id, when)),
      ...Object.entries(s.town.found).map(([id, when]) => bredStory(id, when)),
      ...s.town.forest.flatMap((g) => giantStories(g, t)),
      ...ledgerStories(s.econ),
      ...areaStories(s),
      ...weekStories(s, t),
    ].filter(Boolean).sort((a, b) => a.day - b.day);
    return { dated: worded(dated), standing: standing(s, t) };
  } catch (e) {
    return { dated: [], standing: { courier: [], shout: [], hours: [] } };
  }
}

// The farm stories one paper runs on one day: what happened that day, and in today's edition a couple
// about the farm as it stands, taken in turn so they change from day to day.
export function farmStories(news, which, day, latest, { dated = 3, now = 2 } = {}) {
  if (!news) return [];
  const out = news.dated.filter((x) => x.day === day && x[which]).slice(0, dated).map((x) => x[which]);
  const pool = news.standing[which] || [];
  if (latest) for (let k = 0; k < Math.min(now, pool.length); k++) out.push(pool[(day * now + k) % pool.length]);
  return out;
}
