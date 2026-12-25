// The town along the road (v1.2), the bits and pieces that make the farm pretty, and the forest of
// giants out east. Nothing here is built until the player builds it: each place, decoration and
// giant is put together the first time it's needed and merged by material, so a new farm carries
// only the pegged-out notices and an old one pays for what it has and no more.
import * as THREE from 'three';
import { box, corrugatedSheet, contactShadow, bakeGroup, canvasTex, rng, fixAllNormals } from './util.js';
import { dress } from './phototex.js';
import { heightAt } from './ground.js';
import { bullnose } from './homestead.js';
import { PHONE } from './quality.js';
import { createVisitors, GUEST_AT, SHOW_AT } from './visitors.js';
import { nextShow } from '../weeks.js';

// Where each place stands: [x, z, way it faces (0 = south, towards the farm)].
export const SITES = {
  stall: [-19.8, -34.2, Math.PI / 2],
  kitchen: [5.2, -23.4, 0.2],
  bench: [-9.6, -59, -Math.PI / 2],
  gate: [39, -3, -Math.PI / 2],
  boots: [-28, -47.5, Math.PI / 2],
  icecream: [-29.4, -57.5, Math.PI / 2],
  pump: [-4.5, -50.5, 0],
  bath: [-9.5, -70, -Math.PI / 2],
  hall: [-33, -69, Math.PI / 2],
  station: [-15, -82, 0],
};
export const SPOT_AT = {
  galah: [6.6, -25.4, 0.3], southgate: [-4.6, 20.3, 0], west: [-35.4, -6.8, 0.8], eastgate: [33.8, 6.8, -0.8], southwest: [-18, 17.4, 0.2],
  dam: [22, -35.6, 0], southeast: [24, 15.4, -0.4], westgate: [-29.8, 7.6, 0.9], north: [-23.8, -28.4, 0.5], townsquare: [-25.8, -40.6, 0.9],
};
export const FOREST = { x0: 44, x1: 62, z0: -15, z1: 14, x: 52, z: -1 };
// Where the giants stand: a loose grid with a path left through the middle from the gate.
const SLOTS = (() => {
  const R = rng(515);
  const out = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) {
    const z = -14 + r * 4.6 + (R() - 0.5) * 1.8;
    out.push([44 + c * 3.5 + (r % 2) * 1.4 + (R() - 0.5) * 1.4, Math.abs(z + 2.5) < 1.6 ? z + (z > -2.5 ? 1.7 : -1.7) : z, R() * 6, 0.8 + R() * 0.45]);
  }
  // The middle fills first, by the path, so even three of them look like a forest starting.
  return out.sort((a, b) => Math.hypot(a[0] - 46, a[1] + 2.5) - Math.hypot(b[0] - 46, b[1] + 2.5));
})();

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createTown(scene, T, { plantOf, plantVersion }) {
  const root = new THREE.Group();
  root.userData.keep = true;
  scene.add(root);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });

  // ---- Materials, shared by the whole town ----
  const M = {
    sandstone: std({ map: T.houseStone && T.houseStone.map, color: '#d8b88a' }),
    brick: std({ map: T.houseBrick && T.houseBrick.map, color: '#c08068' }),
    timber: std({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#b8a48a', roughness: 0.95 }),
    roof: std({ color: '#b8b4aa', roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide }),
    redRoof: std({ color: '#a2503a', roughness: 0.65, metalness: 0.3, side: THREE.DoubleSide }),
    white: std({ color: '#ece4d2' }),
    pink: std({ color: '#e8b0b8' }),
    mint: std({ color: '#a8d4c0' }),
    green: std({ color: '#2f5a42', roughness: 0.55 }),
    navy: std({ color: '#2c4560', roughness: 0.6 }),
    red: std({ color: '#b03a2c', roughness: 0.5 }),
    cream: std({ color: '#f0dfb8', roughness: 0.6 }),
    brass: std({ color: '#c89a48', roughness: 0.35, metalness: 0.8 }),
    steel: std({ color: '#a8aaa6', roughness: 0.45, metalness: 0.75 }),
    dark: std({ color: '#2a2622', roughness: 0.7 }),
    door: std({ color: '#3a6048' }),
    stripe: std({ side: THREE.DoubleSide, map: canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2e6cc' : '#b8463a'; g.fillRect((i * w) / 8, 0, w / 8, h); } }, { repeat: [1, 1] }) }),
    concrete: std({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2, color: '#d2c4ac' }),
    leather: std({ color: '#7a4a2c', roughness: 0.55 }),
    waffle: std({ color: '#d8a050', roughness: 0.8 }),
    leaf: std({ color: '#5f8a42', side: THREE.DoubleSide }),
    lavender: std({ color: '#8a6ad0', emissive: '#5a3ab0', emissiveIntensity: 0.1 }),
    petal: std({ color: '#f6b81e', emissive: '#c87a00', emissiveIntensity: 0.12, side: THREE.DoubleSide }),
    pumpkin: std({ map: T.lanternSkin || null, color: '#e87a1c', emissive: '#ff6a10', emissiveIntensity: 0.05, roughness: 0.55 }),
    straw: std({ color: '#d8b860', side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: '#d8f0e8', transparent: true, opacity: 0.2, roughness: 0.12, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    // Lit from inside after dark.
    window: std({ color: '#6a7a80', roughness: 0.15, metalness: 0.3, emissive: '#ffb860', emissiveIntensity: 0 }),
    bulb: std({ color: '#fff0c8', emissive: '#ffc870', emissiveIntensity: 0.4 }),
    neon: std({ color: '#ff9ab0', emissive: '#ff4a78', emissiveIntensity: 0.5 }),
    neonG: std({ color: '#c8ff9a', emissive: '#8aff3a', emissiveIntensity: 0.5 }),
    coals: std({ color: '#5a2010', emissive: '#ff5a18', emissiveIntensity: 1 }),
    water: new THREE.MeshStandardMaterial({ color: '#3fb8b0', roughness: 0.08, metalness: 0.1, emissive: '#1a8a88', emissiveIntensity: 0.12, transparent: true, opacity: 0.9 }),
    flower: std({ side: THREE.DoubleSide, transparent: false, visible: false }),
    lamp: new THREE.MeshBasicMaterial({ map: T.glow, color: '#ffc070', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  dress(M.sandstone, 'sandstone', { repeat: [0.5, 0.5], tint: '#f0dcb8' });
  dress(M.brick, 'brick', { repeat: [0.6, 0.6], tint: '#e8c8b8' });
  dress(M.timber, 'timber', { tint: '#d8c8b0' });
  dress([M.roof, M.redRoof], 'galvanised', { repeat: [0.5, 0.5] }).then(() => { M.redRoof.color.set('#c0604a'); });
  dress([M.white, M.pink, M.mint], 'white-paint', { repeat: [0.5, 0.5] }).then(() => { M.pink.color.set('#ffc4ca'); M.mint.color.set('#b0e4cc'); });
  dress(M.door, 'green-door');
  dress(M.leather, 'boot-leather', { repeat: [0.7, 0.7], tint: '#e0b08a' });
  dress(M.flower, 'geranium', { png: true }).then(() => { M.flower.visible = !!M.flower.map; });

  // ---- Shapes ----
  const add = (g, geo, mat, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // A box whose pictures are laid on by the metre, so stone is stone-sized on any wall.
  function block(g, w, h, d, mat, x, y, z, ry = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * dims[i >> 2][0], uv.getY(i) * dims[i >> 2][1]);
    return add(g, geo, mat, x, y, z, ry);
  }
  const stick = (g, a, b, r, mat, seg = 8) => {
    const d = b.clone().sub(a);
    const m = add(g, new THREE.CylinderGeometry(r * 0.92, r, d.length(), seg), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return m;
  };
  const ball = (g, r, mat, x, y, z, sy = 1, seg = 14) => { const m = add(g, new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat, x, y, z); m.scale.y = sy; return m; };
  // A corrugated sheet roof from (y0 at z0) to (y1 at z1), w wide.
  function sheet(g, w, z0, y0, z1, y1, mat = M.roof) {
    const len = Math.hypot(z1 - z0, y1 - y0);
    const m = add(g, corrugatedSheet(w, len, { pitch: PHONE ? 0.2 : 0.14, depth: 0.025 }), mat, 0, (y0 + y1) / 2, (z0 + z1) / 2);
    m.rotation.x = -Math.PI / 2 + Math.atan2(y0 - y1, z1 - z0);
    return m;
  }
  // Lettering painted straight on to a board. lines: [text, size, colour?]
  function sign(g, w, h, lines, { bg = '#2f4a3a', ink = '#f4e6c4', x = 0, y = 0, z = 0, ry = 0, font = 'Georgia, serif', frame = true, lit = false } = {}) {
    const tex = canvasTex(512, Math.max(32, Math.round((512 * h) / w)), (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      const R = rng(Math.round(w * 100 + lines.length));
      c.globalAlpha = 0.16;
      for (let i = 0; i < 260; i++) { c.fillStyle = R() < 0.5 ? '#000' : '#fff'; c.fillRect(R() * W, R() * H, 1 + R() * 26, 1); }
      c.globalAlpha = 1;
      if (frame) { c.strokeStyle = ink; c.lineWidth = Math.max(3, H * 0.018); c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9); }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const total = lines.reduce((a, l) => a + l[1], 0);
      let yy = (1 - total * 1.12) / 2;
      for (const [text, size, col] of lines) {
        let px = size * H;
        c.font = `700 ${px}px ${font}`;
        const tw = c.measureText(text).width;
        if (tw > W * 0.86) { px *= (W * 0.86) / tw; c.font = `700 ${px}px ${font}`; }
        c.fillStyle = col || ink;
        c.fillText(text, W / 2, (yy + (size * 1.12) / 2) * H);
        yy += size * 1.12;
      }
    });
    const mat = std({ map: tex, roughness: 0.75, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0 });
    mat.userData.lit = lit ? 0.9 : 0.35;
    signs.push(mat);
    const m = add(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, ry);
    m.castShadow = false;
    return m;
  }
  const signs = [];
  // Halos round lamps, one draw for each place.
  function halo(g, r, x, y, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), M.lamp);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  // A warm pool of light on the ground.
  function pool(g, r, x, z, y = 0.14) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), M.lamp);
    m.position.set(x, y, z);
    g.add(m);
  }
  function pot(g, x, z, s = 1) {
    add(g, new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.32 * s, 10), M.red, x, 0.16 * s, z);
    for (let k = 0; k < 2; k++) { const c = add(g, new THREE.PlaneGeometry(0.6 * s, 0.6 * s).translate(0, 0.3 * s, 0), M.flower, x, 0.26 * s, z, k * 1.57); c.castShadow = false; }
  }
  // The front wall's outline: a curved or stepped parapet, like the shops in any country main street.
  function parapet(w, h, rise, kind) {
    const s = new THREE.Shape();
    const a = w / 2;
    s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, h);
    if (kind === 'step') { s.lineTo(a * 0.62, h); s.lineTo(a * 0.62, h + rise * 0.55); s.lineTo(a * 0.3, h + rise * 0.55); s.lineTo(a * 0.3, h + rise); s.lineTo(-a * 0.3, h + rise); s.lineTo(-a * 0.3, h + rise * 0.55); s.lineTo(-a * 0.62, h + rise * 0.55); s.lineTo(-a * 0.62, h); } else {
      s.lineTo(a * 0.72, h);
      s.bezierCurveTo(a * 0.6, h, a * 0.62, h + rise, 0, h + rise);
      s.bezierCurveTo(-a * 0.62, h + rise, -a * 0.6, h, -a * 0.72, h);
    }
    s.lineTo(-a, h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 });
  }
  // A main-street shop: walls, a parapet with its name on, windows either side of a door, and a
  // bullnose verandah over the footpath. Front faces +z.
  function shop(g, { w = 6.4, d = 6, h = 3.4, rise = 1.3, wall = M.sandstone, trim = M.brick, kind = 'curve', name, sub, bg, ink, post = M.green, awn = M.redRoof }) {
    block(g, w - 0.1, h, d - 0.3, wall, 0, h / 2, -d / 2 - 0.15);
    add(g, parapet(w, h + 0.5, rise, kind), wall, 0, 0, -0.3);
    for (const x of [-w / 2, w / 2]) {
      block(g, 0.36, h + 0.62, 0.42, trim, x, (h + 0.62) / 2, -0.12);
      ball(g, 0.17, M.cream, x, h + 0.78, -0.12);
    }
    block(g, w * 0.98, 0.1, 0.42, trim, 0, h + 0.42, -0.12);
    sheet(g, w - 0.3, -0.35, h + 0.55, -d - 0.2, h - 0.1);
    // Shopfront
    add(g, new THREE.PlaneGeometry(1.05, 2.15), M.door, 0, 1.13, 0.03);
    block(g, 1.3, 0.32, 0.12, trim, 0, 2.42, 0.03);
    for (const s of [-1, 1]) {
      const x = s * (w / 4 + 0.22);
      const ww = w / 2 - 1.15;
      add(g, new THREE.PlaneGeometry(ww, 1.55), M.window, x, 1.5, 0.035);
      block(g, ww + 0.24, 0.12, 0.22, trim, x, 0.66, 0.06);
      block(g, ww + 0.24, 0.14, 0.14, M.cream, x, 2.34, 0.05);
      for (const k of [-0.5, 0, 0.5]) block(g, 0.05, 1.55, 0.06, M.cream, x + k * ww, 1.5, 0.05);
      block(g, ww, 0.04, 0.05, M.cream, x, 1.95, 0.05);
    }
    // Footpath and verandah
    block(g, w + 0.8, 0.14, 2.7, M.concrete, 0, 0.05, 1.25);
    const bn = add(g, bullnose(w + 0.5, 2.3, 0.5, PHONE ? 0.24 : 0.15), awn, 0, 3.12, 0.02);
    bn.material.side = THREE.DoubleSide;
    block(g, w + 0.4, 0.12, 0.1, post, 0, 2.56, 2.24);
    const n = Math.max(3, Math.round(w / 2.2) + 1);
    for (let k = 0; k < n; k++) {
      const x = -w / 2 - 0.08 + (k * (w + 0.16)) / (n - 1);
      stick(g, V(x, 0.1, 2.24), V(x, 2.55, 2.24), 0.05, post);
      ball(g, 0.085, post, x, 0.55, 2.24, 0.6, 8);
      for (const s of [-1, 1]) {
        if ((k === 0 && s < 0) || (k === n - 1 && s > 0)) continue;
        const br = add(g, new THREE.TorusGeometry(0.34, 0.022, 5, 8, Math.PI / 2), post, x + s * 0.36, 2.16, 2.24);
        br.rotation.z = s > 0 ? Math.PI / 2 : 0;
      }
    }
    if (name) sign(g, w * 0.66, 0.86, sub ? [[name, 0.52], [sub, 0.2]] : [[name, 0.6]], { bg, ink, y: h + 0.5 + rise * 0.36, z: 0.02, lit: true });
    pot(g, -w / 2 + 0.3, 1.9, 1.1);
    pot(g, w / 2 - 0.35, 1.8, 1.0);
    halo(g, 1.5, 0, 2.4, 1.6);
    pool(g, w * 0.75, 0, 3.4, 0.2);
    pool(g, w * 0.5, 0, 1.4, 0.16);
  }
  function crates(g, x, z, cols) {
    const R = rng(Math.round(x * 91 + z * 17));
    cols.forEach((c, k) => {
      const cx = x + k * 0.72;
      block(g, 0.64, 0.26, 0.46, M.timber, cx, 0, z);
      const mat = produce(c);
      const cr = g.children[g.children.length - 1];
      cr.position.y = 1.08;
      for (let i = 0; i < 9; i++) ball(g, 0.1 + R() * 0.03, mat, cx - 0.2 + (i % 3) * 0.2, 1.25 + R() * 0.05, z - 0.13 + Math.floor(i / 3) * 0.13, 0.9, 8);
    });
  }
  const prodMats = {};
  const produce = (c) => prodMats[c] || (prodMats[c] = std({ color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.5 }));

  // ---- The places on the plan ----
  const spin = []; // things that turn: [object, axis, speed]
  const PLACES = {
    stall(g) {
      for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.9]) stick(g, V(x, 0, z), V(x, z > 0 ? 2.3 : 2.75, z), 0.06, M.timber);
      const a = add(g, new THREE.PlaneGeometry(3.7, 2.5, 1, 6), M.stripe, 0, 2.5, 0.15);
      a.rotation.x = -Math.PI / 2 + 0.24;
      const p = a.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, -0.35 * (p.getY(i) / 1.25) ** 2 * 0.3);
      for (let k = 0; k < 9; k++) { const sc = add(g, new THREE.CircleGeometry(0.205, 10, Math.PI, Math.PI), k % 2 ? M.cream : M.red, -1.64 + k * 0.41, 2.12, 1.38); sc.material.side = THREE.DoubleSide; }
      block(g, 3.1, 0.92, 0.7, M.timber, 0, 0.48, 0.35);
      crates(g, -1.08, 0.38, ['#e0408a', '#7a5ad0', '#f0a030', '#8ad048']);
      sign(g, 2.6, 0.5, [['MERV’S STALL', 0.6]], { bg: '#7a2a20', y: 0.52, z: 0.71 });
      block(g, 0.24, 0.3, 0.18, M.green, 1.3, 1.1, 0.12);
      sign(g, 0.62, 0.4, [['HONESTY BOX', 0.26], ['(it can tell)', 0.2]], { bg: '#f0e4c4', ink: '#3a2a1c', x: 1.05, y: 1.72, z: 0.92 });
      // Merv's chair. Stocktake.
      block(g, 0.5, 0.05, 0.5, M.green, -2.2, 0.45, 0.6, 0.4);
      block(g, 0.5, 0.55, 0.05, M.green, -2.3, 0.75, 0.38, 0.4);
      for (const [x, z] of [[-2.42, 0.4], [-1.98, 0.8], [-2.36, 0.86], [-2.0, 0.42]]) stick(g, V(x, 0, z), V(x, 0.45, z), 0.02, M.steel, 5);
      halo(g, 1.3, 0, 2.1, 0.8);
      pool(g, 2.6, 0, 1.2);
      ball(g, 0.07, M.bulb, 0, 2.2, 0.8);
      contactShadow(g, 0, 0.1, 2.2, 1.4, 0.5);
    },
    kitchen(g) {
      // Dot's grill: a drum on its side, a stack, and a board out the front.
      const drum = add(g, new THREE.CylinderGeometry(0.42, 0.42, 1.5, 18, 1, false, 0, Math.PI), M.dark, 0, 0.95, 0);
      drum.rotation.set(0, 0, Math.PI / 2);
      drum.rotation.x = Math.PI / 2 + Math.PI / 2;
      add(g, new THREE.BoxGeometry(1.42, 0.05, 0.72), M.coals, 0, 0.92, 0);
      for (let k = 0; k < 13; k++) stick(g, V(-0.66 + k * 0.11, 0.99, -0.38), V(-0.66 + k * 0.11, 0.99, 0.38), 0.012, M.steel, 5);
      for (const x of [-0.55, 0.55]) for (const z of [-0.28, 0.28]) stick(g, V(x * 1.15, 0, z * 1.2), V(x, 0.7, z), 0.03, M.dark, 6);
      stick(g, V(0.62, 0.9, -0.3), V(0.62, 2.5, -0.3), 0.08, M.steel);
      add(g, new THREE.ConeGeometry(0.2, 0.16, 12), M.steel, 0.62, 2.62, -0.3);
      const R = rng(8);
      for (let k = 0; k < 6; k++) ball(g, 0.1, k % 2 ? produce('#c86a3a') : produce('#e0b050'), -0.5 + k * 0.19, 1.03, -0.12 + R() * 0.26, 0.4, 10);
      const b = new THREE.Group();
      b.position.set(-1.7, 0, 0.5);
      b.rotation.y = 0.35;
      g.add(b);
      sign(b, 0.86, 1.15, [['TODAY', 0.13, '#ffd27a'], ['Whatever', 0.15], ['you grew', 0.15], ['No swaps', 0.09, '#ff9a8a'], ['Dot', 0.1, '#b6ff6a']], { bg: '#22302a', y: 0.7, z: 0.03 }).rotation.x = -0.16;
      stick(b, V(-0.4, 0, 0.16), V(-0.4, 1.32, -0.06), 0.03, M.timber, 5);
      stick(b, V(0.4, 0, 0.16), V(0.4, 1.32, -0.06), 0.03, M.timber, 5);
      halo(g, 1.1, 0, 1.05, 0.3);
      contactShadow(g, 0, 0, 1.2, 0.8, 0.6);
    },
    bench(g) {
      const w = 6.6;
      const d = 4.2;
      const h = 2.3;
      const top = 3.7;
      for (const z of [-d / 2, d / 2]) block(g, w, 0.7, 0.28, M.brick, 0, 0.35, z);
      for (const x of [-w / 2, w / 2]) block(g, 0.28, 0.7, d, M.brick, x, 0.35, 0);
      for (let k = 0; k <= 6; k++) {
        const x = -w / 2 + (k * w) / 6;
        for (const s of [-1, 1]) {
          stick(g, V(x, 0.7, (s * d) / 2), V(x, h, (s * d) / 2), 0.035, M.white, 5);
          stick(g, V(x, h, (s * d) / 2), V(x, top, 0), 0.035, M.white, 5);
        }
      }
      for (const s of [-1, 1]) {
        stick(g, V(-w / 2, h, (s * d) / 2), V(w / 2, h, (s * d) / 2), 0.05, M.white, 5);
        stick(g, V(-w / 2, 1.5, (s * d) / 2), V(w / 2, 1.5, (s * d) / 2), 0.025, M.white, 5);
        add(g, new THREE.PlaneGeometry(w, h - 0.7), M.glass, 0, (h + 0.7) / 2, (s * d) / 2);
        const len = Math.hypot(d / 2, top - h);
        const p = add(g, new THREE.PlaneGeometry(w, len), M.glass, 0, (h + top) / 2, (s * d) / 4);
        p.rotation.x = s * (-Math.PI / 2 + Math.atan2(top - h, d / 2));
        // Gable ends
        const e = new THREE.Shape();
        e.moveTo(-d / 2, 0.7); e.lineTo(d / 2, 0.7); e.lineTo(d / 2, h); e.lineTo(0, top); e.lineTo(-d / 2, h);
        add(g, new THREE.ShapeGeometry(e), M.glass, (s * w) / 2, 0, 0, Math.PI / 2);
      }
      stick(g, V(-w / 2 - 0.1, top, 0), V(w / 2 + 0.1, top, 0), 0.07, M.green, 6);
      for (const x of [-w / 2 - 0.1, w / 2 + 0.1]) ball(g, 0.12, M.brass, x, top + 0.1, 0, 1.4, 10);
      // Pru's bench of seedlings, some of them leaning towards the kettle.
      for (const z of [-1.3, 1.3]) {
        block(g, w - 0.9, 0.07, 0.8, M.timber, 0, 0.98, z);
        const ids = z < 0 ? ['duskspud', 'saltbush', 'sparkbeet'] : ['wheat', 'lantern', 'saltbush'];
        for (let k = 0; k < 6; k++) {
          const x = -2.5 + k;
          add(g, new THREE.CylinderGeometry(0.16, 0.12, 0.22, 9), M.red, x, 1.12, z);
          const pl = plantOf(ids[k % 3], 0.8, 60 + k);
          pl.scale.setScalar(0.5);
          pl.position.set(x, 1.2, z);
          g.add(pl);
        }
      }
      for (const x of [-1.8, 0, 1.8]) { ball(g, 0.09, M.bulb, x, 2.75, 0); halo(g, 1.2, x, 2.7, 0.2); }
      sign(g, 2.6, 0.62, [['SPLICING', 0.5], ['please do not feed the seedlings', 0.18]], { bg: '#2f5a42', y: 2.68, z: d / 2 + 0.12, lit: true });
      add(g, new THREE.PlaneGeometry(1, 2), M.door, 0, 1.02, d / 2 + 0.16);
      contactShadow(g, 0, 0, w / 2 + 0.8, d / 2 + 0.8, 0.5);
    },
    gate(g) {
      const R = rng(77);
      for (const x of [-2.3, 2.3]) {
        stick(g, V(x, -0.2, 0), V(x + (x > 0 ? -0.15 : 0.1), 4.6, 0), 0.24, M.timber, 10);
        ball(g, 0.2, M.neonG, x * 0.86, 3.2, 0.34);
        halo(g, 1.7, x * 0.86, 3.2, 0.5);
        block(g, 0.9, 0.5, 0.9, M.sandstone, x, 0.2, 0, 0.2);
      }
      // A bowed beam, cut from one long limb.
      let last = null;
      for (let k = 0; k <= 8; k++) {
        const x = -3 + k * 0.75;
        const p = V(x, 4.35 + Math.sin((k / 8) * Math.PI) * 0.75, Math.sin(k * 1.7) * 0.05);
        if (last) stick(g, last, p, 0.2, M.timber, 9);
        last = p;
      }
      sign(g, 3.3, 0.95, [['THE FOREST', 0.44], ['Keep to the path. The path will keep to you.', 0.15]], { bg: '#24382a', ink: '#d8ff9a', y: 3.7, z: 0.16, lit: true });
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        const x = s * (3.4 + k * 1.6);
        stick(g, V(x, -0.1, 0), V(x + (R() - 0.5) * 0.12, 1.2 + R() * 0.15, 0), 0.07, M.timber, 6);
        if (k) for (const y of [0.45, 0.95]) stick(g, V(x, y, 0), V(x - s * 1.6, y + (R() - 0.5) * 0.08, 0), 0.03, M.timber, 5);
      }
    },
    boots(g) {
      shop(g, { name: 'ILSE’S BOOTS', sub: 'they will outlive you', bg: '#3a2418', post: M.navy, awn: M.roof });
      // The boot on the roof. You can see it from the farm.
      const s = new THREE.Shape();
      s.moveTo(-0.55, 0); s.lineTo(1.15, 0); s.bezierCurveTo(1.45, 0.02, 1.5, 0.5, 1.15, 0.62); s.bezierCurveTo(0.7, 0.72, 0.42, 0.85, 0.34, 1.15); s.lineTo(0.4, 2.1); s.lineTo(-0.55, 2.16); s.bezierCurveTo(-0.48, 1.3, -0.62, 0.7, -0.55, 0);
      const boot = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.18, bevelSegments: 4, curveSegments: 12 });
      // Turned towards the farm, so it reads as a boot from down the road.
      const B = new THREE.Group();
      B.position.set(0, 0, -0.9);
      B.rotation.y = 0.85;
      g.add(B);
      add(B, boot, M.leather, -0.3, 5.55, -0.25);
      block(B, 2.05, 0.16, 0.95, M.dark, 0.02, 5.36, 0);
      block(B, 0.6, 0.3, 0.9, M.dark, -0.55, 5.22, 0);
      for (let k = 0; k < 4; k++) block(B, 0.34, 0.05, 0.9, M.cream, 0.14 + (k === 0 ? 0.1 : 0), 6.5 + k * 0.27, 0);
      contactShadow(g, 0, -1.5, 4.2, 5, 0.5);
    },
    icecream(g) {
      shop(g, { w: 5.4, d: 4.6, h: 3.1, rise: 1.0, wall: M.pink, trim: M.white, name: 'KEV’S ICES', sub: 'fourteen flavours, three legal', bg: '#f6ecd8', ink: '#b0405a', post: M.white, awn: M.stripe });
      const cone = add(g, new THREE.ConeGeometry(0.62, 1.9, 20), M.waffle, 0, 5.6, -0.4);
      cone.rotation.x = Math.PI;
      ball(g, 0.68, M.pink, 0, 6.75, -0.4, 0.9, 20);
      ball(g, 0.58, M.mint, 0.06, 7.45, -0.4, 0.9, 20);
      ball(g, 0.44, M.cream, -0.03, 8.02, -0.4, 0.95, 18);
      ball(g, 0.14, M.neon, 0, 8.52, -0.4, 1, 12);
      halo(g, 0.8, 0, 8.52, -0.2);
      contactShadow(g, 0, -1, 3.6, 4, 0.5);
    },
    pump(g) {
      const H = 7;
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        stick(g, V(x * 1.5, 0, z * 1.5), V(x * 0.95, H, z * 0.95), 0.11, M.timber, 7);
        for (let k = 0; k < 3; k++) {
          const y0 = (k * H) / 3;
          const y1 = ((k + 1) * H) / 3;
          const w0 = 1.5 - (0.55 * y0) / H;
          const w1 = 1.5 - (0.55 * y1) / H;
          // Each side's cross-brace and rail
          const [nx, nz] = x * z > 0 ? [-x, z] : [x, -z];
          stick(g, V(x * w0, y0, z * w0), V(nx * w1, y1, nz * w1), 0.03, M.steel, 5);
          stick(g, V(x * w1, y1, z * w1), V(nx * w1, y1, nz * w1), 0.05, M.timber, 5);
        }
      }
      block(g, 2.7, 0.12, 2.7, M.timber, 0, H + 0.06, 0);
      const tank = corrugatedSheet(Math.PI * 2 * 1.25, 1.8, { pitch: 0.18, depth: 0.02 });
      const p = tank.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 1.25; const r = 1.25 + p.getZ(i); const y = p.getY(i); p.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r); }
      tank.computeVertexNormals();
      add(g, tank, M.roof, 0, H + 1.02, 0);
      add(g, new THREE.ConeGeometry(1.42, 0.6, 24), M.redRoof, 0, H + 2.22, 0);
      sign(g, 1.9, 0.6, [['JAN’S WATER', 0.5], ['don’t ask', 0.24]], { bg: '#2c4560', y: H + 1.05, z: 1.31 });
      stick(g, V(0, 0, 0), V(0, H, 0), 0.07, M.steel, 7);
      // The sprinkler, turning on top.
      const arm = new THREE.Group();
      arm.userData.keep = true;
      arm.position.set(0, H + 2.7, 0);
      for (const a of [0, 1, 2]) { const e = V(Math.cos(a * 2.094) * 1.7, 0.1, Math.sin(a * 2.094) * 1.7); stick(arm, V(0, 0, 0), e, 0.035, M.brass, 6); ball(arm, 0.07, M.brass, e.x, e.y, e.z, 1, 8); }
      bakeGroup(arm);
      g.add(arm);
      spin.push([arm, 'y', 0.9]);
      contactShadow(g, 0, 0, 2.4, 2.4, 0.45);
    },
    bath(g) {
      const w = 13;
      const d = 6.4;
      block(g, w + 3, 0.5, 1.5, M.concrete, 0, 0.12, d / 2 + 0.75);
      block(g, w + 3, 0.5, 1.5, M.concrete, 0, 0.12, -d / 2 - 0.75);
      for (const s of [-1, 1]) block(g, 1.5, 0.5, d, M.concrete, s * (w / 2 + 0.75), 0.12, 0);
      const wat = add(g, new THREE.PlaneGeometry(w, d), M.water, 0, 0.26, 0);
      wat.rotation.x = -Math.PI / 2;
      wat.castShadow = false;
      for (const z of [-1.1, 1.1]) for (let k = 0; k < 24; k++) ball(g, 0.07, k % 2 ? M.red : M.cream, -w / 2 + 0.3 + k * 0.54, 0.29, z, 0.8, 6);
      // Diving board, and the changing boxes in a row.
      for (const z of [-0.35, 0.35]) stick(g, V(-w / 2 - 1.1, 0.3, z), V(-w / 2 - 0.8, 1.4, z), 0.05, M.steel, 6);
      block(g, 2.7, 0.07, 0.6, M.navy, -w / 2 + 0.1, 1.42, 0);
      const cols = [M.pink, M.mint, M.cream, M.navy, M.red];
      cols.forEach((m, k) => {
        const x = -4.6 + k * 2.3;
        const z = -d / 2 - 2.6;
        block(g, 1.6, 2.1, 1.6, m, x, 1.15, z);
        for (const s of [-1, 1]) { const r = add(g, new THREE.BoxGeometry(1.12, 0.07, 1.9), M.roof, x + s * 0.46, 2.5, z); r.rotation.z = -s * 0.7; }
        const tri = new THREE.Shape(); tri.moveTo(-0.8, 0); tri.lineTo(0.8, 0); tri.lineTo(0, 0.7);
        add(g, new THREE.ShapeGeometry(tri), m, x, 2.18, z + 0.8);
        add(g, new THREE.PlaneGeometry(0.75, 1.7), M.white, x, 1.05, z + 0.81);
      });
      for (const x of [-1.8, 1.8]) stick(g, V(x, 0.2, d / 2 + 1.9), V(x, 3.1, d / 2 + 1.9), 0.09, M.white);
      sign(g, 3.9, 0.9, [['SWIMMING BATH', 0.44], ['No bombing. Except Thursdays.', 0.2]], { bg: '#2a6a78', y: 2.9, z: d / 2 + 2.0, lit: true });
      for (const [x, z, m] of [[4.2, d / 2 + 0.9, M.red], [-5, d / 2 + 0.9, M.navy]]) parasol(g, x, z, m);
      halo(g, 2, 0, 1.6, d / 2 + 1.4);
      pool(g, 4, 0, d / 2 + 2.6, 0.4);
    },
    hall(g) {
      shop(g, { w: 9.4, d: 10, h: 5, rise: 2, wall: M.brick, trim: M.cream, kind: 'step', name: null, post: M.dark, awn: M.redRoof });
      sign(g, 5, 1.1, [['THE LYRIC', 0.6], ['pictures nightly, weather and Viv permitting', 0.16]], { bg: '#2a1830', ink: '#ffd27a', y: 6.15, z: 0.04, lit: true });
      // The fin, with bulbs up both edges.
      block(g, 0.3, 4.6, 1.3, M.navy, 0, 0, 0);
      const fin = g.children[g.children.length - 1];
      fin.position.set(-3.7, 6, 0.7);
      for (let k = 0; k < 10; k++) for (const z of [0.12, 1.28]) ball(g, 0.075, M.bulb, -3.7, 3.95 + k * 0.45, z, 1, 6);
      for (const s of [-1, 1]) sign(g, 1.0, 4.1, [['L', 0.16], ['Y', 0.16], ['R', 0.16], ['I', 0.16], ['C', 0.16]], { bg: '#8a2438', ink: '#ffe2a8', x: -3.7 + s * 0.16, y: 6, z: 0.7, ry: (s * Math.PI) / 2, lit: true });
      for (let k = 0; k < 17; k++) ball(g, 0.06, M.bulb, -4.6 + k * 0.575, 2.72, 2.32, 1, 6);
      sign(g, 3.4, 0.72, [['TONIGHT: BOTH FILMS', 0.36], ['BRING A CUSHION', 0.26]], { bg: '#f6ecd0', ink: '#2a1a10', y: 3.95, z: 0.05, lit: true });
      halo(g, 2.6, 0, 3, 2);
      halo(g, 1.6, -3.7, 6, 1.6);
      contactShadow(g, 0, -4, 6.6, 8, 0.5);
    },
    station(g) {
      // The line, running out of one sandhill and into another.
      for (const z of [2.9, 4.0]) block(g, 24, 0.12, 0.08, M.steel, 0, 0.28, z);
      for (let k = 0; k < 30; k++) block(g, 0.26, 0.12, 2.1, M.timber, -11.6 + k * 0.8, 0.14, 3.45);
      block(g, 11, 0.8, 3, M.concrete, 0, 0.3, 0.6);
      block(g, 11, 0.06, 0.24, M.cream, 0, 0.72, 1.95);
      block(g, 5, 2.6, 0.2, M.timber, 0, 2, -0.7);
      for (const x of [-2.4, 2.4]) { stick(g, V(x, 0.7, 1.2), V(x, 3.2, 1.2), 0.08, M.green); block(g, 0.2, 2.6, 1.0, M.timber, x, 2, -0.2); }
      sheet(g, 5.8, -1.1, 3.75, 1.7, 3.2, M.redRoof);
      block(g, 3.4, 0.08, 0.5, M.timber, 0, 1.15, -0.3);
      sign(g, 3, 0.62, [['GLOWSTEAD', 0.6]], { bg: '#f2e6c8', ink: '#2c4560', y: 2.55, z: -0.58 });
      for (const x of [-4.7, 4.7]) {
        stick(g, V(x, 0.7, 0.6), V(x, 3.4, 0.6), 0.055, M.green);
        ball(g, 0.18, M.bulb, x, 3.5, 0.6);
        halo(g, 1.5, x, 3.5, 0.8);
      }
      // The 4.10, waiting. A little cream and red rail motor.
      const s = new THREE.Shape();
      s.moveTo(-1.15, 0); s.lineTo(1.15, 0); s.lineTo(1.15, 1.7); s.bezierCurveTo(1.1, 2.35, 0.6, 2.5, 0, 2.5); s.bezierCurveTo(-0.6, 2.5, -1.1, 2.35, -1.15, 1.7);
      add(g, new THREE.ExtrudeGeometry(s, { depth: 7.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.35, bevelSegments: 4 }), M.cream, -3.8, 0.75, 3.45, Math.PI / 2);
      for (const z of [2.27, 4.63]) block(g, 7.7, 0.85, 0.04, M.red, 0, 1.25, z);
      for (let k = 0; k < 8; k++) for (const s2 of [-1, 1]) add(g, new THREE.PlaneGeometry(0.7, 0.72), M.window, -3.25 + k * 0.93, 2.15, 3.45 + s2 * 1.22, s2 < 0 ? Math.PI : 0);
      for (const x of [-2.6, -1.8, 1.8, 2.6]) for (const z of [2.75, 4.15]) { const wh = add(g, new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16), M.dark, x, 0.66, z); wh.rotation.x = Math.PI / 2; }
      for (const x of [-4.2, 4.2]) ball(g, 0.14, M.bulb, x, 1.35, 3.45);
      contactShadow(g, 0, 2, 6.4, 3.4, 0.5);
    },
  };

  function parasol(g, x, z, mat = M.stripe, y = 0) {
    stick(g, V(x, y, z), V(x, y + 2.5, z), 0.035, M.timber, 6);
    const p = add(g, new THREE.ConeGeometry(1.35, 0.55, 8, 1, true), mat, x, y + 2.42, z);
    p.material.side = THREE.DoubleSide;
  }

  // ---- Things to put about ----
  const petals = (() => {
    const s = new THREE.Shape();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const b = ((k + 0.5) / 16) * Math.PI * 2;
      if (!k) s.moveTo(Math.cos(a) * 0.14, Math.sin(a) * 0.14);
      s.quadraticCurveTo(Math.cos(a + 0.02) * 0.3, Math.sin(a + 0.02) * 0.3, Math.cos(b) * 0.36, Math.sin(b) * 0.36);
      const c = ((k + 1) / 16) * Math.PI * 2;
      s.quadraticCurveTo(Math.cos(c - 0.02) * 0.3, Math.sin(c - 0.02) * 0.3, Math.cos(c) * 0.14, Math.sin(c) * 0.14);
    }
    return new THREE.ShapeGeometry(s, 3);
  })();
  const leafShape = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.17, 0.2, 0, 0.5); s.quadraticCurveTo(-0.17, 0.2, 0, 0); return new THREE.ShapeGeometry(s, 5); })();
  const ITEMS = {
    sunflowers(g) {
      const R = rng(31);
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4;
        const r = 0.35 * Math.sqrt(k + 0.3);
        const x = Math.cos(a) * r * 1.4;
        const z = Math.sin(a) * r;
        const h = 1.5 + R() * 0.9;
        const top = V(x + 0.05, h, z + 0.1);
        stick(g, V(x, 0, z), top, 0.028, M.leaf, 5);
        const f = new THREE.Group();
        f.position.copy(top);
        f.rotation.set(-0.25 - R() * 0.2, (R() - 0.5) * 0.9, 0);
        g.add(f);
        add(f, petals, M.petal, 0, 0, 0.05);
        add(f, petals, M.petal, 0, 0, 0.035).rotation.z = 0.2;
        ball(f, 0.15, M.dark, 0, 0, 0.04, 1, 10).scale.z = 0.35;
        for (let j = 0; j < 4; j++) { const l = add(g, leafShape, M.leaf, x, h * (0.25 + j * 0.16), z, R() * 6); l.rotation.x = 0.9; l.scale.setScalar(0.9); }
      }
      contactShadow(g, 0, 0, 1.6, 1.2, 0.5);
    },
    bench(g) {
      for (let k = 0; k < 4; k++) block(g, 1.7, 0.04, 0.1, M.timber, 0, 0.46, -0.15 + k * 0.13);
      for (let k = 0; k < 3; k++) { const b = block(g, 1.7, 0.1, 0.035, M.timber, 0, 0.62 + k * 0.14, -0.24 - k * 0.03); b.rotation.x = -0.15; }
      for (const x of [-0.72, 0.72]) { stick(g, V(x, 0, 0.24), V(x, 0.46, 0.2), 0.03, M.green, 6); stick(g, V(x, 0, -0.3), V(x, 1.02, -0.34), 0.03, M.green, 6); stick(g, V(x, 0.7, -0.26), V(x, 0.68, 0.24), 0.028, M.green, 6); }
      parasol(g, 1.15, -0.1);
      pot(g, -1.25, 0.05, 1.2);
      contactShadow(g, 0, 0, 1.3, 0.8, 0.5);
    },
    scarecrow(g) {
      stick(g, V(0, 0, 0), V(0, 1.95, 0), 0.04, M.timber, 6);
      stick(g, V(-0.85, 1.5, 0), V(0.85, 1.46, 0), 0.03, M.timber, 6);
      add(g, new THREE.CylinderGeometry(0.23, 0.3, 0.75, 12), M.navy, 0, 1.22, 0);
      for (const s of [-1, 1]) { stick(g, V(s * 0.2, 1.48, 0), V(s * 0.75, 1.46, 0), 0.085, M.navy, 8); stick(g, V(s * 0.1, 0.9, 0), V(s * 0.14, 0.25, 0.02), 0.095, M.leather, 8); }
      const R = rng(4);
      for (let k = 0; k < 26; k++) { const s = k % 2 ? 1 : -1; const st = add(g, new THREE.PlaneGeometry(0.02, 0.26), M.straw, s * (0.78 + R() * 0.12), 1.44 + (R() - 0.5) * 0.12, (R() - 0.5) * 0.1); st.rotation.set(R() * 3, R() * 3, s * 1.5 + (R() - 0.5)); }
      ball(g, 0.2, M.straw, 0, 1.86, 0, 1.1, 14);
      add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20), M.waffle, 0, 2.03, 0);
      add(g, new THREE.CylinderGeometry(0.17, 0.22, 0.22, 16), M.waffle, 0, 2.14, 0);
      add(g, new THREE.TorusGeometry(0.21, 0.03, 6, 16), M.red, 0, 2.06, 0).rotation.x = Math.PI / 2;
      // Two of his regulars.
      for (const [x, y] of [[-0.55, 1.62], [0.6, 1.6]]) { ball(g, 0.1, M.pink, x, y, 0, 1.4, 10); ball(g, 0.065, M.cream, x + 0.02, y + 0.16, 0.03, 1, 8); }
      contactShadow(g, 0, 0, 0.7, 0.6, 0.5);
    },
    hives(g) {
      [[-0.9, 0.1, M.white, 3], [0.1, -0.15, M.mint, 4], [1.05, 0.15, M.cream, 3]].forEach(([x, z, m, n], k) => {
        for (const a of [-0.2, 0.2]) block(g, 0.08, 0.24, 0.5, M.timber, x + a, 0.12, z);
        for (let j = 0; j < n; j++) block(g, 0.62 - (j % 2) * 0.02, 0.26, 0.54, m, x, 0.38 + j * 0.265, z, k * 0.08 - 0.05);
        block(g, 0.7, 0.07, 0.62, M.steel, x, 0.3 + n * 0.265, z, k * 0.08 - 0.05);
        block(g, 0.3, 0.03, 0.03, M.dark, x, 0.29, z + 0.28);
      });
      contactShadow(g, 0, 0, 1.6, 0.7, 0.5);
      for (let k = 0; k < 5; k++) lavenderBush(g, -1.6 + k * 0.8, 0.85, 14, 0.6, k);
    },
    bathtub(g) {
      const pts = [[0.02, 0.18], [0.3, 0.18], [0.46, 0.3], [0.5, 0.62], [0.58, 0.72], [0.62, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
      const tub = add(g, new THREE.LatheGeometry(pts, 28), M.white, 0, 0, 0);
      tub.scale.set(1.65, 1, 1);
      tub.material.side = THREE.DoubleSide;
      for (const [x, z] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) ball(g, 0.1, M.brass, x, 0.1, z, 1, 10);
      const soil = add(g, new THREE.CircleGeometry(0.52, 20), M.dark, 0, 0.62, 0);
      soil.rotation.x = -Math.PI / 2; soil.scale.set(1.6, 1, 1);
      for (const [x, z, k] of [[-0.45, 0, 1], [0, 0.08, 2], [0.45, 0, 3], [-0.2, -0.18, 4], [0.25, -0.18, 5]]) lavenderBush(g, x, z, 16, 0.75, k, 0.6);
      stick(g, V(0.95, 0.3, 0), V(0.95, 1.05, 0), 0.025, M.brass, 6);
      stick(g, V(0.95, 1.05, 0), V(0.75, 1.0, 0), 0.025, M.brass, 6);
      contactShadow(g, 0, 0, 1.2, 0.8, 0.6);
    },
    spinners(g) {
      [[-0.9, 2.2, M.red, 1.6], [0, 2.9, M.brass, -1.1], [0.95, 1.9, M.mint, 2.1]].forEach(([x, h, m, sp]) => {
        stick(g, V(x, 0, 0), V(x, h, 0), 0.03, M.steel, 6);
        const w = new THREE.Group();
        w.userData.keep = true;
        w.position.set(x, h, 0.08);
        for (let k = 0; k < 8; k++) {
          const b = new THREE.Group();
          b.rotation.z = (k * Math.PI) / 4;
          w.add(b);
          const l = add(b, leafShape, k % 2 ? m : M.steel, 0, 0.08, 0);
          l.rotation.y = 0.6;
          l.material.side = THREE.DoubleSide;
          l.scale.setScalar(1.15);
        }
        const hub = add(w, new THREE.CylinderGeometry(0.14, 0.16, 0.05, 20), M.steel, 0, 0, 0.03);
        hub.rotation.x = Math.PI / 2;
        bakeGroup(w);
        g.add(w);
        spin.push([w, 'z', sp]);
      });
    },
    arch(g) {
      for (const z of [-0.45, 0.45]) {
        let last = null;
        for (let k = 0; k <= 14; k++) {
          const a = Math.PI - (k / 14) * Math.PI;
          const p = V(Math.cos(a) * 1.7, 1.5 + Math.sin(a) * 1.65, z);
          if (last) stick(g, last, p, 0.06, M.timber, 7);
          last = p;
        }
        for (const x of [-1.7, 1.7]) stick(g, V(x, 0, z), V(x, 1.52, z), 0.06, M.timber, 7);
      }
      for (let k = 0; k <= 7; k++) { const a = (k / 7) * Math.PI; const p = V(Math.cos(a) * 1.7, 1.5 + Math.sin(a) * 1.65, 0); stick(g, p.clone().setZ(-0.5), p.clone().setZ(0.5), 0.03, M.timber, 5); }
      const R = rng(19);
      for (let k = 0; k < 15; k++) {
        const a = ((k + 0.5) / 15) * Math.PI;
        const drop = 0.18 + R() * 0.45;
        const p = V(Math.cos(a) * 1.6, 1.5 + Math.sin(a) * 1.55, (R() - 0.5) * 0.7);
        stick(g, p, p.clone().add(V(0, -drop, 0)), 0.008, M.dark, 4);
        ball(g, 0.09 + R() * 0.03, M.bulb, p.x, p.y - drop - 0.08, p.z, 1.2, 9);
      }
      for (let k = 0; k < 40; k++) { const a = R() * Math.PI; const l = add(g, leafShape, M.leaf, Math.cos(a) * 1.75, 1.5 + Math.sin(a) * 1.7, (R() - 0.5) * 1.1, R() * 6); l.rotation.z = R() * 6; l.scale.setScalar(0.45 + R() * 0.3); }
      halo(g, 2.4, 0, 2.4, 0.6);
      pool(g, 3, 0, 0);
      for (const x of [-2.1, 2.1]) pot(g, x, 0.2, 1.3);
    },
    piano(g) {
      block(g, 1.55, 1.25, 0.42, M.leather, 0, 0.72, -0.1);
      block(g, 1.62, 0.06, 0.5, M.leather, 0, 1.37, -0.1);
      block(g, 1.5, 0.1, 0.42, M.leather, 0, 0.72, 0.26);
      block(g, 1.34, 0.03, 0.2, M.cream, 0, 0.785, 0.34);
      for (let k = 0; k < 17; k++) if (![2, 6, 9, 13].includes(k)) block(g, 0.035, 0.03, 0.12, M.dark, -0.62 + k * 0.078, 0.81, 0.3);
      for (const x of [-0.7, 0.7]) stick(g, V(x, 0, 0.4), V(x, 0.7, 0.4), 0.045, M.leather, 8);
      add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), M.red, 0, 0.52, 0.95);
      for (const a of [0, 2.1, 4.2]) stick(g, V(Math.cos(a) * 0.2, 0, 0.95 + Math.sin(a) * 0.2), V(0, 0.5, 0.95), 0.02, M.dark, 5);
      add(g, new THREE.PlaneGeometry(0.42, 0.3), M.cream, 0, 1.12, 0.13).rotation.x = -0.12;
      pot(g, 0.55, -0.1, 0.8);
      g.children.slice(-3).forEach((c) => { c.position.y += 1.38; });
      for (const x of [-0.45, -0.25]) { ball(g, 0.03, M.bulb, x, 1.6, -0.05, 1.4, 6); stick(g, V(x, 1.4, -0.05), V(x, 1.56, -0.05), 0.022, M.cream, 6); }
      halo(g, 0.7, -0.35, 1.6, 0.05);
      contactShadow(g, 0, 0.2, 1.1, 0.9, 0.6);
    },
    fountain(g) {
      const ring = (r, h, y, m) => { const pts = [[0.02, 0], [r * 0.8, 0], [r, h], [r * 0.93, h], [r * 0.75, 0.1], [0.02, 0.1]].map(([x, yy]) => new THREE.Vector2(x, yy)); const b = add(g, new THREE.LatheGeometry(pts, 30), m, 0, y, 0); b.material.side = THREE.DoubleSide; };
      const pool = (r, y) => { const p = add(g, new THREE.CircleGeometry(r, 26), M.water, 0, y, 0); p.rotation.x = -Math.PI / 2; };
      ring(2.0, 0.55, 0, M.sandstone); pool(1.85, 0.44);
      add(g, new THREE.CylinderGeometry(0.2, 0.32, 1.2, 14), M.sandstone, 0, 0.6, 0);
      ring(1.05, 0.32, 1.15, M.roof); pool(0.97, 1.4);
      add(g, new THREE.CylinderGeometry(0.1, 0.16, 0.9, 12), M.roof, 0, 1.75, 0);
      ring(0.55, 0.22, 2.1, M.roof); pool(0.5, 2.27);
      ball(g, 0.14, M.brass, 0, 2.45, 0, 1.3, 12);
      for (const [n, r, y0, y1] of [[10, 1.02, 1.44, 0.46], [7, 0.54, 2.3, 1.42]]) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; stick(g, V(Math.cos(a) * r * 1.12, y1, Math.sin(a) * r * 1.12), V(Math.cos(a) * r, y0, Math.sin(a) * r), 0.018, M.water, 5); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; pot(g, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 1); }
      contactShadow(g, 0, 0, 2.6, 2.6, 0.55);
    },
    bigthing(g) {
      const pts = [];
      const N = PHONE ? 56 : 80;
      const geo = new THREE.SphereGeometry(2.3, N, 30);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = V(p.getX(i), p.getY(i), p.getZ(i));
        const a = Math.atan2(v.z, v.x);
        const pol = Math.hypot(v.x, v.z) / 2.3;
        const k = 1 - 0.1 * Math.abs(Math.cos(a * 6)) ** 6 * pol;
        const dimple = 0.55 * Math.exp(-((pol * 2.6) ** 2));
        p.setXYZ(i, v.x * k * 1.18, (v.y > 0 ? v.y - dimple : v.y + dimple * 0.6) * 0.8, v.z * k * 1.18);
      }
      geo.computeVertexNormals();
      add(g, geo, M.pumpkin, 0, 1.75, 0);
      let last = V(0, 3.05, 0);
      for (const q of [V(0.05, 3.5, 0), V(0.25, 3.9, 0.05), V(0.65, 4.1, 0.1)]) { stick(g, last, q, 0.24, M.leaf, 9); last = q; }
      for (let k = 0; k < 6; k++) { const l = add(g, leafShape, M.leaf, Math.cos(k) * 0.3, 3.2, Math.sin(k) * 0.3, k * 1.05); l.scale.setScalar(2.1); l.rotation.x = 1.3; }
      // A little door in the side, naturally.
      add(g, new THREE.PlaneGeometry(0.8, 1.5), M.door, 0, 0.82, 2.72);
      add(g, new THREE.CircleGeometry(0.28, 18), M.window, 1.15, 1.75, 2.5, 0.42);
      sign(g, 2.8, 0.75, [['THE BIG PUMPKIN', 0.44], ['Actual size', 0.24]], { bg: '#f2e6c8', ink: '#7a3a10', x: 3.7, y: 1.35, z: 1.8, ry: -0.35, lit: true });
      for (const x of [2.7, 4.6]) stick(g, V(x, 0, 1.75 + (x - 3.7) * 0.36), V(x, 1.7, 1.75 + (x - 3.7) * 0.36), 0.05, M.timber, 6);
      halo(g, 2, 0, 1.6, 3.1);
      contactShadow(g, 0, 0, 3.6, 3.2, 0.65);
      void pts;
    },
  };
  function lavenderBush(g, x, z, n, h, seed, y = 0) {
    const R = rng(900 + seed * 7);
    for (let k = 0; k < n; k++) {
      const a = R() * 6.28;
      const lean = 0.12 + R() * 0.3;
      const top = V(x + Math.cos(a) * lean, y + h * (0.7 + R() * 0.35), z + Math.sin(a) * lean);
      stick(g, V(x + Math.cos(a) * 0.06, y, z + Math.sin(a) * 0.06), top, 0.008, M.leaf, 3);
      const f = add(g, new THREE.CylinderGeometry(0.014, 0.034, 0.24, 5), M.lavender, top.x, top.y, top.z);
      f.castShadow = false;
    }
  }

  // ---- Pegged-out plots: a notice where each place will go, so the street reads as a plan ----
  const NOTICES = {
    bench: ['SPLICING SHED', 'Objections to be lodged with Pru. (Don’t.)'], boots: ['BOOT WORKSHOP', 'Walk-ins welcome, once there’s an in'], icecream: ['ICE-CREAM COUNTER', 'Opening “soon”, per Kev'],
    pump: ['SPRINKLER TOWER', 'Pipe already sourced. Don’t ask'], bath: ['SWIMMING BATH', 'Est. 1961 (proposed)'], hall: ['PICTURE HALL', 'Coming attractions: a building'], station: ['RAILWAY HALT', 'Train will stop when it has a reason'],
    stall: ['FARM-GATE STALL', 'Merv has brought the chair'], gate: ['FOREST', 'Nothing to see yet. Give it a week'],
  };
  function notice(id) {
    const g = new THREE.Group();
    const [a, b] = NOTICES[id];
    for (const x of [-0.75, 0.75]) stick(g, V(x, 0, 0), V(x, 1.75, 0), 0.045, M.timber, 6);
    sign(g, 1.9, 0.95, [['PROPOSED SITE', 0.13, '#a03020'], [a, 0.24], [b, 0.12]], { bg: '#f0e6ce', ink: '#33281c', y: 1.35, z: 0.05 });
    for (const [x, z] of [[-3, -3.6], [3, -3.6], [3, 0.6], [-3, 0.6]]) stick(g, V(x, 0, z), V(x, 0.45, z), 0.03, M.timber, 5);
    const line = [[-3, -3.6], [3, -3.6], [3, 0.6], [-3, 0.6], [-3, -3.6]];
    for (let k = 0; k < 4; k++) stick(g, V(line[k][0], 0.4, line[k][1]), V(line[k + 1][0], 0.4, line[k + 1][1]), 0.008, M.red, 3);
    return g;
  }

  // ---- Putting them up and taking them down ----
  const up = new Map(); // key -> { g, from, grow }
  function put(key, x, z, ry, make, animate) {
    const g = new THREE.Group();
    make(g);
    g.position.set(x, heightAt(x, z) - 0.02, z);
    g.rotation.y = ry;
    root.add(g);
    bakeGroup(g);
    fixAllNormals(g);
    // The lamps' halos always face the way the building does; that's enough at this size.
    g.traverse((o) => { if (o.material === M.lamp) { o.castShadow = false; o.renderOrder = 3; } });
    up.set(key, { g, from: animate ? performance.now() : 0 });
    if (animate) g.scale.y = 0.01;
    return g;
  }
  function drop(key) {
    const u = up.get(key);
    if (!u) return;
    root.remove(u.g);
    u.g.traverse((o) => {
      if (!o.geometry) return;
      if (o.geometry !== petals && o.geometry !== leafShape) o.geometry.dispose();
      const k = signs.indexOf(o.material);
      if (k >= 0) { signs.splice(k, 1); o.material.map.dispose(); o.material.dispose(); }
    });
    for (let k = spin.length - 1; k >= 0; k--) { let p = spin[k][0]; while (p && p !== u.g) p = p.parent; if (p) spin.splice(k, 1); }
    up.delete(key);
  }
  let first = true;
  let townSig = '';
  let queue = [];
  // Who's in town and whether the Show is on. The show ground is up from the Monday of its week to the
  // end of the weekend, so for a while after the judging too.
  const visitors = createVisitors({ M, T, std, add, block, stick, ball, sign, halo, pool, pot, crates, parasol, spin });
  const about = (town, now) => {
    const W = town.wk;
    if (!W || !W.on) return [null, false];
    const last = W.guests[W.guests.length - 1];
    return [last ? last.id : null, nextShow(now).at - now < 5 * 86400000 || nextShow(now - 2 * 86400000).at <= now];
  };
  function syncTown(town, now) {
    const [guest, showOn] = about(town, now);
    const sig = `${Object.keys(town.built).join()}|${JSON.stringify(town.decor)}|${guest}|${showOn}`;
    if (sig === townSig) return;
    townSig = sig;
    const anim = !first;
    first = false;
    const want = new Map();
    for (const id of Object.keys(SITES)) {
      const [x, z, ry] = SITES[id];
      if (town.built[id]) want.set(`p:${id}`, () => put(`p:${id}`, x, z, ry, PLACES[id], anim));
      else if (NOTICES[id]) want.set(`n:${id}`, () => put(`n:${id}`, x, z, ry, (g) => { const n = notice(id); while (n.children.length) g.add(n.children[0]); }, false));
    }
    for (const [spot, item] of Object.entries(town.decor)) {
      if (!SPOT_AT[spot] || !ITEMS[item]) continue;
      const [x, z, ry] = SPOT_AT[spot];
      want.set(`d:${spot}:${item}`, () => put(`d:${spot}:${item}`, x, z, ry, ITEMS[item], anim));
    }
    if (guest && visitors.guests[guest]) want.set(`g:${guest}`, () => put(`g:${guest}`, ...GUEST_AT, visitors.guests[guest], anim));
    if (showOn) want.set('show', () => put('show', ...SHOW_AT, visitors.show, anim));
    for (const key of [...up.keys()]) if (!want.has(key)) drop(key);
    const todo = [...want].filter(([key]) => !up.has(key)).map(([, f]) => f);
    // Something just bought goes up now; a whole town being loaded goes up one place a frame.
    if (anim) { queue = []; todo.forEach((f) => f()); } else queue = todo;
  }

  // ---- The forest: every giant of one crop is drawn together ----
  const giants = new Map(); // crop -> { group, ver, list }
  let forestSig = '';
  const HIGH = { wheat: 8, saltbush: 7, zipcress: 6.5 };
  function syncForest(town, now, age) {
    const by = new Map();
    let sig = `${plantVersion()}|`;
    for (const g of town.forest) {
      const a = Math.round(age(g, now) * 30) / 30;
      sig += `${g.slot}${g.crop}${a},`;
      if (!by.has(g.crop)) by.set(g.crop, []);
      by.get(g.crop).push([g, a]);
    }
    if (sig === forestSig) return;
    forestSig = sig;
    for (const [id, G] of giants) if (!by.has(id) || G.ver !== plantVersion() || G.cap < by.get(id).length) { root.remove(G.group); G.group.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } }); giants.delete(id); }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (const [id, list] of by) {
      let G = giants.get(id);
      if (!G) {
        const plant = plantOf(id, 1, 4242);
        plant.position.set(0, 0, 0);
        plant.rotation.set(0, 0, 0);
        plant.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(plant);
        const tall = Math.max(0.2, bb.max.y);
        const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z, 0.2);
        bakeGroup(plant);
        const group = new THREE.Group();
        const cap = Math.max(8, list.length + 6);
        plant.updateMatrixWorld(true);
        plant.traverse((o) => {
          if (!o.isMesh || !o.visible) return;
          const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
          // Its own copy of the material, glowing less than in the paddocks: a gourd the size of a car
          // at full strength washes out the whole picture.
          const mat = o.material.clone();
          mat.userData.from = o.material;
          const im = new THREE.InstancedMesh(geo, mat, cap);
          im.castShadow = false;
          im.receiveShadow = false;
          group.add(im);
        });
        root.add(group);
        // As tall as a gum, unless that would make it wider than a shed.
        G = { group, cap, ver: plantVersion(), scale: Math.min((HIGH[id] || 9) / tall, 6.5 / wide) };
        giants.set(id, G);
      }
      for (const im of G.group.children) {
        list.forEach(([g, a], k) => {
          const [x, z, ry, big] = SLOTS[g.slot % SLOTS.length];
          const s = G.scale * big * (0.16 + 0.84 * a);
          m4.compose(V(x, heightAt(x, z) - 0.05 * s, z), q.setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));
          im.setMatrixAt(k, m4);
        });
        im.count = list.length;
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
      }
    }
  }

  // Fireflies under the giants, once there are some.
  const fn = 90;
  const fpos = new Float32Array(fn * 3);
  const FR = rng(66);
  const fbase = Array.from({ length: fn }, () => [FOREST.x0 - 3 + FR() * 22, 0.6 + FR() * 7, FOREST.z0 + FR() * 29, FR() * 100]);
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const fmat = new THREE.PointsMaterial({ map: T.glow, color: '#d0ff8a', size: 0.34, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const flies = new THREE.Points(fgeo, fmat);
  flies.frustumCulled = false;
  root.add(flies);

  // Lamps, windows and neon come up as it gets dark (the places further out use the same materials).
  function lampsUp(t, night) {
    M.window.emissiveIntensity = night * 0.42;
    M.bulb.emissiveIntensity = 0.35 + night * 2.4;
    M.neon.emissiveIntensity = 0.4 + night * 1.8;
    M.neonG.emissiveIntensity = 0.5 + night * 2.2;
    M.coals.emissiveIntensity = 0.9 + 0.25 * Math.sin(t * 5) * Math.sin(t * 2.3) + night * 0.8;
    M.pumpkin.emissiveIntensity = 0.04 + night * 0.35;
    M.water.emissiveIntensity = 0.12 + night * 0.7;
    M.lavender.emissiveIntensity = 0.1 + night * 0.6;
    M.petal.emissiveIntensity = 0.12 + night * 0.2;
    M.lamp.opacity = night * 0.34;
    for (const s of signs) s.emissiveIntensity = night * s.userData.lit * 0.6;
    for (const m of Object.values(prodMats)) m.emissiveIntensity = 0.1 + night * 0.6;
  }
  const outBack = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  let lastT = 0;
  function update(t, { state, now, night, wind, age, forestOn }) {
    const dt = Math.min(0.1, t - lastT);
    lastT = t;
    if (!state.town) return;
    syncTown(state.town, now);
    if (queue.length) queue.shift()();
    syncForest(state.town, now, age);
    for (const u of up.values()) {
      if (!u.from) continue;
      const k = (performance.now() - u.from) / 1100;
      if (k >= 1) { u.from = 0; u.g.scale.y = 1; } else u.g.scale.y = Math.max(0.01, outBack(k));
    }
    for (const [o, axis, sp] of spin) o.rotation[axis] += dt * sp * (axis === 'z' ? wind : 1);
    for (const G of giants.values()) for (const im of G.group.children) { const m = im.material; if (m.emissive) m.emissiveIntensity = (m.userData.from.emissiveIntensity || 0) * 0.32; }
    lampsUp(t, night);
    flies.visible = forestOn && state.town.forest.length > 0;
    if (flies.visible) {
      const n = Math.min(fn, 14 + state.town.forest.length * 6);
      fgeo.setDrawRange(0, n);
      for (let i = 0; i < n; i++) { const b = fbase[i]; fpos[i * 3] = b[0] + Math.sin(t * 0.3 + b[3]) * 1.2; fpos[i * 3 + 1] = b[1] + Math.sin(t * 0.5 + b[3] * 2) * 0.6; fpos[i * 3 + 2] = b[2] + Math.cos(t * 0.26 + b[3]) * 1.2; }
      fgeo.attributes.position.needsUpdate = true;
      fmat.opacity = 0.15 + night * 0.75;
    }
  }
  // Where to look for a place, a spot or a giant.
  function at(kind, id) {
    const p = kind === 'site' ? SITES[id] : kind === 'spot' ? SPOT_AT[id] : kind === 'giant' ? SLOTS[id % SLOTS.length] : kind === 'guest' ? GUEST_AT : kind === 'show' ? SHOW_AT : null;
    if (!p) return null;
    const size = kind === 'site' ? { hall: 9, bath: 9, station: 9, pump: 8, stall: 4.5, kitchen: 3.2, bench: 6 }[id] || 7 : kind === 'giant' ? 9 : kind === 'guest' ? 5.4 : kind === 'show' ? 9.5 : id === 'north' || id === 'townsquare' ? 5 : 3.4;
    return { x: p[0], y: heightAt(p[0], p[1]), z: p[1], ry: kind === 'giant' ? -Math.PI / 2 : p[2], size };
  }
  // The materials and the building helpers, lent to the places further out (js/world/areas/).
  const kit = { M, std, add, block, stick, ball, sheet, sign, halo, pool, pot, lampsUp };
  return { update, at, signs, kit };
}
