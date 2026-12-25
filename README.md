# Glowstead

A cosy farming game about a small farm, a fusion reactor and a town that needs feeding.

Play it in a browser on a phone or a computer. A few locals with a shed and a clever computer cracked fusion. Plant glowing crops beside Mabel, the little reactor they built, and come back whenever suits you. She runs on her own, and with a few machines from the Works the farm picks, plants and sells by itself while you're away.

## Adding art, music and words with other AIs

ChatGPT, Gemini and Grok can add crop portraits, music, models and newspaper stories by following [AI-GUIDE.md](AI-GUIDE.md). What is still missing is listed in [dropins/WANTED.md](dropins/WANTED.md).

## Run it on your computer
1. Open a terminal in this folder.
2. Run `python3 -m http.server 8000`
3. Open http://localhost:8000 in your browser.

Add `?dev` to the address (http://localhost:8000/?dev) to open the time-travel test panel.

## Tests
- `node tests/sim.test.mjs` checks the farm's clock, fuel, growth and saving.
- `npm test` runs every rules test, including `tests/idle.test.mjs` for the machines and the railway line.
- `node tests/screens.cjs <folder>` plays through at phone and desktop sizes and saves screenshots (needs the game served on port 8123 and Playwright).

## Single-file preview
`node tools/bundle.mjs glowstead-preview.html` builds one HTML file you can double-click to play, no server needed. (Installing to the home screen and offline mode need the full folder served.)
