// Small hands-on pieces shared by the early finance lessons (weeks 1 to 5): sliders, button rows,
// bars and line charts. The shell around them is js/lesson.js; the looks are in lessons-early.css.
import { press } from './lesson.js';

export const paint = (src, alt, more = {}) => ({ src, kind: 'paint', alt, ...more });
export const print = (src, alt, cap, more = {}) => ({ src, kind: 'print', alt, cap, ...more });
export const spot = (src, alt, cap, more = {}) => print(src, alt, cap, { spot: true, ...more });

// A labelled slider. onSlide(box, key, fmt, fn) keeps its label up to date and calls fn(value) on every move.
export const slider = (key, label, min, max, step, value) => `<label class="le-slide"><span>${label} <b data-out="${key}"></b></span><input type="range" data-in="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
export function onSlide(box, key, fmt, fn) {
  const input = box.querySelector(`[data-in="${key}"]`);
  const out = box.querySelector(`[data-out="${key}"]`);
  const show = () => {
    const v = Number(input.value);
    out.textContent = fmt(v);
    input.setAttribute('aria-valuetext', fmt(v));
    fn(v);
  };
  input.oninput = show;
  show();
}

// A row of buttons where one is picked. items: [[value, words]].
export const seg = (label, items, name = 'v') => `<div class="ct-seg" role="group" aria-label="${label}">${items.map(([v, t]) => `<button data-${name}="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;
export function onSeg(box, fn, start, name = 'v') {
  const btns = [...box.querySelectorAll(`[data-${name}]`)];
  const pick = (b) => { press(btns, b); fn(b.dataset[name]); };
  btns.forEach((b) => { b.onclick = () => pick(b); });
  if (start != null) pick(btns.find((b) => b.dataset[name] === String(start)));
}

// Bars that grow to a share of the widest one. setBar's share runs from 0 to 1.
export const barRow = (key, name) => `<div class="le-bar" data-bar="${key}"><span class="nm">${name}</span><div class="tr"><div class="fl"></div></div><span class="vl"></span></div>`;
export function setBar(box, key, share, text, cls = '') {
  const row = box.querySelector(`[data-bar="${key}"]`);
  row.className = `le-bar ${cls}`;
  row.querySelector('.fl').style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`;
  row.querySelector('.vl').textContent = text;
}

// Three little readings side by side. items: [[key, name]].
export const meters = (items) => `<div class="ct-meters le-meters">${items.map(([k, n]) => `<div><span>${n}</span><b data-m="${k}"></b></div>`).join('')}</div>`;
export const setMeter = (box, key, text, cls = '') => { const b = box.querySelector(`[data-m="${key}"]`); b.textContent = text; b.className = cls; };

export const say = (text = '&nbsp;') => `<p class="ct-small le-say" aria-live="polite" data-say>${text}</p>`;
export const setSay = (box, html) => { box.querySelector('[data-say]').innerHTML = html; };

// The points of a line on a w by h chart with room for labels. Values run 0..maxX and minY..maxY.
export const CHART = { w: 340, h: 170, l: 8, r: 8, t: 12, b: 24 };
export const px = (x, maxX) => CHART.l + (x / maxX) * (CHART.w - CHART.l - CHART.r);
export const py = (y, minY, maxY) => CHART.h - CHART.b - ((y - minY) / (maxY - minY)) * (CHART.h - CHART.t - CHART.b);
export const line = (pts, maxX, minY, maxY) => pts.map(([x, y]) => `${px(x, maxX).toFixed(1)},${py(y, minY, maxY).toFixed(1)}`).join(' ');
export const chart = (label, inner) => `<svg class="ct-chart le-chart" viewBox="0 0 ${CHART.w} ${CHART.h}" role="img" aria-label="${label}"><path class="ax" d="M${CHART.l} ${CHART.h - CHART.b}H${CHART.w - CHART.r}"/>${inner}</svg>`;


// Something round to roll along the progress bar, in place of the harvester. inner is drawn in a 72 by 72 box.
export const roller = (inner) => `<svg class="ct-harv" viewBox="0 0 72 72" aria-hidden="true"><g class="wh"><circle cx="36" cy="36" r="35" fill="none"/>${inner}</g></svg>`;
export const coin = (mark) => roller(`<circle cx="36" cy="36" r="31" fill="#e0a537" stroke="#6a420c" stroke-width="3"/><circle cx="36" cy="36" r="24" fill="#ffd27a" stroke="#b07a1c" stroke-width="2"/><text x="36" y="47" text-anchor="middle" font-size="30" font-weight="700" font-family="Georgia, serif" fill="#6a420c">${mark}</text>`);
