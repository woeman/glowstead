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
