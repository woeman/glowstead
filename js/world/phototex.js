// Photo textures: Will's Gemini photos of real surfaces (sandstone, brick, timber, dirt and so on),
// prepared by tools/prep_textures.py into art/tex/. The farm is built first with textures painted
// in code, so it shows straight away; the photos load in the background and take over as each
// one arrives. Phones get the half-size set to save memory. If a photo can't load (offline before
// the first visit, say), the painted texture simply stays.
import * as THREE from 'three';
import { PHONE } from './quality.js';
import { imgSrc } from '../paper-util.js';

const cache = new Map();
export function loadPhoto(name, bump = false) {
  // Phones skip the bump maps: on a small screen the photo's own light and shade carries the
  // relief, and it halves the graphics memory the photos take.
  if (bump && PHONE) return Promise.resolve(null);
  const file = bump ? `art/tex/${name}-bump.jpg` : `art/tex/${PHONE ? 'sm/' : ''}${name}.jpg`;
  if (!cache.has(file)) {
    cache.set(file, new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = imgSrc(file);
    }));
  }
  return cache.get(file);
}

// Swap a texture for a photo everywhere it is used: every material in the scene that points at
// the old texture is pointed at a new one made from the photo, keeping the same repeat and wrap.
export function swapTexture(scene, oldTex, img, { colour = true } = {}) {
  if (!oldTex || !img) return;
  const t = new THREE.Texture(img);
  t.wrapS = oldTex.wrapS;
  t.wrapT = oldTex.wrapT;
  t.repeat.copy(oldTex.repeat);
  t.offset.copy(oldTex.offset);
  t.anisotropy = oldTex.anisotropy;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  const slots = ['map', 'bumpMap', 'roughnessMap', 'emissiveMap'];
  const seen = new Set();
  scene.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (seen.has(m)) continue;
      seen.add(m);
      for (const s of slots) if (m[s] === oldTex) m[s] = t;
    }
  });
  oldTex.dispose();
}

// Swap a painted pair ({ map, bump }) for a photo and its bump map.
export async function swapPair(scene, pair, name) {
  if (!pair) return;
  const [img, bump] = await Promise.all([loadPhoto(name), loadPhoto(name, true)]);
  if (!img) return;
  swapTexture(scene, pair.map, img);
  if (bump && pair.bump) swapTexture(scene, pair.bump, bump, { colour: false });
}

// Draw a photo onto a painted canvas texture as its base, then let `after` paint the extras
// (stencils, stripes, edges) back on top. For textures that carry lettering or a layout.
export async function underpaint(tex, name, draw, bump = false) {
  const img = await loadPhoto(name, bump);
  if (!img || !tex || !tex.image || !tex.image.getContext) return;
  const c = tex.image.getContext('2d');
  draw(c, img, tex.image.width, tex.image.height);
  tex.needsUpdate = true;
}

// For corrugated iron that already has real ridges in its shape: lay the iron photo underneath
// blurred across the ridges only, so its ridge shading disappears but the rust runs and the
// weathering (which run down the sheet) stay. Overlay keeps the painted brightness.
export function streakUnder(c, img, w, h) {
  const tmp = document.createElement('canvas');
  tmp.width = 18;
  tmp.height = Math.min(512, h);
  tmp.getContext('2d').drawImage(img, 0, 0, tmp.width, tmp.height);
  c.save();
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = 0.9;
  c.imageSmoothingEnabled = true;
  c.drawImage(tmp, 0, 0, w, h);
  c.restore();
}

// Dress a material in one of Will's photos once it loads: a seamless surface (name.jpg, with
// name-bump.jpg if bumpScale is given) or a cut-out (name.png, with see-through edges). The
// painted look stays until then, and stays for good if the photo can't load.
const texCache = new Map();
function photoTexture(name, { png = false, bump = false } = {}) {
  const key = `${name}|${png}|${bump}`;
  if (!texCache.has(key)) {
    texCache.set(key, (async () => {
      let img;
      if (png) {
        img = await new Promise((resolve) => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = imgSrc(`art/tex/${PHONE ? 'sm/' : ''}${name}.png`);
        });
      } else img = await loadPhoto(name, bump);
      if (!img) return null;
      const t = new THREE.Texture(img);
      t.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = png ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    })());
  }
  return texCache.get(key);
}
export async function dress(mats, name, { repeat = [1, 1], rotate = 0, tint = '#ffffff', bumpScale = 0, png = false, alphaTest = 0.45, roughness } = {}) {
  const list = (Array.isArray(mats) ? mats : [mats]).filter(Boolean);
  if (!list.length) return;
  const [base, bump] = await Promise.all([photoTexture(name, { png }), bumpScale ? photoTexture(name, { bump: true }) : null]);
  if (!base) return;
  const use = (t) => {
    if (!t) return null;
    if (repeat[0] === 1 && repeat[1] === 1 && !rotate) return t;
    const c = t.clone();
    c.repeat.set(...repeat);
    c.rotation = rotate;
    c.needsUpdate = true;
    return c;
  };
  const map = use(base);
  const bmap = use(bump);
  for (const m of list) {
    m.map = map;
    if (bmap) { m.bumpMap = bmap; m.bumpScale = bumpScale; }
    m.color.set(tint);
    if (png) { m.alphaTest = alphaTest; m.side = THREE.DoubleSide; }
    if (roughness !== undefined) m.roughness = roughness;
    m.needsUpdate = true;
  }
}

// Lay a photo's light and shade over a painted canvas (multiply, keeping the average brightness),
// so a texture with a careful layout (stripes, panels) picks up the photo's real stains and wear.
export function weatherOver(c, img, w, h, amount = 0.8) {
  const t = document.createElement('canvas');
  t.width = w; t.height = h;
  const g = t.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h);
  const p = d.data;
  let sum = 0;
  for (let i = 0; i < p.length; i += 4) sum += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
  const mean = sum / (p.length / 4) || 1;
  for (let i = 0; i < p.length; i += 4) {
    const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean;
    const v = Math.max(0, Math.min(255, 255 * (1 - amount + amount * l * 0.8)));
    p[i] = p[i + 1] = p[i + 2] = v;
    p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.drawImage(t, 0, 0);
  c.restore();
}

// Show a set of photo cards (leaves, flowers) only once their photo has loaded, hiding the painted
// stand-ins at the same moment. The cards' material starts invisible.
export function cardsFor(cardMat, name, standIns = [], opts = {}) {
  cardMat.visible = false;
  return dress(cardMat, name, { png: true, ...opts }).then(() => {
    if (!cardMat.map) return;
    cardMat.visible = true;
    for (const m of standIns) m.visible = false;
  });
}
