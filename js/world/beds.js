// The raised garden beds (the six plots) and the crops growing in them.
import * as THREE from 'three';
import { CROPS, mustFind } from '../crops.js';
import { MORE_CROPS } from '../crops-more.js';
import { isRipe } from '../state.js';
import { rng, contactShadow, bakeGroup, canvasTex, thinned, coarse } from './util.js';

const UP = new THREE.Vector3(0, 1, 0);
import { heightAt, fieldSpot } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELDS, FIELD_POS, FIELD_COUNT, PADDOCKS, GRID, fieldOf, sections, tileAtSquare } from '../farmland.js';
import { PHONE } from './quality.js';
import { imgSrc } from '../paper-util.js';

// Will's Gemini photos of the crops (prepared by tools/prep_crops.py). The beds are built with the
// painted leaves first, so they show straight away; each photo takes over when it has loaded.
const loader = new THREE.TextureLoader();
function photo(file, { colour = true, repeat = null, small = true } = {}) {
  // Phones get the half-size copies (art/tex/sm/) and skip the bump maps, to save graphics memory.
  if (PHONE && file.includes('-bump')) return Promise.resolve(null);
  const f = small && PHONE ? file.replace('art/tex/', 'art/tex/sm/') : file;
  return new Promise((resolve) => loader.load(imgSrc(f), (t) => {
    t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    t.anisotropy = 4;
    resolve(t);
  }, undefined, () => resolve(null)));
}

export const BED_W = 2.1;
export const BED_D = 1.5;
// The beds are dug straight into the ground now: just a low mound of soil, no timber boxes.
const BED_H = 0.1;
const SOIL_Y = BED_H - 0.04;

// ---- Leaves: a curved blade with a midrib, cupped a little ----
function leafGeometry(curl = 0.35, cup = 0.25, taper = true) {
  // Phones get a leaf with fewer folds: a ripe paddock has tens of thousands of them.
  const geo = PHONE ? new THREE.PlaneGeometry(1, 1, 2, 6) : new THREE.PlaneGeometry(1, 1, 4, 8);
  geo.translate(0, 0.5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    // Narrow at the stalk and the tip, widest just past the middle.
    // (A photo leaf brings its own outline, so it stays a full rectangle.)
    const w = taper ? Math.sin(Math.min(1, y * 1.05) * Math.PI) ** 0.7 * (y < 0.08 ? 0.25 : 1) : 1;
    p.setX(i, x * w);
    // Cupped, curled back at the tip, and gently ruffled along the edges.
    p.setZ(i, y * y * curl + Math.abs(x * w) * cup + Math.sin(y * 17) * Math.abs(x * w) * 0.14);
  }
  geo.computeVertexNormals();
  return geo;
}

function gourdGeometry() {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const r = Math.sin(t * Math.PI) ** 0.6 * 0.22;
    // A little dimple where the stalk goes in.
    const y = (t - 0.5) * 0.3 - (t > 0.85 ? (t - 0.85) * 0.25 : 0);
    pts.push(new THREE.Vector2(Math.max(0.004, r), y));
  }
  const g = new THREE.LatheGeometry(pts, 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 0.9 + 0.1 * Math.abs(Math.cos(a * 6));
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

// The later gourds aren't all pumpkins: a tall bottle, a smooth melon, and one with deep star ribs.
function gourdForm(form) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const r = form === 'bottle' ? (Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.93) ** 0.7 * 0.19 * (t < 0.62 ? 1 : 0.9) + (t > 0.5 ? Math.sin((t - 0.5) * 2 * Math.PI) * 0.085 : 0)) : Math.sin(t * Math.PI) ** 0.55 * 0.21;
    pts.push(new THREE.Vector2(Math.max(0.004, r), (t - 0.5) * (form === 'bottle' ? 0.62 : form === 'star' ? 0.28 : 0.4) + (form === 'bottle' ? 0.14 : 0.03)));
  }
  const g = new THREE.LatheGeometry(pts, form === 'star' ? 48 : 28);
  if (form === 'star') {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.72 + 0.42 * Math.abs(Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 3.5));
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
  }
  return g;
}

export function createBeds(scene, T, positions, field = null) {
  const R = rng(321);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const selectMat = new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0, depthWrite: false });

  // The mounded soil surface, shared by every bed.
  const soilGeo = new THREE.PlaneGeometry(BED_W - 0.1, BED_D - 0.1, 24, 18);
  soilGeo.rotateX(-Math.PI / 2);
  {
    const p = soilGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / ((BED_W - 0.1) / 2);
      const z = p.getZ(i) / ((BED_D - 0.1) / 2);
      const edge = Math.min(1, (1 - Math.abs(x)) * 4) * Math.min(1, (1 - Math.abs(z)) * 4);
      // Two rows of gently mounded soil with little lumps.
      const rows = 0.03 * Math.cos(z * Math.PI * 1.0) ** 2;
      const lumps = (Math.sin(x * 23.1 + z * 7.7) * Math.cos(z * 19.3 - x * 3.1)) * 0.008;
      p.setY(i, (0.02 + rows + lumps) * edge - (1 - edge) * 0.03);
    }
    soilGeo.computeVertexNormals();
  }

  const soilMats = [];
  const dugMat = new THREE.MeshStandardMaterial({ map: T.soil.map, bumpMap: T.soil.bump, bumpScale: 2, roughness: 1, color: '#9a8478' });
  const dugGeo = new THREE.PlaneGeometry(BED_W + 0.34, BED_D + 0.34, 12, 8);
  dugGeo.rotateX(-Math.PI / 2);
  {
    const p = dugGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (Math.sin(p.getX(i) * 17.3 + p.getZ(i) * 5.1) * Math.cos(p.getZ(i) * 13.7)) * 0.01);
    dugGeo.computeVertexNormals();
  }
  const beds = positions.map((b, i) => {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = (R() - 0.5) * 0.04;
    scene.add(g);
    const shade = contactShadow(scene, b.x, b.z, BED_W * 0.75, BED_D * 0.8, 0.6);

    // The dug earth only shows once something is planted; an empty bed is grass like the rest of
    // the farm (Will, Dec 12). It's kept out of the bake so it can be switched on and off.
    const earth = new THREE.Group();
    earth.userData.keep = true;
    g.add(earth);

    // A border of freshly turned earth where the bed was dug, a shade darker than the mound.
    const dug = new THREE.Mesh(dugGeo, dugMat);
    dug.position.y = 0.012;
    dug.receiveShadow = true;
    earth.add(dug);

    const soilMat = new THREE.MeshStandardMaterial({ map: T.soil.map, bumpMap: T.soil.bump, bumpScale: 3, roughness: 1, color: '#ffffff' });
    soilMats.push(soilMat);
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = SOIL_Y - 0.02;
    soil.receiveShadow = true;
    earth.add(soil);

    const plants = new THREE.Group();
    plants.position.y = SOIL_Y;
    g.add(plants);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(BED_W + 0.2, 1.4, BED_D + 0.2), hitMat);
    hit.position.y = 0.6;
    hit.userData = { kind: 'plot', index: i };
    g.add(hit);

    // A soft glowing frame when the bed is selected.
    const sel = new THREE.Group();
    for (const [w, d, x, z] of [[BED_W + 0.16, 0.035, 0, BED_D / 2 + 0.06], [BED_W + 0.16, 0.035, 0, -BED_D / 2 - 0.06], [0.035, BED_D + 0.16, BED_W / 2 + 0.06, 0], [0.035, BED_D + 0.16, -BED_W / 2 - 0.06, 0]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), selectMat);
      m.position.set(x, BED_H + 0.03, z);
      sel.add(m);
    }
    sel.visible = false;
    g.add(sel);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#b6ff6a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.set(3.0, 1.9, 1);
    glow.position.y = 0.7;
    g.add(glow);

    // The timber and soil never change, so bake them; the crops and the selection frame stay separate.
    plants.userData.keep = true;
    sel.userData.keep = true;
    bakeGroup(g);

    return { g, plants, soilMat, hit, sel, glow, earth, shade, key: '', sway: [] };
  });

  // ---- The farm's tiles: a square of tilled rows for each tile you own, anywhere on the farm ----
  const FIELD_N = field && field.spots ? field.spots.length : 0;
  const fieldSoilGeo = (() => {
    const S = field ? field.size : 1;
    const g = new THREE.PlaneGeometry(S, S, PHONE ? 10 : 16, PHONE ? 10 : 16);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (S / 2);
      const z = p.getZ(i) / (S / 2);
      const edge = Math.min(1, (1 - Math.abs(x)) * 5) * Math.min(1, (1 - Math.abs(z)) * 5);
      // Two furrowed rows running across the tile.
      const rows = 0.035 * Math.cos(z * Math.PI) ** 2;
      const lumps = Math.sin(x * 21.7 + z * 6.3) * Math.cos(z * 17.9 - x * 2.7) * 0.007;
      p.setY(i, (0.015 + rows + lumps) * edge);
    }
    g.computeVertexNormals();
    return g;
  })();
  // All the field tiles are drawn together: one instanced mesh for the soil under every planted tile,
  // and one per part of each crop at each stage of growth, so a farm of hundreds of planted tiles is
  // a few dozen draws, cheap enough for a phone. Watered tiles show darker (an instance colour).
  const fieldDry = new THREE.MeshStandardMaterial({ map: T.soil.map, bumpMap: T.soil.bump, bumpScale: 3, roughness: 1, color: '#ffffff' });
  soilMats.push(fieldDry);
  const fieldGroup = new THREE.Group();
  fieldGroup.userData.keep = true;
  scene.add(fieldGroup);
  const tileM = Array.from({ length: FIELD_N }, (_, i) => {
    const { x, z } = fieldSpot(i, field);
    const ry = (((i * 7919) % 100) / 100 - 0.5) * 0.05;
    return new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
  });
  const fieldSoilFar = coarse(fieldSoilGeo, 5);
  const fieldSoil = new THREE.InstancedMesh(fieldSoilGeo, fieldDry, Math.max(1, FIELD_N));
  fieldSoil.receiveShadow = true;
  fieldSoil.count = 0;
  fieldSoil.frustumCulled = false;
  fieldSoil.setColorAt(0, new THREE.Color('#ffffff'));
  fieldGroup.add(fieldSoil);

  // Each paddock is edged with low timber boards, so the paddocks read as paddocks from any camera,
  // and a paddock cut into sections has a lower, paler string line along each cut. One board on each
  // tile edge where the next square isn't in the same field (one between two fields, not two).
  // Rebuilt whenever a paddock is cut or joined back up.
  const boardMat = new THREE.MeshStandardMaterial({ map: T.oldWood ? T.oldWood.map : null, color: '#9a8068', roughness: 0.95 });
  const boardGeo = new THREE.BoxGeometry(GRID.step, 0.09, 0.07);
  // [c, r, ry, cut] of the middle of each edge of field f's tiles that borders something else; cut is
  // true where the other side is another section of the same paddock.
  const outline = (f, shared) => {
    const out = [];
    const F = FIELDS[f];
    if (!F) return out;
    for (const i of F.tiles) {
      const q = FIELD_POS[i];
      for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const j = tileAtSquare(q.c + dc, q.r + dr);
        if (j >= 0 && fieldOf(j) === f) continue;
        // Between two fields, the field to the west or north lays the board.
        if (shared && j >= 0 && (dc < 0 || dr < 0)) continue;
        out.push([q.c + dc / 2, q.r + dr / 2, dc ? Math.PI / 2 : 0, j >= 0 && FIELD_POS[j].p === q.p]);
      }
    }
    return out;
  };
  const boards = new THREE.InstancedMesh(boardGeo, boardMat, FIELD_COUNT * 2 + 64);
  boards.castShadow = false;
  boards.receiveShadow = true;
  boards.frustumCulled = false;
  fieldGroup.add(boards);
  let boardsFor = null;
  function buildBoards() {
    if (boardsFor === FIELDS) return;
    boardsFor = FIELDS;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    let k = 0;
    for (const F of FIELDS) {
      for (const [c, r, ry, cut] of outline(F.f, true)) {
        if (k >= boards.instanceMatrix.count) break;
        const x = GRID.x0 + c * GRID.step;
        const z = GRID.z0 + r * GRID.step;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        m.compose(v.set(x, heightAt(x, z) + (cut ? 0.02 : 0.035), z), q, cut ? sc.set(1, 0.45, 0.5) : sc.set(1, 1, 1));
        boards.setMatrixAt(k++, m);
      }
    }
    boards.count = k;
    boards.instanceMatrix.needsUpdate = true;
  }
  buildBoards();

  // A soft glowing frame round the field that is open, and a glowing square on each chosen tile.
  const frameGeo = (w, d, t) => mergeGeometries([
    new THREE.BoxGeometry(w + t, 0.02, t).translate(0, 0, -d / 2),
    new THREE.BoxGeometry(w + t, 0.02, t).translate(0, 0, d / 2),
    new THREE.BoxGeometry(t, 0.02, d + t).translate(-w / 2, 0, 0),
    new THREE.BoxGeometry(t, 0.02, d + t).translate(w / 2, 0, 0),
  ]);
  // The frame follows the open field's own edge, so a paddock cut short by the rim or the yard is
  // outlined as it is.
  const frameBar = new THREE.BoxGeometry(GRID.step + 0.06, 0.02, 0.06);
  const fieldFrame = new THREE.InstancedMesh(frameBar, selectMat, 900);
  fieldFrame.count = 0;
  fieldFrame.frustumCulled = false;
  fieldGroup.add(fieldFrame);
  const MARKS = 400;
  const tileMark = new THREE.InstancedMesh(frameGeo(GRID.size - 0.08, GRID.size - 0.08, 0.05), selectMat, MARKS);
  tileMark.count = 0;
  tileMark.frustumCulled = false;
  fieldGroup.add(tileMark);
  let markKey = '';
  function markField(sel) {
    const key = sel ? `${FIELDS.length}:${sel.field}:${[...sel.tiles].join(',')}` : '';
    if (key === markKey) return;
    markKey = key;
    fieldFrame.count = 0;
    tileMark.count = 0;
    if (!sel || !FIELDS[sel.field]) return;
    const m = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    let e = 0;
    for (const [c, r, ry] of outline(sel.field, false)) {
      if (e >= 900) break;
      const x = GRID.x0 + c * GRID.step;
      const z = GRID.z0 + r * GRID.step;
      m.compose(v.set(x, heightAt(x, z) + 0.1, z), q4.setFromAxisAngle(up, ry), one);
      fieldFrame.setMatrixAt(e++, m);
    }
    fieldFrame.count = e;
    fieldFrame.instanceMatrix.needsUpdate = true;
    let n = 0;
    for (const i of sel.tiles) {
      const q = FIELD_POS[i];
      if (!q || n >= MARKS) continue;
      m.makeTranslation(q.x, heightAt(q.x, q.z) + 0.09, q.z);
      tileMark.setMatrixAt(n++, m);
    }
    tileMark.count = n;
    tileMark.instanceMatrix.needsUpdate = true;
  }

  // ---- Crops ----
  const leafGeo = leafGeometry();
  const broadLeafGeo = leafGeometry(0.2, 0.18);
  const photoLeafGeo = leafGeometry(0.3, 0.22, false);
  const photoBroadGeo = leafGeometry(0.12, 0.12, false);
  // A flat card standing up from its base, for the seedling and the potato flowers.
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  cardGeo.translate(0, 0.5, 0);
  // A gently cupped disc lying face up, for the open pumpkin flowers.
  const cupGeo = new THREE.PlaneGeometry(1, 1, 6, 6);
  cupGeo.rotateX(-Math.PI / 2);
  {
    const p = cupGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (p.getX(i) ** 2 + p.getZ(i) ** 2) * 0.7);
    cupGeo.computeVertexNormals();
  }
  const cardMat = (map) => new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 });
  const P = { ready: false, seedling: null, potatoFlower: null, gourdFlower: null, tendril: null };
  // Materials whose glow pictures light up at night: [material, by day, extra at night].
  const glowing = [];
  const glowCard = (map, emap, day, night) => {
    const m = cardMat(map);
    if (emap) { m.emissiveMap = emap; m.emissive.set('#ffffff'); glowing.push([m, day, night]); }
    return m;
  };
  const cropMats = {};
  const PETALS = new Set(['flower', 'lily']); // shapes whose fruit colour is on thin petals
  // New crops reuse one of the three plant shapes (c.model) in their own colours.
  const shapeOf = (id) => (CROPS[id] && CROPS[id].model) || id;
  for (const [id, c] of Object.entries(CROPS)) {
    const sh = shapeOf(id);
    cropMats[id] = {
      leaf: new THREE.MeshStandardMaterial({ map: T.leaf, bumpMap: T.leafBump, bumpScale: 1.2, color: new THREE.Color(c.leaf).lerp(new THREE.Color('#ffffff'), 0.1), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65 }),
      stalk: new THREE.MeshStandardMaterial({ color: id === 'sparkbeet' ? '#b0305e' : new THREE.Color(c.leaf).multiplyScalar(0.8), roughness: 0.6, emissive: c.glow, emissiveIntensity: 0 }),
      fruit: new THREE.MeshStandardMaterial({ color: c.fruit, roughness: sh === 'lantern' ? 0.5 : 0.4, emissive: id === 'lantern' ? '#5a9a1a' : c.glow, emissiveIntensity: 0, side: PETALS.has(sh) ? THREE.DoubleSide : THREE.FrontSide }),
    };
    cropMats[id].stem = cropMats[id].stalk;
  }
  // Gourd skin: pale stripes down the ribs and a speckled mottle.
  const gourdTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 12; k++) {
      const x = (k / 12) * 256;
      const gr = g.createLinearGradient(x - 10, 0, x + 10, 0);
      gr.addColorStop(0, 'rgba(255,255,230,0)'); gr.addColorStop(0.5, 'rgba(255,250,215,0.9)'); gr.addColorStop(1, 'rgba(255,255,230,0)');
      g.fillStyle = gr; g.fillRect(x - 10, 0, 20, 128);
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,110,40' : '255,250,220'},${0.15 + Math.random() * 0.25})`; g.fillRect(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  for (const [id, m] of Object.entries(cropMats)) if (shapeOf(id) === 'lantern') { m.fruit.map = gourdTex; m.fruit.needsUpdate = true; }
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#f2b72a', roughness: 0.6, side: THREE.DoubleSide, emissive: '#6a3a00', emissiveIntensity: 0.15 });
  const flowerGeo = (() => {
    // A five-pointed trumpet flower, open to the sky.
    const g = new THREE.ConeGeometry(0.05, 0.06, 10, 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = p.getY(i) < 0 ? 1 + 0.35 * Math.cos(a * 5) : 1;
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
    g.rotateX(Math.PI);
    g.computeVertexNormals();
    return g;
  })();
  const bulbGeo = new THREE.SphereGeometry(0.09, 18, 12);
  bulbGeo.scale(1, 0.85, 1);
  const budGeo = new THREE.IcosahedronGeometry(0.022, 1);
  const stalkGeo = new THREE.CylinderGeometry(0.007, 0.011, 1, 5);
  stalkGeo.translate(0, 0.5, 0);
  const gourdGeo = gourdGeometry();
  const gourdForms = { bottle: gourdForm('bottle'), melon: gourdForm('melon'), star: gourdForm('star') };
  // A long root standing proud of the soil, for carrots and parsnips.
  const taperGeo = new THREE.SphereGeometry(0.09, 14, 10);
  { const p = taperGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.09; const k = y > 0 ? 1 : 1 + y * 0.35; p.setXYZ(i, p.getX(i) * k, y * 0.16, p.getZ(i) * k); } taperGeo.computeVertexNormals(); }
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.1, 6);
  // For the tall crops and the trees (Will, Dec 12): a grain head, a corn cob, a trunk.
  const headGeo = new THREE.SphereGeometry(0.03, 8, 6);
  headGeo.scale(1, 4.2, 1);
  headGeo.translate(0, 0.11, 0);
  const cobGeo = new THREE.SphereGeometry(0.045, 10, 8);
  cobGeo.scale(1, 3.4, 1);
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.1, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  // Bark: grey-brown with long cracks running up it.
  const barkTex = canvasTex(64, 256, (c, w, h) => {
    const q = rng(4411);
    c.fillStyle = '#8a7462';
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 60; k++) {
      const v = 70 + Math.floor(q() * 90);
      c.fillStyle = `rgba(${v}, ${v * 0.85 | 0}, ${v * 0.7 | 0}, 0.55)`;
      c.fillRect(q() * w, q() * h, 1 + q() * 4, 20 + q() * 90);
    }
    c.fillStyle = 'rgba(30, 22, 16, 0.7)';
    for (let k = 0; k < 14; k++) c.fillRect(q() * w, q() * h, 1, 30 + q() * 120);
  }, { repeat: [1, 2] });
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#b0a090', roughness: 0.95 });
  const stakeMat = new THREE.MeshStandardMaterial({ color: '#c8b07a', roughness: 0.7 });
  const peaFlowerMat = new THREE.MeshStandardMaterial({ color: '#f4e8f4', roughness: 0.6 });
  // A tapered piece of branch, base at the origin, one long.
  const limbGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  limbGeo.translate(0, 0.5, 0);
  // A leafy sprig: a twig with a few dozen small leaves round it, drawn on a card with see-through
  // gaps between the leaves. White, so each crop tints it its own green.
  const sprigTex = canvasTex(256, 256, (c, w, h) => {
    const q = rng(9127);
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(90, 70, 50, 1)';
    c.lineWidth = 3;
    const twigs = [];
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (q() - 0.5) * 2.2;
      const len = 70 + q() * 50;
      const ex = w / 2 + Math.cos(a) * len;
      const ey = h * 0.85 + Math.sin(a) * len;
      c.beginPath(); c.moveTo(w / 2, h * 0.85); c.lineTo(ex, ey); c.stroke();
      twigs.push([w / 2, h * 0.85, ex, ey]);
    }
    for (let k = 0; k < 70; k++) {
      const [ax, ay, bx, by] = twigs[k % twigs.length];
      const t = 0.25 + q() * 0.85;
      const x = ax + (bx - ax) * t + (q() - 0.5) * 30;
      const y = ay + (by - ay) * t + (q() - 0.5) * 30;
      if (x < 14 || x > w - 14 || y < 14 || y > h - 14) continue;
      const v = 150 + Math.floor(q() * 105);
      c.save();
      c.translate(x, y);
      c.rotate(q() * Math.PI * 2);
      const L = 11 + q() * 9;
      const g2 = c.createLinearGradient(-L, 0, L, 0);
      g2.addColorStop(0, `rgb(${v * 0.75 | 0}, ${v * 0.8 | 0}, ${v * 0.75 | 0})`);
      g2.addColorStop(1, `rgb(${v}, ${v}, ${v})`);
      c.fillStyle = g2;
      c.beginPath(); c.ellipse(0, 0, L, L * 0.42, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = `rgba(${v * 0.6 | 0}, ${v * 0.65 | 0}, ${v * 0.55 | 0}, 0.8)`;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(-L * 0.9, 0); c.lineTo(L * 0.9, 0); c.stroke();
      c.restore();
    }
  });
  const sprigGeo = new THREE.PlaneGeometry(1, 1);
  const treeLeafMats = {};
  const treeLeafMat = (id, deep) => {
    const key = id + (deep ? ':deep' : '');
    if (!treeLeafMats[key]) {
      const col = new THREE.Color(CROPS[id].leaf);
      if (deep) col.multiplyScalar(0.55);
      treeLeafMats[key] = new THREE.MeshStandardMaterial({ map: sprigTex, color: col, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
    }
    return treeLeafMats[key];
  };
  // A fern frond: a midrib with leaflets getting shorter towards the tip, drawn white like the sprig.
  const frondTex = canvasTex(128, 256, (c, w, h) => {
    const q = rng(5521);
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgb(170, 175, 160)';
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 6); c.stroke();
    for (let k = 0; k < 26; k++) {
      const t = k / 26;
      const y = h * 0.97 - t * h * 0.93;
      const L = (w / 2 - 4) * Math.sin((0.24 + 0.72 * t) * Math.PI) ** 0.7;
      for (const side of [-1, 1]) {
        const v = 185 + Math.floor(q() * 70);
        c.fillStyle = `rgb(${v}, ${v}, ${v * 0.94 | 0})`;
        c.save();
        c.translate(w / 2, y);
        c.rotate(side * -0.35);
        c.beginPath(); c.ellipse(side * L * 0.5, 0, Math.max(2, L * 0.5), 5.2, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  });
  // An arching strip for the frond to sit on: up, over and down again.
  const frondGeo = new THREE.PlaneGeometry(1, 1, 2, PHONE ? 5 : 8);
  frondGeo.translate(0, 0.5, 0);
  {
    const p = frondGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setZ(i, y * y * 0.75 + Math.abs(p.getX(i)) * -0.12);
      p.setY(i, y - y * y * 0.42);
    }
    frondGeo.computeVertexNormals();
  }
  const capGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  capGeo.scale(1, 0.72, 1);
  const discGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
  discGeo.scale(1, 0.35, 1);
  const frondMats = {};
  const frondMat = (id) => frondMats[id] || (frondMats[id] = new THREE.MeshStandardMaterial({ map: frondTex, color: new THREE.Color(CROPS[id].leaf).lerp(new THREE.Color('#ffffff'), 0.1), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 }));

  // ---- One set of materials for all the later crops ----
  // The 58 crops in crops-more.js have no photos of their own, so every one with the same plant shape
  // is drawn together in white, and each plant tints its own copy (an instance colour). A paddock of
  // forty different crops then costs a phone about as many draws as a paddock of eight.
  const tinted = (o) => {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff' }, o));
    if (o.emissive) {
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n  totalEmissiveRadiance *= mix(vec3(1.0), vColor.rgb, 0.85);\n#endif'); };
      m.customProgramCacheKey = () => 'glowstead-tinted';
    }
    return m;
  };
  const sharedMats = {};
  const roleOf = new Map(); // material -> which of a crop's colours tints it
  function sharedFor(shape) {
    if (sharedMats[shape]) return sharedMats[shape];
    const leafy = (map, more = {}) => tinted({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, ...more });
    const M = {
      leaf: leafy(T.leaf, { bumpMap: T.leafBump, bumpScale: 1.2 }),
      stalk: tinted({ roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 }),
      fruit: tinted({ roughness: shape === 'lantern' ? 0.5 : 0.4, emissive: '#ffffff', emissiveIntensity: 0, map: shape === 'lantern' ? gourdTex : null, side: PETALS.has(shape) ? THREE.DoubleSide : THREE.FrontSide }),
    };
    if (shape === 'tree') { M.sprig = leafy(sprigTex); M.sprigDeep = leafy(sprigTex); }
    if (shape === 'fern') M.frond = leafy(frondTex, { alphaTest: 0.4 });
    M.stem = M.stalk;
    roleOf.set(M.leaf, 'leaf').set(M.stalk, 'stalk').set(M.fruit, 'fruit');
    if (M.sprig) roleOf.set(M.sprig, 'leaf').set(M.sprigDeep, 'deep');
    if (M.frond) roleOf.set(M.frond, 'leaf');
    sharedMats[shape] = M;
    return M;
  }
  const tints = {};
  function tintOf(id, role) {
    const key = `${id}:${role}`;
    if (tints[key]) return tints[key];
    const c = CROPS[id];
    const col = new THREE.Color(role === 'fruit' ? c.fruit : c.leaf);
    if (role === 'leaf') col.lerp(new THREE.Color('#ffffff'), 0.1);
    if (role === 'stalk') col.multiplyScalar(0.8);
    if (role === 'deep') col.multiplyScalar(0.55);
    return (tints[key] = col);
  }
  const isShared = (id) => id in MORE_CROPS;
  // What a tree carries: long pods, round fruit or little bunches of berries.
  const hangOf = (id) => CROPS[id].hang || (id === 'rattlebean' ? 'pods' : 'berries');
  const formOf = (id) => CROPS[id].form || '';
  const lookKey = (id) => (isShared(id) ? `~${shapeOf(id)}${shapeOf(id) === 'tree' ? hangOf(id) : formOf(id)}` : id);

  // How many plants stand on one tile or in one bed: a single tree, or a little row of anything else.
  // Trees and the climbing peas stand one to a tile (two to a bed), the rest in little rows.
  const isTree = (id) => shapeOf(id) === 'tree' || shapeOf(id) === 'vine';

  // Every leaf, bud and flower is its own small mesh while a plant is built; merging them by
  // material afterwards turns a few hundred draws per bed into a handful.
  const shared = new Set();
  function buildPlant(id, f, seed, together = false) {
    const g = buildPlantParts(id, f, seed, together);
    bakeGroup(g);
    // Drawn together, each plant is stretched as it's placed instead (syncFields).
    if (!together) g.scale.set(CROPS[id].wide || 1, CROPS[id].tall || 1, CROPS[id].wide || 1);
    return g;
  }
  function freePlants(group) {
    if (!shared.size) [leafGeo, broadLeafGeo, photoLeafGeo, photoBroadGeo, cardGeo, cupGeo, flowerGeo, bulbGeo, budGeo, stalkGeo, gourdGeo, stemGeo, headGeo, cobGeo, trunkGeo, limbGeo, sprigGeo, frondGeo, capGeo, discGeo, taperGeo, ...Object.values(gourdForms)].forEach((x) => shared.add(x));
    group.traverse((o) => { if (o.isMesh && !shared.has(o.geometry)) o.geometry.dispose(); });
  }
  function buildPlantParts(id, f, seed, together) {
    const r = rng(seed);
    const g = new THREE.Group();
    const M = together ? sharedFor(shapeOf(id)) : cropMats[id];
    const cropId = id;
    id = shapeOf(id);
    const leaf = (geo, len, wid, yaw, tilt, y = 0) => {
      // With the photo leaves loaded, swap in the untapered blade and the leaf's own proportions.
      if (M.photo) { geo = geo === broadLeafGeo ? photoBroadGeo : photoLeafGeo; wid = len * M.aspect; }
      const l = new THREE.Mesh(geo, M.leaf);
      l.scale.set(wid, len, len);
      l.position.y = y;
      l.rotation.set(0, yaw, 0);
      l.rotateX(tilt);
      l.castShadow = false;
      g.add(l);
      return l;
    };
    if (f < 0.12 && P.seedling) {
      // A seedling: two crossed cards of Will's seedling photo.
      for (let k = 0; k < 2; k++) {
        const c = new THREE.Mesh(cardGeo, P.seedling);
        c.scale.set(0.1, 0.14, 1);
        c.rotation.y = k * Math.PI / 2 + r() * 0.3;
        g.add(c);
      }
      return g;
    }
    if (f < 0.12) {
      // A seedling: two little leaves.
      leaf(leafGeo, 0.07, 0.05, 0, -0.7);
      leaf(leafGeo, 0.07, 0.05, Math.PI, -0.7);
      return g;
    }
    const s = 0.35 + 0.65 * Math.min(1, f * 1.15);
    const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.castShadow = false;
      g.add(o);
      return o;
    };
    // A branch or stake from point a along direction d, len long, tapering from r0 to r1.
    const limb = (a, d, len, r0, r1, mat = barkMat) => {
      const geo = r1 === r0 ? limbGeo : new THREE.CylinderGeometry(r1, r0, 1, 6, 1, true).translate(0, 0.5, 0);
      const o = new THREE.Mesh(geo, mat);
      if (geo === limbGeo) o.scale.set(r0, len, r0); else o.scale.set(1, len, 1);
      o.position.copy(a);
      o.quaternion.setFromUnitVectors(UP, d);
      o.castShadow = false;
      g.add(o);
      return o;
    };
    if (id === 'grain') {
      // Tall, thin wheat: a clump of stalks up to about a metre, each with a long seed head that
      // ripens gold, and narrow blades low down. A tile of it, or a paddock, reads as a wheat field.
      const n = 9 + Math.floor(f * 5);
      const H = 1.35 * s;
      for (let k = 0; k < n; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 0.16;
        const h = H * (0.82 + r() * 0.3);
        const lean = (r() - 0.5) * 0.18;
        const st = part(stalkGeo, M.stalk, Math.cos(a) * d, 0, Math.sin(a) * d, 0.8, h, 0.8);
        st.rotation.set(lean, a, lean * 0.6);
        if (f > 0.35) {
          const hd = part(headGeo, M.fruit, 0, 0, 0, 1, 0.6 + f * 0.5, 1);
          hd.position.copy(st.position).add(new THREE.Vector3(0, h, 0).applyEuler(st.rotation));
          hd.rotation.set(lean * 2 + 0.15, a, lean);
        }
        if (k % 2 === 0) {
          const bl = new THREE.Mesh(leafGeo, M.leaf);
          bl.scale.set(0.035, 0.45 * s, 0.45 * s);
          bl.position.set(Math.cos(a) * d, h * 0.25, Math.sin(a) * d);
          bl.rotation.set(0, a + 1.3, 0);
          bl.rotateX(-0.6 - r() * 0.4);
          g.add(bl);
        }
      }
      return g;
    }
    if (id === 'corn') {
      // A tall corn plant, taller than the farmer when grown: a thick stalk, long arching leaves
      // all the way up, a tassel on top and two cobs in their husks that glow at night.
      const H = 2.4 * s;
      part(stalkGeo, M.stalk, 0, 0, 0, 3.2, H, 3.2);
      const nl = 6 + Math.floor(f * 4);
      for (let k = 0; k < nl; k++) {
        const y = H * (0.12 + 0.8 * (k / nl));
        const yaw = k * 2.4 + r() * 0.5;
        const l = new THREE.Mesh(leafGeo, M.leaf);
        l.scale.set(0.09 * s, 0.7 * s * (1.1 - k / nl * 0.5), 0.7 * s);
        l.position.y = y;
        l.rotation.set(0, yaw, 0);
        l.rotateX(-0.95 - r() * 0.3);
        g.add(l);
      }
      if (f > 0.5) for (let k = 0; k < 7; k++) {
        const ts = part(stalkGeo, M.fruit, 0, H, 0, 0.5, 0.22 * s, 0.5);
        ts.rotation.set(0.35 + r() * 0.4, k * 0.9, 0);
      }
      if (f > 0.4) for (const [y, yaw] of [[0.45, 0.4], [0.58, 3.4]]) {
        const cob = part(cobGeo, M.fruit, Math.cos(yaw) * 0.07, H * y, Math.sin(yaw) * 0.07, 0.6 + f * 0.5, 0.6 + f * 0.5, 0.6 + f * 0.5);
        cob.rotation.set(0, -yaw, 0.45);
        const husk = new THREE.Mesh(leafGeo, M.leaf);
        husk.scale.set(0.08, 0.22, 0.22);
        husk.position.copy(cob.position).add(new THREE.Vector3(0, -0.12, 0));
        husk.rotation.set(0, yaw, 0);
        husk.rotateX(-0.25);
        g.add(husk);
      }
      return g;
    }
    if (id === 'tree') {
      // A small orchard tree, four metres or so when grown (Will, Dec 12: less cartoony). A trunk
      // that bends a little as it goes up, five or six limbs forking into twigs, and the leaves as
      // clumps of leafy sprigs at the ends of the twigs, the way a real tree's crown is made,
      // with darker sprigs deeper in for shade. Rattle Beans hang their pods underneath;
      // Saltbush carries little berries among the leaves.
      const H = 4.4 * s;
      const base = 0.075 + 0.05 * f;
      // The trunk: three pieces, each leaning a little more than the last.
      let at = new THREE.Vector3(0, 0, 0);
      let dir = new THREE.Vector3((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize();
      const trunkTop = H * 0.44;
      for (let k = 0; k < 3; k++) {
        const len = trunkTop / 3 / dir.y;
        const rad = base * (1 - k * 0.22);
        limb(at, dir, len, rad, rad * 0.8);
        at = at.clone().addScaledVector(dir, len * 0.97);
        dir = dir.clone().add(new THREE.Vector3((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2)).normalize();
      }
      const tips = [];
      const nb = 5 + (r() < 0.5 ? 1 : 0);
      const a0 = r() * Math.PI * 2;
      for (let k = 0; k <= nb; k++) {
        // The last one carries on up as the leader.
        const lead = k === nb;
        const a = a0 + (k / nb) * Math.PI * 2 + (r() - 0.5) * 0.6;
        const up = lead ? 1.6 + r() : 0.55 + r() * 0.5;
        const from = lead ? at.clone() : at.clone().addScaledVector(dir, -H * (0.02 + r() * 0.1));
        const d = lead ? dir.clone().add(new THREE.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3)).normalize() : new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize();
        const len = H * (lead ? 0.28 : 0.3 + r() * 0.1);
        const rad = base * (lead ? 0.6 : 0.5);
        limb(from, d, len, rad, rad * 0.45);
        const end = from.clone().addScaledVector(d, len);
        tips.push([end, 1]);
        // Two twigs off each limb, from partway along.
        for (let j = 0; j < 2; j++) {
          const t = 0.45 + r() * 0.35;
          const p = from.clone().addScaledVector(d, len * t);
          const side = a + (j ? 0.9 : -0.9) + (r() - 0.5) * 0.4;
          const td = new THREE.Vector3(Math.cos(side) * 0.8, 0.45 + r() * 0.5, Math.sin(side) * 0.8).add(d).normalize();
          const tl = H * (0.12 + r() * 0.08);
          limb(p, td, tl, rad * 0.4, rad * 0.18);
          tips.push([p.clone().addScaledVector(td, tl), 0.75]);
        }
      }
      // Leafy sprigs round each twig's end, the outer ones in the light, inner ones in shade.
      const lm = M.sprig || treeLeafMat(cropId, false);
      const dm = M.sprigDeep || treeLeafMat(cropId, true);
      const crownMid = new THREE.Vector3(0, H * 0.66, 0);
      for (const [tip, k] of tips) {
        const cr = H * 0.13 * k;
        const out = tip.clone().sub(crownMid).setY(0).normalize();
        for (let q = 0; q < 7; q++) {
          const c = part(sprigGeo, q < 5 ? lm : dm, 0, 0, 0);
          const sc = H * (0.2 + r() * 0.08) * (0.7 + 0.3 * k);
          c.scale.set(sc, sc, sc);
          const v = new THREE.Vector3(r() - 0.5, (r() - 0.35) * 0.8, r() - 0.5).normalize().multiplyScalar(cr * (q < 5 ? 0.6 + r() * 0.4 : 0.2));
          if (q >= 5) v.addScaledVector(out, -cr * 0.4);
          c.position.copy(tip).add(v);
          c.rotation.set((r() - 0.5) * 1.4, r() * Math.PI * 2, (r() - 0.5) * 1.4);
        }
      }
      if (f > 0.45) {
        const pods = hangOf(cropId) === 'pods';
        const round = hangOf(cropId) === 'round';
        for (const [tip, k] of tips) {
          const n = pods ? (k === 1 ? 3 : 1) : (k === 1 ? 4 : 2);
          for (let q = 0; q < n; q++) {
            const v = new THREE.Vector3(r() - 0.5, -0.4 - r() * 0.4, r() - 0.5).normalize().multiplyScalar(H * 0.1 * k);
            const pp = tip.clone().add(v);
            if (pods) {
              // Long bean pods hanging straight down on short stalks.
              const pd = part(headGeo, M.fruit, pp.x, pp.y, pp.z, 0.6, -1.4 - r() * 0.5, 0.45);
              pd.rotation.set((r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3);
            } else if (round) {
              // Round fruit, a couple to a twig.
              if (q < 2) part(bulbGeo, M.fruit, pp.x, pp.y, pp.z, 1.1, 1.25, 1.1);
            } else {
              // A little bunch of berries.
              for (let b = 0; b < 4; b++) part(budGeo, M.fruit, pp.x + (r() - 0.5) * 0.06, pp.y + (r() - 0.5) * 0.05, pp.z + (r() - 0.5) * 0.06, 1.5, 1.5, 1.5);
            }
          }
        }
      }
      return g;
    }
    if (id === 'vine') {
      // A tall climbing pea (Will, Dec 12: more tall crops): a teepee of three bamboo stakes about
      // two metres high, tied at the top, with a vine winding up each one, pairs of round leaves,
      // curling tendrils, flowers and then pods hanging off it.
      const H = 2.1 * s;
      const fat = formOf(cropId) === 'fat' ? 1.9 : 1;
      const top = new THREE.Vector3((r() - 0.5) * 0.04, H, (r() - 0.5) * 0.04);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + r() * 0.3;
        const b0 = new THREE.Vector3(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
        const sd = top.clone().add(new THREE.Vector3(0, 0.12, 0)).sub(b0);
        const slen = sd.length();
        limb(b0, sd.normalize(), slen + 0.12, 0.011, 0.008, stakeMat);
        // The vine winds up the stake, reaching higher as the plant grows.
        const reach = 0.25 + 0.72 * Math.min(1, f * 1.1);
        const n = Math.max(3, Math.floor(18 * reach));
        let prev = b0.clone();
        for (let q = 1; q <= n; q++) {
          const t = (q / n) * reach;
          const tw = q * 1.9 + k;
          const p = b0.clone().lerp(top, t).add(new THREE.Vector3(Math.cos(tw) * 0.035, 0, Math.sin(tw) * 0.035));
          const seg = p.clone().sub(prev);
          limb(prev, seg.clone().normalize(), seg.length() * 1.05, 0.006, 0.005, M.stalk);
          prev = p;
          // A pair of leaves at every other joint, a tendril between.
          if (q % 2 === 0) for (const sgn of [-1, 1]) {
            const l = new THREE.Mesh(broadLeafGeo, M.leaf);
            const ls = (0.11 + r() * 0.04) * (0.6 + 0.4 * s);
            l.scale.set(ls * 0.8, ls, ls);
            l.position.copy(p);
            l.rotation.set(0, a + Math.PI / 2 * sgn + (r() - 0.5) * 0.8, 0);
            l.rotateX(-0.7 - r() * 0.5);
            g.add(l);
          } else if (f > 0.3) {
            const td = part(stalkGeo, M.stalk, p.x, p.y, p.z, 0.4, 0.09, 0.4);
            td.rotation.set(0.9 + r() * 0.6, r() * 6, 0);
          }
          if (f > 0.4 && f <= 0.8 && q % 3 === 1 && t > 0.3) part(budGeo, peaFlowerMat, p.x + Math.cos(a) * 0.04, p.y, p.z + Math.sin(a) * 0.04, 1.6, 1.3, 1.6);
          if (f > 0.6 && q % 3 === 0 && t > 0.2) {
            const pd = part(headGeo, M.fruit, p.x + Math.cos(tw) * 0.06, p.y - 0.03, p.z + Math.sin(tw) * 0.06, 0.75 * fat, -0.9 * (fat > 1 ? 1.15 : 1), 0.45 * fat);
            pd.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4);
          }
        }
      }
      // The twine round the top.
      part(stalkGeo, stakeMat, top.x, top.y + 0.02, top.z, 6, 0.05, 6);
      return g;
    }
    if (id === 'mushroom') {
      // A clump of mushrooms, the oldest tallest, each with a domed cap that glows from underneath.
      const n = 4 + Math.floor(f * 3);
      for (let k = 0; k < n; k++) {
        const a = k * 2.4 + r() * 0.6;
        const d = k ? 0.09 + r() * 0.1 : 0;
        const h = (k ? 0.16 + r() * 0.2 : 0.46) * s;
        const w = (k ? 0.055 + r() * 0.05 : 0.15) * s;
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        const st = part(limbGeo, M.stalk, x, 0, z, w * 0.24, h, w * 0.24);
        st.rotation.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25);
        const cap = part(capGeo, M.fruit, 0, 0, 0, w, w * (f > 0.6 ? 0.9 : 1.3), w);
        cap.position.copy(st.position).add(new THREE.Vector3(0, h * 0.97, 0).applyEuler(st.rotation));
        cap.rotation.copy(st.rotation);
      }
      for (let k = 0; k < 6; k++) leaf(leafGeo, 0.16 * s, 0.05 * s, k + r(), -0.7 - r() * 0.5);
      return g;
    }
    if (id === 'cabbage') {
      // Three rings of broad cupped leaves, flat on the outside and standing round a glowing heart.
      const rings = [[6, 0.34, 0.32, -1.15], [6, 0.29, 0.26, -0.75], [4, 0.22, 0.2, -0.38]];
      rings.forEach(([n, len, wid, tilt], q) => {
        for (let k = 0; k < n; k++) leaf(broadLeafGeo, len * s * (0.9 + r() * 0.25), wid * s, (k / n) * Math.PI * 2 + q * 0.5 + r() * 0.25, tilt - r() * 0.12, 0.02 + q * 0.02);
      });
      if (f > 0.35) part(bulbGeo, M.fruit, 0, 0.1 * s, 0, (0.6 + f * 0.6), (0.7 + f * 0.7), (0.6 + f * 0.6));
      return g;
    }
    if (id === 'lily') {
      // Round pads low over the soil and tall open flowers with pointed petals.
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4;
        const d = 0.1 + r() * 0.12;
        const w = (0.11 + r() * 0.05) * s;
        const pad = part(discGeo, M.leaf, Math.cos(a) * d, 0.04 + r() * 0.05, Math.sin(a) * d, w, w * 0.12, w);
        pad.rotation.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3);
      }
      if (f > 0.3) for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + r();
        const h = (0.34 + r() * 0.2) * s;
        const x = Math.cos(a) * 0.1;
        const z = Math.sin(a) * 0.1;
        part(stalkGeo, M.stalk, x, 0, z, 1, h, 1);
        const open = Math.min(1, f * 1.1);
        for (let q = 0; q < 7; q++) {
          const pt = new THREE.Mesh(leafGeo, M.fruit);
          pt.scale.set(0.06 * s, 0.15 * s, 0.15 * s);
          pt.position.set(x, h, z);
          pt.rotation.set(0, (q / 7) * Math.PI * 2, 0);
          pt.rotateX(0.25 + open * (q % 2 ? 0.75 : 0.45));
          g.add(pt);
        }
        part(budGeo, M.fruit, x, h + 0.03, z, 1.4, 1.4, 1.4);
      }
      return g;
    }
    if (id === 'fern') {
      // Arching fronds from one crown, with glowing beads along the undersides once it's grown.
      const n = 8 + Math.floor(f * 4);
      const fm = M.frond || frondMat(cropId);
      for (let k = 0; k < n; k++) {
        const yaw = (k / n) * Math.PI * 2 + r() * 0.4;
        const len = (0.48 + r() * 0.18) * s;
        const fr = new THREE.Mesh(frondGeo, fm);
        fr.scale.set(0.2 * s, len, len);
        fr.rotation.set(0, yaw, 0);
        const lean = 0.12 + (k % 3) * 0.16;
        fr.rotateX(lean);
        g.add(fr);
        if (f > 0.45) for (const t of [0.45, 0.7, 0.92]) {
          const b = part(budGeo, M.fruit, 0, 0, 0, 0.8, 0.8, 0.8);
          b.position.set(0, (t - t * t * 0.42) * len, t * t * 0.75 * len).applyAxisAngle(new THREE.Vector3(1, 0, 0), lean).applyAxisAngle(UP, yaw);
        }
      }
      // A curled new frond standing in the middle.
      part(stalkGeo, M.stalk, 0, 0, 0, 1, 0.3 * s, 1);
      part(budGeo, M.fruit, 0, 0.3 * s, 0, 1.5, 1.5, 1.5);
      return g;
    }
    if (id === 'flower') {
      // A tall stem with leaves up it and one big open flower on top, tipped towards the light.
      const H = 1.15 * s;
      const tip = new THREE.Vector3((r() - 0.5) * 0.08, 1, 0.06).normalize();
      limb(new THREE.Vector3(), tip, H, 0.02, 0.02, M.stalk);
      for (let k = 0; k < 6; k++) leaf(broadLeafGeo, (0.3 - k * 0.025) * s, 0.2 * s, k * 2.4 + r() * 0.4, -0.85 - r() * 0.3, H * (0.08 + k * 0.13));
      const top = tip.clone().multiplyScalar(H);
      const head = new THREE.Group();
      head.position.copy(top);
      head.rotation.set(0.75, 0, 0);
      const w = (0.05 + 0.08 * Math.max(0, f - 0.2)) * (formOf(cropId) === 'sun' ? 1.9 : 1.35);
      const disc = new THREE.Mesh(discGeo, M.fruit);
      disc.scale.setScalar(w);
      head.add(disc);
      if (f > 0.35) for (let q = 0; q < 12; q++) {
        const pt = new THREE.Mesh(leafGeo, q % 2 || formOf(cropId) === 'sun' ? M.fruit : M.leaf);
        pt.scale.set((q % 2 ? 0.13 : 0.09) * s, w * (q % 2 ? 1.5 : 1.2) + 0.03, 0.1);
        pt.position.set(Math.sin((q / 12) * Math.PI * 2) * w * 0.8, 0, Math.cos((q / 12) * Math.PI * 2) * w * 0.8);
        pt.rotation.set(0, (q / 12) * Math.PI * 2, 0);
        pt.rotateX(q % 2 ? 1.25 : 1.5);
        head.add(pt);
      }
      g.add(head);
      return g;
    }
    if (id === 'sparkbeet') {
      // A rosette of upright leaves on magenta stalks, and the glowing crown at the soil.
      const n = 6 + Math.floor(f * 4);
      for (let k = 0; k < n; k++) {
        const yaw = (k / n) * Math.PI * 2 + r() * 0.4;
        const tilt = -0.45 - r() * 0.4;
        const st = new THREE.Mesh(stalkGeo, M.stalk);
        st.scale.set(1, 0.12 * s, 1);
        st.rotation.set(0, yaw, 0);
        st.rotateX(tilt);
        g.add(st);
        const l = leaf(leafGeo, 0.34 * s * (0.8 + r() * 0.4), 0.24 * s, yaw, tilt - 0.1, 0);
        l.translateY(0.1 * s);
      }
      if (f > 0.45) {
        const b = new THREE.Mesh(formOf(cropId) === 'taper' ? taperGeo : bulbGeo, M.fruit);
        b.scale.setScalar(0.5 + f * 0.7);
        b.position.y = formOf(cropId) === 'taper' ? 0.07 : 0.015;
        b.castShadow = false;
        g.add(b);
      }
    } else if (id === 'duskspud') {
      // A bushy mound of leaves with tiny golden flowers.
      const n = 14 + Math.floor(f * 14);
      for (let k = 0; k < n; k++) {
        const yaw = r() * Math.PI * 2;
        const h = r() * 0.18 * s;
        leaf(leafGeo, 0.22 * s * (0.7 + r() * 0.5), 0.15 * s, yaw, -0.6 - r() * 0.7, h);
      }
      if (f > 0.4 && P.potatoFlower) {
        // A few sprays of white potato flowers standing above the bush.
        for (let k = 0; k < 3; k++) {
          const c = new THREE.Mesh(cardGeo, P.potatoFlower);
          const a = r() * Math.PI * 2, rr = r() * 0.1 * s;
          c.scale.set(0.13 * s, 0.17 * s, 1);
          c.position.set(Math.cos(a) * rr, 0.2 * s, Math.sin(a) * rr);
          c.rotation.y = r() * Math.PI;
          g.add(c);
        }
      }
      if (f > 0.4) {
        const nb = 8 + Math.floor(f * 14);
        for (let k = 0; k < nb; k++) {
          const b = new THREE.Mesh(budGeo, M.fruit);
          const a = r() * Math.PI * 2;
          const rr = 0.04 + r() * 0.12 * s;
          b.position.set(Math.cos(a) * rr * 0.95, 0.16 * s + r() * 0.14 * s, Math.sin(a) * rr * 0.95);
          b.scale.setScalar(0.7 + r() * 0.6);
          g.add(b);
        }
      }
    } else {
      // Big broad leaves low on the ground, a curling vine and the gourd.
      const nl = 5 + Math.floor(f * 4);
      for (let k = 0; k < nl; k++) leaf(broadLeafGeo, 0.36 * s * (0.8 + r() * 0.4), 0.34 * s, (k / nl) * Math.PI * 2 + r() * 0.5, -1.32 - r() * 0.18, 0.015 + (k % 2) * 0.012);
      // Trumpet flowers while it's setting fruit, and curly tendrils reaching over the soil.
      if (f > 0.18 && f < 0.75) {
        for (let k = 0; k < 3; k++) {
          const fl = P.gourdFlower ? new THREE.Mesh(cupGeo, P.gourdFlower) : new THREE.Mesh(flowerGeo, flowerMat);
          if (P.gourdFlower) fl.scale.setScalar(0.11);
          const a = r() * Math.PI * 2, rr = 0.12 + r() * 0.15 * s;
          fl.position.set(Math.cos(a) * rr, 0.08 + r() * 0.06, Math.sin(a) * rr);
          fl.rotation.set((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6);
          g.add(fl);
        }
      }
      for (let k = 0; k < 2; k++) {
        const a = r() * Math.PI * 2, R0 = 0.2 * s;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12, sp = t * Math.PI * 5, rad = 0.025 * t;
          pts.push(new THREE.Vector3(Math.cos(a) * (0.26 + R0 * t) + Math.cos(sp) * rad, 0.03 + Math.sin(t * Math.PI) * 0.05 + Math.sin(sp) * rad, Math.sin(a) * (0.26 + R0 * t)));
        }
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.003, 3), M.stalk));
      }
      if (P.tendril && f > 0.2) {
        // Photo tendrils with glowing nodes, curling up off the vine.
        for (let k = 0; k < 2; k++) {
          const c = new THREE.Mesh(cardGeo, P.tendril);
          const a = r() * Math.PI * 2, rr = 0.22 + r() * 0.12 * s;
          c.scale.set(0.07 * s, 0.14 * s, 1);
          c.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
          c.rotation.set((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.6);
          g.add(c);
        }
      }
      if (f > 0.3) {
        const gd = new THREE.Mesh(gourdForms[formOf(cropId)] || gourdGeo, M.fruit);
        const gs = Math.min(1, (f - 0.25) * 1.4) * 1.35;
        gd.scale.setScalar(gs);
        gd.position.set(0.05, 0.16 * gs, 0);
        gd.rotation.z = (0.2 + r() * 0.15) * (formOf(cropId) === 'bottle' ? 0.35 : 1);
        gd.castShadow = true;
        g.add(gd);
        const stem = new THREE.Mesh(stemGeo, M.stem);
        const up = { bottle: 0.6, melon: 0.37 }[formOf(cropId)] || 0.3;
        stem.position.set(0.05, up * gs, 0);
        stem.rotation.z = -0.4;
        g.add(stem);
        const vine = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, up * gs, 0), new THREE.Vector3(-0.1, (up + 0.05) * gs, 0.05), new THREE.Vector3(-0.2, 0.15, -0.05), new THREE.Vector3(-0.3, 0.03, 0.08)]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(vine, 10, 0.008, 4), M.stalk));
      }
    }
    return g;
  }

  let M_LANTERN_GLOW = false;
  // Blue glowing mushrooms in the shade along the edges of the beds, and fallen gum leaves with
  // lime veins on the paddock: one draw call each, glowing softly at night.
  function scatterGround(mu, muG, gl, glG) {
    const r = rng(808);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    const cross = (w, h) => {
      const a = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.005, 0);
      const b = a.clone().rotateY(Math.PI / 2);
      const pa = a.attributes.position.array, pb = b.attributes.position.array;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([...a.attributes.uv.array, ...b.attributes.uv.array], 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pa.length + pb.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      geo.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + pa.length / 3)]);
      return geo;
    };
    const place = (geo, mat, n, at) => {
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      for (let i = 0; i < n; i++) { at(i, v, e, s3); m4.compose(v, q.setFromEuler(e), s3); mesh.setMatrixAt(i, m4); }
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData.keep = true;
      scene.add(mesh);
    };
    const muMat = glowCard(mu, muG, 0.12, 2.4);
    place(cross(0.22, 0.22), muMat, beds.length * 2, (i, p, rot, sc) => {
      const bg = beds[i >> 1].g;
      const side = r() < 0.5 ? -1 : 1;
      const along = (r() - 0.5) * BED_W * 0.9;
      const lx = r() < 0.5 ? along : side * (BED_W / 2 + 0.07);
      const lz = lx === along ? side * (BED_D / 2 + 0.07) : (r() - 0.5) * BED_D * 0.8;
      p.set(bg.position.x + lx, 0, bg.position.z + lz);
      p.y = heightAt(p.x, p.z) - 0.01;
      rot.set(0, r() * 6, 0);
      sc.setScalar(0.7 + r() * 0.7);
    });
    if (gl) {
      const glMat = glowCard(gl, glG, 0.02, 0.9);
      glMat.polygonOffset = true;
      glMat.polygonOffsetFactor = -2; // lying flat on the dirt: keep them from flickering into it
      const flat = new THREE.PlaneGeometry(0.06, 0.12).rotateX(-Math.PI / 2);
      place(flat, glMat, 70, (i, p, rot, sc) => {
        const a = r() * Math.PI * 2, rr = Math.sqrt(r());
        p.set(1.5 + Math.cos(a) * 11 * rr, 0, -0.2 + Math.sin(a) * 6.5 * rr);
        p.y = heightAt(p.x, p.z) + 0.02;
        rot.set((r() - 0.5) * 0.2, r() * 6, (r() - 0.5) * 0.2);
        sc.setScalar(0.8 + r() * 0.6);
      });
    }
  }

  // Load the photos, then rebuild every bed's plants with them.
  (async () => {
    const G = (n, o = {}) => photo(`art/tex/${n}-glow.jpg`, o);
    const [lbG, fpG, fgG, gsG, td, tdG, mu, muG, gl, glG] = await Promise.all([
      G('leaf-beet'), G('flower-potato'), G('flower-gourd'), G('gourd-skin', { repeat: [2, 1] }),
      photo('art/tex/tendril.png'), G('tendril'), photo('art/tex/mushrooms.png'), G('mushrooms'),
      photo('art/tex/gum-leaf.png'), G('gum-leaf'),
    ]);
    const [lb, lp, lg, fp, fg, sd, bs, bst, gs, gst, soil, soilB] = await Promise.all([
      photo('art/tex/leaf-beet.png'), photo('art/tex/leaf-potato.png'), photo('art/tex/leaf-gourd.png'),
      photo('art/tex/flower-potato.png'), photo('art/tex/flower-gourd.png'), photo('art/tex/seedling.png'),
      photo('art/tex/beet-skin.jpg'), photo('art/tex/beet-stalk.jpg', { repeat: [1, 1] }),
      photo('art/tex/gourd-skin.jpg', { repeat: [2, 1] }), photo('art/tex/gourd-stem.jpg'),
      photo('art/tex/bed-soil.jpg', { repeat: [3.5, 2.5] }), photo('art/tex/bed-soil-bump.jpg', { colour: false, repeat: [3.5, 2.5], small: false }),
    ]);
    const leafPhoto = (id, tex, aspect, tint = '#ffffff') => {
      if (!tex) return;
      const M = cropMats[id];
      M.leaf.map = tex;
      M.leaf.bumpMap = null;
      M.leaf.color.set(tint);
      M.leaf.roughness = 0.6;
      M.leaf.needsUpdate = true;
      M.photo = true;
      M.aspect = aspect;
    };
    leafPhoto('sparkbeet', lb, 0.5);
    leafPhoto('duskspud', lp, 0.75);
    leafPhoto('lantern', lg, 1.0, '#a9b89f'); // the pumpkin leaf's silver patches read too pale in full sun
    // The glow pack: veins, petal edges and throats that shine after dark.
    if (lbG && lb) { const m = cropMats.sparkbeet.leaf; m.emissiveMap = lbG; m.emissive.set('#ffffff'); glowing.push([m, 0.08, 3.2]); }
    if (fp) P.potatoFlower = glowCard(fp, fpG, 0.1, 2.2);
    if (fg) P.gourdFlower = glowCard(fg, fgG, 0.08, 1.8);
    if (td) P.tendril = glowCard(td, tdG, 0.1, 2.4);
    if (gs && gsG) { const m = cropMats.lantern.fruit; m.emissiveMap = gsG; m.emissive.set('#ffffff'); M_LANTERN_GLOW = true; }
    if (mu) scatterGround(mu, muG, gl, glG);
    if (sd) P.seedling = cardMat(sd);
    const skin = (m, tex) => { if (!tex) return; m.map = tex; m.color.set('#ffffff'); m.needsUpdate = true; };
    skin(cropMats.sparkbeet.fruit, bs);
    skin(cropMats.sparkbeet.stalk, bst);
    skin(cropMats.lantern.fruit, gs);
    if (gst) cropMats.lantern.stem = new THREE.MeshStandardMaterial({ map: gst, roughness: 0.85 });
    if (soil) for (const m of soilMats) { m.map = soil; if (soilB) m.bumpMap = soilB; m.needsUpdate = true; }
    for (const bg of beds) bg.key = '';
    fieldSig = '';
    photoVer++;
  })();

  // ---- The finished farm (Will, Dec 12): every tile planted, ripe, in patches like real paddocks ----
  // Shown while the game isn't launched, so the end goal can be seen; the real save isn't touched.
  // One instanced mesh per crop part and one for all the soil: about fifty draws for the whole lot.
  // Phones get two plants a tile instead of four.
  let photoVer = 0;
  let show = null;
  const SHOW_CROPS = Object.keys(CROPS).filter((id) => !mustFind(id));
  // Each paddock cut in three, each third one crop, mixed over the farm, to show what a player can do.
  const SHOW_PART = new Int32Array(FIELD_COUNT);
  PADDOCKS.forEach((P) => sections(P.p, 3).forEach((part, k) => { for (const i of part) SHOW_PART[i] = P.p * 3 + k; }));
  function showcaseCrop(i) {
    return SHOW_CROPS[(SHOW_PART[i] * 7 + 3) % SHOW_CROPS.length];
  }
  function buildShowcase() {
    if (show) {
      scene.remove(show.group);
      freePlants(new THREE.Group()); // fills the set of shared shapes
      show.group.traverse((o) => {
        if (!o.isInstancedMesh) return;
        if (o.geometry !== fieldSoilGeo && o.geometry !== fieldSoilFar && !shared.has(o.geometry)) o.geometry.dispose();
        o.dispose();
      });
    }
    const group = new THREE.Group();
    group.userData.keep = true;
    scene.add(group);
    const S = field.size;
    const spotsFor = (id) => (isTree(id) ? [[0, 0]] : PHONE ? [[-0.24, -0.25], [0.24, 0.25]] : [[-0.24, -0.25], [0.24, -0.25], [-0.24, 0.25], [0.24, 0.25]]);
    const tileM = new THREE.Matrix4();
    const plantM = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const byCrop = new Map();
    const soil = new THREE.InstancedMesh(fieldSoilGeo, fieldDry, FIELD_N);
    soil.receiveShadow = true;
    // Where each tile is, for picking out the ones in view (see cullShowcase).
    const tileX = new Float32Array(FIELD_N);
    const tileY = new Float32Array(FIELD_N);
    const tileZ = new Float32Array(FIELD_N);
    const tileR = new Float32Array(FIELD_N);
    for (let i = 0; i < FIELD_N; i++) {
      const { x, z } = fieldSpot(i, field);
      const ry = (((i * 7919) % 100) / 100 - 0.5) * 0.05;
      tileM.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, ry, 0)), sc.set(1, 1, 1));
      soil.setMatrixAt(i, tileM);
      const id = showcaseCrop(i);
      tileX[i] = x;
      tileZ[i] = z;
      tileY[i] = heightAt(x, z) + (isTree(id) ? 1.6 : 0.5);
      tileR[i] = isTree(id) ? 2.6 : 1.3;
      if (!byCrop.has(id)) byCrop.set(id, []);
      spotsFor(id).forEach(([sx, sz], k) => {
        const s = (isTree(id) ? 0.85 : PHONE ? 0.82 : 0.72) * (0.9 + (((i * 31 + k * 17) % 20) / 100));
        plantM.compose(v.set(sx * S + Math.sin(i + k) * 0.03, 0.03, sz * S + Math.cos(i * 3 + k) * 0.03), q.setFromEuler(e.set(0, (i * 5 + k * 11) % 6, 0)), sc.set(s, s, s));
        byCrop.get(id).push({ M: tileM.clone().multiply(plantM), tile: i, k });
      });
    }
    group.add(soil);
    const inv = new THREE.Matrix4();
    const rel = new THREE.Matrix4();
    const m4 = new THREE.Matrix4();
    const meshes = [];
    for (const [id, list] of byCrop) {
      const plant = buildPlant(id, 1, 900 + SHOW_CROPS.indexOf(id));
      plant.updateMatrixWorld(true);
      inv.copy(plant.matrixWorld).invert();
      // Far off, half the plants on a tile are enough: the ones on one diagonal (or the first of two).
      const farKeep = isTree(id) ? () => true : PHONE ? (k) => k === 0 : (k) => k === 0 || k === 3;
      const tileOf = Int32Array.from(list, (q) => q.tile);
      const far = Uint8Array.from(list, (q) => (farKeep(q.k) ? 1 : 0));
      plant.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        rel.multiplyMatrices(inv, o.matrixWorld);
        const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
        list.forEach((q, k) => im.setMatrixAt(k, m4.multiplyMatrices(q.M, rel)));
        im.castShadow = false;
        im.receiveShadow = true;
        // Culled tile by tile instead (cullShowcase), which the whole-mesh test can't do.
        im.frustumCulled = false;
        group.add(im);
        meshes.push({ im, all: im.instanceMatrix.array.slice(), tileOf, far });
      });
    }
    show = { group, ver: photoVer, meshes, tileX, tileY, tileZ, tileR, seen: new Uint8Array(FIELD_N), cam: new Float32Array(32) };
  }

  // The finished farm has every tile planted: thousands of plants, which used to be drawn whether or
  // not they were on screen. Each time the camera moves, only the tiles in view are drawn, and the
  // ones far from the camera with half their plants, which can't be told apart from there.
  const _frustum = new THREE.Frustum();
  const _pv = new THREE.Matrix4();
  const _sphere = new THREE.Sphere();
  const FAR = 34;
  function cullShowcase(camera) {
    if (!show || !show.meshes || !camera) return;
    const a = camera.matrixWorld.elements;
    const b = camera.projectionMatrix.elements;
    const c = show.cam;
    let same = true;
    for (let i = 0; i < 16; i++) {
      if (c[i] !== a[i] || c[16 + i] !== b[i]) same = false;
      c[i] = a[i];
      c[16 + i] = b[i];
    }
    if (same) return;
    _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pv);
    const cx = a[12];
    const cy = a[13];
    const cz = a[14];
    const { tileX, tileY, tileZ, tileR, seen } = show;
    for (let i = 0; i < seen.length; i++) {
      _sphere.center.set(tileX[i], tileY[i], tileZ[i]);
      _sphere.radius = tileR[i];
      if (!_frustum.intersectsSphere(_sphere)) seen[i] = 0;
      else seen[i] = Math.hypot(tileX[i] - cx, tileY[i] - cy, tileZ[i] - cz) > FAR ? 2 : 1;
    }
    for (const { im, all, tileOf, far } of show.meshes) {
      const out = im.instanceMatrix.array;
      let n = 0;
      for (let k = 0; k < tileOf.length; k++) {
        const v = seen[tileOf[k]];
        if (!v || (v === 2 && !far[k])) continue;
        out.set(all.subarray(k * 16, k * 16 + 16), n * 16);
        n++;
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
    }
  }

  const SPOTS = [[-0.62, -0.4], [0, -0.4], [0.62, -0.4], [-0.62, 0.38], [0, 0.38], [0.62, 0.38]];
  // In the finished farm the six beds near the cameras are full too, of the glowing crops.
  const BED_SHOW = ['sparkbeet', 'lantern', 'duskspud', 'sherbetpea', 'frostradish', 'miragemelon'];
  function sync(state, showcase = false) {
    state.plots.forEach((real, i) => {
      const bg = beds[i];
      const shown = showcase && BED_SHOW[i % BED_SHOW.length];
      const p = shown ? { crop: shown, growth: CROPS[shown].growH } : real;
      const f = p.crop ? Math.min(1, p.growth / CROPS[p.crop].growH) : 0;
      const key = p.crop ? `${p.crop}:${Math.floor(f * 12)}${shown ? ':show' : ''}` : '';
      bg.earth.visible = !!p.crop;
      if (bg.shade) bg.shade.visible = !!p.crop;
      if (key === bg.key) return;
      bg.key = key;
      freePlants(bg.plants);
      bg.plants.clear();
      bg.sway = [];
      if (!p.crop) return;
      (isTree(p.crop) ? [[-0.5, 0], [0.5, 0]] : SPOTS).forEach(([sx, sz], k) => {
        const pl = buildPlant(p.crop, f, i * 31 + k * 7 + 1);
        if (isTree(p.crop)) pl.scale.setScalar(0.62);
        pl.position.set(sx * (BED_W / 2) * 0.95 + Math.sin(i + k * 3) * 0.04, 0, sz * (BED_D / 2) + Math.cos(i * 2 + k) * 0.04);
        pl.rotation.y = (i * 7 + k * 13) % 6;
        bg.plants.add(pl);
        bg.sway.push(pl);
      });
    });
    // The finished farm instead of the real tiles.
    if (showcase && FIELD_N) {
      if (!show || show.ver !== photoVer) buildShowcase();
      show.group.visible = true;
      fieldGroup.visible = false;
      return;
    }
    if (show) show.group.visible = false;
    fieldGroup.visible = true;
    syncFields(state);
  }

  // The plants on the field tiles, rebuilt only when a tile's crop or stage of growth changes.
  const SPOTS4 = [[-0.24, -0.25], [0.24, -0.25], [-0.24, 0.25], [0.24, 0.25]];
  const SPOTS2 = [[-0.24, -0.25], [0.24, 0.25]];
  const STAGES = 6;
  const stageOf = (p) => Math.min(STAGES, Math.floor((Math.min(1, p.growth / CROPS[p.crop].growH)) * STAGES + 1e-9));
  const buckets = new Map(); // `${look}:${stage}` (look is the crop, or a shape several crops share) -> { plant, meshes: [{ im, rel }], cap, ver }
  let fieldSig = '';
  const WHITE = new THREE.Color('#ffffff');
  function bucketFor(id, stage, need) {
    const key = `${lookKey(id)}:${stage}`;
    let b = buckets.get(key);
    if (b && (b.cap < need || b.ver !== photoVer)) { dropBucket(key); b = null; }
    if (b) return b;
    const cap = Math.max(16, Math.ceil(need / 32) * 32);
    const f = stage >= STAGES ? 1 : (stage + 0.5) / STAGES;
    const plant = buildPlant(id, f, 700 + Math.max(0, SHOW_CROPS.indexOf(id)) * 13 + stage, isShared(id));
    plant.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(plant.matrixWorld).invert();
    const meshes = [];
    plant.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const im = new THREE.InstancedMesh(o.geometry, o.material, cap);
      im.count = 0;
      im.castShadow = false;
      im.receiveShadow = true;
      im.frustumCulled = false;
      fieldGroup.add(im);
      // A tint for every plant from the start, so the material is only ever compiled one way.
      const role = isShared(id) ? roleOf.get(o.material) : null;
      if (role) im.setColorAt(0, WHITE);
      meshes.push({ im, role, full: o.geometry, step: 1, rel: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    });
    b = { plant, meshes, cap, ver: photoVer };
    buckets.set(key, b);
    return b;
  }
  // How much of a crop's leaf to draw: all of it for a small patch close up, less when there are
  // hundreds of tiles of it or the camera is high up, where every leaf is a dot.
  // The whole farm has a limit as well as each crop, since machines keep every tile planted. When
  // leaving leaves out isn't enough from high up, the shapes themselves get rougher.
  let farOff = false;
  const LEAF_NEAR = PHONE ? 260000 : 900000;
  const LEAF_FAR = PHONE ? 90000 : 300000;
  const FARM_NEAR = PHONE ? 1400000 : 5000000;
  const FARM_FAR = PHONE ? 700000 : 1800000;
  const trisOf = (g) => (g.index || g.attributes.position).count / 3;
  function setLeaves() {
    const all = [];
    let total = 0;
    for (const [, b] of buckets) for (const m of b.meshes) if (m.im.count) { all.push(m); total += trisOf(m.full) * m.im.count; }
    const room = Math.min(1, (farOff ? FARM_FAR : FARM_NEAR) / Math.max(1, total));
    for (const m of all) {
      const each = trisOf(m.full);
      const want = Math.min(room, (farOff ? LEAF_FAR : LEAF_NEAR) / (each * m.im.count));
      const step = want >= 1 ? 1 : want > 0.5 ? 0.5 : want > 0.25 ? 0.25 : 0.12;
      const key = farOff ? -step : step;
      if (key === m.step) { due.delete(m); continue; }
      if (m.kept && m.kept[key]) { m.im.geometry = m.kept[key]; m.step = key; due.delete(m); } else due.set(m, { key, step });
    }
  }
  // Making the lighter shapes is spread over frames, so gliding in or out never stops the picture.
  const due = new Map();
  let trimmed = 0;
  function trimLeaves() {
    const start = performance.now();
    const until = start + Math.min(25, Math.max(5, (start - trimmed) / 4)); // up to a quarter of a frame
    trimmed = start;
    for (const [m, { key, step }] of due) {
      due.delete(m);
      m.kept = m.kept || {};
      const each = trisOf(m.full);
      let g = thinned(m.full, step);
      // A dozen triangles is plenty for something a few pixels tall, so small shapes are left be.
      // Close up on a phone, only rounded shapes with far more triangles than they need are eased.
      for (const cells of key < 0 ? [12, 8, 5] : PHONE && step < 1 ? [28, 18] : []) {
        if (trisOf(g) <= Math.max(12, each * step * 1.2)) break;
        const rough = coarse(g, cells);
        if (g !== m.full && rough !== g) g.dispose();
        g = rough;
      }
      m.kept[key] = g;
      m.step = key;
      m.im.geometry = g;
      if (performance.now() > until) return;
    }
  }
  function setFar(on) {
    if (on === farOff) return;
    farOff = on;
    fieldSoil.geometry = on ? fieldSoilFar : fieldSoilGeo;
    setLeaves();
  }
  function dropBucket(key) {
    const b = buckets.get(key);
    if (!b) return;
    for (const m of b.meshes) due.delete(m);
    for (const m of b.meshes) for (const g of Object.values(m.kept || {})) if (g !== m.full) g.dispose();
    for (const { im } of b.meshes) { fieldGroup.remove(im); im.dispose(); }
    freePlants(b.plant);
    buckets.delete(key);
  }
  const _pm = new THREE.Matrix4();
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _v = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  function syncFields(state) {
    if (!FIELD_N || !Array.isArray(state.fields)) return;
    let sig = `${photoVer}|`;
    for (let i = 0; i < FIELD_N; i++) {
      const p = state.fields[i];
      if (p && p.crop && CROPS[p.crop]) sig += `${i}${p.crop}${stageOf(p)},`;
    }
    if (sig === fieldSig) return;
    fieldSig = sig;
    const groups = new Map();
    let n = 0;
    for (let i = 0; i < FIELD_N; i++) {
      const p = state.fields[i];
      if (!p || !p.crop || !CROPS[p.crop]) continue;
      fieldSoil.setMatrixAt(n, tileM[i]);
      soilOf[n] = i;
      n++;
      const key = `${lookKey(p.crop)}:${stageOf(p)}`;
      if (!groups.has(key)) groups.set(key, { id: p.crop, stage: stageOf(p), tiles: [] });
      groups.get(key).tiles.push(i);
    }
    fieldSoil.count = n;
    fieldSoil.instanceMatrix.needsUpdate = true;
    wetSig = '';
    for (const [key, b] of buckets) if (!groups.has(key)) for (const { im } of b.meshes) im.count = 0;
    const S = field.size;
    for (const [, g] of groups) {
      const spots = isTree(g.id) ? [[0, 0]] : PHONE ? SPOTS2 : SPOTS4;
      const b = bucketFor(g.id, g.stage, g.tiles.length * spots.length);
      let k = 0;
      const mats = [];
      const ids = [];
      for (const i of g.tiles) {
        const id = state.fields[i].crop;
        const tall = CROPS[id].tall || 1;
        const wide = CROPS[id].wide || 1;
        spots.forEach(([sx, sz], j) => {
          const sc = (isTree(g.id) ? 0.85 : PHONE ? 0.82 : 0.72) * (0.92 + (((i * 31 + j * 17) % 16) / 100));
          _q.setFromAxisAngle(_up, (i * 5 + j * 11) % 6);
          _pm.compose(_v.set(sx * S + Math.sin(i + j) * 0.03, 0.03, sz * S + Math.cos(i * 3 + j) * 0.03), _q, _s.set(sc * wide, sc * tall, sc * wide));
          ids.push(id);
          mats.push(_m.multiplyMatrices(tileM[i], _pm).clone());
          k++;
        });
      }
      for (const { im, rel, role } of b.meshes) {
        if (role) { ids.forEach((id, j) => im.setColorAt(j, tintOf(id, role))); im.instanceColor.needsUpdate = true; }
        mats.forEach((M, j) => im.setMatrixAt(j, _pm.multiplyMatrices(M, rel)));
        im.count = mats.length;
        im.instanceMatrix.needsUpdate = true;
      }
    }
    setLeaves();
  }
  // Which tile each soil instance is, for the watered colour.
  const soilOf = new Int32Array(Math.max(1, FIELD_N));
  let wetSig = '';
  const DRY = new THREE.Color('#ffffff');
  const WET = new THREE.Color('#7a7680');
  function wetFields(state, now) {
    if (!fieldSoil.count) return;
    let sig = '';
    for (let n = 0; n < fieldSoil.count; n++) {
      const p = state.fields[soilOf[n]];
      sig += p && p.wetUntil > now ? '1' : '0';
    }
    if (sig === wetSig) return;
    wetSig = sig;
    for (let n = 0; n < fieldSoil.count; n++) fieldSoil.setColorAt(n, sig[n] === '1' ? WET : DRY);
    fieldSoil.instanceColor.needsUpdate = true;
  }

  function update(t, { state, now, night, dormant, selected, fieldSel = null, wind, showcase = false, camera = null }) {
    sync(state, showcase);
    trimLeaves();
    if (showcase) cullShowcase(camera);
    state.plots.forEach((p, i) => {
      const bg = beds[i];
      const wet = p.crop && p.wetUntil > now;
      bg.soilMat.color.set(wet ? '#7a7680' : '#ffffff');
      bg.soilMat.roughness = wet ? 0.5 : 1;
      bg.sway.forEach((pl, k) => {
        pl.rotation.z = Math.sin(t * 1.3 + i * 2 + k) * 0.04 * wind;
        pl.rotation.x = Math.sin(t * 1.1 + k) * 0.02 * wind;
      });
      bg.sel.visible = selected === i;
      if (!p.crop) { bg.glow.material.opacity = 0; return; }
      const c = CROPS[p.crop];
      const f = Math.min(1, p.growth / c.growH);
      const ripe = isRipe(p);
      bg.glow.material.color.set(c.glow);
      bg.glow.material.opacity = (dormant ? 0.25 : 1) * f * (ripe ? 0.6 : 0.3) * (0.03 + 0.35 * night) * (0.9 + 0.1 * Math.sin(t * 2 + i));
    });
    if (!showcase && Array.isArray(state.fields)) wetFields(state, now);
    buildBoards();
    markField(showcase ? null : fieldSel);
    for (const [id, M] of Object.entries(cropMats)) {
      // The gourd glows from inside, so it needs less to look lit.
      const sh = shapeOf(id);
      const k = sh === 'lantern' ? 0.3 : sh === 'duskspud' ? 0.55 : 1;
      M.fruit.emissiveIntensity = id === 'lantern' && M_LANTERN_GLOW
        ? (dormant ? 0.1 : 1) * (0.15 + 2.6 * night) // the amber veins
        : k * (dormant ? 0.1 : 1) * (0.06 + 1.5 * night);
      M.stalk.emissiveIntensity = (dormant ? 0 : 1) * night * 0.25;
    }
    for (const [sh, M] of Object.entries(sharedMats)) {
      M.fruit.emissiveIntensity = (sh === 'lantern' ? 0.3 : sh === 'duskspud' ? 0.55 : PETALS.has(sh) ? 0.22 : 0.8) * (dormant ? 0.1 : 1) * (0.06 + 1.5 * night);
      M.stalk.emissiveIntensity = (dormant ? 0 : 1) * night * 0.25;
    }
    for (const [m, day, nightGlow] of glowing) m.emissiveIntensity = (dormant ? 0.15 : 1) * (day + nightGlow * night) * (0.92 + 0.08 * Math.sin(t * 1.7));
    selectMat.opacity = 0.6 + 0.35 * Math.sin(t * 4);
  }

  return { hits: beds.map((b) => b.hit), update,
  // For the forest of giants and the splicing shed (town.js): one plant, and a number that changes when the photos arrive.
  setFar,
  plantOf: buildPlant, plantVersion: () => photoVer,
  // For each patch of grass: the farm's tiles, then the six beds. 2 where something is planted (the
  // crop takes the ground), 0 where it's grass.
  fieldOwned: (state, showcase = false) => {
    const out = [];
    for (let i = 0; i < FIELD_N; i++) { const p = state.fields && state.fields[i]; out.push(showcase || (p && p.crop) ? 2 : 0); }
    return out.concat(beds.map((_, i) => (showcase || (state.plots && state.plots[i] && state.plots[i].crop) ? 2 : 0)));
  } };
}
