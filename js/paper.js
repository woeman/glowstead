// The Inland Courier: the last newspaper in Australia, written, printed and read by very few.
// Its only correspondent is DISPATCH, an automated journalist who has not been told to stop.
// A new edition comes out every real day; the paper keeps the last week of back issues.
// Every edition is picked from the pools below by the date, so it's the same for everyone that day.
//
// The comic strips retell the gags from Will's "In the Event of Survival" and
// "Commonwealth Funnies" comics in Glowstead's own world (Bellwether Holdings and friends).
// The original pictures carry another game's marks, so they are not shipped; only the jokes are.
import { ADS } from './world/posters.js';
import { DAY, seeded, pickN, esc, imgSrc } from './paper-util.js';
import { renderShout } from './paper-shout.js';
import { renderHours } from './paper-hours.js';
import { renderPost } from './paper-post.js';
import { GREEN_PATCH } from './gazette-greening.js';
// Drop-ins (AI-GUIDE.md): Grok's green-patch stories in dropins/text/green-patch/ join the Gazette's list.
if ((typeof window !== 'undefined' && window.DROPINS)) window.DROPINS.json('green-patch').then((a) => a.forEach((x) => { if (x && x.head && x.body && !GREEN_PATCH.some((g) => g.head === x.head)) GREEN_PATCH.push({ kind: x.kind || 'greening', head: String(x.head), body: String(x.body) }); }));
export { wirePost } from './paper-post.js';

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
  { head: 'ULURU HAS BEEN ASKED TO KEEP AN EYE ON THINGS', deck: 'Rock accepts, as it has done before', body: 'Following the departure of everybody, responsibility for the middle of the country has passed to the oldest available party. The rock has not made a statement. It turns red at sunset each evening, which observers have taken as a yes. Your correspondent sends its respects, and asks nothing, and will keep the paper quiet in that direction.' },
  { head: 'TELEPHONE RINGS IN ALICE SPRINGS', deck: 'Nobody answers; correspondent wonders who was calling', body: 'At 3.12 a.m. a telephone was heard ringing in a phone box on Todd Street. It rang forty times. It was answered by the wind, which said nothing, and the caller hung up. Your correspondent has since tried calling every number in the book and got the same wind, which is beginning to sound familiar. If you were the caller, please try again. We will run.' },
  { head: 'BELLWETHER ANNOUNCES RECOVERY PLAN', deck: 'Plan to recover is "on track", track "being sought"', body: 'Bellwether Holdings has released a forty-page recovery plan. Pages one to thirty-nine are the cover. Page forty reads "Phase One: wait". Phase One is reported to be going well. Shareholders, of whom there are now none, have welcomed the plan, which a spokesman described as "lean, focused, and largely blank".' },
  { head: 'THE MURRAY STILL REACHES THE SEA, ON GOOD DAYS', deck: 'River makes the trip "out of habit"', body: 'The country’s longest river was observed reaching the ocean on Tuesday, then thinking better of it on Wednesday. Pelicans along the Coorong report conditions as "fine, considering". Your correspondent notes that rivers do not give up easily, and finds this a useful example.' },
  { head: 'THE LAST CRICKET MATCH: STUMPS STILL NOT CALLED', deck: 'Test enters its eleventh year; result possible', body: 'Play continues at the Adelaide Oval, where the remaining fielder, a sprinkler, has held the slips cordon without a dropped catch since the change of era. The batting side is thought to have declared, though nobody heard it. Bad light has been offered and refused. Your correspondent will report the result when there is one, and suspects that will not be soon.' },
  { head: 'A LIGHT ON THE HORIZON', deck: 'Correspondent saw it; correspondent would like you to know', body: 'At 9.40 p.m., looking south-west from the homestead, a small light was seen low on the horizon. It did not move. It was not a star. By morning it was gone. It may have been a campfire. It may have been a reflection. Your correspondent does not wish to raise anyone’s hopes and has, therefore, raised only its own.' },
  { head: 'THE DOG FENCE STANDS', deck: '5,600 km of wire now guards nothing from nothing', body: 'The great fence running across three states remains upright for most of its length. Dingoes on the northern side and sheep on the southern side have both gone, leaving the fence to do its job on principle. A section near Coober Pedy has started leaning towards the north, which some have read as a sign of the fence choosing sides.' },
  { head: 'THE GREEN PATCH, EXPLAINED', deck: 'Bioengineered soil brings the ground back to life round the farm', body: 'Readers have asked why one patch of red country is green. The answer is in the dirt. The microbes bred in the farm shed, kept warm by Mabel, have spent years working the soil and putting back what the dust took out. Within a short walk of the homestead the ground holds water again, the grass has come back, and there is a pond where the windmill used to stand. Past that it is still the desert. Your correspondent says: give it time.' },
  { head: 'THE GREAT ARTESIAN BASIN IS GENEROUS AGAIN', deck: 'Bores near the farm run clear and slightly warm', body: 'Deep under the red country the old water moves, very slowly, like a thought that takes a million years to have. Your correspondent cannot see it but believes in it. Bellwether Water would like to remind you it owns it. The water would like to remind Bellwether it was here first.' },
];

// Small items: the paper's real business, which is almost nothing.
const SMALLS = [
  ['LOCAL CROW HAS OPINION', 'A crow on the tank stand gave its views for twenty minutes this morning. They were mostly about the tank.'],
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
  ['UTE TOWED AWAY', 'The rusted ute that has not started since anyone can remember was towed off the yard today. It did not start for the tow truck either. Consistent to the end.'],
  ['SHADE MOVES', 'The shade under the tank stand moved from the west side to the east side over the day. Your correspondent sat in it the whole way. Recommended.'],
  ['RAIN RUMOURED', 'A smell like rain was reported at dusk. No rain followed. The smell is being treated as a hopeful act.'],
  ['TEA TIME OBSERVED', 'Tea time was observed at the usual time. Scones were not available. Scones are never available. Tea time was observed anyway, with dignity.'],
  ['MABEL HUMS IN B FLAT', 'The homestead reactor was recorded humming in B flat for most of the afternoon, rising to B for about a minute near three o’clock. Engineers, if found, are asked to comment.'],
  ['RADIO MAST BLINKS', 'The red lights on the radio mast blinked all night, warning aircraft. There are no aircraft. The lights do not know this, and nobody has the heart to tell them.'],
  ['LIZARD SUNS ITSELF', 'A bearded dragon sat on the bowser all morning. It is understood to be fully fuelled.'],
  ['FLYWIRE HOLDS', 'The flywire on the kitchen window held against an estimated 400 flies. Mallee Flywire has been informed and is "not surprised".'],
  ['DUST SETTLES', 'Yesterday’s dust settled overnight on everything, evenly, like a fair government.'],
  ['SPOON FOUND', 'A teaspoon was found in the drawer where the teaspoons are kept. This is the first time in weeks. Celebrations were brief but heartfelt.'],
  ['DUCKS STAY ANOTHER WEEK', 'The pair of wood ducks on the pond have been seen inspecting the reeds again. They have not paid rent. Nobody has the heart to ask.'],
  ['ANT TRAIL REROUTED', 'The ants that cross the kitchen step have moved their road a hand’s width to the left, without consultation. Your correspondent respects this. It is their road.'],
  ['STAR FALLS', 'A shooting star crossed the sky over the paddock at 10.06 p.m. A wish was made on the reader’s behalf. It is private.'],
  ['HAT BLOWS OFF', 'The farmer’s hat blew off near the tank stand and was recovered by the kelpie, who did not give it back for some time. Terms were negotiated.'],
  ['POSTER PEELS', 'A corner of the poster on the roadside hoarding came loose overnight and has been flapping since. It appears to be waving. Your correspondent has waved back, to be polite.'],
  ['CLOCK GAINS A MINUTE', 'The kitchen clock is now one minute fast. This puts the homestead one minute into the future, alone. It is quiet there too.'],
  ['ROSE OPENS', 'The first rose of the week opened by the front gate at about 9 a.m. It is red. It smelt, according to the one person who checked, "like before".'],
  ['TOAST BURNT', 'Toast was burnt at breakfast. The smoke alarm, which has never worked, did not work. The toast was eaten anyway. This is resilience.'],
  ['FROG HEARD', 'A frog was heard near the tank overflow after dark. A frog means water and water means a future. Your correspondent did not see the frog and will not intrude.'],
  ['BOWSER READS ZERO', 'The bowser at the Galah Roadhouse read $0.00 all day, the lowest fuel price on record. There is no fuel. The price remains very competitive.'],
  ['SHED DOOR SHUTS ITSELF', 'The shed door closed itself in the afternoon wind with a sound like a full stop. Nobody was in the shed. Nobody is ever in the shed. It is a very private shed.'],
  ['CORRESPONDENT RECHARGES', 'Your correspondent spent four hours on the charger this afternoon and feels much better. It apologises for yesterday’s shorter edition, which was entirely the word "sand".'],
  ['CAT NOT SEEN', 'There is no cat at the homestead. The Courier reports this daily, in case it changes.'],
  ['BEES SIGHTED', 'Three bees visited the flowers near the beds. They are the first bees in some time. They stayed eleven minutes and left a good impression.'],
  ['WASHING DRY', 'The washing on the line was dry by 10.15 a.m., an inland record for the week. It was then dusty by 10.20 a.m. Swings and roundabouts.'],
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
  ['CORRECTION', 'Last Thursday’s item "DOG BARKS AT NOTHING" should have read "DOG BARKS AT SOMETHING WE CANNOT SEE". The kelpie has asked for this to be recorded.'],
  ['CORRECTION', 'The Courier wrongly reported that the sea was "about four hundred kilometres away". It is about four hundred kilometres away from some of us. We apologise to the sea.'],
  ['LOST', 'Sense of time, last seen around the change of era. If found, do not return. We are managing.'],
  ['FOUND', 'One (1) left boot, near the road, pointing east. Owner may collect it from the porch, or may send the right one so they can be together.'],
  ['FOR SALE', 'Encyclopaedia set, volumes A to Mabel. Volumes Mac to Z lost in the dust storm. Knowledge is now alphabetically incomplete but very thorough about aardvarks.'],
  ['SWAP', 'Will swap one (1) jar of quince jam for any news from the coast. Any news. Even bad news. Mostly jam.'],
  ['WANTED', 'Second opinion on the sky. First opinion (ours) is "blue, mostly", but we would welcome a reader’s view.'],
  ['LETTERS', '"Dear Editor, why do you only print good news? Yours, DISPATCH." Dear DISPATCH, it was all that was left, and we kept it for you.'],
  ['LETTERS', '"Dear Editor, the crossword has not been printed for nine years. Yours, DISPATCH." The crossword is the empty paddock behind the shed. 1 Across: grass.'],
  ['PUBLIC NOTICE', 'Bellwether Holdings advises that the warranty on the world has expired. Customers who wish to extend their warranty are invited to send money to an address that is no longer there.'],
  ['ENGAGEMENTS', 'The pond and the water tank are pleased to announce nothing whatsoever. They have simply stood next to each other since the pond arrived, which the Courier considers the same thing.'],
  ['COMMUNITY CALENDAR', 'Monday: nothing. Tuesday: missing (see LOST). Wednesday: tea. Thursday: town meeting, one chair. Friday: fish and chips, if fish. Weekend: sunset, both days, free entry.'],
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
  { title: 'Fresh Air', panels: [['A vending machine in the desert: BELLWETHER AIR, NOW 20% MORE AIR.', '', 'What was in it before?'], ['A clerk polishes the machine lovingly.', 'Mostly air.', ''], ['The customer takes a deep breath out in the open.', '', 'That one’s free, though.']] },
  { title: 'Open Plan', panels: [['An agent stands on a bare concrete slab. No walls, no roof.', 'Open-plan living.', ''], ['The buyer turns a full circle.', '', 'Where’s the house?'], ['The agent beams.', 'That’s the plan.', '']] },
  { title: 'Rainfall', panels: [['A farmer at the Bellwether counter, holding a soggy hat.', '', 'It rained last night!'], ['The clerk pulls out a long printed bill.', 'It did.', ''], ['The bill reads: PRECIPITATION, 4 MM, PREMIUM.', 'It’s on your account.', '']] },
  { title: 'Loyalty Card', panels: [['At the Galah Roadhouse counter, a card with nine pie stamps out of ten.', 'One more and your tenth pie’s free.', ''], ['The customer looks round the empty kitchen.', '', 'When’s the next delivery?'], ['The cook checks a yellowed calendar.', 'Nineteen eighty-seven.', '']] },
  { title: 'Neighbourhood Watch', panels: [['A sign: NEIGHBOURHOOD WATCH. Behind it, open desert to the horizon.', '', ''], ['A man on a deckchair, binoculars up.', '', 'Anything?'], ['His wife, knitting.', 'Still no neighbourhood.', '']] },
  { title: 'Customer Feedback', panels: [['A Bellwether robot at a cottage door, clipboard out.', 'How would you rate the end of the world, one to five?', ''], ['The farmer thinks.', '', 'One.'], ['The robot drops the form into a shredder on its chest.', 'Thank you. Your feedback matters.', '']] },
  { title: 'Postcode', panels: [['A postman with one letter stands at the edge of a vast crater.', '', 'Is this the right address?'], ['A dusty sign at the crater edge: WELCOME.', '', ''], ['He tucks the letter under a rock.', 'Close enough.', '']] },
  { title: 'Low Mileage', panels: [['A salesman pats an old sedan.', 'Only eleven miles on it.', ''], ['The road behind it runs steeply down a hill into a crater.', '', 'Does it run?'], ['He nods.', 'Downhill.', '']] },
];

// Signals heard on the old wireless overnight: the lore, such as it is.
const SIGNALS = [
  ['0214', '7.215 MHz', 'A woman’s voice counting backwards from ninety in Italian. Stopped at forty-one. Resumed at forty-one the next night.'],
  ['0330', '4.050 MHz', 'Morse, very slow: ALL WELL AT STATION FOUR. Repeated until dawn. Nobody knows where Station Four is. All is apparently well there.'],
  ['2310', '11.940 MHz', 'Somebody playing the piano, badly but with feeling. The same song, which nobody can name, three times.'],
  ['0105', '6.810 MHz', 'A weather report for a place called Lamb’s Creek. Sunny, light winds. There is no Lamb’s Creek on any map in the shed.'],
  ['0440', '9.300 MHz', 'Bellwether Holdings hold music, which has been playing for eleven years. Your call is important to them.'],
  ['2250', '3.725 MHz', 'Two voices arguing about a footy final. One says it was a goal. The other says it was touched. The signal faded before either won.'],
  ['0001', '5.555 MHz', 'Silence, but a very clear silence, as if someone were holding the microphone and deciding what to say.'],
  ['0315', '8.120 MHz', 'A child reading the shipping forecast from memory. Every ship is fine. Every sea is moderate.'],
  ['0200', '2.400 MHz', 'Numbers, in English: 4, 12, 4, 12, 9. Then: “Tell Margie the chooks are fine.”'],
  ['2340', '10.010 MHz', 'Dogs. Several dogs, barking happily, somewhere with a lot of echo. The kelpie listened with her head on one side and did not comment.'],
  ['0410', '7.777 MHz', 'An automated voice: “This is a test of the emergency broadcast system. This is only a test.” It has been a test for a long time.'],
  ['0130', '6.200 MHz', 'Someone whistling, walking. Footsteps on gravel. A gate. Then the signal went, as signals do.'],
];

// On this day, in a year nobody kept.
const ONTHISDAY = [
  'The last tram in Adelaide reached the end of the line and, finding nobody to turn it round, kept going a little way into a park.',
  'A tennis ball was hit so high at a country club in Bowral that it has not, on the best available evidence, come down.',
  'The Bureau of Meteorology issued its final forecast: “Changeable.”',
  'The last letter to be posted in Australia was mailed at Broken Hill. It said “Thinking of you”. It is still on its way.',
  'Bellwether Holdings registered the trademark “Tomorrow”, and began charging for it the following day.',
  'A choir in Ballarat sang the national anthem one final time and, being unsure of the second verse, as usual, hummed.',
  'The last lawnmower in the suburbs was started on the first pull. Nobody believed it then and nobody believes it now.',
  'A man in Darwin said “it can’t get any hotter”. It did.',
  'The Big Lobster was last seen, facing the sea, looking thoughtful.',
  'The final episode of the long-running radio serial was broadcast. It ended on a cliffhanger. The cliff is still there.',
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

// The correspondent's quirks: the odd glitch, repeated word or lost citation.
function quirk(R, text) {
  const r = R();
  if (r < 0.12) return `${text} [CITATION LOST]`;
  if (r < 0.2) return text.replace(/ (the|a) /, (m) => `${m}${m.trim()} `);
  if (r < 0.26) return `${text} Your correspondent has checked this twice. Three times.`;
  return text;
}

// The moon's phase for the almanac, from a known new moon (6 January 2000) and the lunar month.
function moonPhase(date) {
  const k = (((date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530589 + 29.530589) % 29.530589;
  const names = ['new', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full', 'waning gibbous', 'last quarter', 'waning crescent'];
  return names[Math.floor((k / 29.530589) * 8 + 0.5) % 8];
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
  const smalls = pickN(R, SMALLS, 5);
  const notices = pickN(R, NOTICES, 3);
  const st = STRIPS[(dayIndex * 5 + 3) % STRIPS.length];
  const ad = ADS[(dayIndex + 2) % ADS.length];
  const src = imgSrc(ad.file);
  // One item each day is about the reader's own farm.
  let farmItem = '';
  if (latest && farm) {
    const total = farm.harvested;
    farmItem = total > 0
      ? `<article class="np-small"><h4>LOCAL FARMER HARVESTS AGAIN</h4><p>${esc(`A woman at the homestead has now brought in ${total} crop${total === 1 ? '' : 's'}. Your correspondent watched from a respectful distance and is proud of her. Please keep going.`)}</p></article>`
      : '<article class="np-small"><h4>NEW GARDEN BEDS NOTICED</h4><p>Six garden beds have been dug near the reactor. They are empty. Your correspondent is waiting, as it does, with interest.</p></article>';
  }
  // The market report: the editor's tip, last week's glut, the pest, the cash rate and the budget.
  if (latest && farm && farm.market) {
    const m = farm.market;
    farmItem += `<article class="np-small np-market"><h4>MARKET REPORT</h4><p>${esc(`The editor tips ${m.tip} this week. ${m.glut !== m.tip ? `Growers who backed last week's tip, ${m.glut}, now face a glut. ` : ''}${m.pestName} are about, so ${m.pest} crops will come in light. The cash rate sits at ${m.cashRate.toFixed(2)}%. ${m.budget.head}: ${m.budget.text}`)}</p><p><i>${esc(m.lesson)}</i></p></article>`;
    const o = m.ahead;
    if (o) {
      farmItem += `<article class="np-small np-market"><h4>THE WEEK AHEAD</h4>${(o.headlines || []).map((h) => `<p class="np-ahead-head"><b>${esc(h)}</b></p>`).join('')}<p>${esc(`Whispers at the co-op say buyers will be after ${o.tip} next week${o.glutNext !== o.tip ? `, while this week's tip, ${o.glutNext}, heads for a glut` : ''}. ${o.pestName} are forecast, so ${o.pest} crops harvested next week will come in light. ${o.newSeason ? `${o.season} begins next week, and the budget talk is of ${o.budget.head.toLowerCase()}.` : 'The budget holds another week.'} The cash rate is reviewed ${o.reviewIn === 1 ? 'next week' : `in ${o.reviewIn} weeks`}, and economists expect it to ${o.rateMove === 'hold' ? 'hold' : `go ${o.rateMove}`}. Blake's restaurant will be buying ${o.blake.join(', ')}.`)}</p></article>`;
    }
  }
  // One story a day from the green patch round the farm: how it is coming back, or a lesson from it.
  const green = GREEN_PATCH[(dayIndex * 7 + 5) % GREEN_PATCH.length];
  farmItem += `<article class="np-small np-green"><h4>${esc(green.head)}</h4><p class="np-kicker">FROM THE GREEN PATCH</p><p>${esc(green.body)}</p></article>`;
  const temp = 27 + Math.floor(R() * 16);
  const signals = pickN(R, SIGNALS, 2);
  const otd = ONTHISDAY[Math.floor(R() * ONTHISDAY.length)];
  const moon = moonPhase(date);
  const fuelLine = latest && farm && typeof farm.fuelH === 'number'
    ? 'Mabel: humming'
    : 'Mabel: humming';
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
      <aside class="np-signals"><h4>SIGNALS RECEIVED</h4>${signals.map(([t, f, b]) => `<p><span class="np-sig">${esc(t)}h · ${esc(f)}</span> ${esc(b)}</p>`).join('')}<p class="np-sigfoot">The Courier listens every night. If this is you, please say more.</p></aside>
      <figure class="np-ad"><img src="${src}" alt="${esc(ad.name)} advertisement" loading="lazy"><figcaption>${esc(ad.line)}</figcaption></figure>
      ${notices.map(([h, b]) => `<article class="np-notice"><h5>${esc(h)}</h5><p>${esc(b)}</p></article>`).join('')}
      <aside class="np-almanac"><h4>ALMANAC</h4><p>Moon: ${esc(moon)}<br>${esc(fuelLine)}<br>Kettle: on</p><h5>ON THIS DAY</h5><p>${esc(otd)}</p></aside>
    </div>
    ${strip(st, 'Drawn from the Courier’s archive. Artist unknown, presumed busy.')}
  </section>`;
}

// The whole paper: masthead, then today's edition and six back issues.
function renderCourier({ weather, farm, now = Date.now() } = {}) {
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

// The papers that reach the farm. Each comes out every day with a week of back issues.
export const PAPERS = [
  { id: 'courier', name: 'The Inland Courier', short: 'Courier' },
  { id: 'shout', name: 'The Spinifex Shout', short: 'Shout' },
  { id: 'hours', name: 'The Small Hours', short: 'Small Hours' },
  { id: 'post', name: 'The Alas Springs Post-Human', short: 'Post-Human' },
];
export function renderPaper({ which = 'courier', ...opts } = {}) {
  if (which === 'shout') return renderShout(opts);
  if (which === 'hours') return renderHours(opts);
  if (which === 'post') return renderPost(opts);
  return renderCourier(opts);
}

// Has a new edition come out since the player last looked?
export function editionDay(now = Date.now()) {
  return Math.floor(now / DAY);
}
