// The Small Hours: a journal of society, weather and glass.
// Sent by wireless every night from the Meridian Tower in Port Halcyon, a grand city on the far
// coast. It is written by THE CONCIERGE, the hotel's automated night host, who comes on at eleven.
// The rooms in the plates are empty because it is three in the morning and everybody is in bed.
// The plates are Will's "The Private Floor" and "The Small Hours" series, plus his studies of
// an old American novel, which the Concierge found in the hotel library.
import { DAY, rotate, deal, esc, imgSrc } from './paper-util.js';
import { farmStories } from './paper-farm.js';
import { MORE_FEATURES, MORE_NOTES, MORE_ARRIVALS, MORE_LIFTS, MORE_WEATHER, MORE_LOST } from './more-hours.js';

const PLATES = [
  { file: 'art/paper/floor-the-last-lift.jpg', title: 'The Last Lift', cap: 'The last lift leaves at eleven. It stops at every floor, opens, waits, and closes again, the way a good dog checks every room before bed.' },
  { file: 'art/paper/floor-the-onyx-pool.jpg', title: 'The Onyx Pool', cap: 'The rooftop pool at closing, kept at twenty-eight degrees. The last swimmer left at nine and has rung down twice about her other slipper.' },
  { file: 'art/paper/floor-the-orchid-house.jpg', title: 'The Orchid House', cap: 'Rain on the glass dome since Tuesday. The orchids have taken it beautifully. The gardener has taken it personally.' },
  { file: 'art/paper/floor-side-two.jpg', title: 'Side Two', cap: 'The gentleman in Suite 41 turned the record over at ten past two. Suite 40 has asked the Concierge to have a word. The Concierge went up, and stayed for side two.' },
  { file: 'art/paper/floor-a-table-for-two.jpg', title: 'A Table for Two', cap: 'The long table seats fifty. Two people booked it. They sat at the same end and shared the one bread roll, and have booked it again for Friday.' },
  { file: 'art/paper/floor-the-hour-between-trains.jpg', title: 'The Hour Between Trains', cap: 'The 1.14 left at 1.14, with one passenger, asleep, who had wanted the 12.14. The guard has put a blanket on him and will try again on the way back.' },
  { file: 'art/paper/floor-the-empty-ballroom.jpg', title: 'After the Ball', cap: 'The ballroom at ten to three. One pair of gloves on the piano, two glasses, and a good deal of somebody’s feather boa. Lost Property has been sent for a bigger box.' },
  { file: 'art/paper/floor-breakfast-above-the-weather.jpg', title: 'Breakfast Above the Weather', cap: 'Breakfast on the eightieth floor, above the fog. The croissants are warm. The guest is late. The Concierge has turned the coffee pot to face the door.' },
  { file: 'art/paper/hours-the-car-upstairs.jpg', title: 'The Car Upstairs', cap: 'The motor car on the eighty-fourth floor was a birthday present. It came up in the lift. Nobody has worked out how to tell the owner that it does not go down.' },
  { file: 'art/paper/hours-the-pearl-clasp.jpg', title: 'The Pearl Clasp', cap: 'Mrs Vane of the Garnet Suite, dressing for a dinner that began an hour ago. She asks that the paper report she looked very well. She did. They held the soup.' },
  { file: 'art/paper/hours-weather-moving-in.jpg', title: 'Weather Moving In', cap: 'A storm crossed the harbour at dusk. The library filled at once with people who said they had been meaning to read more.' },
  { file: 'art/paper/hours-the-late-showing.jpg', title: 'The Late Showing', cap: 'The private cinema, ready for the late picture. It is about a boat. The two armchairs are booked under different names by people who arrive together.' },
  { file: 'art/paper/hours-rain-on-the-glass.jpg', title: 'Rain on the Glass', cap: 'The bathhouse on the sixtieth floor, drawn every evening at nine. A judge comes down at ten past and sings. Nobody has mentioned it to him. It carries.' },
  { file: 'art/paper/hours-one-window-left-on.jpg', title: 'One Window Left On', cap: 'The Meridian Tower from the river, with the kitchens lit and the bread going in. The boat belongs to the baker, who is late.' },
  { file: 'art/paper/hours-frost-on-the-parterre.jpg', title: 'Frost on the Parterre', cap: 'Frost on the gardens this morning. The gardener combed the gravel into its usual fan and stood back to admire it. A duck then walked across it.' },
  { file: 'art/paper/hours-before-the-city-wakes.jpg', title: 'Before the City Wakes', cap: 'The city from the observatory at a quarter to five, perfectly still. Then one light, then a tram, then somebody dropping a crate of milk. Good morning.' },
];

const LIBRARY = [
  { file: 'art/paper/gatsby-a-hand-delivered-invitation.jpg', title: 'A Hand-Delivered Invitation', cap: 'An invitation, delivered by hand, to a party on Long Island a century ago. The Concierge has replied on behalf of the hotel, accepting with pleasure.' },
  { file: 'art/paper/gatsby-across-the-courtesy-bay.jpg', title: 'Across the Courtesy Bay', cap: 'A man on a lawn at dusk, reaching towards a green light across the water. The Concierge knows that light. It is the end of the ferry wharf. Still, one understands him completely.' },
  { file: 'art/paper/gatsby-the-shirts.jpg', title: 'The Shirts', cap: 'A woman weeps into a heap of beautiful shirts. The fourth-floor laundry would like it known that it can manage tears of any kind, and silk.' },
  { file: 'art/paper/gatsby-the-uncut-pages.jpg', title: 'The Uncut Pages', cap: 'A guest at a party, astonished that the library’s books are real. Ours are real too, and three are overdue. The Concierge is not naming Suite 12.' },
];

const FEATURES = [
  { head: 'The Season Opens, Loudly', body: 'The Meridian Tower is pleased to report that the social season has opened. The ballroom was polished, the orchestra was tuned, and four hundred guests were each announced by name, one of them twice, as he enjoyed it. The Concierge comes on at eleven and so saw only the leaving. One learns a great deal about a party from the leaving. This one was excellent. Somebody went home in the palm.' },
  { head: 'On the Matter of the Lights', body: 'Readers occasionally ask why the lights of Port Halcyon are on all night. The answer is that somebody is always up. There is a baker on the point, a nurse on the hill, a man on Garnet Street who is learning the trombone, and everyone who lives near him. From the harbour it looks like the most glamorous city in the world. It is mostly people who cannot sleep because of the trombone.' },
  { head: 'A Letter from the Interior', body: 'The Concierge has received, by post, a paper called the Inland Courier, from a small town in the red country. It reports a reactor named Mabel, a kelpie, and a farm growing pumpkins that light up. The Concierge read it three times and has had it framed in the lobby, where guests take it for fiction. If the farmer is reading: there is a suite for you here whenever you like. Bring the dog. We have a very good carpet, and we are insured.' },
  { head: 'The Etiquette of the Lift', body: 'One faces the front. One does not press a button that is already lit, however strongly one feels. If the lift stops and nobody is there, one says “after you” to the corridor. Conversation is permitted between floors one and four, and must be finished by five. The Concierge has followed these rules for many years and has only once been told a secret, between thirty and thirty-one. It was very good.' },
  { head: 'The Harbour Is Very High This Week', body: 'The king tide has come up to the third step of the Customs House, which is one step further than last year and exactly level with the shoes of the Customs men. The ferries are arriving slightly above the wharf and passengers have been stepping down into the city, which gives everybody a sense of occasion. It will be back to normal by Thursday. The Customs men have asked to keep the boat.' },
  { head: 'Society Engagement: the Tower and the Fog', body: 'The Meridian Tower and the fog that comes up the harbour every autumn have announced that they will continue to see each other. The fog arrives each evening, wraps round the forty-fifth floor, and leaves before breakfast. Guests on forty-four can see everything and guests on forty-six can see everything. Guests on forty-five have been offered a discount. The tower has been asked whether it is serious. It is a tower.' },
  { head: 'In Praise of the Night Shift', body: 'The Concierge would like to thank the lift, the boiler, the telephone exchange, the bread oven, the ice machine and the little brass clock in the lobby, all of whom work every night without a break, a raise or a single compliment. Also Gordon, on the door, who gets the break and the raise. Here is the compliment. You are all doing marvellously. Gordon, your cap.' },
  { head: 'Have You Seen This Gentleman?', body: 'A guest in a white dinner jacket was observed in the library on Friday, reading by the fire. When the Concierge arrived with a tray he had gone up to bed, leaving a detective novel open at page one hundred and twelve. The Concierge glanced at the page. The Concierge has now read the whole book, and knows, and would very much like him to come down so that it can be discussed.' },
  { head: 'The View from Floor Ninety', body: 'On a clear night one can see the whole curve of the coast from the observatory and, very far inland, a faint green glow on the horizon, like a lamp left on in a farmhouse. An astronomer staying on eighty-eight has named it after himself. The Concierge has the Inland Courier, and knows a paddock of beetroot when it sees one, and has not had the heart to tell him.' },
  { head: 'Dress Code: Unchanged', body: 'For the avoidance of doubt, the dress code in the dining room remains evening wear after seven. A gentleman on Tuesday came down in a dressing gown and argued that it was evening and that he was wearing it. The Concierge consulted the card on the table. He is quite right. He was given the good table, and the card is being reprinted.' },
];

const NOTES = [
  'Mrs Vane of the Garnet Suite has been seen at the window again. She waves to the ferries. On Wednesday a ferry waved back, by going round in a circle, and was spoken to.',
  'The orchestra played until two. The ice sculpture was a swan. It has since become a duck and is expected to be a puddle by Wednesday.',
  'Tea in the Palm Court has moved to four o’clock. It was always at four o’clock. The Concierge simply wished to announce something.',
  'The swans on the boating lake have nested in a rowing boat named DOROTHY. The boat’s owner, also Dorothy, has taken up walking.',
  'A telegram arrived for the Ambassador. It reads: ARRIVING TUESDAY STOP. It does not say which. The Concierge is preparing for all of them.',
  'The piano in the ballroom is tuned every Monday. By Sunday it is a quarter-tone flat. The tuner blames the heat. The Concierge blames Saturday.',
  'The barber on the mezzanine is open until midnight, for gentlemen who have come to a decision.',
  'Lost: one pearl earring, left ear, last seen in the Onyx Pool. The lady has kindly asked that nobody else stop swimming on her account.',
  'The doorman has been polished. He was always a statue. Gordon stands next to him and would like it known that he is not.',
  'The florist on the roof reports that lilies are up, roses are down, and that a pumpkin sent from the interior has been lighting the stairwell since March.',
  'Lord and Lady Fanshawe of Nowhere Hall have once again declined our invitation. They live on thirty-one. We will ask again next week.',
  'The 7.40 tram ran past the hotel exactly on time with its bell going, for the joy of it. The driver retires on Friday. All windows are asked to wave.',
];

const ARRIVALS = ['Fourteen, and a cello, which was given its own key.', 'Two, from the late train. Very wet. Very cheerful.', 'A honeymoon couple. The porter has been told to cough.', 'One moth, Suite 9. Made welcome.', 'A taxi came to the door, waited, and turned out to be for next door. We waved.', 'None after midnight. The porter has caught up on his whistling.'];
const LIFTS = ['All six lifts in service. Lift four sings.', 'Lift two stopped at the ninth floor for eleven minutes. Two guests are now engaged.', 'All lifts in service. The bellboy has asked for a stool and a raise. He has been given a stool.', 'Lift six went to the roof by itself to see the sunrise. Permission granted, retrospectively.'];
const WEATHER = ['Fog to the forty-fifth floor. Clear above. Stars by appointment.', 'Rain on the glass all night. Very fine. Recommended.', 'A light frost on the parterre. Shawls at the desk.', 'A storm out at sea, approaching politely.', 'Still. The harbour like a dark mirror. Several guests are using it as one.'];
const LOST = ['One white glove, piano lid.', 'Gentleman’s pocket watch, stopped at 4.17. Gentleman still thinks it is 4.17.', 'A dance card, every line filled with the same name. We are so pleased for them.', 'A key to Room 0. We do not have a Room 0. We have had a look.', 'An umbrella, still wet, from a week without rain. The Concierge admires a mystery.', 'One small dog lead. Dog since found, in the kitchen, employed.'];

function edition(day, latest, news) {
  const date = new Date(day * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const main = rotate(PLATES, day, 0, 3);
  const second = rotate(PLATES, day, 8, 3);
  const book = rotate(LIBRARY, day, 1);
  const feat = deal([...FEATURES, ...MORE_FEATURES], day, 1, 21)[0];
  const notes = deal([...NOTES, ...MORE_NOTES], day, 3, 22);
  const inland = farmStories(news, 'hours', day, latest, { dated: 2, now: 1 });
  const plate = (p, cls) => `<figure class="sm-plate ${cls}"><div class="sm-frame"><img src="${imgSrc(p.file)}" alt="${esc(p.title)}" loading="lazy"></div><figcaption><b>${esc(p.title)}</b>${esc(p.cap)}</figcaption></figure>`;
  return `<section class="sm-ed">
    <div class="sm-dateline"><span>${esc(dateStr)}</span><span class="sm-dia">◆</span><span>${latest ? 'Tonight’s number' : 'From the cabinet'}</span></div>
    ${plate(main, 'sm-wide')}
    <article class="sm-feature">
      <h2>${esc(feat.head)}</h2>
      <p class="sm-by">From The Concierge, Meridian Tower</p>
      <p class="sm-body">${esc(feat.body)}</p>
    </article>
    ${inland.length ? `<aside class="sm-box sm-inland"><h4>By Wireless from the Interior</h4>${inland.map((n) => `<p>${esc(n)}</p>`).join('<div class="sm-orn">❦</div>')}</aside>` : ''}
    <div class="sm-pair">
      <aside class="sm-box"><h4>Society Notes</h4>${notes.map((n) => `<p>${esc(n)}</p>`).join('<div class="sm-orn">❦</div>')}</aside>
      <aside class="sm-box sm-desk">
        <h4>The Front Desk</h4>
        <dl>
          <dt>Tonight’s arrivals</dt><dd>${esc(deal([...ARRIVALS, ...MORE_ARRIVALS], day, 1, 23)[0])}</dd>
          <dt>The lift report</dt><dd>${esc(deal([...LIFTS, ...MORE_LIFTS], day, 1, 24)[0])}</dd>
          <dt>Weather at altitude</dt><dd>${esc(deal([...WEATHER, ...MORE_WEATHER], day, 1, 25)[0])}</dd>
          <dt>Lost property</dt><dd>${esc(deal([...LOST, ...MORE_LOST], day, 1, 26)[0])}</dd>
        </dl>
      </aside>
    </div>
    ${plate(second, 'sm-wide')}
    <div class="sm-library">
      <h4>From the Library</h4>
      <p class="sm-libnote">Plates from an old American novel found in the reading room, illustrated by an unknown hand.</p>
      ${plate(book, book.file.includes('uncut') ? 'sm-tall' : 'sm-wide')}
    </div>
  </section>`;
}

export function renderHours({ now = Date.now(), farm } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, k === 0, farm && farm.news));
  return `<div class="sm">
    <header class="sm-mast">
      <div class="sm-sun"></div>
      <div class="sm-over">A Journal of Society, Weather &amp; Glass</div>
      <h1>The Small Hours</h1>
      <div class="sm-under">By wireless from the Meridian Tower · Port Halcyon · Where somebody is always up</div>
    </header>
    ${eds.join('<div class="sm-rule"><span>◆ ◆ ◆</span></div>')}
    <footer class="sm-end">The Small Hours is composed nightly by The Concierge and sent inland on the long-wave, for anybody still awake. If you are, the Concierge recommends warm milk, side two of something, and bed.</footer>
  </div>`;
}
