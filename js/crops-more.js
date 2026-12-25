// The big almanac: 58 crops on top of the first 22 in crops.js, eighty in all.
//   - Eight strays that nobody sells. Each turns up by itself while you farm (js/strays.js says how).
//   - Fifty crosses, bred at the splicing bench from two parents, up to five crosses deep.
// Prices aren't written here: crops.js works them out from growing time, size of harvest and how many
// crosses deep a crop is, so the whole lot stays in step. This file has no imports on purpose (the
// drop-ins checker reads it on its own).
// model is the plant shape the farm draws (js/world/beds.js), form a variation on it (a bottle-shaped
// gourd, a long root, fat pods), hang what a tree carries, and tall and
// wide stretch it, so two crops with one shape still stand differently in the paddock.
export const MORE_CROPS = {
  // ---------------------------------------------------------------- strays
  nightcap: {
    name: 'Nightcap Mushroom', growH: 14, yield: 4, seedsBack: 1, model: 'mushroom', stray: 'night', family: 'tuber',
    leaf: '#5a6a8a', fruit: '#5a78d8', glow: '#8ab0ff',
    blurb: 'Comes up when everyone else has gone to bed. Tastes like one more chapter.', hint: 'Comes up among whatever you pick after nine at night.',
  },
  gritmelon: {
    name: 'Grit Melon', growH: 40, yield: 3, seedsBack: 1, model: 'lantern', form: 'star', stray: 'dust', family: 'gourd', wide: 0.9,
    leaf: '#8a7a4a', fruit: '#c06a3a', glow: '#ffa060',
    blurb: 'Blew in. Has made itself at home. Rinse twice.', hint: 'Blows in while you’re picking in a dust haze or a red storm.',
  },
  billabonglily: {
    name: 'Billabong Lily', growH: 20, yield: 4, seedsBack: 1, model: 'lily', stray: 'wet', family: 'root',
    leaf: '#3f8a6a', fruit: '#ffd0e8', glow: '#ffb8e0',
    blurb: 'Sulks unless its feet are wet. The root is the good part.', hint: 'Follows a slow crop that was kept watered nearly all its life.',
  },
  paddocktruffle: {
    name: 'Paddock Truffle', growH: 60, yield: 3, seedsBack: 1, model: 'cabbage', stray: 'rich', family: 'tuber', tall: 0.7,
    leaf: '#4a5a34', fruit: '#8a6048', glow: '#e0a878',
    blurb: 'Worth a fortune in the city. The kelpie has asked for a percentage.', hint: 'Hides under anything grown in rich soil. Beans make soil rich.',
  },
  gossipfern: {
    name: 'Gossip Fern', growH: 9, yield: 4, seedsBack: 1, model: 'fern', stray: 'mixed', family: 'herb',
    leaf: '#4f9a5a', fruit: '#b8ff9a', glow: '#b8ff9a',
    blurb: 'Leans towards conversations. Knows about the fence.', hint: 'Grows where three different crops can talk over the one it sprouts beside.',
  },
  leftoverbean: {
    name: 'Leftover Bean', growH: 12, yield: 4, seedsBack: 1, model: 'vine', stray: 'pan', family: 'legume', tall: 0.8,
    leaf: '#7a8a4a', fruit: '#d8a05a', glow: '#ffd08a',
    blurb: 'Was stuck to the pan. Dot planted it out of spite. It thrived.', hint: 'Stuck to the bottom of Dot’s pan after a Paddock Surprise.',
  },
  dropgourd: {
    name: 'Drop Gourd', growH: 84, yield: 3, seedsBack: 1, model: 'lantern', stray: 'giant', family: 'gourd', wide: 1.15,
    leaf: '#3a6a3a', fruit: '#8ac04a', glow: '#d0ff7a',
    blurb: 'Fell eleven metres and landed the right way up. Wear a hat.', hint: 'Lands among the windfalls you gather under a giant.',
  },
  oldreliable: {
    name: 'Old Reliable', growH: 48, yield: 6, seedsBack: 2, model: 'grain', stray: 'miles', family: 'grain', tall: 1.15,
    leaf: '#a08a4a', fruit: '#d8a84a', glow: '#ffd88a',
    blurb: 'The wheat your grandfather would have grown, if he’d stuck at it.', hint: 'Turns up for farmers who have picked five hundred plants.',
  },

  // ---------------------------------------------------------------- first crosses
  esplanade: {
    name: 'Esplanade Cress', growH: 2, yield: 4, seedsBack: 1, model: 'fern', parents: ['zipcress', 'saltbush'], family: 'herb', tall: 0.7,
    leaf: '#6fae7a', fruit: '#c8ffd0', glow: '#c8ffd0',
    blurb: 'Walks up and down in the evening, looking at the other cress.', hint: 'Something quick that has been to the beach.',
  },
  chatterbean: {
    name: 'Chatterbean', growH: 5, yield: 4, seedsBack: 1, model: 'vine', parents: ['zipcress', 'rattlebean'], family: 'legume', tall: 0.75,
    leaf: '#6aa04a', fruit: '#d0f05a', glow: '#e8ff7a',
    blurb: 'Never stops. Lovely on toast, once it’s finished its point.', hint: 'A rattle, sped up until it’s nearly talking.',
  },
  noodlegrass: {
    name: 'Two-Minute Noodlegrass', growH: 6, yield: 6, seedsBack: 1, model: 'grain', parents: ['zipcress', 'wheat'], family: 'grain', tall: 0.75,
    leaf: '#b0a85a', fruit: '#ffe89a', glow: '#fff0b0',
    blurb: 'Comes up as noodles. The flavour sachet is a separate plant.', hint: 'Wheat in a tearing hurry.',
  },
  impatient: {
    name: 'Impatient Spud', growH: 7, yield: 3, seedsBack: 1, model: 'duskspud', parents: ['zipcress', 'duskspud'], family: 'tuber', tall: 0.85,
    leaf: '#7a9a3a', fruit: '#ffe07a', glow: '#ffe88a',
    blurb: 'Digs itself up. Stands at the gate with its bag packed.', hint: 'A potato that can’t wait for dusk.',
  },
  torchcarrot: {
    name: 'Torch Carrot', growH: 14, yield: 3, seedsBack: 1, model: 'sparkbeet', form: 'taper', parents: ['zipcress', 'lantern'], family: 'root', tall: 1.25,
    leaf: '#4f8a3a', fruit: '#ff8a2a', glow: '#ffb050',
    blurb: 'Handy in a blackout. Has caused two.', hint: 'A lantern small and quick enough for a pocket.',
  },
  picklebeet: {
    name: 'Pickled Beet', growH: 9, yield: 4, seedsBack: 1, model: 'sparkbeet', parents: ['saltbush', 'sparkbeet'], family: 'root', wide: 1.1,
    leaf: '#6a8a4a', fruit: '#8a2a5a', glow: '#e060a0',
    blurb: 'Grows already pickled. Nobody has found the jar.', hint: 'Leave a beet in something salty.',
  },
  boardwalk: {
    name: 'Boardwalk Bean', growH: 11, yield: 4, seedsBack: 1, model: 'tree', hang: 'pods', parents: ['saltbush', 'rattlebean'], family: 'legume', tall: 0.75, wide: 0.85,
    leaf: '#6f9a6a', fruit: '#8ae0c0', glow: '#a0ffe0',
    blurb: 'Creaks when you walk past. Sand in everything, including next year.', hint: 'Beans with a sea breeze through them.',
  },
  crackergrass: {
    name: 'Cracker Grass', growH: 16, yield: 6, seedsBack: 1, model: 'grain', parents: ['saltbush', 'wheat'], family: 'grain', tall: 0.9, wide: 1.15,
    leaf: '#a09a5a', fruit: '#f0d08a', glow: '#ffe8b0',
    blurb: 'Grows in sleeves of twenty. Three are always broken.', hint: 'What you’d put cheese on: grain, and a good pinch of salt.',
  },
  lighthouse: {
    name: 'Lighthouse Gourd', growH: 40, yield: 4, seedsBack: 1, model: 'lantern', form: 'bottle', parents: ['saltbush', 'lantern'], family: 'gourd', tall: 1.15,
    leaf: '#4a7a5a', fruit: '#f0f0e0', glow: '#fff8d0',
    blurb: 'Flashes every nine seconds. The nearest ship is 900 kilometres away and has been warned.', hint: 'A big light, for a coast we haven’t got.',
  },
  jumpswede: {
    name: 'Jump-Start Swede', growH: 26, yield: 4, seedsBack: 1, model: 'cabbage', parents: ['sparkbeet', 'duskspud'], family: 'root',
    leaf: '#5a7a6a', fruit: '#c080ff', glow: '#d0a0ff',
    blurb: 'Will start a ute. Won’t start a conversation.', hint: 'The two things in the first paddock most like a car battery: one sparks, one’s heavy.',
  },
  bingobean: {
    name: 'Bingo Bean', growH: 45, yield: 5, seedsBack: 1, model: 'vine', form: 'fat', parents: ['rattlebean', 'lantern'], family: 'legume', tall: 1.1,
    leaf: '#4a7a3a', fruit: '#ffb03a', glow: '#ffd070',
    blurb: 'Rattles, lights up, then reads out a number. Legs eleven.', hint: 'Something that rattles, with a light that comes on.',
  },
  dumpling: {
    name: 'Dumpling Spud', growH: 28, yield: 5, seedsBack: 1, model: 'duskspud', parents: ['wheat', 'duskspud'], family: 'tuber', wide: 1.2,
    leaf: '#7a8a4a', fruit: '#fff0d0', glow: '#fff0d0',
    blurb: 'A potato in its own pastry. There’s nothing left to improve.', hint: 'Wrap a potato in flour and see if it minds.',
  },
  nightyam: {
    name: 'Nightlight Yam', growH: 84, yield: 4, seedsBack: 1, model: 'flower', parents: ['duskspud', 'lantern'], family: 'tuber', tall: 0.85,
    leaf: '#4a6a4a', fruit: '#ffd8a0', glow: '#ffdca8',
    blurb: 'Soft enough to sleep beside. Grown men have asked for one.', hint: 'Dusk, and a lamp left on for whoever’s still out.',
  },
  fairybread: {
    name: 'Fairy Bread Wheat', growH: 20, yield: 5, seedsBack: 1, model: 'grain', parents: ['sherbetpea', 'wheat'], family: 'grain', tall: 0.85,
    leaf: '#a0b06a', fruit: '#ff9ac8', glow: '#ffc0e0',
    blurb: 'Hundreds and thousands, straight off the stalk. Cut into triangles or don’t bother.', hint: 'A spring crop that fizzes, on something you’d butter.',
  },
  matinee: {
    name: 'Matinee Corn', growH: 30, yield: 5, seedsBack: 1, model: 'corn', parents: ['embercorn', 'sparkbeet'], family: 'grain', tall: 0.9,
    leaf: '#8a9a3a', fruit: '#fff0a0', glow: '#fff4b0',
    blurb: 'Pops on warm afternoons. Usually during the quiet bit.', hint: 'Autumn’s warm corn, plus a bit of a jolt.',
  },
  brainfreeze: {
    name: 'Brain-Freeze Beet', growH: 13, yield: 4, seedsBack: 1, model: 'sparkbeet', parents: ['frostradish', 'sparkbeet'], family: 'root', tall: 0.9,
    leaf: '#5a8a9a', fruit: '#6ad0ff', glow: '#a0e8ff',
    blurb: 'Eat it slowly. Nobody has.', hint: 'The coldest root and the sparkiest one.',
  },
  oasis: {
    name: 'Oasis Melon', growH: 54, yield: 4, seedsBack: 1, model: 'lantern', form: 'melon', parents: ['miragemelon', 'saltbush'], family: 'gourd', wide: 1.1,
    leaf: '#3f8a5a', fruit: '#3ac0a0', glow: '#80ffe0',
    blurb: 'You can see it from the highway. It’s even still there when you arrive.', hint: 'A summer melon that isn’t quite there, with a little green round the edge.',
  },
  eskymint: {
    name: 'Esky Mint', growH: 10, yield: 5, seedsBack: 1, model: 'fern', parents: ['frostradish', 'saltbush'], family: 'herb',
    leaf: '#5aa08a', fruit: '#d0fff0', glow: '#c0fff0',
    blurb: 'Keeps the lid down and the drinks cold. Do not sit on it.', hint: 'Winter in the bottom of a beach bag.',
  },
  smoko: {
    name: 'Smoko Bean', growH: 15, yield: 4, seedsBack: 1, model: 'tree', hang: 'pods', parents: ['embercorn', 'rattlebean'], family: 'legume', tall: 0.8,
    leaf: '#7a7a3a', fruit: '#e06a2a', glow: '#ff9a5a',
    blurb: 'Stops growing at ten o’clock for fifteen minutes. It’s in the award.', hint: 'Something warm in autumn, and a rattle to call everybody in.',
  },
  showbag: {
    name: 'Showbag Bean', growH: 50, yield: 4, seedsBack: 1, model: 'vine', form: 'fat', parents: ['sherbetpea', 'miragemelon'], family: 'legume',
    leaf: '#5a8a5a', fruit: '#ff6aa0', glow: '#ff9ac8',
    blurb: 'Mostly packaging. You’ll want another one anyway.', hint: 'Spring’s fizz and summer’s empty promise.',
  },
  coldchip: {
    name: 'Cold Chip Spud', growH: 32, yield: 5, seedsBack: 1, model: 'duskspud', parents: ['frostradish', 'duskspud'], family: 'tuber',
    leaf: '#6a8a6a', fruit: '#f0e0a0', glow: '#fff0b8',
    blurb: 'Cold chips. Somehow still the best ones.', hint: 'A potato left out on a winter’s night.',
  },
  bedside: {
    name: 'Bedside Toadstool', growH: 30, yield: 4, seedsBack: 1, model: 'mushroom', parents: ['nightcap', 'lantern'], family: 'tuber', tall: 1.3,
    leaf: '#6a5a4a', fruit: '#ff9a6a', glow: '#ffc090',
    blurb: 'Bright enough to read by. Finishes your book first.', hint: 'A mushroom that comes up at night, and a lamp.',
  },
  crumpet: {
    name: 'Midnight Crumpet', growH: 24, yield: 5, seedsBack: 1, model: 'mushroom', parents: ['nightcap', 'wheat'], family: 'grain', wide: 1.25, tall: 0.75,
    leaf: '#8a7a5a', fruit: '#f0b86a', glow: '#ffd89a',
    blurb: 'The holes are already in it. Butter finds its own way.', hint: 'Bread, made by something that keeps late hours.',
  },
  cementbean: {
    name: 'Cement Mixer Bean', growH: 48, yield: 4, seedsBack: 1, model: 'tree', hang: 'pods', parents: ['gritmelon', 'rattlebean'], family: 'legume',
    leaf: '#6a7a6a', fruit: '#b0b0a8', glow: '#e0e8e0',
    blurb: 'Turns over every four hours. Do not add water. Do not lean on it.', hint: 'Grit, and something to rattle it round in.',
  },
  carnivallily: {
    name: 'Swimming Carnival Lily', growH: 18, yield: 4, seedsBack: 1, model: 'lily', parents: ['billabonglily', 'saltbush'], family: 'herb',
    leaf: '#4a9a8a', fruit: '#7ac8ff', glow: '#a0dcff',
    blurb: 'Everyone gets a ribbon. Most of them are for having a go.', hint: 'A lily that likes water, and the smell of the pool kiosk.',
  },
  poshspud: {
    name: 'Posh Spud', growH: 44, yield: 3, seedsBack: 1, model: 'flower', parents: ['paddocktruffle', 'duskspud'], family: 'tuber', tall: 0.7,
    leaf: '#5a6a4a', fruit: '#c8a0ff', glow: '#dcc0ff',
    blurb: 'Went to boarding school in the good soil. Mentions it.', hint: 'An ordinary potato that has met a truffle.',
  },
  partyline: {
    name: 'Party Line Beet', growH: 12, yield: 4, seedsBack: 1, model: 'sparkbeet', parents: ['gossipfern', 'sparkbeet'], family: 'root', tall: 1.1,
    leaf: '#4f8a5a', fruit: '#ff5a7a', glow: '#ff8aa8',
    blurb: 'Picks up other people’s phone calls. Hums over the good bits.', hint: 'A fern that listens in, wired up to something electric.',
  },
  bubblevine: {
    name: 'Bubble-and-Squeak Vine', growH: 18, yield: 5, seedsBack: 1, model: 'vine', parents: ['leftoverbean', 'wheat'], family: 'legume', wide: 1.15,
    leaf: '#6a8a3a', fruit: '#c0d86a', glow: '#e0ff9a',
    blurb: 'Better the next day. It is always the next day.', hint: 'Yesterday’s beans, on toast.',
  },
  chandelier: {
    name: 'Chandelier Gourd', growH: 90, yield: 4, seedsBack: 1, model: 'lantern', form: 'star', parents: ['dropgourd', 'lantern'], family: 'gourd', wide: 1.2, tall: 1.1,
    leaf: '#4a5a3a', fruit: '#ffe0a0', glow: '#fff0c0',
    blurb: 'Won’t hang in a shed. It did ask to see the ballroom.', hint: 'One that fell from a great height, and one with all the lights on.',
  },
  roastparsnip: {
    name: 'Sunday Roast Parsnip', growH: 36, yield: 4, seedsBack: 1, model: 'cabbage', parents: ['oldreliable', 'duskspud'], family: 'root', tall: 1.1,
    leaf: '#6a7a3a', fruit: '#f0c070', glow: '#ffd890',
    blurb: 'Only browns on the side facing the oven. Nobody’s told it where the oven is.', hint: 'Grandad’s wheat and a potato, sat at the same table.',
  },

  // ---------------------------------------------------------------- second crosses
  stormcabbage: {
    name: 'Storm Cabbage', growH: 26, yield: 3, seedsBack: 1, model: 'cabbage', parents: ['thunderbeet', 'moonbasil'], family: 'herb', wide: 1.2,
    leaf: '#4a6a8a', fruit: '#8aa0ff', glow: '#a8b8ff',
    blurb: 'Goes dark about an hour before the sky does. Bring the washing in.', hint: 'Thunder, under a moon.',
  },
  piecrust: {
    name: 'Pie Crust Wheat', growH: 32, yield: 5, seedsBack: 1, model: 'grain', parents: ['toastwheat', 'gravybean'], family: 'grain', wide: 1.2,
    leaf: '#8a6a34', fruit: '#e09a3a', glow: '#ffc060',
    blurb: 'Grows with the edges already crimped. Nobody planted the tin.', hint: 'It’s already toasted. All it needs is gravy.',
  },
  wirelessbean: {
    name: 'Wireless Bean', growH: 12, yield: 4, seedsBack: 1, model: 'vine', parents: ['staticcress', 'chatterbean'], family: 'legume', tall: 1.2,
    leaf: '#4a9a8a', fruit: '#8affc0', glow: '#a0ffd8',
    blurb: 'Gets two stations. One of them is Merv.', hint: 'Static, and somebody who won’t stop talking.',
  },
  headlight: {
    name: 'Headlight Spud', growH: 34, yield: 4, seedsBack: 1, model: 'flower', parents: ['jumpswede', 'torchcarrot'], family: 'tuber',
    leaf: '#5a7a4a', fruit: '#fffbe0', glow: '#fffde8',
    blurb: 'Always grows in pairs. One is always out.', hint: 'Something to start the ute, and something to see by.',
  },
  fridayradish: {
    name: 'Friday Night Radish', growH: 64, yield: 4, seedsBack: 1, model: 'sparkbeet', form: 'taper', parents: ['lighthouse', 'picklebeet'], family: 'root', wide: 1.2, tall: 1.2,
    leaf: '#5a8a6a', fruit: '#e0f0ff', glow: '#d8f0ff',
    blurb: 'Comes wrapped in newspaper. Smells of the coast from the car on.', hint: 'The light from the coast, and something out of the jar on the fish-shop counter.',
  },
  takeaway: {
    name: 'Takeaway Spud', growH: 18, yield: 5, seedsBack: 1, model: 'duskspud', parents: ['dumpling', 'impatient'], family: 'tuber', wide: 1.1,
    leaf: '#6a8a3a', fruit: '#ff9a5a', glow: '#ffb888',
    blurb: 'Ready before you’ve decided. They’ve forgotten the soy sauce.', hint: 'Dinner in its own wrapper, for someone who can’t wait.',
  },
  cocktail: {
    name: 'Cocktail Hour Grass', growH: 24, yield: 5, seedsBack: 1, model: 'grain', parents: ['crackergrass', 'moonbasil'], family: 'grain', tall: 1.1, wide: 0.9,
    leaf: '#7a8aa0', fruit: '#ff8a9a', glow: '#ffb0c0',
    blurb: 'Opens at six. It’s always nearly six.', hint: 'Little salty biscuits, by moonlight.',
  },
  raffleyam: {
    name: 'Raffle Yam', growH: 70, yield: 4, seedsBack: 1, model: 'flower', form: 'sun', parents: ['bingobean', 'maracaspud'], family: 'tuber', tall: 1.1,
    leaf: '#5a8a3a', fruit: '#ff7a3a', glow: '#ff9a60',
    blurb: 'First prize is another raffle. Second prize is two.', hint: 'Somebody calls the numbers and somebody shakes the barrel.',
  },
  laksareed: {
    name: 'Laksa Reed', growH: 20, yield: 4, seedsBack: 1, model: 'corn', parents: ['noodlegrass', 'staticcress'], family: 'grain', tall: 0.75,
    leaf: '#6a9a4a', fruit: '#ff9a3a', glow: '#ffba60',
    blurb: 'Noodles with a kick. The kick is twelve volts.', hint: 'Noodles that stand your hair on end.',
  },
  bluelight: {
    name: 'Blue Light Gourd', growH: 100, yield: 4, seedsBack: 1, model: 'lantern', form: 'melon', parents: ['discogourd', 'nightyam'], family: 'gourd', wide: 1.1,
    leaf: '#3a4a7a', fruit: '#4a6aff', glow: '#7a9aff',
    blurb: 'Finishes at nine sharp. Parents wait in the car park with the engine on.', hint: 'A disco, for people who still have a nightlight.',
  },
  postcard: {
    name: 'Postcard Palm', growH: 60, yield: 3, seedsBack: 1, model: 'tree', hang: 'round', parents: ['esplanade', 'oasis'], family: 'herb', tall: 1.15, wide: 0.8,
    leaf: '#4aa06a', fruit: '#ffa04a', glow: '#ffc070',
    blurb: 'Wish you were here. You are here. It still works.', hint: 'An evening stroll by some water that may not be there.',
  },
  birthdaybeet: {
    name: 'Birthday Cake Beet', growH: 36, yield: 4, seedsBack: 1, model: 'cabbage', parents: ['brainfreeze', 'fairybread'], family: 'root',
    leaf: '#a07a9a', fruit: '#ff8ae0', glow: '#ffb0f0',
    blurb: 'Count the rings to tell its age. Don’t do it out loud.', hint: 'Ice cream, and the bread with the sprinkles on.',
  },
  drivein: {
    name: 'Drive-In Corn', growH: 40, yield: 5, seedsBack: 1, model: 'corn', parents: ['matinee', 'smoko'], family: 'grain', tall: 1.15,
    leaf: '#6a8a3a', fruit: '#ffcf5a', glow: '#ffe08a',
    blurb: 'Taller at the back, so everyone can see.', hint: 'Popcorn, and a break long enough to eat it in the car.',
  },

  // ---------------------------------------------------------------- third crosses
  bureaufern: {
    name: 'Bureau Fern', growH: 48, yield: 3, seedsBack: 1, model: 'fern', parents: ['stormcabbage', 'wirelessbean'], family: 'herb', tall: 1.5, wide: 1.25,
    leaf: '#3a8a8a', fruit: '#9affff', glow: '#a0ffff',
    blurb: 'Right about the weather four days in seven. We grow it for the four.', hint: 'Weather, read out on the wireless.',
  },
  grandorgan: {
    name: 'Grand Organ Gourd', growH: 110, yield: 4, seedsBack: 1, model: 'lantern', form: 'bottle', parents: ['cathedral', 'chandelier'], family: 'gourd', wide: 1.3, tall: 1.3,
    leaf: '#4a4a6a', fruit: '#c8a0f0', glow: '#d8b8ff',
    blurb: 'Hums in four parts. The low one loosens fence posts.', hint: 'Stained glass, and something splendid hanging from the roof.',
  },
  grandfinal: {
    name: 'Grand Final Wheat', growH: 72, yield: 6, seedsBack: 1, model: 'grain', parents: ['piecrust', 'raffleyam'], family: 'grain', tall: 1.3, wide: 1.2,
    leaf: '#8a8a3a', fruit: '#ffd02a', glow: '#ffe05a',
    blurb: 'Half of it cheers. The other half would like a word with the umpire.', hint: 'A pie, a raffle ticket, and the last Saturday in September.',
  },
  milkyway: {
    name: 'Milky Way Vine', growH: 120, yield: 4, seedsBack: 1, model: 'vine', form: 'fat', parents: ['aurora', 'bluelight'], family: 'legume', tall: 1.5, wide: 1.2,
    leaf: '#4a5aa0', fruit: '#f0f0ff', glow: '#f0f4ff',
    blurb: 'Pick from the bottom. The top is still up there.', hint: 'The whole southern sky, and one more slow dance.',
  },

  // ---------------------------------------------------------------- fourth and fifth crosses
  cometgourd: {
    name: 'Comet Gourd', growH: 144, yield: 3, seedsBack: 1, model: 'lantern', form: 'star', parents: ['grandorgan', 'milkyway'], family: 'gourd', wide: 1.4, tall: 1.2,
    leaf: '#3a6a8a', fruit: '#8affff', glow: '#b0ffff',
    blurb: 'Comes round every seventy-six years, or Thursdays, whichever is sooner.', hint: 'Something very large humming, among the stars.',
  },
  longweekend: {
    name: 'The Long Weekend', growH: 96, yield: 3, seedsBack: 1, model: 'tree', hang: 'round', parents: ['bureaufern', 'grandfinal'], family: 'herb', tall: 1.2, wide: 1.15,
    leaf: '#5aa04a', fruit: '#ffe07a', glow: '#ffeca0',
    blurb: 'Ripe on a Friday. By Monday night you can’t remember where it went.', hint: 'A good forecast, and the grand final. All it needs now is a Monday.',
  },
  littlesun: {
    name: 'Little Sun', growH: 168, yield: 3, seedsBack: 1, model: 'flower', form: 'sun', parents: ['cometgourd', 'longweekend'], family: 'root', tall: 1.5, wide: 1.4,
    leaf: '#6a8a3a', fruit: '#fff08a', glow: '#fff4a0',
    blurb: 'The same thing Mabel does, on a stalk. Pru looked at it for an hour, then put her pen down.', hint: 'The rarest thing in the sky, and three days with nothing on. Pru thinks this is the last one.',
  },
};
