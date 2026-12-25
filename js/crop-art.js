// A picture for every crop: Will's paintings in art/crops/ where there is one (and any an AI adds as a
// drop-in later, AI-GUIDE.md), otherwise a portrait drawn from the farm's own 3D plant
// (tools/crop_portraits.cjs). Also the family filter for lists that get long once a farm has bred a lot.
import { CROPS } from './crops.js';
import { FAMILY } from './almanac.js';
import { AREA_CROPS } from './areas-data.js';

const PAINTED = new Set(['sparkbeet', 'duskspud', 'lantern', 'wheat', 'sherbetpea', 'prize', 'miragemelon', 'embercorn', 'frostradish']);
if (typeof window !== 'undefined' && window.DROPINS) window.DROPINS.ready.then(() => window.DROPINS.list('crop-art').forEach((it) => PAINTED.add(it.name)));
export function cropPic(id) {
  const f = PAINTED.has(id) ? `art/crops/${id}.jpg` : `art/crop-models/${id}.webp`;
  return (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[f]) || f;
}
// Any crop's details, whether it grows on the farm or further out.
export const cropInfo = (id) => CROPS[id] || (AREA_CROPS[id] ? { ...AREA_CROPS[id], family: 'further' } : null);
export const cropArt = (id) => `<span class="crop-art" style="background-image:url(${cropPic(id)})" aria-hidden="true"></span>`;

// ---- "Roots, Tubers, Gourds...": a row of buttons that narrows the list under it. Give each thing in
// the list data-fam, and wrap it with famList(name, ids, html). Short lists don't get one.
const LONG = 13;
const showing = {};
export function famList(name, ids, html) {
  if (ids.length < LONG) return html;
  const fams = Object.keys(FAMILY).filter((f) => ids.some((id) => cropInfo(id).family === f));
  if (!fams.includes(showing[name])) showing[name] = '';
  const b = (f, label) => `<button data-famset="${f}" aria-pressed="${showing[name] === f}">${label}</button>`;
  return `<div class="fam-list" data-list="${name}" data-show="${showing[name]}"><div class="fam-row" role="group" aria-label="Show">${b('', 'All')}${fams.map((f) => b(f, FAMILY[f])).join('')}</div>${html}</div>`;
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-famset]');
    if (!b) return;
    const box = b.closest('.fam-list');
    showing[box.dataset.list] = box.dataset.show = b.dataset.famset;
    box.querySelectorAll('[data-famset]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
}
