// The places further out: the creek, the mine and the lake. scene3d.js fetches this the first time
// somebody goes anywhere, then just the one place they're going to. Each place says where its beds,
// buildings and secrets are; everything they have in common is done here.
import * as THREE from 'three';
import { bakeGroup, bakeContactShadows, contactShadow, fixAllNormals } from '../util.js';
import { AREAS, bedsOf, bedGrowth, lotsOn, toFind, hasBuilt, isOpen } from '../../areas.js';
import { createKit, V } from './kit.js';
import { createPlants } from './plants.js';

let gumTrees = null; // one set of bark and leaves for every place
const PLACES = { creek: () => import('./creek.js'), mine: () => import('./mine.js'), lake: () => import('./lake.js') };

export async function createArea(id, { T, kit: town, gums, state }) {
  const { build } = await PLACES[id]();
  const A = AREAS[id];
  gumTrees = gumTrees || gums(T);
  const root = new THREE.Group();
  root.userData.keep = true;
  const kit = createKit(town, T, root);
  // Every place has exactly three lamps, as the farm does. The number of lights is part of how each
  // material is prepared, so keeping it the same means nothing is prepared twice.
  const lights = new THREE.Group();
  const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffc070', 0, 20, 1.8); lights.add(l); return l; });
  const place = build({ kit, T, gum: gumTrees.gum, lamps, state, contactShadow: (x, y, z, rx, rz, k = 0.5) => { const m = contactShadow(root, x, z, rx, rz, k); m.position.y = y + 0.03; return m; } });
  root.updateMatrixWorld(true);
  bakeContactShadows(root);
  fixAllNormals(root);

  // ---- Tap targets ----
  const hits = [];
  const hitGeo = new THREE.SphereGeometry(1, 8, 6);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const target = (p, r, data) => { const m = new THREE.Mesh(hitGeo, hitMat); m.position.set(p.x, p.y + (p.mid || 0), p.z); m.scale.setScalar(r); m.userData = data; root.add(m); m.updateMatrixWorld(); hits.push(m); return m; };
  const bedHits = place.beds.map((p, i) => target({ ...p, mid: 0.3 }, p.r || 0.85, { kind: 'bed', index: i, area: id }));
  const plants = createPlants(root, A.crops, place.beds);

  // ---- Secrets: a slow glint on whatever is worth a look ----
  const glint = new THREE.SpriteMaterial({ map: T.glow, color: '#fff2b8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  const secrets = new Map();
  for (const x of A.secrets) {
    const p = place.secrets[x.id];
    const s = new THREE.Sprite(glint);
    s.position.set(p.x, p.y + 0.25, p.z);
    root.add(s);
    const hit = target(p, p.r || 1, { kind: 'secret', id: x.id, area: id });
    secrets.set(x.id, { p, s, hit, thing: p.thing || null });
  }

  // ---- Buildings: put together the first time they're needed ----
  const up = new Map();
  function raise(b, now) {
    const p = place.builds[b.id];
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.ry;
    const moves = p.make(g) || null;
    bakeGroup(g);
    fixAllNormals(g);
    root.add(g);
    if (p.r) target({ x: p.x, y: p.y, z: p.z, mid: p.size * 0.4 }, p.r, { kind: 'build', id: b.id, area: id });
    up.set(b.id, { g, moves, from: now ? performance.now() : 0 });
  }
  for (const b of A.builds) if (hasBuilt(state, id, b.id)) raise(b, false);

  let secretKey = '';
  function update(t, info) {
    const { state: s, now, night, wind, hour } = info;
    kit.update(t, wind);
    plants.update(t, place.air && place.air.fog ? 0.12 : wind, place.air && place.air.night !== undefined ? place.air.night : night);
    const beds = isOpen(s, id) ? bedsOf(s, id) : [];
    plants.set(beds.map((b) => ({ crop: b.crop, ripe: lotsOn(b, now) + (lotsOn(b, now) >= 3 ? 0 : bedGrowth(b, now)) })));
    bedHits.forEach((h, i) => { h.visible = i < beds.length; });
    for (const b of A.builds) if (!up.has(b.id) && hasBuilt(s, id, b.id)) raise(b, true);
    for (const u of up.values()) {
      if (u.from) {
        const k = (performance.now() - u.from) / 1100;
        const q = k - 1;
        u.g.scale.y = k >= 1 ? 1 : Math.max(0.01, 1 + 2.2 * q ** 3 + 1.2 * q ** 2);
        if (k >= 1) u.from = 0;
      }
      if (u.moves) u.moves(t, info);
    }
    const find = toFind(s, now, id, hour);
    const key = find.join();
    if (key !== secretKey) { secretKey = key; for (const [k, x] of secrets) { x.s.visible = x.hit.visible = find.includes(k); } }
    const tw = 0.5 + 0.5 * Math.sin(t * 2.1);
    glint.opacity = 0.2 + 0.6 * tw * tw;
    for (const x of secrets.values()) {
      if (x.s.visible) x.s.scale.setScalar((x.p.glint || 0.6) * (0.7 + 0.3 * tw) * Math.max(1, x.s.position.distanceTo(info.camera.position) / 16));
      // Some things are only about when there's something to find, and stay once they've been found.
      if (x.thing) x.thing.visible = x.s.visible || !!(s.areas.found[id] && s.areas.found[id][x.p.key]);
    }
    if (place.update) place.update(t, { ...info, built: (b) => up.has(b), beds });
  }
  for (const x of A.secrets) place.secrets[x.id].key = x.id;
  for (const x of secrets.values()) x.s.visible = x.hit.visible = false;

  const at = (kind, i) => {
    if (kind === 'bed') { const p = place.beds[i]; return p && { ry: 0, size: 1.7, tag: 0.95, ...p }; }
    if (kind === 'secret') { const p = place.secrets[i]; return p && { ry: 0, size: 2, ...p }; }
    if (kind === 'build') return place.builds[i] || null;
    return null;
  };
  function dispose() {
    plants.dispose();
    kit.dispose();
    glint.dispose();
    hitMat.dispose();
    const keep = new Set(Object.values(town.M));
    const seen = new Set();
    root.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      if (o.isInstancedMesh) o.dispose();
      if (o.material && !keep.has(o.material) && o.material.userData.lit) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
  }
  return { id, root, lights, hits, at, update, dispose, cams: place.cams, bound: place.bound, shadow: place.shadow || V(0, 0, 0), air: place.air || null };
}
