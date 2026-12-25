// The six who live further out (v1.6): Tilly and Reg at the creek, Nance and Albie down the mine, Flo and
// Ned at the salt lake. Six chapters each. area: they write once that place is open. there: a building
// there that has to be up first. The rest is as in index.js; the facts are in docs/stories.md.
export const tilly = {
  title: 'Nine minutes across',
  area: 'creek',
  keeps: {
    3: ['A return ticket', 'Number one. Tilly has punched it, so it’s official.'],
    6: ['The ferry bell', 'Off the old Meridian Queen. Ring it and somebody comes.'],
  },
  chapters: [
    { t: 'Fares and conditions',
      text: `Dear Passenger,
Welcome to the Long Drink Crossing. I am the Captain, the Purser and the Rope.
The crossing takes nine minutes. I know you can step over it. Everybody tells me they can step over it, and I say yes, you can, and then what? You’re on the other side, and you’ve missed the whole thing.
Children go free. Dogs go free. Kevs pay double, he knows why.
There’s a biscuit at the halfway mark.
Tilly Quill`,
      want: ['billylily'], size: 0.6, ask: 'For the tea urn. There’s a refreshment service. It’s me, turning round.',
      thanks: 'Lovely. You’ve been upgraded. It’s the same seat, but I’ll call you “sir or madam”.' },
    { t: 'Why it’s a small one',
      text: `You asked me on Tuesday why I don’t work a proper river. You didn’t ask, you looked it.
I did. My dad ran the big ferry at Halcyon Heads, and I ran it after him. Forty cars at a time. I knew everybody’s name, and what was in their boot. Then they built a bridge. It’s a very good bridge. Three minutes, and you never have to meet a soul.
So I got the map out and looked for the smallest creek on it. Something so small that nobody would ever, ever bother.
Tilly`,
      say: [['“I’d have taken the ferry.”', 'I know you would. You’re the type that lets people finish a sentence. It’s why you got the good biscuit.'],
        ['“Was it lonely, after?”', 'It was quick, after. That’s worse. Thank you for asking it, though.']] },
    { t: 'A proposal', there: 'punt',
      text: `Something dreadful’s come in the post. It’s from the council. That’s only Merv, Dot and a chair, but it’s on letterhead.
“It has been noted that persons are getting their feet wet. The council proposes a plank.”
A PLANK. Eleven years I’ve been here. I’ve measured, and it’d fit.
I’m going to make my case the old way. I’m going to feed them.
Tilly`,
      want: ['cordialcane', 'saltbush'], size: 1, ask: 'For the hearing. It’s on the punt, at noon. Nobody’s getting off till I’ve finished.',
      thanks: 'We went across fourteen times. Dot fell asleep somewhere around nine, and Merv said it was the best meeting he’s ever been to. They’re going to think about it.' },
    { t: 'The passenger at ten past two',
      text: `I’ve a regular. You’ll know him, old Cliff, from table six. Every day, ten past two. Over and back. He never gets off.
Last week I said, “Cliff, love, where is it you’re going?” He thought about it for most of the way.
He said, “Nowhere. But I like to be taken.”
I’ve been turning that over ever since. I think it might be the best thing anyone’s ever said about a boat.
Tilly`,
      say: [['“Has he got a ticket?”', 'He’s got a season ticket. It says “Season: all of them”. I made it myself, last night, with the good pen.'],
        ['“Put that on the side of the punt.”', 'I’ve done it! In yellow! “WE LIKE TO TAKE YOU.” It doesn’t read quite the same, does it? I’m leaving it.']] },
    { t: 'The plank',
      text: `It’s here. It came on the back of Jan’s truck, and it’s a very nice plank. Red gum. I hated it straight away.
I went down this morning to look it in the eye, and it’s not over the creek. It’s on the landing. Somebody’s put legs on it.
It’s a bench. There’s a brass plate. “For people waiting for the punt.” It doesn’t say who from, but one of the screws is in crooked, so it was Merv.
There’s going to be a queue, now. I’ve never had a queue. What do you give a queue?`,
      want: ['yabbage', 'billylily'], size: 1.3, ask: 'Sandwiches, and tea. If people are going to wait they may as well enjoy it.',
      thanks: 'Eleven on the bench at lunchtime, and only three of them wanted to cross. I had to take the rest out of kindness.' },
    { t: 'Something heavy, from the coast',
      text: `A parcel came on the 4.10, and Stan had to use the trolley. Inside was a bell.
Not any bell. The bell. It was off the Meridian Queen, my dad’s, the one that hung by the wheel. The bridge people found it in a shed. There was a card: “We’ve been taking our kids to the old ferry steps and telling them about you. They want to know why anybody would get rid of a boat. We didn’t have a good answer.”
I’ve got my own bell here, and I’ve got the one under the water that rings when it wants to. That’s plenty for a small creek. So I’d like you to have this. You were the first one who paid.`,
      say: [['“I’ll ring it when I’m coming.”', 'Do. I’ll hear it. I’ll put the kettle on, and I’ll take the long way over to fetch you. Nine minutes. Ten, if I’m enjoying it.'],
        ['“Your dad would’ve liked it here.”', 'He’d have said, “Til, you could step over it.” And then he’d have got in.']] },
  ],
};

export const reg = {
  title: 'Frogs, item one',
  area: 'creek',
  keeps: {
    3: ['A government pencil', 'HB. Issued 1988. There’s about a week left in it.'],
    6: ['The label', 'In a very small frame. It’s the frog’s proper name, and it’s also Reg’s.'],
  },
  chapters: [
    { t: 'Please walk on the left',
      text: `To whoever is now farming,
Good evening. I am conducting a survey of frogs on behalf of the Department. It commenced in March 1988 and is ongoing.
Please walk on the left of the track, where possible. The right is in use.
I count from dusk until I lose count, and then I start again. It has been suggested to me that this is why it’s taking so long.
R. Moss, Field Officer (Acting)`,
      want: ['saltbush', 'billylily'], size: 0.6, ask: 'For my thermos and my tucker box. The Department used to send a hamper. I expect it’s been held up.',
      thanks: 'Received with thanks, and entered in the log under “Hamper”.' },
    { t: 'Number forty-one',
      text: `An officer in the field doesn’t give the animals names. It affects the figures.
I mention this only because number forty-one was back on her usual reed tonight. She sits side on. She’s got a mark like a comma behind the left eye, and she waits till I’ve written her down before she goes in.
I haven’t named her. I’ve just noticed that when I say “forty-one”, I say it in a particular voice.
R. Moss`,
      say: [['“What voice?”', 'I’d rather not do it in writing. It’s a bit like how you’d say “there you are”.'],
        ['“You’ve named her Forty-One.”', 'That is a number. It’s in the number column. I’ll grant you I’ve underlined it.']] },
    { t: 'Correspondence, outgoing',
      text: `Every June I send in the year’s figures. Thirty-eight Junes. I do a covering letter, and I put in a pressed reed so they can see how the season went.
I’ve not had an answer since 1991. I’d assumed they were busy. It’s a big country and I’d imagine there are a lot of frogs.
Tilly says, “Reg, love, has it crossed your mind there’s nobody there?”
It has. It crossed it in about 1996. But then I thought, well, somebody ought to know how the frogs are. It may as well be me.`,
      want: ['wheat', 'billylily'], size: 1, ask: 'For the June parcel. I like to send them a cake. It’s the same address.',
      thanks: 'Posted. Stan weighed it, and didn’t say anything, and wouldn’t let me pay.' },
    { t: 'Correspondence, INCOMING', there: 'stones',
      text: `I’m writing this standing up.
There’s been a letter. It’s from a Dr Amina Shah. The Department closed in 1991, she says, so the post office sent my parcels on to a university, and the university put them in a basement, and somebody down there stacked them in order. She went down for a chair, and she found thirty-eight boxes and a pressed reed on every one.
She says it’s the longest unbroken count of frogs on one creek anywhere in the world. She says that without it nobody would know they were doing well. She’s asked if I’m still going.
Am I still going!`,
      say: [['“What did you write back?”', 'I put “Yes.” Then I thought it looked short, so I put in forty pages of figures and a reed.'],
        ['“Sit down, Reg.”', 'I will in a minute. I’m telling forty-one first.']] },
    { t: 'A visitor from the basement',
      text: `She’s coming on Thursday’s train. Dr Shah. She’s never seen the creek. She’s read about it every night for four months, she says, and she feels as if she knows where the wet bit is.
I’ve cut the grass on the right. I’ve put a second chair out. I’ve not had a second chair out before, and I keep looking at it.
What do people eat, from universities?`,
      want: ['yabbage', 'duskspud'], size: 1.3, ask: 'Dinner for two. With a pudding, if there’s such a thing. I want to do it properly.',
      thanks: 'She sat down at dusk and didn’t say a word till ten. Then she said, “That’s forty-one, isn’t it?” I’d never told her about the voice.' },
    { t: 'Item one',
      text: `The results are in. Dr Shah took a photograph of forty-one to a man who knows, and he rang her back at midnight.
She isn’t a common anything. There’s no other frog like her. She’s a new one. Well, she’s an old one, she’s been sitting there since 1988, but nobody had introduced her.
When you find a new frog you get to name it. Dr Shah says it should be after me. I said it wasn’t proper. She said, “Reg, you’ve been the only person in the world who knew how she was.”
So there’s a label being printed. I wondered if you’d look after a copy. I’d only keep getting it out.`,
      say: [['“Moss’s frog. It suits her.”', 'It suits me, I think. I never knew I was after a name for something. Goodnight. I’ve got to go and count.'],
        ['“And how is she?”', 'She’s well, thank you. She’s very well. Nobody ever asks. She’s got tadpoles.']] },
  ],
};

export const nance = {
  title: 'Gradually',
  area: 'mine',
  keeps: {
    3: ['A candle stub', 'For emergencies. The emergency is somebody turning a light on.'],
    6: ['The sunglasses', 'Not needed, as it turned out.'],
  },
  chapters: [
    { t: 'House rules',
      text: `Hello love,
Few rules, now you’re coming down regular. No torches. No whistling, they pick it up. If a mushroom’s facing the wall, leave it, it’s thinking.
You’ll find your eyes come good after ten minutes. Everybody panics at about minute four. Hang on to the rail and talk to me about your day.
It’s not dark down here, you know. It’s just quiet, for your eyes.
Nance Dillon`,
      want: ['canarycap'], size: 0.6, ask: 'Bring me some of the first pick. I like to say hello to them properly, with butter.',
      thanks: 'Gorgeous. That’s one of ours, that is. You can taste the lack of interruptions.' },
    { t: 'Thirty years of bright',
      text: `I did windows, before. Big department store on the coast, Halcyon Square, lights on all night. Thirty years of standing in a window with a mouthful of pins, making a dummy look pleased.
Forty-two tubes over my head, and every one of them humming. I used to dream in white.
Then one day the power went off. It was four minutes. The whole store went “ooh”, and I stood there in the window in the lovely, lovely dark, and I thought, oh, there you are.
I gave notice that afternoon.`,
      say: [['“Do you miss the windows?”', 'I miss the pins. Come and see how I’ve got the canary caps arranged. Tall at the back, love. Always tall at the back.'],
        ['“Four minutes is all it took?”', 'It’s always about four minutes, the thing that changes your life. The rest’s just packing.']] },
    { t: 'Reading aloud',
      text: `I read to them of an evening. It started as a joke and then the coalflower came up twice the size.
They don’t care for crime. They like a long book where people go for walks. We’re on our third time through the same one, because when I tried to start another a whole ledge went droopy.
We do voices. By “we” I mean there’s a bit where I leave a gap, and I’d swear something fills it in.
It’s chapter nine tonight. That’s the picnic. I like to have a picnic for the picnic.`,
      want: ['canarycap', 'wheat'], size: 1, ask: 'Sandwiches with the crusts on. We’re not posh, it’s only a chapter.',
      thanks: 'We did the picnic twice. You could’ve heard a spore drop.' },
    { t: 'An invitation, with a torch drawn on it', there: 'lamps',
      text: `Viv’s asked me to the pictures.
I’ve not been up top in the daytime since 2019. I go up at night for the washing. It’s not that I can’t, love. It’s that every time I think of going, it’s got so bright in my head that I sit back down.
Viv says I can come in by the side door, after the lights have gone down. She says, “Nance, it’s a big dark room with people in it who are being quiet. I built you one.”
I hadn’t thought of it like that.`,
      say: [['“I’ll walk you there.”', 'Will you? After dusk. And if I turn round, you’re to let me, and then you’re to turn me round again.'],
        ['“Wear the big sunglasses.”', 'I’ve three pairs. I could wear them all. I’ll look like a film star, or a bee.']] },
    { t: 'What was on',
      text: `I went.
I sat at the back, on the end. I don’t know what the film was about. There was a horse. I was watching the light go over everybody’s faces. Forty people, all looking the same way, all going blue and then gold. Nobody had arranged them. It was the best window I ever saw.
Merv held my handbag. He cried at the horse.
I’d like to have them down here. All of them. I’ll do it nicely, I’ll do it so nobody panics at minute four.`,
      want: ['coalflower', 'canarycap'], size: 1.4, ask: 'Supper for forty. I’ll light it with the food.',
      thanks: 'They came down the ladder one at a time holding hands like children. Then their eyes came good, and the whole lot of them went “ooh”.' },
    { t: 'Up top, 5.50 am',
      text: `I couldn’t sleep, so I came up and sat on the step by the mine door with my sunglasses on, ready for it.
I’d always thought of it as somebody switching it on. That’s what I’d been scared of all this time. Click.
Well, it’s not like that at all, is it? It starts off as nearly nothing. It goes grey, and then there’s a bit of pink, like a lamp with a scarf on it, and it waits for you. It takes ages. You could get used to anything, at that speed.
Nobody ever told me it came up gradually.
I never put the glasses on. You have them.`,
      say: [['“Same time tomorrow?”', 'Bring a flask. I’ve told the mushrooms I’ll be late. They said, take your time.'],
        ['“You arranged the windows. Now you’ve got one.”', 'Oh, that’s good. I’m having that. Tall at the back, too, with the hills.']] },
  ],
};

export const albie = {
  title: 'Nothing of value',
  area: 'mine',
  keeps: {
    3: ['A key', 'It doesn’t fit anything yet. Albie says to give it time.'],
    6: ['A very small opal', 'Found every spring by Albie Fitch, and lost again by arrangement.'],
  },
  chapters: [
    { t: 'A run of bad luck',
      text: `G’day,
Albie Fitch, fossicker. Forty years on the tools and never found a thing.
Not a thing! I’ve had some rotten luck. Today I’m into the wall with the pick, there’s a glint, me heart’s going, and what is it? A shifting spanner. Good one, too. Three-quarter.
I chucked it on the pile with the others.
If you see anything sparkle, sing out.`,
      want: ['duskspud', 'canarycap'], size: 0.7, ask: 'Something for the pocket. It’s hungry work, being disappointed.',
      thanks: 'Ta for that. Best thing I’ve seen all week, and I’ve been down here with a lamp.' },
    { t: 'The spanner',
      text: `Funny thing. I had that spanner on me at the Galah, and Jan went the colour of milk.
“That’s Pop’s,” she says. “That’s Arthur’s. That’s the one for the valve on the bath main. I’ve had to do it with pliers.” Then she hugged me. I’ve never been hugged by a plumber. You can feel it for days.
Anyway, it’s no use to me, I’m after gemstones. She can have it.`,
      say: [['“What else is on the pile?”', 'Rubbish, mate. Whistle, some spectacles, half a clock, a tin with a wedding ring in it. Nothing you’d want.'],
        ['“Forty years of rotten luck?”', 'You’ve got no idea. Last week I hit something solid gold! It was a kettle. Brass.']] },
    { t: 'The pile goes for a walk',
      text: `I’ve been told to have a clean-up, so I put the pile in a barrow and took it into town.
I didn’t get past the servo. Stan’s got his whistle back, he dropped it down here showing off in 2004. The spectacles were Cliff’s. The half a clock goes with the half a clock that’s been over the bar at the Galah since before Dot was born, and now it’s twenty past three in there and everyone’s confused.
It took me four hours to go two hundred metres. I came home with an empty barrow, six pies and a scarf.
Bloody waste of a day’s digging.`,
      want: ['rattlebean', 'canarycap'], size: 1, ask: 'I’ve got to get back into it. Load us up for a big week.',
      thanks: 'Beauty. I’ve got a feeling about the lower drive. I’ve had it before. It was lunch.' },
    { t: 'Found one', there: 'cage',
      text: `Can you keep something quiet?
I got one. A real one. It’s about as big as a pea, and it was just sitting there in the wall of the lower drive, looking at me. I turned it over, and there’s green in it, and then there’s red. You’d swear there was somebody at home.
I’ve waited forty years for that. I sat down on a bucket, and I looked at it, and I looked at it.
And then I thought, well, now what do I do tomorrow?`,
      say: [['“Sell it. Buy a boat.”', 'I looked at boats. They’re very wet. Flo’s got the only one that makes sense, and she’s never moved it.'],
        ['“What do you want to do tomorrow?”', 'That’s it, isn’t it? I want to go and look for one. I’m good at that. I’ve had the practice.']] },
    { t: 'The lower drive, Tuesday',
      text: `I put it back.
Don’t yell. I found a good spot. I shut me eyes, spun round, poked it in and patted it over. Then I went and had a pie till I’d forgotten which way I was facing.
Wednesday I was up at five, and I had me lamp on before the kettle boiled. I haven’t been that happy in years. By lunch I’d found a hinge, a dog’s name tag and somebody’s tooth. By knock-off I’d nearly found an opal.
Nance laughed so hard she had to hold on to a cauliflower.`,
      want: ['opalonion', 'canarycap'], size: 1.3, ask: 'Help us celebrate. I’ve lost a fortune.',
      thanks: 'Best party I’ve been to for losing something. Merv wants to know if he can hide the next one.' },
    { t: 'The shelf',
      text: `Dot’s put a shelf up at the Galah. She made me come and look at it, and the whole mob was there pretending they weren’t.
It’s got a sign. FOUND BY ALBIE. It’s got the clock on it, and a photo of Jan with the spanner, and the ring. The ring was Dot’s mum’s. I never knew. Nobody’d said. It was in a tin on me pile for nine years between a hinge and a boot.
There’s about sixty things on there. I stood there like a goose.
“Forty years,” Dot says, “and he reckons he never found anything.”
I’ve dug the little opal up again, too, took me till Friday. Mind it for us? I’ll be wanting it back in spring, so I can lose it.`,
      say: [['“Nothing of value, eh?”', 'Yeah, all right. All right. Shut up. Who wants a pie?'],
        ['“I’ll hide it somewhere good.”', 'Make it hard. But not TOO hard. I’ve got a reputation now.']] },
  ],
};

export const flo = {
  title: 'Standing by for water',
  area: 'lake',
  keeps: {
    3: ['Shore leave', 'One pass, signed by the Captain, for the Captain.'],
    6: ['A teaspoon of the sea', 'In a jam jar. Flo says it’s been very well behaved.'],
  },
  chapters: [
    { t: 'Log of the Perhaps',
      text: `Day 11,680. Wind westerly. Sea: absent.
Took on one visitor, off the farm. Seems sound. Did not laugh at the anchor.
To the visitor: you’ll have questions. Yes, she floats. We believe she floats. Yes, I’m a real captain. I’ve the certificate, I’ve the hat, and I’ve read every book there is. All I’ve been short of is the one thing.
Stores are low. The Perhaps must be ready to sail at a moment’s notice, and it’s been a long moment.
Capt. F. Marsh`,
      want: ['crispweed', 'wheat'], size: 0.7, ask: 'Ship’s provisions. Biscuit and greens. I won’t have scurvy on a dry lake, I’d never live it down.',
      thanks: 'Stowed. The crew sends its thanks. The crew is a galah called Bosun, and he’s sent something else as well, so mind the rail.' },
    { t: 'Man overboard',
      text: `Drill at 0600. I threw the dummy off the stern, shouted, turned her about in my head and had the ring to it in fifty-one seconds. Then I climbed down the ladder and picked it up.
Ned says, “Flo, it’s only salt.” I said, “Ned, it’s only salt now.”
People think I’m waiting. I’m not waiting. I’m ready. It’s quite different. Waiting’s got its hands in its pockets.`,
      say: [['“Can I be crew?”', 'You’ve been on the list since you didn’t laugh at the anchor. Report Thursdays. Soft shoes.'],
        ['“Fifty-one seconds is good.”', 'It was fifty-eight in the winter. The dummy’s been putting on weight. Thank you for noticing.']] },
    { t: 'A question from Stan',
      text: `The stationmaster has asked me something and I haven’t slept.
We were talking about tides. I was telling him how it comes in over the flats, first a shine and then a sort of hurry. He said, “It sounds wonderful. What’s it smell like?”
And I had to say that I didn’t know.
I’ve never seen it, you understand. The sea. I was born here. My mother read to me out of a book about it, and I looked out of the window, and there was all this room for one. I’ve never told anybody that. Fifty-one years a sailor.
Stan’s left a ticket on my chart table. It’s a return. He’s very tactful.`,
      want: ['flamingofig', 'crispweed'], size: 1, ask: 'Something to take on the train. If I go. A captain ought to turn up with a gift.',
      thanks: 'It’s packed. It’s by the door. I’ve walked past it nine times. What if it’s not as good as mine?' },
    { t: 'A postcard',
      look: 'wire',
      text: `(On the front there’s a picture of a pier. On the back the writing starts neat, and goes uphill.)
Port Halcyon. Tuesday.
Arrived 0940. Walked down the end of the street and there it was.
It’s very loud. Nobody said. It keeps ARRIVING. I stood there for an hour waiting for it to finish.
A little boy asked me if I was a real captain. I said yes. He said, “Where’s your boat?” and I said, “At home, on a lake.” He said, “Is it a nice lake?”
And do you know, I talked for forty minutes.
F.`,
      say: [['“And what does it smell like?”', 'Like our salt shed, with something alive in it. I’ve told Stan. He wrote it down.'],
        ['“Are you coming back?”', 'Of course I’m coming back. I’ve got a boat.']] },
    { t: 'Introductions',
      text: `Home on the 4.10. Bosun has been insufferable. All’s well.
I brought some back with me. It’s in a jam jar. I’d thought I’d keep it on the shelf, but it looked at me the whole way home, going up and down.
So I’ve decided. Tonight at sunset I’m going to walk out to the middle and pour it in. It’s only manners. That lake was a sea once, before anyone was about to see it. Ned’s salt’s got shells in it. I think it might like some news from home.
You’re to come. It’s formal. Hats.`,
      want: ['seacucumber', 'crispweed'], size: 1.4, ask: 'A reception afterwards, on the jetty. I’ve asked everybody.',
      thanks: 'It went in without a sound. It made a dark patch about as big as a plate. We all stood round it with our hats off, and Merv said, “Welcome back.”' },
    { t: 'Log of the Perhaps, continued', there: 'jetty',
      text: `Day 11,998. Wind light. Sea: absent. Skipper: present.
I’ve been offered a boat. A real one, on the coast, wet all round. Stan’s Col knows a man. I went and looked at the picture for a good long while.
Here’s what I think. That one down there’s got no shortage of captains. Everybody loves the sea. It’s easy to love the sea, it comes to you.
Somebody ought to stand by this one.
I kept back a teaspoon. I’d like it to be on dry land, with a friend, in case I ever need reminding what we’re expecting.
Capt. F. Marsh, S.S. Perhaps`,
      say: [['“Aye aye, Captain.”', 'Carry on. Oh, and you’ve been made first mate. The pay is nothing, but the view’s about eighty kilometres.'],
        ['“It’s a lovely lake, Flo.”', 'It is, isn’t it? It’s the best one I’ve ever seen. And I’ve seen the other one now.']] },
  ],
};

export const ned = {
  title: 'Second place',
  area: 'lake',
  keeps: {
    3: ['A racing cushion', 'Paisley. Slightly singed. Tested to seventy-one.'],
    6: ['The cup', 'World Land Speed Record, Sofa Class. Engraved with two names.'],
  },
  chapters: [
    { t: 'The day job',
      text: `Howdy neighbour!
Ned Sparrow. I rake the salt. You go up, you go back, you do that for eleven hours and at the end it looks exactly the same but in lines. I love it. It’s like mowing the moon.
Then at knock-off I go two hundred metres that way and try to break the World Land Speed Record.
In a sofa.
It’s a three-seater! I’m not mad!
Ned`,
      want: ['crispweed', 'rattlebean'], size: 0.7, ask: 'I need some ballast, and I need some lunch. If you send enough I can do both.',
      thanks: 'Sixty-six kilometres an hour, mate! And I had a bean left!' },
    { t: 'Technical matters',
      text: `People ask about the engine. It’s off a pump. People ask about the brakes, and I say yes, good question.
The trouble is lift. At fifty she wants to be an armchair. At sixty the cushions go. I lost a good one on Sunday, it went up like a pheasant, and Flo logged it as a bird.
I’m thinking of taking the arms off, to streamline her. But then where do you put your cup of tea?`,
      say: [['“Keep the arms.”', 'THANK you. That’s what I said. What’s the point of being the fastest if you’re not comfortable?'],
        ['“Glue the cushions.”', 'Glue! See, this is why you want a farmer on the team. I’ve been sitting on them HARDER.']] },
    { t: 'Second',
      text: `You saw the trophy table. You’ll have seen it says I’m second.
There’s only ever been one run faster than mine. Seventy-eight kilometres an hour, 14 April 1996. I was there. I was running behind it, yelling.
It was me sister. Peg. She’d come over to see the lake, and she had a lie-down on the sofa after lunch, and the handbrake slipped.
She slept through the whole thing. She woke up nine kilometres away and said, “Is there any more tea?”
I’ve never told her. I’ve been trying to beat a woman who was having a nap.`,
      want: ['flamingofig', 'crispweed'], size: 1, ask: 'Something slippery for the axles. Pru says figs. Pru says it’s “sound in principle”.',
      thanks: 'Seventy-one! It smelt like jam the whole way! Seven to go!' },
    { t: 'She’s coming', there: 'saltshed',
      text: `Peg’s written. She’s coming on the train on Saturday week. She’s seventy-one, she’s got a new hip, and she wants to “see what Ned’s been up to all these years”.
What do I SAY? It’s all over the shed! It’s on the cup! “P. Sparrow, 78 km/h.” She doesn’t know she’s P. Sparrow!
I could put a sheet over it. But she always looks under a sheet. She was a nurse.`,
      say: [['“Tell her. She’ll be thrilled.”', 'You reckon? I suppose she’s been a world champion for thirty years and nobody’s bought her a drink.'],
        ['“Ask her how she did it.”', 'Ha! “Peg, what’s your secret?” “Well, Ned, I had the corned beef.”']] },
    { t: 'The line-up',
      text: `I told her. I got her a chair, and I told her the lot.
She was quiet for a bit. Then she said, “Edward. You’ve been chasing me round a lake for thirty years and you never rang?”
And I said, “I wanted to have something to tell you.”
And she said, “You great lump, I’d have liked to hear about the salt.”
Then she got up, and she walked all round the sofa and kicked a wheel, and she said, “It’s a three-seater. What are you doing in it by yourself?”
Race day’s tomorrow. Whole town’s coming.`,
      want: ['seacucumber', 'crispweed'], size: 1.4, ask: 'It’s a race meeting! There’s got to be a pie stand! It’s practically the law!',
      thanks: 'Dot’s got four trestles up, and BAZZA’s calling it over the speaker. My hands are shaking, mate. It’s not the speed.' },
    { t: 'Official result',
      text: `Eighty-one.
EIGHTY-ONE! The dust came up and we could see the flag! Peg drove. I did the tea. I had my foot on a cushion and she had hers flat to the floor. She yelled the entire way and it wasn’t a word, it was just a noise, and I was making it as well.
We were nine kilometres out before either of us thought about the brakes.
They’ve put both names on the cup. I looked at it, and I didn’t feel fast. I felt like the sofa was full.
She’s staying till Easter. She’s got views on how I rake. Would you keep the cup at yours? We’ve decided we don’t want to look at it, we want to beat it.`,
      say: [['“What’s next?”', 'There’s a wardrobe in the shed, mate. Peg’s eyeing it off.'],
        ['“You’re not second any more.”', 'No. I’m in the middle seat. It’s better.']] },
  ],
};
