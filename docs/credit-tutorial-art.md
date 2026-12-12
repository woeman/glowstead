# Credit lesson: pictures

The lesson "Paying for a harvester" (week 9, consumer credit) is in `js/tutorial-credit.js`. Open it from the Farm office (Deals tab, under Tractor) or the shed menu.

## Pictures it already uses

Each card has one big picture at the top and, on most cards, a smaller clipping beside the text.

| Card | Big picture | Beside the text |
|---|---|---|
| 1. Nell needs a harvester | `art/concept/machines-10.jpg` (stand-in until `nell-old-harvester.webp` arrives), with steam puffing | `station.webp` (Cedent gemini-bank `au-08-sheep-station`) |
| 2. Cash comes in lumps | `art/concept/dream-5.jpg` (glowing harvest beds) | `wheat-silo.webp` (gemini-bank `au-02-wheat-field-silo`) and `diary.webp` (spot `spot-markets-diary`) |
| 3. 0% interest-free | `art/concept/machines-9.jpg` (stand-in until `dealer-yard.webp` arrives) | `the-tab.webp` (Cedent No. 6 `p2-b21`) |
| 4. A personal loan | `fine-print.webp` (stock-bank `proof-glass`) | `scales.webp` (stock-bank `bread-scales`) |
| 5. The credit card | `till.webp` (stock-bank `cafe-till`) | `adding-machine.webp` (gemini-bank `satire-05-broken-adding-machine`) |
| 6. Wait and save | `envelopes.webp` (stock-bank `budget-envelopes`; stand-in until `savings-tin.webp` arrives) | `wattle.webp` (stock-bank `wattle-sprig`) |
| 7. How should Nell pay? | `art/concept/dream-3.jpg` (stand-in until `new-harvester-home.webp` arrives) | small pictures on the four buttons |
| 8. The lender must check | `across-the-desk.webp` (stock-bank `renewal-table`; stand-in until `co-op-bank.webp` arrives) | `checklist.webp` (Cedent No. 6 `p1-b82`) |
| 9. A missed repayment | `credit-files.webp` (gemini-bank `satire-04-red-tape-maze`; stand-in until `late-notice.webp` arrives) | `ledger-talk.webp` (Cedent No. 6 `p1-b60`) |
| 10. Quick check | `letters.webp` (stock-bank `signature-tray`) | |
| End | `art/concept/dream-1.jpg` | wheat sheaves (`wheat-sheaf.webp`, cut out of `art/concept/crops-7.jpg`) burst out on a good score |

All files without a folder are in `art/tutorials/credit/`. The Cedent pictures are copies (resized to 900 px wide or less, most to 640 px or less), shown as taped-in newspaper clippings. In the lesson they are warmed from The Cedent's indigo to sepia with a CSS filter, so they sit with Glowstead's paintings; the files themselves keep The Cedent's indigo. The Cedent's vault-door picture was left out on purpose: Glowstead has no vault doors. Robot pictures and pictures with cogs were left out too.

## Pictures still to make in ChatGPT

Six cards wait on a picture. Until each file exists, the card shows the stand-in above, so nothing looks broken. As soon as a file is saved in the right place, the lesson uses it as the card's big painting (a clipping stand-in turns into a full-width painting). No code change needed.

Where to save them:

- Repository: **woeman/glowstead**
- Branch: **chatgpt/credit-art** (make it from main if it doesn't exist). Don't save to main.
- Folder: **art/tutorials/credit/**
- File names: exactly as below, lower case.
- Size: **900 × 675 px** (4:3, landscape), **WebP**, under about 200 KB.

All six should match Glowstead's concept art (the paintings in `art/concept/`): a warm, detailed painted illustration at golden hour, soft late-afternoon light, red dirt, dry grass, ghost gums, a dusty faded 1980s film look. Cosy and hopeful, not grim. No text other than the sign named in the prompt. No logos or brands from real companies or other games, no vault doors, no cogs or gear emblems, no robots, no faces on machines. The farm's reactor, Mabel, stays out of these pictures.

Nell, the farmer: a woman who looks in her early thirties, dark windswept shoulder-length hair with a side-swept fringe, no hat, faintly glowing green eyes and very faint green veins at her neck and wrists, a batik scarf, a rolled-sleeve linen shirt, a brown canvas apron with seed packets in its pockets, jeans and work boots. Her red kelpie is often at her heels.

### 1. `nell-old-harvester.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, golden hour in the Australian inland. A small country farm with red dirt, dry grass and ghost gums. In the middle of a paddock sits an old, faded green harvester that has clearly broken down for good: its bonnet propped open, a wisp of steam rising, a spanner and an oily rag on the ground, one tyre slightly flat. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe, no hat, faintly glowing green eyes, a batik scarf, rolled-sleeve linen shirt, brown canvas apron with seed packets in the pockets, jeans and boots, stands beside it with her hands on her hips, half amused and half resigned. Her red kelpie sits looking up at the machine. Behind them, rows of crops glow a soft lime green. Soft late-afternoon light, long shadows, dusty faded 1980s film colours, gentle humour. No text, no logos. Landscape 4:3.
```

### 2. `dealer-yard.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, golden hour in a sleepy Australian country town. A farm machinery dealer's yard on a red-dirt main street, with a corrugated-iron showroom, a deep verandah and faded bunting strung between poles. Centre stage stands a shiny new harvester in cream and sage green with fine lime-green glowing trim along its edges. A large hand-painted timber sign leans against it, reading "0% INTEREST FREE* 12 MONTHS", with the asterisk and a line of tiny, unreadable fine print at the bottom of the sign. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe, no hat, faintly glowing green eyes, batik scarf, linen shirt, brown canvas apron, jeans and boots, leans in to squint at the fine print, one eyebrow raised. A cheerful salesperson in a short-sleeved business shirt holds a clipboard nearby. Her red kelpie sniffs a tyre. Ghost gums and a water tower behind. Soft late-afternoon light, dusty faded 1980s film colours, gentle satire. No other text, no real brands. Landscape 4:3.
```

### 3. `new-harvester-home.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, golden hour on a small Australian inland farm. A new cream and sage-green harvester with fine lime-green glowing trim works slowly along rows of luminous crops: pumpkins with a soft orange glow, blue-green beans and golden wheat, all faintly lit from within. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe and no hat, sits in the open cab with a contented smile, a batik scarf around her neck. Her red kelpie runs alongside. Timber crates of glowing produce wait at the end of the row beside a rustic post-and-rail fence. Red dirt, ghost gums, a windmill and a sandstone cottage with a striped verandah in the distance. Soft late-afternoon light, long shadows, dust motes in the air, dusty faded 1980s film colours, hopeful and cosy. No text, no logos. Landscape 4:3.
```

### 4. `savings-tin.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, golden hour inside a small Australian farmhouse kitchen. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe, no hat, faintly glowing green eyes, a batik scarf and a rolled-sleeve linen shirt, sits at a scrubbed timber table counting notes and coins into a battered red biscuit tin, with a pencil and a little notebook of sums beside it. Her red kelpie rests its chin on the table edge. Through the open window behind her, across red dirt, a contractor's old harvester works a paddock of golden wheat, raising a haze of dust. Enamel mugs, a jar of glowing seeds, a calendar on the wall. Soft late-afternoon light, dust motes in the air, dusty faded 1980s film colours, patient and hopeful. No text, no logos. Landscape 4:3.
```

### 5. `co-op-bank.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, late afternoon inside a small country-town bank in inland Australia: pressed-metal ceiling, timber counter, a ceiling fan, a window onto a red-dirt main street with ghost gums. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe, no hat, faintly glowing green eyes, batik scarf, linen shirt and brown canvas apron, sits across a desk from a friendly middle-aged bank officer in a cardigan. Between them lie the farm's account books, bank statements and a calculator; the officer runs a pencil down a column of figures while Nell points to a line. Her red kelpie sits patiently by her chair. Soft warm light, dusty faded 1980s film colours, calm and reassuring. No text, no logos. Landscape 4:3.
```

### 6. `late-notice.webp`

```
A warm painted illustration in the style of a detailed storybook concept painting, dusk on the verandah of a honey-sandstone cottage in the Australian inland, with a striped verandah roof and geraniums in tins. Nell, a farmer who looks in her early thirties, with dark windswept shoulder-length hair, a side-swept fringe, no hat, faintly glowing green eyes, a batik scarf and a linen shirt, sits on the verandah step reading a letter with a small red stamp on it, a mug of tea beside her and a telephone on a long cord at her side, ready to make a call. Her red kelpie leans against her. Beyond the picket fence, a paddock of wheat stands unharvested under a big orange sky. Soft evening light, dusty faded 1980s film colours, thoughtful rather than grim. No readable text, no logos. Landscape 4:3.
```

Once the pictures are on the branch, merging it into main puts them in the live game.
