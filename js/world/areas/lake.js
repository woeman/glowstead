// Lake Perhaps: eighty kilometres of salt, a boat waiting for the tide, a dozen brine pans, and in
// the end a lighthouse eleven hundred kilometres from the nearest ship.
import * as THREE from 'three';
import { bakeGroup } from '../util.js';
import { V, rng, fbm, smooth, lerp, PHONE } from './kit.js';

const height = (x, z) => {
  const r = Math.hypot(x, z);
  // The old shore: a low red bank to the right and behind you.
  const shore = smooth(13, 24, x - z * 0.25 + fbm(z * 0.08, 2, 3) * 6);
  return lerp(shore * 2.4 + shore * fbm(x * 0.12, z * 0.12, 3) * 1.2 + fbm(x * 0.5, z * 0.5, 2) * 0.03, -1.02, smooth(95, 148, r));
};
const PANS = [2.9, 0.1, -2.7].flatMap((z) => [-4.2, -1.4, 1.4, 4.2].map((x) => [x, z]));
const JX = 8.4; // the jetty

export function build({ kit, gum, lamps, contactShadow }) {
  const { M, root, std, mine, add, block, stick, ball, sign, halo, pool, rope, sag, deck } = kit;
  const R = rng(1974);
  const inPan = (x, z, g = 1.5) => PANS.some(([a, b]) => Math.abs(a - x) < g && Math.abs(b - z) < g);

  const cSalt = new THREE.Color('#cfc4bb');
  const cPink = new THREE.Color('#cc9a92');
  const cWet = new THREE.Color('#8a9aa2');
  const cRed = new THREE.Color('#b06a48');
  const c = new THREE.Color();
  const wetAt = (x, z) => fbm(x * 0.07 + 11, z * 0.13 + 4, 3) + smooth(30, 70, -z) * 0.35 - smooth(8, 0, Math.hypot(x, z)) * 0.5;
  kit.terrain(height, (x, z, y) => {
    const n = fbm(x * 0.09, z * 0.09, 3);
    const wet = smooth(0.12, 0.3, wetAt(x, z)) * (1 - smooth(0.1, 0.5, y));
    const shore = smooth(0.1, 0.9, y + n * 0.3);
    c.copy(cSalt).lerp(cPink, smooth(-0.05, 0.45, n) * 0.75).lerp(cWet, wet * 0.8).lerp(cRed, Math.max(shore, smooth(105, 145, Math.hypot(x, z))));
    return [c, shore > 0.5 ? 0 : wet * 2];
  }, { a: 'claypan', b: 'claypan', sa: 0.22, sb: 0.09, rough: 0.7, wet: true });

  // ---- Brine pans: low salt walls round still water, every one a slightly different pink ----
  const beds = PANS.map(([x, z]) => ({ x, z, y: 0.07, s: 1.2, r: 1.1 }));
  const wall = new THREE.Group();
  const crust = mine(std({ color: '#ddd2ca', roughness: 0.75 }));
  for (const [x, z] of PANS) for (let k = 0; k < 4; k++) {
    const long = new THREE.BoxGeometry(2.4, 0.22, 0.26, 16, 2, 3);
    const p = long.attributes.position;
    for (let i = 0; i < p.count; i++) { const n = fbm(p.getX(i) * 2.2 + x * 3 + k, p.getZ(i) * 6 + z, 2); p.setY(i, p.getY(i) * (1 + n * 0.7)); p.setZ(i, p.getZ(i) * (p.getY(i) > 0 ? 0.55 : 1.2) + n * 0.09); }
    long.computeVertexNormals();
    const a = (k * Math.PI) / 2;
    add(wall, long, crust, x + Math.sin(a) * 1.15, 0.08, z + Math.cos(a) * 1.15, a);
  }
  root.add(wall);
  bakeGroup(wall);
  const brine = kit.waterMat({ color: '#ffffff', opacity: 0.94, rough: 0.05 });
  const tints = ['#c06a78', '#b47c94', '#5fa098', '#c07c64', '#a06c90', '#68a8a0'];
  kit.scatter(new THREE.PlaneGeometry(2.24, 2.24).rotateX(-Math.PI / 2), brine, beds.map((b, i) => [b.x, 0.075, b.z, 1, 0, tints[i % 6]]));
  // Loose crystals along every edge.
  const bits = [];
  for (const [x, z] of PANS) for (let i = 0; i < 16; i++) { const s = R() < 0.5; const e = (R() < 0.5 ? -1 : 1) * (1.15 + (R() - 0.5) * 0.35); const f = (R() - 0.5) * 2.4; bits.push([x + (s ? e : f), 0.12 + R() * 0.05, z + (s ? f : e), 0.05 + R() * 0.08, R() * 6, i % 4 ? '#ffffff' : '#ffd8d8']); }
  kit.scatter(new THREE.BoxGeometry(1, 1, 1), mine(std({ roughness: 0.25, transparent: true, opacity: 0.92 })), bits, { tilt: 2, cast: false });

  // ---- The shore: spinifex, saltbush and a few stubborn trees ----
  const on = (lo, hi) => (x, z) => { const y = height(x, z); return y > lo && y < hi; };
  const at = (pts, s, v = 0.6) => pts.map(([x, z]) => [x, height(x, z) - 0.03, z, s * (1 - v / 2 + R() * v), R() * 6]);
  kit.tufts('spinifex', 0.95, 0.7, at(kit.spread(R, PHONE ? 260 : 420, [12, 70, -50, 40], on(0.35, 9)), 1, 0.9), { n: 3, tint: '#f0e8d0' });
  kit.tufts('saltbush', 1.2, 0.85, at(kit.spread(R, PHONE ? 120 : 200, [12, 70, -50, 40], on(0.2, 9)), 1.1, 0.8), { n: 3 });
  kit.stones(kit.spread(R, 60, [10, 50, -40, 20], on(0.15, 9)).map(([x, z]) => [x, height(x, z), z, 0.12 + R() ** 3 * 0.9, R() * 6, ['#ffd0b0', '#e8b090'][R() < 0.5 ? 0 : 1]]), 'red-rock', '#f0c0a0', { repeat: 0.5 });
  for (const [x, z, s, seed, live] of [[22, -9, 1.25, 12, true], [25, 3, 1.0, 29, true], [19.5, -21, 1.1, 37, false], [31, -16, 1.4, 44, true]]) gum(root, x, height(x, z) - 0.05, z, s, seed, live);
  // Salt in heaps, waiting for Ned.
  const heap = new THREE.LatheGeometry([[0, 1], [0.12, 0.93], [0.6, 0.42], [1, 0.04], [1.08, -0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 26);
  { const p = heap.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + fbm(p.getX(i) * 3, p.getZ(i) * 3 + p.getY(i) * 2, 3) * 0.22; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } heap.computeVertexNormals(); }
  kit.scatter(heap, crust, [[-7.6, 0, 4.4, 0.8, 1, '#ffffff', 0.8], [-8.9, 0, 3.1, 1.15, 2, '#ffd0d0', 0.8], [-7.5, 0, 2.2, 0.7, 4, '#fff0e8', 0.8], [-9.6, 0, 5.2, 0.9, 0.5, '#ffe0e0', 0.8]], { cast: true });
  for (const [x, z, r] of [[-7.6, 4.4, 1], [-8.9, 3.1, 1.4], [-9.6, 5.2, 1.1]]) contactShadow(x, 0, z, r, r, 0.4);
  const rake = new THREE.Group();
  stick(rake, V(0, 0, 0), V(0, 1.7, 0), 0.02, M.timber, 6);
  block(rake, 0.7, 0.06, 0.05, M.timber, 0, 1.7, 0);
  for (let i = 0; i < 9; i++) stick(rake, V(-0.32 + i * 0.08, 1.7, 0), V(-0.32 + i * 0.08, 1.84, 0.02), 0.008, M.steel, 4);
  rake.position.set(-8.3, 0.0, 3.9);
  rake.rotation.set(0.35, 0.4, 0.2);
  root.add(rake);
  bakeGroup(rake);

  // ---- The Perhaps: Flo's boat, high and dry since 1974 ----
  const boat = new THREE.Group();
  const HL = 4.6;
  const sec = [];
  const hullPos = [];
  const hullIx = [];
  const NS = 22;
  const NP = 9;
  for (let i = 0; i <= NS; i++) {
    const k = i / NS;
    const x = (k - 0.5) * 2 * HL;
    const beam = 1.35 * Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.84)) ** 0.55 * (k > 0.98 ? 0.05 : 1);
    const sheer = 1.25 + 0.55 * (2 * k - 1) ** 2 * (k > 0.5 ? 1.3 : 0.6);
    const keel = 0.18 * smooth(0.75, 1, k) * 3;
    sec.push([x, beam, sheer]);
    for (let j = 0; j < NP; j++) { const a = (j / (NP - 1)) * Math.PI; const y = 1 - Math.sin(a) ** 0.7; hullPos.push(x, lerp(keel, sheer, y), Math.cos(a) * beam * (0.55 + 0.45 * y)); }
    if (i < NS) for (let j = 0; j < NP - 1; j++) { const q = i * NP + j; hullIx.push(q, q + 1, q + NP, q + 1, q + NP + 1, q + NP); }
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(hullPos, 3));
  hull.setAttribute('uv', new THREE.Float32BufferAttribute(hullPos.flatMap((_, i) => (i % 3 === 0 ? [hullPos[i] * 0.4, hullPos[i + 1] * 0.5] : [])), 2));
  hull.setIndex(hullIx);
  hull.computeVertexNormals();
  add(boat, hull, mine(std({ map: M.white.map, color: '#f4ece0', side: THREE.DoubleSide })));
  const trim = (s, dy, r, mat) => rope(boat, sec.map(([x, b, y]) => V(x, y + dy, s * b * (dy < 0 ? 0.985 : 1.01))), r, mat, { seg: 44, sides: 5 });
  for (const s of [-1, 1]) { trim(s, 0, 0.05, M.navy); trim(s, -0.22, 0.045, M.red); }
  const dk = new THREE.Shape(sec.map(([x, b]) => new THREE.Vector2(x, b * 0.97)).concat(sec.slice().reverse().map(([x, b]) => new THREE.Vector2(x, -b * 0.97))));
  add(boat, new THREE.ShapeGeometry(dk).rotateX(-Math.PI / 2), M.timber, 0, 1.12, 0);
  // Wheelhouse, funnel, mast, rails and bunting
  block(boat, 1.7, 1.25, 1.5, M.white, -0.5, 1.75, 0);
  for (const s of [-1, 1]) for (const x of [-1.0, -0.5, 0.0]) add(boat, new THREE.PlaneGeometry(0.38, 0.42), M.window, x, 1.95, s * 0.756, s < 0 ? Math.PI : 0);
  for (const z of [-0.4, 0.4]) add(boat, new THREE.PlaneGeometry(0.5, 0.42), M.window, 0.356, 1.95, z, Math.PI / 2);
  block(boat, 2.1, 0.09, 1.85, M.navy, -0.45, 2.42, 0);
  add(boat, new THREE.CylinderGeometry(0.24, 0.26, 1.15, 16), M.red, -1.0, 3.0, 0);
  add(boat, new THREE.CylinderGeometry(0.255, 0.25, 0.24, 16), M.dark, -1.0, 3.48, 0);
  stick(boat, V(2.1, 1.1, 0), V(2.0, 4.6, 0), 0.05, M.timber);
  stick(boat, V(2.05, 3.6, -0.8), V(2.05, 3.6, 0.8), 0.028, M.timber, 6);
  const two = new Map();
  const flags = [M.red, M.cream, M.navy, M.mint, M.petal];
  const bunt = (a, b, n) => { const pts = sag(a, b, 0.22, n); rope(boat, pts, 0.008, M.cream, { seg: n * 2, sides: 3 }); pts.slice(1, -1).forEach((p, i) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 0, 0, 0.1, 0, 0, 0, -0.24, 0.02], 3)); f.computeVertexNormals(); const m = add(boat, f, sided(flags[i % 5]), p.x, p.y, p.z); m.castShadow = false; }); };
  function sided(m) { if (!two.has(m)) two.set(m, mine(std({ color: m.color, side: THREE.DoubleSide }))); return two.get(m); }
  bunt(V(2.0, 4.5, 0), V(4.5, 2.1, 0), 9);
  bunt(V(2.0, 4.5, 0), V(-1.0, 3.6, 0), 9);
  bunt(V(-1.0, 3.55, 0), V(-4.4, 1.7, 0), 9);
  for (const s of [-1, 1]) for (let i = 2; i < NS - 1; i += 2) { const [x, b, y] = sec[i]; stick(boat, V(x, y, s * b), V(x, y + 0.5, s * b), 0.014, M.cream, 4); }
  for (const s of [-1, 1]) rope(boat, sec.slice(2, NS).map(([x, b, y]) => V(x, y + 0.5, s * b)), 0.016, M.cream, { seg: 30, sides: 4 });
  for (const s of [-1, 1]) { const n = sign(boat, 1.35, 0.27, [['PERHAPS', 0.66]], { bg: '#f4ece0', ink: '#2c4560', x: 2.75, y: 1.28, z: s * 1.1, ry: s < 0 ? Math.PI - 0.3 : 0.32, frame: false }); n.castShadow = false; }
  for (const s of [-1, 1]) add(boat, new THREE.TorusGeometry(0.21, 0.055, 7, 16), M.red, -0.5, 1.6, s * 0.79);
  ball(boat, 0.09, M.bulb, 2.0, 4.66, 0);
  halo(boat, 1.0, 2.0, 4.66, 0.05);
  // An anchor, thrown out properly
  rope(boat, [V(4.3, 1.6, 0.1), V(5.1, 0.7, 0.4), V(5.9, 0.12, 0.8)], 0.02, M.dark, { seg: 10, sides: 4 });
  stick(boat, V(5.9, 0.1, 0.8), V(6.4, 0.32, 0.95), 0.035, M.dark, 6);
  add(boat, new THREE.TorusGeometry(0.24, 0.035, 6, 12, Math.PI), M.dark, 6.4, 0.2, 0.95, 1.2);
  boat.position.set(-9.2, -0.16, -7.4);
  boat.rotation.set(0.12, 0.42, 0.02);
  root.add(boat);
  bakeGroup(boat);
  contactShadow(-9.2, 0, -7.4, 5, 2.6, 0.6);
  // Flo's lookout: a telescope, a deckchair, a chart
  const look = new THREE.Group();
  for (let i = 0; i < 3; i++) stick(look, V(Math.cos(i * 2.09) * 0.32, 0, Math.sin(i * 2.09) * 0.32), V(0, 1.12, 0), 0.02, M.timber, 6);
  const scope = new THREE.CylinderGeometry(0.045, 0.065, 0.75, 14).rotateZ(Math.PI / 2 - 0.16);
  add(look, scope, M.brass, 0, 1.2, 0);
  for (const s of [-1, 1]) { stick(look, V(-1.2, 0, s * 0.26), V(-0.6, 0.62, s * 0.26), 0.018, M.timber, 5); stick(look, V(-0.6, 0, s * 0.26), V(-1.4, 1.0, s * 0.26), 0.018, M.timber, 5); }
  const sling = add(look, new THREE.PlaneGeometry(0.92, 0.5, 6, 1).rotateX(-Math.PI / 2), M.stripe, -0.98, 0.58, 0);
  { const p = sling.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) + 0.46) / 0.92; p.setY(i, 0.38 - k * 0.42 - Math.sin(k * Math.PI) * 0.14); } sling.geometry.computeVertexNormals(); }
  add(look, new THREE.CylinderGeometry(0.16, 0.14, 0.09, 16), M.navy, -1.32, 1.08, 0.28);
  add(look, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 18), M.white, -1.32, 1.14, 0.28);
  look.position.set(-6.6, 0, -3.6);
  look.rotation.y = 0.5;
  root.add(look);
  bakeGroup(look);
  contactShadow(-7.2, 0, -3.4, 0.9, 0.8, 0.45);
  sign(root, 1.3, 0.75, [['LAKE PERHAPS', 0.26], ['NO DIVING', 0.24], ['yet', 0.18]], { bg: '#e8e0d0', ink: '#2c4560', x: -5.9, y: 1.05, z: 5.4, ry: 0.35 });
  stick(root, V(-5.9, 0, 5.36), V(-5.9, 1.4, 5.36), 0.04, M.timber);

  // ---- Secrets ----
  const secrets = {
    oar: { x: -3.2, y: 0.9, z: -7.6, size: 2 },
    prints: { x: 1.9, y: 0.05, z: -10.4, size: 3.4, r: 1.3 },
    fish: { x: JX - 0.5, y: 0.05, z: -3.8, size: 2.4, turn: -1.0 },
    star: { x: 9.6, y: 0.06, z: 6.0, size: 1.9 },
    flag: { x: -3.6, y: 1.2, z: -16.5, size: 4 },
    tide: { x: -6.0, y: 0.05, z: 0.6, size: 1.7 },
  };
  const obj = (p, ry = 0, y = 0) => { const g = new THREE.Group(); g.position.set(p.x, y, p.z); g.rotation.y = ry; root.add(g); return g; };
  const oar = obj(secrets.oar);
  stick(oar, V(0, -0.1, 0), V(0.06, 1.7, 0), 0.028, M.timber, 7);
  add(oar, new THREE.BoxGeometry(0.17, 0.55, 0.03), M.red, 0.075, 1.95, 0).rotation.z = -0.03;
  const steps = [];
  for (let i = 0; i < 26; i++) { const back = i > 12; const k = back ? 25 - i : i; const z = -5.6 - k * 0.62; const bend = Math.sin(k * 0.24) * 0.5; steps.push([1.6 + bend + (back ? 0.75 : 0) + (i % 2 ? 0.12 : -0.12), 0.02, z, 1, back ? 3.1 : 0]); }
  kit.scatter(new THREE.CircleGeometry(0.1, 12).scale(0.62, 1.35, 1).rotateX(-Math.PI / 2), mine(new THREE.MeshStandardMaterial({ color: '#8a7a78', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), steps);
  sign(root, 0.95, 0.42, [['THAT’S FAR ENOUGH,', 0.26], ['MERV.', 0.4]], { bg: '#e8dcc0', ink: '#5a2a20', x: 2.2, y: 0.95, z: -14.3 });
  stick(root, V(2.2, 0, -14.33), V(2.2, 1.1, -14.33), 0.03, M.timber, 6);
  const fish = obj(secrets.fish, 0.3);
  const slab = mine(std({ color: '#c8a888' }));
  const bone = mine(std({ color: '#6a4a3a' }));
  for (let q = 0; q < 3; q++) {
    block(fish, 0.95, 0.06, 0.6, slab, 0, 0.03, q * 0.72, (q % 2) * 0.08);
    rope(fish, [V(-0.3, 0.07, q * 0.72), V(0, 0.08, q * 0.72 + 0.02), V(0.3, 0.07, q * 0.72)], 0.011, bone, { seg: 8, sides: 4 });
    for (let k = 0; k < 9; k++) { const x = -0.22 + k * 0.055; const l = 0.12 * Math.sin(((k + 1.5) / 10.5) * Math.PI); stick(fish, V(x, 0.07, q * 0.72 - l), V(x + 0.03, 0.07, q * 0.72 + l), 0.006, bone, 3); }
    add(fish, new THREE.CircleGeometry(0.09, 10, 0.4, 5.4).rotateX(-Math.PI / 2), bone, -0.33, 0.066, q * 0.72);
    add(fish, new THREE.CircleGeometry(0.12, 3).rotateX(-Math.PI / 2), bone, 0.35, 0.066, q * 0.72);
  }
  bakeGroup(fish);
  secrets.fish.thing = fish;
  const star = obj(secrets.star);
  add(star, new THREE.CircleGeometry(0.75, 26).rotateX(-Math.PI / 2), kit.waterMat({ color: '#22303a', opacity: 0.96 }), 0, 0.03, 0).castShadow = false;
  const gl = add(star, new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), mine(new THREE.MeshBasicMaterial({ map: kit.T.glow, color: '#9aff5a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 0.08, 0.045, 0.05);
  gl.castShadow = false;
  secrets.star.thing = star;
  const fin = obj(secrets.flag, 0.3);
  const chq = kit.canvasTexture(64, (g, w) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 2 ? '#1c1a18' : '#f4ece0'; g.fillRect((i * w) / 6, (j * w) / 6, w / 6 + 1, w / 6 + 1); } });
  stick(fin, V(-1, 0, 0), V(-1, 2.6, 0), 0.03, M.timber, 6);
  const chqd = add(fin, new THREE.PlaneGeometry(1.1, 0.7, 8, 3).translate(0.55, 0, 0), mine(std({ map: chq, side: THREE.DoubleSide })), -1, 2.2, 0);
  chqd.userData.keep = true;
  block(fin, 1.5, 0.05, 0.6, M.timber, 0.6, 0.74, 0);
  for (const x of [0, 1.2]) for (const z of [-0.2, 0.2]) stick(fin, V(x, 0, z), V(x, 0.74, z), 0.025, M.timber, 5);
  add(fin, new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.09, 0.03], [0.03, 0.06], [0.03, 0.14], [0.11, 0.2], [0.13, 0.36], [0.12, 0.36], [0.02, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 16), M.brass, 0.6, 0.77, 0);
  bakeGroup(fin);
  secrets.flag.thing = fin;
  const tide = obj(secrets.tide, 0.5);
  block(tide, 0.44, 0.2, 0.3, M.timber, 0, 0.1, 0);
  block(tide, 0.46, 0.05, 0.32, M.navy, 0, 0.22, 0);
  add(tide, new THREE.PlaneGeometry(0.3, 0.2).rotateX(-Math.PI / 2), M.cream, 0, 0.25, 0, 0.2);
  bakeGroup(tide);
  secrets.tide.thing = tide;

  // ---- What gets built ----
  const path = new THREE.CatmullRomCurve3([V(-26, 0, -13), V(-9, 0, -14.5), V(3, 0, -11.5), V(16, 0, -15), V(24, 0, -30), V(0, 0, -44), V(-34, 0, -34)], true);
  const builds = {
    jetty: { x: JX, y: 0, z: -1.5, ry: 0, size: 5, r: 1.6, tag: 1.9, turn: -0.5, make(g) {
      deck(g, 1.8, 15, M.timber, 0, 0.92, 0);
      for (let i = 0; i < 7; i++) { const z = 7 - i * 2.35; for (const s of [-1, 1]) stick(g, V(s * 0.85, -0.3, z), V(s * 0.8, i % 2 ? 1.0 : 1.75, z), 0.085, M.timber, 8); block(g, 1.9, 0.1, 0.12, M.timber, 0, 0.84, z); }
      for (const s of [-1, 1]) rope(g, Array.from({ length: 4 }, (_, i) => V(s * 0.8, 1.68, 7 - i * 4.7)).flatMap((p, i, a) => (i < a.length - 1 ? sag(p, a[i + 1], 0.22, 5).slice(0, -1) : [p])), 0.018, M.cream, { seg: 40, sides: 4 });
      for (let k = 0; k < 4; k++) block(g, 1.4, 0.05, 0.28, M.timber, 0, 0.18 + k * 0.2, 8.4 - k * 0.27);
      // Somebody already fishing: his chair, his bucket and his line
      const end = -6.6;
      for (const s of [-1, 1]) { stick(g, V(0.1 + s * 0.2, 0.95, end), V(0.1 + s * 0.2, 1.38, end + 0.4), 0.015, M.steel, 5); stick(g, V(0.1 + s * 0.2, 0.95, end + 0.4), V(0.1 + s * 0.2, 1.85, end + 0.45), 0.015, M.steel, 5); }
      block(g, 0.42, 0.03, 0.4, M.green, 0.1, 1.38, end + 0.2);
      block(g, 0.42, 0.36, 0.03, M.green, 0.1, 1.66, end + 0.44);
      add(g, new THREE.CylinderGeometry(0.14, 0.11, 0.26, 14), M.red, -0.5, 1.08, end + 0.2);
      stick(g, V(0.45, 1.1, end + 0.1), V(0.7, 2.4, end - 1.8), 0.012, M.dark, 5);
      stick(g, V(0.7, 2.4, end - 1.8), V(0.72, 0.03, end - 2.0), 0.003, M.cream, 3);
      sign(g, 1.1, 0.5, [['MIND THE', 0.32], ['WATER', 0.42]], { x: -1.05, y: 2.0, z: 7.1 });
      stick(g, V(-1.05, 0, 7.06), V(-1.05, 2.2, 7.06), 0.035, M.timber, 6);
      for (const [x, z] of [[0.8, 4.65], [-0.8, -2.4], [0.8, -7.1]]) { add(g, new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), M.bulb, x, 1.86, z); halo(g, 1.0, x, 1.86, z + 0.1); }
    } },
    saltshed: { x: 13.6, y: height(13.6, -7.4) - 0.05, z: -7.4, ry: -0.75, size: 5.5, r: 2.6, tag: 4, turn: 0.25, make(g) {
      const W = 5.6;
      const D = 4;
      deck(g, W, D, M.timber, 0, 0.12, -D / 2, 0);
      for (const [x, z] of [[-W / 2, 0], [W / 2, 0], [-W / 2, -D], [W / 2, -D], [0, 0], [0, -D]]) stick(g, V(x, -0.8, z), V(x, z ? 2.4 : 3.1, z), 0.08, M.timber);
      kit.sheet(g, W + 0.7, 0.5, 3.25, -D - 0.4, 2.35, M.redRoof);
      const iron = (w, h, x, y, z, ry) => { const m = add(g, sheetGeo(w, h), M.roof, x, y, z, ry); return m; };
      iron(W, 2.4, 0, 1.3, -D, 0);
      iron(D, 2.5, -W / 2, 1.3, -D / 2, Math.PI / 2);
      iron(D, 2.5, W / 2, 1.3, -D / 2, Math.PI / 2);
      iron(W / 2, 2.8, -W / 4, 1.55, -D / 2 - 0.1, 0);
      for (const [x, z, s, k] of [[-1.9, -1.1, 0.75, 0], [-0.95, -1.3, 0.6, 1], [-1.6, -0.3, 0.42, 2]]) { const m = add(g, heap, [crust, M.pink, M.mint][k], x, 0.15, z); m.scale.set(s, s, s); }
      sign(g, 3.4, 0.62, [['N. SPARROW · SALT', 0.44], ['pink, white, assorted', 0.25]], { y: 3.0, z: 0.46, lit: true });
      // The vehicle. It's a sofa.
      const s = new THREE.Group();
      const plush = mine(std({ color: '#b8583a' }));
      add(s, new THREE.BoxGeometry(1.9, 0.32, 0.8, 6, 2, 3), plush, 0, 0.55, 0);
      const bk = add(s, new THREE.CapsuleGeometry(0.2, 1.6, 5, 12).rotateZ(Math.PI / 2).scale(1, 1.7, 0.8), plush, 0, 0.92, -0.38);
      bk.rotation.x = -0.12;
      for (const q of [-1, 1]) add(s, new THREE.CapsuleGeometry(0.15, 0.6, 5, 10).rotateX(Math.PI / 2), plush, q * 0.98, 0.78, 0);
      for (const [q, k] of [[-0.45, M.cream], [0.5, M.mint]]) { const c2 = add(s, new THREE.BoxGeometry(0.36, 0.34, 0.12), k, q, 0.86, -0.12); c2.rotation.x = -0.3; }
      block(s, 2.1, 0.08, 0.9, M.steel, 0, 0.34, 0);
      for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) { add(s, new THREE.TorusGeometry(0.2, 0.075, 8, 18), M.dark, x, 0.25, z); add(s, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12).rotateX(Math.PI / 2), M.steel, x, 0.25, z); }
      stick(s, V(0.7, 0.35, 0.5), V(0.45, 1.0, 0.35), 0.02, M.steel, 6);
      add(s, new THREE.TorusGeometry(0.17, 0.02, 6, 18).rotateX(-1), M.dark, 0.44, 1.02, 0.34);
      for (const q of [-1, 1]) { ball(s, 0.1, M.bulb, q * 0.75, 0.5, 0.48); add(s, new THREE.CylinderGeometry(0.07, 0.05, 0.6, 10).rotateX(Math.PI / 2 + 0.2), M.steel, q * 0.55, 0.5, -0.62); }
      sign(s, 0.36, 0.3, [['2', 0.8]], { bg: '#f4ece0', ink: '#a02a20', x: 0, y: 0.52, z: 0.43 });
      s.position.set(1.0, 0.0, 1.6);
      s.rotation.y = 0.35;
      g.add(s);
      pool(g, 3, 0, 1.2, 0.2);
      halo(g, 1.4, 0, 2.7, 0.7);
      function sheetGeo(w, h) { const n = Math.round(w / (PHONE ? 0.2 : 0.14)); const q = new THREE.PlaneGeometry(w, h, n * 2, 1); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (i % 2 ? 0.02 : -0.02)); q.computeVertexNormals(); return q; }
    } },
    yacht: { x: 0, y: 0, z: 0, ry: 0, size: 5, tag: 3, make(g) {
      const y = new THREE.Group();
      y.userData.keep = true;
      stick(y, V(-1.4, 0.42, 0), V(1.7, 0.36, 0), 0.09, M.red, 9);
      stick(y, V(-1.0, 0.34, -1.1), V(-1.0, 0.34, 1.1), 0.05, M.steel, 7);
      for (const [x, z] of [[-1.0, -1.15], [-1.0, 1.15], [1.7, 0]]) { add(y, new THREE.TorusGeometry(0.28, 0.06, 8, 20), M.dark, x, 0.33, z); for (let k = 0; k < 4; k++) stick(y, V(x + Math.cos(k * 0.785) * 0.27, 0.33 + Math.sin(k * 0.785) * 0.27, z), V(x - Math.cos(k * 0.785) * 0.27, 0.33 - Math.sin(k * 0.785) * 0.27, z), 0.009, M.steel, 3); }
      const basket = new THREE.CylinderGeometry(0.55, 0.42, 0.5, 14, 1, true).scale(1.2, 1, 0.9);
      add(y, basket, sided(M.waffle), -0.75, 0.75, 0);
      add(y, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 14).scale(1.2, 1, 0.9), M.waffle, -0.75, 0.52, 0);
      const load = mine(std({ color: '#ff8ac0', emissive: '#ff5a9a', emissiveIntensity: 0.3 }));
      for (let i = 0; i < 9; i++) ball(y, 0.15, load, -0.75 + Math.cos(i * 2.4) * 0.33, 0.96 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.26, 0.9, 8);
      stick(y, V(0.35, 0.4, 0), V(0.25, 4.0, 0), 0.045, M.timber, 7);
      stick(y, V(0.3, 1.0, 0), V(-1.7, 1.15, 0.5), 0.03, M.timber, 6);
      const sail = new THREE.BufferGeometry();
      const sp = [];
      const si = [];
      const suv = [];
      const SN = 8;
      for (let i = 0; i <= SN; i++) for (let j = 0; j <= SN; j++) { const v2 = i / SN; const u = (j / SN) * (1 - v2 * 0.96); sp.push(0.3 - u * 1.95, 1.08 + v2 * 2.8, Math.sin(u * Math.PI) * 0.34 * (1 - v2 * 0.6) + u * 0.45); suv.push(v2, u); if (i < SN && j < SN) { const k = i * (SN + 1) + j; si.push(k, k + 1, k + SN + 1, k + 1, k + SN + 2, k + SN + 1); } }
      sail.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      sail.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2));
      sail.setIndex(si);
      sail.computeVertexNormals();
      add(y, sail, M.stripe);
      g.add(y);
      bakeGroup(y);
      const p = V(0, 0, 0);
      const d = V(0, 0, 0);
      return (t, { wind }) => { const k = (t * 0.02) % 1; path.getPointAt(k, p); path.getTangentAt(k, d); y.position.set(p.x, Math.max(0, height(p.x, p.z)), p.z); y.rotation.set(Math.sin(t * 1.1) * 0.05 * wind, -Math.atan2(d.z, d.x), 0, 'YXZ'); };
    } },
    light: { x: 3.4, y: -0.05, z: -21, ry: 0, size: 10, r: 3.2, tag: 13, turn: 0.3, lift: 0.12, make(g) {
      const white = mine(std({ color: '#e8ded0', roughness: 0.7 }));
      const red = mine(std({ color: '#a8382a', roughness: 0.65 }));
      const H = 9.4;
      const rad = (y) => 1.95 - 0.95 * (y / H) ** 0.75;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * H; const b = ((i + 1) / 6) * H; const s = new THREE.LatheGeometry(Array.from({ length: 5 }, (_, k) => { const y = lerp(a, b, k / 4); return new THREE.Vector2(rad(y), y); }), 30); add(g, s, i % 2 ? red : white); }
      add(g, new THREE.CylinderGeometry(2.7, 3.0, 0.6, 26), M.sandstone, 0, 0.2, 0);
      add(g, new THREE.CylinderGeometry(1.55, 1.25, 0.3, 26), M.navy, 0, H + 0.1, 0);
      add(g, new THREE.CylinderGeometry(1.6, 1.6, 0.08, 26), M.navy, 0, H + 0.28, 0);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; stick(g, V(Math.cos(a) * 1.5, H + 0.3, Math.sin(a) * 1.5), V(Math.cos(a) * 1.5, H + 1.0, Math.sin(a) * 1.5), 0.02, M.cream, 4); }
      for (const y of [0.65, 1.0]) add(g, new THREE.TorusGeometry(1.5, 0.022, 5, 34).rotateX(Math.PI / 2), M.cream, 0, H + y, 0);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; stick(g, V(Math.cos(a) * 0.85, H + 0.3, Math.sin(a) * 0.85), V(Math.cos(a) * 0.85, H + 1.95, Math.sin(a) * 0.85), 0.035, M.navy, 5); }
      add(g, new THREE.CylinderGeometry(0.83, 0.83, 1.6, 20, 1, true), M.glass, 0, H + 1.15, 0).castShadow = false;
      add(g, new THREE.SphereGeometry(1.0, 20, 8, 0, 6.283, 0, 1.45).scale(1, 0.72, 1), M.redRoof, 0, H + 1.93, 0);
      ball(g, 0.14, M.brass, 0, H + 2.75, 0);
      stick(g, V(0, H + 2.8, 0), V(0, H + 3.5, 0), 0.02, M.brass, 4);
      const lens = mine(std({ color: '#fff6d8', emissive: '#ffe9a8', emissiveIntensity: 1 }));
      add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.9, 14), lens, 0, H + 1.1, 0);
      add(g, new THREE.PlaneGeometry(1.0, 1.95), M.door, 0, 1.45, 1.93);
      block(g, 1.3, 0.22, 0.2, M.navy, 0, 2.55, 1.9);
      for (const [y, a] of [[4.4, 0.2], [7.0, -0.15], [9.2, 0.2]]) { const r = rad(y) + 0.02; add(g, new THREE.CircleGeometry(0.24, 16), M.window, Math.sin(a) * r, y, Math.cos(a) * r, a); add(g, new THREE.TorusGeometry(0.25, 0.04, 6, 18), M.navy, Math.sin(a) * r, y, Math.cos(a) * r, a); }
      sign(g, 2.2, 0.5, [['THE PERHAPS LIGHT', 0.5]], { bg: '#2c4560', y: 3.1, z: 1.9, lit: true });
      // Two beams, going round
      const beams = new THREE.Group();
      beams.userData.keep = true;
      const bm = mine(new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, fog: false }));
      for (const s of [0, Math.PI]) {
        const cg = new THREE.CylinderGeometry(3.0, 0.25, 40, 20, 6, true).translate(0, 20, 0);
        kit.tone(cg, (x, y) => new THREE.Color().setScalar(Math.max(0, 1 - y / 40) ** 1.6));
        const m = new THREE.Mesh(cg.rotateZ(-Math.PI / 2 - 0.02), bm);
        m.rotation.y = s;
        beams.add(m);
      }
      beams.position.y = H + 1.1;
      g.add(beams);
      const flare = new THREE.Sprite(mine(new THREE.SpriteMaterial({ map: kit.T.glow, color: '#ffe9b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
      flare.position.y = H + 1.1;
      g.add(flare);
      return (t, { night, camera }) => {
        beams.rotation.y = -t * 0.35;
        bm.opacity = 0.012 + night * 0.07;
        // It flashes as the beam comes past you.
        const a = Math.atan2(-(camera.position.z + 21), camera.position.x - 3.4);
        const f = Math.abs(Math.cos(beams.rotation.y - a)) ** 40;
        flare.material.opacity = 0.12 + night * (0.25 + 0.65 * f);
        flare.scale.setScalar(3 + night * 3 + f * 8 * night);
        lens.emissiveIntensity = 0.5 + night * 2;
      };
    } },
  };

  lamps[0].position.set(-8.2, 3.4, -4.8);
  lamps[1].position.set(JX, 2.3, -4.4);
  lamps[2].position.set(12.6, 3.2, -5.4);
  const boatRoll = boat.rotation.x;

  return {
    beds, secrets, builds,
    bound: { x0: -12, x1: 15, z0: -24, z1: 9, y1: 7 },
    shadow: V(1, 0, -2.5),
    cams: [
      { name: 'THE LAKE', t: [0.2, 2.3, -6], p: [2.2, 5.6, 14.6], pt: [0, 1.0, -3.6], pp: [0.8, 11.5, 22.5] },
      { name: 'THE PERHAPS', t: [-7.6, 1.4, -6.4], p: [1.6, 2.6, 2.8], pt: [-8.4, 1.6, -6.8], pp: [1.2, 3.8, 5.6] },
      { name: 'THE JETTY', t: [9.4, 1.4, -5.6], p: [2.6, 3.4, 6.6], pt: [9.6, 1.2, -5.0], pp: [2.4, 5.2, 9.4] },
      { name: 'A LONG WAY OUT', t: [1.2, 5.2, -21], p: [-4.6, 1.6, 2.4], pt: [1.8, 4.2, -20], pp: [-1.6, 1.9, 3.2] },
    ],
    update(t, { night, built, wind }) {
      // She rocks, very slightly, when nobody's sure they saw it.
      boat.rotation.x = boatRoll + Math.max(0, Math.sin(t * 0.07) - 0.96) * 0.25;
      chqd.rotation.y = Math.sin(t * 2.1) * 0.3 * wind;
      lamps[0].intensity = night * 12;
      lamps[1].intensity = built('jetty') ? night * 9 : 0;
      lamps[2].intensity = built('saltshed') ? night * 12 : 0;
    },
  };
}
