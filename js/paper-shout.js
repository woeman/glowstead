// The Spinifex Shout: the loudest paper in the outback, and the only one for 900 km.
// A photocopied tabloid stapled together at the Galah Roadhouse by BAZZA-9, who used to be the
// drive-thru speaker and was promoted to editor when everyone else left. Shouty, cheerful,
// relentlessly local news from the middle of absolutely nowhere, with Will's wasteland ads and
// a True Crime page built round the original noir plates from his Art Deco studies.
import { ADS } from './world/posters.js';
import { DAY, seeded, pickN, rotate, esc, imgSrc } from './paper-util.js';

const LEADS = [
  { head: 'SHIRE VOTES 1–0 TO SEAL THE ROAD', kicker: 'DEMOCRACY WINS, BARELY', body: 'The Shire of Nowhere Much held its monthly meeting in the roadhouse dunny on Tuesday. The motion to seal the road passed one vote to nil, the councillor voting with himself after a long and honest debate. Works will start as soon as the shire finds some bitumen, a truck, a driver who knows how, and the road, which was last seen heading west.' },
  { head: 'ROAD TRAIN STILL GOING', kicker: 'FIFTY-TWO TRAILERS, ZERO EXPLANATIONS', body: 'A road train with fifty-two trailers rumbled past the homestead at 4 a.m. heading north at a steady 60. Witnesses (one) say it is the same road train that came through in 2019. Nobody knows what’s in it. Nobody is game to ask. The driver lifted two fingers off the wheel in greeting, so things can’t be all bad.' },
  { head: 'NEAREST NEIGHBOUR NOW 640 KM AWAY', kicker: 'UP FROM 600. HE MOVED', body: 'Shout surveyors confirm the nearest neighbour has relocated, possibly by accident. Locals said they hadn’t seen him in years anyway, but it was nice knowing he was out there, like a light left on in the next room. If you are the neighbour: you left your esky.' },
  { head: 'SERVO RUNS OUT OF NOTHING', kicker: 'SHELVES EMPTIER THAN EVER', body: 'The Galah Roadhouse has run out of nothing for the first time since it opened. “We had heaps of nothing,” said the cash register. “Pallets of it. Then a bloke came through in a Kingswood and took the lot.” Fresh stocks of nothing are expected by Friday, when there will be even more of it than usual.' },
  { head: 'THE BIG NOTHING OPENS TO TOURISTS', kicker: 'SHIRE UNVEILS ITS OWN BIG THING', body: 'Feeling left out by the Big Banana, the Big Prawn and the Big Merino, the shire has unveiled its own Big Thing on the highway: a large empty space, roughly the size of a town, with a sign on it saying THE BIG NOTHING. Visitors are invited to pose in front of it, or beside it, or inside it, it’s all much the same.' },
  { head: 'MAIL ARRIVES ELEVEN YEARS LATE', kicker: 'IT WAS A BILL', body: 'The mail plane dropped a single envelope on the airstrip on Monday. It was postmarked eleven years ago and addressed to “The Occupier, Middle Of Nowhere, NT/SA/QLD (whichever)”. It is a final notice from Bellwether Power. BAZZA-9 has written back to say the account holder is now a reactor called Mabel and they can take it up with her.' },
  { head: 'PUB REOPENS AFTER FLOOD, DROUGHT, FIRE AND FLOOD', kicker: 'MOSTLY ROOF NOW, BUT PROUD', body: 'The Tankstand Hotel has thrown open its doors, both of which were found. The front bar is open, the back bar is a creek, and the beer garden is the actual garden. The beer is warm but sincere. Counter meals are back on Thursdays: there is one meal and it is a counter.' },
  { head: 'CREEK FLOWS FOR TWENTY MINUTES', kicker: 'LOCALS RUSH TO SEE IT, ARE LATE', body: 'The dry creek behind the shed ran with real water on Wednesday afternoon for about twenty minutes after a storm somewhere up north. By the time anyone got there it had soaked back into the sand, leaving a smell like a wet dog and a frog looking pleased with itself. The Shout has named the frog Lucky.' },
  { head: 'STATE BORDER MOVES 300 M IN THE NIGHT', kicker: 'NOBODY CHASES IT', body: 'The border between two states, previously a line of white posts, has been found 300 m further east after a willy-willy came through. Residents on the strip are now in a different state, which they say feels exactly the same. Bellwether Holdings is billing them in both.' },
  { head: 'WILLY-WILLY OF THE YEAR CROWNED', kicker: 'TOOK THE WASHING, GAVE BACK A HAT', body: 'Judges have named Tuesday’s willy-willy the best of the season for height, style and nerve. It crossed the paddock in under a minute, lifted a full line of washing into the sky and returned, later, a single hat nobody owns. The hat is now on the fence post and has been given the name Kevin.' },
  { head: 'FLYING DOCTOR DIPS A WING', kicker: 'ALL CLEAR, PROBABLY', body: 'The flying doctor’s plane passed over very high on Thursday and dipped a wing, which the Shout is choosing to interpret as a clean bill of health for the whole district. Residents are advised to drink water, wear a hat, and wave at planes, in that order.' },
  { head: 'TOWN POPULATION SIGN REPAINTED: 1', kicker: 'DOG OBJECTS', body: 'The sign at the edge of town has been repainted to show the current population, which is one. The kelpie sat in front of it for the rest of the day in silent protest. A second sign has been added underneath: “+ DOG”. The kelpie has accepted this.' },
  { head: 'SATELLITE WAVES BACK', kicker: 'EDITOR “ALMOST SURE”', body: 'At 9.41 p.m. BAZZA-9 waved at a satellite crossing the sky above the roadhouse. At 9.42 p.m. the satellite appeared to blink. Experts (BAZZA-9) say this could be a reflection, a fault, or a satellite being friendly. The Shout has decided it’s the last one and you can’t stop us.' },
  { head: 'CRICKET IN THE CREEK BED CALLED OFF FOR RAIN', kicker: 'FIRST TIME SINCE FEDERATION', body: 'Sunday’s match in the dry creek bed (Shed XI v. Tank Stand XI, both teams one windmill) was abandoned after a light shower, the first rain to stop play here since 1901. Fans rushed onto the pitch, which was the creek, which was briefly wet. Shed XI were 4 for not much.' },
];

const SHORTS = [
  ['GOANNA STEALS SANGER', 'A large goanna took a ham sandwich off the verandah table and ran off up the tank stand. The sanger has not been recovered. The goanna has not been charged. Some things are just nature.'],
  ['ROO ON ROAD', 'There was a roo on the road. Then there wasn’t. Motorists, if any, are reminded the roo is always somewhere.'],
  ['BULL DUST REPORTED', 'Bull dust on the track to the bore is now knee deep. One thong lost. Search called off.'],
  ['FLIES: HEAPS', 'Flies are reported at Heaps, up from Lots last week. The Australian salute is advised.'],
  ['NEW POTHOLE NAMED', 'The new pothole on the highway has been named Gary. Gary is about the size of a family car and growing. Please do not feed Gary.'],
  ['TOILET ROLL DELIVERED', 'Twelve rolls arrived on the mail plane. The roadhouse has declared a public holiday.'],
  ['STARS COUNTED', 'BAZZA-9 counted every star visible from the car park. Total: lots. Recount scheduled for tonight.'],
  ['UTE STILL UP ON BLOCKS', 'The ute on blocks behind the shed remains on blocks, now in its fourteenth year. It is in better nick than the blocks.'],
  ['HEAT: ON', 'It was hot today. It will be hot tomorrow. The Shout will let you know if it stops.'],
  ['SNAKE IN DUNNY: FALSE ALARM', 'It was a hose. The hose has been spoken to.'],
  ['EMU RACE RESULT', 'Emu beat ute over 400 m on the airstrip. Ute did not start. Emu did not stop. Result stands.'],
  ['DINGO SPOTTED WITH ESKY', 'A dingo was seen walking off into the scrub carrying an esky by the handle. Barra-Box has been informed and is “working on it”.'],
  ['THONGS ON THE WIRE', 'Somebody has hung a pair of thongs on the telegraph wire. Nobody knows who. Nobody knows why. It’s a classic for a reason.'],
  ['FENCE WINS', 'The cocky’s gate beat the farmer in straight sets on Thursday. The gate remains shut, the farmer climbed over.'],
  ['MILK OFF', 'The milk is off. It was always going to be off. That’s what milk does.'],
  ['WATER TANK DINGED', 'A hailstone the size of a passionfruit dinged the tank. The tank says it’s fine. Tanks always say that.'],
  ['CATTLE GRID REPORTS NO CATTLE', 'The cattle grid on the boundary has reported zero cattle for the 3,000th day running. Good work, grid.'],
  ['BAIT SHOP OPEN', 'The bait shop at the dam is open, the dam is not. Worms available, fish on order.'],
  ['TRUCKIE SIGHTING', 'A truckie was sighted at the roadhouse at 3 a.m. buying a pie and a strawberry milk. It was like old times. He left a dollar tip and a nod.'],
  ['MOTEL ROOM 4 AVAILABLE', 'Room 4 at the Rest-a-While Motor Inn is available, as are rooms 1 to 3 and 5 to 20. The air con works if you hit it.'],
  ['WIND FARM MISSING TURBINE', 'The wind farm on the ridge has eighteen turbines, down from nineteen. The nineteenth is lying in the paddock looking embarrassed.'],
  ['SCHOOL OF THE AIR: ONE PUPIL', 'School of the Air reports full attendance. The pupil was the reader. Homework: go outside.'],
  ['BUSH TELEGRAPH DOWN', 'The bush telegraph is down. Please pass this message on.'],
  ['SHEEP COUNTED, BAZZA ASLEEP', 'BAZZA-9 counted sheep for the first time last night, there being no sheep. Got to zero and dropped off.'],
];

const ROADS = [
  ['Stuart Hwy', 'Open, technically'], ['Back road to the bore', 'Sand, more sand'], ['Oodnadatta Track', 'Corrugations you can hear'],
  ['Shortcut', 'Not a shortcut'], ['Road to the coast', 'Believed to exist'], ['Our driveway', '38 km, one gate'],
  ['Birdsville Track', 'Dusty, cheerful'], ['The highway', 'Gary (see Shorts)'],
];

const TIPS = [
  'If you can see the roadhouse, you are 40 km from the roadhouse. Bring water.',
  'Shake your boots before you put them on. Shake them again. Then ask them.',
  'A wet towel on your head is a hat. A wet hat on your head is a better hat.',
  'Never trust a creek crossing you didn’t see dry yesterday.',
  'If the dog won’t go in the shed, you don’t go in the shed.',
  'Every gate is left as you found it. This includes gates in the middle of nothing.',
  'When lost, follow the fence. When the fence ends, follow your nose. When your nose ends, sit down.',
  'Fly-veil, sunnies, zinc. In that order. Then the hat.',
];

const STARS = [
  ['ARIES', 'Something will happen. Not much, but something.'], ['TAURUS', 'Your lucky number is the distance to town.'],
  ['GEMINI', 'Two of you would be nice. One of you will have to do.'], ['CANCER', 'Avoid the shed after dark. You know why.'],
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
  ['SWAP', 'One (1) goat for one (1) generator. Goat runs better.'],
  ['JOB', 'Roadhouse cook. Must be able to cook. Applicant need not be human (see editor).'],
  ['SERVICES', 'Windmills fixed. Windmills unfixed. Windmills talked to.'],
  ['FREE', 'Sand. Heaps. Come and get it. Bring a truck. Bring forty trucks.'],
  ['DUNNY OF THE WEEK', 'The long-drop at the 400 km peg: brilliant views, door optional, resident huntsman (Keith).'],
  ['MEETING', 'Progress Association, Friday, under the tree. Bring your own progress.'],
];

const FOOTY = [
  'Shed 4.2 (26) d. Tank Stand 3.1 (19). Best on ground: the windmill, for effort.',
  'Roadhouse 0.0 (0) drew with Bore 0.0 (0). Nobody turned up, which was respectful.',
  'Kelpie 11.6 (72) d. Willy-Willy 9.9 (63). Controversial: the willy-willy took the ball home.',
  'Mabel 2.12 (24) d. Dust Storm 1.3 (9). A grinding win in the conditions.',
];

// The True Crime page: noir plates, retold for the bush.
const CRIME = [
  { file: 'art/paper/noir-low-water.jpg', head: 'MYSTERY CAR FOUND UNDER JETTY', cap: 'A woman in a good hat finds a car under a city jetty. Car not hers. Jetty not hers. Water, according to Bellwether Water, definitely not hers. The Shout’s crime desk (a biscuit tin) is on the case.' },
  { file: 'art/paper/noir-the-head-of-the-table.jpg', head: 'BOARDROOM STOUSH: KEYS HANDED OVER', cap: 'Old bloke slides the keys to the family firm across the table. The family firm is now a sandwich board and a dog. Sources say the woman in the hat “saw it coming”.' },
  { file: 'art/paper/noir-the-second-key.jpg', head: 'WHO HAS THE SECOND KEY?', cap: 'Wharfies line up for answers. Answers “in the post”. Post discontinued. The second key is believed to be in a drawer, which is where keys go to think about what they’ve done.' },
  { file: 'art/paper/noir-what-the-harbour-gave-back.jpg', head: 'HARBOUR COUGHS UP VINTAGE MOTOR', cap: 'Cranes lift a dripping sedan out of the harbour. Owner sought. Owner may also be in the harbour. Woman in hat holding matches “not available for comment”, which is exactly what you’d say.' },
];

const SERVO = [['ULP', '$0.00 (none)'], ['DIESEL', 'Ask Mabel'], ['PIE', '$4'], ['MYSTERY PIE', '$4 (30% less)'], ['ICE', 'Rumoured'], ['STRAWB MILK', '$2.50']];

function edition(day, latest) {
  const R = seeded(day * 3 + 101);
  const date = new Date(day * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const lead = rotate(LEADS, day, 0, 5);
  const shorts = pickN(R, SHORTS, 6);
  const adA = rotate(ADS, day, 1, 3);
  const adB = rotate(ADS, day, 6, 3);
  const crime = rotate(CRIME, day);
  const roads = pickN(R, ROADS, 4);
  const tip = rotate(TIPS, day, 2);
  const stars = pickN(R, STARS, 3);
  const cls = pickN(R, CLASSIFIEDS, 4);
  const footy = rotate(FOOTY, day, 1);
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

export function renderShout({ now = Date.now() } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, k === 0));
  return `<div class="sh">
    <header class="sh-mast">
      <div class="sh-ears"><span>FREE!!</span><span>NO REFUNDS</span></div>
      <h1>THE SPINIFEX <em>SHOUT!</em></h1>
      <div class="sh-motto">THE OUTBACK’S LOUDEST PAPER · ONLY PAPER FOR 900 KM · PRINTED ON THE ROADHOUSE PHOTOCOPIER</div>
    </header>
    ${eds.join('<div class="sh-staple"></div>')}
    <footer class="sh-end">The Shout is put together every morning by BAZZA-9, who was the drive-thru speaker at the Galah Roadhouse until everyone left and somebody had to do the news. Got a story? Yell it at the car park. BAZZA-9 is listening. BAZZA-9 is always listening. In a nice way.</footer>
  </div>`;
}
