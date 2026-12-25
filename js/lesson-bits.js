// Small pieces the later lessons share: segmented buttons, sliders, meters and bars, with their styles
// in tutorial.css and lessons-late.css. The shell itself is js/lesson.js.
import { money, pct, press } from './lesson.js';

export const minus = (x, d = 1) => pct(x + 0, d).replace('-', '−'); // a proper minus sign
export const plus = (x, d = 1) => (x > 5e-7 ? `+${minus(x, d)}` : minus(x, d));
export const signed = (x, cents) => (Math.abs(x) < 0.005 ? '$0' : `${x > 0 ? '+' : ''}${money(x, cents)}`);

// A row of buttons, one picked. items: [[value, label], ...]
export function seg(name, label, items, on = 0) {
  return `<div class="ct-seg" role="group" aria-label="${label}" data-seg="${name}">${items.map(([v, t], i) => `<button data-v="${v}" aria-pressed="${i === on}">${t}</button>`).join('')}</div>`;
}
// Calls fn(value, button) for each pick, and marks the button.
export function wireSeg(box, name, fn) {
  const btns = [...box.querySelectorAll(`[data-seg="${name}"] button`)];
  btns.forEach((b) => { b.onclick = () => { press(btns, b); fn(b.dataset.v, b); }; });
}

// A slider with its reading beside the label. The reading is set by the card: [data-read="name"].
export function slide(name, label, { min, max, step, value }) {
  return `<label class="rk-slide"><span>${label}: <b data-read="${name}"></b></span><input type="range" data-slide="${name}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}"></label>`;
}
export const slider = (box, name) => box.querySelector(`[data-slide="${name}"]`);

// Text and class setters by data-read name.
export function read(box, name, text, cls) {
  const el = box.querySelector(`[data-read="${name}"]`);
  el.innerHTML = text;
  if (cls != null) el.className = cls;
}
export const meters = (list) => `<div class="ct-meters lx-meters">${list.map(([k, name]) => `<div><span>${k}</span><b data-read="${name}"></b></div>`).join('')}</div>`;
export const say = (first = '&nbsp;') => `<p class="lx-say" aria-live="polite" data-read="say">${first}</p>`;

// Named bars that grow from the left. setBar(box, id, share 0..1, reading, class).
export const bars = (list) => list.map(([id, name]) => `<div class="ct-barrow" data-bar="${id}"><span class="nm">${name}</span><div class="tr"><div class="fl" style="transform:scaleX(0)"></div></div><span class="vl"></span></div>`).join('');
export function setBar(box, id, share, text, cls = '') {
  const r = box.querySelector(`[data-bar="${id}"]`);
  r.className = `ct-barrow ${cls}`;
  r.querySelector('.fl').style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`;
  r.querySelector('.vl').textContent = text;
}

// A comparison table with the picked row marked. A minus sign is glued to its figure so it can't be left on a line alone. rows: [{ id, cells: [name, ...], bad: [column numbers] }]
export function compare(heads, rows, mine) {
  return `<div class="ct-scroll"><table class="ct-table lx-cmp"><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>
    ${rows.map((r, i) => `<tr class="${r.id === mine ? 'mine' : ''}" style="--i:${i}">${r.cells.map((c, k) => (k ? `<td${r.bad && r.bad.includes(k) ? ' class="over"' : ''}>${c.replace('−$', '−\u2060$')}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table></div>`;
}
