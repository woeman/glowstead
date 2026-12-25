// Writes every letter on one page, for reading the stories through without playing for months.
// Usage: node tools/storybook.mjs <file.html>
import { writeFileSync, readFileSync } from 'node:fs';
import { STORIES, nameOf } from '../js/story.js';
import { FOLK } from '../js/town.js';
import { ORDER_LINES } from '../js/order-lines.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const font = (f) => `url(data:font/woff2;base64,${readFileSync(`vendor/fonts/${f}.woff2`).toString('base64')})`;
const P = (t) => t.split('\n').map((x) => `<p>${esc(x)}</p>`).join('');
const story = ([who, S]) => `<section id="${who}"><h2>${esc(S.title)}</h2><p class="who">${nameOf(who)}${who === 'nell' ? '' : `, ${esc(FOLK[who].role)}`}</p>
${S.chapters.map((c, i) => `<article class="${c.look || 'letter'}"><h3><i>${i + 1}</i>${esc(c.t)}</h3>${P(c.text)}${c.say
    ? c.say.map(([a, b]) => `<div class="say"><b>${esc(a)}</b>${P(b)}</div>`).join('')
    : `<div class="say"><b>Special order</b>${P(`“${c.ask}”`)}<b>When it arrives</b>${P(c.thanks)}</div>`}${S.keeps[i + 1] ? `<div class="keep"><b>For the mantelpiece: ${esc(S.keeps[i + 1][0])}</b> ${esc(S.keeps[i + 1][1])}</div>` : ''}</article>`).join('\n')}
${ORDER_LINES[who] ? `<details><summary>${ORDER_LINES[who].length} order lines</summary><ul>${ORDER_LINES[who].map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>` : ''}</section>`;

writeFileSync(process.argv[2], `<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Glowstead: the locals’ stories</title>
<meta name="claude:search" content="Every letter from the farming game Glowstead on one page: ten storylines set in a sleepy Australian country town, with both replies, special orders and keepsakes. A script book for reading through, on aged paper.">
<style>
@font-face { font-family: Body; src: ${font('oldstandard')}; }
@font-face { font-family: Body; font-weight: 700; src: ${font('oldstandard-bold')}; }
@font-face { font-family: Wire; src: ${font('share-tech-mono')}; }
:root { color-scheme: light; }
body { margin: 0; background: #e9dcbf; color: #2c2015; font: 18px/1.55 Body, Georgia, serif; }
main, nav, header { max-width: 640px; margin: 0 auto; padding: 0 18px; }
header { padding-top: 34px; } h1 { font-size: 34px; line-height: 1.1; margin: 0 0 8px; }
nav { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 14px; }
nav a { padding: 9px 13px; border: 1px solid #a98c5f; border-radius: 8px; color: inherit; text-decoration: none; }
section { padding-top: 46px; } h2 { font-size: 29px; line-height: 1.15; margin: 0; } .who { margin: 2px 0 10px; color: #6b543a; }
article { padding: 18px 0; border-top: 1px solid #c3a97c; } h3 { font-size: 21px; margin: 0 0 8px; } h3 i { display: inline-block; min-width: 1.5em; color: #97502a; font-style: normal; }
p { margin: 0 0 10px; }
.wire { background: #17130d; color: #ffcf85; font: 16px/1.55 Wire, monospace; padding: 18px; border-radius: 8px; margin: 14px 0; border: 0; } .wire h3 i { color: #ffcf85; }
.say { margin: 10px 0 0; padding: 10px 14px; border-radius: 8px; background: rgba(110, 160, 60, 0.2); } .say p { margin: 2px 0 6px; }
.keep { margin-top: 10px; padding: 10px 14px; border-radius: 8px; background: #3c2814; color: #f6e7cb; }
summary { padding: 12px 0; cursor: pointer; font-weight: 700; } footer { height: 60px; }
</style></head><body><header><h1>The locals’ stories</h1><p>Every letter in the game, in order, with both replies. In play they arrive a few a day. This gives away all the endings.</p></header>
<nav>${Object.keys(STORIES).map((w) => `<a href="#${w}">${nameOf(w)}</a>`).join('')}</nav><main>${Object.entries(STORIES).map(story).join('\n')}</main><footer></footer></body></html>`);
