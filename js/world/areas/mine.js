// The Second Thought Mine: one big chamber under the red hill, with ledges of mushrooms up the back
// wall, rails across the floor, a ladder up to a bit of daylight, and in the end a tea room.
// It keeps its own light: down here it's always twilight.
import * as THREE from 'three';
import { bakeGroup } from '../util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, fbm, smooth, lerp, PHONE } from './kit.js';

const SHELL = V(17, 12.5, 18);
// How far the rock is from the middle in a direction, so things can be hung on the walls.
function shellAt(dx, dy, dz) {
  const l = Math.hypot(dx, dy, dz);
  const x = dx / l;
  const y = dy / l;
  const z = dz / l;
  const base = 1 / Math.sqrt((x / SHELL.x) ** 2 + (y / SHELL.y) ** 2 + (z / SHELL.z) ** 2);
  const n = fbm(x * 3.1 + y * 1.7 + 3, z * 3.1 - y * 1.3 + 5, 4);
  const ridge = Math.abs(fbm(x * 6 + 9, y * 6 + z * 4, 3));
  return base * (1 + n * 0.22 - ridge * 0.2);
}
const wall = (a, e, inset = 0) => { const d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); return d.multiplyScalar(shellAt(d.x, d.y, d.z) - inset); };
const height = (x, z) => fbm(x * 0.4, z * 0.4, 3) * 0.16 * smooth(1.5, 5, Math.abs(z - 2.2)) + smooth(10, 16, Math.hypot(x, z)) * 1.2;

// Three tiers of four ledges.
const TIERS = [[-5.4, 0.55], [-7.7, 2.05], [-10.0, 3.6]];
const LEDGES = TIERS.flatMap(([z, y]) => [-1.5, -0.5, 0.5, 1.5].map((k) => ({ x: k * 2.0, z: z + k * k * 0.32, y })));

export function build({ kit, T, lamps, contactShadow }) {
  const { M, root, std, mine, add, block, stick, ball, sign, halo, pool, rope, sag, deck } = kit;
  const R = rng(1894);

  // ---- The chamber ----
  const rock = kit.rockMat('red-rock', '#ffffff', { scale: 0.16, side: THREE.DoubleSide });
  const shell = new THREE.IcosahedronGeometry(1, PHONE ? 26 : 40);
  const sp = shell.attributes.position;
  for (let i = 0; i < sp.count; i++) { const k = shellAt(sp.getX(i), sp.getY(i), sp.getZ(i)); const l = Math.hypot(sp.getX(i), sp.getY(i), sp.getZ(i)); sp.setXYZ(i, (sp.getX(i) / l) * k, (sp.getY(i) / l) * k, (sp.getZ(i) / l) * k); }
  const smoothShell = weld(shell);
  const cl = new THREE.Color();
  kit.tone(smoothShell, (x, y, z) => cl.set('#8a5240').lerp(new THREE.Color('#6a4a58'), smooth(3, 11, y)).multiplyScalar(0.75 + 0.5 * (fbm(x * 0.2, y * 0.9 + z * 0.1, 3) + 0.5)));
  const chamber = new THREE.Mesh(smoothShell, rock);
  chamber.receiveShadow = true;
  root.add(chamber);
  kit.terrain((x, z) => height(x, z), (x, z) => [cl.set('#8a5a44').lerp(new THREE.Color('#5c4a48'), 0.5 + fbm(x * 0.25, z * 0.25, 3)), smooth(5, 10, Math.hypot(x, z - 1))], { size: 20, n: PHONE ? 60 : 90, a: 'dirt', b: 'gibber', sa: 0.35, sb: 0.4 });

  // ---- The ledges: rough stone steps with a timber trough of black soil on each ----
  const stone = kit.rockMat('red-rock', '#ffffff', { scale: 0.3 });
  const steps = [];
  for (const [z, y] of TIERS) {
    const g = new THREE.BoxGeometry(9.6, y + 1.2, 3.4, 40, 8, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const yy = p.getY(i);
      const zz = p.getZ(i);
      const top = smooth(y * 0.5 + 0.35, y * 0.5 + 0.6, yy);
      const n = fbm(x * 0.7 + z, yy * 0.8 + zz * 0.7, 3);
      p.setXYZ(i, x * (1 + n * 0.05), yy + n * 0.12 * (1 - top) - (top ? 0.02 : 0), zz + n * 0.75 * (1 - top * 0.6) + (x * x) * 0.08 + (yy < 0 ? 0.25 : 0));
    }
    g.computeVertexNormals();
    kit.tone(g, (x, yy) => cl.set('#8c6450').multiplyScalar(0.8 + smooth(0, 1, yy) * 0.35));
    g.translate(0, (y + 1.2) / 2 - 1.2, z - 0.6);
    steps.push(g);
  }
  const ledge = new THREE.Mesh(mergeGeometries(steps), stone);
  ledge.castShadow = ledge.receiveShadow = true;
  root.add(ledge);
  const beds = LEDGES.map((b) => ({ ...b, y: b.y + 0.24, s: 1.1, r: 0.95 }));
  const soil = mine(std({ map: T.soil ? T.soil.map : null, color: '#5a4236' }));
  const troughs = new THREE.Group();
  for (const b of LEDGES) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { block(g, 1.78, 0.3, 0.08, M.timber, 0, 0.12, s * 0.62, 0); block(g, 0.08, 0.3, 1.24, M.timber, s * 0.86, 0.12, 0); }
    const top = add(g, new THREE.PlaneGeometry(1.7, 1.2, 8, 6).rotateX(-Math.PI / 2), soil, 0, 0.215, 0);
    top.castShadow = false;
    g.position.set(b.x, b.y, b.z);
    troughs.add(g);
  }
  root.add(troughs);
  bakeGroup(troughs);
  // Short ladders from tier to tier.
  const rungs = new THREE.Group();
  const ladder = (a, b, w = 0.42) => {
    const n = Math.round(a.distanceTo(b) / 0.32);
    const side = b.clone().sub(a).setY(0).normalize();
    const perp = V(-side.z || 1, 0, side.x).normalize().multiplyScalar(w / 2);
    for (const s of [-1, 1]) stick(rungs, a.clone().addScaledVector(perp, s), b.clone().addScaledVector(perp, s), 0.035, M.timber, 6);
    for (let i = 1; i < n; i++) { const c = a.clone().lerp(b, i / n); stick(rungs, c.clone().addScaledVector(perp, -1), c.clone().addScaledVector(perp, 1), 0.022, M.timber, 5); }
  };
  ladder(V(4.45, -0.05, -3.4), V(4.45, 2.7, -4.9));
  ladder(V(-4.6, 1.9, -5.6), V(-4.6, 4.3, -7.0));
  // The way in: a long ladder up to a square of daylight.
  const IN = V(-6.4, 0, 4.2);
  ladder(IN.clone(), V(-7.4, 10.4, 4.6), 0.5);
  root.add(rungs);
  bakeGroup(rungs);
  const beamMat = mine(new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }));
  const cone = new THREE.CylinderGeometry(0.7, 2.6, 10, 20, 1, true);
  kit.tone(cone, (x, y) => (y > 0 ? '#ffffff' : '#000000'));
  const beam = new THREE.Mesh(cone, beamMat);
  beam.position.set(-6.7, 5, 4.4);
  root.add(beam);
  const sky = add(root, new THREE.CircleGeometry(0.75, 16).rotateX(Math.PI / 2), mine(new THREE.MeshBasicMaterial({ color: '#fff0d0' })), -7.2, 9.9, 4.5);
  sky.castShadow = false;
  pool(root, 2.4, -6.4, 4.3, 0.12);

  // ---- Timbered tunnels either side, with the old rails running through ----
  const TRACK = [V(-17, 0.05, -2.0), V(-11, 0.05, -2.2), V(-5, 0.05, -2.3), V(0, 0.05, -2.2), V(5, 0.05, -2.3), V(11, 0.05, -1.7), V(17, 0.05, -1.2)].map((p) => p.setY(height(p.x, p.z) * 0.6 + 0.06));
  const path = new THREE.CatmullRomCurve3(TRACK);
  const rails = new THREE.Group();
  const tan = V(0, 0, 0);
  const rail = (s) => Array.from({ length: 34 }, (_, i) => { const k = i / 33; const p = path.getPointAt(k); path.getTangentAt(k, tan); return V(p.x - tan.z * s, p.y + 0.07, p.z + tan.x * s); });
  for (const s of [-0.38, 0.38]) rope(rails, rail(s), 0.035, M.steel, { seg: 70, sides: 5 });
  for (let i = 0; i < 48; i++) { const p = path.getPointAt((i + 0.5) / 48); block(rails, 0.16, 0.07, 1.15, M.timber, p.x, p.y, p.z, (R() - 0.5) * 0.1); }
  root.add(rails);
  bakeGroup(rails);
  const black = mine(new THREE.MeshBasicMaterial({ color: '#0a0706' }));
  for (const s of [-1, 1]) {
    const x = s * 11.6;
    const p = path.getPointAt(s < 0 ? 0.16 : 0.84);
    const g = new THREE.Group();
    add(g, new THREE.CircleGeometry(1.75, 20, 0, Math.PI), black, 0, 1.2, -0.4).scale.set(1, 1.15, 1);
    add(g, new THREE.PlaneGeometry(3.5, 1.7), black, 0, 0.4, -0.41);
    for (const q of [-1, 1]) { stick(g, V(q * 1.65, -0.3, 0), V(q * 1.45, 2.7, 0), 0.16, M.timber, 9); stick(g, V(q * 1.7, 0.4, 0.05), V(q * 0.9, 2.65, 0.05), 0.07, M.timber, 7); }
    stick(g, V(-1.9, 2.8, 0), V(1.9, 2.75, 0), 0.18, M.timber, 9);
    g.position.set(x, p.y, p.z);
    g.rotation.y = -s * Math.PI / 2;
    root.add(g);
    sign(g, 1.3, 0.42, s < 0 ? [['LOWER DRIVE', 0.42], ['knock first', 0.26]] : [['NOT THIS ONE', 0.44]], { bg: '#5a4a34', y: 3.2, z: 0.12, lit: true });
  }

  // ---- Stalactites, crystals, mushrooms and roots ----
  const spikes = [];
  for (let i = 0; i < 46; i++) { const a = R() * 6.283; const e = 0.75 + R() * 0.75; const p = wall(a, e, -0.3); spikes.push([p.x, p.y, p.z, 0.5 + R() * 0.9, R() * 6, ['#a86a52', '#8a5a58', '#b8785a'][i % 3], 0.8 + R() * 1.6]); }
  const spike = kit.tone(new THREE.ConeGeometry(0.34, 1.6, 9, 5).rotateX(Math.PI).translate(0, -0.7, 0), '#ffffff');
  { const p = spike.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + fbm(p.getX(i) * 6, p.getY(i) * 3, 2) * 0.4; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } spike.computeVertexNormals(); }
  kit.scatter(spike, kit.rockMat('red-rock', '#ffffff', { scale: 0.3 }), spikes, { cast: false });
  const gemMat = mine(std({ roughness: 0.15, metalness: 0.1, emissive: '#2a6a78', emissiveIntensity: 0.9, flatShading: true }));
  const gems = [];
  const clump = (p, n, r, c) => { for (let i = 0; i < n; i++) gems.push([p.x + (R() - 0.5) * r, p.y + (R() - 0.5) * r * 0.4, p.z + (R() - 0.5) * r, 0.12 + R() * 0.24, R() * 6, c[i % c.length], 1 + R() * 1.6]); };
  const teal = ['#7af0e8', '#a8d8ff', '#5ac8d0'];
  for (const [a, e, n] of [[-2.65, 0.02, 9], [-0.5, 0.05, 9], [-2.2, 0.3, 6], [-0.95, 0.34, 7], [2.7, 0.1, 8], [0.35, 0.12, 8], [-1.57, 0.62, 7]]) clump(wall(a, e, 0.35), n, 1.4, teal);
  clump(V(-5.6, 0.1, -4.4), 6, 0.9, teal);
  clump(V(5.8, 0.1, -5.6), 7, 1.0, ['#ffb0e0', '#e8a0ff', '#ffd0f0']);
  kit.scatter(new THREE.CylinderGeometry(0.0, 0.42, 1.7, 6, 1).translate(0, 0.6, 0), gemMat, gems, { tilt: 1.3, cast: true });
  const shrooms = [];
  for (let i = 0; i < 90; i++) { const a = R() * 6.283; const d = 8.5 + R() * 5; const x = Math.cos(a) * d; const z = Math.sin(a) * d; if (Math.abs(z + 2) < 1.3 || z > 9) continue; shrooms.push([x, height(x, z), z, 0.7 + R() * 0.9, R() * 6]); }
  for (const b of LEDGES) for (let i = 0; i < 3; i++) shrooms.push([b.x + (R() < 0.5 ? -1 : 1) * 1.0, b.y - 0.02, b.z + 0.55 + R() * 0.4, 0.45 + R() * 0.35, R() * 6]);
  const sm = kit.tufts('mushrooms', 0.55, 0.45, shrooms, { much: 0 });
  sm.material.emissive.set('#4a7ab8');
  sm.material.emissiveIntensity = 0.5;
  kit.stones(kit.spread(R, 70, [-12, 12, -5, 10], (x, z) => Math.hypot(x, z) > 6.5 && Math.abs(z + 2.1) > 1).map(([x, z], i) => [x, height(x, z), z, 0.12 + R() * 0.4, R() * 6, ['#ffd8c0', '#e8c0a8', '#d8b8b0'][i % 3]]), 'red-rock', '#e8b8a0', { repeat: 0.6 });
  // Dust hanging in the light.
  const motes = new THREE.Points(new THREE.BufferGeometry(), mine(new THREE.PointsMaterial({ map: T.glow, color: '#ffe8c0', size: 0.07, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })));
  const MN = 150;
  const mp = new Float32Array(MN * 3);
  const ms = Array.from({ length: MN }, () => [(R() - 0.5) * 18, R() * 7, (R() - 0.5) * 18, R() * 9]);
  motes.geometry.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  motes.frustumCulled = false;
  root.add(motes);

  // ---- Nance's corner: a wing chair, a standard lamp and her knitting ----
  const nook = new THREE.Group();
  nook.position.set(4.7, 0.02, 1.5);
  nook.rotation.y = -0.55;
  const plush = mine(std({ color: '#7a4a78', roughness: 0.95 }));
  add(nook, new THREE.CylinderGeometry(1.5, 1.5, 0.03, 28), M.red, 0, 0.0, 0.2);
  add(nook, new THREE.CylinderGeometry(1.25, 1.25, 0.034, 28), M.cream, 0, 0.004, 0.2);
  add(nook, new THREE.CylinderGeometry(1.1, 1.1, 0.038, 28), M.navy, 0, 0.006, 0.2);
  add(nook, new THREE.BoxGeometry(0.8, 0.3, 0.75, 4, 2, 4), plush, 0, 0.38, 0);
  const back = add(nook, new THREE.CapsuleGeometry(0.36, 0.5, 6, 14).scale(1.1, 1, 0.38), plush, 0, 0.9, -0.36);
  back.rotation.x = -0.16;
  for (const s of [-1, 1]) { add(nook, new THREE.CapsuleGeometry(0.12, 0.55, 4, 10).rotateX(Math.PI / 2), plush, s * 0.44, 0.58, 0); add(nook, new THREE.CapsuleGeometry(0.1, 0.36, 4, 10), plush, s * 0.4, 0.98, -0.26); for (const z of [-0.28, 0.28]) stick(nook, V(s * 0.32, 0, z), V(s * 0.32, 0.25, z), 0.035, M.timber, 6); }
  ball(nook, 0.12, M.pink, 0.1, 0.62, 0.12);
  ball(nook, 0.09, M.mint, -0.13, 0.6, 0.2);
  for (const s of [-1, 1]) stick(nook, V(0.1, 0.62, 0.12), V(0.1 + s * 0.16, 0.86, 0.2), 0.007, M.steel, 4);
  stick(nook, V(0.85, 0, -0.35), V(0.85, 1.7, -0.35), 0.025, M.brass);
  add(nook, new THREE.CylinderGeometry(0.17, 0.2, 0.04, 16), M.brass, 0.85, 0.02, -0.35);
  add(nook, new THREE.CylinderGeometry(0.15, 0.31, 0.32, 18, 1, true), mine(std({ color: '#ffd8a0', emissive: '#ffa850', emissiveIntensity: 0.6, side: THREE.DoubleSide })), 0.85, 1.72, -0.35);
  add(nook, new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), M.timber, -0.85, 0.55, 0.1);
  stick(nook, V(-0.85, 0, 0.1), V(-0.85, 0.54, 0.1), 0.04, M.timber);
  add(nook, new THREE.CylinderGeometry(0.06, 0.05, 0.08, 12), M.cream, -0.85, 0.61, 0.1);
  halo(nook, 1.1, 0.85, 1.68, -0.2);
  sign(nook, 0.8, 0.5, [['QUIET PLEASE', 0.26], ['cauliflowers', 0.22], ['sleeping', 0.22]], { bg: '#e8dcc0', ink: '#4a3048', x: -1.35, y: 0.5, z: -0.4, ry: 0.4 });
  root.add(nook);
  bakeGroup(nook);
  contactShadow(4.7, 0.02, 1.5, 1.3, 1.3, 0.55);
  // ---- Albie's claim: a sieve, a bucket, a pick, and a row of things that turned out not to be gold ----
  const claim = new THREE.Group();
  claim.position.set(-5.6, 0.02, 0.5);
  claim.rotation.y = 0.5;
  block(claim, 1.3, 0.06, 0.45, M.timber, 0, 0.62, 0);
  for (const s of [-1, 1]) { stick(claim, V(s * 0.55, 0, -0.16), V(s * 0.45, 0.6, 0), 0.03, M.timber, 6); stick(claim, V(s * 0.55, 0, 0.16), V(s * 0.45, 0.6, 0), 0.03, M.timber, 6); }
  for (let i = 0; i < 6; i++) add(claim, new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.012, 0), i === 4 ? M.brass : M.concrete, -0.5 + i * 0.2, 0.7, (i % 2) * 0.08 - 0.04, i);
  sign(claim, 1.2, 0.3, [['NOT GOLD (6)', 0.62]], { bg: '#4a3a28', y: 0.42, z: 0.2, frame: false });
  add(claim, new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14, 1, true), M.roof, 1.0, 0.15, 0.2);
  const pick = new THREE.Group();
  stick(pick, V(0, 0, 0), V(0, 0.95, 0), 0.024, M.timber, 7);
  add(pick, new THREE.TorusGeometry(0.42, 0.025, 6, 12, 1.5).rotateZ(0.82), M.steel, 0, 0.5, 0);
  pick.position.set(-0.95, 0, -0.15);
  pick.rotation.set(-0.3, 0.3, 0.25);
  claim.add(pick);
  root.add(claim);
  bakeGroup(claim);
  contactShadow(-5.6, 0.02, 0.5, 1.1, 0.7, 0.5);

  // ---- Secrets ----
  const secrets = {
    lunch: { x: -5.3, y: 0.05, z: 4.6, size: 1.6 },
    pitch: { x: -1.2, y: 0.05, z: 2.6, size: 5, r: 1.3 },
    stars: { ...xyz(wall(-1.75, 1.0, 0.5)), size: 7, r: 2.6, lift: -0.55, glint: 1.2, turn: 0.1 },
    knocking: { ...xyz(wall(-2.95, 0.12, 0.7)), size: 2.4, ry: 1.2 },
    urn: { x: -7.2, y: 0.3, z: -5.4, size: 1.8, ry: 0.7 },
    seam: { ...xyz(wall(-0.35, 0.14, 0.9)), size: 5, r: 2, ry: -1.2, turn: 0.1 },
  };
  const obj = (p, ry = 0) => { const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = ry; root.add(g); return g; };
  const tin = obj(secrets.lunch, 0.5);
  block(tin, 0.32, 0.17, 0.2, M.redRoof, 0, 0.09, 0);
  add(tin, new THREE.TorusGeometry(0.07, 0.01, 5, 10, Math.PI), M.steel, 0, 0.18, 0);
  // Twenty-two yards, near enough: chalk, stumps at both ends, and the scoreboard.
  const pitch = new THREE.Group();
  const chalk = mine(new THREE.MeshBasicMaterial({ color: '#f0e8dc', transparent: true, opacity: 0.55, depthWrite: false }));
  const line = (w, l, x, z) => { const m = add(pitch, new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), chalk, x, 0.02, z); m.castShadow = false; };
  add(pitch, new THREE.PlaneGeometry(9.8, 1.9).rotateX(-Math.PI / 2), mine(new THREE.MeshStandardMaterial({ color: '#b89070', transparent: true, opacity: 0.45, depthWrite: false })), 0, 0.012, 0).castShadow = false;
  for (const s of [-1, 1]) { line(0.05, 1.9, s * 4.2, 0); line(0.05, 1.7, s * 3.5, 0); for (const z of [-0.6, 0.6]) line(1.1, 0.04, s * 4.0, z); for (const z of [-0.09, 0, 0.09]) stick(pitch, V(s * 4.4, 0, z), V(s * 4.4, 0.62, z), 0.014, M.cream, 6); }
  pitch.position.set(-1.2, 0.06, 2.6);
  pitch.scale.set(0.82, 1, 0.9);
  pitch.rotation.y = 0.06;
  root.add(pitch);
  bakeGroup(pitch);
  // The painted sky
  const starTex = kit.canvasTexture(64, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? w * 0.09 : w * 0.48; const a = (i / 8) * Math.PI * 2; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.fill(); });
  const starMat = mine(new THREE.MeshBasicMaterial({ map: starTex, color: '#fff4dc', alphaTest: 0.3, side: THREE.DoubleSide }));
  const SN = 260;
  const stars = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.3), starMat, SN);
  const dummy = new THREE.Object3D();
  const cross = [[0, 0.16, 1.9], [0.02, -0.14, 1.8], [-0.1, 0.03, 1.6], [0.1, 0.05, 1.5], [0.045, -0.045, 0.9], [-0.34, 0.0, 1.9], [-0.42, 0.04, 1.8]];
  for (let i = 0; i < SN; i++) {
    const c = cross[i];
    const band = i > SN * 0.45;
    const u = c ? c[0] : (R() - 0.5) * 2.4;
    const p = wall(-1.75 + u, c ? 1.0 + c[1] : band ? 1.0 + u * 0.25 + (R() - 0.5) * 0.25 : 0.55 + R() * 0.95, 0.12);
    dummy.position.copy(p);
    dummy.lookAt(0, 1, 2);
    dummy.scale.setScalar(c ? c[2] : 0.25 + R() * R() * 0.8);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  stars.frustumCulled = false;
  root.add(stars);
  secrets.stars.thing = stars;
  // The loose pipe, and who's behind it
  const pipe = obj(secrets.knocking, 1.2);
  stick(pipe, V(-0.9, -1.0, 0), V(-0.5, 1.6, -0.1), 0.07, M.steel, 10);
  stick(pipe, V(-0.5, 1.6, -0.1), V(0.9, 1.8, -0.1), 0.07, M.steel, 10);
  const poss = new THREE.Group();
  const grey = mine(std({ color: '#8a7f78' }));
  ball(poss, 0.17, grey, 0, 0.1, 0, 1.1);
  ball(poss, 0.11, grey, 0, 0.34, 0.08);
  for (const s of [-1, 1]) { ball(poss, 0.045, M.pink, s * 0.08, 0.45, 0.05, 1.3, 7); ball(poss, 0.022, M.dark, s * 0.045, 0.37, 0.175, 1, 6); }
  ball(poss, 0.02, M.pink, 0, 0.32, 0.19, 1, 6);
  ball(poss, 0.05, M.red, 0.02, 0.16, 0.2, 1, 8);
  rope(poss, [V(0, 0, -0.1), V(0.2, -0.12, -0.15), V(0.32, 0.02, -0.1), V(0.26, 0.12, -0.05)], 0.025, grey, { seg: 12 });
  poss.position.set(0.3, 1.88, -0.05);
  pipe.add(poss);
  bakeGroup(poss);
  poss.userData.keep = true;
  secrets.knocking.thing = poss;
  const urn = obj(secrets.urn, 0.7);
  add(urn, new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.17, 0.06], [0.12, 0.1], [0.2, 0.2], [0.23, 0.42], [0.18, 0.58], [0.08, 0.64], [0.03, 0.7], [0, 0.71]].map(([a, b]) => new THREE.Vector2(a, b)), 20), M.brass);
  stick(urn, V(0, 0.2, 0.2), V(0, 0.18, 0.3), 0.02, M.brass, 6);
  // The wall of opal
  const seamAt = secrets.seam;
  const og = new THREE.IcosahedronGeometry(1, PHONE ? 9 : 14);
  const op = og.attributes.position;
  for (let i = 0; i < op.count; i++) { const x = op.getX(i); const y = op.getY(i); const z = op.getZ(i); const k = 1 + fbm(x * 2.5, y * 2.5 + z * 2, 3) * 0.5; op.setXYZ(i, x * 2.7 * k, y * 1.9 * k, z * 0.65 * k); }
  og.computeVertexNormals();
  const opal = mine(new THREE.MeshPhysicalMaterial({ color: '#c8d8e8', roughness: 0.18 }));
  opal.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
    sh.fragmentShader = `varying vec3 vOP;
      vec3 cell(vec3 p) { vec3 i = floor(p); vec3 f = fract(p); float d = 9.0; float id = 0.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 o = fract(sin(vec3(dot(i + g, vec3(127.1, 311.7, 74.7)), dot(i + g, vec3(269.5, 183.3, 246.1)), dot(i + g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float q = length(g + o - f); if (q < d) { d = q; id = o.x + o.y; } } return vec3(d, id, 0.0); }
      ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 oc = cell(vOP * 3.4);
      float look = dot(normalize(vViewPosition), normalize(vec3(sin(oc.y * 17.0), cos(oc.y * 23.0), 0.6)));
      vec3 fire = 0.5 + 0.5 * cos(6.2831 * (oc.y * 1.3 + look * 1.6 + vec3(0.0, 0.33, 0.67)));
      totalEmissiveRadiance += fire * fire * (0.35 + 0.65 * smoothstep(0.75, 0.15, oc.x)) * 0.85;`);
  };
  opal.customProgramCacheKey = () => 'opal';
  const wallOfIt = new THREE.Mesh(og, opal);
  wallOfIt.position.set(seamAt.x, seamAt.y + 0.5, seamAt.z);
  wallOfIt.lookAt(0, 2, 2);
  root.add(wallOfIt);
  seamAt.thing = wallOfIt;

  // ---- What gets built ----
  const bulbs = (g, pts, every = 1) => { rope(g, pts, 0.012, M.dark, { seg: pts.length * 3, sides: 3 }); pts.forEach((p, i) => { if (i % every === 0) { ball(g, 0.062, M.bulb, p.x, p.y - 0.09, p.z, 1.15, 7); } }); };
  const builds = {
    lamps: { x: 0, y: 0, z: 0, ry: 0, size: 6, tag: 5.4, make(g) {
      for (const [z, y] of TIERS) {
        const ends = [V(-4.7, y + 1.75, z + 1.0), V(0, y + 1.9, z + 0.6), V(4.7, y + 1.75, z + 1.0)];
        for (const s of [0, 2]) stick(g, V(ends[s].x, y - 0.4, ends[s].z), ends[s].clone().setY(ends[s].y + 0.1), 0.045, M.timber, 7);
        bulbs(g, sag(ends[0], ends[1], 0.28, 7));
        bulbs(g, sag(ends[1], ends[2], 0.28, 7));
      }
      bulbs(g, sag(V(-9.6, 3.4, -0.6), V(-3, 4.3, 0.4), 0.5, 8));
      bulbs(g, sag(V(-3, 4.3, 0.4), V(4, 4.4, 0.6), 0.6, 8));
      bulbs(g, sag(V(4, 4.4, 0.6), V(9.8, 3.5, 0.4), 0.5, 8));
      for (const x of [-3, 4]) rope(g, [V(x, 4.3, 0.5), V(x, 11, 0.5)], 0.01, M.dark, { seg: 2, sides: 3 });
    } },
    cage: { x: -8.3, y: 0, z: -4.6, ry: 0.55, size: 5, r: 1.7, tag: 3.6, turn: 0.25, make(g) {
      const H = 9;
      for (const x of [-0.85, 0.85]) for (const z of [-0.75, 0.75]) stick(g, V(x, -0.3, z), V(x, H, z), 0.07, M.steel, 6);
      for (let y = 1.4; y < H; y += 1.5) for (const z of [-0.75, 0.75]) { block(g, 1.7, 0.08, 0.06, M.steel, 0, y, z); stick(g, V(-0.85, y, z), V(0.85, y + 1.5, z), 0.022, M.steel, 5); }
      block(g, 2.1, 0.12, 1.9, M.timber, 0, 0.0, 0);
      add(g, new THREE.TorusGeometry(0.55, 0.06, 8, 22), M.red, 0, H - 0.3, 0);
      sign(g, 1.7, 0.55, [['THE LIFT', 0.42], ['Down. Also up.', 0.27]], { y: 2.75, z: 0.86, lit: true });
      ball(g, 0.1, M.bulb, 0.95, 2.3, 0.9);
      halo(g, 1.2, 0.95, 2.3, 1.0);
      const c = new THREE.Group();
      c.userData.keep = true;
      block(c, 1.4, 0.08, 1.2, M.timber, 0, 0, 0);
      block(c, 1.4, 0.08, 1.2, M.red, 0, 2.0, 0);
      for (const x of [-0.65, 0.65]) for (const z of [-0.55, 0.55]) stick(c, V(x, 0, z), V(x, 2, z), 0.035, M.red, 6);
      for (const y of [0.5, 0.95]) for (const x of [-0.65, 0.65]) block(c, 0.03, 0.05, 1.1, M.red, x, y, 0);
      for (let i = 0; i < 7; i++) stick(c, V(-0.6 + i * 0.2, 0.05, 0.57), V(-0.6 + i * 0.2, 1.0, 0.57), 0.012, M.brass, 4);
      ball(c, 0.09, M.bulb, 0, 1.86, 0);
      stick(c, V(0, 2, 0), V(0, 10, 0), 0.02, M.dark, 4);
      g.add(c);
      bakeGroup(c);
      return (t) => { const k = (t * 0.05) % 1; const e = smooth(0.1, 0.4, k) - smooth(0.6, 0.9, k); c.position.y = 0.1 + e * 4.9; c.rotation.z = Math.sin(t * 1.7) * 0.004; };
    } },
    skips: { x: 0, y: 0, z: 0, ry: 0, size: 5, tag: 1.6, make(g) {
      const cars = [];
      const fruit = ['#ffe45a', '#ff8a4a', '#8af0e8', '#ffcf5a'].map((c) => mine(std({ color: c, emissive: c, emissiveIntensity: 0.45 })));
      for (let i = 0; i < 6; i++) {
        const c = new THREE.Group();
        c.userData.keep = true;
        const tub = new THREE.BoxGeometry(1.0, 0.55, 0.72);
        const p = tub.attributes.position;
        for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { p.setX(k, p.getX(k) * 0.72); p.setZ(k, p.getZ(k) * 0.6); }
        tub.computeVertexNormals();
        add(c, tub, i % 2 ? M.redRoof : M.roof, 0, 0.58, 0);
        block(c, 0.9, 0.08, 0.5, M.dark, 0, 0.27, 0);
        for (const x of [-0.3, 0.3]) for (const z of [-0.36, 0.36]) add(c, new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12).rotateX(Math.PI / 2), M.steel, x, 0.2, z);
        for (let k = 0; k < 9; k++) ball(c, 0.14, fruit[i % 4], -0.32 + (k % 3) * 0.32, 0.86 + (k % 2) * 0.05, -0.2 + Math.floor(k / 3) * 0.2, 0.9, 8);
        g.add(c);
        bakeGroup(c);
        cars.push(c);
      }
      const p = V(0, 0, 0);
      const d = V(0, 0, 0);
      return (t) => cars.forEach((c, i) => { const k = (t * 0.022 + i / 6) % 1; path.getPointAt(k, p); path.getTangentAt(k, d); c.position.copy(p); c.rotation.y = -Math.atan2(d.z, d.x); c.rotation.z = Math.sin(t * 9 + i) * 0.008; c.visible = Math.abs(p.x) < 11.4; });
    } },
    tearoom: { x: 9.0, y: 0.1, z: 3.4, ry: -0.95, size: 5, r: 2.4, tag: 4.4, turn: 0.1, make(g) {
      const cloth = mine(std({ color: '#fff8ec', side: THREE.DoubleSide }));
      const timber = M.timber;
      deck(g, 7.6, 4.6, timber, 0, 0.03, 0);
      const table = (x, z) => {
        add(g, new THREE.CylinderGeometry(0.62, 0.62, 0.03, 22), cloth, x, 0.79, z);
        const sk = new THREE.CylinderGeometry(0.62, 0.72, 0.34, 28, 1, true);
        const p = sk.attributes.position;
        for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); if (p.getY(i) < 0) { const k = 1 + 0.07 * Math.sin(a * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
        sk.computeVertexNormals();
        add(g, sk, cloth, x, 0.62, z);
        stick(g, V(x, 0.05, z), V(x, 0.78, z), 0.05, timber);
        add(g, new THREE.SphereGeometry(0.11, 14, 9).scale(1.15, 0.9, 1), M.mint, x, 0.9, z);
        stick(g, V(x + 0.1, 0.9, z), V(x + 0.21, 0.98, z), 0.018, M.mint, 6);
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; add(g, new THREE.CylinderGeometry(0.05, 0.033, 0.055, 12), M.pink, x + Math.cos(a) * 0.38, 0.835, z + Math.sin(a) * 0.38); add(g, new THREE.CylinderGeometry(0.085, 0.07, 0.012, 14), M.white, x + Math.cos(a) * 0.38, 0.808, z + Math.sin(a) * 0.38); }
        for (let k = 0; k < 2; k++) {
          const a = k * Math.PI + 0.5 + x * 0.3;
          const cx = x + Math.cos(a) * 1.02;
          const cz = z + Math.sin(a) * 1.02;
          add(g, new THREE.CylinderGeometry(0.21, 0.2, 0.045, 16), M.leather, cx, 0.48, cz);
          for (let q = 0; q < 4; q++) stick(g, V(cx + Math.cos(q * 1.57 + 0.8) * 0.2, 0.05, cz + Math.sin(q * 1.57 + 0.8) * 0.2), V(cx + Math.cos(q * 1.57 + 0.8) * 0.15, 0.47, cz + Math.sin(q * 1.57 + 0.8) * 0.15), 0.017, M.leather, 5);
          for (const r of [0.2, 0.13]) { const h = add(g, new THREE.TorusGeometry(r, 0.014, 5, 14, Math.PI), M.leather, cx + Math.cos(a) * 0.19, 0.76 - (0.2 - r), cz + Math.sin(a) * 0.19, -a + Math.PI / 2); h.scale.y = 1.7; }
        }
      };
      table(-2.3, 0.5);
      table(0.2, 1.0);
      table(2.5, 0.3);
      // The counter, the cakes and the harp
      block(g, 3.2, 0.95, 0.55, timber, 0.1, 0.5, -1.75);
      block(g, 3.4, 0.06, 0.7, M.cream, 0.1, 1.0, -1.75);
      for (let k = 0; k < 3; k++) { const x = -0.9 + k * 0.7; add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.015, 18), M.white, x, 1.14, -1.7); stick(g, V(x, 1.03, -1.7), V(x, 1.14, -1.7), 0.025, M.white); add(g, new THREE.CylinderGeometry(0.15, 0.16, 0.12, 18), [M.pink, M.waffle, M.cream][k], x, 1.21, -1.7); ball(g, 0.03, M.red, x, 1.29, -1.7, 1, 7); }
      const harp = new THREE.Group();
      stick(harp, V(0.42, 0, 0), V(0.42, 1.55, 0), 0.035, M.brass);
      rope(harp, [V(0.42, 1.55, 0), V(0.2, 1.62, 0), V(0.0, 1.4, 0), V(-0.28, 1.45, 0), V(-0.42, 1.25, 0)], 0.04, M.brass, { seg: 16, sides: 6 });
      stick(harp, V(-0.42, 1.25, 0), V(0.3, 0.12, 0), 0.055, M.brass);
      for (let k = 0; k < 11; k++) { const x = -0.32 + k * 0.065; stick(harp, V(x, 1.4, 0), V(x, Math.max(0.12, 1.1 - (x + 0.42) * 1.55), 0), 0.004, M.cream, 3); }
      add(harp, new THREE.CylinderGeometry(0.25, 0.3, 0.12, 14), M.brass, 0.2, 0.06, 0);
      harp.position.set(3.2, 0.06, -1.5);
      harp.rotation.y = -0.4;
      g.add(harp);
      // The chandelier Albie won't explain
      const gem = mine(std({ color: '#d8f4ff', roughness: 0.05, emissive: '#a8d8ff', emissiveIntensity: 0.5 }));
      for (const [r, y, n] of [[1.05, 3.5, 14], [0.7, 3.8, 10], [0.36, 4.08, 6]]) {
        add(g, new THREE.TorusGeometry(r, 0.025, 6, 30).rotateX(Math.PI / 2), M.brass, 0, y, 0);
        for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; ball(g, 0.045, M.bulb, Math.cos(a) * r, y + 0.08, Math.sin(a) * r, 1.4, 6); add(g, new THREE.OctahedronGeometry(0.05).scale(0.7, 1.7, 0.7), gem, Math.cos(a + 0.2) * r, y - 0.14, Math.sin(a + 0.2) * r); }
      }
      add(g, new THREE.OctahedronGeometry(0.13).scale(0.7, 1.7, 0.7), gem, 0, 3.2, 0);
      stick(g, V(0, 4.1, 0), V(0, 11, 0), 0.02, M.brass, 5);
      halo(g, 2.6, 0, 3.6, 0.2);
      pool(g, 3.6, 0, 0.3, 0.12);
      for (const s of [-1, 1]) stick(g, V(s * 1.7, 0, -2.2), V(s * 1.7, 2.75, -2.2), 0.05, M.brass);
      sign(g, 3.6, 0.72, [['THE UNDERGROUND TEA ROOM', 0.4], ['Ten till two. Always twilight.', 0.25]], { bg: '#4a2f4c', y: 2.45, z: -2.14, lit: true, font: 'Georgia, serif' });
      for (const s of [-1, 1]) kit.pot(g, s * 3.5, 1.9, 1.2);
    } },
  };

  lamps[0].position.set(0, 4.6, -4.2);
  lamps[0].distance = 22;
  lamps[1].position.set(5.0, 1.9, 1.9);
  lamps[2].color.set('#8af0ff');
  lamps[2].distance = 16;

  return {
    beds, secrets, builds,
    air: { fog: '#1c1216', near: 16, far: 62, hemiS: '#a898c0', hemiG: '#7a4a34', hemiI: 1.15, sun: '#ffdcae', sunI: 1.5, dir: [-0.35, 1, 0.5], night: 0.3, env: 0.35 },
    bound: { x0: -10, x1: 10, z0: -12, z1: 9, y1: 8 },
    shadow: V(0, 0, -3),
    cams: [
      { name: 'THE BIG CHAMBER', t: [0, 2.3, -5], p: [1.6, 5.0, 12.2], pt: [0, 2.6, -6], pp: [0.6, 5.6, 12.8] },
      { name: 'THE LEDGES', t: [0, 2.2, -7.2], p: [-1.2, 4.6, 3.6], pt: [0, 2.0, -7.4], pp: [-0.6, 6.0, 7.6] },
      { name: 'THE LIFT', t: [-6.6, 1.9, -3.4], p: [2.4, 3.2, 4.4], pt: [-7.2, 2.2, -4], pp: [1.6, 3.8, 6.4] },
      { name: 'NANCE’S CORNER', t: [7.2, 1.3, 1.9], p: [-1.6, 3.3, 8.2], pt: [7.4, 1.4, 2.2], pp: [-2.6, 4.2, 8.8] },
    ],
    update(t, { built, state }) {
      for (let i = 0; i < MN; i++) { const [x, y, z, s] = ms[i]; mp[i * 3] = x + Math.sin(t * 0.13 + s) * 0.8; mp[i * 3 + 1] = (y + t * 0.03 + s) % 7; mp[i * 3 + 2] = z + Math.cos(t * 0.1 + s * 2) * 0.8; }
      motes.geometry.attributes.position.needsUpdate = true;
      gemMat.emissiveIntensity = 0.75 + 0.2 * Math.sin(t * 0.7);
      beamMat.opacity = 0.09 + 0.02 * Math.sin(t * 0.5);
      poss.rotation.z = Math.sin(t * 0.8) * 0.06;
      lamps[0].intensity = built('lamps') ? 46 : 32;
      lamps[1].intensity = 9;
      // The third lamp goes where it's most use: the tea room's chandelier, or a cold gleam off the crystals.
      if (built('tearoom')) { lamps[2].color.set('#ffd8a0'); lamps[2].position.set(8.4, 3.0, 3.9); lamps[2].intensity = 16; } else { lamps[2].position.set(8, 2.2, -4.5); lamps[2].intensity = 12 + (state.areas.found.mine && state.areas.found.mine.seam ? 14 : 0); }
    },
  };
}
const xyz = (p) => ({ x: p.x, y: p.y, z: p.z });
// Join up the corners of a ball that sit in the same place, so its shading is smooth.
function weld(g) {
  const p = g.attributes.position;
  const at = new Map();
  const pos = [];
  const index = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
    if (!at.has(k)) { at.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
    index.push(at.get(k));
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.setIndex(index);
  o.computeVertexNormals();
  return o;
}
