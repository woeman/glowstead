// Long Drink Creek: clear water winding between river gums, a dozen stone-ringed pools on the banks,
// Tilly's punt, Reg's frog survey, and in the end a water wheel six metres across.
import * as THREE from 'three';
import { bakeGroup } from '../util.js';
import { V, rng, fbm, smooth, lerp, PHONE } from './kit.js';

// The middle of the creek at each z. It comes in from the back left and goes out past your right boot.
const mid = (z) => 4.2 * Math.sin(z * 0.105 + 0.35) - z * 0.05 - 0.4;
const off = (x, z) => Math.abs(x - mid(z)) / Math.sqrt(1 + (0.44 * Math.cos(z * 0.105 + 0.35) - 0.05) ** 2);
const WATER = -0.42;
function height(x, z) {
  const d = off(x, z);
  const r = Math.hypot(x, z);
  const bank = -1.15 * (1 - smooth(1.5, 3.1, d));
  const land = smooth(7, 42, d) * 2.6 + fbm(x * 0.06, z * 0.06, 3) * 1.6 * smooth(4, 24, d) + fbm(x * 0.35, z * 0.35, 2) * 0.12;
  return lerp(bank + land, -1.05, smooth(90, 145, r));
}
// Beds: four on the near bank to start, four that Tilly's punt opens, four over the stepping stones.
const POOLS = [[-1.9, 6.4], [-3.6, 4.2], [-2.2, 2.2], [-4.4, 0.6], [6.6, 5.2], [8.3, 3.0], [6.9, 0.6], [8.9, -1.2], [-4.4, -3.8], [-6.6, -5.4], [-5.2, -7.6], [-7.6, -9.4]];

export function build({ kit, gum, lamps, contactShadow }) {
  const { M, root, std, mine, add, block, stick, ball, sign, halo, pool, rope, sag, deck } = kit;
  const R = rng(1957);
  const grassK = PHONE ? 0.55 : 1;
  const inPool = (x, z, r = 1.0) => POOLS.some(([a, b]) => Math.hypot(a - x, b - z) < r);

  const cGrass = new THREE.Color('#6f8f3a');
  const cLush = new THREE.Color('#4f7f30');
  const cDry = new THREE.Color('#a8885a');
  const cRed = new THREE.Color('#b0714e');
  const cSand = new THREE.Color('#c8a878');
  const cDeep = new THREE.Color('#4a5a42');
  const c = new THREE.Color();
  kit.terrain(height, (x, z, y) => {
    const d = off(x, z);
    const n = fbm(x * 0.11 + 7, z * 0.11, 3);
    c.copy(cLush).lerp(cGrass, smooth(4, 11, d + n * 6)).lerp(cDry, smooth(22, 44, d + n * 14)).lerp(cRed, smooth(42, 80, d + n * 20));
    const sand = 1 - smooth(2.5, 3.5, d + n * 0.6);
    c.lerp(cSand, sand).lerp(cDeep, smooth(-0.5, -1.0, y) * sand);
    return [c, sand];
  }, { a: 'dirt', b: 'creek-sand', sa: 0.45, sb: 0.42 });

  // ---- The water: a ribbon down the middle, and a disc in every pool ----
  const water = kit.waterMat({ color: '#2f7a74', opacity: 0.8 });
  const N = 90;
  const pos = [];
  const uv = [];
  const ix = [];
  for (let i = 0; i <= N; i++) {
    const z = lerp(48, -88, i / N);
    for (const s of [-1, 1]) { pos.push(mid(z) + s * 3.4, WATER, z); uv.push(s * 0.9, z * 0.27); }
    if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  wg.setIndex(ix);
  wg.computeVertexNormals();
  const creek = new THREE.Mesh(wg, water);
  creek.receiveShadow = true;
  root.add(creek);
  const beds = POOLS.map(([x, z]) => ({ x, z, y: Math.max(...[0, 1, 2, 3, 4, 5].map((k) => height(x + Math.cos(k) * 0.7, z + Math.sin(k) * 0.7))) + 0.05, s: 1.12 }));
  const disc = new THREE.CircleGeometry(0.82, PHONE ? 20 : 30).rotateX(-Math.PI / 2);
  kit.scatter(disc, water, beds.map((b) => [b.x, b.y, b.z, 1]));
  kit.scatter(disc, mine(std({ color: '#3a3424' })), beds.map((b) => [b.x, b.y - 0.035, b.z, 1]));
  const rim = [];
  for (const b of beds) for (let k = 0; k < 17; k++) { const a = (k / 17) * 6.283; const s = 0.13 + R() * 0.09; rim.push([b.x + Math.cos(a) * 0.86, b.y - 0.02, b.z + Math.sin(a) * 0.86, s, R() * 6, ['#ffffff', '#f0e0d0', '#ffe0c8', '#e8e0d8'][k % 4]]); }
  kit.stones(rim, 'river-rocks', '#fff0dc', { repeat: 0.35 });
  for (const b of beds) contactShadow(b.x, b.y - 0.1, b.z, 1.35, 1.35, 0.5);

  // ---- Boulders and pebbles in and beside the creek ----
  const rocks = [];
  for (let i = 0; i < (PHONE ? 90 : 150); i++) {
    const z = lerp(18, -44, R());
    const s = R() < 0.14 ? 0.35 + R() * 0.45 : 0.08 + R() * 0.16;
    const x = mid(z) + (R() < 0.5 ? -1 : 1) * (1.5 + R() * 1.9);
    if (!inPool(x, z, 1.2)) rocks.push([x, height(x, z) + s * 0.1, z, s, R() * 6, ['#fff4e4', '#e8d8c8', '#f8dcc4'][i % 3]]);
  }
  kit.stones(rocks, 'river-rocks', '#ffffff', { repeat: 0.5 });

  // ---- Everything green ----
  const land = (lo, hi) => (x, z) => { const d = off(x, z); return d > lo && d < hi && !inPool(x, z, 1.05); };
  const tones = ['#8ab04a', '#9cc05a', '#7a9e3e', '#a8b85a'];
  const put = (pts, s, tall = 1) => pts.map(([x, z], i) => [x, height(x, z), z, s * (0.75 + R() * 0.6), R() * 6, tones[i % 4], tall]);
  kit.grass(put(kit.spread(R, 4600 * grassK, [-15, 17, -20, 15], land(2.7, 14)), 1.15));
  kit.grass(put(kit.spread(R, 1100 * grassK, [-26, 26, -46, -18], land(2.7, 22)), 2.2), { h: 0.3 });
  kit.tufts('grass-green', 0.55, 0.5, kit.spread(R, 1500 * grassK, [-24, 25, -40, 15], land(2.9, 20)).map(([x, z]) => [x, height(x, z), z, 0.8 + R() * 0.8, R() * 6]), { tint: '#dcecc8' });
  kit.tufts('grass-dry', 0.6, 0.55, kit.spread(R, 700 * grassK, [-60, 60, -80, 20], land(17, 60)).map(([x, z]) => [x, height(x, z), z, 1 + R() * 1.2, R() * 6]), { tint: '#f0e4cc' });
  kit.tufts('daisies', 0.4, 0.34, kit.spread(R, 220, [-14, 16, -16, 13], land(3.2, 12)).map(([x, z]) => [x, height(x, z), z, 0.8 + R() * 0.5, R() * 6]));
  kit.tufts('saltbush', 1.1, 0.8, kit.spread(R, 110, [-55, 55, -75, 14], land(16, 60)).map(([x, z]) => [x, height(x, z), z, 0.8 + R() * 0.9, R() * 6]), { n: 3 });
  // Reeds where the water meets the bank, in drifts, with brown heads.
  const reeds = [];
  for (let i = 0; i < 330 * grassK; i++) {
    const z = lerp(16, -48, R());
    if (fbm(z * 0.3, 3, 2) < -0.04 || Math.abs(z - 3.6) < 1.7 || Math.abs(z + 2.8) < 0.9) continue;
    const s = R() < 0.5 ? -1 : 1;
    const x = mid(z) + s * (2.35 + R() * 0.65);
    if (!inPool(x, z, 1.1)) reeds.push([x, height(x, z) - 0.05, z, 0.8 + R() * 0.5, R() * 6, ['#ffffff', '#f0f4c8', '#d8e8c0'][i % 3], 1]);
  }
  kit.rushes(reeds);
  // Lily pads along the slow side.
  const pads = [];
  for (let i = 0; i < 120; i++) { const z = lerp(12, -34, R()); if (fbm(z * 0.4, 9, 2) < 0) continue; pads.push([mid(z) + (0.7 + R() * 1.3) * (Math.sin(z * 0.2) > 0 ? 1 : -1), WATER + 0.012, z, 0.8 + R() * 0.8, R() * 6, ['#5a8a3a', '#6f9a44', '#4a7a34'][i % 3]]); }
  kit.scatter(new THREE.CircleGeometry(0.17, 14, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), mine(std({ roughness: 0.45, side: THREE.DoubleSide })), pads);

  // River gums, leaning over to look at themselves.
  const GUMS = [[-10.5, -3.5, 1.35, 21], [12.6, -7.5, 1.5, 34], [-12.5, -15, 1.6, 47], [5.5, -19, 1.45, 58], [-7, -30, 1.5, 63], [15, -26, 1.7, 71], [13.8, 7.5, 1.3, 83], [-20, -36, 1.7, 95], [6, -42, 1.6, 102], [-13.5, 9.5, 1.2, 118]];
  for (const [x, z, s, seed] of PHONE ? GUMS.slice(0, 8) : GUMS) gum(root, x, height(x, z), z, s, seed, true);
  // A fallen one, for sitting on.
  const log = new THREE.Group();
  stick(log, V(0, 0.22, 0), V(3.4, 0.3, 0.7), 0.24, M.timber, 10);
  stick(log, V(2.6, 0.3, 0.5), V(3.5, 1.0, 0.1), 0.08, M.timber);
  log.position.set(9.6, height(10.6, 7.4), 7.0);
  root.add(log);

  // ---- Reg's camp: a chair, a table, a clipboard and thirty-eight years of frogs ----
  const camp = new THREE.Group();
  const cx = -7.4;
  const cz = 2.9;
  camp.position.set(cx, height(cx, cz), cz);
  camp.rotation.y = 0.75;
  const canvas = mine(std({ color: '#7a8450', side: THREE.DoubleSide }));
  // The tent
  const tent = new THREE.BufferGeometry();
  tent.setAttribute('position', new THREE.Float32BufferAttribute([-1.1, 0, -1.4, 0, 1.6, -1.4, 0, 1.6, 0.9, -1.1, 0, -1.4, 0, 1.6, 0.9, -1.1, 0, 0.9, 1.1, 0, -1.4, 0, 1.6, 0.9, 0, 1.6, -1.4, 1.1, 0, -1.4, 1.1, 0, 0.9, 0, 1.6, 0.9, -1.1, 0, -1.4, 1.1, 0, -1.4, 0, 1.6, -1.4, 0.15, 0, 0.92, 1.1, 0, 0.9, 0, 1.6, 0.9], 3));
  tent.computeVertexNormals();
  add(camp, tent, canvas, -0.9, 0, -1.6);
  stick(camp, V(-0.9, 0, -0.68), V(-0.9, 1.7, -0.68), 0.03, M.timber);
  for (const s of [-1, 1]) rope(camp, [V(-0.9, 1.6, -0.7), V(-0.9 + s * 1.0, 0.02, 0.5)], 0.008, M.cream, { seg: 2, sides: 4 });
  // Table, thermos, jars, lamp
  block(camp, 1.1, 0.05, 0.6, M.timber, 1.0, 0.68, -0.2);
  for (const [a, b] of [[0.55, -0.42], [1.45, -0.42], [0.55, 0.02], [1.45, 0.02]]) stick(camp, V(a, 0, b), V(a, 0.68, b), 0.025, M.timber, 6);
  add(camp, new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10), M.red, 0.68, 0.83, -0.28);
  add(camp, new THREE.CylinderGeometry(0.045, 0.05, 0.06, 10), M.cream, 0.68, 0.98, -0.28);
  for (let i = 0; i < 3; i++) add(camp, new THREE.CylinderGeometry(0.05, 0.05, 0.12, 9), M.glass, 0.95 + i * 0.16, 0.765, -0.3 + (i % 2) * 0.08).castShadow = false;
  add(camp, new THREE.CylinderGeometry(0.06, 0.08, 0.14, 10), M.bulb, 1.42, 0.79, -0.1);
  ball(camp, 0.05, M.dark, 1.42, 0.9, -0.1, 0.5);
  halo(camp, 0.9, 1.42, 0.82, 0);
  pool(camp, 2.2, 1.2, 0.3, 0.1);
  // Canvas chair
  for (const s of [-1, 1]) { stick(camp, V(1 + s * 0.24, 0, 0.45), V(1 + s * 0.24, 0.46, 0.95), 0.018, M.timber, 5); stick(camp, V(1 + s * 0.24, 0, 0.95), V(1 + s * 0.24, 0.95, 0.5 + 0.62), 0.018, M.timber, 5); }
  add(camp, new THREE.PlaneGeometry(0.48, 0.45).rotateX(-Math.PI / 2 + 0.1), M.stripe, 1, 0.44, 0.72);
  add(camp, new THREE.PlaneGeometry(0.48, 0.42).rotateX(-0.2), M.stripe, 1, 0.74, 1.05);
  // The tally
  stick(camp, V(2.3, 0, 0.1), V(2.3, 1.5, 0.1), 0.035, M.timber);
  sign(camp, 1.05, 0.95, [['FROG SURVEY', 0.17], ['since 1988', 0.1], ['Frogs: 4,112', 0.16, '#ffe9a0'], ['Other:', 0.16, '#ffe9a0']], { bg: '#3a4a34', x: 2.3, y: 1.25, z: 0.14, lit: true });
  root.add(camp);
  contactShadow(cx - 0.3, height(cx, cz), cz - 0.6, 2.4, 2, 0.5);

  // ---- Tilly's punt, which was always here, going over and back ----
  const PZ = 3.6;
  const punt = new THREE.Group();
  const hull = new THREE.BoxGeometry(2.3, 0.26, 1.05, 8, 1, 1);
  const hp = hull.attributes.position;
  for (let i = 0; i < hp.count; i++) { const k = Math.abs(hp.getX(i)) / 1.15; hp.setY(i, hp.getY(i) + (hp.getY(i) < 0 ? 0.17 * k ** 4 : 0.05 * k ** 3)); }
  hull.computeVertexNormals();
  add(punt, hull, M.green, 0, 0.08, 0);
  for (let i = 0; i < 8; i++) block(punt, 0.22, 0.03, 0.92, M.timber, -0.87 + i * 0.25, 0.22, 0);
  for (const s of [-1, 1]) block(punt, 2.2, 0.07, 0.06, M.cream, 0, 0.27, s * 0.52);
  block(punt, 0.32, 0.3, 0.7, M.timber, -0.55, 0.38, 0);
  add(punt, new THREE.TorusGeometry(0.17, 0.05, 7, 14), M.red, 0.95, 0.42, 0.2, 0.9);
  stick(punt, V(0.5, 0.24, -0.3), V(0.62, 2.5, -0.42), 0.025, M.timber, 6);
  const flag = add(punt, new THREE.PlaneGeometry(0.4, 0.24, 4, 1).translate(0.2, 0, 0), M.stripe, 0.62, 2.3, -0.42);
  flag.userData.keep = true;
  punt.position.set(mid(PZ), WATER, PZ);
  root.add(punt);
  const ya = height(mid(PZ) - 3.3, PZ);
  for (const s of [-1, 1]) stick(root, V(mid(PZ) + s * 3.3, ya - 0.4, PZ - 0.75), V(mid(PZ) + s * 3.3, 0.85, PZ - 0.75), 0.06, M.timber);
  rope(root, sag(V(mid(PZ) - 3.3, 0.7, PZ - 0.75), V(mid(PZ) + 3.3, 0.7, PZ - 0.75), 0.16), 0.014, M.cream, { seg: 12, sides: 4 });

  // ---- A few dragonflies, and fireflies after dark ----
  const flies = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.1), mine(new THREE.MeshBasicMaterial({ map: kit.T.glow, color: '#d8ff8a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })), 46);
  flies.frustumCulled = false;
  const fly = Array.from({ length: 46 }, () => { const z = lerp(12, -20, R()); return [mid(z) + (R() - 0.5) * 14, 0.4 + R() * 1.4, z, R() * 9]; });
  root.add(flies);
  const m4 = new THREE.Matrix4();

  // ---- Secrets ----
  const secrets = {
    bottle: { x: mid(8.2) - 2.35, z: 8.2, size: 1.6 },
    thong: { x: mid(-1.0) + 2.75, z: -1.0, size: 1.6 },
    bell: { x: mid(5.6) + 0.9, z: 5.6, size: 1.8 },
    other: { x: mid(-6.4) + 0.4, z: -6.4, size: 2 },
    tinboat: { x: mid(-10.6) + 2.0, z: -10.6, size: 2.2 },
    peg: { x: -9.0, z: -1.2, size: 1.8 },
  };
  for (const k of Object.keys(secrets)) { const p = secrets[k]; p.y = Math.max(height(p.x, p.z), k === 'peg' || k === 'thong' ? -9 : WATER); }
  const obj = (k, ry = 0) => { const g = new THREE.Group(); g.position.set(secrets[k].x, secrets[k].y, secrets[k].z); g.rotation.y = ry; root.add(g); return g; };
  const bottle = obj('bottle', 0.8);
  const bg = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.052, 0.17], [0.018, 0.23], [0.018, 0.29], [0, 0.29]].map(([a, b]) => new THREE.Vector2(a, b)), 12).rotateZ(1.3);
  add(bottle, bg, mine(new THREE.MeshStandardMaterial({ color: '#5ab88a', roughness: 0.1, transparent: true, opacity: 0.6 })), 0.12, 0.03, 0);
  add(bottle, new THREE.CylinderGeometry(0.02, 0.02, 0.13, 7).rotateZ(1.3), M.cream, 0.02, 0.06, 0);
  const thong = obj('thong', 2.2);
  const sole = new THREE.CapsuleGeometry(0.055, 0.17, 4, 10).rotateX(Math.PI / 2).scale(1, 0.25, 1);
  add(thong, sole, mine(std({ color: '#2f8ac0' })), 0, 0.03, 0);
  rope(thong, [V(-0.05, 0.04, 0.02), V(-0.015, 0.075, -0.05), V(0, 0.04, -0.09), V(0.015, 0.075, -0.05), V(0.05, 0.04, 0.02)], 0.008, M.cream, { seg: 12 });
  const bell = obj('bell');
  bell.userData.keep = true;
  add(bell, new THREE.LatheGeometry([[0, 0.2], [0.05, 0.19], [0.075, 0.1], [0.12, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 14), M.brass, 0, -0.16, 0);
  // Reg's "Other"
  const plat = obj('other');
  const fur = mine(std({ color: '#5a4030', roughness: 0.6 }));
  const bill = mine(std({ color: '#3a3438', roughness: 0.35 }));
  const body = add(plat, new THREE.SphereGeometry(0.14, 14, 10).scale(1.9, 0.62, 1), fur);
  body.position.y = 0.0;
  ball(plat, 0.085, fur, 0.29, 0.03, 0, 0.8);
  add(plat, new THREE.SphereGeometry(0.06, 10, 6).scale(1.5, 0.28, 1.05), bill, 0.41, 0.015, 0);
  add(plat, new THREE.SphereGeometry(0.08, 10, 6).scale(1.7, 0.3, 0.9), fur, -0.35, 0.01, 0);
  for (const s of [-1, 1]) ball(plat, 0.012, M.dark, 0.34, 0.075, s * 0.045);
  plat.visible = false;
  secrets.other.thing = plat;
  const tin = obj('tinboat', 0.5);
  const tb = new THREE.SphereGeometry(0.62, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.7, 0.62, 0.85);
  add(tin, tb, M.steel, 0, -0.06, 0);
  block(tin, 1.7, 0.05, 0.05, M.steel, 0, 0.33, 0);
  const peg = obj('peg', 0.4);
  const pg = block(peg, 0.13, 0.62, 0.1, M.timber, 0, 0.26, 0);
  pg.rotation.z = 0.12;
  sign(peg, 0.3, 0.16, [['N + J', 0.5], ['1957', 0.36]], { bg: '#b8a48a', ink: '#3a2a1c', x: -0.01, y: 0.42, z: 0.058, frame: false });

  // ---- What gets built ----
  const by = (x, z, up = 0) => ({ x, z, y: height(x, z) + up });
  const lx = mid(PZ) + 3.0;
  const builds = {
    punt: { ...by(lx + 0.6, PZ), y: 0.0, ry: 0, size: 4, r: 1.5, tag: 2.4, make(g) {
      deck(g, 1.7, 3.0, M.timber, -0.7, 0.02, 0, Math.PI / 2);
      for (const x of [-2.0, -0.6, 0.6]) for (const z of [-0.8, 0.8]) stick(g, V(x, -1.2, z), V(x, x < -1.5 ? 0.75 : 0.1, z), 0.07, M.timber);
      // A little shelter with a curved roof, a bench, and the bell.
      for (const [x, z] of [[0.9, -1.1], [2.5, -1.1], [0.9, -2.2], [2.5, -2.2]]) stick(g, V(x, -0.2, z), V(x, 2.1, z), 0.05, M.green);
      kit.sheet(g, 2.1, -0.8, 2.12, -2.5, 2.5, M.redRoof).position.x = 1.7;
      block(g, 1.4, 0.06, 0.36, M.timber, 1.7, 0.5, -1.95);
      block(g, 1.4, 0.5, 0.05, M.timber, 1.7, 0.85, -2.15);
      sign(g, 1.7, 0.5, [['TILLY’S LANDING', 0.44], ['Crossings: When', 0.26]], { x: 1.7, y: 1.95, z: -0.86, lit: true });
      stick(g, V(-0.1, 0, -0.95), V(-0.1, 1.9, -0.95), 0.05, M.green);
      stick(g, V(-0.1, 1.85, -0.95), V(-0.1, 1.85, -0.6), 0.025, M.green);
      add(g, new THREE.LatheGeometry([[0, 0.22], [0.05, 0.21], [0.08, 0.1], [0.13, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 14), M.brass, -0.1, 1.58, -0.62);
      for (const x of [0.7, 2.7]) kit.pot(g, x, -0.65, 1);
      add(g, new THREE.SphereGeometry(0.13, 12, 9), M.bulb, 1.7, 2.02, -1.5);
      halo(g, 1.3, 1.7, 1.9, -1.4);
      pool(g, 2.6, 1.6, -0.6, 0.12);
    } },
    stones: { x: mid(-2.8), y: WATER, z: -2.8, ry: 0, size: 3.2, r: 1.6, tag: 1.1, make(g) {
      const stone = mine(std({ color: '#c8bcae', roughness: 0.8 }));
      const frog = mine(std({ color: '#6fbf3a', roughness: 0.35, emissive: '#3a8a10', emissiveIntensity: 0.15 }));
      for (let i = 0; i < 6; i++) {
        const x = -2.5 + i;
        const s = add(g, new THREE.CylinderGeometry(0.34, 0.4, 0.5, 9), stone, x, -0.12, Math.sin(i * 2) * 0.2, i);
        s.scale.set(1.1, 1, 0.9);
        if (i === 2 || i > 3) { const f = (dx, dy, dz, r, sy) => ball(g, r, frog, x + dx, 0.14 + dy, Math.sin(i * 2) * 0.2 + dz, sy, 9); f(0, 0.05, 0, 0.085, 0.7); f(0.06, 0.1, 0, 0.055, 0.8); f(0.07, 0.145, 0.03, 0.02, 1); f(0.07, 0.145, -0.03, 0.02, 1); f(-0.03, 0.01, 0.075, 0.05, 0.5); f(-0.03, 0.01, -0.075, 0.05, 0.5); }
      }
    } },
    fox: { x: -9.4, y: height(-9.4, -8.6), z: -8.6, ry: 0, size: 5, r: 1.4, tag: 4.2, turn: 0.5, make(g) {
      const oy = height(-9.4, -8.6);
      const bx = 20.6;
      const bz = 12.4;
      const far = V(bx, height(-9.4 + bx, -8.6 + bz) - oy, bz);
      const pole = (p) => {
        for (const [dx, dz] of [[-0.45, -0.3], [0.45, -0.3], [0, 0.5]]) stick(g, V(p.x + dx * 1.6, p.y - 0.2, p.z + dz * 1.6), V(p.x + dx * 0.2, p.y + 4.3, p.z + dz * 0.2), 0.08, M.timber);
        add(g, new THREE.TorusGeometry(0.2, 0.05, 7, 14), M.steel, p.x, p.y + 4.35, p.z, 0.5);
      };
      pole(V(0, 0, 0));
      pole(far);
      const a = V(0, 4.35, 0);
      const b = far.clone().setY(far.y + 4.35);
      const line = sag(a, b, 0.7, 14);
      rope(g, line, 0.018, M.dark, { seg: 28, sides: 4 });
      deck(g, 1.7, 1.7, M.timber, 0.2, 0.25, 0.2, 0.4);
      sign(g, 1.0, 0.5, [['FLYING FOX', 0.36], ['Crops only. Sit.', 0.24]], { x: 0.2, y: 1.45, z: 0.72, ry: 0.3 });
      const crate = new THREE.Group();
      crate.userData.keep = true;
      for (const s of [-1, 1]) { block(crate, 0.8, 0.34, 0.04, M.timber, 0, -0.72, s * 0.28); block(crate, 0.04, 0.34, 0.56, M.timber, s * 0.4, -0.72, 0); stick(crate, V(s * 0.36, -0.55, 0), V(0, -0.08, 0), 0.012, M.dark, 4); }
      block(crate, 0.78, 0.03, 0.54, M.timber, 0, -0.88, 0);
      const load = mine(std({ color: '#ffd0a0', emissive: '#ff9a50', emissiveIntensity: 0.25 }));
      for (let i = 0; i < 9; i++) ball(crate, 0.1, load, -0.27 + (i % 3) * 0.27, -0.6 + (i % 2) * 0.05, -0.16 + Math.floor(i / 3) * 0.16, 0.9, 8);
      add(crate, new THREE.TorusGeometry(0.07, 0.02, 6, 12), M.steel);
      g.add(crate);
      bakeGroup(crate);
      const path = new THREE.CatmullRomCurve3(line);
      return (t) => {
        const k = (t * 0.045) % 2;
        const e = k < 1 ? k : 2 - k;
        path.getPointAt(0.03 + 0.94 * (e * e * (3 - 2 * e)), crate.position);
        crate.position.y -= 0.05;
        crate.rotation.z = Math.sin(t * 2.2) * 0.06;
        crate.rotation.y = -Math.atan2(bz, bx);
      };
    } },
    wheel: { x: mid(-14.5) + 0.2, y: WATER, z: -14.5, ry: 0.25, size: 7.5, r: 3.2, tag: 6.2, turn: 0.35, make(g) {
      const RAD = 3;
      const axle = 2.55;
      const w = new THREE.Group();
      w.userData.keep = true;
      const oak = mine(std({ map: kit.T.oldWood.map, color: '#c89868' }));
      for (const z of [-0.5, 0.5]) {
        for (const r of [RAD - 0.12, RAD - 0.8]) add(w, new THREE.TorusGeometry(r, 0.06, 6, PHONE ? 36 : 56), oak, 0, 0, z);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stick(w, V(0, 0, z), V(Math.cos(a) * (RAD - 0.1), Math.sin(a) * (RAD - 0.1), z), 0.05, oak, 6); }
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const p = block(w, 0.75, 0.045, 1.0, i % 6 === 0 ? M.red : i % 6 === 3 ? M.cream : oak, Math.cos(a) * (RAD - 0.42), Math.sin(a) * (RAD - 0.42), 0);
        p.rotation.z = a + 0.3;
      }
      stick(w, V(0, 0, -1.1), V(0, 0, 1.1), 0.13, M.steel, 12);
      add(w, new THREE.CylinderGeometry(0.34, 0.34, 1.2, 14).rotateX(Math.PI / 2), M.dark);
      w.position.y = axle;
      g.add(w);
      bakeGroup(w);
      for (const z of [-1, 1]) {
        for (const s of [-1, 1]) stick(g, V(s * 1.9, -1.2, z), V(s * 0.12, axle + 0.15, z), 0.13, M.timber);
        block(g, 2.6, 0.14, 0.12, M.timber, 0, 0.95, z);
        ball(g, 0.2, M.brass, 0, axle, z * 1.12);
      }
      // The flume, carrying water off on trestles.
      const top = axle + 2.35;
      const L = 13;
      for (let i = 0; i < 4; i++) { const x = -2.8 - i * 3.2; for (const z of [-1, 1]) stick(g, V(x + 0.2, -0.6, z * 0.8), V(x, top - 0.25 - i * 0.12, z * 0.18), 0.07, M.timber); block(g, 0.1, 0.1, 1.0, M.timber, x + 0.1, 1.9, 0); }
      const fl = new THREE.Group();
      for (const z of [-0.24, 0.24]) block(fl, L, 0.3, 0.05, M.timber, -L / 2, 0.05, z);
      block(fl, L, 0.05, 0.48, M.timber, -L / 2, -0.1, 0);
      add(fl, new THREE.PlaneGeometry(L, 0.43).rotateX(-Math.PI / 2), water, -L / 2, 0.1, 0).castShadow = false;
      fl.position.set(-1.0, top - 0.1, 0);
      fl.rotation.z = 0.04;
      g.add(fl);
      sign(g, 1.7, 0.62, [['THE BIG WHEEL', 0.36], ['Don’t hurry it', 0.24]], { x: 0, y: 1.3, z: 1.1, lit: true });
      // Festoon lights over the top, and spray where the paddles lift out.
      const bulbs = [];
      for (const s of [-1, 1]) { stick(g, V(s * 4.2, -0.3, 1.8), V(s * 4.2, 3.6, 1.8), 0.05, M.timber); const pts = sag(V(s * 4.2, 3.55, 1.8), V(0, 5.9, 1.1), 0.4, 8); rope(g, pts, 0.01, M.dark, { seg: 12, sides: 3 }); bulbs.push(...pts.slice(1)); }
      for (const p of bulbs) { ball(g, 0.055, M.bulb, p.x, p.y - 0.08, p.z, 1, 6); }
      halo(g, 2.4, 0, 3.2, 1.9);
      const drops = new THREE.Points(new THREE.BufferGeometry(), mine(new THREE.PointsMaterial({ map: kit.T.glow, color: '#d8f4f0', size: 0.13, transparent: true, opacity: 0.55, depthWrite: false })));
      const n = PHONE ? 60 : 110;
      const dp = new Float32Array(n * 3);
      const ds = Array.from({ length: n }, () => [R(), R(), R()]);
      drops.geometry.setAttribute('position', new THREE.BufferAttribute(dp, 3));
      drops.frustumCulled = false;
      g.add(drops);
      return (t) => {
        w.rotation.z = -t * 0.32;
        for (let i = 0; i < n; i++) {
          const [a, b, d] = ds[i];
          const k = (t * (0.5 + a * 0.4) + b * 7) % 1;
          const ang = 0.1 + a * 1.9;
          dp[i * 3] = -Math.cos(ang) * (RAD - 0.2) + (d - 0.5) * 0.2;
          dp[i * 3 + 1] = Math.max(0, axle + Math.sin(ang) * (RAD - 0.3) - k * k * 4.5);
          dp[i * 3 + 2] = (d - 0.5) * 1.1;
        }
        drops.geometry.attributes.position.needsUpdate = true;
      };
    } },
  };

  lamps[0].position.set(cx + 0.7, height(cx, cz) + 1.3, cz + 0.2);
  lamps[1].position.set(lx + 2.2, 2, PZ - 1.2);
  lamps[2].position.set(mid(-14.5), 3.6, -12);

  return {
    beds, secrets, builds,
    bound: { x0: -16, x1: 18, z0: -30, z1: 12, y1: 3.2 },
    shadow: V(0.5, 0, -1),
    cams: [
      { name: 'THE CREEK', t: [0.9, 0.6, -3.4], p: [2.4, 6.6, 15.4], pt: [-2.1, 0.6, -1.6], pp: [-0.3, 10.8, 18.4] },
      { name: 'THE LANDING', t: [3.6, 0.5, 1.6], p: [-4.2, 3.4, 11.4], pt: [3.2, 0.2, 2.2], pp: [-3.4, 6, 14.6] },
      { name: 'FAR BANK', t: [-4.6, 0.3, -6.4], p: [3.4, 4.6, 2.4], pt: [-4.8, 0, -6], pp: [3.8, 7.4, 4.2] },
      { name: 'UPSTREAM', t: [-3.4, 1.8, -14.5], p: [1.0, 4.4, 0.5], pt: [-2.6, 1.8, -14.5], pp: [1.2, 6.2, 5] },
    ],
    update(t, { night, built, wind }) {
      const k = Math.sin(t * 0.11);
      punt.position.x = mid(PZ) - 0.85 + 1.0 * Math.sign(k) * Math.min(1, Math.abs(k) * 1.5);
      punt.position.y = WATER + Math.sin(t * 1.3) * 0.012;
      punt.rotation.z = Math.sin(t * 0.9) * 0.012;
      flag.rotation.y = Math.sin(t * 2.4) * 0.35 * wind;
      bell.rotation.z = 0.3 * Math.sin(t * 1.7);
      plat.position.y = secrets.other.y - 0.02 + Math.min(0, Math.sin(t * 0.5) + 0.75) * 0.3;
      plat.rotation.y = 0.6 + Math.sin(t * 0.17) * 0.8;
      flies.material.opacity = night * 0.55;
      flies.visible = night > 0.1;
      if (flies.visible) {
        fly.forEach(([x, y, z, s], i) => { const b = Math.max(0.05, Math.sin(t * 1.4 + s * 4)); m4.makeScale(b, b, b).setPosition(x + Math.sin(t * 0.4 + s) * 0.9, y + Math.sin(t * 0.7 + s * 2) * 0.3, z + Math.cos(t * 0.33 + s) * 0.9); flies.setMatrixAt(i, m4); });
        flies.instanceMatrix.needsUpdate = true;
      }
      lamps[0].intensity = night * 7;
      lamps[1].intensity = built('punt') ? night * 8 : 0;
      lamps[2].intensity = built('wheel') ? night * 16 : 0;
    },
  };
}
