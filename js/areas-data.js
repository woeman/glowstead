// Further out (v1.5): three places past the farm, each with its own crops, people, buildings and
// secrets. This file is only the words and numbers, with no imports, so anything can use it.
// The rules are in areas.js, the screens in areas-ui.js and the places themselves in js/world/areas/.
// Facts about the people are in docs/stories.md.

export const AREA_BEDS = 12; // beds in a place once it's all opened up
export const START_BEDS = 4;
export const KEEPS = 3; // harvests a bed holds until somebody picks it

// growH: hours to a harvest. yield: how many. price: each. family: where the almanac files them.
export const AREA_CROPS = {
  // ---- Long Drink Creek
  billylily: { area: 'creek', name: 'Billy Lily', growH: 6, yield: 12, price: 4, glow: '#ffd0a0', blurb: 'Boils its own water. Bring a cup and don’t rush it.' },
  cordialcane: { area: 'creek', from: 'punt', name: 'Cordial Cane', growH: 10, yield: 12, price: 7, glow: '#ff7a9a', blurb: 'Snap it and it pours. Red. Nobody has established what flavour red is.' },
  yabbage: { area: 'creek', from: 'stones', name: 'Yabbage', growH: 18, yield: 12, price: 13, glow: '#7ad8ff', blurb: 'Half cabbage, half yabby. Pick it from behind.' },
  platypea: { area: 'creek', secret: true, name: 'Platypea', growH: 30, yield: 10, price: 30, glow: '#b8ffcf', blurb: 'A pea with a bill. The first drawing was returned with a note saying “very funny”.' },
  // ---- The Second Thought Mine
  canarycap: { area: 'mine', name: 'Canary Cap', growH: 8, yield: 12, price: 8, glow: '#ffe45a', blurb: 'Yellow, cheerful, and goes quiet when the air’s bad. The air’s been lovely.' },
  coalflower: { area: 'mine', from: 'lamps', name: 'Coalflower', growH: 14, yield: 12, price: 15, glow: '#ff8a4a', blurb: 'Black outside, embers inside. Keeps its own dinner warm.' },
  opalonion: { area: 'mine', from: 'cage', name: 'Opal Onion', growH: 24, yield: 12, price: 26, glow: '#8af0e8', blurb: 'Every layer’s a different colour. You’ll cry, but you’ll be impressed.' },
  foolstruffle: { area: 'mine', secret: true, name: 'Fool’s Truffle', growH: 40, yield: 10, price: 60, glow: '#ffcf5a', blurb: 'Glitters. Isn’t gold. Is worth more than gold, which the fool knew all along.' },
  // ---- Lake Perhaps
  crispweed: { area: 'lake', name: 'Crispweed', growH: 10, yield: 12, price: 13, glow: '#a8f07a', blurb: 'Comes up already salted. You can’t have just one, and it won’t let you.' },
  flamingofig: { area: 'lake', from: 'jetty', name: 'Flamingo Fig', growH: 18, yield: 12, price: 25, glow: '#ff8ac0', blurb: 'Pink all through. Stands on one leg and won’t say why.' },
  seacucumber: { area: 'lake', from: 'saltshed', name: 'Inland Sea Cucumber', growH: 30, yield: 12, price: 42, glow: '#6affd0', blurb: 'Eleven hundred kilometres from the sea and not embarrassed.' },
  othermoon: { area: 'lake', secret: true, name: 'The Other Moon', growH: 48, yield: 10, price: 95, glow: '#e8ecff', blurb: 'Rises out of the salt about bedtime. The first moon has been told.' },
};
export const AREA_CROP_IDS = Object.keys(AREA_CROPS);

// The people out there. They're among the forty-one; they just don't come in much.
export const FURTHER_FOLK = {
  tilly: { name: 'Tilly', full: 'Tilly Quill', role: 'runs the punt', colour: '#5ab0a0', area: 'creek' },
  reg: { name: 'Reg', full: 'Reg Moss', role: 'counts the frogs', colour: '#8aa850', area: 'creek' },
  nance: { name: 'Nance', full: 'Nance Dillon', role: 'grows things in the dark', colour: '#c8b0d8', area: 'mine' },
  albie: { name: 'Albie', full: 'Albie Fitch', role: 'fossicker, unlucky', colour: '#d89048', area: 'mine' },
  flo: { name: 'Flo', full: 'Captain Flo Marsh', role: 'skipper, dry lake', colour: '#5a8ad8', area: 'lake' },
  ned: { name: 'Ned', full: 'Ned Sparrow', role: 'rakes salt, goes fast', colour: '#e8866a', area: 'lake' },
};

// needs: the place in town that has to be up first. cash and goods open the road.
// builds go up in order: two open more beds and a new crop, one brings everything home by itself, and
// the last is the big one, which helps the whole farm.
// secrets: when is anything, 'night', 'grey' (cloud over), 'dust', built: a place, or picked: how many.
export const AREAS = {
  creek: {
    name: 'Long Drink Creek', short: 'The creek', needs: 'pump', cash: 2500, goods: { wheat: 60, saltbush: 40 },
    where: 'North, past the sprinkler tower, where the green goes on without us.',
    text: 'Jan followed a pipe to see where it went, and it went to a creek. Real water, all year, and nobody had mentioned it because nobody had been asked.',
    done: 'There’s a woman in a flat boat, poling herself across a creek you could step over. She’d like to see your ticket.',
    beds: 'pools', bed: 'Pool', people: ['tilly', 'reg'], crops: ['billylily', 'cordialcane', 'yabbage', 'platypea'],
    builds: [
      { id: 'punt', name: 'Tilly’s landing', cash: 1500, goods: { billylily: 120 }, opens: 4, perk: 'Opens four more pools, and Cordial Cane.',
        text: 'A proper landing, with a rope and a bell. The crossing takes nine minutes. Stepping over takes one, but you don’t get a biscuit.', done: 'Tilly has printed a timetable. It says “When”.' },
      { id: 'stones', name: 'Stepping stones', cash: 3000, goods: { billylily: 300, cordialcane: 140 }, opens: 4, perk: 'Opens the last four pools, and Yabbage.',
        text: 'Reg needs to reach the far bank without disturbing anybody. By anybody he means frogs.', done: 'The frogs have moved onto the stones. Reg goes round.' },
      { id: 'fox', name: 'The flying fox', cash: 5000, goods: { cordialcane: 400, yabbage: 260 }, brings: true, perk: 'Everything ripe at the creek comes home to the crate by itself.',
        text: 'Two poles, one wire and a crate on a pulley, all the way back to the farm. The kelpie has asked for a go.', done: 'The first crate came over with the crop in it. The second came over with the kelpie in it.' },
      { id: 'wheel', name: 'The big water wheel', cash: 12000, goods: { billylily: 4500, cordialcane: 3500, yabbage: 2800 }, wonder: true, perk: 'Creek water in every paddock: the whole farm grows 10% faster, for good.',
        text: 'Six metres across, made of silky oak and old bus. It’ll lift enough water for the whole farm and hum while it does it.', done: 'It turned once, thought about it, and hasn’t stopped. You can hear it from the verandah, going round.' },
    ],
    secrets: [
      { id: 'bottle', name: 'The bottle', when: {}, clue: 'Something keeps tapping on the bank. It’s polite, but it’s persistent.', text: 'A bottle with a note in it. “If found, please return to the creek.” You do the right thing and throw it back. It’ll be here tomorrow.' },
      { id: 'thong', name: 'The other thong', when: {}, clue: 'Merv’s been wearing one thong since January. He says the other one’s “upstream”.', text: 'A left thong, size nine, parked neatly on the mud. Something has laid eggs in it. You decide Merv can wait.' },
      { id: 'bell', name: 'The drowned bell', when: { built: 'punt' }, clue: 'Once Tilly’s landing is up, listen. There’s her bell, and then there’s another one, underneath.', text: 'A brass school bell on the creek bed, still swinging. When the current picks up it rings for lunch. The yabbies go in.' },
      { id: 'other', name: 'The column headed “Other”', when: { night: true }, clue: 'Reg’s survey has a column headed “Other”. It’s been empty since 1988. Come after dark, he says, and bring a pencil.', text: 'It surfaces, looks at you, looks at Reg’s clipboard, and goes under. A platypus. Reg writes “1” and then has to sit down.' },
      { id: 'tinboat', name: 'The tin boat', when: { grey: true }, clue: 'There’s a boat down there that only comes up for air when the sun’s gone in.', text: 'A tin dinghy, upside down, full of ducks. They seem to be having a meeting. You put it back the way it was.' },
      { id: 'peg', name: 'The survey peg', when: { picked: 1500 }, clue: 'Tilly reckons the more you pick, the more the bank shows. There’s old wood under all that green.', text: 'A survey peg, grey as bone. Burnt into it: “N + J, 1957. Depth: plenty.” Nell looks at it for a while. “We only came for a paddle,” she says.' },
    ],
    all: { name: 'The Long Drink Survey, complete', text: 'Reg has finished. Thirty-eight years, one notebook, four pencils. The last page says “Frogs: all of them.” He’s posted it to the department. The department closed in 1991, so he’s put it up in the Galah, where people read it with their lunch.' },
  },
  mine: {
    name: 'The Second Thought Mine', short: 'The mine', needs: 'hall', cash: 20000, goods: { cordialcane: 250, yabbage: 250 },
    where: 'Under the red hill, down a hole with a door on it.',
    text: 'In 1894 a company dug for gold here, very fast, and then stopped to think. Everything they dropped is still down there, and somebody has been growing mushrooms in it.',
    done: 'You go down with a torch. A voice says, “Turn that off, love, you’ll wake the cauliflowers.”',
    beds: 'ledges', bed: 'Ledge', people: ['nance', 'albie'], crops: ['canarycap', 'coalflower', 'opalonion', 'foolstruffle'],
    builds: [
      { id: 'lamps', name: 'A string of lamps', cash: 10000, goods: { canarycap: 220 }, opens: 4, perk: 'Opens four more ledges, and Coalflower.',
        text: 'Forty bulbs on a wire, off Mabel’s spare line. Nance would like them dim. Dimmer. There.', done: 'They’re on. Nance is wearing sunglasses and being very brave about it.' },
      { id: 'cage', name: 'The lift cage', cash: 15000, goods: { canarycap: 500, coalflower: 260 }, opens: 4, perk: 'Opens the last four ledges, and Opal Onion.',
        text: 'It goes down to the lower drive. It also comes up, which is the part people ask about.', done: 'Albie went first. It took him down, waited, and brought him back. He tipped it.' },
      { id: 'skips', name: 'The skip line', cash: 25000, goods: { coalflower: 650, opalonion: 420 }, brings: true, perk: 'Everything ripe down the mine comes home to the crate by itself.',
        text: 'Six old ore skips on the original rails, going round and round on their own weight. Stan has sent a flag.', done: 'First skip up at 6.02. Stan came down to see it in, in the hat.' },
      { id: 'tearoom', name: 'The Underground Tea Room', cash: 60000, goods: { canarycap: 8000, coalflower: 6000, opalonion: 5000 }, wonder: true, perk: 'People come from all over and take something home: everything the farm sells fetches 10% more, for good.',
        text: 'In the big chamber, where the roof goes up out of sight. Lamps, lace and a chandelier Albie won’t explain.', done: 'Open ten till two. It’s always the same temperature and it’s always twilight. There’s a waiting list and a harp.' },
    ],
    secrets: [
      { id: 'lunch', name: 'Somebody’s lunch', when: {}, clue: 'There’s a tin on a ledge near the bottom of the ladder. It’s been there so long that people say hello to it.', text: 'A lunch tin, 1911. Inside, a very old sandwich and a note: “Come home, Harold. You have made your point.” You hope Harold did.' },
      { id: 'pitch', name: 'Twenty-two yards', when: {}, clue: 'Albie found a long flat bit with chalk marks on it. He measured it. He won’t say why he’s grinning.', text: 'A cricket pitch, chalked on the floor of the main drive. Twenty-two yards exactly. The scoreboard says the last man was out in 1902, “bad light”.' },
      { id: 'stars', name: 'The ceiling', when: { built: 'lamps' }, clue: 'Get some light along the drive, then look up. Nobody ever looks up in a mine.', text: 'Stars. Somebody painted the whole southern sky on the rock, right down to the small ones, in white lead and lamp black. In the corner it says “Night shift, 1898. We missed them.”' },
      { id: 'knocking', name: 'The knocking', when: { night: true }, clue: 'After dark something knocks in the lower drive. Three, then two. Nance knocks back, to be civil.', text: 'A loose pipe and a possum. The possum has learnt the knock, and he’s worked out that if he does it, Nance brings an apple.' },
      { id: 'urn', name: 'The urn', when: { built: 'cage' }, clue: 'At the bottom of the lift, behind the timber, there’s something warm. It isn’t supposed to be warm.', text: 'A tea urn, plugged into nothing you can find, still hot. The tag says “Switched on 4 May 1926. Do not switch off, it took ages.” You have a cup. It’s a bit stewed.' },
      { id: 'seam', name: 'What they were digging for', when: { picked: 2500 }, clue: 'The company stopped a metre short of something. The mushrooms haven’t stopped.', text: 'The roots have pushed the last bit of rock out, and behind it is opal. A whole wall, every colour there is, moving when you move. Albie looks at it for a long time. “Well,” he says, “leave it on.”' },
    ],
    all: { name: 'Harold’s point', text: 'Nance looked him up. Harold Pratt, went down in 1911 to prove there was something here. He came up for tea that night, like the note said, and never told anyone what he’d seen. He’d drawn it, though. It was in the lid of the tin. It’s the opal wall, in crayon, and he’s written “Told you.”' },
  },
  lake: {
    name: 'Lake Perhaps', short: 'The salt lake', needs: 'station', cash: 80000, goods: { coalflower: 400, opalonion: 400 },
    where: 'West until the ground runs out of ideas. You’ll know it. It’s white.',
    text: 'Eighty kilometres of salt with a jetty’s worth of optimism. It last had water in it in 1974, and there’s a boat waiting for it to do it again.',
    done: 'A woman in a captain’s hat looks at you through a telescope, from about four metres. “Ahoy,” she says. “Mind the water.” There isn’t any.',
    beds: 'pans', bed: 'Pan', people: ['flo', 'ned'], crops: ['crispweed', 'flamingofig', 'seacucumber', 'othermoon'],
    builds: [
      { id: 'jetty', name: 'The jetty', cash: 40000, goods: { crispweed: 300 }, opens: 4, perk: 'Opens four more pans, and Flamingo Fig.',
        text: 'Thirty metres of good hardwood out over nothing. Flo says you’ll be glad of it when the tide comes in.', done: 'Somebody’s already fishing off the end. He says they’re not biting.' },
      { id: 'saltshed', name: 'Ned’s salt shed', cash: 60000, goods: { crispweed: 700, flamingofig: 360 }, opens: 4, perk: 'Opens the last four pans, and Inland Sea Cucumber.',
        text: 'Pink salt, white salt and a sort Ned calls “assorted”. The other half of the shed is for the vehicle. Don’t ask about the vehicle.', done: 'He’s shown us the vehicle. It’s a sofa.' },
      { id: 'yacht', name: 'The land yacht', cash: 90000, goods: { flamingofig: 900, seacucumber: 540 }, brings: true, perk: 'Everything ripe at the lake comes home to the crate by itself.',
        text: 'A sail, three wheels and a basket. When the wind’s right it does the run home in eleven minutes. When it’s wrong it does it anyway, backwards.', done: 'It came in past the Galah at sixty with nobody on board. Dot has asked for a horn.' },
      { id: 'light', name: 'The Perhaps Light', cash: 200000, goods: { crispweed: 12000, flamingofig: 9500, seacucumber: 7500 }, wonder: true, perk: 'You can see it from the coast. Orders pay 25% more, for good.',
        text: 'A lighthouse, eleven hundred kilometres from the nearest ship. Flo has the drawings. She’s had them since she was nine.', done: 'It came on at dusk and went right round the sky. At four in the morning a ship’s horn answered. Nobody can explain it. Flo didn’t try, she just saluted.' },
    ],
    secrets: [
      { id: 'oar', name: 'An oar', when: {}, clue: 'There’s a good oar standing straight up in the middle of nothing at all.', text: '“Property of the Perhaps.” Flo lost it overboard in 1994 and marked the spot on her chart. It hadn’t drifted. She’s delighted with her chart.' },
      { id: 'prints', name: 'Footprints', when: {}, clue: 'Somebody walked straight out across the salt. You can see where they went.', text: 'They go out for two hundred metres, stop, turn round once, and come back a bit quicker. There’s a sign where they stopped. It says “That’s far enough, Merv.”' },
      { id: 'fish', name: 'The queue', when: { built: 'jetty' }, clue: 'Have a look under the jetty once it’s up. Somebody got there first.', text: 'A fossil fish in the old lake bed, a hundred million years old, facing the jetty. Then another one behind it, and another. It’s a queue. They’ve been very patient.' },
      { id: 'star', name: 'One star too many', when: { night: true }, clue: 'After dark the wet salt does the sky all over again. Count them. There’s one extra.', text: 'You find it near the shore, low down and green. It isn’t a star. It’s Mabel, forty kilometres off, shining in a puddle. You stand there a bit longer than you need to.' },
      { id: 'flag', name: 'The finish line', when: { dust: true }, clue: 'When there’s dust about you can see a flag out there. When it settles, you can’t.', text: 'A chequered flag, a trestle table and a cup. “World Land Speed Record, Sofa Class.” There’s been one entrant since 1996, and he has come second.' },
      { id: 'tide', name: 'The tide table', when: { picked: 4000 }, clue: 'Flo keeps something under the crispweed. Pick enough of it and she’ll have to show you.', text: 'A tide table, in very neat ink. “High: 1974. Low: since. Next high: perhaps.” Under that she’s written, in pencil, “Worth being here for.”' },
    ],
    all: { name: 'The tide', text: 'On a still morning there was a line of silver along the far side, and it got closer. Two centimetres deep and eighty kilometres wide. The boat moved. About a hand’s width, and then it sat down again. Flo wrote it up in the log. “Under way, 6.14 am. Handled beautifully.”' },
  },
};
export const AREA_IDS = Object.keys(AREAS);
export const buildOf = (area, id) => AREAS[area].builds.find((b) => b.id === id);
export const secretOf = (area, id) => AREAS[area].secrets.find((x) => x.id === id);
