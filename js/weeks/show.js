// The Show: three classes a season, twelve in all. want says what does well: a family of crops, or a
// number to be high in (price, growing time, crosses, or simply how brightly it's meant to shine).
// win, place and also are what the judge writes on the card. rivals are who else has entered, and what.
export const CLASSES = {
  leaf: { season: 0, name: 'Best Leaf in Show', want: { family: 'herb' }, hint: 'Herbs and greens. Bred ones do better.',
    win: 'I tried to leave it on the table and it followed me home in my thoughts.', place: 'A very good leaf. It knows it’s a leaf.', also: 'Green. Undeniably green.',
    rivals: [['Merv', 'a lettuce with a parting'], ['Pru', 'something under a cloth marked “later”'], ['Bruno', 'seaweed (disputed)'], ['Mrs Halloran of Two Dog Flat', 'parsley, curled by hand']] },
  sprint: { season: 0, name: 'Fastest Vegetable', want: { low: 'growH' }, hint: 'The quicker it grows, the better. No tractors.',
    win: 'It was a seed when the judging started.', place: 'Brisk. It overtook the judge.', also: 'We’ll come back to it. It’s nearly here.',
    rivals: [['Kev', 'cress, shouting encouragement'], ['Stan', 'a radish on a timetable'], ['Jan', 'mint, under pressure'], ['Lower Biscuit', 'a runner bean in shoes']] },
  noise: { season: 0, name: 'Bean Making a Noise', want: { family: 'legume' }, hint: 'Beans and peas. Shake before entering.',
    win: 'I’ve asked it to play at my daughter’s wedding.', place: 'Good rhythm. Loses its nerve in the second verse.', also: 'A quiet bean, with a rich inner life.',
    rivals: [['Dot', 'a tin of beans, opened crossly'], ['Viv', 'peas in a film can'], ['Ilse', 'one bean in a boot'], ['Copper Bend', 'a maraca, disqualified, reinstated']] },
  gourd: { season: 1, name: 'The Gourd Open', want: { family: 'gourd' }, hint: 'Pumpkins, melons and gourds of any shape.',
    win: 'We had to widen the tent. I regret nothing.', place: 'Round in all the right places, and one other.', also: 'It’s a gourd. We’ve checked.',
    rivals: [['Merv', 'a pumpkin he says is “resting”'], ['Bruno', 'a melon with a whistle'], ['Kev', 'a gourd-flavoured gourd'], ['Mirage', 'a marrow that isn’t there']] },
  dear: { season: 1, name: 'Most Expensive Lunch', want: { high: 'price' }, hint: 'Whatever sells for the most.',
    win: 'I’ve eaten it. I’m making payments.', place: 'Dear, but in a loving way.', also: 'Excellent value, which I’m afraid is the problem.',
    rivals: [['Dot', 'the good pie'], ['Port Halcyon', 'a grape, in its own chair'], ['Viv', 'popcorn, at cinema prices'], ['Pru', 'a tomato with a doctorate']] },
  pretty: { season: 1, name: 'Prettiest Thing on a Stalk', want: { high: 'depth' }, hint: 'Bred crops. The more crosses behind it, the better.',
    win: 'The judge has asked for a chair, and a minute.', place: 'Lovely. It turned to face me when I spoke.', also: 'It has a nice personality.',
    rivals: [['Pru', 'a rose she says is “only a sketch”'], ['Ilse', 'a buttonhole, double-stitched'], ['Jan', 'a tap with a flower in it'], ['Brolga Bend', 'a dancing lily']] },
  upright: { season: 2, name: 'Sheaf, Standing Up', want: { family: 'grain' }, hint: 'Wheat, corn and anything with an ear.',
    win: 'It stood for the anthem without being asked.', place: 'Good posture. A slight lean towards the bar.', also: 'Lying down, but with dignity.',
    rivals: [['Stan', 'a sheaf at attention'], ['Merv', 'a broom'], ['Bruno', 'barley, holding its breath'], ['Kettle Siding', 'steamed oats']] },
  reading: { season: 2, name: 'Something to Read By', want: { bright: true }, hint: 'The Bright trait counts here, and so does good breeding.',
    win: 'I finished my novel. The butler did it, and he looked wonderful.', place: 'I read the card, the sign and most of the exit.', also: 'I could make out the headline.',
    rivals: [['Viv', 'a turnip in the projector'], ['Jan', 'a marrow, wired'], ['Kev', 'a glowing sundae'], ['Tin Roof', 'a candle dressed as a carrot']] },
  spud: { season: 2, name: 'Potato, or Relative', want: { family: 'tuber' }, hint: 'Spuds, yams and that side of the family.',
    win: 'This is what the word was invented for.', place: 'A potato you could take home to your mother.', also: 'Looks like my uncle. Highly commended.',
    rivals: [['Dot', 'mash, sculpted'], ['Ilse', 'a potato with a proper heel'], ['Stan', 'a spud that ran on time'], ['Echo Gap', 'two potatoes, or one, twice']] },
  root: { season: 3, name: 'Deepest Root', want: { family: 'root' }, hint: 'Beets, carrots and other things with a secret.',
    win: 'We’re still pulling. It’s been an honour.', place: 'Goes a long way down, and came up smiling.', also: 'A shallow root, but good company.',
    rivals: [['Jan', 'a parsnip and forty feet of pipe'], ['Pru', 'a beet with footnotes'], ['Merv', 'a carrot, mostly'], ['Ninety Mile', 'a very lonely turnip']] },
  patience: { season: 3, name: 'The Longest Wait', want: { high: 'growH' }, hint: 'The slower it grows, the better.',
    win: 'It was worth every minute, and I counted them.', place: 'Unhurried. Arrived just as we were packing up.', also: 'It’s ready already? Oh.',
    rivals: [['Stan', 'twenty-two years of moss'], ['Dot', 'a sourdough older than Kev'], ['Kev', 'something in the back of the freezer'], ['Last Drinks', 'a pickled egg, laid 1926']] },
  family: { season: 3, name: 'Most Complicated Family', want: { high: 'depth' }, hint: 'Crops with a long family tree.',
    win: 'We needed a second blackboard. There were tears at the reunion.', place: 'Its aunt is also its sandwich. Impressive.', also: 'Knows both its parents. Sweet, really.',
    rivals: [['Pru', 'a plum that’s its own cousin'], ['Viv', 'a double feature of beans'], ['Bruno', 'a watermelon, half shark, he says'], ['Two Dog Flat', 'a cabbage raised by dogs']] },
};
export const CLASS_IDS = Object.keys(CLASSES);
export const SHOW_NAMES = ['Spring Show', 'Summer Show', 'Autumn Show', 'Winter Show'];
export const ROSETTES = ['Blue rosette', 'Red rosette', 'Yellow rosette', 'Highly commended'];
