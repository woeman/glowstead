// Merv, Dot and Pru: the first three locals to have something going on.
export const merv = {
  title: 'The honesty box',
  needs: 'stall',
  keeps: {
    5: ['Exhibit A', 'Forty cents in an envelope marked EVIDENCE.'],
    10: ['The second chair', 'For stocktake. It takes two now.'],
  },
  chapters: [
    { t: 'Forty cents',
      text: `To the farm. I don’t want to alarm anybody.
I did the honesty box last night. We sold six bunches and a bag of beets. That comes to a number, and the number was wrong. There’s forty cents too much in it.
I’ve counted it four times. I’ve counted it with my glasses on. Somebody has come to my stall, in broad daylight, and paid extra.
I’m not saying it’s a crime. I’m saying I’ve moved my chair.
If you’ve got anything leafy, I could make the front look busy while I watch.
Merv, Stall`,
      want: ['saltbush'], size: 0.7, ask: 'Something bushy to sit behind. For the investigation.',
      thanks: 'Perfect. I can see the whole road and nobody can see me. Three people have said hello to me through it. M.' },
    { t: 'Surveillance',
      text: `Progress. I have tied a string to the lid of the box and the other end to my toe.
Caught so far: one magpie, one Bruno, and myself, twice, getting up.
The kelpie has agreed to help. The kelpie sits by the box and looks at people until they feel they’ve done something. Sales are up. So is the extra. It was sixty cents on Wednesday.
I ask you. What sort of person does that?`,
      say: [['“A generous one?”', 'That’s what I’m afraid of. You can’t lock up a generous one. There isn’t a box on the form.'],
        ['“Somebody bad at sums?”', 'I thought of that. I made a list of everyone in town who’s bad at sums. I’m on it.']] },
    { t: 'The prime suspect',
      text: `It’s Dot. It has to be Dot. She’s got motive (tips), she’s got opportunity (next door) and she’s been nice to me since Sunday.
I put it to her straight. I said, “Dot, have you been putting money in my box?” She said, “Merv, if I had spare money I’d buy you a longer shirt.”
So it isn’t Dot.
But she did go a bit pink. In my experience Dot only goes that colour at the grill. She knows something. I’m going to need to interview her again, and she won’t talk without beetroot.`,
      want: ['sparkbeet'], size: 0.8, ask: 'It’s a bribe. Put “it’s a bribe” on the docket, I want to be honest about it.',
      thanks: 'She took the beetroot and told me nothing. Then she gave me a pie. I’ve come out ahead and I don’t like it. M.' },
    { t: 'The note',
      text: `There was a note in the box. I’ve copied it out exactly.
KEEP THE CHANGE.
That’s all. Block capitals. Biro. No fingerprints, or possibly lots, I don’t know how you tell.
I’ve been round the whole town with it, asking people to write KEEP THE CHANGE so I can compare. They were all very willing. Stan did it in copperplate. Kev drew a cone on his. Now I’ve got a box full of notes saying KEEP THE CHANGE, and I’ve lost track of which one’s the real one.`,
      say: [['“You’ve mixed up the evidence.”', 'I’ve expanded the evidence. (A pause.) I’ve mixed it up, yes.'],
        ['“Maybe just keep the change?”', 'That’s what it wants me to do.']] },
    { t: 'Two hundred and twelve dollars',
      text: `I’ve been keeping it separate. The extra. In a biscuit tin, with a label. It’s up to two hundred and twelve dollars and forty cents.
I can’t spend it, it isn’t mine. I can’t give it back, I don’t know who to. I lie there at night and I can hear it being in the tin.
So here’s my thinking. I’m going to spend it on the stall. Then whoever it is will have accidentally bought themselves better vegetables, and we’re square. That’s economics. I asked at the Galah.
I’ll want a proper load. Do the front up nice. Make them regret it.`,
      want: ['wheat', 'saltbush'], size: 1.2, ask: 'A proper display. Sheaves and that. I want it to look like a stall in a painting.',
      thanks: 'It looks like a painting. Viv came and stood in front of it with her head on one side. There was nine dollars extra by lunchtime. It’s backfired. M.' },
    { t: 'Caught',
      text: `I got one. Quarter past five this morning, I was under the counter. I’d been there since three. A hand came down over the box.
I said, “Aha.” It was Nell.
She said, “Good morning, Merv.” Not a flicker. She said she’d run short on Tuesday and was only putting in what she owed. I said how much did you owe. She said a dollar ten. I said that was five dollars, Nell. She said, “Is it? My eyes aren’t what they were.”
There’s nothing wrong with her eyes. They glow.
And then, and this is what I can’t get past, she said, “I’m not the only one, you know.”`,
      say: [['“Who else is in on it?”', 'That’s what I said. She said, “Look in the tin, Merv.” I said I’ve looked in the tin. She said, “Not that tin.”'],
        ['“Three in the morning?”', 'You can’t rush a stake-out. I’d brought a cushion.']] },
    { t: 'The other tin',
      text: `There’s another tin. I’d forgotten it. It’s behind the seed potatoes and it says MERV, MISC.
It’s where I put the dockets. You know. When somebody’s a bit short, and you say, don’t worry about it, fix me up later. I write it down so I won’t forget, and then I put it in the tin, and then I forget.
There’s years of them. Kev, a cauliflower. Jan’s mum, the whole winter she was crook. Bruno, forty-one mangoes, I don’t remember that at all. There’s hundreds. There’s one of my grandfather’s in there for Nell, a loaf, 1956, “long walk, no charge”.
I never meant for anybody to pay it back. I’d honestly just lost the tin.`,
      want: ['duskspud', 'wheat'], size: 1, ask: 'I need to sit down with a hot potato and think about my life.',
      thanks: 'I ate it in the chair and read the whole tin. I didn’t know I’d done all that. I thought I was just disorganised. M.' },
    { t: 'Mortified',
      text: `Well, I can’t look at anyone. They’ve all been in on it. For months. There’s a roster. Dot keeps it behind the pie warmer. It says MERV on the top, and somebody has drawn a chair.
Stan does Mondays. Ilse does Thursdays and she pays exactly, to the cent, from her grandmother’s ledger. Little Mina from the boot shop does Saturdays and she puts in five cents because she’s nine.
I don’t know what a person’s supposed to do about this. I’ve been thanked. I didn’t ask to be. I’d have worn a better shirt.`,
      say: [['“You could say you’re welcome.”', 'I practised it in the shed. It’s harder than it looks. I got as far as “You’re”.'],
        ['“You could do nothing at all.”', 'That’s normally my strong suit. But I’ve had an idea, and it’s got its boots on.']] },
    { t: 'Nothing Day',
      text: `NOTICE. This Saturday at the stall is NOTHING DAY. Everything costs nothing. The box will be nailed shut. Anyone caught paying will be given more vegetables.
I’ve thought it through. If they won’t stop paying me back, I’ll get so far in front that they never catch up. It’s the only way to win.
I’ll need a lot. I’ll need more than the stall holds. I’ve borrowed the pool cover to put it on. Tell nobody. I’ve put up twenty posters.`,
      want: ['lantern', 'duskspud', 'wheat'], size: 1.5, ask: 'For Nothing Day. As much as you can. I’ll pay you properly, the irony isn’t lost on me.',
      thanks: 'All gone by ten. Everybody took one thing and stayed four hours. Nobody could pay, so they swept. They mended the awning. They painted the box. I’ve never been so badly beaten in my life. M.' },
    { t: 'Stocktake',
      text: `I’ve closed the case. I’ve written SOLVED on the envelope and then I wrote WHO DID IT: EVERYONE.
We’ve come to terms. They’re allowed to overpay on birthdays. I’m allowed to forget to charge them the rest of the time. Dot has thrown out the roster, and by thrown out I mean she’s moved it to behind the other pie warmer.
Somebody’s left a second chair at the stall. It’s a good one. No note.
I thought I’d ask if you wanted to come and do stocktake. There’s not much to it. You sit there, and it gets dark, and people say hello.`,
      say: [['“I’ll bring the tea.”', 'I counted the box after you’d gone. There was forty cents too much in it. I’m not even going to ask. M.'],
        ['“Whose chair is it?”', 'Yours, you dill. M.']] },
  ],
};

export const dot = {
  title: 'Page forty-one',
  needs: 'kitchen',
  keeps: {
    5: ['The wobble', 'A square of folded paper. Table six has not been the same since.'],
    10: ['Mum’s pie tin', 'Black as a boot. Do not wash it.'],
  },
  chapters: [
    { t: 'Rules of the grill',
      text: `To whoever’s bringing the vegetables.
Since you’ll be in and out of my kitchen, these are the rules. The grill is mine. The good knife is mine. The bad knife is Merv’s. If something’s burning, I know it’s burning. I do not need help.
Mum ran this kitchen for thirty years and the roof stayed on. I’ve got her book. Every recipe she ever made, numbered, in pencil. I’ve been working through it since the new grill went in.
I’ve got no beetroot and a page that says beetroot. You see my position.
Dot`,
      want: ['sparkbeet'], size: 0.8, ask: 'Page four. Beetroot. She’s written “plenty” and underlined it.',
      thanks: 'It came out the way she did it. I had a bit of smoke in my eye. It’s the grill. D.' },
    { t: 'The gap in the book',
      text: `There’s a page missing.
Forty’s a stew. Forty-two’s a sponge. In between there’s a torn edge. I’ve looked at that book my whole life and never noticed, because I never got up to it.
In the index she’s written “41. Friday Pie.” That’s all. I don’t remember a Friday Pie. I asked old Cliff, who’s eaten here every day since the roof was new, and he put down his fork and looked out the window for a while.
He said, “Oh, that pie.” Then he said he’d know it if he tasted it, and he’d be here.`,
      say: [['“What was in it?”', 'He said, “Pastry.” I said what else, Cliff. He said, “It was a Friday.” I’ve had more help from the toaster.'],
        ['“You’re going to make it, aren’t you?”', 'I’m going to have a look at it. That’s all. I’ve got the oven on anyway.']] },
    { t: 'Attempts one to six',
      text: `I’ve had a look at it. I’ve had six looks at it.
One was too wet. Two was a brick. Three was the best pie I’ve ever made and Cliff ate the lot and said, “No.” Four he wouldn’t finish. Five he took home to show his sister. Six he just patted my hand.
I said, “Cliff, what’s wrong with it?” He said, “It’s very nice, Dot.” I’ve never been so insulted.
Mum would’ve used whatever was cheap that week. So it’ll be potato. It was always bloody potato.`,
      want: ['duskspud'], size: 1, ask: 'Attempts seven to ten. If Cliff says “very nice” again I’m putting him in one.',
      thanks: 'Seven to ten were no. But at nine he shut his eyes. I’m getting warm. D.' },
    { t: 'Everybody remembers it differently',
      text: `I asked around. I’m sorry I did.
Merv says it had beans in it. Stan says it was square. Jan’s mum says it was sweet, and she cried a bit. Pru says it was “structurally ambitious”. Bruno wasn’t born. He says it sounds delicious.
That’s five pies. She can’t have made five pies.
I went and sat at table six with the book, to think, and the table didn’t wobble. It’s never wobbled, that table. It should do. The floor slopes there. You put an egg on that floor and it’ll be in the car park.`,
      say: [['“Look under the table.”', 'I did look under the table. I had to lie down to do it. I stayed there a while.'],
        ['“Why doesn’t it wobble?”', 'That’s what I’d like to know. I’m a grown woman and I’m about to lie on my own floor.']] },
    { t: 'Table six',
      text: `Thirty years. It’s been under the leg of table six for thirty years. Folded in eight, flat as a biscuit, with a boot print on it.
She’ll have done it on a Friday, in a rush, with a full house and somebody complaining about the wobble. Reached for the nearest bit of paper. That’s her all over.
I’ve unfolded it. It’s come apart a bit on the creases. It says FRIDAY PIE, and there’s the pastry, and the oven, and then where it should say what goes in it, it says:
“Whatever they bring.”`,
      want: ['rattlebean', 'duskspud'], size: 1, ask: 'I’ve got the pastry. Go on, then. What are you bringing?',
      thanks: 'I didn’t measure it. I nearly had a turn, but I didn’t measure it. D.' },
    { t: 'Whatever they bring',
      text: `I’ve been reading it over. There’s more on the back.
Friday was the day before pay day. So on Fridays people would come in who couldn’t quite manage a dinner, and she’d say, bring us something for the pot then, and they’d bring what they had. A few beans. An egg. Somebody’s plums. It all went in, and then everybody ate it, and nobody had been given anything. They’d all brought it.
That’s why it was five pies. It was a different pie every week for thirty years.
She never said a word to me. I thought she was just bad at ordering.`,
      say: [['“That’s a good pie.”', 'It’s a terrible recipe. It’s got no quantities at all. (She has framed it.)'],
        ['“Did your mum ever say why she stopped?”', 'She wrote it at the bottom. “All square these days. Table wobbles.” So that’s all right. That’s the best reason there is.']] },
    { t: 'About the fire',
      text: `While we’re on the subject of things under tables.
I’ve told everyone the grill caught fire on its own. Wiring, I said. Act of God, I said. I put it on the insurance form.
I was trying to make page forty. The stew. First time I’d opened her book since we lost her. I got to the bit where she’s written “taste it, Dorothy” in the margin, and I went out the back for a minute, and it was a longer minute than I’d thought.
There. That’s all. I don’t know why I’m telling you. You were standing there with a box of vegetables, looking like that.`,
      say: [['“Nobody’d mind, you know.”', 'Merv knew. He’s known all along. He told the insurance man he’d seen lightning. In July. Indoors.'],
        ['Say nothing. Pass the onions.', 'You’re all right, you are.']] },
    { t: 'The Friday problem',
      text: `Right. I’m bringing it back. Fridays, everybody brings something, it all goes in.
First problem. Kev has asked if it can be a cold thing. No. Second problem. Pru wants a list of ingredients in advance, for safety, and I said that’s the whole point, Pru. Third problem. I’ve told everybody, and I know this lot. They’ll all bring zipcress.
So I want something solid on the bench to start with. In case of leaf.`,
      want: ['wheat', 'rattlebean'], size: 1.3, ask: 'For Friday. Something with a bit of backbone. I’m expecting a lot of garnish.',
      thanks: 'I was right. Nine bunches of cress and a tin of peaches. Yours held it up. D.' },
    { t: 'Friday',
      text: `Thirty-eight people. I’ve got seats for twenty-two.
Jan brought a pipe to sit on. Ilse’s girl Mina brought one carrot and stood by the oven to see that it went in. Stan brought biscuits off a train. Nell brought a jar of something she said was from 1960 and we’ve put it on a high shelf.
And Cliff came in his good jacket. He sat at table six. It wobbles now. I put his plate down and I went back in the kitchen and I held on to the bench.`,
      want: ['lantern', 'sparkbeet', 'duskspud'], size: 1.4, ask: 'We’re doing it again next Friday. They’ve asked. I didn’t say yes, I said “we’ll see”, and everyone cheered.',
      thanks: 'Forty this time. One was a man who’d only stopped for petrol. He’s asked about houses. D.' },
    { t: 'What Cliff said',
      text: `You’ll want to know what he said.
He ate all of it. He put his knife and fork together. I said, “Well?”
He said, “No.” He said, “That’s nothing like it. Your mother’s was dreadful, Dot. Some weeks you couldn’t get a fork in. It had a whole fish in it once.”
I said, then what have you been sitting there for? I’ve made you nineteen pies.
He said, “I know. It’s been the best three months I’ve had in years.”
I’ve given him the bad knife, his own hook for his hat, and table six for life.`,
      say: [['“So the recipe was the company.”', 'Don’t you dare put that on a tea towel. (Viv has already put it on a tea towel.)'],
        ['“Nineteen pies!”', 'Twenty. I’ve just put one in. It’s Tuesday. I felt like it. D.']] },
  ],
};

export const pru = {
  title: 'The drawer marked “do not”',
  needs: 'bench',
  keeps: {
    5: ['The unopened letter', 'Opened. It took her eleven years and a pot of tea.'],
    10: ['Treacher’s Ordinary, pressed', 'A plain white daisy. There is nothing remarkable about it. That is the remarkable thing.'],
  },
  chapters: [
    { t: 'Ground rules',
      text: `To my assistant. That is you. It has been decided.
Forty-one years in seed science have taught me three things. Label everything. Trust nothing that hums. And never let a man named Lionel near your data.
You will have seen the drawer. You will have read the label. People see the words “do not” and feel it is the start of a conversation. It is not. It is the whole conversation.
I require a normal plant for comparison. I have been here a week and I have forgotten what one looks like.
Dr P. Ashby (Pru)`,
      want: ['saltbush'], size: 0.7, ask: 'A control group. Ordinary, if you can manage it. I appreciate that you may not be able to manage it.',
      thanks: 'I asked for ordinary. One of them turned to look at me. We shall make do.' },
    { t: 'Lionel',
      text: `You asked who Lionel was. You asked it twice, once with your eyebrows.
Dr Lionel Treacher. We shared a laboratory for nineteen years and an opinion for none of them. He said soil makes the plant. I said seed makes the plant. We wrote papers at one another. He called one of mine “spirited”.
He looked over the ground out east once and wrote that nothing ordinary would ever grow there. I wrote that it would, given the right seed. We each said we would prove it.
Then I retired, and he, very typically, died. So he got the last word. I have been cross about it for eleven years.`,
      say: [['“You miss him.”', 'I miss being right at him. It is a different thing. (She has rearranged the test tubes. They were already arranged.)'],
        ['“Who was right?”', 'I was. I simply haven’t demonstrated it yet. That is called science.']] },
    { t: 'The water',
      text: `I have been testing everything on this farm in turn. The seed is unusual. The soil is unusual. Merv is unusual, but within limits.
Today I tested the water from the old bore out east, and my scales gave me a figure I did not care for. I tested the scales. I tested the table. Then I had Merv hold a bucket of it in one hand and a bucket of rainwater in the other. He said, “This one’s heavy.”
It is heavy. It is heavier than water is.
I shall need to water something with it and stand well back. Something with roots, please. I want to see where it goes.`,
      want: ['sparkbeet', 'thunderbeet'], size: 0.9, ask: 'Roots. For the bucket experiment. You may wish to park further away.',
      thanks: 'It grew four inches while I was looking for a ruler. Then it grew past the ruler.' },
    { t: 'Heavy',
      text: `I now understand how a few people in a shed cracked fusion, when several governments and a great deal of money could not.
Heavy water is precisely what one wants for it. It normally has to be made, at ruinous expense. This town has been washing its utes in it since 1957. The clever computer in the shed noticed. It asked why the kettle weighed so much.
So. Mabel runs on the bore. The glow comes from Mabel. The crops grow on the glow. And certain persons who drank a good deal of that water long ago have declined to get any older, and I have sent them a birthday card with no number on it, like everybody else.
I find it extremely irritating. None of it is my doing.`,
      say: [['“Is it safe to drink?”', 'It is in the tea. It has always been in the tea. You look very well.'],
        ['“So the soil DOES matter?”', '(A long silence.) That is precisely the sort of thing Lionel would say. Fetch the biscuits.']] },
    { t: 'A letter from the other side',
      text: `I shall tell you something, and you are not to make a face.
In the drawer marked “do not” there is a letter. It came eleven years ago, the week after his funeral. It is his handwriting. He must have posted it and then gone and died before I could reply, which is just the kind of thing he did.
I didn’t open it. I thought, if he says I was wrong, I shall have to be angry with a dead man. And if he says I was right, I shall have to be something else.
So I labelled the drawer.
I am going to put the kettle on, and I should like something to do with my hands.`,
      want: ['rattlebean', 'gravybean'], size: 0.8, ask: 'Beans, unshelled. A great many. I find I would like to shell beans with somebody in the room.',
      thanks: 'We shelled the lot. Then I opened it. I shall tell you tomorrow. It was a very good tea.' },
    { t: 'Dear Prudence',
      text: `I have copied it out for you, as I don’t care to have the original near a window.
“Dear Prudence. My doctor says I should put my affairs in order, and you are the most disordered of them. I have been over your figures for the inland soil again. I believe you are right. I believe you have been right since about 1988. I didn’t mention it because I was enjoying the letters.
I enclose the seed I could never make behave. It’s the plainest thing I have. If anything ordinary will grow out there, it’ll be this, and you’ll be the one to manage it.
Do write back and gloat. Yours, spiritedly, Lionel.”
There is a seed. It is taped to the corner. One.`,
      say: [['“Will you plant it?”', 'It’s eleven years old and there is only one. A sensible person would not. (She has already filled the pot.)'],
        ['“He liked the letters.”', 'So did I. I kept them all. They’re in the drawer below. That one says “invoices”.']] },
    { t: 'One pot',
      text: `Day nine. Nothing.
I have done everything. I have warmed it, I have cooled it, I have read it the relevant paper. Everything else on this bench is up and out and has opinions. There’s a gourd behind me that was a seed on Monday and is now a wall.
And in the middle there is one small pot of dirt from the east ground, doing nothing at all.
Perhaps he was right the first time. Perhaps nothing ordinary will grow there.
Could you take some of the others away? I think they are intimidating it.`,
      want: ['lantern', 'discogourd'], size: 0.7, ask: 'Swap these show-offs for something slow. I want the bench to be a place where one can take one’s time.',
      thanks: 'Much better. It’s quieter. I have told it there’s no hurry. I have never said that to a seed before.' },
    { t: 'Day thirty-one',
      text: `COME AT ONCE. DO NOT RUN. DO NOT BREATHE ON ANYTHING.
There is a leaf.
It is green. I don’t mean luminous, or striped, or faintly musical. I mean green, like a leaf. It’s about as big as a grain of rice. I have measured it on the hour and it has grown exactly as much as a leaf ought to.
I’ve been in this work for forty-one years. I have bred a potato that keeps time. I have just sat on the floor of a shed for two hours, looking at a leaf.`,
      say: [['Sit on the floor too.', 'Quite right. There’s room. Mind the gourd.'],
        ['“What is it?”', 'I haven’t the faintest idea, and I’m not going to guess. I’m going to wait and see, like everybody else. How perfectly awful. Pass me that cushion.']] },
    { t: 'In flower',
      text: `It’s a daisy.
A small white one. Five weeks from seed. It doesn’t glow. It doesn’t hum. It opens in the morning and shuts at night, and it leans towards the sun and not towards Mabel. It’s the only plant within ten miles that could be mistaken for a plant.
He was right that it takes the soil. I was right that it takes the seed. Between us we’ve managed to produce something you could buy in a petrol station.
I would like to put it out in the east ground, where it can be ordinary among all those giants. I’ll want some straw round it. And a very small fence.`,
      want: ['wheat', 'toastwheat'], size: 1.1, ask: 'Straw, for its feet. And enough left over for a cake. I believe we’re having an occasion.',
      thanks: 'It’s in. The giants are leaning back a little to give it some light. I shall not be publishing that, but I saw it.' },
    { t: 'The last word',
      text: `The plant needed a name for the register. One is supposed to use one’s own. I’ve put down Treacher’s Ordinary.
I have also written back. I know perfectly well he’s dead. I’ve gloated for three pages, as requested, and enclosed a pressed flower, and I walked it down to the post myself. Stan stamped it without a word, which is the nicest thing anybody has done for me this year.
The drawer is empty, so I’ve changed the label.
It says “do”.`,
      say: [['“What will you put in it?”', 'Whatever you bring me next. I’ve cleared the week. Do try to surprise me, I’ve got the taste for it now.'],
        ['“You got the last word.”', 'No. I left a space at the bottom. (She is smiling. It has been noted, dated and labelled.)']] },
  ],
};
