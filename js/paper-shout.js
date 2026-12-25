// The Spinifex Shout: the loudest paper in the outback.
// A photocopied tabloid stapled together at the Galah Roadhouse by BAZZA-9, who used to be the
// drive-thru speaker and was made editor because nobody could turn it down. Shouty, cheerful,
// relentlessly local news from a sleepy country town, with Will's satirical ads and
// a True Crime page built round the original noir plates from his Art Deco studies.
import { ADS } from './world/posters.js';
import { DAY, seeded, rotate, deal, esc, imgSrc } from './paper-util.js';
import { farmStories } from './paper-farm.js';
import { MORE_LEADS, MORE_SHORTS, MORE_ROADS, MORE_TIPS, MORE_STARS, MORE_CLASSIFIEDS, MORE_FOOTY } from './more-shout.js';

const LEADS = [
  { head: 'SHIRE VOTES 1–0 TO SEAL THE ROAD', kicker: 'DEMOCRACY WINS, BARELY', body: 'The shire met in the roadhouse car park on Tuesday, the pub being booked for bingo. The motion to seal the road passed one vote to nil, the other four councillors having gone in for a pie. Works will start as soon as the shire finds some bitumen, a truck, a driver who knows how, and the road, which was last seen heading west.' },
  { head: 'ROAD TRAIN STILL GOING PAST', kicker: 'FIFTY-TWO TRAILERS, ZERO EXPLANATIONS', body: 'A road train with fifty-two trailers started going past the Galah at 4 a.m. and is going past it now. Merv has been waiting to cross since breakfast and has been sent over a sandwich, by thrower. Nobody knows what’s in it. Nobody is game to ask. The driver lifted two fingers off the wheel in greeting, so things can’t be all bad.' },
  { head: 'NEAREST TRAFFIC LIGHT NOW 640 KM AWAY', kicker: 'UP FROM 600. THEY MOVED IT', body: 'Shout surveyors confirm the nearest traffic light has been relocated to a town that wanted it more. Locals say they never used it but it was nice knowing it was there. The shire has offered to put one up at the crossroads. A show of hands was taken. The hands were all put up at once, nobody gave way, and it was agreed we are not ready.' },
  { head: 'SERVO RUNS OUT OF NOTHING', kicker: 'SHELVES EMPTIER THAN EVER', body: 'The Galah Roadhouse has run out of nothing for the first time since it opened. “We had heaps of nothing,” said the cash register. “Pallets of it. Then a bloke came through in a Kingswood and took the lot.” Fresh stocks of nothing are expected by Friday, when there will be even more of it than usual.' },
  { head: 'THE BIG NOTHING OPENS TO TOURISTS', kicker: 'SHIRE UNVEILS ITS OWN BIG THING', body: 'Feeling left out by the Big Banana, the Big Prawn and the Big Merino, the shire has unveiled its own Big Thing on the highway: a large empty space, roughly the size of a town, with a sign on it saying THE BIG NOTHING. Visitors are invited to pose in front of it, or beside it, or inside it, it’s all much the same.' },
  { head: 'LETTER ARRIVES ELEVEN YEARS LATE', kicker: 'IT WAS A BILL', body: 'The mail plane dropped off an envelope on Monday postmarked eleven years ago and addressed to “The Occupier, Middle Of Nowhere, NT/SA/QLD (whichever)”. It is a final notice from Bellwether Power. BAZZA-9 has written back to say the district now makes its own out of a drum called Mabel, and has enclosed eleven years of being ignored.' },
  { head: 'PUB REOPENS AFTER FLOOD, DROUGHT AND QUIZ NIGHT', kicker: 'QUIZ NIGHT DID THE DAMAGE', body: 'The Tankstand Hotel has thrown open its doors, both of which were found. The front bar is open, the back bar is a creek, and the beer garden is the actual garden. The dispute over question fourteen has been settled out of court. Counter meals are back on Thursdays: there is one meal and it is a counter.' },
  { head: 'CREEK FLOWS FOR TWENTY MINUTES', kicker: 'LOCALS RUSH TO SEE IT, ARE LATE', body: 'The dry creek ran with real water on Wednesday afternoon for about twenty minutes after a storm somewhere up north. By the time the town got there with chairs it had soaked back into the sand, leaving a smell like a wet dog and a frog looking pleased with itself. The town stayed anyway, since the chairs were out. The Shout has named the frog Lucky.' },
  { head: 'STATE BORDER MOVES 300 M IN THE NIGHT', kicker: 'NOBODY CHASES IT', body: 'The border between two states, previously a line of white posts, has been found 300 m further east after a willy-willy came through. Residents on the strip are now in a different state, which they say feels exactly the same but half an hour later. Bellwether Holdings is billing them in both.' },
  { head: 'WILLY-WILLY OF THE YEAR CROWNED', kicker: 'TOOK THE WASHING, GAVE BACK A HAT', body: 'Judges have named Tuesday’s willy-willy the best of the season for height, style and nerve. It crossed the paddock in under a minute, lifted a full line of washing into the sky and returned, later, a single hat nobody owns. The hat is now on the fence post and has been given the name Kevin. Kev from town has asked for a different name for the hat.' },
  { head: 'FLYING DOCTOR DIPS A WING', kicker: 'ALL CLEAR, OFFICIALLY', body: 'The flying doctor’s plane passed over on Thursday and dipped a wing, which the Shout is choosing to interpret as a clean bill of health for the whole district. The doctor has since rung to say it was a gust, and that Merv still needs to come in about the knee. Residents are advised to drink water, wear a hat, and wave at planes, in that order.' },
  { head: 'POPULATION SIGN REPAINTED: 41', kicker: 'DOG OBJECTS', body: 'The sign at the edge of town has been repainted to show the current population, which is forty-one. The kelpie sat in front of it for the rest of the day in silent protest. A second sign has been added underneath: “+ DOG”. The kelpie has accepted this. The galahs have asked for a meeting.' },
  { head: 'MABEL OUTPERFORMS SUN', kicker: 'SUN KNOCKS OFF AT SIX; MABEL DOESN’T', body: 'It’s official. In a head-to-head trial behind the clothesline, our Mabel beat the actual sun on hours worked, reliability and not giving you a burnt neck. The sun got the points for sunsets. “It’s had a longer run-up,” said one of the locals who built her, wiping his hands on a tea towel that lit up. The sun could not be reached. Well, it could, but not by us.' },
  { head: 'CRICKET IN THE CREEK BED CALLED OFF FOR RAIN', kicker: 'FIRST TIME SINCE FEDERATION', body: 'Sunday’s match in the dry creek bed (Shed XI v. Tank Stand XI, both teams one duck short) was abandoned after a light shower, the first rain to stop play here since 1901. Fans rushed onto the pitch, which was the creek, which was briefly wet. Shed XI were 4 for not much.' },
];

const SHORTS = [
  ['GOANNA STEALS SANGER', 'A large goanna took a ham sandwich off the verandah table and ran off up the tank stand. The sanger has not been recovered. The goanna has not been charged. Some things are just nature.'],
  ['ROO ON ROAD', 'There was a roo on the road. Then there wasn’t. Motorists are reminded the roo is always somewhere.'],
  ['BULL DUST REPORTED', 'Bull dust on the track to the bore is now knee deep. One thong lost. Search called off for tea.'],
  ['FLIES: HEAPS', 'Flies are reported at Heaps, up from Lots last week. The Australian salute is advised.'],
  ['NEW POTHOLE NAMED', 'The new pothole on the highway has been named Gary. Gary is about the size of a family car and growing. Please do not feed Gary.'],
  ['TOILET ROLL DELIVERED', 'Twelve cartons arrived at the roadhouse instead of twelve rolls. Dot is not sending them back. Prices have been described as “soft”.'],
  ['STARS COUNTED', 'BAZZA-9 counted every star visible from the car park. Total: lots. Recount scheduled for tonight.'],
  ['UTE STILL UP ON BLOCKS', 'The ute on blocks behind the pub remains on blocks, now in its fourteenth year. It is in better nick than the blocks.'],
  ['HEAT: ON', 'It was hot today. It will be hot tomorrow. The Shout will let you know if it stops.'],
  ['SNAKE IN DUNNY: FALSE ALARM', 'It was a hose. The hose has been spoken to.'],
  ['EMU RACE RESULT', 'Emu beat ute over 400 m on the airstrip. Ute did not start. Emu did not stop. Result stands.'],
  ['DINGO SPOTTED WITH ESKY', 'A dingo was seen walking off into the scrub carrying an esky by the handle. Barra-Box has been informed and is “working on it”.'],
  ['THONGS ON THE WIRE', 'Somebody has hung a pair of thongs on the telegraph wire. Everybody knows who. Nobody is saying. It’s a classic for a reason.'],
  ['FENCE WINS', 'The cocky’s gate beat the farmer in straight sets on Thursday. The gate remains shut, the farmer climbed over.'],
  ['MILK OFF', 'The milk is off. It was always going to be off. That’s what milk does.'],
  ['WATER TANK DINGED', 'A hailstone the size of a passionfruit dinged the tank. The tank says it’s fine. Tanks always say that.'],
  ['CATTLE GRID REPORTS NO CATTLE', 'The cattle grid on the boundary has let through zero cattle for the 3,000th day running. Good work, grid. That’s the whole job.'],
  ['BAIT SHOP OPEN', 'The bait shop at the dam is open, the dam is not. Worms available, fish on order.'],
  ['TRUCKIE SIGHTING', 'A truckie pulled in at 3 a.m., bought a pie and a strawberry milk, said “ta”, and drove off. It has been voted Conversation of the Month.'],
  ['MOTEL ROOM 4 AVAILABLE', 'Room 4 at the Rest-a-While Motor Inn is available, as are rooms 1 to 3 and 5 to 20. The air con works if you hit it.'],
  ['WIND FARM SULKING', 'The wind farm on the ridge has nineteen turbines, one of them lying down. It says it’s tired. The Shout reckons it’s jealous of Mabel.'],
  ['SCHOOL OF THE AIR: FULL HOUSE', 'School of the Air reports full attendance: eleven kids and a lamb. The lamb is ahead in maths. Homework: go outside.'],
  ['BUSH TELEGRAPH DOWN', 'The bush telegraph is down. Please pass this message on.'],
  ['SHEEP COUNTED, BAZZA ASLEEP', 'BAZZA-9 counted sheep for the shire stock return and dropped off at fourteen. The shire has written down fourteen.'],
  ['PUMPKIN PARKED IN LOADING ZONE', 'A pumpkin from out Mabel’s way has been left in the loading zone at the Galah. No ticket was issued, as nobody could find a windscreen.'],
  ['MAN READS BY BEETROOT', 'A local has finished a whole novel by the light of one sparkbeet. He then ate the lamp. Three stars for the book, four for the lamp.'],
];

const ROADS = [
  ['Stuart Hwy', 'Open, technically'], ['Back road to the bore', 'Sand, more sand'], ['Oodnadatta Track', 'Corrugations you can hear'],
  ['Shortcut', 'Not a shortcut'], ['Road to the coast', 'Long, then sea'], ['Our driveway', '38 km, one gate'],
  ['Birdsville Track', 'Dusty, cheerful'], ['The highway', 'Gary (see Shorts)'],
];

const TIPS = [
  'If you can see the roadhouse, you are 40 km from the roadhouse. Bring water.',
  'Shake your boots before you put them on. Shake them again. Then ask them.',
  'A wet towel on your head is a hat. A wet hat on your head is a better hat.',
  'Never trust a creek crossing you didn’t see dry yesterday.',
  'If the dog won’t go in the shed, you don’t go in the shed.',
  'Every gate is left as you found it. This includes the ones with no fence.',
  'When lost, follow the fence. When the fence ends, follow your nose. When your nose ends, sit down.',
  'Fly-veil, sunnies, zinc. In that order. Then the hat.',
];

const STARS = [
  ['ARIES', 'Something will happen. Not much, but something.'], ['TAURUS', 'Your lucky number is the distance to town.'],
  ['GEMINI', 'Two of you turn up to things. Only one of you brings a plate.'], ['CANCER', 'Avoid the shed after dark. They’re at it again.'],
  ['LEO', 'Big week for you and the sun. Mainly the sun.'], ['VIRGO', 'Tidy the ute. You won’t, but think about it.'],
  ['LIBRA', 'Balance is key. Lean on the fence post.'], ['SCORPIO', 'A scorpion is in your boot. This one is literal.'],
  ['SAGITTARIUS', 'Travel is favoured. To the dunny and back.'], ['CAPRICORN', 'Work hard. Then sit in the shade. Repeat.'],
  ['AQUARIUS', 'Water is in your future. Possibly from the tank.'], ['PISCES', 'Fish are in your future. Possibly from Barra-Box.'],
];

const CLASSIFIEDS = [
  ['LOST DOG', 'Red kelpie, answers to nothing, comes back for tea. NOT lost, just making a point.'],
  ['FOR SALE', 'Sofa, outdoor (was indoor). Some lizards included.'],
  ['FOR SALE', 'Ute. Goes. Sometimes. $50 or a carton.'],
  ['WANTED', 'Rain. Any amount. Will collect.'],
  ['SWAP', 'One (1) goat for anything. Was going to be a generator but we’ve got Mabel now. Goat still available.'],
  ['JOB', 'Kitchenhand at the Galah. Must be able to cook and to agree with Dot. In an emergency, agree with Dot.'],
  ['SERVICES', 'Windmills fixed. Windmills unfixed. Windmills talked to.'],
  ['FREE', 'Sand. Heaps. Come and get it. Bring a truck. Bring forty trucks.'],
  ['DUNNY OF THE WEEK', 'The long-drop at the 400 km peg: brilliant views, door optional, resident huntsman (Keith).'],
  ['MEETING', 'Progress Association, Friday, under the tree. Bring your own progress.'],
  ['TUITION', 'Learn fusion at home. Six easy lessons. Shed not supplied. Neighbours should be told.'],
];

const FOOTY = [
  'Shed 4.2 (26) d. Tank Stand 3.1 (19). Best on ground: the ducks, for effort.',
  'Roadhouse 0.0 (0) drew with Bore 0.0 (0). Both sides were at the other ground.',
  'Kelpie 11.6 (72) d. Willy-Willy 9.9 (63). Controversial: the willy-willy took the ball home.',
  'Mabel 2.12 (24) d. Dust Storm 1.3 (9). A grinding win in the conditions.',
];

// The True Crime page: noir plates, retold for the bush.
const CRIME = [
  { file: 'art/paper/noir-low-water.jpg', head: 'MYSTERY CAR FOUND UNDER JETTY', cap: 'A woman in a good hat finds a car under a city jetty. Car not hers. Jetty not hers. Water, according to Bellwether Water, definitely not hers. The Shout’s crime desk (a biscuit tin) is on the case.' },
  { file: 'art/paper/noir-the-head-of-the-table.jpg', head: 'BOARDROOM STOUSH: KEYS HANDED OVER', cap: 'Old bloke slides the keys to the family firm across the table. The family firm is now a sandwich board and a dog. Sources say the woman in the hat “saw it coming”.' },
  { file: 'art/paper/noir-the-second-key.jpg', head: 'WHO HAS THE SECOND KEY?', cap: 'Wharfies line up for answers. Answers “in the post”. Post comes Thursdays. The second key is believed to be in a drawer, which is where keys go to think about what they’ve done.' },
  { file: 'art/paper/noir-what-the-harbour-gave-back.jpg', head: 'HARBOUR COUGHS UP VINTAGE MOTOR', cap: 'Cranes lift a dripping sedan out of the harbour. Owner sought. Owner may also be in the harbour. Woman in hat holding matches “not available for comment”, which is exactly what you’d say.' },
];

const SERVO = [['ULP', 'Ask Dot'], ['DIESEL', 'Ask Mabel'], ['PIE', '$4'], ['MYSTERY PIE', '$4 (30% less)'], ['ICE', 'Was water'], ['STRAWB MILK', '$2.50']];

function edition(day, latest, news) {
  const R = seeded(day * 3 + 101);
  const date = new Date(day * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const lead = deal([...LEADS, ...MORE_LEADS], day, 1, 11)[0];
  const shorts = deal([...SHORTS, ...MORE_SHORTS], day, 6, 12);
  const adA = rotate(ADS, day, 1, 3);
  const adB = rotate(ADS, day, 6, 3);
  const crime = rotate(CRIME, day);
  const roads = deal([...ROADS, ...MORE_ROADS], day, 4, 13);
  const tip = deal([...TIPS, ...MORE_TIPS], day, 1, 14)[0];
  const stars = [0, 1, 2].map((k) => { const at = (((day * 3 + k) % 36) + 36) % 36; return [STARS, ...MORE_STARS][Math.floor(at / 12)][at % 12]; }); // three signs a day, all twelve every four days;
  const cls = deal([...CLASSIFIEDS, ...MORE_CLASSIFIEDS], day, 4, 15);
  const footy = deal([...FOOTY, ...MORE_FOOTY], day, 1, 16)[0];
  const farm = farmStories(news, 'shout', day, latest);
  const temp = 38 + Math.floor(R() * 9);
  const tilt = (k) => ((R() - 0.5) * (k || 2.4)).toFixed(2);
  return `<section class="sh-ed">
    <div class="sh-bar"><span>${esc(dateStr)}</span><span>ISSUE ${day - 20300}</span><span>${latest ? 'TODAY' : 'OLD NEWS'}</span><span>TOP ${temp}°</span></div>
    <article class="sh-lead">
      <div class="sh-kicker">${esc(lead.kicker)}</div>
      <h2>${esc(lead.head)}</h2>
      <p class="sh-by">by BAZZA-9, Editor, Chief Reporter, Paperboy</p>
      <p>${esc(lead.body)}</p>
    </article>
    ${farm.length ? `<aside class="sh-box sh-farm"><h4>MEANWHILE, AT THE FARM</h4>${farm.map(([h, b]) => `<article class="sh-short"><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`).join('')}</aside>` : ''}
    <div class="sh-grid">
      <figure class="sh-ad" style="--tilt:${tilt()}deg"><img src="${imgSrc(adA.file)}" alt="${esc(adA.name)} advertisement" loading="lazy"><figcaption>${esc(adA.line)}</figcaption></figure>
      <div class="sh-col">
        ${shorts.slice(0, 3).map(([h, b]) => `<article class="sh-short"><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`).join('')}
        <aside class="sh-box"><h4>ROAD REPORT</h4>${roads.map(([r, s]) => `<div class="sh-row"><span>${esc(r)}</span><b>${esc(s)}</b></div>`).join('')}</aside>
      </div>
    </div>
    <article class="sh-crime">
      <div class="sh-crimebar">TRUE CRIME · TRUE-ISH</div>
      <figure style="--tilt:${tilt(1.6)}deg"><img src="${imgSrc(crime.file)}" alt="${esc(crime.head)}" loading="lazy"></figure>
      <h3>${esc(crime.head)}</h3>
      <p>${esc(crime.cap)}</p>
    </article>
    <div class="sh-grid sh-grid-b">
      <div class="sh-col">
        ${shorts.slice(3).map(([h, b]) => `<article class="sh-short"><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`).join('')}
        <aside class="sh-box sh-servo"><h4>SERVO BOARD</h4>${SERVO.map(([k, v]) => `<div class="sh-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</aside>
      </div>
      <figure class="sh-ad" style="--tilt:${tilt()}deg"><img src="${imgSrc(adB.file)}" alt="${esc(adB.name)} advertisement" loading="lazy"><figcaption>${esc(adB.line)}</figcaption></figure>
    </div>
    <div class="sh-foot">
      <aside class="sh-tip"><h4>BAZZA’S BUSH TIP</h4><p>${esc(tip)}</p></aside>
      <aside class="sh-box"><h4>STARS</h4>${stars.map(([s, t]) => `<p><b>${esc(s)}:</b> ${esc(t)}</p>`).join('')}</aside>
      <aside class="sh-box"><h4>FOOTY</h4><p>${esc(footy)}</p></aside>
      <aside class="sh-box sh-cls"><h4>CLASSIFIEDS</h4>${cls.map(([h, b]) => `<p><b>${esc(h)}.</b> ${esc(b)}</p>`).join('')}</aside>
    </div>
  </section>`;
}

export function renderShout({ now = Date.now(), farm } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, k === 0, farm && farm.news));
  return `<div class="sh">
    <header class="sh-mast">
      <div class="sh-ears"><span>FREE!!</span><span>NO REFUNDS</span></div>
      <h1>THE SPINIFEX <em>SHOUT!</em></h1>
      <div class="sh-motto">THE OUTBACK’S LOUDEST PAPER · HEARD 900 KM AWAY · PRINTED ON THE ROADHOUSE PHOTOCOPIER</div>
    </header>
    ${eds.join('<div class="sh-staple"></div>')}
    <footer class="sh-end">The Shout is put together every morning by BAZZA-9, who was the drive-thru speaker at the Galah Roadhouse until people started driving through just for the news. Got a story? Yell it at the car park. BAZZA-9 is listening. BAZZA-9 is always listening. In a nice way.</footer>
  </div>`;
}
