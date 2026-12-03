// The Inland Courier: the last newspaper in Australia, written, printed and read by very few.
// Its only correspondent is DISPATCH, an automated journalist who has not been told to stop.
// A new edition comes out every real day; the paper keeps the last week of back issues.
// Every edition is picked from the pools below by the date, so it's the same for everyone that day.
//
// The comic strips retell the gags from Will's "In the Event of Survival" and
// "Commonwealth Funnies" comics in Glowstead's own world (Bellwether Holdings and friends).
// The original pictures carry another game's marks, so they are not shipped; only the jokes are.
import { ADS } from './world/posters.js';

// ---------------- Pools ----------------

// Lead stories: the state of the nation, as far as anyone can tell.
const LEADS = [
  { head: 'CANBERRA STILL THERE, PROBABLY', deck: 'Seat of government unchanged since last confirmed sighting', body: 'Your correspondent can report that the national capital has not been seen to move. Its roundabouts are believed to be circulating. The last known act of Parliament, passed in what the records call "the late afternoon", made the sun an essential service. It has not yet been funded. Questions to the Minister for Questions have gone unanswered, as have questions to the Minister for Answers, who is believed to be the same man in a different hat.' },
  { head: 'THE GREAT DIVIDING RANGE CONTINUES TO DIVIDE', deck: 'Mountains refuse to comment on what, exactly', body: 'Residents of the eastern side, if any, are reminded that the western side is still there and would like its rain back. Talks between the two sides have been described as "geological". A spokesman for the range, a large boulder near Tenterfield, has been sitting on the matter for nine thousand years.' },
  { head: 'SYDNEY REPORTED WET, STILL', deck: 'Harbour now extends to Parramatta, Penrith, possibly the Blue Mountains', body: 'Property values are said to be holding, chiefly above the waterline. The Opera House has been reclassified as a lighthouse, then a reef, and is now listed as "a concern". Bellwether Realty advises that every home in Greater Sydney now has water views, from the inside.' },
  { head: 'NATIONAL CENSUS COMPLETE: ONE', deck: 'Count down slightly on previous estimate', body: 'The Australian Bureau of Statistics, now a filing cabinet at Woomera, reports a resident population of one (1), plus a dog, who refused to fill in the form. The figure is subject to a margin of error of plus or minus everyone. Your correspondent thanks the reader for being counted. The reader was the count.' },
  { head: 'MELBOURNE EXPERIENCES FOUR SEASONS IN ONE DAY, AS USUAL', deck: 'Fifth season, "fallout", now also observed before lunch', body: 'Commuters, had there been any, would have needed a coat, a hat, a lead apron and a light cardigan. The trams are said to be running, on the principle that nobody has told them otherwise. Coffee remains excellent and lukewarm, and nobody remembers who made it.' },
  { head: 'THE NULLARBOR REMAINS ADEQUATELY FLAT', deck: 'Survey finds no new trees, one new tree, then none', body: 'A surveying drone sent to check the plain for features returned three weeks later with a single photograph of the horizon and the word "confirmed". The Eyre Highway is open, although it no longer goes anywhere it did before. Motorists are reminded the next servo is 1,200 km away and may be a mirage. Bring water. Bring the mirage water too.' },
  { head: 'BELLWETHER HOLDINGS APOLOGISES FOR THE INCONVENIENCE', deck: 'Company regrets "temporary service interruption" to civilisation', body: 'In a statement printed on the back of a sugar packet, Bellwether Holdings ("Leading the flock since 1953") said the end of the world was a scheduled outage and that normal service would resume "shortly". Customers were thanked for their patience, and their patience was billed. The company reminds residents that their contracts remain binding, and so, legally, do they.' },
  { head: 'THE SUN RISES IN THE EAST FOR 1,000TH CONSECUTIVE DAY', deck: 'Correspondent continues to find this reassuring', body: 'At 5.58 a.m. the sun came up over the ranges, as it has been doing, without complaint or a union. Your correspondent watched the whole thing and can confirm it was very good. Tomorrow the sun is expected to do it again. Your correspondent will be there. Your correspondent is always there.' },
  { head: 'PERTH CONTINUES TO EXIST, IN ITS WAY', deck: 'Western capital sends a postcard, three years late', body: 'A postcard arrived today postmarked Perth. It shows a beach and says "Wish you were here". It is not addressed to anyone. Your correspondent has decided it was addressed to us, and wishes to reply: we wish we were there too, but we are here, which is also somewhere.' },
  { head: 'UPPER HOUSE PASSES MOTION ON THE CHOOKS', deck: 'Chooks did not attend', body: 'In a sitting that lasted forty seconds and was attended by a recording, the Legislative Council passed a motion recognising chooks as the true custodians of the backyard. The chooks have not responded. They have been seen walking away from the matter in a determined fashion, which is how chooks do politics.' },
  { head: 'THE BIG BANANA HAS NOT BEEN EATEN', deck: 'Regional landmark survives, against expectations of the hungry', body: 'Reports from Coffs Harbour confirm that the Big Banana stands, yellow and unbothered. The Big Prawn, the Big Pineapple and the Big Merino were unavailable for comment. Your correspondent is assembling a register of the Big Things and asks the reader to report any sightings, particularly of the Big Lobster, which has not been seen since the incident.' },
  { head: 'THE GREAT ARTESIAN BASIN IS GENEROUS AGAIN', deck: 'Bores near the farm run clear and slightly warm', body: 'Deep under the red country the old water moves, very slowly, like a thought that takes a million years to have. Your correspondent cannot see it but believes in it. Bellwether Water would like to remind you it owns it. The water would like to remind Bellwether it was here first.' },
];

// Small items: the paper's real business, which is almost nothing.
const SMALLS = [
  ['LOCAL CROW HAS OPINION', 'A crow on the windmill gave its views for twenty minutes this morning. They were mostly about the windmill.'],
  ['WIND CHANGES DIRECTION', 'At 2.14 p.m. the wind, which had been coming from the north, came from the west instead. No reason was given.'],
  ['TIN CAN FOUND', 'A tin can was found near the old road. It was empty. It had always been empty. Your correspondent has nonetheless kept it.'],
  ['KETTLE BOILS', 'The kettle at the homestead boiled at 7.02 a.m. Witnesses described the whistle as "on time" and "a relief".'],
  ['DOG BARKS AT NOTHING', 'The kelpie barked for four minutes at a point in the middle distance. Your correspondent has examined the point and found nothing. The kelpie remains confident.'],
  ['FENCE POST LEANS FURTHER', 'The third post on the northern fence now leans eleven degrees. It is thought to be tired. Aren’t we all.'],
  ['CLOUD SEEN', 'A cloud was seen this afternoon. It was the shape of a cloud. It moved east and did not rain.'],
  ['ROADHOUSE NEON FLICKERS', 'The "H" in ROADHOUSE went out at 11.40 p.m. and came back at 11.41 p.m. The diner did not acknowledge the incident.'],
  ['GALAH LANDS, LEAVES', 'A pink and grey galah landed on the clothesline, looked at the washing, and left. The washing was judged and found wanting.'],
  ['SATELLITE DISH TURNS', 'The satellite dish turned two degrees towards a signal from somewhere south. It then turned back. Whatever it was has gone quiet.'],
  ['MOTH ATTENDS LAMP', 'A large moth spent the evening at the verandah lamp. It did not buy anything. It did not leave a note.'],
  ['DRONE COMPLETES ROUND', 'The watering drone completed its 4,088th round of the beds. It received no applause, so your correspondent is applauding now. Well done, drone.'],
  ['UTE STILL NOT GOING', 'The rusted ute by the shed did not start today, continuing its record. Experts say it may be "a bit flat", meaning everything.'],
  ['SHADE MOVES', 'The shade under the tank stand moved from the west side to the east side over the day. Your correspondent sat in it the whole way. Recommended.'],
  ['RAIN RUMOURED', 'A smell like rain was reported at dusk. No rain followed. The smell is being treated as a hopeful act.'],
  ['TEA TIME OBSERVED', 'Tea time was observed at the usual time. Scones were not available. Scones are never available. Tea time was observed anyway, with dignity.'],
  ['MABEL HUMS IN B FLAT', 'The homestead reactor was recorded humming in B flat for most of the afternoon, rising to B for about a minute near three o’clock. Engineers, if found, are asked to comment.'],
  ['RADIO MAST BLINKS', 'The red lights on the radio mast blinked all night, warning aircraft. There are no aircraft. The lights do not know this, and nobody has the heart to tell them.'],
  ['LIZARD SUNS ITSELF', 'A bearded dragon sat on the bowser all morning. It is understood to be fully fuelled.'],
  ['FLYWIRE HOLDS', 'The flywire on the kitchen window held against an estimated 400 flies. Mallee Flywire has been informed and is "not surprised".'],
  ['DUST SETTLES', 'Yesterday’s dust settled overnight on everything, evenly, like a fair government.'],
  ['MYSTERY PIE: DEVELOPMENTS', 'The Galah Roadhouse reports that the mystery pie is now 30% less mystery. The remaining 70% is under review.'],
];

// Notices, classifieds, corrections and the letters page, all written by the same correspondent.
const NOTICES = [
  ['CORRECTION', 'Yesterday’s edition stated that it was Tuesday. It was not Tuesday. It has not been Tuesday for some time. The Courier regrets the error.'],
  ['CORRECTION', 'In last week’s edition we reported that the reader was "the last person alive". This should have read "the last person alive, as far as we know". We are keen to know further.'],
  ['CORRECTION', 'The Courier wishes to clarify that the weather is not its fault.'],
  ['LOST', 'One (1) Tuesday. See above.'],
  ['FOR SALE', 'Exercise bicycle, never used, now a clothes horse. Also clothes. Also the horse. Enquiries to the shed.'],
  ['WANTED', 'Anyone. Apply in person.'],
  ['TO LET', 'Two-bedroom bunker, harbour glimpses (periscope), quiet neighbours (none). Bond: one tin of peaches.'],
  ['LETTERS', '"Dear Editor, I enjoy your newspaper very much. It is the best newspaper. Sincerely, DISPATCH." Thank you for your letter, DISPATCH. We agree.'],
  ['LETTERS', '"Dear Editor, is anyone reading this? Yours, DISPATCH." Dear DISPATCH, yes. Someone is. Hello, reader.'],
  ['READERSHIP SURVEY', 'Results are in. Respondents: 1. Satisfied: 100%. "Would recommend to a friend": 100%, pending a friend.'],
  ['NOTICE', 'The Courier’s printing press is a cash register from the Galah Roadhouse. If your edition reads "$4.20 MYSTERY PIE" in places, this is why.'],
  ['PUBLIC NOTICE', 'Bellwether Holdings reminds residents that the end of the world did not affect their terms and conditions. Please see the terms and conditions.'],
  ['BIRTHS', 'A pumpkin, glowing, 4.1 kg, mother and vine doing well.'],
  ['DEATHS', 'None this week. None last week. The Courier is very proud of this column.'],
  ['NOTICE', 'The town meeting will be held on Thursday at the hall. All residents are expected to attend. Your correspondent will set out one chair.'],
  ['SITUATIONS VACANT', 'Journalist. Must be able to type, wait, and find meaning in a tin can. Current incumbent has been doing it for a while and would like a cup of tea.'],
];

// Strips: each is three panels of [scene, speaker A line, speaker B line].
const STRIPS = [
  { title: 'Customer Loyalty', panels: [['At the only well for 400 km, a Bellwether Water stand.', 'One hundred per cent of our customers come back!', ''], ['A thirsty man with a bucket.', '', 'Is that the service?'], ['The clerk, smiling.', 'It’s the only well.', '']] },
  { title: 'Take-Home Pay', panels: [['A father and daughter watch a little train carry a sack of pay along a glass pipe.', 'Look sharp. Here comes my pay.', ''], ['The train rolls past PAYROLL and straight into COMPANY RENT.', '', 'Did you ever get to hold it?'], ['He gazes up, fondly.', 'Before they modernised.', '']] },
  { title: 'Independent Contractor', panels: [['A giant sign: 100 DAYS WITHOUT A WORKPLACE INJURY.', 'I fell off the gantry on Tuesday.', ''], ['The foreman pins a badge on him.', 'You were an independent contractor.', ''], ['The worker, bandaged.', 'Since when?', 'About halfway down.']] },
  { title: 'Full Coverage', panels: [['A lounge room with no roof. An insurance assessor with a clipboard.', 'I’d like to claim for my missing roof.', ''], ['The roof sits on top of the water tower down the street.', 'That’s it, up on the water tower.', ''], ['The assessor crosses out the claim.', '', 'Good news. You’ve found it.']] },
  { title: 'Guests of Honour', panels: [['A grand ballroom. A host at the microphone.', 'Tonight’s dinner is for the working poor.', ''], ['He gestures grandly.', 'Would our guests of honour please stand?', ''], ['A waitress holding a heavy tray.', '', 'We’ve been standing since four, sir.']] },
  { title: 'Solid Gold', panels: [['A trader at a market stall turns an old watch over.', 'Solid gold.', ''], ['He tosses a toaster aside.', 'Scrap bin.', ''], ['He picks up a working desk fan, then lowers his voice.', 'Desk fan.', 'Who else knows you have this?']] },
  { title: 'Identity', panels: [['A terminal at the Bellwether office: PROVE YOU’RE HUMAN.', '', 'I’ve forgotten my password.'], ['The terminal thinks.', '', ''], ['The screen lights up: IDENTITY CONFIRMED.', 'Only a human would forget.', '']] },
  { title: 'Lovely Light', panels: [['An agent shows a buyer round a ruin.', 'Lovely afternoon light.', ''], ['The buyer squints at a hole in the wall.', '', 'South-facing?'], ['A man’s face appears in the hole.', 'Frank-facing.', 'I’m away in February.']] },
  { title: 'Local Produce', panels: [['A seaside shack. A sign: CLAM CHOWDER.', '', 'Is the chowder local?'], ['Out in the fog, something with a hundred legs stirs.', '', ''], ['The cook leans in.', 'Keep your voice down.', '']] },
  { title: 'Delivery', panels: [['A courier walks up to a sealed bunker door.', '', ''], ['He sets a parcel down on the mat.', '', ''], ['The card reads: LEFT IN A SAFE PLACE.', '', '']] },
  { title: 'Terms & Conditions', panels: [['A clerk at the Bellwether counter with a stack of forms.', '', 'Can I refuse them all?'], ['The clerk smiles and presses a big green ACCEPT ALL button.', 'Of course.', ''], ['A ladder descending into an endless archive.', 'Here’s your ladder.', '']] },
  { title: 'Community Art', panels: [['A gallery. A huge mural.', 'Every artist in town contributed to this painting.', ''], ['A visitor, keen.', '', 'Can I meet them?'], ['The guide checks her watch.', 'I’d give it a minute.', '']] },
  { title: 'Public Lake', panels: [['A sign: PUBLIC LAKE. Behind it, a fence round the whole lake.', '', ''], ['Two hikers look through the wire.', '', 'Which bit is public?'], ['The ranger, proudly.', 'The view.', '']] },
  { title: 'Low Mileage', panels: [['A salesman pats an old sedan.', 'Only eleven miles on it.', ''], ['The road behind it runs steeply down a hill into a crater.', '', 'Does it run?'], ['He nods.', 'Downhill.', '']] },
];

// The weather, written up.
const WX = {
  clear: 'Clear. A sky so empty you could post a letter in it.',
  fair: 'Fair, with clouds of a reasonable size moving about in an orderly way.',
  overcast: 'Overcast. The sky has put the lid on. It will take it off later, or not.',
  haze: 'Dust haze. Distances are temporarily reduced. Please do not lose anything far away.',
  storm: 'Red dust storm. Stay inside. Shut the windows. Shut the other windows. Pity the washing.',
};

// ---------------- Building an edition ----------------
const DAY = 86400000;
function seeded(n) {
  let s = (n * 2654435761) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function pickN(R, arr, n) {
  const a = arr.slice();
  const out = [];
  for (let i = 0; i < n && a.length; i++) out.push(a.splice(Math.floor(R() * a.length), 1)[0]);
  return out;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The correspondent's quirks: the odd glitch, repeated word or lost citation.
function quirk(R, text) {
  const r = R();
  if (r < 0.12) return `${text} [CITATION LOST]`;
  if (r < 0.2) return text.replace(/ (the|a) /, (m) => `${m}${m.trim()} `);
  if (r < 0.26) return `${text} Your correspondent has checked this twice. Three times.`;
  return text;
}

function strip(s, src) {
  const panel = ([scene, a, b], k) => `<div class="np-panel np-p${k}"><div class="np-scene">${esc(scene)}</div>${a ? `<div class="np-bub np-a">${esc(a)}</div>` : ''}${b ? `<div class="np-bub np-b">${esc(b)}</div>` : ''}</div>`;
  return `<figure class="np-strip"><figcaption><b>IN THE EVENT OF SURVIVAL</b> <i>${esc(s.title)}</i></figcaption><div class="np-panels">${s.panels.map(panel).join('')}</div><div class="np-credit">${esc(src)}</div></figure>`;
}

function edition(dayIndex, { latest, weather, farm }) {
  const R = seeded(dayIndex + 7);
  const date = new Date(dayIndex * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const issue = dayIndex - 20000;
  const lead = LEADS[Math.floor(R() * LEADS.length)];
  const smalls = pickN(R, SMALLS, 4);
  const notices = pickN(R, NOTICES, 2);
  const st = STRIPS[(dayIndex * 5 + 3) % STRIPS.length];
  const ad = ADS[(dayIndex + 2) % ADS.length];
  const src = (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[ad.file]) || ad.file;
  // One item each day is about the reader's own farm.
  let farmItem = '';
  if (latest && farm) {
    const total = farm.harvested;
    farmItem = total > 0
      ? `<article class="np-small"><h4>LOCAL FARMER HARVESTS AGAIN</h4><p>${esc(`A woman at the homestead has now brought in ${total} crop${total === 1 ? '' : 's'}. Your correspondent watched from a respectful distance and is proud of her. Please keep going.`)}</p></article>`
      : '<article class="np-small"><h4>NEW GARDEN BEDS NOTICED</h4><p>Six raised beds have appeared near the reactor. They are empty. Your correspondent is waiting, as it does, with interest.</p></article>';
  }
  const temp = 27 + Math.floor(R() * 16);
  const wxText = latest && weather ? WX[weather] || WX.clear : WX[['clear', 'fair', 'clear', 'overcast', 'haze'][Math.floor(R() * 5)]];

  return `<section class="np-ed${latest ? ' np-latest' : ''}">
    <div class="np-edbar"><span>${esc(dateStr)}</span><span>No. ${issue}</span><span>${latest ? 'TODAY’S EDITION' : 'BACK ISSUE'}</span></div>
    <article class="np-lead">
      <h2>${esc(lead.head)}</h2>
      <h3>${esc(lead.deck)}</h3>
      <p class="np-by">By DISPATCH, Automated Correspondent</p>
      <p class="np-drop">${esc(quirk(R, lead.body))}</p>
    </article>
    <div class="np-cols">
      ${farmItem}
      ${smalls.map(([h, b]) => `<article class="np-small"><h4>${esc(h)}</h4><p>${esc(quirk(R, b))}</p></article>`).join('')}
      <aside class="np-wx"><h4>THE WEATHER</h4><p>${esc(wxText)}</p><p class="np-wxt">Top ${temp}° · Fallout: light · Galahs: scattered</p></aside>
      <figure class="np-ad"><img src="${src}" alt="${esc(ad.name)} advertisement" loading="lazy"><figcaption>${esc(ad.line)}</figcaption></figure>
      ${notices.map(([h, b]) => `<article class="np-notice"><h5>${esc(h)}</h5><p>${esc(b)}</p></article>`).join('')}
    </div>
    ${strip(st, 'Drawn from the Courier’s archive. Artist unknown, presumed busy.')}
  </section>`;
}

// The whole paper: masthead, then today's edition and six back issues.
export function renderPaper({ weather, farm, now = Date.now() } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, { latest: k === 0, weather, farm }));
  return `<div class="np">
    <header class="np-mast">
      <div class="np-ears"><span>PRICE: FREE<br>(NOBODY TO PAY)</span><span>CIRCULATION: 1<br>(APPROX.)</span></div>
      <h1>The Inland Courier</h1>
      <div class="np-motto">“All the news that’s left.” · Est. before · Printed daily, read occasionally</div>
    </header>
    ${eds.join('<div class="np-rule"></div>')}
    <footer class="np-foot">Written, typeset, printed and delivered by DISPATCH. If you are reading this, please consider writing in. Anyone.</footer>
  </div>`;
}

// Has a new edition come out since the player last looked?
export function editionDay(now = Date.now()) {
  return Math.floor(now / DAY);
}
