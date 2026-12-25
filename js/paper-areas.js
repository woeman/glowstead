// The papers' stories about the places further out (v1.6): a road opened, something put up, and a place
// with nothing left to find. Each runs on the day it happened, like the town's (paper-farm.js uses this).
// The people and the facts are in docs/stories.md.
import { DAY } from './paper-util.js';
import { AREAS, AREA_IDS } from './areas-data.js';

const OPENED = {
  creek: {
    courier: ['CREEK LOCATED', 'A creek has been found north of the sprinkler tower, running, and with every sign of having done so for some time. Asked why nobody had mentioned it, several residents said that they assumed everybody knew. The map at the council office has a coffee ring there.'],
    shout: ['THERE’S A CREEK! AN ACTUAL CREEK!', 'Wet and everything. It’s been up there the whole time behind the sprinkler tower. There’s a lady with a boat who’ll take you across for a biscuit. You could step over it. Nobody’s been game to tell her.'],
    hours: 'A creek has been discovered in the interior. The Concierge has written to ask whether it will be needing a boatman, and is told that it has Tilly.',
  },
  mine: {
    courier: ['MINE REOPENS, FOR VEGETABLES', 'The Second Thought Mine, closed in 1894 after what the company called a reflection, has been opened again. No gold is expected. Nance Dillon, who has been growing mushrooms in it, asks visitors to wipe their feet and to speak as they would in a nursery.'],
    shout: ['DOWN THE HOLE', 'The old mine’s open! It’s dark, it’s 19 degrees, and there’s a woman down there telling the cauliflowers a story. Albie Fitch reckons he’s close to something. He’s reckoned that for forty years.'],
    hours: 'We hear of a garden kept entirely underground, by lamplight, by a lady who dislikes the sun. The Concierge has asked if she takes guests.',
  },
  lake: {
    courier: ['ROAD REACHES LAKE; LAKE AWAY', 'The road west now goes all the way to Lake Perhaps, eighty kilometres across and at present without water. Captain Marsh received the first visitors on the foreshore and warned them about the undertow. Your correspondent thanked her, and stayed between the flags.'],
    shout: ['BEACH OPENS, 1,100 KM FROM SEA', 'Bring your togs! It’s all sand and no surf. There’s a boat, there’s a captain, and there’s a bloke called Ned who won’t tell anyone why he needs that many wheels.'],
    hours: 'A Captain Marsh has signalled us from the interior to ask about the tide. We have told her what ours is doing. She was very grateful.',
  },
};
const BUILT = {
  punt: {
    courier: ['FERRY SERVICE BEGINS', 'Tilly Quill’s landing has a rope, a bell and a timetable. The crossing of Long Drink Creek takes nine minutes. Your correspondent, being on wheels, was charged for a vehicle, and is keeping the ticket.'],
    shout: ['ALL ABOARD THE CREEK', 'Tilly’s got her landing. There’s a queue. There’s a queue to cross something that Trevor stepped over by accident in March.'],
  },
  stones: {
    courier: ['STONES PLACED WITH CARE', 'There are now stepping stones at the creek, so that Mr Moss can count frogs on the far side. The frogs have taken the stones. Mr Moss says it has made them a good deal easier to count.'],
    shout: ['FROGS GET PENTHOUSE', 'Reg spent a week lining up rocks and the frogs moved in before lunch. He’s wading. He’s never looked happier.'],
  },
  fox: {
    courier: ['CROPS ARRIVE BY AIR', 'A flying fox now carries the creek’s crop over the paddocks to the farm. It passes the Courier’s window at a quarter past the hour. On Tuesday’s run it was carrying a dog, who did not look down.'],
    shout: ['LOOK OUT BELOW', 'There’s a wire from the creek to the farm and it’s got a crate on it doing forty. The kelpie’s been twice. There’s a sign up now. The kelpie can’t read.'],
  },
  wheel: {
    courier: ['WHEEL TURNS', 'The big water wheel at Long Drink Creek was let go at first light. It considered the matter, and went round. By noon there was creek water in every paddock on the farm, and by evening people had brought chairs. It makes a low sort of hum. Several of those present found that they were humming too.'],
    shout: ['BIG WHEEL KEEPS ON TURNING', 'Six metres of timber and old bus, going round like it’s got somewhere to be. The whole farm’s perked up. There’s still a sign on one of the paddles that says “Please move down the back”.'],
    hours: 'On still nights the wireless picks up a hum from the interior, low and in time. The band has begun tuning to it.',
  },
  lamps: {
    courier: ['LIGHT AT BOTTOM OF TUNNEL', 'Forty lamps have been strung through the Second Thought Mine. Nance Dillon asked for them to be made dimmer, and then dimmer again, and says that they are now lovely and could be dimmer.'],
    shout: ['MINE GETS LIGHTS, REGRETS IT', 'You can see down there now. Turns out it was nicer not knowing how low the roof is.'],
  },
  cage: {
    courier: ['LIFT INSTALLED; RETURNS', 'The new cage at the mine went down on Monday with Mr Fitch in it, and came back up with Mr Fitch in it. Those watching agreed that this was the feature they had hoped for.'],
    shout: ['GOING DOWN', 'Lift’s in. One lever, two settings, no music. Albie’s offered to do the music.'],
  },
  skips: {
    courier: ['MINE RAILWAY RUNS TO TIME', 'Six ore skips are carrying mushrooms and onions up out of the mine and along to the farm. Mr Whitlow, of the Railway halt, was asked for a professional opinion. He took off his hat, looked at his watch, and could not speak for a moment.'],
    shout: ['CHOO CHOO, SORT OF', 'The skips are rolling. No engine, no driver, all downhill and somehow all uphill as well. Albie’s explained it. Didn’t help.'],
  },
  tearoom: {
    courier: ['TEA SERVED AT TWO HUNDRED FEET', 'The Underground Tea Room has opened in the big chamber of the Second Thought Mine. There are lace cloths, a harp, and a chandelier about which Mr Fitch will answer no questions. It is always twilight down there. A lady from two shires over stayed four hours, and said that it had felt like exactly enough.'],
    shout: ['CUCUMBER SANDWICHES IN A HOLE', 'It’s posh, it’s dark, and you can’t get a table till spring. BAZZA-9 asked if they do chips. They do “potato, in the French manner”. They do chips.'],
    hours: 'There is a tea room beneath a hill in the red country, lit like the hour before dinner. The Concierge knows a rival when he hears one, and has sent flowers.',
  },
  jetty: {
    courier: ['JETTY COMPLETED WELL BEFORE WATER', 'Lake Perhaps has a jetty. It is thirty metres long and stands two metres above the nearest thing to a wave, which is a crack. A man was fishing from it within the hour. He says that it’s early yet.'],
    shout: ['JETTY! NO, WE KNOW', 'Yes, there’s no water. Yes, she’s been told. Have you been out to the end of it at sundown, though? Shut up and go.'],
  },
  saltshed: {
    courier: ['SALT SHED OPENS; SECOND HALF UNDISCLOSED', 'Mr Sparrow has a shed at last for the pink salt, the white, and a kind that he calls assorted. A canvas covers whatever is in the other half. It has wheels, and by the look of it, arms.'],
    shout: ['IT’S A SOFA', 'We looked. Ned’s got a racing sofa. Three seats, one owner, goes like stink.'],
  },
  yacht: {
    courier: ['LAND YACHT PASSES GALAH AT SPEED', 'The lake’s crop now comes home by sail. The yacht was seen at the crossroads on Thursday doing something near sixty, with nobody aboard and its lights on. It indicated, which your correspondent thought showed good breeding.'],
    shout: ['BOAT ON ROAD', 'If you see a sail coming up behind you on the west road, pull over. It won’t. Dot’s asked for a horn and Ned’s fitted one. It plays the first bit of something.'],
  },
  light: {
    courier: ['LIGHT LIT', 'At dusk, eleven hundred kilometres from the nearest ship, the Perhaps Light was switched on. It went once round the whole sky. The town had come out to stand on the salt and see it, all forty-one, and the dog, and nobody said anything clever. Captain Marsh drew it when she was nine. She has kept the drawing.'],
    shout: ['LIGHTHOUSE WORKS, NOBODY RUNS AGROUND', 'She’s lit! You can read the paper by it in the car park, once every twelve seconds. Not one ship’s hit the lake since. Makes you think.'],
    hours: 'At four this morning, a new light showed low in the west, where there is no coast. A ship in the harbour gave it a long blast on her horn. Her captain says that it seemed the polite thing to do.',
  },
};
const ALL = {
  creek: {
    courier: ['SURVEY FINISHED', 'After thirty-eight years Mr Moss has completed the Long Drink Survey, and pinned it up at the Galah. Your correspondent has read every page. It is about frogs, and by the end you would not say that it was only about frogs.'],
    shout: ['REG IS DONE', 'He’s counted the lot. He put his pencil down on the bar, and Dot’s framed it.'],
  },
  mine: {
    courier: ['HAROLD VINDICATED', 'A drawing in the lid of a 1911 lunch tin has been found to match, colour for colour, a wall of opal uncovered this week at the mine. Harold Pratt told nobody. It is thought that he was waiting to be asked.'],
    shout: ['HAROLD WAS RIGHT', 'A hundred-odd years late, but: sorry, Harold. You did have a point. First round’s in your name.'],
  },
  lake: {
    courier: ['TIDE IN', 'On a still morning water came across Lake Perhaps, two centimetres deep and eighty kilometres wide, with the whole sky in it. The Perhaps moved by the width of a hand. Captain Marsh has entered it in the log as a voyage. The Courier concurs.'],
    shout: ['SHE FLOATED', 'The boat moved. We’re not making a joke about it. Flo was at the wheel.'],
    hours: 'A signal from the interior, received at breakfast: “Under way.” The whole dining room stood.',
  },
};

// dayOf(time) for everything that has happened out there, in the shape paper-farm.js wants.
export function areaStories(s) {
  const A = s.areas;
  if (!A) return [];
  const out = [];
  const add = (kind, t, words) => {
    if (!words || typeof t !== 'number') return;
    const x = { day: Math.floor(t / DAY), kind };
    for (const [k, v] of Object.entries(words)) x[k] = [v];
    out.push(x);
  };
  for (const id of AREA_IDS) {
    if (!A.open[id]) continue;
    add(`area-${id}`, A.open[id], OPENED[id]);
    for (const [b, t] of Object.entries(A.built[id] || {})) add(`area-${b}`, t, BUILT[b]);
    const got = Object.values(A.found[id] || {});
    if (got.length >= AREAS[id].secrets.length) add(`area-all-${id}`, Math.max(...got), ALL[id]);
  }
  return out;
}
