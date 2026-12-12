# Credit lesson: pictures

The lesson "Paying for a harvester" (week 9, consumer credit) is in `js/tutorial-credit.js`. Open it from the Farm office (Deals tab, under Tractor) or the shed menu.

## Pictures it already uses

| Card | Picture | From |
|---|---|---|
| 1. Nell needs a harvester | `art/concept/machines-10.jpg` (stand-in until `nell-old-harvester.webp` arrives) | Glowstead concept art |
| 2. Cash comes in lumps | `art/tutorials/credit/wheat-silo.webp` | The Cedent, gemini-bank `au-02-wheat-field-silo` |
| 3. 0% interest-free | `art/concept/machines-9.jpg` (stand-in until `dealer-yard.webp` arrives) | Glowstead concept art |
| 4. A personal loan | `art/tutorials/credit/fine-print.webp` | The Cedent, stock-bank `proof-glass` |
| 5. The credit card | `art/tutorials/credit/till.webp` | The Cedent, stock-bank `cafe-till` |
| 6. Wait and save | `art/tutorials/credit/envelopes.webp` | The Cedent, stock-bank `budget-envelopes` |
| 7. How should Nell pay? | `art/concept/dream-3.jpg` (stand-in until `new-harvester-home.webp` arrives) | Glowstead concept art |
| 8. The lender must check | `art/tutorials/credit/across-the-desk.webp` | The Cedent, stock-bank `renewal-table` |
| 9. A missed repayment | `art/tutorials/credit/credit-files.webp` | The Cedent, gemini-bank `satire-04-red-tape-maze` |
| 10. Quick check | `art/tutorials/credit/letters.webp` | The Cedent, stock-bank `signature-tray` |
| End | `art/concept/dream-1.jpg` | Glowstead concept art |

The Cedent pictures are copies (resized to 900 px wide or less), shown as paper clippings with "Plate from The Cedent" under them. The Cedent's vault-door picture was left out on purpose: Glowstead has no vault doors.

## Pictures still to make in ChatGPT

Three cards wait on a picture. Until each file exists, the card shows the stand-in above, so nothing looks broken. As soon as a file is saved in the right place, the lesson uses it. No code change needed.

Where to save them:

- Repository: **woeman/glowstead**
- Branch: **chatgpt/credit-art** (make it from main if it doesn't exist). Don't save to main.
- Folder: **art/tutorials/credit/**
- File names: exactly as below, lower case.
- Size: **900 × 675 px** (4:3, landscape), **WebP**, under about 200 KB.

All three should match Glowstead's concept art (the paintings in `art/concept/`): a warm, detailed painted illustration at golden hour, soft late-afternoon light, red dirt, dry grass, ghost gums, a dusty faded 1980s film look. Cosy and hopeful, not grim. No text other than the sign named in the prompt. No logos or brands from real companies or other games, no vault doors, no cogs or gear emblems, no robots, no faces on machines. The farm's reactor, Mabel, stays out of these pictures.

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

Once the pictures are on the branch, merging it into main puts them in the live game.
