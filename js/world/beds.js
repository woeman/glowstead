// The raised garden beds (the six plots) and the crops growing in them.
import * as THREE from 'three';
import { CROPS } from '../crops.js';
import { isRipe } from '../state.js';
import { rng, contactShadow, bakeGroup } from './util.js';

export const BED_W = 2.1;
export const BED_D = 1.5;
const BED_H = 0.3;
const SOIL_Y = BED_H - 0.04;

// ---- Leaves: a curved blade with a midrib, cupped a little ----
function leafGeometry(curl = 0.35, cup = 0.25) {
  const geo = new THREE.PlaneGeometry(1, 1, 4, 8);
  geo.translate(0, 0.5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    // Narrow at the stalk and the tip, widest just past the middle.
    const w = Math.sin(Math.min(1, y * 1.05) * Math.PI) ** 0.7 * (y < 0.08 ? 0.25 : 1);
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

export function createBeds(scene, T, positions) {
  const R = rng(321);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  // Each plank gets a slightly different shade of weathered timber.
  const woodMats = ['#d8c8b0', '#c4b298', '#b8a890', '#e0d2bc'].map((c) => new THREE.MeshStandardMaterial({
    map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2.5, color: c, roughness: 0.92,
  }));
  const postMat = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#8a7460', roughness: 0.95 });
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

  const beds = positions.map((b, i) => {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = (R() - 0.5) * 0.04;
    scene.add(g);
    contactShadow(scene, b.x, b.z, BED_W * 0.75, BED_D * 0.8, 0.6);

    // Two courses of planks on each side, each a little out of true.
    const pl = 0.05;
    for (let course = 0; course < 2; course++) {
      const y = 0.075 + course * 0.15;
      const sides = [
        [BED_W + 0.04, 0.14, pl, 0, y, BED_D / 2],
        [BED_W + 0.04, 0.14, pl, 0, y, -BED_D / 2],
        [pl, 0.14, BED_D - pl, BED_W / 2, y, 0],
        [pl, 0.14, BED_D - pl, -BED_W / 2, y, 0],
      ];
      for (const [w, h, d, x, yy, z] of sides) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.008, d), woodMats[Math.floor(R() * woodMats.length)]);
        m.position.set(x + (R() - 0.5) * 0.01, yy + (R() - 0.5) * 0.008, z);
        m.rotation.set((R() - 0.5) * 0.02, (R() - 0.5) * 0.015, (R() - 0.5) * 0.015);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      }
    }
    // Corner posts, poking up a little above the planks.
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.075, BED_H + 0.08 + R() * 0.04, 0.075), postMat);
      m.position.set(sx * (BED_W / 2 - 0.05), (BED_H + 0.08) / 2, sz * (BED_D / 2 - 0.05));
      m.castShadow = true;
      g.add(m);
    }

    const soilMat = new THREE.MeshStandardMaterial({ map: T.soil.map, bumpMap: T.soil.bump, bumpScale: 3, roughness: 1, color: '#ffffff' });
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = SOIL_Y - 0.02;
    soil.receiveShadow = true;
    g.add(soil);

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

    return { g, plants, soilMat, hit, sel, glow, key: '', sway: [] };
  });

  // ---- Crops ----
  const leafGeo = leafGeometry();
  const broadLeafGeo = leafGeometry(0.2, 0.18);
  const cropMats = {};
  for (const [id, c] of Object.entries(CROPS)) {
    cropMats[id] = {
      leaf: new THREE.MeshStandardMaterial({ map: T.leaf, bumpMap: T.leafBump, bumpScale: 1.2, color: new THREE.Color(c.leaf).lerp(new THREE.Color('#ffffff'), 0.1), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65 }),
      stalk: new THREE.MeshStandardMaterial({ color: id === 'sparkbeet' ? '#b0305e' : new THREE.Color(c.leaf).multiplyScalar(0.8), roughness: 0.6, emissive: c.glow, emissiveIntensity: 0 }),
      fruit: new THREE.MeshStandardMaterial({ color: c.fruit, roughness: id === 'lantern' ? 0.5 : 0.4, emissive: id === 'lantern' ? '#5a9a1a' : c.glow, emissiveIntensity: 0 }),
    };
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
  for (const [id, m] of Object.entries(cropMats)) if (id !== 'sparkbeet' && id !== 'duskspud') { m.fruit.map = gourdTex; m.fruit.needsUpdate = true; }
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
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.1, 6);

  function buildPlant(id, f, seed) {
    const r = rng(seed);
    const g = new THREE.Group();
    const M = cropMats[id];
    const leaf = (geo, len, wid, yaw, tilt, y = 0) => {
      const l = new THREE.Mesh(geo, M.leaf);
      l.scale.set(wid, len, len);
      l.position.y = y;
      l.rotation.set(0, yaw, 0);
      l.rotateX(tilt);
      l.castShadow = false;
      g.add(l);
      return l;
    };
    if (f < 0.12) {
      // A seedling: two little leaves.
      leaf(leafGeo, 0.07, 0.05, 0, -0.7);
      leaf(leafGeo, 0.07, 0.05, Math.PI, -0.7);
      return g;
    }
    const s = 0.35 + 0.65 * Math.min(1, f * 1.15);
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
        const b = new THREE.Mesh(bulbGeo, M.fruit);
        b.scale.setScalar(0.5 + f * 0.7);
        b.position.y = 0.015;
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
      if (f > 0.4) {
        const nb = 8 + Math.floor(f * 14);
        for (let k = 0; k < nb; k++) {
          const b = new THREE.Mesh(budGeo, M.fruit);
          const a = r() * Math.PI * 2;
          const rr = 0.04 + r() * 0.12 * s;
          b.position.set(Math.cos(a) * rr * 1.4, 0.16 * s + r() * 0.14 * s, Math.sin(a) * rr * 1.4);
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
          const fl = new THREE.Mesh(flowerGeo, flowerMat);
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
      if (f > 0.3) {
        const gd = new THREE.Mesh(gourdGeo, M.fruit);
        const gs = Math.min(1, (f - 0.25) * 1.4) * 1.35;
        gd.scale.setScalar(gs);
        gd.position.set(0.05, 0.16 * gs, 0);
        gd.rotation.z = 0.2 + r() * 0.15;
        gd.castShadow = true;
        g.add(gd);
        const stem = new THREE.Mesh(stemGeo, M.stalk);
        stem.position.set(0.05, 0.3 * gs, 0);
        stem.rotation.z = -0.4;
        g.add(stem);
        const vine = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 0.3 * gs, 0), new THREE.Vector3(-0.1, 0.35 * gs, 0.05), new THREE.Vector3(-0.2, 0.15, -0.05), new THREE.Vector3(-0.3, 0.03, 0.08)]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(vine, 10, 0.008, 4), M.stalk));
      }
    }
    return g;
  }

  const SPOTS = [[-0.62, -0.4], [0, -0.4], [0.62, -0.4], [-0.62, 0.38], [0, 0.38], [0.62, 0.38]];
  function sync(state) {
    state.plots.forEach((p, i) => {
      const bg = beds[i];
      const f = p.crop ? Math.min(1, p.growth / CROPS[p.crop].growH) : 0;
      const key = p.crop ? `${p.crop}:${Math.floor(f * 12)}` : '';
      if (key === bg.key) return;
      bg.key = key;
      bg.plants.clear();
      bg.sway = [];
      if (!p.crop) return;
      SPOTS.forEach(([sx, sz], k) => {
        const pl = buildPlant(p.crop, f, i * 31 + k * 7 + 1);
        pl.position.set(sx * (BED_W / 2) * 0.95 + Math.sin(i + k * 3) * 0.04, 0, sz * (BED_D / 2) + Math.cos(i * 2 + k) * 0.04);
        pl.rotation.y = (i * 7 + k * 13) % 6;
        bg.plants.add(pl);
        bg.sway.push(pl);
      });
    });
  }

  function update(t, { state, now, night, dormant, selected, wind }) {
    sync(state);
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
    for (const [id, M] of Object.entries(cropMats)) {
      // The gourd glows from inside, so it needs less to look lit.
      const k = id === 'lantern' ? 0.3 : id === 'duskspud' ? 0.55 : 1;
      M.fruit.emissiveIntensity = k * (dormant ? 0.1 : 1) * (0.06 + 1.5 * night);
      M.stalk.emissiveIntensity = (dormant ? 0 : 1) * night * 0.25;
    }
    selectMat.opacity = 0.6 + 0.35 * Math.sin(t * 4);
  }

  return { hits: beds.map((b) => b.hit), update };
}
