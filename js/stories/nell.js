// Nell's story, in twenty chapters: the walk, the list, the wireless, and Joe.
// An original story. It tips its hat to Will's favourite novel and borrows nothing from it: no names,
// places, scenes or wording. The facts every story shares are in docs/stories.md.
export const nell = {
  title: 'Rainfall at 4.10',
  needs: 'stall',
  keeps: {
    5: ['A page of the rainfall book', 'Sixty-odd years of “nil”, and then one line in somebody else’s hand.'],
    10: ['The old billy', 'Dented on one side. She says the billy started it.'],
    15: ['Eleven envelopes', 'All stamped NO SUCH TOWN. She keeps them in order.'],
    20: ['The corrected map', 'One small dot, inked twice so it stays.'],
  },
  chapters: [
    { t: 'The other chair', after: ['merv', 1], look: 'note',
      text: `Left on the kitchen table, under the pepper grinder.
You’ll have worked out by now that I do the talking and you do the lifting. I thought you should have it in writing that I’ve noticed.
There are two chairs at this table. That one’s yours. It wobbles, and it’s been spoken to. The other one, by the wireless, I’d rather you didn’t sit in. It isn’t broken. It’s just taken.
If you’re passing the herbs, I make a pot of tea at ten past four every day and it’s better with something green in it.
Nell`,
      want: ['saltbush'], size: 0.6, ask: 'For the pot. Ten past four, if you want a cup.',
      thanks: 'You put them in the good jar. Nobody told you that was the good jar. You’ll do. N.' },
    { t: 'The blank bit', look: 'note',
      text: `You asked how an Englishwoman ends up out here. The short answer is by train, and then not by train.
The long answer is that I used to draw maps. I was a tracer, in Southampton, in a room with forty desks and one window. You traced the coast of somewhere warm in black ink, with your cardigan on.
One Tuesday they gave me a sheet of inland Australia with a hole in it. A railway went in one side and came out the other, and in the middle was nothing. I asked what went there. The supervisor said, “Nothing goes there, Miss Harrow.”
I thought about that all winter. In spring I bought a ticket.`,
      say: [['“And what did go there?”', 'You did, eventually. But first there were four sheds, a pub and a man asleep on a mailbag. I inked them all in. He was Merv’s grandfather. It runs in the family.'],
        ['“You left a job over a blank?”', 'I’ve known people leave better jobs over less. Besides, somebody had to go and look. It’s only polite, if you’re going to draw a place.']] },
    { t: 'Nil', look: 'note',
      text: `You’ve seen me go in to the wireless at ten past four and shut the door. It isn’t secret. It’s only dull.
I read out the rainfall. There’s an old railway set in there, and when I first came every stop on the line read its rain to the next one, so the drivers knew which creeks were up. One by one the other stops went quiet. I kept on. Nobody told me not to.
So every day I say the name of the town, and the date, and how much rain. It’s nearly always nil. I’ve said nil into that thing more than twenty thousand times.
You can laugh. I would.`,
      say: [['“Does anybody answer?”', 'No, love. That was never really the point of it. All right, it was a bit the point of it.'],
        ['“Can I do one?”', 'You did Thursday’s. You said “nil” as if you were sorry about it. That’s exactly right. Most people take years to get that.']] },
    { t: 'The list', look: 'note',
      text: `I found this in the dresser and I think it’s time you saw it. It’s the back of a railway timetable, 1957. Two people’s writing. The tidy one’s mine.
WHAT A PROPER TOWN NEEDS. A stall. A hot dinner. Somewhere to grow things properly. A gate, so people know they’ve arrived. Boots. Ice cream (underlined, not by me). Water that goes up as well as down. A swimming bath. Pictures on a Saturday. The train to stop.
So when I say I’ve an idea about what we might build next, I’ve had it for a while.
He wanted the ice cream first. I said nobody ever founded a town on ice cream. He said nobody had ever tried.`,
      want: ['wheat', 'saltbush'], size: 0.9, ask: 'There’s a grease spot on item two. I want to feed whoever’s been building, before the list gets any older.',
      thanks: 'Bread for everybody who’s carried a plank. I’ve put a tick by the ones we’ve done. My hand shook a bit on the first. I’m blaming the pencil. N.' },
    { t: 'Somebody read it back', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM. Written down by Nell, who has pressed hard enough to go through the page.
NELL: Rainfall, nil.
(Static. This is where I turn it off.)
VOICE: Rainfall, Port Halcyon. Two millimetres. Drizzle.
(Static.)
That’s all there was. A man, a long way off, a bit hoarse. Port Halcyon is on the coast, at the very end of the line. There hasn’t been anybody on that band since before Dot was born.
I know it’s Mabel. She’s pushing more power through that old set than it’s had in its life, so of course it reaches further. I know that. I’ve still been standing in the hallway for twenty minutes.`,
      say: [['“Say something back!”', 'I said, “Received.” My voice went up at the end like a girl asking for a biscuit. But I said it.'],
        ['“Leave it. See if he’s there tomorrow.”', 'That’s sensible. I hated it, but it’s sensible. I sat on my hands. He was there tomorrow.']] },
    { t: 'Where the train stopped', look: 'note',
      text: `I can’t settle, so you may as well have the rest of it.
The train I came on didn’t get here. It was 1956 and it had rained, properly, for once. Ninety miles short of the town the line went under a brown lake and the driver put the brake on and took off his hat.
Twelve passengers. A piano tuner, a bride, two brothers who weren’t speaking, a woman with a sewing machine she wouldn’t put down. No wireless, no road. Three days’ food if nobody was greedy, and one of the brothers was greedy.
And I had a map. I’d drawn it myself, so I knew exactly how much of it was made up. I said, “It’s only ninety miles.” I’d like it noted that I was wearing the wrong shoes.`,
      want: ['duskspud', 'wheat'], size: 0.9, ask: 'I’m making the soup we lived on. It’s mostly potato and optimism. You should know what it tastes like.',
      thanks: 'Horrible, isn’t it? We thought it was marvellous. There’s seconds. N.' },
    { t: 'A lamp, a dog and a billy', look: 'note',
      text: `We walked along the railway line for nine days, because a line at least goes somewhere. I went in front, looking as if I knew. The piano tuner hummed so the ones at the back could follow the note.
On the sixth night there was a light on the rails ahead. I thought it was a train. It was a man with a lamp, a red dog and a billy already boiling. He’d walked out from the town end on his own, thirty miles, because the train was late and he thought somebody ought to go and see.
He looked at the twelve of us, and at my shoes. He said, “You’ll be wanting tea, then.”
That was Joe Carmody. He mended the line. I dropped the billy, which is how it got the dent.`,
      say: [['“And that was that?”', 'It was not that. I didn’t speak to him for two days. He’d said my map was wrong. It was wrong. I had to get over it.'],
        ['“What happened to the piano?”', 'He was only the tuner. He walked ninety miles to tune one piano, at the Galah. It’s never been in tune since, and he’d want you to know that.']] },
    { t: 'Three weeks of weather', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM. A selection.
MONDAY. Nil here. He had four millimetres and a rainbow, “for what it’s worth.”
FRIDAY. Nil. He had fog. I said I hadn’t seen fog since Southampton. He didn’t say anything for so long I thought I’d lost him.
WEDNESDAY. Nil. He asked what the light was. I said what light? He said ships’ crews have been telling him for months there’s a green glow on the sky inland, where the chart shows nothing. I said that would be the beetroot.
SUNDAY. Nil. He laughed. I’ve written the time down. 4.13.
We’ve never asked each other’s names. It would be rude. You don’t, on that band.`,
      want: ['sparkbeet'], size: 1, ask: 'Plant more of the bright ones out the front, would you? No reason. Somebody might be looking.',
      thanks: 'He says the ships say it’s brighter. I said was it really. N.' },
    { t: 'The hat', look: 'note',
      text: `You haven’t asked who the chair’s for. You’ve been very careful about not asking. Sit down, then. Not there.
In the winter of 1961 the wireless mast at Ninety Mile blew over, and Joe went up the line on the trolley to mend it. It was a day’s work. That evening the biggest dust storm anybody remembers came through, and it stayed for three days.
We went out with lamps for a month. We found the trolley. We found his hat, sitting on a post, quite neatly, as if he’d just gone in somewhere.
The Courier gave him four lines. The train stopped stopping not long after. I said I’d wait till the end of the summer, and then I forgot to say which summer.`,
      want: ['lantern', 'sparkbeet'], size: 0.6, ask: 'I put a light in the window that looks up the line. I’d like a better one this year.',
      thanks: 'It lights the whole verandah. Dot rang to ask if we were on fire. I said only a little. N.' },
    { t: 'The thing everybody’s too polite to mention', after: ['pru', 4], look: 'note',
      text: `You’ve done the sums, haven’t you? Drew maps in the fifties. Looks about thirty-two. Goes slightly green in the dark.
Joe and I sank a bore out east, in ’57. The water came up shining. He said, “Ladies first,” the coward. It tasted of coins and I had two cups. I’ve been thirty-two ever since.
It’s the same ground your giants grow in. Things out there don’t know when to stop. The whole town knows. Forty people have agreed never to bring it up, and they send me a birthday card every year with no number on it.
Pru says it’s the water, and that it’s “not even slightly how water works”. She’s very cross about it.`,
      say: [['“Is it strange?”', 'Mostly it’s boots. You’ve no idea how many boots. And then now and then it’s a Tuesday in autumn and you’ve outlasted everybody who’d get the joke. So I tell them to you.'],
        ['“What’s your skincare routine?”', 'Dust. (She laughed until she had to hold the sink.)']] },
    { t: 'Four inches and a frog', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM.
NELL: Rainfall, nil.
VOICE: Nil. You know, I was somewhere once where they’d have given a year’s pay for my drizzle. We had a creek there. The one time it ran, a mate of mine measured it with her own boot. Put it in the official book. “Four inches and a frog.”
(Static.)
VOICE: You there, Inland?
I turned it off.
I measured that creek. That’s my boot. That was the fourth of March 1959, there was only ever one other person standing in it, and he was holding the frog.`,
      say: [['Sit with her.', 'You didn’t say anything clever. You just moved the kettle over and sat down in your own chair. I won’t forget that.'],
        ['“Turn it back on!”', 'I know. I know. I’ve got my hand on the switch. It’s only that once I turn it, one of two things is true, and just now both of them are.']] },
    { t: 'Two days of silence', look: 'note',
      text: `I haven’t read the rainfall for two days. First time since 1956. I had the flu in ’74 and did it from the floor.
I’ve cleaned the oven. I’ve cleaned Dot’s oven. I’ve told the kelpie everything and the kelpie went and sat by the wireless door and looked at me.
Here’s what I can’t get around. If it isn’t him, I’ll have lost him twice, and I was only built to do it once. And if it is him, then he’s been at the other end of a railway line for sixty-odd years, and I shall want to know why, and I shall want to throw something.
Could you bring me something in the ground that needs digging? I think better with a spade.`,
      want: ['duskspud'], size: 1, ask: 'Potatoes. The more the better. I’m not hungry, I’m thinking.',
      thanks: 'I dug the lot and then I put some of them back so I could dig them again. I’ve decided. Ten past four. Come and hold the door shut. N.' },
    { t: 'Name and number', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM.
NELL: Rainfall. Nil. (A breath.) What did you do with the frog?
(Static. Nineteen seconds. I counted, because she couldn’t.)
VOICE: Put him in your hat. You were wild about it.
NELL: It was a good hat.
VOICE: It was a terrible hat, Nell.
(Static.)
NELL: Joe Carmody, you’re an hour late for your tea.
That’s all of it. After that neither of them could say anything at all, so they left the switch down and listened to each other not talking for forty minutes. I made the tea. I put out two cups and then I went and stood in the yard with the dog.`,
      say: [['Leave them to it.', 'You left a note on the door that said DO NOT. The whole town came past to read it. Nobody knocked. Merv took his hat off to the door.'],
        ['Ring Dot. Ring everyone.', 'Dot answered on the first ring, listened, said “Right,” and hung up. An hour later there was a pie on every doorstep in town.']] },
    { t: 'A matter for the corrections page', look: 'press',
      text: `THE INLAND COURIER. OFFICE OF THE CORRESPONDENT.
Dear Farm. It has come to this newspaper’s attention that a gentleman whose passing was recorded on page two in 1961 has been discussing drizzle.
The Courier does not make errors. It has, on review, made one. I have been through the archive. The notice runs to four lines and gives his height as “average”, for which I find no source.
A correction will be printed at the same size, on the same page. I am told this is fair. I have drafted it nineteen times. The difficulty is that nothing in our style guide covers good news of this length.
I should also like it known that I have no eyes and this is not what is happening to the paper.
DISPATCH`,
      want: ['wheat', 'rattlebean'], size: 0.8, ask: 'The correspondent requires paste for the paste-up, and flour is the traditional base. The correspondent does not eat. The correspondent is simply upset.',
      thanks: 'Received. The front page has been held. It has been held since Tuesday. I find I do not wish to put it down. DISPATCH' },
    { t: 'What Joe said', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM. Joe, mostly. She let him run.
JOE: I was up the mast when it hit. Came down quicker than I went up. Broke the leg in two places, and the second place was Ninety Mile. A goods train found me by running over my lunch. They took me through to the coast. I was six weeks in plaster to the ears.
JOE: I wrote, Nell. I wrote you eleven letters. They all came back.
NELL: Nobody wrote.
JOE: They came back stamped. So I put the lot in a bag and gave it to the guard. Throw it off where the town was, I said. Then I came myself. Twice. I sat up all night with my face on the glass, and the train never slowed, and there wasn’t one light. The guard said there was no town on that line. He showed me the map.
(Static.)
NELL: What do you mean, he showed you the map?`,
      say: [['“Who took it off the map?”', 'That’s the question, isn’t it. I drew maps for a living and I never once thought to check we were still on one.'],
        ['“There was no light?”', 'The generator was down. We’d no fuel, those two winters. I had a lamp in the window but it faces the other way. It faces up the line, where he’d gone.']] },
    { t: 'No such town', after: ['stan', 5], look: 'note',
      text: `Stan brought the mailbag down himself. He’d ironed his flag.
Eleven letters, with my name on, in that dreadful handwriting. Each one stamped in purple: RETURN TO SENDER. NO SUCH TOWN.
Here’s what happened, as near as Stan and I can make it. When the train stopped stopping, a clerk crossed us off the timetable. The map office copies its towns from the timetable. The post office copies its towns from the map. So the train didn’t stop, so we weren’t a town, so the post couldn’t come, so nobody could write and tell anyone we were.
I used to work in that room. Forty desks, one window. Somebody just like me, with a cardigan on, was handed a sheet and told nothing goes there.
I’ve read the first one. I’m having them one a night.`,
      say: [['“Read me one?”', '“Dear Nell, the food here is soft and so are the pillows and I don’t care for either.” That’s letter three. It gets worse. By eight he’s attempting a poem.'],
        ['“Save the last one.”', 'I am doing. I know what’s in it, I think. I want to not quite know for a bit longer.']] },
    { t: 'Ink', look: 'note',
      text: `I’ve sent to the map office for the current sheet. It came in a tube, very clean. There’s the line, going in one side and out the other. And there’s us, in the middle. Nothing.
So I’ve got my pens out. I had to soak them. I’ve put in the road, and the Galah, and the creek, though it’s nil. I’ve put in your paddocks. I did those from the roof. You keep a very straight row.
There’s a form for errors. It asks for “evidence that the place exists”. I thought we’d send them some. Something they’ll have to sign for. Something that glows in the bag.`,
      want: ['lantern', 'duskspud'], size: 0.8, ask: 'One box, addressed to the map office. I want it to light up the whole room. All forty desks.',
      thanks: 'They’ve written back. One line. “Dear Miss Harrow, we can see it from here.” The new sheet’s out in the spring. We’re the only dot for two hundred miles, and they’ve made it green. N.' },
    { t: 'Cold feet, size ten', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM.
JOE: Drizzle. One mil. Listen, Nell. Are you the same? To look at?
NELL: Exactly the same. It’s very annoying. Are you?
JOE: I filled a flask at that bore the morning I left. I’ve had a capful in my tea every birthday since. The doctor here’s retired twice.
NELL: Then what are you frightened of?
JOE: I’ve had sixty-odd years to think of what I’d say, and I’ve got it down to about four hours. What if it’s no good? What if I get off that train and we’re just two people who know a lot about rain?
She took her thumb off the switch and looked at me. She said, “Well? You’re the sensible one.”`,
      say: [['“Tell him the chair’s still there.”', 'I told him. There was a bit of a silence. Then he said, “The one that wobbles?” I said no, that one’s been given to somebody. The other one.'],
        ['“Tell him there’s ice cream.”', 'I told him. He said, “You built the ice cream?” I said item six, Joe. He said, “What time’s the train?”']] },
    { t: 'The 4.10', built: 'station', look: 'note',
      text: `I’m writing this at the halt because I can’t hold a cup.
Everybody’s here. Nobody’s said why. Merv is “just stretching his legs”. Dot has brought a pie in case of emergency. DISPATCH has come in person and is pretending to be a bin. Stan’s flag is so starched it could stop the train by itself.
I read the rainfall early today. Nil. Then I switched the set off, and I thought, well, that’s twenty-odd thousand of those, and I only wanted the one answer.
I’ve got the billy. I’ve got the right shoes on this time.
There’s a light on the line.
Could you see that there’s a proper supper? I’d do it myself, but I’m going to be busy.`,
      want: ['wheat', 'duskspud', 'saltbush'], size: 1.5, ask: 'Supper for forty-two. We’ve always laid for forty-one.',
      thanks: 'He got down on the wrong side of the train. Sixty-odd years, and he got down on the wrong side. So we stood there with the 4.10 between us, laughing, until it pulled out. And there he was, with his hat in his hands. He looked at my feet. He said, “Better shoes.” I said, “You’ll be wanting tea, then.”' },
    { t: 'Two voices', look: 'wire',
      text: `RAILWAY BAND. 4.10 PM. Written down by you, because they were both talking.
NELL: Rainfall.
JOE: Nil.
NELL: I was going to say nil.
JOE: You’ve said it plenty.
(Static. A chair being sat in. It has not been sat in for some time and says so.)
It turns out they aren’t just two people who know a lot about rain, although they do go on about it. He’s fixed your wobble. She’s asked him to put it back.
The list is pinned up over the wireless with every item ticked. Yesterday there was a new line at the bottom, in the untidy writing. It says: 11. MORE TOWN.
Nell says to tell you she’s had an idea about what to build next, and that you’d better sit down.`,
      say: [['Sit down.', 'It wobbles. It’s perfect. Four hands of cards, a pot of tea and a dog that has finally moved from the wireless door. You win one. They let you.'],
        ['“Is there an item twelve?”', 'Joe looks at Nell. Nell looks at the ceiling. “There’s always an item twelve,” she says. “Eat your tea.”']] },
  ],
};
