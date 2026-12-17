// The homestead's garden (Will, Dec 17: "none of this is plantable... a house garden... fenced off
// with a nice sort of fence... some really cool trees and some flowers... maybe a trampoline... some
// really cool ornaments... a hammock next to the pond"). The whole block between the lanes round the
// house: a low honey-sandstone wall with red-brick coping and piers to match the cottage, iron gates
// where the lanes come in, and inside it a lived-in outback garden. A jacaranda and an old pepper
// tree, a lemon-scented gum and a red-flowering gum, bottlebrush, a round flower garden with a
// sundial where the little beds used to be, a long border inside the front wall, a bird bath by the
// pond, a canvas hammock between two trees beside it, a faded trampoline, a cast-iron bench and a
// pair of rusty iron emus. Built once, merged by material: a handful of draw calls.
import * as THREE from 'three';
import { rng, canvasTex, contactShadow, bakeGroup } from './util.js';
import { heightAt } from './ground.js';
import { cardsFor } from './phototex.js';

// The garden wall's line, just inside the lanes (lanes.js) round the homestead's block.
export const GARDEN = { x0: -3.35, x1: 19.5, z0: -19.2, z1: 4.0 };
// Gaps in the wall, each with a pair of iron gates: [side, along, half-width].
export const GARDEN_GATES = [
  ['w', -2.75, 0.8], // the house lane, in from the main lane
  ['n', -1.2, 0.8], // the back gate, across the top lane from the Galah's step
  ['s', 8.95, 0.8], // the front gate off the cross lane, in line with the cottage's own gate
];

export function createGarden(scene, T, { house }) {
  const R = rng(5150);
  const g = new THREE.Group();
  scene.add(g);
  const up = new THREE.Vector3(0, 1, 0);
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = g, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const stick = (a, b, r, mat, parent = g, cast = true, r2 = r * 0.9) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = add(new THREE.CylinderGeometry(r2, r, d.length(), 6), mat, 0, 0, 0, parent, cast);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    return m;
  };
  const place = (x, z, ry = 0) => {
    const p = new THREE.Group();
    p.position.set(x, heightAt(x, z), z);
    p.rotation.y = ry;
    g.add(p);
    return p;
  };
  const uvScale = (geo, sx, sy) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
    return geo;
  };

  // ---- Materials ----
  const stoneMat = new THREE.MeshStandardMaterial({ map: T.houseStone ? T.houseStone.map : null, bumpMap: T.houseStone ? T.houseStone.bump : null, bumpScale: 1.6, color: '#f2e6d4', roughness: 0.92 });
  const brickMat = new THREE.MeshStandardMaterial({ map: T.houseBrick ? T.houseBrick.map : null, bumpMap: T.houseBrick ? T.houseBrick.bump : null, bumpScale: 2, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2b3a33', roughness: 0.5, metalness: 0.55 });
  const barkMat = new THREE.MeshStandardMaterial({ map: T.bark ? T.bark.map : null, bumpMap: T.bark ? T.bark.bump : null, bumpScale: 1.5, color: '#b8a898', roughness: 0.9 });
  const paleBark = new THREE.MeshStandardMaterial({ map: T.bark ? T.bark.map : null, color: '#f0ebe2', roughness: 0.8 });
  const timber = new THREE.MeshStandardMaterial({ map: T.oldWood ? T.oldWood.map : null, color: '#b8a48a', roughness: 0.95 });
  // Small painted things share one material: each piece's UVs point at its own colour.
  const PAL = ['#3c5a2c', '#5a7838', '#7c8e68', '#8c78c8', '#6a58a8', '#c23a2a', '#e8c040', '#ece6da', '#e090a8', '#8e7ab8',
    '#5c4a3a', '#cfc4b4', '#557f9c', '#1e1e20', '#a8acaa', '#d8c08a', '#8a4a2a', '#b8683e', '#cdb89a', '#e0603a', '#6a8ad8', '#4a3a2a', '#b8963a', '#7a9aa8'];
  const [LEAF_D, LEAF, LEAF_G, JAC, JAC_D, RED, YELLOW, WHITE, PINK, LAVENDER, BARK, PALE, PAD, MAT, GALV, CANVAS, RUST, TERRA, GRAVEL, GUMRED, BLUE, SOIL, BRASS, WATER] = PAL.map((_, i) => i);
  const palTex = canvasTex(PAL.length, 1, (c) => PAL.forEach((col, i) => { c.fillStyle = col; c.fillRect(i, 0, 1, 1); }));
  palTex.magFilter = palTex.minFilter = THREE.NearestFilter;
  palTex.generateMipmaps = false;
  const palMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.75, side: THREE.DoubleSide });
  const palShiny = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.35, metalness: 0.55 });
  const paint = (geo, i) => {
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.5) / PAL.length, 0.5);
    return geo;
  };
  const dab = (geo, i, x, y, z, parent = g, cast = true, mat = palMat) => add(paint(geo, i), mat, x, y, z, parent, cast);

  // Photo cards for leaves and flowers (the same pictures as the cottage's roses and the gums), with
  // painted stand-ins that show until the pictures arrive (or if they never do).
  const cardMat = (tint) => new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, color: tint });
  const gumCard = cardMat('#ffffff');
  const pepperCard = cardMat('#e6f0c8');
  const jacLeafCard = cardMat('#dce8c0');
  const jacCard = cardMat('#c8b8ff');
  const roseLeafCard = cardMat('#ffffff');
  const roseCard = cardMat('#ffffff');
  const daisyCard = cardMat('#ffffff');
  const saltCard = cardMat('#ffffff');
  const blobs = { gum: [], jac: [], flower: [] };
  const blobMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.85 });
  const jacBlobMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.85 });
  const flowerBlobMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.8 });
  cardsFor(gumCard, 'gum-spray', [blobMat], { alphaTest: 0.4 });
  cardsFor(pepperCard, 'gum-leaf', [], { alphaTest: 0.4, tint: '#e6f0c8' });
  cardsFor(jacLeafCard, 'wisteria-leaves', [], { alphaTest: 0.4 });
  cardsFor(jacCard, 'wisteria', [jacBlobMat], { alphaTest: 0.4, tint: '#c8b8ff' });
  cardsFor(roseLeafCard, 'rose-leaves', [], { alphaTest: 0.4 });
  cardsFor(roseCard, 'rose-flowers', [], { alphaTest: 0.4 });
  cardsFor(daisyCard, 'daisies', [flowerBlobMat], { alphaTest: 0.4 });
  cardsFor(saltCard, 'saltbush', [], { alphaTest: 0.4 });
  // A crossed pair of cards (lit as if facing up, so the backs don't go dark).
  const cross = (mat, w, h, x, y, z, ry = R() * Math.PI, tilt = 0, parent = g) => {
    const parts = [];
    for (const a of [0, Math.PI / 2]) {
      const p = new THREE.PlaneGeometry(w, h);
      p.rotateX(tilt);
      p.rotateY(ry + a);
      parts.push(p);
    }
    const geo = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      const A = parts[0].toNonIndexed().attributes[k];
      const B = parts[1].toNonIndexed().attributes[k];
      const arr = new Float32Array(A.array.length + B.array.length);
      arr.set(A.array, 0);
      arr.set(B.array, A.array.length);
      geo.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize));
    }
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.95, n.getZ(i) * 0.3);
    return add(geo, mat, x, y, z, parent, false);
  };
  // A leafy clump: photo sprays, and a soft painted blob underneath for when there are no photos.
  const clump = (x, y, z, r, mat, blob, colour, n = 8, size = 1.1) => {
    for (let k = 0; k < n; k++) {
      const a = R() * Math.PI * 2;
      const d = Math.sqrt(R()) * r * 0.75;
      cross(mat, size * (0.8 + R() * 0.4), size * (0.8 + R() * 0.4), x + Math.cos(a) * d, y + (R() - 0.4) * r * 0.7, z + Math.sin(a) * d, R() * 3, (R() - 0.5) * 0.6);
    }
    const b = add(paint(new THREE.IcosahedronGeometry(r, 1), colour), blob, x, y, z);
    b.scale.set(1, 0.72, 1);
    b.rotation.y = R() * 3;
    return b;
  };

  // ---- The wall ----
  const W = GARDEN;
  // Is a point under the cottage (its walls, verandahs and its own picket fence), with a margin?
  const H = house;
  const cs = Math.cos(H.ry);
  const sn = Math.sin(H.ry);
  const underHouse = (x, z, m = 0.5) => {
    const dx = x - H.x;
    const dz = z - H.z;
    const lx = dx * cs - dz * sn;
    const lz = dx * sn + dz * cs;
    return Math.abs(lx) < 5.6 + m && lz > -5.7 - m && lz < 7.8 + m;
  };
  const sides = [
    ['n', [W.x0, W.z0], [W.x1, W.z0]],
    ['e', [W.x1, W.z0], [W.x1, W.z1]],
    ['s', [W.x1, W.z1], [W.x0, W.z1]],
    ['w', [W.x0, W.z1], [W.x0, W.z0]],
  ];
  const WALL_H = 0.72;
  const piers = [];
  const gateSpots = [];
  for (const [name, [ax, az], [bx, bz]] of sides) {
    const len = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / len;
    const dz = (bz - az) / len;
    const ry = Math.atan2(-dz, dx);
    // Cut the side into runs between gates (and round the cottage).
    const along = (x, z) => (x - ax) * dx + (z - az) * dz;
    const cuts = GARDEN_GATES.filter(([s]) => s === name).map(([, v, hw]) => {
      const t = name === 'n' || name === 's' ? along(v, az) : along(ax, v);
      gateSpots.push({ name, t, hw, ax, az, dx, dz, ry });
      return [t - hw, t + hw];
    }).sort((a, b) => a[0] - b[0]);
    const runs = [];
    let s0 = 0;
    for (const [c0, c1] of cuts) { runs.push([s0, c0]); s0 = c1; }
    runs.push([s0, len]);
    for (const [r0, r1] of runs) {
      const n = Math.max(1, Math.round((r1 - r0) / 1.9));
      const seg = (r1 - r0) / n;
      let lastPier = -9;
      for (let k = 0; k < n; k++) {
        const t0 = r0 + k * seg;
        const tm = t0 + seg / 2;
        const x = ax + dx * tm;
        const z = az + dz * tm;
        if (underHouse(x, z)) continue;
        const y0 = Math.min(heightAt(ax + dx * t0, az + dz * t0), heightAt(ax + dx * (t0 + seg), az + dz * (t0 + seg)), heightAt(x, z));
        const top = heightAt(x, z) + WALL_H;
        const h = top - (y0 - 0.25);
        const w = add(uvScale(new THREE.BoxGeometry(seg + 0.02, h, 0.32), seg / 2.6, h / 2.6), stoneMat, x, top - h / 2, z);
        w.rotation.y = ry;
        const c = add(uvScale(new THREE.BoxGeometry(seg + 0.04, 0.08, 0.4), seg / 1.5, 0.1), brickMat, x, top + 0.04, z, g, false);
        c.rotation.y = ry;
        // A brick pier at each end of a run, and every third panel along it.
        for (const tp of [t0, t0 + seg]) {
          const atEnd = Math.abs(tp - r0) < 0.01 || Math.abs(tp - r1) < 0.01;
          if ((atEnd || Math.round((tp - r0) / seg) % 3 === 0) && Math.abs(tp - lastPier) > 0.1) {
            piers.push([ax + dx * tp, az + dz * tp, ry, atEnd]);
            lastPier = tp;
          }
        }
      }
    }
  }
  for (const [x, z, ry, big] of piers) {
    if (underHouse(x, z, 0.2)) continue;
    const y = heightAt(x, z);
    const ph = big ? 1.05 : 0.92;
    const w = big ? 0.5 : 0.44;
    const p = add(uvScale(new THREE.BoxGeometry(w, ph + 0.25, w), 0.3, 0.6), brickMat, x, y + (ph - 0.25) / 2, z);
    p.rotation.y = ry;
    const cap = add(uvScale(new THREE.BoxGeometry(w + 0.1, 0.07, w + 0.1), 0.3, 0.05), stoneMat, x, y + ph + 0.035, z, g, false);
    cap.rotation.y = ry;
    if (big) {
      // A sandstone ball on each gate pier.
      add(new THREE.SphereGeometry(0.13, 10, 8), stoneMat, x, y + ph + 0.2, z, g, false);
    }
  }
  // Iron gates, a pair in each gap, swung open into the garden.
  for (const { name, t, hw, ax, az, dx, dz, ry } of gateSpots) {
    const inward = name === 'n' ? 1 : name === 's' ? -1 : name === 'w' ? 1 : -1;
    for (const sd of [-1, 1]) {
      const hx = ax + dx * (t + sd * (hw - 0.05));
      const hz = az + dz * (t + sd * (hw - 0.05));
      const p = place(hx, hz, ry);
      const leaf = new THREE.Group();
      leaf.rotation.y = sd * inward * (name === 'n' || name === 'w' ? -1 : 1) * 1.25;
      p.add(leaf);
      const lw = hw - 0.08;
      const dir = -sd;
      add(new THREE.BoxGeometry(lw, 0.035, 0.03), iron, dir * lw / 2, 0.12, 0, leaf, false);
      add(new THREE.BoxGeometry(lw, 0.035, 0.03), iron, dir * lw / 2, 0.86, 0, leaf, false);
      for (let k = 0; k <= 6; k++) {
        const bx = dir * (k / 6) * lw;
        const hgt = 0.86 + Math.sin((k / 6) * Math.PI) * 0.12 * (1 - k / 12);
        add(new THREE.BoxGeometry(0.02, hgt - 0.08, 0.02), iron, bx, 0.06 + (hgt - 0.08) / 2, 0, leaf, false);
        add(new THREE.ConeGeometry(0.025, 0.07, 4), iron, bx, hgt + 0.02, 0, leaf, false);
      }
      // A ring of scrollwork in the middle of each leaf.
      const ring = add(new THREE.TorusGeometry(0.13, 0.012, 4, 14), iron, dir * lw / 2, 0.5, 0, leaf, false);
      ring.rotation.y = 0;
    }
  }

  // ---- Trees ----
  // A trunk that leans and forks into a few limbs, each ending in a leafy clump.
  const tree = (x, z, { h, spread, limbs, mat, r0, clumpR, card, blob, colour, cards = 9, size = 1.15, weep = 0, lean = 0 }) => {
    const y = heightAt(x, z);
    const base = new THREE.Vector3(x, y - 0.2, z);
    const la = R() * Math.PI * 2;
    const fork = new THREE.Vector3(x + Math.cos(la) * lean, y + h * 0.45, z + Math.sin(la) * lean);
    stick(base, fork, r0, mat, g, true, r0 * 0.75);
    contactShadow(scene, x, z, spread * 0.8, spread * 0.8, 0.4);
    const tips = [];
    for (let k = 0; k < limbs; k++) {
      const a = (k / limbs) * Math.PI * 2 + R() * 0.8;
      const d = spread * (0.45 + R() * 0.45);
      const tip = new THREE.Vector3(fork.x + Math.cos(a) * d, y + h * (0.72 + R() * 0.25), fork.z + Math.sin(a) * d);
      const mid = fork.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.25, 0));
      stick(fork, mid, r0 * 0.6, mat, g, true, r0 * 0.42);
      stick(mid, tip, r0 * 0.42, mat, g, true, r0 * 0.22);
      tips.push(tip);
    }
    tips.push(new THREE.Vector3(fork.x, y + h, fork.z));
    for (const t of tips) {
      clump(t.x, t.y, t.z, clumpR, card, blob, colour, cards, size);
      // Weeping branchlets hanging below the crown (the pepper tree).
      for (let k = 0; k < weep; k++) {
        const a = R() * Math.PI * 2;
        const d = clumpR * (0.5 + R() * 0.6);
        cross(card, 0.5, 1.2 + R() * 0.6, t.x + Math.cos(a) * d, t.y - clumpR * 0.6 - 0.5, t.z + Math.sin(a) * d, R() * 3);
      }
    }
    return tips;
  };
  // A jacaranda in full purple bloom by the front gate path.
  const jacTips = tree(11.1, 2.0, { h: 5.4, spread: 1.7, limbs: 5, mat: barkMat, r0: 0.2, clumpR: 1.05, card: jacLeafCard, blob: blobMat, colour: LEAF, cards: 6, size: 1.0 });
  for (const t of jacTips) clump(t.x, t.y + 0.25, t.z, 1.15, jacCard, jacBlobMat, JAC, 8, 0.8);
  // An old pepper tree on the hammock's west end, weeping right down.
  const pep = { x: -2.15, z: -4.55 };
  tree(pep.x, pep.z, { h: 4.8, spread: 1.5, limbs: 5, mat: barkMat, r0: 0.28, clumpR: 1.0, card: pepperCard, blob: blobMat, colour: LEAF_G, cards: 8, size: 1.1, weep: 4, lean: 0.4 });
  // A lemon-scented gum on its east end: a pale, smooth trunk and a high crown.
  const lsg = { x: 2.3, z: -4.55 };
  tree(lsg.x, lsg.z, { h: 7.2, spread: 1.4, limbs: 3, mat: paleBark, r0: 0.2, clumpR: 1.0, card: gumCard, blob: blobMat, colour: LEAF_G, cards: 7, size: 1.2 });
  // A red-flowering gum behind the cottage, by the pergola.
  const redTips = tree(6.7, -15.3, { h: 5.2, spread: 2.0, limbs: 5, mat: barkMat, r0: 0.24, clumpR: 1.15, card: gumCard, blob: blobMat, colour: LEAF_D, cards: 7, size: 1.1 });
  for (const t of redTips) {
    for (let k = 0; k < 6; k++) {
      const a = R() * Math.PI * 2;
      const d = 0.4 + R() * 0.8;
      dab(new THREE.IcosahedronGeometry(0.12 + R() * 0.08, 0), k % 3 ? GUMRED : RED, t.x + Math.cos(a) * d, t.y + 0.35 + R() * 0.4, t.z + Math.sin(a) * d, g, false);
    }
  }
  // Bottlebrush shrubs: dark green, crowded with red brushes.
  const bottlebrush = (x, z, s = 1) => {
    const y = heightAt(x, z);
    for (let k = 0; k < 5; k++) {
      const a = R() * Math.PI * 2;
      const d = R() * 0.35 * s;
      const c = clump(x + Math.cos(a) * d, y + (0.6 + R() * 0.6) * s, z + Math.sin(a) * d, 0.42 * s, gumCard, blobMat, LEAF_D, 3, 0.7 * s);
      c.scale.y = 0.9;
    }
    for (let k = 0; k < 14; k++) {
      const a = R() * Math.PI * 2;
      const d = (0.25 + R() * 0.45) * s;
      const b = dab(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 5), RED, x + Math.cos(a) * d, y + (0.5 + R() * 1.0) * s, z + Math.sin(a) * d, g, false);
      b.rotation.z = (R() - 0.5) * 0.8;
    }
    contactShadow(scene, x, z, 0.7 * s, 0.7 * s, 0.35);
  };
  bottlebrush(-2.75, -0.9);
  bottlebrush(18.9, 3.25, 1.1);
  bottlebrush(18.9, -7.4, 0.9);
  bottlebrush(-2.6, -17.6, 1.1);
  // A lemon tree in half a wine barrel, by the cottage's front path.
  {
    const p = place(10.9, -0.2);
    add(new THREE.CylinderGeometry(0.42, 0.36, 0.5, 14, 1, true), timber, 0, 0.25, 0, p);
    for (const y of [0.1, 0.42]) dab(new THREE.TorusGeometry(0.4 - y * 0.08, 0.015, 4, 16), RUST, 0, y, 0, p, false).rotation.x = Math.PI / 2;
    dab(new THREE.CircleGeometry(0.38, 12), SOIL, 0, 0.46, 0, p, false).rotation.x = -Math.PI / 2;
    stick(new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(0.05, 1.2, 0), 0.04, barkMat, p);
    clump(10.95, p.position.y + 1.55, -0.2, 0.5, roseLeafCard, blobMat, LEAF_D, 6, 0.6);
    for (let k = 0; k < 9; k++) {
      const a = R() * Math.PI * 2;
      dab(new THREE.SphereGeometry(0.055, 6, 5), YELLOW, Math.cos(a) * 0.42, 1.35 + R() * 0.5, Math.sin(a) * 0.42, p, false);
    }
    contactShadow(p, 0, 0, 0.5, 0.5, 0.45);
  }

  // ---- The hammock between the pepper tree and the gum, beside the pond ----
  {
    const y0 = heightAt(-0.0, pep.z);
    const A = new THREE.Vector3(pep.x + 0.32, y0 + 1.55, pep.z);
    const B = new THREE.Vector3(lsg.x - 0.25, y0 + 1.55, lsg.z);
    // Ropes from the trunks to the spreader bars, then a sagging canvas between them.
    const a2 = A.clone().lerp(B, 0.16).setY(y0 + 1.05);
    const b2 = B.clone().lerp(A, 0.16).setY(y0 + 1.05);
    for (const dz of [-0.4, 0.4]) {
      stick(A, a2.clone().setZ(a2.z + dz), 0.008, iron, g, false);
      stick(B, b2.clone().setZ(b2.z + dz), 0.008, iron, g, false);
    }
    stick(a2.clone().setZ(a2.z - 0.45), a2.clone().setZ(a2.z + 0.45), 0.02, timber, g, false);
    stick(b2.clone().setZ(b2.z - 0.45), b2.clone().setZ(b2.z + 0.45), 0.02, timber, g, false);
    const NU = 16;
    const NV = 6;
    const pos = [];
    const idx = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV - 0.5;
        const x = a2.x + (b2.x - a2.x) * u;
        const sag = Math.sin(u * Math.PI) * 0.5;
        const narrow = 0.75 + 0.25 * Math.sin(u * Math.PI);
        const z = a2.z + v * 0.88 * narrow;
        const y = a2.y - sag + v * v * 0.5 * Math.sin(u * Math.PI);
        pos.push(x, y, z);
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const k = i * (NV + 1) + j;
      idx.push(k, k + 1, k + NV + 1, k + 1, k + NV + 2, k + NV + 1);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    hg.setIndex(idx);
    hg.computeVertexNormals();
    dab(hg, CANVAS, 0, 0, 0, g, true);
    // A faded cushion at one end.
    const cu = dab(new THREE.BoxGeometry(0.3, 0.1, 0.5), PAD, a2.x + 0.55, a2.y - 0.27, a2.z, g, false);
    cu.rotation.z = -0.35;
    contactShadow(scene, (A.x + B.x) / 2, A.z, 1.9, 0.6, 0.3);
  }

  // ---- The round flower garden with a sundial, where the little beds were ----
  {
    const cx = 1.0;
    const cz = 0.7;
    const p = place(cx, cz);
    // Crushed sandstone gravel inside, a ring of flowers, four gravel paths through it.
    const gravel = new THREE.MeshStandardMaterial({ map: palTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const gc = add(paint(new THREE.CircleGeometry(2.45, 32), GRAVEL), gravel, 0, 0.03, 0, p, false);
    gc.rotation.x = -Math.PI / 2;
    for (let q = 0; q < 4; q++) {
      const a0 = q * Math.PI / 2 + 0.22;
      const a1 = (q + 1) * Math.PI / 2 - 0.22;
      const soil = add(paint(new THREE.RingGeometry(1.35, 2.3, 10, 1, a0, a1 - a0), SOIL), gravel, 0, 0.045, 0, p, false);
      soil.rotation.x = -Math.PI / 2;
      // Brick edging round each bed.
      for (let k = 0; k <= 10; k++) {
        const a = a0 + ((a1 - a0) * k) / 10;
        for (const r of [1.33, 2.32]) {
          const b = add(new THREE.BoxGeometry(0.22, 0.08, 0.06), brickMat, Math.cos(a) * r, 0.05, -Math.sin(a) * r, p, false);
          b.rotation.y = a + Math.PI / 2;
        }
      }
      // Planting: lavender, kangaroo paws, paper daisies and roses, round the bed.
      for (let k = 0; k < 9; k++) {
        const a = a0 + ((a1 - a0) * (k + 0.5)) / 9;
        const r = k % 2 ? 1.65 : 2.0;
        const x = Math.cos(a) * r;
        const z = -Math.sin(a) * r;
        const kind = (k + q) % 4;
        if (kind === 0) {
          // Lavender: a grey-green mound with purple spikes.
          const m = dab(new THREE.SphereGeometry(0.22, 7, 5), LEAF_G, x, 0.14, z, p, false);
          m.scale.y = 0.7;
          for (let s = 0; s < 7; s++) dab(new THREE.CylinderGeometry(0.018, 0.012, 0.2, 4), LAVENDER, x + (R() - 0.5) * 0.3, 0.38, z + (R() - 0.5) * 0.3, p, false);
        } else if (kind === 1) {
          // Kangaroo paw: strappy leaves and tall red or yellow-green paws.
          cross(saltCard, 0.4, 0.35, x, 0.05, z, R() * 3, 0, p);
          for (let s = 0; s < 4; s++) {
            const sx = x + (R() - 0.5) * 0.2;
            const sz = z + (R() - 0.5) * 0.2;
            dab(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 3), LEAF, sx, 0.35, sz, p, false);
            dab(new THREE.ConeGeometry(0.05, 0.16, 5), s % 2 ? RED : YELLOW, sx, 0.75, sz, p, false);
          }
        } else if (kind === 2) {
          cross(daisyCard, 0.45, 0.4, x, 0.05, z, R() * 3, 0, p);
          for (let s = 0; s < 5; s++) dab(new THREE.SphereGeometry(0.05, 5, 4), s % 2 ? WHITE : PINK, x + (R() - 0.5) * 0.3, 0.22, z + (R() - 0.5) * 0.3, p, false).material = flowerBlobMat;
        } else {
          cross(roseLeafCard, 0.55, 0.55, x, 0.05, z, R() * 3, 0, p);
          cross(roseCard, 0.4, 0.35, x, 0.35, z, R() * 3, 0, p);
          dab(new THREE.SphereGeometry(0.22, 7, 5), LEAF_D, x, 0.25, z, p, false).material = flowerBlobMat;
        }
      }
    }
    // The sundial: a sandstone pedestal with a brass dial.
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 12), stoneMat, 0, 0.06, 0, p);
    add(new THREE.CylinderGeometry(0.15, 0.19, 0.75, 10), stoneMat, 0, 0.5, 0, p);
    add(new THREE.CylinderGeometry(0.27, 0.22, 0.08, 12), stoneMat, 0, 0.91, 0, p);
    dab(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 20), BRASS, 0, 0.96, 0, p, false, palShiny);
    const gn = dab(new THREE.BoxGeometry(0.012, 0.16, 0.18), BRASS, 0, 1.02, 0, p, false, palShiny);
    gn.rotation.x = 0.55;
    contactShadow(p, 0, 0, 0.45, 0.45, 0.4);
  }

  // ---- A long border along the inside of the front wall ----
  for (let x = W.x0 + 0.7; x < W.x1 - 0.6; x += 0.62) {
    if (Math.abs(x - 8.95) < 1.3 || Math.abs(x - 6.05) < 0.8) continue; // the front gate and the farmer's spot
    if (x > 15.2 && x < 18.8) continue; // the trampoline
    const z = W.z1 - 0.42 + (R() - 0.5) * 0.12;
    const y = heightAt(x, z);
    const kind = Math.floor(R() * 5);
    if (kind === 0) cross(saltCard, 0.6, 0.5, x, y, z);
    else if (kind === 1) { cross(roseLeafCard, 0.6, 0.6, x, y, z); cross(roseCard, 0.45, 0.4, x, y + 0.3, z); }
    else if (kind === 2) cross(daisyCard, 0.5, 0.45, x, y, z);
    else if (kind === 3) {
      for (let s = 0; s < 3; s++) {
        const sx = x + (R() - 0.5) * 0.25;
        dab(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 3), LEAF, sx, y + 0.37, z, g, false);
        dab(new THREE.ConeGeometry(0.05, 0.16, 5), RED, sx, y + 0.8, z, g, false);
      }
      cross(saltCard, 0.4, 0.35, x, y, z);
    } else {
      // Agapanthus: a clump of strappy leaves and blue globes.
      cross(saltCard, 0.5, 0.4, x, y, z);
      for (let s = 0; s < 2; s++) {
        const sx = x + (R() - 0.5) * 0.3;
        dab(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 3), LEAF, sx, y + 0.32, z, g, false);
        dab(new THREE.IcosahedronGeometry(0.09, 0), BLUE, sx, y + 0.68, z, g, false);
      }
    }
    const m = dab(new THREE.SphereGeometry(0.2, 6, 4), kind === 0 ? LEAF_G : LEAF_D, x, y + 0.12, z, g, false);
    m.scale.y = 0.65;
    m.material = flowerBlobMat;
  }
  // Flagstones from the front gate up to the cottage's gate.
  for (let z = W.z1 - 0.3; z > -2.0; z -= 0.62) {
    const x = 8.95 + (R() - 0.5) * 0.12;
    const f = add(new THREE.CylinderGeometry(0.3 + R() * 0.06, 0.32, 0.05, 7), stoneMat, x, heightAt(x, z) + 0.02, z, g, false);
    f.rotation.y = R() * 3;
  }

  // ---- A bird bath by the pond ----
  {
    const p = place(3.4, -11.0);
    add(new THREE.CylinderGeometry(0.2, 0.26, 0.1, 10), stoneMat, 0, 0.05, 0, p);
    add(new THREE.CylinderGeometry(0.08, 0.12, 0.7, 8), stoneMat, 0, 0.45, 0, p);
    add(new THREE.CylinderGeometry(0.36, 0.1, 0.14, 14), stoneMat, 0, 0.86, 0, p);
    dab(new THREE.CircleGeometry(0.31, 14), WATER, 0, 0.93, 0, p, false, palShiny).rotation.x = -Math.PI / 2;
    contactShadow(p, 0, 0, 0.4, 0.4, 0.4);
  }

  // ---- The trampoline: a faded blue pad, a black mat, galvanised legs ----
  {
    const p = place(17.0, 0.4, 0.3);
    const TH = 0.82;
    dab(new THREE.CircleGeometry(1.45, 28), MAT, 0, TH - 0.02, 0, p, false).rotation.x = -Math.PI / 2;
    const pad = dab(new THREE.TorusGeometry(1.53, 0.13, 6, 32), PAD, 0, TH, 0, p);
    pad.rotation.x = Math.PI / 2;
    pad.scale.z = 0.4;
    const fr = dab(new THREE.TorusGeometry(1.6, 0.025, 4, 32), GALV, 0, TH - 0.07, 0, p, false, palShiny);
    fr.rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const a1 = a - 0.22;
      const a2 = a + 0.22;
      const t1 = new THREE.Vector3(Math.cos(a1) * 1.6, TH - 0.07, Math.sin(a1) * 1.6);
      const t2 = new THREE.Vector3(Math.cos(a2) * 1.6, TH - 0.07, Math.sin(a2) * 1.6);
      const g1 = new THREE.Vector3(Math.cos(a1) * 1.62, 0.02, Math.sin(a1) * 1.62);
      const g2 = new THREE.Vector3(Math.cos(a2) * 1.62, 0.02, Math.sin(a2) * 1.62);
      const leg = (a, b) => {
        const d = new THREE.Vector3().subVectors(b, a);
        const m = dab(new THREE.CylinderGeometry(0.022, 0.022, d.length(), 5), GALV, 0, 0, 0, p, false, palShiny);
        m.position.copy(a).addScaledVector(d, 0.5);
        m.quaternion.setFromUnitVectors(up, d.normalize());
      };
      leg(t1, g1);
      leg(t2, g2);
      leg(g1, g2);
    }
    contactShadow(p, 0, 0, 1.7, 1.7, 0.4);
  }

  // ---- A cast-iron bench facing the sundial ----
  {
    const p = place(1.0, 3.05, Math.PI);
    for (const x of [-0.6, 0.6]) {
      add(new THREE.BoxGeometry(0.05, 0.42, 0.45), iron, x, 0.21, 0, p, false);
      add(new THREE.BoxGeometry(0.05, 0.45, 0.05), iron, x, 0.65, 0.22, p, false);
      add(new THREE.TorusGeometry(0.12, 0.015, 4, 10), iron, x, 0.25, 0, p, false).rotation.y = Math.PI / 2;
    }
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(1.35, 0.03, 0.09), timber, 0, 0.44, -0.16 + k * 0.11, p, false);
    for (let k = 0; k < 3; k++) {
      const s = add(new THREE.BoxGeometry(1.35, 0.08, 0.025), timber, 0, 0.58 + k * 0.11, 0.23, p, false);
      s.rotation.x = -0.12;
    }
    contactShadow(p, 0, 0, 0.8, 0.35, 0.4);
  }

  // ---- A pair of rusty iron emus, made from old roofing and fencing wire ----
  const emu = (x, z, ry, bend = 0) => {
    const p = place(x, z, ry);
    const body = dab(new THREE.SphereGeometry(0.36, 9, 7), RUST, 0, 1.0, 0, p, true, palShiny);
    body.scale.set(1.25, 0.8, 0.75);
    // Tail feathers: rough tin flaps.
    for (let k = 0; k < 4; k++) {
      const f = dab(new THREE.BoxGeometry(0.22, 0.03, 0.16), RUST, -0.42, 0.98 - k * 0.06, (k - 1.5) * 0.08, p, false, palShiny);
      f.rotation.z = 0.5 + k * 0.08;
    }
    const neckBase = new THREE.Vector3(0.32, 1.12, 0);
    const neckTop = new THREE.Vector3(0.45 + bend * 0.2, 1.7 - bend * 0.5, 0);
    const d = new THREE.Vector3().subVectors(neckTop, neckBase);
    const neck = dab(new THREE.CylinderGeometry(0.035, 0.06, d.length(), 6), RUST, 0, 0, 0, p, false, palShiny);
    neck.position.copy(neckBase).addScaledVector(d, 0.5);
    neck.quaternion.setFromUnitVectors(up, d.normalize());
    dab(new THREE.SphereGeometry(0.07, 7, 5), RUST, neckTop.x, neckTop.y, 0, p, false, palShiny);
    const beak = dab(new THREE.ConeGeometry(0.03, 0.13, 5), RUST, neckTop.x + 0.09, neckTop.y - 0.02, 0, p, false, palShiny);
    beak.rotation.z = -Math.PI / 2;
    for (const s of [-0.1, 0.1]) {
      const kn = new THREE.Vector3(0.02, 0.45, s);
      for (const [a, b] of [[new THREE.Vector3(0, 0.85, s), kn], [kn, new THREE.Vector3(0.08, 0.02, s)]]) {
        const dd = new THREE.Vector3().subVectors(b, a);
        const l = dab(new THREE.CylinderGeometry(0.018, 0.022, dd.length(), 5), RUST, 0, 0, 0, p, false, palShiny);
        l.position.copy(a).addScaledVector(dd, 0.5);
        l.quaternion.setFromUnitVectors(up, dd.normalize());
      }
    }
    contactShadow(p, 0, 0, 0.5, 0.3, 0.4);
  };
  emu(-2.3, 1.0, 0.4);
  emu(-1.9, 2.55, -0.3, 1);

  bakeGroup(g);
  return { box: GARDEN };
}
