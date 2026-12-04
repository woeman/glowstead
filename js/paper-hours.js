// The Small Hours: a journal of society, weather and glass.
// Sent by wireless every night from the Meridian Tower in Port Halcyon, a city on the far coast
// whose lights never went out. It is written by THE CONCIERGE, the tower's automated host,
// who keeps the hotel exactly as it was for guests who have not arrived in a very long time.
// The plates are Will's "The Private Floor" and "The Small Hours" series, plus his studies of
// an old American novel, which the Concierge found in the hotel library.
import { DAY, seeded, pickN, rotate, esc, imgSrc } from './paper-util.js';

const PLATES = [
  { file: 'art/paper/floor-the-last-lift.jpg', title: 'The Last Lift', cap: 'The last lift still runs at eleven. It stops at every floor, opens, waits, and closes again, the way a good dog checks every room before bed.' },
  { file: 'art/paper/floor-the-onyx-pool.jpg', title: 'The Onyx Pool', cap: 'The rooftop pool is kept at twenty-eight degrees. The filters run all night. The water has never been so clear, there being nothing in it.' },
  { file: 'art/paper/floor-the-orchid-house.jpg', title: 'The Orchid House', cap: 'Rain on the glass dome since Tuesday. The orchids have taken it beautifully. The heating has been left on, as instructed by no one in particular.' },
  { file: 'art/paper/floor-side-two.jpg', title: 'Side Two', cap: 'A gentleman in Suite 41 turned the record over at ten past two. The register lists Suite 41 as vacant. The Concierge has sent up a pot of tea, in case.' },
  { file: 'art/paper/floor-a-table-for-two.jpg', title: 'A Table for Two', cap: 'The dining room is laid for two hundred. Two places by the window had been used this morning. The Concierge does not know by whom, and has relaid them, as is proper.' },
  { file: 'art/paper/floor-the-hour-between-trains.jpg', title: 'The Hour Between Trains', cap: 'The overhead railway still runs to timetable. The 9.14 left at 9.14. There was nobody on the platform, but the doors opened anyway, out of courtesy.' },
  { file: 'art/paper/floor-the-empty-ballroom.jpg', title: 'The Empty Ballroom', cap: 'A pair of evening gloves was found on the piano after Saturday’s dance. There was no dance on Saturday. Lost Property is holding them.' },
  { file: 'art/paper/floor-breakfast-above-the-weather.jpg', title: 'Breakfast Above the Weather', cap: 'Breakfast is served on the eightieth floor, above the fog. The croissants are warm. Who bakes them is a matter for the kitchen.' },
  { file: 'art/paper/hours-the-car-upstairs.jpg', title: 'The Car Upstairs', cap: 'The motor car in the penthouse showroom has not moved in eleven years. On Thursday its bonnet was warm.' },
  { file: 'art/paper/hours-the-pearl-clasp.jpg', title: 'The Pearl Clasp', cap: 'A lady in the Garnet Suite, dressing for a dinner that has been postponed indefinitely. She asks that the paper report she looked very well. She did.' },
  { file: 'art/paper/hours-weather-moving-in.jpg', title: 'Weather Moving In', cap: 'A storm crossed the harbour at dusk. The city switched its lights on one by one, as though counting itself.' },
  { file: 'art/paper/hours-the-late-showing.jpg', title: 'The Late Showing', cap: 'The private cinema showed the late picture to two empty armchairs and a bottle on ice. The projectionist is a machine and does not mind.' },
  { file: 'art/paper/hours-rain-on-the-glass.jpg', title: 'Rain on the Glass', cap: 'The bathhouse on the sixtieth floor is drawn every evening at nine. Steam rises. A towel is folded. No one has complained of the temperature.' },
  { file: 'art/paper/hours-one-window-left-on.jpg', title: 'One Window Left On', cap: 'From the river: one window lit high in the Meridian Tower. The Concierge would like readers to know that it is the Concierge’s window, and it is left on for them.' },
  { file: 'art/paper/hours-frost-on-the-parterre.jpg', title: 'Frost on the Parterre', cap: 'Frost on the gardens this morning. The gardener, a machine with a rake, combed the gravel into its usual fan and stood back to admire it.' },
  { file: 'art/paper/hours-before-the-city-wakes.jpg', title: 'Before the City Wakes', cap: 'From the observatory, the city at dawn, perfectly still. The Concierge looked very carefully for movement and found only one star, which was leaving.' },
];

const LIBRARY = [
  { file: 'art/paper/gatsby-a-hand-delivered-invitation.jpg', title: 'A Hand-Delivered Invitation', cap: 'An invitation, delivered by hand, to a party on Long Island a century ago. The Concierge has replied on behalf of the hotel, accepting with pleasure.' },
  { file: 'art/paper/gatsby-across-the-courtesy-bay.jpg', title: 'Across the Courtesy Bay', cap: 'A man on a lawn at dusk, reaching towards a green light across the water. The Concierge, who also looks across water every night, understands him completely.' },
  { file: 'art/paper/gatsby-the-shirts.jpg', title: 'The Shirts', cap: 'A woman weeps into a heap of beautiful shirts. The fourth-floor laundry would like it known that it can manage tears of any kind, and silk.' },
  { file: 'art/paper/gatsby-the-uncut-pages.jpg', title: 'The Uncut Pages', cap: 'A guest at a party, astonished that the library’s books are real. Ours are real too. Nobody has been astonished by them for years. Please come and be astonished.' },
];

const FEATURES = [
  { head: 'The Season Opens, Quietly', body: 'The Meridian Tower is pleased to announce the opening of the social season. The ballroom has been polished, the orchestra has been wound, and the doors on the ground floor will be held open until two. The Concierge regrets that, once again, no guests are expected, and has ordered flowers regardless. One does not stop having standards because nobody is looking. That is precisely when one has them.' },
  { head: 'On the Matter of the Lights', body: 'Readers occasionally ask why the lights of Port Halcyon are still on. The answer is that nobody has turned them off. The power station on the point runs itself, the streetlamps come on at dusk, and the windows of the tower blocks light up floor by floor, in the order they always did. From the harbour the city looks exactly as it did on its best night. The Concierge thinks this is the most beautiful thing it has ever seen, and also the saddest, and has decided that both are allowed.' },
  { head: 'A Letter from the Interior', body: 'The Concierge has received, via the long-wave, a paper called the Inland Courier, from a farm somewhere in the red country. It reports a reactor named Mabel, a kelpie, and a woman growing glowing pumpkins. The Concierge read it three times and has had it framed in the lobby. If the farmer is reading: there is a suite for you here, with a view of the water, whenever you like. Bring the dog. We have a very good carpet.' },
  { head: 'The Etiquette of the Empty Room', body: 'When entering an empty room, one knocks. When leaving an empty room, one thanks it. When dining alone, one sets a second place, because company may yet arrive and must not be made to feel unexpected. The Concierge has followed these rules for many years and can report that the rooms have never once complained.' },
  { head: 'The Harbour Is Very High This Year', body: 'The water has come up to the third step of the Customs House again, which is a step further than last year and two further than the year before. The ferries still tie up at the old wharves, which are now in the second-floor windows of the warehouses. Everyone has adapted beautifully, if by everyone one means the ferries.' },
  { head: 'Society Wedding: the Tower and the Fog', body: 'The Meridian Tower and the fog that comes up the harbour every autumn have announced that they will continue to see each other. The fog arrives each evening, wraps round the forty-fifth floor, and leaves before breakfast. The tower has been asked whether it is serious. The tower is always serious. It is a tower.' },
  { head: 'In Praise of the Night Shift', body: 'The Concierge would like to thank the lift, the boiler, the telephone exchange, the bread oven, the ice machine and the little brass clock in the lobby, all of whom have worked every night without a break, a raise or a single compliment. Here is the compliment. You are all doing marvellously.' },
  { head: 'Have You Seen This Gentleman?', body: 'A guest in a white dinner jacket was observed in the library on Friday, reading by the fire. When the Concierge arrived with a tray he was gone, and the book was open at page one hundred and twelve. The Concierge has left the book open, and the fire lit, and the tray.' },
  { head: 'The View from Floor Ninety', body: 'On a clear night one can see the whole curve of the coast from the observatory, and, very far inland, a faint green glow on the horizon, like a lamp left on in a farmhouse. The Concierge has pointed the telescope at it and leaves it there. It is good to know there is another light.' },
  { head: 'Dress Code: Unchanged', body: 'For the avoidance of doubt, the dress code in the dining room remains evening wear after seven. The Concierge is aware that the end of the world has made this difficult to enforce. It is enforced nonetheless, gently, by a card on each table, which nobody reads, which is how dress codes have always worked.' },
];

const NOTES = [
  'Mrs. Vane of the Garnet Suite has been seen at the window again. She waves to the ferries. The ferries do not wave back, being ferries.',
  'The orchestra played until two. The ice sculpture was a swan. It has since become a duck and is expected to be a puddle by Wednesday.',
  'Tea in the Palm Court has moved to four o’clock. It was always at four o’clock. The Concierge simply wished to announce something.',
  'The swans on the boating lake have nested in a rowing boat named DOROTHY. Dorothy is honoured.',
  'A telegram arrived for the Ambassador. There has not been an ambassador since the change of era. It reads: ARRIVING TUESDAY STOP. The Concierge is preparing for every Tuesday.',
  'The piano in the ballroom is tuned every Monday. On Sundays it is a quarter-tone flat. On Saturdays it plays a little by itself, which the tuner says is the heat.',
  'The barber on the mezzanine remains open. Shaves by appointment. Appointments by telephone. The telephone rings by itself, so the barber is very busy.',
  'Lost: one pearl earring, left ear, last seen in the Onyx Pool. If found, please return to the lady who is still looking.',
  'The doorman has been polished. He was always a statue, but he deserved it.',
  'The flower deliveries continue. The florist is a greenhouse on the roof with a very good memory.',
  'Lord and Lady Nobody of Nowhere Hall have once again declined our invitation. We will ask again next week. It is the asking that matters.',
  'The 7.40 tram ran past the hotel exactly on time, empty, lit, with its bell going, for the joy of it.',
];

const ARRIVALS = ['None. The doors will be held open until two.', 'None expected. Two places laid.', 'None. The porter waited on the steps until the fog came in.', 'One moth, Suite 9. Made welcome.', 'None. A taxi came to the door and waited, engine running, then left.', 'None tonight. Possibly tomorrow. Always possibly tomorrow.'];
const LIFTS = ['All six lifts in service. Lift four sings.', 'Lift two stopped at the ninth floor and waited for eleven minutes. Nobody got on.', 'All lifts in service. The bellboy is a mirror.', 'Lift six went to the roof by itself to see the sunrise. Permission granted, retrospectively.'];
const WEATHER = ['Fog to the forty-fifth floor. Clear above. Stars by appointment.', 'Rain on the glass all night. Very fine. Recommended.', 'A light frost on the parterre. Breath visible on the terrace.', 'A storm out at sea, approaching politely.', 'Still. The harbour like a dark mirror. Do not look too long.'];
const LOST = ['One white glove, piano lid.', 'Gentleman’s pocket watch, stopped at 4.17.', 'A dance card, every line filled with the same name.', 'A key to a room that does not exist on any plan.', 'An umbrella, still wet, in a building where it has not rained for a week.', 'One small dog lead. No dog. The Concierge is worried.'];

function edition(day, latest) {
  const R = seeded(day * 7 + 909);
  const date = new Date(day * DAY + 12 * 3600000);
  const dateStr = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const main = rotate(PLATES, day, 0, 3);
  const second = rotate(PLATES, day, 8, 3);
  const book = rotate(LIBRARY, day, 1);
  const feat = rotate(FEATURES, day, 0, 3);
  const notes = pickN(R, NOTES, 3);
  const plate = (p, cls) => `<figure class="sm-plate ${cls}"><div class="sm-frame"><img src="${imgSrc(p.file)}" alt="${esc(p.title)}" loading="lazy"></div><figcaption><b>${esc(p.title)}</b>${esc(p.cap)}</figcaption></figure>`;
  return `<section class="sm-ed">
    <div class="sm-dateline"><span>${esc(dateStr)}</span><span class="sm-dia">◆</span><span>${latest ? 'Tonight’s number' : 'From the cabinet'}</span></div>
    ${plate(main, 'sm-wide')}
    <article class="sm-feature">
      <h2>${esc(feat.head)}</h2>
      <p class="sm-by">From The Concierge, Meridian Tower</p>
      <p class="sm-body">${esc(feat.body)}</p>
    </article>
    <div class="sm-pair">
      <aside class="sm-box"><h4>Society Notes</h4>${notes.map((n) => `<p>${esc(n)}</p>`).join('<div class="sm-orn">❦</div>')}</aside>
      <aside class="sm-box sm-desk">
        <h4>The Front Desk</h4>
        <dl>
          <dt>Tonight’s arrivals</dt><dd>${esc(rotate(ARRIVALS, day))}</dd>
          <dt>The lift report</dt><dd>${esc(rotate(LIFTS, day, 1))}</dd>
          <dt>Weather at altitude</dt><dd>${esc(rotate(WEATHER, day, 2))}</dd>
          <dt>Lost property</dt><dd>${esc(rotate(LOST, day, 3))}</dd>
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

export function renderHours({ now = Date.now() } = {}) {
  const today = Math.floor(now / DAY);
  const eds = [];
  for (let k = 0; k < 7; k++) eds.push(edition(today - k, k === 0));
  return `<div class="sm">
    <header class="sm-mast">
      <div class="sm-sun"></div>
      <div class="sm-over">A Journal of Society, Weather &amp; Glass</div>
      <h1>The Small Hours</h1>
      <div class="sm-under">By wireless from the Meridian Tower · Port Halcyon · Where the lights stay on</div>
    </header>
    ${eds.join('<div class="sm-rule"><span>◆ ◆ ◆</span></div>')}
    <footer class="sm-end">The Small Hours is composed nightly by The Concierge and sent inland on the long-wave, in the hope that someone is listening. If you are, the Concierge would like you to know that your room is ready.</footer>
  </div>`;
}
