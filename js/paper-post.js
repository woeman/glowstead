// The Alas Springs Post-Human: the town paper, written and delivered by DISPATCH.
// Will's edition (made with ChatGPT, 2026-12-04, "The-Alas-Springs-Post-Human.pdf" in his
// farm-game folder), set out as a nine-folio weekly. It comes out "every Tuesday", so it is
// one fixed edition rather than a new one each day. The botanical funnies are his pictures.
import { esc, imgSrc } from './paper-util.js';

const P = (f) => imgSrc(`art/paper/post-${f}.jpg`);

const BRIEFS_A = [
  ['Many happy returns', 'The High Street pothole turned thirty on Monday. Nell laid a wreath on the spot where the bottom was last seen. Motorists wishing to sign the visitors’ book will find it in the glovebox of the last vehicle to attend.'],
  ['Bird beats rap', 'A galah charged with loitering outside the Gal ah has produced a receipt for six sunflower seeds. It is entitled to remain on the premises until it has finished its purchase, which it is now eating with almost unbearable deliberation.'],
  ['Power prices flat', 'MABEL, the stencilled boiler drum that runs the farm, went up a semitone during milking. The red kelpie lay across her inlet pipe and brought her back into tune. His appointment as energy regulator is effective immediately.'],
  ['Coastal outlook', 'Our weather desk rang the coast for the forty-first year running. Its last bulletin, ‘We’ll wait for the weather, thanks all the same’, remains the most recent forecast and an unusually courteous way of ending a continent.'],
];
const BRIEFS_B = [
  ['Danger money', 'The safety lamp over the Tomorrow Room stairs has gone out. A beet leaf has taken the night shift on the understanding that it may be eaten at retirement. This is substantially better than the previous arrangement, under which it could be eaten at lunch.'],
  ['Business confidence', 'A saucer of cream was placed in the proposed ice-cream counter to test demand. By closing time the saucer was clean and a sample of red dog hair had been left in the customer feedback slot.'],
  ['Roadhouse repairs', 'The blown neon letter at the Gal ah can be replaced for nine eggs. Nell favours leaving the gap. ‘Somewhere for the swallows to sit,’ she said, whereupon the Trust discovered it had been maintaining an aviary for free.'],
  ['Tree change', 'Three luminous seeds drifted over the shire boundary shortly after tea. They are the first family to leave town whose forwarding address could be established by standing on a chair.'],
];

const MINUTES = [
  'The ordinary meeting opened at 6.04 pm on the upturned fruit box behind the Gal ah. Nell occupied the chair, which made the box available for the minutes. Present, Nell. Minutes taken by Nell on the back of a seed invoice. Apology received from the chair after a screw came through.',
  'Item seven concerned the baths. The old stock tank is to have a shallow end. Given the level floor, the meeting agreed to achieve this by painting SHALLOW on whichever end the short customers prefer. Steps are to be fitted before any water goes in. Council recalled the difficulty of fitting the previous steps afterwards, particularly from the point of view of the person holding the spanner.',
  'A motion to replace the changing-room key was withdrawn when Nell reached into her pocket. The key bears a brass tag dated 1956. The original minute authorising its issue is in the same small backwards-sloping hand as tonight’s minute. A motion to accept the key without further discussion passed 1–0. The meeting rose at 6.19 pm to put a cushion on the chair.',
];

const TRUST = [
  'On behalf of the Trust I acknowledge receipt of the school exercise book marked TOWN PLAN. The little square beside the baths was mistaken for a convenience and costed accordingly. I accept your correction. A square of that size will hold an ice-cream counter provided the attendant agrees to conduct all turning round in the street.',
  'Of the thirty-six eggs held in trust, twelve are set aside for a boot last, eight for the counter, ten for steps into the old tank and six against breakage. The last six are kept on the bottom shelf. An institution which can survive the end of the banks ought to be able to survive somebody opening a cupboard.',
  'The London office has yet to countersign your request for a second boot last. I have exercised my local discretion. A cobbler obliged to make only left boots would be a poor inducement to a settler who had gone to the trouble of bringing both feet.',
  'Against each proposed arrival you have pencilled a small house. Opposite the third you have written ‘a proper town again’. The auditors require a definition of ‘proper’. I have enclosed the drawing of the kitchen table with the extra leaf in it. They may count the places themselves.',
];

const LOST = [
  ['Found, left boot', 'Size small, resoled until scarcely any of the original mud remains. A tram transfer from a London terminus lies under the insole. The owner may establish title by naming the blister. Nell has asked that the boot be put somewhere warm.'],
  ['Missing, stockman', 'Last wireless log, 18 June, year rubbed away. ‘Tell her the chooks got through. So did I.’ A stretcher inventory from further north lists three lengths of stockyard timber returned to stores and one patient departed without signing. Any later news may be left under the blue enamel cup.'],
  ['Lost, sensation of having come in here for something', 'Last experienced between pantry and back step. Finder is requested to say nothing for a moment as it generally comes back of its own accord. If accompanied by the secateurs, those are wanted urgently.'],
  ['Found, teaspoon', 'Recovered from the proposed deep end of the municipal baths. Handle engraved HOTEL DINING ROOM. A claimant purporting to represent the hotel must produce either matching cutlery or a hotel. The Trust considers this a generous choice.'],
];

const CLASSIFIEDS = [
  ['For sale', 'Tomorrow Room', 'One previous future. Sleeps four in considerable optimism. Inspection welcomed between ten and ten past, when the periscope catches the light. Vendor will consider a surface dwelling or a very good ladder.'],
  ['Wanted', 'Vanilla', 'Required for first batch of ice cream. White paint, face powder and assurances from persons who once saw vanilla will no longer be weighed on arrival. Reasonable eggs for the genuine article.'],
  ['Services', 'Holes minded', 'Going away? Leave your favourite hole with an experienced pothole. Same position guaranteed on return. Small holes kept separate from large ones until properly introduced. No responsibility for spontaneous tunnels.'],
  ['To let', 'One end of a bench', 'Sunny aspect. Other end occupied by a dog of quiet habits except when asleep, when he appears to be mustering a considerable distance. Applicants must enjoy incidental travel.'],
  ['Personal', 'MABEL seeks company', 'Steel boiler drum, securely bolted, warm throughout. Would meet another stationary party within humming distance. Enjoys a full pressure gauge and long evenings in. Please state key. Loose lids need not rattle.'],
  ['By tender', 'Fruit naming rights', 'Your family name on an exceptionally large pumpkin for the whole season. Once cut, rights revert to the soup. The editor will entertain a separate arrangement concerning the croutons.'],
  ['Repairs', 'Outlooks resilvered', 'Bring a gloomy outlook to the Gal ah chrome counter. Polish until you can see yourself in it. If still dissatisfied with the outlook, take one step to the left.'],
  ['Swap', 'Eight uniform seconds', 'Surplus from the school clock since it fell off the wall. Will trade for one long minute before the kettle boils. Time wasters welcome, for once in their professional lives.'],
  ['Public auction', 'Yesterday’s shade', 'Excellent condition at time of inspection. Sale to take place on the footpath at noon. Purchasers should make their own arrangements for finding it again by half past.'],
  ['Help wanted', 'Second scoop', 'Person required to hold ice-cream cone while proprietor demonstrates a double. Payment in kind, from the top down. Previous experience standing very still in front of a kelpie an advantage.'],
];

const LETTERS = [
  ['Still here', 'Sir, I took delivery of a paper called the Post-Human while halfway through peeling a potato. As you had to go round me to put it on the table, you are in a position to correct at least the first half of your statement. The second half I am prepared to let pass until I’ve had my tea.', 'N., Kitchen'],
  ['A matter of usage', 'Sir, ‘post’ refers to the delivery. The subscriber’s evident humanity is a matter of private satisfaction to this newspaper. I trust that clears up the matter to the satisfaction of the undersigned, who is a quite independent reader with a detachable left roller.', 'A Private Person, c/o Printing Works'],
  ['Sporting fairness', 'Sir, why was the chop awarded to the winner of last week’s obedience trial put back in the fridge? I draw your attention to the enclosed tracing of the fridge door and a damp indication of the precise height of the handle.', 'Four Feet for Fairness, Under Table'],
  ['A small acoustic correction', 'Dear Editor, the hum which your music critic described as ‘yearning towards B flat’ was an attempt to summon somebody with an oilcan. I am obliged to the reader who sent flowers. They have been placed in water at a respectful distance from my firebox.', 'A Lady of Pressure, Boiler Yard'],
];

// The botanical funnies: one picture and one line each.
const FUNNIES = [
  { f: 'strip-through-roads', t: 'Through Roads', c: 'Council’s new road map includes a ring road, seven cul-de-sacs and, on the western boundary, the beetle responsible for the bypass.' },
  { f: 'strip-night-teller', t: 'The Night Teller', c: 'Three drops banked overnight on the beet’s pink midrib have earned less interest than the news that Nell has three drops.' },
  { f: 'strip-assisted-migration', t: 'Assisted Migration', c: 'Asked how it would bring young families to the district, the dandelion waited for a favourable wind.' },
  { f: 'strip-after-hours', t: 'After-Hours Service', c: 'The night flower has left its lavender light on for moths who only want to use the lavatory.' },
  { f: 'strip-housing-spiral', t: 'The Housing Spiral', c: 'The fern has fitted every member of the family into one room and still found space for a rather good staircase.' },
  { f: 'strip-liquid-assets', t: 'Liquid Assets', c: 'The Trust has frozen the amber dividend pending the arrival of a saucer.' },
  { f: 'strip-rates-base', t: 'The Rates Base', c: 'The moss has installed street lighting and the lichen has provided cups, so naturally the plank has been revalued as a café.' },
  { f: 'strip-vacant-possession', t: 'Vacant Possession', c: 'The agent described the block as vacant, although the roots appear to have taken most of it with them.' },
];

// The strip desk: three-panel strips told in words, as DISPATCH files them.
const STRIPS = [
  { t: 'The safety campaign', p: [
    'DISPATCH pastes a poster over a rusty hole in the Tomorrow Room door. DISPATCH says, ‘Good news. The shelter now meets the visual standard.’',
    'Nell reads the poster. ‘In case of emergency, look through inspection hole.’ DISPATCH checks the drawing. ‘It should be just under the good news.’',
    'A small green beetle eats a neat circle through the poster. DISPATCH gets out its wages book. ‘Would you prefer to invoice us, or come on staff?’',
  ] },
  { t: 'The first double', p: [
    'At the empty ice-cream counter Nell holds up a cone. ‘When a little kid comes in, you ask if they’d like one scoop or two.’ DISPATCH practises leaning down to customer height.',
    '‘And if the customer can’t speak?’ asks DISPATCH. ‘Sometimes they point,’ says Nell. Two red ears come slowly up over the counter.',
    'The kelpie puts one paw on each flavour. DISPATCH stacks the scoops. ‘Madam, I believe the customer has brought his own spoons.’',
  ] },
  { t: 'A clean pair of heels', p: [
    'Nell hangs the shingle over the future boot shop. DISPATCH reads it aloud. ‘Repairs while you wait. What if they’ve walked a long way?’',
    'Nell turns a boot over on the last. Embedded in the heel is a faded luggage tack stamped MALAYA. ‘Then we give them a chair.’',
    'DISPATCH fetches the good kitchen chair. Nell lays down her hammer. ‘That one’s for the customers.’ DISPATCH holds it still. ‘First pair’s yours.’',
  ] },
];

// The crossword. The grid in Will's PDF came out scrambled, so the same eight answers are
// laid out again here in a grid that works, and the clues are numbered to match it.
const WORDS = [
  { a: 'SEAT', d: 'D', r: 0, c: 2, clue: 'One should be kept for a late arrival (4)' },
  { a: 'LAST', d: 'A', r: 2, c: 1, clue: 'A bootmaker puts this first (4)' },
  { a: 'TANK', d: 'D', r: 2, c: 4, clue: 'The baths, before their social promotion (4)' },
  { a: 'BEAK', d: 'A', r: 5, c: 1, clue: 'A galah’s considerable bill comes with one (4)' },
  { a: 'EGGS', d: 'D', r: 5, c: 2, clue: 'Town currency, payable by the dozen (4)' },
  { a: 'DUST', d: 'A', r: 8, c: 0, clue: 'The Weather left plenty to settle (4)' },
  { a: 'TUNE', d: 'D', r: 8, c: 3, clue: 'What the power station sings in, on a good day (4)' },
  { a: 'INK', d: 'A', r: 10, c: 2, clue: 'Black fraction of a newspaper’s operating budget (3)' },
];

function crossword() {
  const cells = new Map();
  let rows = 0, cols = 0;
  for (const w of WORDS) for (let i = 0; i < w.a.length; i++) {
    const r = w.r + (w.d === 'D' ? i : 0), c = w.c + (w.d === 'A' ? i : 0);
    cells.set(`${r},${c}`, w.a[i]);
    rows = Math.max(rows, r + 1); cols = Math.max(cols, c + 1);
  }
  // Number the starts in reading order, the usual way.
  const starts = [...new Set(WORDS.map((w) => `${w.r},${w.c}`))].sort((x, y) => {
    const [a, b] = x.split(',').map(Number), [c, d] = y.split(',').map(Number);
    return a - c || b - d;
  });
  const num = new Map(starts.map((s, k) => [s, k + 1]));
  let grid = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ch = cells.get(`${r},${c}`);
    const n = num.get(`${r},${c}`);
    grid += ch
      ? `<label class="po-cell" style="grid-row:${r + 1};grid-column:${c + 1}">${n ? `<i>${n}</i>` : ''}<input maxlength="1" autocapitalize="characters" autocomplete="off" spellcheck="false" data-a="${ch}" aria-label="Square"></label>`
      : '';
  }
  const list = (d) => WORDS.filter((w) => w.d === d)
    .map((w) => ({ n: num.get(`${w.r},${w.c}`), w }))
    .sort((x, y) => x.n - y.n)
    .map(({ n, w }) => `<li><b>${n}</b> ${esc(w.clue)}</li>`).join('');
  const answers = WORDS.map((w) => ({ n: num.get(`${w.r},${w.c}`), w }))
    .sort((x, y) => (x.w.d === y.w.d ? x.n - y.n : x.w.d === 'A' ? -1 : 1))
    .map(({ n, w }) => `${n}${w.d} ${w.a}`).join(' · ');
  return `<div class="po-cw">
    <div class="po-grid" style="grid-template-columns:repeat(${cols},var(--cw));grid-template-rows:repeat(${rows},var(--cw))">${grid}</div>
    <div class="po-clues"><h5>Across</h5><ol>${list('A')}</ol><h5>Down</h5><ol>${list('D')}</ol>
      <details class="po-ans"><summary>Answers, upside down in spirit</summary><p>${answers}</p></details></div>
  </div>`;
}

// Letters typed into the crossword turn green when right. Called after the paper is drawn.
export function wirePost(root) {
  root.querySelectorAll('.po-cell input').forEach((inp) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.slice(-1).toUpperCase();
      inp.parentElement.classList.toggle('ok', inp.value === inp.dataset.a);
    });
  });
}

const folio = (n) => `<div class="po-run"><span>THE ALAS SPRINGS POST-HUMAN</span><span>No. 84,311,006</span><span>FOLIO ${String(n).padStart(2, '0')}</span></div>`;
const foot = (left, right = 'TUESDAY, PROBABLY') => `<div class="po-foot"><span>${left}</span><span>${right}</span></div>`;
const brief = ([h, b]) => `<article class="po-brief"><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`;

function funnies(list, sub) {
  return `<section class="po-page po-dark">
    ${folio(list[0] === FUNNIES[0] ? 6 : 7)}
    <p class="po-kick">COMICS PAGE</p>
    <h2 class="po-h">The funny pages</h2>
    <p class="po-sub">COLOUR SUPPLEMENT / ${sub}</p>
    <div class="po-funnies">${list.map((s) => {
      const k = FUNNIES.indexOf(s) + 1;
      return `<figure class="po-fun"><div class="po-funimg"><img src="${P(s.f)}" alt="${esc(s.t)}" loading="lazy"></div><figcaption><span class="po-kick">STRIP ${k}</span><b>${esc(s.t)}</b>${esc(s.c)}</figcaption></figure>`;
    }).join('')}</div>
    ${foot('COLOUR SUPPLEMENT / BOTANICAL FUNNIES')}
  </section>`;
}

export function renderPost() {
  return `<div class="po">
    <section class="po-page">
      <div class="po-ears"><span>GLOWSTEAD / INLAND EDITION</span><span>ONE EGG OR EQUIVALENT</span></div>
      <header class="po-mast">
        <h1><span>The Alas Springs</span> Post-Human</h1>
        <div class="po-dateline"><span>ED. 84,311,006</span><i>Tuesday, probably</i><i>Glowing, chance of dust</i></div>
      </header>
      <p class="po-kick">FRONT PAGE</p>
      <h2 class="po-lead">BUTTER MOVED TO SAFETY</h2>
      <figure class="po-fig"><img src="${P('front-butter')}" alt="DISPATCH and the kelpie under the pumpkin-leaf shade at the Gal ah" loading="lazy"><figcaption>The scene at the Gal ah following the removal of the butter.</figcaption></figure>
      <div class="po-cols po-rule">
        <p class="po-drop">At eleven yesterday a hole appeared in the shade roof at the Gal ah. Sunlight came through it and landed directly on the butter. Nell moved the butter. The emergency phase of the operation lasted four seconds, including the time it took to find a saucer.</p>
        <p>The roof, a single pumpkin leaf on loan from the kitchen garden, was inspected against the setting sun. Its veins shone lime green. One insect was observed leaving by a purpose-built exit which, until its departure, had been the subject of this inquiry.</p>
        <p>DISPATCH asked whether the proprietor intended to pursue the responsible party. Nell said she had been around the table once after the butter and was buggered if she was going around again after a beetle.</p>
        <p>The leaf remains open for lunch. Patrons requiring uninterrupted shade should sit one saucer-width to the left. This advice supersedes yesterday’s instruction to follow the butter.</p>
      </div>
      ${foot('<i>Both sides of the paper, every Tuesday.</i>', 'DISPATCH / 01')}
    </section>

    <section class="po-page">
      ${folio(2)}
      <h2 class="po-h">LOCAL BRIEFS</h2>
      <div class="po-cols">${BRIEFS_A.map(brief).join('')}${BRIEFS_B.map(brief).join('')}</div>
      <h2 class="po-h po-top">COUNCIL MINUTES</h2>
      ${MINUTES.map((m) => `<p>${esc(m)}</p>`).join('')}
      ${foot('LOCAL EDITION')}
    </section>

    <section class="po-page">
      ${folio(3)}
      <h2 class="po-h">THE TRUST REPORTS</h2>
      <p class="po-sub">INLAND BRANCH / CORRESPONDENCE FILE 36-E</p>
      <div class="po-trust">
        <div class="po-letter"><p>Dear Madam,</p>${TRUST.map((t) => `<p>${esc(t)}</p>`).join('')}
          <p class="po-sign">I remain, Madam, your obedient instrument,<br><b>DISPATCH</b>, Acting Trustee, Inland Branch</p>
          <p class="po-ps">P.S. The six reserve eggs have gone broody. Kindly advise whether to enter the cupboard as a branch office.</p></div>
        <aside class="po-side">
          <table class="po-eggs"><caption>EGG ACCOUNT</caption>
            <tr><td>12</td><td>Boot workshop</td></tr><tr><td>08</td><td>Ice-cream counter</td></tr>
            <tr><td>10</td><td>Swimming bath</td></tr><tr><td>06</td><td>Breakage</td></tr>
            <tr class="po-tot"><td>36</td><td>IN TRUST</td></tr></table>
          <blockquote>“They may count the places themselves.”</blockquote>
        </aside>
      </div>
      <h2 class="po-h po-top">LOST &amp; FOUND / MISSING PERSONS</h2>
      <div class="po-cols">${LOST.map(brief).join('')}</div>
      ${foot('TRUST CORRESPONDENCE / NOTICES')}
    </section>

    <section class="po-page">
      ${folio(4)}
      <h2 class="po-h">CLASSIFIEDS</h2>
      <p class="po-sub">PAYABLE IN EGGS / SMALL CRACKS ACCEPTED AT THE EDITOR’S DISCRETION</p>
      <div class="po-ads">${CLASSIFIEDS.map(([k, h, b]) => `<article class="po-ad"><span class="po-kick">${esc(k.toUpperCase())}</span><h4>${esc(h)}</h4><p>${esc(b)}</p></article>`).join('')}</div>
      ${foot('SMALL ADVERTISEMENTS')}
    </section>

    <section class="po-page">
      ${folio(5)}
      <h2 class="po-h">LETTERS TO THE EDITOR</h2>
      <div class="po-cols">${LETTERS.map(([h, b, who]) => `<article class="po-brief"><h4>${esc(h)}</h4><p>${esc(b)} <i>— ${esc(who)}</i></p></article>`).join('')}</div>
      <div class="po-sporthead po-top"><h2 class="po-h">SPORT</h2><span class="po-sub">FINAL RESULT / FIELD OF ONE</span></div>
      <h3 class="po-h3">Gate beaten away from home</h3>
      <div class="po-cols">
        <p>The inaugural Alas Springs Open Gate Trial drew a quality field of one red kelpie. Each competitor was required to take six pumpkins through the home gate without assistance. In the morning heat the pumpkins stayed where they were put. So did the dog. The small crowd enjoyed an unusually good view of the entire field.</p>
        <p>After lunch Nell shifted the gate off its hinges, carried it past the six pumpkins and laid it down behind them. The kelpie, who had meanwhile kept every pumpkin within the prescribed district, placed one paw on the gate. His official time was three hours, eleven minutes, including a spell in management.</p>
        <p>A protest was lodged by the steward on the grounds that the gate had travelled further than the livestock. The wording of the rules was examined. The travelling gate has been invited to enter next year in its own right. First prize, a cold chop, was presented at fridge-door height. The titleholder has withdrawn his letter, too late for this edition.</p>
        <div class="po-time"><span class="po-kick">OFFICIAL TIME</span><b>3h 11m</b></div>
      </div>
      ${foot('CORRESPONDENCE / SPORT')}
    </section>

    ${funnies(FUNNIES.slice(0, 4), 'FIRST IMPRESSION')}
    ${funnies(FUNNIES.slice(4), 'SECOND IMPRESSION')}

    <section class="po-page">
      ${folio(8)}
      <p class="po-kick">COMICS PAGE</p>
      <h2 class="po-h">At the strip desk</h2>
      <div class="po-strips">${STRIPS.map((s) => `<figure class="po-strip"><figcaption>${esc(s.t)}</figcaption><div class="po-panels">${s.p.map((t, k) => `<div class="po-panel"><span class="po-kick">PANEL ${k + 1}</span><p>${esc(t)}</p></div>`).join('')}</div></figure>`).join('')}</div>
      <h2 class="po-h po-top">PUZZLES</h2>
      ${crossword()}
      <h3 class="po-h3 po-top">Horoscope for the reader</h3>
      <p>Your ruling planet has gone behind the tank. Until it comes out, avoid large commitments made by anyone peering through the other end of a length of pipe. An unexpected caller will bring news of a financial nature. If this occurs at breakfast and the caller is feathered, accept payment before attempting to issue a receipt.</p>
      ${foot('THE STRIP DESK / PUZZLES')}
    </section>

    <section class="po-page">
      ${folio(9)}
      <p class="po-kick">FROM THE ARCHIVE</p>
      <h2 class="po-h">The future, by appointment</h2>
      <p class="po-sub">CIVIC SUPPLEMENT / 1956 REPRINT</p>
      <div class="po-archive">
        <figure class="po-fig po-sepia"><img src="${P('archive-1956')}" alt="A young woman at the municipal baths, 1956" loading="lazy"><figcaption>“An unidentified young woman.” Municipal baths file, 1956.</figcaption></figure>
        <div><p>Families will want to see the district’s new underground Tomorrow Rooms this Saturday. Each apartment comes with a folding breakfast nook, a chromium toast rack and a handsome dial showing precisely how pleased the occupants ought to be. Bring the kiddies along to try the periscope. From twenty feet beneath the tennis court one can watch tennis almost as conveniently as from the tennis court itself. The unidentified young woman in our photograph wears the same crescent burn above her thumb as the girl who opens the baths in the architect’s drawing.</p>
        <p>Afternoon tea will follow the all-clear. Do come.</p></div>
      </div>
      <p class="po-kick po-top">EDITOR’S NOTE</p>
      <h2 class="po-h">The last delivery</h2>
      <figure class="po-fig"><img src="${P('last-delivery')}" alt="DISPATCH posting the paper at the last gate at night, a kelpie at the lit window" loading="lazy"></figure>
      <div class="po-cols">
        <p>Deliveries complete. I do the whole street because the route is printed on my inside lid and it is a pleasant street in the cool. At the last gate I fold the paper narrow enough to go through the wire. It takes a moment. By then the kettle is usually singing and two ears have appeared at the sill.</p>
        <p>Tonight the kitchen was the only window with a light in it. A little green showed round the edge of the blind before the lamp came on. I rang my bell once. Someone inside rang a teaspoon against a cup.</p>
        <p>I have entered that under Correspondence. <i>— DISPATCH</i></p>
      </div>
      ${foot('FROM THE FILES / LAST DELIVERY')}
    </section>
  </div>`;
}
