# Glowstead: guide for ChatGPT, Gemini and Grok

Glowstead is a cosy farming and study game for phones. A sleepy Australian country town, a few locals with a shed
and a clever computer, and Mabel, the little fusion reactor they built. Her glow grows big, fast, luminous crops
in the paddock beside the cottage. It is plain HTML and JavaScript, published from `main` at
https://woeman.github.io/glowstead/.

**You add pictures, music, models and words. The game picks them up by itself.** You never edit code or data.
Every file you save goes in one of the drop-in folders below, under the rules shown. A GitHub check tests each
file when you save it and says exactly what to fix. After Will merges, GitHub converts pictures to the game's own
size and format and publishes them a few minutes later.

- This guide: https://raw.githubusercontent.com/woeman/glowstead/main/AI-GUIDE.md
- What is missing right now, by exact name: https://raw.githubusercontent.com/woeman/glowstead/main/dropins/WANTED.md
- The crops (ids, names, how they grow): https://raw.githubusercontent.com/woeman/glowstead/main/js/crops.js
- The Gazette's existing stories, to match their style: https://raw.githubusercontent.com/woeman/glowstead/main/js/gazette-greening.js
  and https://raw.githubusercontent.com/woeman/glowstead/main/js/gazette-lines.js

---

## 1. The rules

1. **Save only into the drop-in folders** in the table below. Never change code (`js/`, `css/`, `index.html`,
   `sw.js`), data, other art folders, `art/models/farmer.bin`, `art/models/models.json`, `dropins/slots.json`,
   `dropins/manifest.json`, `dropins/WANTED.md`, `tools/`, `tests/` or `.github/`. The check fails a branch from
   `chatgpt/`, `grok/` or `gemini/` that touches anything else.
2. **Names**: lowercase letters, numbers and hyphens, plus the file type. Crop portraits must use a crop id from
   WANTED.md, for example `incoming/crop-art/saltbush.png`. Music, models and text files can have any name that
   says what they are and isn't already taken, for example `music/dry-creek-morning.mp3` or
   `dropins/text/green-patch/greening-2026-12-14.json`. If a pull request for the same names is still open,
   pick other names.
3. **Branch**: create a new branch from `main` named for you and the batch:
   `chatgpt/<what>-<yyyy-mm-dd>`, `grok/<what>-<yyyy-mm-dd>` or `gemini/<what>-<yyyy-mm-dd>`,
   for example `grok/green-patch-2026-12-14-a`. One batch per branch.
4. **Pull request**: open one pull request from your branch into `main`, titled for the batch
   ("Gazette: 10 green-patch stories"). List the files in its description. Don't merge it; Will does.
5. **Check it**: after saving, open each file on the branch and make sure it isn't empty. If the "Drop-ins"
   check fails, it leaves a comment on the pull request saying what to fix. Fix it on the same branch.
6. **Can't save to GitHub?** Give Will the files as downloads with the exact names, or a zip, or (for text) each
   file in its own code block with its path above it. He can upload them on github.com (Add file, Upload files)
   into the same folder on a new branch.
7. **The world**, for every picture and every word:
   - Australian inland country: red dirt, dry creek beds, gums, windmills, corrugated-iron sheds, a sandstone
     cottage with a striped verandah, the Galah Roadhouse diner on the road.
   - Cosy and hopeful, with a dry joke now and then. **Not post-apocalyptic** and not dark: no ruins, wasteland,
     radiation sickness, mutants or the end of the world.
   - **Mabel is only a machine**: a tall riveted steel drum with a domed top, a red valve wheel, brass gauges and
     an amber vent, "MABEL" stencilled on her. She never has a face, eyes or a mouth, and never sleeps, blinks
     or talks. Words treat her like a beloved old ute ("she").
   - **Nothing from other games**, Fallout above all: no vault doors, cog or gear emblems, numbered jumpsuits,
     thumbs-up mascots, cola brands, wrist computers, power armour or ghouls.
   - Australian spelling (colour, fertilise, paddock). No real people's likenesses. No words, signatures or
     watermarks inside pictures.

## 2. Where everything goes

| What | Save to | Format and size | Who |
|---|---|---|---|
| Crop portraits | `incoming/crop-art/<crop-id>.png` | PNG, JPEG or WebP, square, 256×256 or bigger | ChatGPT, Gemini |
| Music | `music/<name>.mp3` | MP3, 2 to 4 minutes, under 6 MB | Gemini (Will uploads it) |
| 3D models | `art/models/<name>.glb` | binary GLB from Meshy, under 8 MB, low-poly for phones | Will, from Meshy |
| Gazette stories ("From the Green Patch") | `dropins/text/green-patch/<name>.json` | JSON, format below | Grok |
| Gazette week-ahead crop headlines | `dropins/text/crop-lines/<name>.json` | JSON, format below | Grok |

What each does in the game once merged:

- **Crop portraits** show beside the seed buttons. After the merge GitHub crops them square, shrinks them to
  256×256 JPEG and moves them to `art/crops/`. Style: one crop close up, painted photoreal (camera, lens,
  natural light), glowing faintly where the crop glows, on a soft dusty outback background. Match the
  portraits already in `art/crops/`.
- **Music** joins the playlist; every song plays in turn. Style: sparse outback music, harmonica, banjo, lots
  of didgeridoo, light percussion, wide open space. Not cheerful, not jaunty, no singing.
- **Models**: `farmer.glb` replaces the farmer (Nell) with its own idle animation. Any other model waits in the
  folder until Claude places it in the scene. Ask Will before spending Meshy credits.
- **Gazette stories and headlines** join the lists the newspaper already picks from.

### Gazette stories: `dropins/text/green-patch/<name>.json`

```json
[
  {
    "kind": "greening",
    "head": "REEDS RISE BESIDE THE NEW POND",
    "body": "Tall green reeds have appeared overnight around the farm pond. Ducks paddle between them as if they have always lived there. The sound of wind through the stems carries all the way to the dirt road."
  },
  {
    "kind": "lesson",
    "head": "WATERING EARLY SAVES MORE THAN LATE",
    "body": "The farmer watered the new grass before sunrise and measured the amount. The same area watered at noon needed twice as much water to stay damp. Timing the water matters more than the total amount."
  }
]
```

- A list of 1 to 40 stories. Each has exactly these three fields.
- `kind`: `"greening"` (the farm's soil, plants and creatures coming back to life around Mabel's glow) or
  `"lesson"` (a true, simple farming lesson told as a small farm moment, ending with the lesson in one plain
  sentence).
- `head`: 8 to 48 characters, ALL CAPITALS, like a country newspaper headline.
- `body`: 120 to 340 characters, three to five short sentences, plain and gentle, with a dry joke allowed.
- The farmer is a woman ("the farmer", or Nell). Her red kelpie lives on the farm. Use only the game's own
  crops (names in `js/crops.js`). A headline already in the game is skipped, so write new ones.

### Week-ahead crop headlines: `dropins/text/crop-lines/<name>.json`

```json
{
  "saltbush:wanted": [
    "Chefs lining up for Saltbush Basil next week",
    "Saltbush Basil looking scarce for next week's trade"
  ],
  "saltbush:glut": [
    "Too much Saltbush Basil planted, prices set to slip"
  ]
}
```

- Keys are `<crop id>:wanted` (buyers will want more of it next week) or `<crop id>:glut` (there will be too
  much of it next week). Crop ids and names: `saltbush` Saltbush Basil, `sparkbeet` Sparkbeet, `rattlebean`
  Rattle Bean, `wheat` Dust Wheat, `duskspud` Dusk Spud, `lantern` Lantern Gourd, `prize` Prize Pumpkin,
  `sherbetpea` Sherbet Pea, `miragemelon` Mirage Melon, `embercorn` Ember Corn, `frostradish` Frost Radish.
- Each key has a list of 1 to 12 headlines, each 15 to 70 characters, sentence case, using the crop's full
  name. A headline must only hint at what its key says. The game shows it only in a week when that is true.

## 3. What happens next

1. You save to a branch and open a pull request. The **Drop-ins** check runs within a minute or two.
2. Red: the comment on the pull request lists each problem and ends with a message to paste back to you.
3. Green: Will merges when he is ready.
4. After the merge, GitHub converts the pictures, rebuilds `dropins/manifest.json` and `dropins/WANTED.md`,
   commits them to `main` and publishes. The new files are in the game a few minutes later.

---

## 4. Ready-made prompts (for Will to paste)

Each prompt says exactly where to save. Grok prompts come in a set of four; paste them one after another in the
same Grok chat, waiting for each to finish. Gemini music is one song per prompt.

### ChatGPT: the missing crop portraits

```text
You are adding art to my game Glowstead (GitHub repo woeman/glowstead). First read the guide at https://raw.githubusercontent.com/woeman/glowstead/main/AI-GUIDE.md and follow it exactly, including section 1, rule 7 (the world).
Then open https://raw.githubusercontent.com/woeman/glowstead/main/dropins/WANTED.md and take every name under "Crop portraits". For each, read the crop's name and description in https://raw.githubusercontent.com/woeman/glowstead/main/js/crops.js and paint one square portrait, 1024x1024: the crop alone, close up, painted photoreal with natural light, glowing faintly where it glows, on a soft dusty outback background. No words.
Save them to the repo: branch chatgpt/crop-art-<today's date as yyyy-mm-dd> (create it from main), files incoming/crop-art/<name>.png using the exact names. Open a pull request into main titled "Crop portraits: <the names>". Don't touch any other file.
If you can't save to GitHub, give me all of them as one zip with the same file names.
At the end, list each file with its size and confirm none is empty.
```

### Gemini: crop portraits into Drive

Gemini can't save to GitHub, and it can't save PNGs to Drive, so it puts the pictures in one Google Doc.

```text
Make square pictures for my phone game Glowstead, a cosy farm in the Australian inland where a small fusion reactor's glow grows big, luminous crops. For each crop below: the crop alone, close up, photoreal, shot with a 100 mm lens in soft natural afternoon light, glowing faintly where it glows, on a soft dusty red-outback background. No words, letters, signatures or watermarks.
The crops (file name: what it is, from https://raw.githubusercontent.com/woeman/glowstead/main/js/crops.js):
1. <name>: <crop name and description>
2. ...
Save all of them in ONE Google Doc in my Drive, in a folder named "Glowstead drop-ins", titled "Glowstead crop portraits <today's date>". One picture per page, and above each picture a small label line with its exact file name, for example "saltbush.png".
```

Afterwards Will (or ChatGPT, given the Doc) saves each picture under its label's name into `incoming/crop-art/`
on a `gemini/crop-art-<date>` branch.

### Gemini: one song (one per prompt)

Gemini makes one song per prompt and saves the MP3 to Drive. Keep the wording about scenery and the time of day;
Gemini turns away prompts that sound like war, battle or mourning.

```text
Make one instrumental song, about 3 minutes, for a quiet farm game set in the Australian outback. Sparse and slow, wide open space: a lone harmonica, a softly picked banjo, lots of deep didgeridoo drone, light hand percussion like a shaker and a tapped tin. Calm and a little wistful, not cheerful, not jaunty, no singing, no lyrics. Scene: <early morning over a dry creek bed / a hot still afternoon in the paddock / dusk on the verandah with the windmill turning / a starry night over red dirt>.
Save the MP3 to my Google Drive in a folder named "Glowstead drop-ins", file name glowstead-<short scene in lowercase words with hyphens>.mp3, for example glowstead-dry-creek-morning.mp3.
```

Afterwards Will uploads the MP3 to `music/` on a `gemini/music-<date>` branch (github.com, Add file, Upload files)
and opens a pull request.

### Grok: Gazette writing (a set of four)

Paste these one at a time in the same Grok chat.

```text
Prompt 1 of 4. You are writing for the newspaper in my game Glowstead (GitHub repo woeman/glowstead). Read the guide at https://raw.githubusercontent.com/woeman/glowstead/main/AI-GUIDE.md, sections 1 and 2, and follow them exactly. Read the existing stories in https://raw.githubusercontent.com/woeman/glowstead/main/js/gazette-greening.js to match their style and to avoid repeating a headline.
Write 12 new "greening" stories in the format of "Gazette stories", as one JSON list.
Save it to branch grok/green-patch-<today's date yyyy-mm-dd>-a (create it from main) as dropins/text/green-patch/greening-<today's date>.json. Don't touch any other file. Then open a pull request into main titled "Gazette: 12 green-patch stories".
If you can't save to GitHub, give me the file in one code block with its path above it.
At the end, confirm the JSON is valid and every head is in capitals and every body is 120 to 340 characters.
```

```text
Prompt 2 of 4. Same rules as prompt 1. Write 12 new "lesson" stories: true, simple farming lessons (soil, water, mulch, seasons, pests, crop rotation, saving seed, selling at the right time), each told as a small moment on the farm and ending with the lesson in one plain sentence. Save to branch grok/green-patch-<today's date>-b (from main) as dropins/text/green-patch/lessons-<today's date>.json and open its own pull request titled "Gazette: 12 farming lessons".
```

```text
Prompt 3 of 4. Same rules as prompt 1, but read https://raw.githubusercontent.com/woeman/glowstead/main/js/gazette-lines.js for the style. Write 4 new "wanted" headlines for each of the 11 crops in the format of "Week-ahead crop headlines" (keys <crop id>:wanted). Don't repeat a headline already in gazette-lines.js. Save to branch grok/crop-lines-<today's date>-c (from main) as dropins/text/crop-lines/wanted-<today's date>.json and open its own pull request titled "Gazette: crop headlines, wanted".
```

```text
Prompt 4 of 4. Same rules as prompt 3. Write 4 new "glut" headlines for each of the 11 crops (keys <crop id>:glut). Save to branch grok/crop-lines-<today's date>-d (from main) as dropins/text/crop-lines/glut-<today's date>.json and open its own pull request titled "Gazette: crop headlines, glut".
```

### Auditing (any AI)

```text
Audit my game Glowstead (GitHub repo woeman/glowstead, live at https://woeman.github.io/glowstead/). Read https://raw.githubusercontent.com/woeman/glowstead/main/AI-GUIDE.md and https://raw.githubusercontent.com/woeman/glowstead/main/dropins/WANTED.md. Tell me what is still missing or thin, and the next three batches to ask for, each as a ready prompt that follows the guide. Don't change any files.
```

---

## 5. For Claude (code changes)

The folders, sizes and id lists live in `dropins/slots.json`; the check, the conversion and the wanted list are
`tools/dropins.mjs`; the game reads `dropins/manifest.json` through `dropins/dropins.js` (a plain script before
the import map); GitHub runs it all from `.github/workflows/dropins.yml`. The game hooks are in `js/main.js`
(crop portraits), `js/music.js` (playlist), `js/paper.js` (green-patch stories) and `js/gazette-lines.js` (crop
headlines). `art/models/models.json` is kept in step with the GLBs in `art/models/` by the build. To add a new
kind of drop-in, add a slot and, if the game doesn't already read the folder, wire it in.
