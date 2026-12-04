# Glowstead: notes for every session

Glowstead is a cosy farming game set in the Australian inland long after the end of the world. One small farmstead has an old reactor coaxed back to life, and the glowing green paddock beside it is the player's farm. The feeling is hope, with a dry sense of humour.

## Working with Will
- Will is not a developer. Explain decisions in plain English. When he must do something by hand, give exact steps one at a time.
- Ask before anything that costs money, publishes the game, or deletes files.
- If something in a request is a bad idea, say so before building it.
- Stop and show Will after each build stage.
- Test what you build: run it, look at it at phone (390 px) and desktop (1440 px) widths, and say what you checked.

## Lasting decisions
- **Originality:** inspired by cosy farming sims and wasteland settlement games, but nothing from an existing game. No Fallout markers at all: no vault doors, cog/gear emblems, numbered jumpsuits, thumbs-up mascots, cola brands, wrist computers, power armour, ghouls or real place names from those games.
- **Setting:** Australian inland. Red dirt, dry creek beds, dead gums, windmills, corrugated-iron sheds, rusted tank stands.
- **Tone:** cosy, with the occasional dry joke. Satire wherever it fits: signs, billboards, pamphlets, item text, settler stories.
- **Spelling:** Australian English in everything a player reads (colour, fertilise, paddock, tea time).
- **Mabel (changed 2026-12-03):** the reactor is only a machine. No face, no eyes, nothing alive. A tall riveted steel drum with a domed top, corrugated patch, red valve wheel, two brass gauges, pipes into the ground, a louvred amber vent and "MABEL" stencilled on it. Wording treats her like a beloved old ute ("she"), never like a creature: no sleeping, blinking or snoring.
- **Farmer detail (2026-12-04, v0.9):** Will asked to use Meshy credits for her; this session has no Meshy connection, so detail is added in code (printed Bellwether Seeds packets, fingers, gloves, secateurs, stitched canvas apron, hat stitching). A Meshy model could replace her later if Will connects it.
- **Sculpted farmer (2026-12-04, v0.9.2):** Will said the farmer looked "really, really lame". She is now sculpted offline by `tools/sculpt_farmer.mjs` (smooth blended shapes, meshed and simplified to about 31k triangles, vertex-painted, skinned to 13 bones) into `art/models/farmer.bin`, loaded by `js/world/sculpt.js`. The apron and straps are real cloth panels with stitching; hat, eyes, seed packets, gloves and can are added in `characters.js`. Edit the tool and rerun `node tools/sculpt_farmer.mjs` to change her. Nothing shows until the file loads (it's small); the primitive farmer appears only if loading fails.
- **Meshy (2026-12-04):** no Meshy connection here, so Will makes models in Meshy's web app (steps in the Claude Doc "Glowstead: farmer in Meshy, and more texture prompts"; cut-out reference pictures in project files art/meshy/). A rigged GLB goes in `art/models/` and is listed in `art/models/models.json` (`{"glb": ["farmer.glb"]}`); `js/world/meshy.js` then loads it instead of the sculpted farmer and plays its idle animation. Will's drop folder: /Users/willt/Documents/farm-game/meshy.
- **Characters (changed 2026-12-04, v0.9.3):** the farmer is now **Nell** (from Will's Gemini picture): irradiated long ago so she never aged, she looks early thirties and beautiful; dark windswept shoulder-length hair with a side-swept fringe, no hat; glowing green eyes and faint green veins at her neck and wrists (`glowLevel` in `sculpt.js`, set from the scene: subtle by day, stronger at night); batik scarf, linen shirt, brown canvas apron with seed packets, jeans, boots. Plus her red kelpie. The old primitive farmer (fifties, hat) is only a hidden fallback if neither model loads.
- **View (changed 2026-12-03, v0.6):** a true real-time 3D farm. One finger drags the camera across the farm (Will asked for moving by default), pinch zooms, two fingers twist to turn, and a Turn key swaps one finger to turning; a Home key recentres, and a double-tap on open ground glides in (or back out). Sheets close with ×, a tap on open ground, or a drag down from their grab bar. Mouse: left drag moves, right drag turns, wheel zooms. Tap a garden bed or Mabel. Not a walkable top-down map. The farm grows outward as the land heals.
- **Look (changed 2026-12-04):** realistic, film-quality stylised 3D (Will asked for "way more realistic", 2.5D/3D). Live sunlight, shadows, fog, glow, dust and spores. Light follows the player's real time of day. Placeholder models are built in code; proper 3D models and textures come later. Concept art from Gemini/ChatGPT (prompts in project files under art/). Style anchors Will approved are in project files under art/reference/: chatgpt-style-anchor-farmer-mabel.png is the main one, plus the farmer sheet, crop growth sheet, house and dust-storm pictures. New art prompts aim for photoreal (camera, lens, natural light), not cartoon.
- **Weather (added 2026-12-04):** six-hour spells of real time, the same for every player at the same moment, blending over 1.5 h: clear, fair (scattered cloud), overcast, dust haze, red dust storm (never two storms in a row). Weather is mood only for now; it doesn't change growth. Tap the clock for a weather quip. Logic in `js/weather.js`.
- **Homestead (changed 2026-12-03, v0.7):** Will wants "post-apocalyptic colonial architecture, like really nice cottages in South Australia", super pretty: honey sandstone walls, red-brick quoins and dressings, tall corbelled brick chimneys, hipped iron roof, candy-striped bullnose verandah on cast-iron posts with lace, central green panelled door with fanlight, sash windows with geranium boxes, roses, wisteria, picket fence; weathered and patched.
- **Back yard (2026-12-04, v0.9):** Will asked for "a cohesive, inclusive sort of backyard feel" and said the two billboards blocked the path to the diner. The farm, the cottage and the Galah Roadhouse now share one yard (`js/world/yard.js`): a flagstone path with rock edging from a stile on the paddock's back fence to the roadhouse, festoon lights on poles (warm pools of light at night), a fire pit with an old lounge, a vine pergola with a door-table and tea things, geraniums in kero tins, a finger post and a timber arch. The roadhouse moved closer (z -26) and sits on the roadside. Billboards belong out on the road past the roadhouse, never between the farm and the roadhouse. `isClear` keeps rocks and spinifex off the path (`LAYOUT.yard`).
- **Intergram textures (2026-12-04, v0.9.3):** Will's /Users/willt/Documents/Intergram folder is mostly portraits and comic art for another project; only two pictures are surfaces: `paper-card.jpeg` (aged card) is `art/tex/paper.jpg` (under the Courier, the posters) and `paper-grey.jpg` (the Shout), and `panel-wear..jpeg` (scratches on black) is `art/tex/wear.jpg`, screened over the UI's steel panels.
- **Photo textures (2026-12-04, v0.9.1):** Will made 14 surface photos in Gemini (originals in his farm-game/gemini folder; prompts in the Claude Doc "Glowstead texture prompts for Gemini"). `tools/prep_textures.py <folder>` evens the lighting, hides the seams and writes `art/tex/` (full size), `art/tex/sm/` (half size, used on phones) and `*-bump.jpg`. `js/world/phototex.js` loads them after the farm is built: whole painted textures are swapped (cottage sandstone and brick, dirt, soil, bark, concrete, timber), and painted layouts keep their lettering with the photo laid underneath (Mabel's plates, the roadhouse band, the yard path, the table, the apron). Not used yet: corrugated iron (the painted metal texture also covers drums and blades, which shouldn't show ridges).
- **Diner (2026-12-03, v0.7):** the Galah Roadhouse, an atomic-age chrome diner and servo on the road (`js/world/diner.js`): our own brand, never anything from Fallout.
- **Newspaper (2026-12-03, v0.7):** The Inland Courier (`js/paper.js`), opened from the paper button: aged, crisp newsprint written by DISPATCH, an eccentric automated correspondent; tiny pointless local items, cryptic lore on the state of Australia, the reader seems to be the only person alive. A new edition each real day plus a week of back issues. Will's comic jokes appear as typeset strips ("In the Event of Survival") because the original pictures carry Fallout marks; his ads appear as pictures.
- **Three papers (2026-12-04, v0.8):** Will asked for "3 very different newspapers" with his Gatsby-folder comics and lots of middle-of-nowhere outback articles. A news stand along the top of the paper switches between them and remembers the last one (`glowstead-paper-which`):
  - The Inland Courier (above).
  - The Spinifex Shout (`js/paper-shout.js`): a loud photocopied outback tabloid stapled together at the Galah Roadhouse by BAZZA-9, the old drive-thru speaker. It has Will's ads taped in and a True Crime page using his original noir plates.
  - The Small Hours (`js/paper-hours.js`): an art deco society journal sent by wireless from the Meridian Tower in Port Halcyon, a coastal city whose lights never went out. It is written by THE CONCIERGE and uses Will's "The Private Floor" and "The Small Hours" plates, plus his Great Gatsby studies under "From the Library".
  - Not used, because they show other games' worlds: the Art Deco studies of Fallout (Lucky 38), BioShock Rapture and BioShock Infinite Columbia, and the Fallout comics. Pictures live in `art/paper/` (960 px JPEGs). They are not precached and load lazily.
  - While a paper is open, the 3D farm draws about twice a second so scrolling stays smooth.
- **UI style (2026-12-03, v0.6):** Will wants it dusty, refined and 80s sci-fi, not clean: scuffed gunmetal panels with screws and grime, amber phosphor readouts with scanlines, stencilled labels (fonts vendored in `vendor/fonts/`, OFL), hazard stripes, line icons instead of emoji. The install icon is an amber screen with a seedling and a striped sunset on a steel plate.
- **Satire sources (2026-12-03):** Will's "In the Event of Survival" comics and his Australian wasteland ads. The ads (original brands) are shown as weathered posters (`art/ads/`, `js/world/posters.js`), changing daily. The comics carry Vault-Tec marks, so only their jokes are used, retold for Glowstead's own corporation, Bellwether Holdings, on the wireless (`js/gags.js`) and the start-up screen. Will's cooling-tower photos (also Fallout-marked) are reference only; they inspired the overgrown cooling tower on the horizon.
- **Sky and distance (2026-12-04):** Will wants the sky "really, really pretty" and lots of depth: painted clouds, a deep blue midday gradient, sunset colours, the Milky Way, three layers of ranges fading into haze, dunes, a road with telegraph poles running to the horizon. The camera uses a lens shift so the sky gets the top of the screen.
- **Time:** real time. The farm simulates what happened while the player was away. Never punish absence, never sell shortcuts, no nagging.
  - Starting fuel tank: 8 days (192 h). Upgrades later to 14 days.
  - Fuel runs out: farm goes dormant. Growth pauses exactly where it was. Nothing dies or rots.
  - Crops: quick 4 to 8 h, everyday 1 to 2 days, slow 5 to 7 days. Ripe crops wait on the plant.
  - Watering is a bonus, not a chore: +50% growth speed for 24 h.
  - Seasons (stage 2): 2 real weeks each, so an 8-week year: spring, summer, autumn, fallout season.
- **Balance target (stage 3):** by week 8 a daily player farms about 44 plots, a weekly player about 16.
- **Tech:** plain HTML, CSS and JavaScript (ES modules) with Three.js 0.170 (vendored in `vendor/`, loaded by an import map). Installable PWA. No build step.
- **Phone first:** Will wants it mainly for phones. Design and test at 390 px portrait first; keep it lean (one shadow-casting light). Smoothness on phones comes first (Will, 2026-12-03: "make it as smooth as possible").
  - `js/world/quality.js` holds a quality ladder: pixel ratio, bloom size, fine lens detail, shadow redraw rate and anti-aliasing. Phones start at rung 2 (pixel ratio 1.5) and never go above it. The governor steps down when frames drop, steps up only after a long smooth stretch, and remembers the rung (`glowstead-quality`).
  - Phones also get lighter scenery (`SCENERY`): fewer grass clumps, the plain PCF shadow filter, and no sun shadows for small stones, spinifex or the characters, which keep their contact shadows.
  - On phones the farm draws at half rate after 4 s without a touch.
  - Keep full-screen CSS effects (blend modes, filters) off the 3D canvas. The dormant look and the grain are drawn in the grade shader instead.
  - The grade pass does the tone mapping, so `renderer.toneMapping` stays off.
- **Saving:** localStorage, saved after every action. Export and import a save file. No accounts, no analytics. Ask the browser for persistent storage, and nudge players to install to the home screen, because Safari can wipe website storage after about 7 days without a visit.
- **Time-travel tool:** private test panel. Open it with `?dev` in the address or by tapping the version label five times.
- **Hosting (changed 2026-12-04):** public repo github.com/woeman/glowstead, played at https://woeman.github.io/glowstead/ (GitHub Pages from main, root). Pushing to main updates the live game, so test before pushing.
- **Will's local folder:** /Users/willt/Documents/farm-game on his Mac holds photos he wants used (reference art).

## Build order (stop and show Will after each)
1. Playable slice: one field, reactor and fuel gauge, planting to harvest, real-time saving with the dormant state, time-travel tool. ← done first
2. Seasons, the fallout season and the power budget.
3. Selling, trading and the weekly vs daily balance.
4. Splicing and the almanac.
5. Settlers.
6. The land healing and the farm expanding.
6b. Giant plants and the forest (Will, 2026-12-03): a huge range of plants; seed splicing for traits (size, speed, glow); size tiers from normal to colossal, where giant plants take several beds and more of Mabel's power; the farm's long arc runs from dead outback to a canopy forest. Plots already carry `traits` and `size` for this.
7. Art pass, sound and polish. (Art from ChatGPT, anchored to one style image. Prompt in the project files.)

## Code map
- `index.html`, `style.css`: page and HUD.
- `js/state.js`: save data, the time simulation, and player actions. Pure logic, tested by `tests/sim.test.mjs` (`node tests/sim.test.mjs`).
- `js/crops.js`: crop definitions.
- `js/scene3d.js`: puts the 3D farm together: layout, time-of-day light, camera framing, spores and steam, picking.
- `js/world/`: the pieces. `textures.js` (all textures painted in code), `sky.js`, `ground.js` (terrain, grass, rocks, bushes, gums, mesas), `mabel.js`, `beds.js` (beds and crop models), `homestead.js` (the house), `buildings.js` (tank, windmill, fence, billboard, clutter), `distance.js` (ranges, dunes' far plain, road, telegraph poles, dead trees), `characters.js` (farmer and kelpie), `sculpt.js` (loads the sculpted farmer), `meshy.js` (loads a Meshy GLB if one is listed), `junk.js` (wasteland props and tech in the background: ute, containers, caravan, bowser, solar array, radio mast, satellite dish, fallen turbine, half-buried bus, and the watering drone), `posters.js` (the weathered ad posters on the billboard and hoarding), `yard.js` (the back yard between the farm and the roadhouse), `post.js` (the finishing pass: 4x anti-aliasing, bloom, film grade; steps down to direct rendering on slow devices), `util.js`.
- `js/main.js`: start-up, HUD, panels, input and the main loop.
- `js/gags.js`: wireless bulletins.
- `js/paper.js`: the newspaper's content pools and layout.
- `sw.js`, `manifest.webmanifest`, `icons/`: install and offline support.
- `vendor/`: Three.js, OrbitControls, Sky and BufferGeometryUtils (MIT licence).
- `tools/bundle.mjs`: builds a single-file preview with every module inlined as data: URLs in the import map.
- `tests/screens.cjs`: Playwright playthrough at phone and desktop sizes (software rendering is slow; the desktop part can take several minutes).
- `?dev` also exposes `window.__glowCam` (camera, controls, renderer, scene) for test scripts.
- Speed budget: keep the scene around 800k triangles including the shadow pass, about 430 draw calls including the post passes (v0.5 sits at about 425). Loose static meshes and contact shadows are merged at start-up (`bakeStatic`, `bakeContactShadows`), and each built group is merged by material (`bakeGroup`, or `bakeShallow` for jointed rigs). Anything that moves on its own needs `userData.keep = true` or it gets merged and freezes.
- UI (v0.5): floating tags over each bed and Mabel (growth ring, time left, Ripe, Plant, dry droplet). Tapping a bed or Mabel glides the camera in and opens its sheet; closing glides back. Harvest and water show bursts and floating text; phones get a short vibration.
- `?dev` test panel has a weather button that cycles each kind; `__glowCam.setWeather(kind)` does the same from test scripts.
- Run locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.
