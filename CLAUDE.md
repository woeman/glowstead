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
- **Mascot:** the reactor, a small homely unit with two gauge dials that read as sleepy eyes. Working nickname "Mabel" (Will may rename it).
- **View (changed 2026-12-04):** a true real-time 3D farm. The player drags to swing the camera around and pinches to zoom, then taps a garden bed or Mabel. Not a walkable top-down map. The farm grows outward as the land heals.
- **Look (changed 2026-12-04):** realistic, film-quality stylised 3D (Will asked for "way more realistic", 2.5D/3D). Live sunlight, shadows, fog, glow, dust and spores. Light follows the player's real time of day. Placeholder models are built in code; proper 3D models and textures come later. Concept art from Gemini/ChatGPT (prompts in project files under art/).
- **Time:** real time. The farm simulates what happened while the player was away. Never punish absence, never sell shortcuts, no nagging.
  - Starting fuel tank: 8 days (192 h). Upgrades later to 14 days.
  - Fuel runs out: farm goes dormant. Growth pauses exactly where it was. Nothing dies or rots.
  - Crops: quick 4 to 8 h, everyday 1 to 2 days, slow 5 to 7 days. Ripe crops wait on the plant.
  - Watering is a bonus, not a chore: +50% growth speed for 24 h.
  - Seasons (stage 2): 2 real weeks each, so an 8-week year: spring, summer, autumn, fallout season.
- **Balance target (stage 3):** by week 8 a daily player farms about 44 plots, a weekly player about 16.
- **Tech:** plain HTML, CSS and JavaScript (ES modules) with Three.js 0.170 (vendored in `vendor/`, loaded by an import map). Installable PWA. No build step.
- **Phone first:** Will wants it mainly for phones. Design and test at 390 px portrait first; keep it lean (pixel ratio capped at 2, one shadow-casting light, no post-processing).
- **Saving:** localStorage, saved after every action. Export and import a save file. No accounts, no analytics. Ask the browser for persistent storage, and nudge players to install to the home screen, because Safari can wipe website storage after about 7 days without a visit.
- **Time-travel tool:** private test panel. Open it with `?dev` in the address or by tapping the version label five times.
- **Hosting:** private GitHub repo while building. Will makes it public when he wants a free GitHub Pages link. Ask before publishing.

## Build order (stop and show Will after each)
1. Playable slice: one field, reactor and fuel gauge, planting to harvest, real-time saving with the dormant state, time-travel tool. ← done first
2. Seasons, the fallout season and the power budget.
3. Selling, trading and the weekly vs daily balance.
4. Splicing and the almanac.
5. Settlers.
6. The land healing and the farm expanding.
7. Art pass, sound and polish. (Art from ChatGPT, anchored to one style image. Prompt in the project files.)

## Code map
- `index.html`, `style.css`: page and HUD.
- `js/state.js`: save data, the time simulation, and player actions. Pure logic, tested by `tests/sim.test.mjs` (`node tests/sim.test.mjs`).
- `js/crops.js`: crop definitions.
- `js/scene3d.js`: the 3D farm (models, lighting, time of day, picking).
- `js/ui.js`: HUD, panels and messages.
- `js/main.js`: start-up, input and the main loop.
- `sw.js`, `manifest.webmanifest`, `icons/`: install and offline support.
- `vendor/`: Three.js and OrbitControls (MIT licence).
- `tools/bundle.mjs`: builds a single-file preview with everything inlined.
- Run locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.
