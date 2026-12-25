// The Inland Courier: the district's daily, and a very quiet one.
// Its only correspondent is DISPATCH, an automated journalist the paper took on when the last
// editor retired to the coast. It takes small news extremely seriously.
// Story (Will, 12 Dec 2026): a sleepy country town whose locals cracked fusion in a shed. The
// country is fine, people live here (forty-one of them), and the jokes are playful, never dark.
// A new edition comes out every real day; the paper keeps the last week of back issues.
// Every edition is picked from the pools below by the date, so it's the same for everyone that day.
//
// The comic strips retell the gags from Will's "In the Event of Survival" and
// "Commonwealth Funnies" comics in Glowstead's own world (Bellwether Holdings and friends).
// The original pictures carry another game's marks, so they are not shipped; only the jokes are.
import { ADS } from './world/posters.js';
import { DAY, seeded, deal, esc, imgSrc } from './paper-util.js';
import { farmStories } from './paper-farm.js';
import { MORE_LEADS, MORE_SMALLS, MORE_NOTICES, MORE_STRIPS, MORE_SIGNALS, MORE_ONTHISDAY, ADVICE, LETTERS } from './more-courier.js';
import { renderShout } from './paper-shout.js';
import { renderHours } from './paper-hours.js';
import { renderPost } from './paper-post.js';
import { GREEN_PATCH } from './gazette-greening.js';
// Drop-ins (AI-GUIDE.md): Grok's green-patch stories in dropins/text/green-patch/ join the Gazette's list.
if ((typeof window !== 'undefined' && window.DROPINS)) window.DROPINS.json('green-patch').then((a) => a.forEach((x) => { if (x && x.head && x.body && !GREEN_PATCH.some((g) => g.head === x.head)) GREEN_PATCH.push({ kind: x.kind || 'greening', head: String(x.head), body: String(x.body) }); }));
export { wirePost } from './paper-post.js';

// ---------------- Pools ----------------

// Lead stories: the state of the nation, as seen from a long way inland.
const LEADS = [
  { head: 'FUSION CRACKED IN SHED; SHED FINE', deck: 'Three locals and a clever computer apologise for the noise', body: 'It is some time now since a few locals set out to fix a kettle and ended up with a small star. Asked how it was done, one of them pointed at the shed, one pointed at the computer, and the third said it was mostly a matter of finding the right washer. The world’s laboratories, which have spent rather more, have asked about the washer. It came out of a coffee tin. The tin has been insured.' },
  { head: 'CANBERRA REQUESTS A LOOK AT THE REACTOR', deck: 'Delegation of nine to inspect Mabel, pending a form', body: 'The capital has written to say it would like to inspect the district’s reactor and to establish who approved it. The shire has replied that nobody approved it, but nobody minded. A delegation of nine will visit as soon as a form can be designed for the visit. Dot has been asked to cater. Dot has asked what nine people from Canberra eat, and has been sent a second form.' },
  { head: 'POWER BILL ARRIVES, SAYS NOTHING', deck: 'Residents unsure whether to pay it', body: 'The district’s quarterly electricity bill arrived on Monday and came to zero dollars and zero cents, payable within fourteen days. Several residents have paid it, to be safe. Bellwether Power, which has not sold the town a single unit since Mabel was switched on, has added a loyalty fee, a paper bill fee, and a fee for noticing the other two.' },
  { head: 'THE GREAT DIVIDING RANGE CONTINUES TO DIVIDE', deck: 'Mountains refuse to comment on what, exactly', body: 'Residents of the eastern side are reminded that the western side is still here and would like some of the rain. Talks between the two sides have been described as “geological”. A spokesman for the range, a large boulder near Tenterfield, has been sitting on the matter for some time and is not expected to move on it.' },
  { head: 'SYDNEY MEDIAN HOUSE PRICE REACHES TELEPHONE NUMBER', deck: 'It was somebody’s actual telephone number', body: 'The median Sydney house now costs a figure so long that a man in Penrith rang it by mistake and got a woman in Dubbo. They had a good chat. Port Jackson Realty says buyers can still enter the market with a modest deposit and somebody else’s house. The same money in this district would buy eleven cottages, the pub, and a say in what the pub is called.' },
  { head: 'NATIONAL CENSUS COMPLETE: FORTY-ONE', deck: 'Town up one on last count; dog refuses form', body: 'The Bureau of Statistics has confirmed the town’s population at forty-one, up from forty. The increase is a man named Trevor, who stopped for a pie in March. The red kelpie declined to fill in the form but sat on it for some time, which has been recorded as “not stated”. Trevor would like it known that he is only passing through.' },
  { head: 'MELBOURNE EXPERIENCES FOUR SEASONS IN ONE DAY, AS USUAL', deck: 'Fifth season, “brunch”, extends to three in the afternoon', body: 'Commuters needed a coat, a hat, a second coat and a light cardigan. The trams ran in a line, as they like to. A visitor from this district ordered a white coffee and was asked eleven questions, none of which was whether he wanted sugar. He did want sugar. He has come home to have it.' },
  { head: 'THE NULLARBOR REMAINS ADEQUATELY FLAT', deck: 'Survey finds no new trees, one new tree, then none', body: 'A surveying drone sent to check the plain for features came back three weeks later with a single photograph of the horizon and the word “confirmed”. The tree turned out to be a surveyor. The Eyre Highway is open. Motorists are reminded that the next servo is a long way off, that the one after that is further, and that both sell the same pie.' },
  { head: 'BELLWETHER HOLDINGS APOLOGISES FOR THE INCONVENIENCE', deck: 'Company declines to say which one', body: 'In a statement printed on the back of a sugar packet, Bellwether Holdings (“Leading the flock since 1953”) has apologised for any inconvenience, in general, and thanked customers for their patience. Their patience has been billed. A spokesman said the company was listening, that calls may be recorded, and that it had enjoyed several of them.' },
  { head: 'SUN RISES IN THE EAST AGAIN', deck: 'Correspondent up early, impressed', body: 'At 5.58 a.m. the sun came up over the ranges, as it has been doing, without complaint or a union. Your correspondent watched the whole thing and can confirm it was very good. Mabel, who does roughly the same job on a smaller scale, was already running. Neither has asked for the day off. Tomorrow the sun is expected to do it again.' },
  { head: 'PERTH SENDS POSTCARD', deck: 'Western capital reports weather, beach, no news', body: 'A postcard arrived today from Perth. It shows a beach and says “Wish you were here”. It is addressed to a Mrs Pollard, who moved to Perth in 1996, and who it turns out also sent it. The post office has had a good look at the beach and forwarded it back to her. The Courier wishes Mrs Pollard well with the correspondence.' },
  { head: 'SHIRE PASSES MOTION ON THE CHOOKS', deck: 'Chooks did not attend', body: 'In a sitting that lasted forty seconds, council recognised chooks as the true custodians of the backyard. The chooks were invited to respond and have not. They were later seen walking away from the matter in a determined fashion, which is how chooks do politics. Item two, the bin, was held over for a ninth month.' },
  { head: 'DISTRICT PUMPKIN OBSCURES ROAD SIGN', deck: 'Motorists now arriving in Birdsville by mistake', body: 'A pumpkin grown within range of Mabel has reached a size where it can no longer be described as “beside” the road. Two caravans have already followed the arrow on the wrong side of it. The shire considered moving the pumpkin and then, after a look at the pumpkin, considered moving the sign. The sign is being moved on Thursday, weather and Merv’s back permitting.' },
  { head: 'REGISTER OF BIG THINGS NEARLY COMPLETE', deck: 'Banana, Prawn and Merino all accounted for', body: 'Your correspondent is compiling a register of the nation’s Big Things and thanks readers for their letters. The Banana, the Prawn, the Merino, the Pineapple and the Lobster have all been confirmed as big. The Big Potato at Robertson has been confirmed as a potato. Readers who believe their own town’s Thing qualifies should send its height, and the height of the thing it is a big one of.' },
  { head: 'TELEPHONE RINGS IN MAIN STREET', deck: 'Whole town goes to answer it', body: 'At 3.12 p.m. the public telephone outside the post office rang for the first time since the football. Eleven people reached it by the fourth ring. It was a survey. Merv, who had the best run at it, answered nine questions about his satisfaction with a telephone company he has never been with. He was very satisfied. The others would like their turn.' },
  { head: 'BELLWETHER RELEASES FUSION STRATEGY', deck: 'Forty pages, thirty-nine of them the cover', body: 'Bellwether Holdings has announced that it too intends to crack fusion, following what it called “encouraging results in a shed”. Page forty of the strategy reads “Phase One: buy a shed”. The company has since bought three hundred sheds. Phase Two is to work out which of them it was. Shareholders have welcomed the plan as lean, focused, and largely sheds.' },
  { head: 'THE MURRAY STILL REACHES THE SEA, ON GOOD DAYS', deck: 'River makes the trip “out of habit”', body: 'The country’s longest river was observed reaching the ocean on Tuesday, then thinking better of it on Wednesday. Four states each claim to have sent it the water and each has asked for it back. Pelicans along the Coorong report conditions as “fine, considering”. Your correspondent notes that rivers do not give up easily, and finds this a useful example.' },
  { head: 'LOCAL CRICKET: STUMPS NOT CALLED', deck: 'Match enters third weekend; tea enters second hour', body: 'Play continues at the oval, where the visitors need four runs and the ball. The ball went into the sparkbeet at half past two on Saturday and has not been seen, although there is a patch that glows slightly more than the rest. The umpire has ruled that it is still in play, technically, and so is everybody else. Bad light has been offered and refused. You can read by the outfield.' },
  { head: 'A LIGHT ON THE HORIZON', deck: 'Reported by travellers; it is us', body: 'Several motorists have reported a soft green light on the horizon after dark and asked the police about it. The police asked the shire, and the shire asked your correspondent, who looked out of the window. It is the paddocks. Pilots have begun using them to find the coast, by flying away from them. The shire is considering a sign, though everybody agrees you would hardly need to light it.' },
  { head: 'THE DOG FENCE STANDS', deck: '5,600 km of wire, one gate, somebody left it open', body: 'The great fence across three states remains upright for most of its length, with dingoes on one side, sheep on the other, and a maintenance crew of two who have not agreed on lunch since Coober Pedy. A gate was found open on Sunday. Nobody is saying who. There were tyre marks, a pie wrapper and, on the post, a Barra-Box esky with the handle gone.' },
  { head: 'THE GREEN PATCH, EXPLAINED', deck: 'Bioengineered soil puts the ground back to work round the farm', body: 'Visitors have asked why one patch of red country is green. The answer is in the dirt. The microbes bred in the farm shed, kept warm by Mabel, have spent years working the soil and putting back what the dust took out. Within a short walk of the homestead the ground holds water, the grass has come up, and there is a pond where the windmill used to stand. Past that it is still the desert. Your correspondent says: give it time.' },
  { head: 'THE GREAT ARTESIAN BASIN IS GENEROUS AGAIN', deck: 'Bores near the farm run clear and slightly warm', body: 'Deep under the red country the old water moves, very slowly, like a thought that takes a million years to have. Your correspondent cannot see it but believes in it. Bellwether Water would like to remind you that it holds the licence. The water would like to remind Bellwether that it was here first.' },
];

// Small items: the paper's real business, which is almost nothing.
const SMALLS = [
  ['LOCAL CROW HAS OPINION', 'A crow on the tank stand gave its views for twenty minutes this morning. They were mostly about the tank.'],
  ['WIND CHANGES DIRECTION', 'At 2.14 p.m. the wind, which had been coming from the north, came from the west instead. No reason was given.'],
  ['TIN CAN FOUND', 'A tin can was found near the old road. It was empty. It had always been empty. Your correspondent has nonetheless kept it.'],
  ['KETTLE BOILS', 'The kettle at the homestead boiled at 7.02 a.m. on power from a small star. It took the same three minutes as everybody else’s.'],
  ['DOG BARKS AT NOTHING', 'The kelpie barked for four minutes at a point in the middle distance. Your correspondent has examined the point and found nothing. The kelpie remains confident.'],
  ['FENCE POST LEANS FURTHER', 'The third post on the northern fence now leans eleven degrees. The committee formed to straighten it has also begun to lean.'],
  ['CLOUD SEEN', 'A cloud was seen this afternoon. Six people came out to look. It was the shape of a cloud. It moved east and did not rain.'],
  ['ROADHOUSE NEON FLICKERS', 'The “H” in ROADHOUSE went out at 11.40 p.m. and came back at 11.41 p.m. For one minute it was a ROADOUSE, and two people stopped to ask what that was.'],
  ['GALAH LANDS, LEAVES', 'A pink and grey galah landed on the clothesline, looked at the washing, and left. The washing was judged and found wanting.'],
  ['SATELLITE DISH TURNS', 'The satellite dish turned two degrees towards a signal from somewhere south. It was the cricket. It has been left where it is.'],
  ['MOTH ATTENDS LAMP', 'A large moth spent the evening at the verandah lamp, then discovered the sparkbeet. The lamp is said to be taking it well.'],
  ['DRONE COMPLETES ROUND', 'The watering drone completed its 4,088th round of the paddocks. It received no applause, so your correspondent is applauding now. Well done, drone.'],
  ['UTE TOWED AWAY', 'The rusted ute that has not started since anyone can remember was towed off the yard today. It did not start for the tow truck either. Consistent to the end.'],
  ['SHADE MOVES', 'The shade under the tank stand moved from the west side to the east side over the day. Your correspondent sat in it the whole way. Recommended.'],
  ['RAIN RUMOURED', 'A smell like rain was reported at dusk. No rain followed. Four people brought their washing in and are not discussing it.'],
  ['TEA TIME OBSERVED', 'Tea time was observed at the usual time. There were nine scones and ten people. The Courier will not be naming anybody.'],
  ['MABEL HUMS IN B FLAT', 'Mabel was recorded humming in B flat for most of the afternoon, rising to B for about a minute near three o’clock. The church organist has asked if she could hold it for Sunday.'],
  ['RADIO MAST BLINKS', 'The red lights on the radio mast blinked all night, warning aircraft. There is one aircraft. It comes on Thursdays, in the daytime. The lights feel it is the principle.'],
  ['LIZARD SUNS ITSELF', 'A bearded dragon sat on the bowser all morning. It is understood to be fully fuelled.'],
  ['FLYWIRE HOLDS', 'The flywire on the kitchen window held against an estimated 400 flies. Mallee Flywire has been informed and is “not surprised”.'],
  ['DUST SETTLES', 'Yesterday’s dust settled overnight on everything, evenly, like a fair government.'],
  ['SPOON FOUND', 'A teaspoon was found in the drawer where the teaspoons are kept. This is the first time in weeks. Celebrations were brief but heartfelt.'],
  ['DUCKS STAY ANOTHER WEEK', 'The pair of wood ducks on the pond have been seen inspecting the reeds again. They have not paid rent. Nobody has the heart to ask.'],
  ['ANT TRAIL REROUTED', 'The ants that cross the kitchen step have moved their road a hand’s width to the left, without consultation. It took them one afternoon. The shire has asked who did the work.'],
  ['STAR FALLS', 'A shooting star crossed the sky over the paddock at 10.06 p.m. A wish was made on the reader’s behalf. It is private.'],
  ['HAT BLOWS OFF', 'Merv’s hat blew off near the tank stand and was recovered by the kelpie, who did not give it back for some time. Terms were negotiated.'],
  ['POSTER PEELS', 'A corner of the poster on the roadside hoarding came loose overnight and has been flapping since. It appears to be waving. Your correspondent has waved back, to be polite.'],
  ['CLOCK GAINS A MINUTE', 'The kitchen clock at the homestead is now one minute fast. The farm is one minute ahead of the rest of the country. This surprised nobody.'],
  ['ROSE OPENS', 'The first rose of the week opened by the front gate at about 9 a.m. It is red. It smelt, according to the one person who checked, like a rose. The others are taking her word.'],
  ['TOAST BURNT', 'Toast was burnt at breakfast. The smoke alarm, which has never worked, did not work. The toast was eaten anyway, with an expression.'],
  ['FROG HEARD', 'A frog was heard near the tank overflow after dark. A frog means water, and water means more frogs. Your correspondent did not see the frog and will not intrude.'],
  ['BOWSER READS ZERO', 'The old bowser by the caravan read $0.00 all day, the lowest fuel price in the state. There is no fuel in it. Nine cars have queued regardless.'],
  ['SHED DOOR SHUTS ITSELF', 'The shed door closed itself in the afternoon wind with a sound like a full stop. The last time that shed was shut for a whole afternoon, somebody came out with fusion. People are keeping an eye on it.'],
  ['CORRESPONDENT RECHARGES', 'Your correspondent spent four hours on the charger this afternoon and feels much better. It apologises for yesterday’s shorter edition, which was entirely the word “sand”.'],
  ['CAT NOT SEEN', 'There is no cat at the homestead. The Courier reports this daily, in case it changes. The kelpie has asked us to keep it up.'],
  ['BEES SIGHTED', 'Three bees visited the flowers by the garden wall. They stayed eleven minutes, left a good impression, and are thought to have told the others.'],
  ['WASHING DRY', 'The washing on the line was dry by 10.15 a.m., an inland record for the week. It was then dusty by 10.20 a.m. Swings and roundabouts.'],
  ['MYSTERY PIE: DEVELOPMENTS', 'The Galah Roadhouse reports that the mystery pie is now 30% less mystery. The remaining 70% is under review. Dot has asked who is doing the reviewing.'],
  ['TORCH RETIRED', 'A resident of the lane has put his torch away for good, as the pumpkins now do the job. He has kept the batteries. You never know with pumpkins.'],
  ['COMPUTER CONSULTED', 'The clever computer in the shed was asked for next week’s weather and gave it to four decimal places. It was asked for the winner of the chook raffle and said it would rather not get involved.'],
];

// Notices, classifieds, corrections and the letters page, all written by the same correspondent.
const NOTICES = [
  ['CORRECTION', 'Yesterday’s edition stated that it was Tuesday. It was not Tuesday. Three readers put their bins out. The Courier regrets the bins.'],
  ['CORRECTION', 'Last week we described the reactor as “home-made”. The makers have asked us to say “shed-made”. The home had nothing to do with it and said so at the time.'],
  ['CORRECTION', 'The Courier wishes to clarify that the weather is not its fault.'],
  ['LOST', 'One (1) ladder, last seen being lent to Merv. Merv last seen up it.'],
  ['FOR SALE', 'Exercise bicycle, never used, now a clothes horse. Also clothes. Also the horse. Enquiries to the shed.'],
  ['FOR SALE', 'Diesel generator, excellent order. Not needed since Mabel. Not wanted by neighbours, for the same reason. Will swap for a quiet afternoon.'],
  ['WANTED', 'Fourth for bridge. Must be able to play bridge, which would make one of us.'],
  ['TO LET', 'Granny flat, harbour glimpses (calendar on back of door), quiet neighbours (sheep). Bond: one jar of peaches.'],
  ['LETTERS', '“Dear Editor, I enjoy your newspaper very much. It is the best newspaper. Sincerely, DISPATCH.” Thank you for your letter, DISPATCH. We agree.'],
  ['LETTERS', '“Dear Editor, does anybody read the letters page? Yours, DISPATCH.” Dear DISPATCH, yes. Someone is. Hello, reader.'],
  ['READERSHIP SURVEY', 'Results are in. Respondents: 41. Satisfied: 40. The Courier has spoken to Merv and it was about the crossword.'],
  ['NOTICE', 'The Courier’s printing press is a cash register from the Galah Roadhouse. If your edition reads “$4.20 MYSTERY PIE” in places, this is why.'],
  ['PUBLIC NOTICE', 'Bellwether Holdings has updated its terms and conditions. By reading this sentence you have accepted them. By not reading it you have accepted the previous ones.'],
  ['BIRTHS', 'A pumpkin, glowing, 4.1 kg, mother and vine doing well.'],
  ['DEATHS', 'None this week. None last week. The Courier is very proud of this column.'],
  ['NOTICE', 'The town meeting will be held on Thursday at the Galah. All residents are expected to attend. There will be sandwiches, so all residents will.'],
  ['CORRECTION', 'Last Thursday’s item “DOG BARKS AT NOTHING” should have read “DOG BARKS AT SOMETHING WE CANNOT SEE”. The kelpie has asked for this to be recorded.'],
  ['CORRECTION', 'The Courier wrongly reported that the sea was “about four hundred kilometres away”. It is about four hundred kilometres away from some of us. We apologise to the sea.'],
  ['LOST', 'Sense of time, last seen at the start of the shire meeting. If found, please hand to the chair, who also needs one.'],
  ['FOUND', 'One (1) left boot, near the road, pointing east. Owner may collect it from the porch, or may send the right one so they can be together.'],
  ['FOR SALE', 'Encyclopaedia set, volumes A to Mabel. Volumes Mac to Z lent to a man in Quilpie. Knowledge is now alphabetically incomplete but very thorough about aardvarks.'],
  ['SWAP', 'Will swap one (1) jar of quince jam for any other jam. We have had a good year for quinces. We have had enough of it.'],
  ['WANTED', 'Second opinion on the sky. First opinion (ours) is “blue, mostly”, but we would welcome a reader’s view.'],
  ['LETTERS', '“Dear Editor, why do you only print good news? Yours, DISPATCH.” Dear DISPATCH, the bad news has its own papers. There are plenty of them and they are in colour.'],
  ['LETTERS', '“Dear Editor, the crossword has not been printed for nine years. Yours, Merv.” The crossword is the empty paddock behind the shed. 1 Across: grass.'],
  ['PUBLIC NOTICE', 'Bellwether Holdings advises that the warranty on your summer has expired. Customers who wish to extend it are invited to hold.'],
  ['ENGAGEMENTS', 'The pond and the water tank are pleased to announce nothing whatsoever. They have simply stood next to each other since the pond arrived, which the Courier considers the same thing.'],
  ['COMMUNITY CALENDAR', 'Monday: bins. Tuesday: not bins (see CORRECTION). Wednesday: tea. Thursday: town meeting, sandwiches. Friday: fish and chips, if fish. Weekend: sunset, both days, free entry.'],
  ['SITUATIONS VACANT', 'Paperboy. Must own a bicycle and be able to throw. Current incumbent is an automated correspondent with neither.'],
  ['PUBLIC NOTICE', 'Residents are asked not to dry their washing on Mabel. It works extremely well. That is not the point.'],
];

// Strips: each is three panels of [scene, speaker A line, speaker B line].
const STRIPS = [
  { title: 'Customer Loyalty', panels: [['At the only well for 400 km, a Bellwether Water stand.', 'One hundred per cent of our customers come back!', ''], ['A thirsty man with a bucket.', '', 'Is that the service?'], ['The clerk, smiling.', 'It’s the only well.', '']] },
  { title: 'Take-Home Pay', panels: [['A father and daughter watch a little train carry a sack of pay along a glass pipe.', 'Look sharp. Here comes my pay.', ''], ['The train rolls past PAYROLL and straight into COMPANY RENT.', '', 'Did you ever get to hold it?'], ['He gazes up, fondly.', 'Before they modernised.', '']] },
  { title: 'Independent Contractor', panels: [['A giant sign: 100 DAYS WITHOUT A WORKPLACE INJURY.', 'I fell off the gantry on Tuesday.', ''], ['The foreman pins a badge on him.', 'You were an independent contractor.', ''], ['The worker, bandaged.', 'Since when?', 'About halfway down.']] },
  { title: 'Full Coverage', panels: [['A lounge room with no roof. An insurance assessor with a clipboard.', 'I’d like to claim for my missing roof.', ''], ['The roof sits on top of the water tower down the street.', 'That’s it, up on the water tower.', ''], ['The assessor crosses out the claim.', '', 'Good news. You’ve found it.']] },
  { title: 'Guests of Honour', panels: [['A grand ballroom. A host at the microphone.', 'Tonight’s dinner is for the working poor.', ''], ['He gestures grandly.', 'Would our guests of honour please stand?', ''], ['A waitress holding a heavy tray.', '', 'We’ve been standing since four, sir.']] },
  { title: 'Solid Gold', panels: [['A swap-meet stall in January. Forty-four degrees. The stallholder turns an old watch over.', 'Solid gold.', ''], ['He tosses a toaster aside.', 'Scrap bin.', ''], ['He picks up a working desk fan, then lowers his voice.', 'Desk fan.', 'Who else knows you have this?']] },
  { title: 'Identity', panels: [['A terminal at the Bellwether office: PROVE YOU’RE HUMAN.', '', 'I’ve forgotten my password.'], ['The terminal thinks.', '', ''], ['The screen lights up: IDENTITY CONFIRMED.', 'Only a human would forget.', '']] },
  { title: 'Lovely Light', panels: [['An agent shows a buyer round a cottage with a large hole in one wall.', 'Lovely afternoon light.', ''], ['The buyer squints at the hole.', '', 'South-facing?'], ['A man’s face appears in the hole.', 'Frank-facing.', 'I’m away in February.']] },
  { title: 'Local Produce', panels: [['A seaside shack. A sign: CLAM CHOWDER.', '', 'Is the chowder local?'], ['Out in the fog, something with a hundred legs stirs.', '', ''], ['The cook leans in.', 'Keep your voice down.', '']] },
  { title: 'Delivery', panels: [['A courier stands at a farm gate. There is nothing else for a hundred kilometres.', '', ''], ['He sets a parcel down in front of a cow.', '', ''], ['The card on the gate reads: LEFT WITH NEIGHBOUR.', '', '']] },
  { title: 'Terms & Conditions', panels: [['A clerk at the Bellwether counter with a stack of forms.', '', 'Can I refuse them all?'], ['The clerk smiles and presses a big green ACCEPT ALL button.', 'Of course.', ''], ['A ladder descending into an endless archive.', 'Here’s your ladder.', '']] },
  { title: 'Community Art', panels: [['A country gallery. A huge mural.', 'Every artist in town contributed to this painting.', ''], ['A visitor, keen.', '', 'Can I meet them?'], ['The guide looks over at the sausage sizzle.', 'He’s just doing the onions.', '']] },
  { title: 'Public Lake', panels: [['A sign: PUBLIC LAKE. Behind it, a fence round the whole lake.', '', ''], ['Two hikers look through the wire.', '', 'Which bit is public?'], ['The ranger, proudly.', 'The view.', '']] },
  { title: 'Fresh Air', panels: [['A vending machine in the desert: BELLWETHER AIR, NOW 20% MORE AIR.', '', 'What was in it before?'], ['A clerk polishes the machine lovingly.', 'Mostly air.', ''], ['The customer takes a deep breath out in the open.', '', 'That one’s free, though.']] },
  { title: 'Open Plan', panels: [['An agent stands on a bare concrete slab. No walls, no roof.', 'Open-plan living.', ''], ['The buyer turns a full circle.', '', 'Where’s the house?'], ['The agent beams.', 'That’s the plan.', '']] },
  { title: 'Rainfall', panels: [['A farmer at the Bellwether counter, holding a soggy hat.', '', 'It rained last night!'], ['The clerk pulls out a long printed bill.', 'It did.', ''], ['The bill reads: PRECIPITATION, 4 MM, PREMIUM.', 'It’s on your account.', '']] },
  { title: 'Loyalty Card', panels: [['At the Galah Roadhouse counter, a card with nine pie stamps out of ten.', 'One more and your tenth pie’s free.', ''], ['The customer eyes the last pie in the warmer.', '', 'When was that one baked?'], ['The cook checks a yellowed calendar.', 'It’s the free one.', '']] },
  { title: 'Neighbourhood Watch', panels: [['A sign: NEIGHBOURHOOD WATCH. Behind it, open plain to the horizon.', '', ''], ['A man on a deckchair, binoculars up.', '', 'Anything?'], ['His wife, knitting.', 'The Hendersons have bought a gate.', '']] },
  { title: 'Customer Feedback', panels: [['A Bellwether robot at a cottage door, clipboard out.', 'How would you rate your recent blackout, one to five?', ''], ['The farmer looks past it at Mabel, humming.', '', 'We didn’t have one.'], ['The robot drops the form into a shredder on its chest.', 'Thank you. Your feedback matters.', '']] },
  { title: 'Postcode', panels: [['A postman with one letter stands at the edge of a vast salt lake.', '', 'Is this the right address?'], ['A dusty sign at the edge: WELCOME.', '', ''], ['He tucks the letter under a rock.', 'Close enough.', '']] },
  { title: 'Low Mileage', panels: [['A salesman pats an old sedan at the top of a hill.', 'Only eleven kilometres on it.', ''], ['The road behind it runs steeply down to a dam.', '', 'Does it run?'], ['He nods.', 'Downhill.', '']] },
];

// Signals heard on the old wireless overnight.
const SIGNALS = [
  ['0214', '7.215 MHz', 'A woman’s voice counting backwards from ninety in Italian. Stopped at forty-one. Resumed at forty-one the next night. It is a bread recipe, and the bread is resting.'],
  ['0330', '4.050 MHz', 'Morse, very slow: ALL WELL AT STATION FOUR. Repeated until dawn. Stations One to Three have asked him to stop.'],
  ['2310', '11.940 MHz', 'Somebody playing the piano, badly but with feeling. The same song three times. By the third it was nearly a different song.'],
  ['0105', '6.810 MHz', 'A weather report for a place called Lamb’s Creek. Sunny, light winds. There is no Lamb’s Creek on any map in the shed. It sounds lovely.'],
  ['0440', '9.300 MHz', 'Bellwether Holdings hold music, which has been playing for eleven years. Your call is important to them.'],
  ['2250', '3.725 MHz', 'Two voices arguing about a footy final from 1977. One says it was a goal. The other says it was touched. They have both brought sandwiches.'],
  ['0001', '5.555 MHz', 'A very clear silence, then a sip, then a biscuit. The announcer does not know the microphone is on. Nobody has liked to ring.'],
  ['0315', '8.120 MHz', 'A child reading the shipping forecast from memory. Every ship is fine. Every sea is moderate. Then a parent, then bed.'],
  ['0200', '2.400 MHz', 'Numbers, in English: 4, 12, 4, 12, 9. Then: “Tell Margie the chooks are fine.” It is the lamington order, and Margie is pleased.'],
  ['2340', '10.010 MHz', 'Dogs. Several dogs, barking happily, somewhere with a lot of echo. The kelpie listened with her head on one side and did not comment.'],
  ['0410', '7.777 MHz', 'A truckie near Marla singing all of side one. He does the guitar parts as well. He took a request from a man in Hay.'],
  ['0130', '6.200 MHz', 'Someone whistling, walking. Footsteps on gravel. A gate. Then the same gate again, being shut properly.'],
];

// On this day, in a year nobody wrote down.
const ONTHISDAY = [
  'A tram in Adelaide reached the end of the line and, the driver being deep in conversation, kept going a little way into a park.',
  'A tennis ball was hit so high at a country club in Bowral that it has not, on the best available evidence, come down.',
  'The weather bureau issued its shortest forecast on record: “Changeable.” It was correct.',
  'A letter was posted at Broken Hill marked “Urgent”. It is still on its way.',
  'Bellwether Holdings registered the trademark “Tomorrow”, and began charging for it the following day.',
  'A choir in Ballarat sang the national anthem and, being unsure of the second verse, as usual, hummed.',
  'A lawnmower in Wagga Wagga was started on the first pull. Nobody believed it then and nobody believes it now.',
  'A man in Darwin said “it can’t get any hotter”. It did.',
  'The lights went on in the shed at 2 a.m., and then, for the first time without a cord, stayed on.',
  'The final episode of a long-running radio serial was broadcast. It ended on a cliffhanger. The cliff has been heritage listed.',
  'Mabel was switched on. The whole district came to watch. Nothing exploded, and several people asked for their money back.',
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
  return `<figure class="np-strip"><figcaption><b>OVER THE BACK FENCE</b> <i>${esc(s.title)}</i></figcaption><div class="np-panels">${s.panels.map(panel).join('')}</div><div class="np-credit">${esc(src)}</div></figure>`;
}

function edition(dayIndex, { latest, weather, farm }) {
  const R = seeded(dayIndex + 7);
  const date = new Date(dayIndex * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const issue = dayIndex - 20000;
  const lead = deal([...LEADS, ...MORE_LEADS], dayIndex, 1, 1)[0];
  const smalls = deal([...SMALLS, ...MORE_SMALLS], dayIndex, 5, 2);
  const notices = deal([...NOTICES, ...MORE_NOTICES], dayIndex, 3, 3);
  const st = deal([...STRIPS, ...MORE_STRIPS], dayIndex, 1, 4)[0];
  const ad = ADS[(dayIndex + 2) % ADS.length];
  const src = imgSrc(ad.file);
  // The reader's own farm: what happened that day, and in today's edition a couple of stories about it as it stands.
  let farmItem = farmStories(farm && farm.news, 'courier', dayIndex, latest)
    .map(([h, b]) => `<article class="np-small np-farm"><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`).join('');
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
  const signals = deal([...SIGNALS, ...MORE_SIGNALS], dayIndex, 2, 5);
  const otd = deal([...ONTHISDAY, ...MORE_ONTHISDAY], dayIndex, 1, 6)[0];
  const [ask, answer] = deal(ADVICE, dayIndex, 1, 7)[0];
  const [about, letter, from] = deal(LETTERS, dayIndex, 1, 8)[0];
  const moon = moonPhase(date);
  const fuelLine = latest && farm && typeof farm.fuelH === 'number'
    ? 'Mabel: humming'
    : 'Mabel: humming';
  const wxText = latest && weather ? WX[weather] || (ODD[weather] && `${ODD[weather].name}. ${ODD[weather].quip}`) || WX.clear : WX[['clear', 'fair', 'clear', 'overcast', 'haze'][Math.floor(R() * 5)]];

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
      <aside class="np-wx"><h4>THE WEATHER</h4><p>${esc(wxText)}</p><p class="np-wxt">Top ${temp}° · Glow: faint · Galahs: scattered</p></aside>
      <aside class="np-signals"><h4>SIGNALS RECEIVED</h4>${signals.map(([t, f, b]) => `<p><span class="np-sig">${esc(t)}h · ${esc(f)}</span> ${esc(b)}</p>`).join('')}<p class="np-sigfoot">The Courier listens every night. If this is you, please say more.</p></aside>
      <figure class="np-ad"><img src="${src}" alt="${esc(ad.name)} advertisement" loading="lazy"><figcaption>${esc(ad.line)}</figcaption></figure>
      ${notices.map(([h, b]) => `<article class="np-notice"><h5>${esc(h)}</h5><p>${esc(b)}</p></article>`).join('')}
      <article class="np-notice"><h5>LETTERS: ${esc(about)}</h5><p>“${esc(letter)}”</p><p><i>${esc(from)}</i></p></article>
      <article class="np-small np-ask"><h4>ASK DISPATCH</h4><p><i>“${esc(ask)}”</i></p><p>${esc(answer)}</p></article>
      <aside class="np-almanac"><h4>ALMANAC</h4><p>Moon: ${esc(moon)}<br>${esc(fuelLine)}<br>Kettle: on</p><h5>ON THIS DAY</h5><p>${esc(otd)}</p></aside>
    </div>
    ${strip(st, 'Drawn from the Courier’s archive. Artist unknown, presumed at lunch.')}
  </section>`;
}

// The whole paper: masthead, then today's edition and six back issues.
function renderCourier({ weather, farm, now = Date.now() } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, { latest: k === 0, weather, farm }));
  return `<div class="np">
    <header class="np-mast">
      <div class="np-ears"><span>PRICE: FREE<br>(HONESTY BOX)</span><span>CIRCULATION: 41<br>(AND A DOG)</span></div>
      <h1>The Inland Courier</h1>
      <div class="np-motto">“All the news there is.” · Est. 1911 · Printed daily, read by lunch</div>
    </header>
    ${eds.join('<div class="np-rule"></div>')}
    <footer class="np-foot">Written, typeset, printed and delivered by DISPATCH. If you have news, leave it at the Galah. If you have no news, that is also news.</footer>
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
