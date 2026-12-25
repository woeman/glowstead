// The traveller who's in town this week, parked across the street from the Galah's end of town, and the
// show ground, which goes up in the week of the Show. Only what's there now is built: town.js puts it
// together with the same tools and materials as the town, and takes it down again when they move on.
import * as THREE from 'three';
import { bakeGroup, contactShadow, rng, canvasTex } from './util.js';

export const GUEST_AT = [-8.4, -43.4, -Math.PI / 2 + 0.12]; // facing the road
export const SHOW_AT = [-43, -42, -0.1]; // facing south, clear of the radio mast and the old ruin

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// kit: what town.js lends. Returns { guests: { id: make(g) }, show(g) }.
export function createVisitors(kit) {
  const { M, T, std, add, block, stick, ball, sign, halo, pool, pot, crates, parasol, spin } = kit;
  const made = {};
  const paint = (c, more = {}) => { const k = c + JSON.stringify(more); return made[k] || (made[k] = std({ color: c, roughness: 0.42, metalness: 0.12, side: THREE.DoubleSide, ...more })); };
  const tyre = paint('#23201d', { roughness: 0.95, metalness: 0 });
  const chrome = M.steel;

  // ---- Parts ----
  // A solid with rounded edges from a side-on outline ([length along, height]), w wide.
  function body(g, pts, w, mat, { x = 0, y = 0, z = 0, r = 0.09, ry = 0 } = {}) {
    const s = new THREE.Shape();
    pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
    const geo = new THREE.ExtrudeGeometry(s, { depth: w - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -w / 2 + r);
    return add(g, geo, mat, x, y, z, ry);
  }
  // The same, with its corners rounded off as well.
  function curvy(l, h, r) {
    const out = [];
    for (const [cx, cy, from] of [[l / 2 - r, r, -Math.PI / 2], [l / 2 - r, h - r, 0], [-l / 2 + r, h - r, Math.PI / 2], [-l / 2 + r, r, Math.PI]]) {
      for (let k = 0; k <= 5; k++) { const a = from + (k / 5) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    }
    return out;
  }
  function wheel(g, x, z, side, r = 0.38) {
    for (const [rad, w, m, o] of [[r, 0.2, tyre, 0], [r * 0.58, 0.05, M.cream, 0.1], [r * 0.26, 0.05, chrome, 0.13]]) { const c = add(g, new THREE.CylinderGeometry(rad, rad, w, 20), m, x, r, z + side * o); c.rotation.x = Math.PI / 2; }
  }
  const pane = (g, w, h, x, y, z, ry = 0) => { const p = add(g, new THREE.PlaneGeometry(w, h), M.window, x, y, z, ry); p.castShadow = false; return p; };
  // A lorry with its cab at -x and its side to the street. Returns where its box ends.
  function lorry(g, { cab, box: load, l = 4.6, h = 2.1, x = 0, z = 0 }) {
    const w = 1.95;
    const rear = l / 2 + 0.7;
    block(g, l + 1.9, 0.16, 1.2, M.dark, x - 0.1, 0.52, z);
    if (load) body(g, curvy(l, h, 0.24), w, load, { x: x + 0.7, y: 0.6, z });
    const c = x - l / 2 + 0.64;
    body(g, [[-1.75, 0.5], [0, 0.5], [0, 2.0], [-0.72, 2.02], [-1.06, 1.36], [-1.75, 1.22]], w - 0.12, cab, { x: c, z, r: 0.12 });
    for (const s of [-1, 1]) {
      pane(g, 0.62, 0.52, c - 0.42, 1.6, z + s * (w / 2 - 0.05), s < 0 ? Math.PI : 0);
      wheel(g, c - 1.1, z + s * (w / 2 - 0.04), s); wheel(g, x + rear - 1.1, z + s * (w / 2 - 0.04), s);
      ball(g, 0.13, M.bulb, c - 1.84, 0.95, z + s * 0.62, 1, 10);
    }
    const ws = pane(g, 1.5, 0.66, c - 0.99, 1.7, z, -Math.PI / 2); ws.rotation.x = 0; ws.rotation.z = 0;
    block(g, 0.12, 0.16, w, chrome, c - 1.86, 0.58, z);
    contactShadow(g, x, z, l / 2 + 1.7, 1.5, 0.55);
    return { front: z + w / 2 + 0.01, x0: x + 0.7 - l / 2, x1: x + rear };
  }
  // A round-shouldered caravan, side on, door to the street.
  function caravan(g, top, bottom, { l = 4.2, x = 0, z = 0 } = {}) {
    body(g, curvy(l, 1.9, 0.6), 1.95, top, { x, y: 0.5, z });
    block(g, l - 0.5, 0.42, 2.0, bottom, x, 0.82, z);
    const f = z + 1.0;
    for (const a of [-1.15, 1.15]) { block(g, 0.95, 0.72, 0.03, M.cream, x + a, 1.68, f - 0.01); pane(g, 0.8, 0.58, x + a, 1.68, f + 0.02); }
    block(g, 0.68, 1.5, 0.04, bottom, x, 1.36, f); ball(g, 0.04, M.brass, x + 0.24, 1.35, f + 0.04, 1, 8);
    block(g, 0.7, 0.16, 0.35, M.timber, x, 0.24, f + 0.25);
    wheel(g, x + 0.9, f - 0.02, 1); wheel(g, x + 0.9, z - 0.98, -1);
    stick(g, V(x - l / 2, 0.6, z), V(x - l / 2 - 1.0, 0.5, z), 0.05, M.dark, 6); stick(g, V(x - l / 2 - 0.8, 0.5, z), V(x - l / 2 - 0.8, 0, z), 0.04, M.steel, 6);
    contactShadow(g, x, z, l / 2 + 0.5, 1.4, 0.55);
    return f;
  }
  // A striped awning out from a wall at z, held up on two poles.
  function awning(g, w, y, z, out = 1.5, mat = M.stripe, x = 0) {
    const a = add(g, new THREE.PlaneGeometry(w, Math.hypot(out, 0.45)), mat, x, y - 0.22, z + out / 2);
    a.rotation.x = -Math.PI / 2 + Math.atan2(0.45, out);
    for (const s of [-1, 1]) stick(g, V(x + (s * w) / 2, 0, z + out), V(x + (s * w) / 2, y - 0.45, z + out), 0.03, M.steel, 6);
  }
  const FLAGS = ['#d8483a', '#f0b83a', '#4a9ab8', '#f0e4c8', '#7ab058'];
  function bunting(g, a, b, sag = 0.5, n = 11) {
    let last = null;
    for (let k = 0; k <= n; k++) {
      const q = a.clone().lerp(b, k / n);
      q.y -= sag * 4 * (k / n) * (1 - k / n);
      if (last) {
        stick(g, last, q, 0.008, M.dark, 3);
        const mid = last.clone().lerp(q, 0.5);
        const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.32);
        const f = add(g, new THREE.ShapeGeometry(s), paint(FLAGS[k % 5], { roughness: 0.9, metalness: 0 }), mid.x, mid.y, mid.z, Math.atan2(-(q.z - last.z), q.x - last.x));
        f.castShadow = false;
      }
      last = q;
    }
  }
  function table(g, x, z, w = 1.5, d = 0.7, mat = M.timber) {
    block(g, w, 0.06, d, mat, x, 0.76, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) stick(g, V(x + a * (w / 2 - 0.12), 0, z + b * (d / 2 - 0.08)), V(x + a * (w / 2 - 0.2), 0.74, z + b * (d / 2 - 0.12)), 0.025, M.timber, 5);
  }
  function chair(g, x, z, ry, mat) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
    block(c, 0.46, 0.05, 0.46, mat, 0, 0.45, 0); block(c, 0.46, 0.5, 0.04, mat, 0, 0.74, -0.22);
    for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) stick(c, V(a, 0, b), V(a, 0.45, b), 0.018, M.steel, 5);
  }
  function board(g, x, z, w, h, lines, o = {}) {
    for (const s of [-1, 1]) stick(g, V(x + s * w * 0.42, 0, z - 0.04), V(x + s * w * 0.42, 0.55 + h, z - 0.04), 0.035, M.timber, 6);
    sign(g, w, h, lines, { x, y: 0.5 + h / 2, z, ...o });
  }
  const turning = (g, x, y, z, axis, speed) => { const o = new THREE.Group(); o.userData.keep = true; o.position.set(x, y, z); g.add(o); return [o, () => { bakeGroup(o); spin.push([o, axis, speed]); }]; };
  const lights = (g, a, b, n, sag = 0.3) => { for (let k = 0; k <= n; k++) { const q = a.clone().lerp(b, k / n); q.y -= sag * 4 * (k / n) * (1 - k / n); ball(g, 0.055, M.bulb, q.x, q.y, q.z, 1, 7); } };
  // A round tent: walls, a peaked roof with a scalloped edge, and a flag.
  function tent(g, r, wall, peak, x, z, seg = 16) {
    const stripes = tentTex(seg);
    const w = add(g, new THREE.CylinderGeometry(r, r * 1.04, wall, seg * 2, 1, true, 0.32, Math.PI * 2 - 0.64), stripes, x, wall / 2, z);
    w.material.side = THREE.DoubleSide;
    const roof = new THREE.LatheGeometry([[0.05, peak], [r * 0.3, peak - (peak - wall) * 0.52], [r * 0.68, wall + (peak - wall) * 0.17], [r * 1.14, wall - 0.05], [r * 1.14, wall - 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), seg * 2);
    add(g, roof, stripes, x, 0, z);
    stick(g, V(x, peak - 0.1, z), V(x, peak + 0.9, z), 0.03, M.brass, 6);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.8, -0.17); s.lineTo(0, -0.36);
    add(g, new THREE.ShapeGeometry(s), paint('#d8483a', { roughness: 0.9, metalness: 0 }), x, peak + 0.86, z);
    contactShadow(g, x, z, r * 1.25, r * 1.25, 0.5);
  }
  let tentMat = null;
  function tentTex(seg) {
    if (!tentMat) tentMat = std({ side: THREE.DoubleSide, roughness: 0.85, emissive: '#ffb060', emissiveIntensity: 0.03, map: canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < seg; i++) { c.fillStyle = i % 2 ? '#f4e8cc' : '#c23c34'; c.fillRect((i * w) / seg, 0, w / seg + 1, h); } c.globalAlpha = 0.08; const R = rng(4); for (let i = 0; i < 160; i++) { c.fillStyle = '#5a3a20'; c.fillRect(R() * w, 0, 1 + R() * 4, h); } }) });
    return tentMat;
  }
  const produce = (g, x, y, z, r, c, sy = 1) => ball(g, r, paint(c, { roughness: 0.5, metalness: 0, emissive: c, emissiveIntensity: 0.06 }), x, y, z, sy, 14);

  // ---- The twelve ----
  const guests = {
    odette(g) {
      lorry(g, { cab: paint('#e8c050'), l: 3.6, x: 0.6, z: -1.2 });
      block(g, 3.7, 0.12, 1.9, M.timber, 1.3, 0.72, -1.2);
      const cols = ['#f4ead0', '#a8d4c0', '#f0c0c0', '#b8d0e8', '#f4e0a0'];
      const hive = (x, y, z, k, ry = 0) => {
        block(g, 0.62, 0.34, 0.62, paint(cols[k % 5], { roughness: 0.85 }), x, y + 0.2, z, ry); block(g, 0.6, 0.3, 0.6, paint(cols[(k + 2) % 5], { roughness: 0.85 }), x, y + 0.53, z, ry);
        block(g, 0.72, 0.08, 0.72, M.steel, x, y + 0.72, z, ry); block(g, 0.3, 0.03, 0.02, M.dark, x + Math.sin(ry) * 0.32, y + 0.08, z + Math.cos(ry) * 0.32, ry);
      };
      for (let k = 0; k < 5; k++) hive(-0.2 + k * 0.76, 0.78, -1.45, k);
      [[-2.6, 0.7, 0.5], [-1.5, 1.15, 0.2], [-0.4, 0.85, 0], [0.8, 1.2, -0.2], [2.0, 0.8, -0.3], [3.1, 1.1, -0.5]].forEach(([x, z, ry], k) => { stick(g, V(x - 0.2, 0, z), V(x - 0.2, 0.16, z), 0.05, M.timber, 5); stick(g, V(x + 0.2, 0, z), V(x + 0.2, 0.16, z), 0.05, M.timber, 5); hive(x, 0.12, z, k + 1, ry); contactShadow(g, x, z, 0.6, 0.6, 0.45); });
      table(g, -3.2, 2.2, 1.3, 0.6); for (let k = 0; k < 5; k++) { add(g, new THREE.CylinderGeometry(0.08, 0.08, 0.17, 12), paint('#ffb52e', { roughness: 0.15, emissive: '#ff9a10', emissiveIntensity: 0.5 }), -3.62 + k * 0.21, 0.88, 2.2); }
      for (const [x, z] of [[-2.1, 2.1], [0.2, 2.3], [1.5, 2.2], [2.7, 2.2]]) pot(g, x, z, 1.1);
      board(g, 0.6, 2.9, 1.9, 0.62, [['HONEY', 0.42], ['please hum', 0.24]], { bg: '#7a4a14', ink: '#ffe09a' });
    },
    bernard(g) {
      const L = lorry(g, { cab: paint('#5a4a8a'), box: paint('#6a58a0'), l: 3.4, h: 1.9, x: 0.8, z: -1.2 });
      sign(g, 2.9, 0.8, [['B. TULL', 0.4], ['Pianos, gates & bells', 0.24]], { bg: '#6a58a0', ink: '#ffe6b0', x: 1.5, y: 1.7, z: L.front });
      // The piano, out on a rug in the dirt.
      block(g, 3.4, 0.03, 2.4, paint('#8a3040', { roughness: 1, metalness: 0 }), -0.9, 0.1, 1.5);
      const wood = paint('#5a3018', { roughness: 0.3 });
      block(g, 1.6, 1.25, 0.42, wood, -1.1, 0.74, 1.0); block(g, 1.72, 0.06, 0.54, wood, -1.1, 1.4, 1.0); block(g, 1.6, 0.14, 0.42, wood, -1.1, 0.72, 1.34);
      block(g, 1.42, 0.035, 0.24, M.cream, -1.1, 0.81, 1.42); for (let k = 0; k < 14; k++) if (k % 7 !== 2 && k % 7 !== 6) block(g, 0.05, 0.04, 0.14, M.dark, -1.76 + k * 0.1, 0.84, 1.37);
      for (const x of [-1.8, -0.4]) block(g, 0.1, 0.62, 0.1, wood, x, 0.36, 1.5);
      for (const x of [-1.55, -0.65]) { stick(g, V(x, 1.42, 1.0), V(x, 1.66, 1.0), 0.022, M.brass, 6); ball(g, 0.045, M.bulb, x, 1.72, 1.0, 1.4, 8); }
      add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18), M.red, -1.1, 0.56, 2.1); stick(g, V(-1.1, 0.1, 2.1), V(-1.1, 0.54, 2.1), 0.05, M.brass, 8);
      // Bells on a rail, biggest to smallest.
      stick(g, V(1.3, 0, 1.6), V(1.3, 1.7, 1.6), 0.04, M.timber); stick(g, V(3.7, 0, 1.6), V(3.7, 1.7, 1.6), 0.04, M.timber); stick(g, V(1.2, 1.65, 1.6), V(3.8, 1.65, 1.6), 0.035, M.timber);
      for (let k = 0; k < 6; k++) { const r = 0.22 - k * 0.025; add(g, new THREE.LatheGeometry([[0.02, r * 2], [r * 0.5, r * 1.9], [r * 0.65, r], [r, 0.02], [r * 1.12, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 16), M.brass, 1.65 + k * 0.38, 1.58 - r * 2, 1.6); }
      M.brass.side = THREE.DoubleSide;
      halo(g, 1.3, -1.1, 1.6, 1.3); pool(g, 2.6, -1.1, 1.9, 0.16); contactShadow(g, -1.1, 1.1, 1.3, 0.7, 0.5);
    },
    circus(g) {
      tent(g, 2.5, 1.9, 4.6, 0.7, -0.9);
      sign(g, 2.6, 0.62, [['THE SMALLEST CIRCUS', 0.27], ['IN THE WORLD', 0.32]], { bg: '#22406a', ink: '#ffe09a', x: 0.7, y: 2.35, z: 2.02, lit: true });
      for (const x of [-0.3, 1.7]) stick(g, V(x, 0, 2.0), V(x, 2.7, 2.0), 0.04, M.brass);
      // Ticket box, the strongman's weights, and a stand for a goat.
      block(g, 0.85, 1.9, 0.8, M.red, -2.8, 0.98, 1.2); block(g, 0.98, 0.1, 0.94, M.brass, -2.8, 1.98, 1.2); add(g, new THREE.CircleGeometry(0.24, 18), M.dark, -2.8, 1.3, 1.61); sign(g, 0.7, 0.3, [['TICKETS', 0.5]], { bg: '#f4e6c4', ink: '#7a2a20', x: -2.8, y: 1.72, z: 1.62 });
      for (const [x, z, r] of [[2.9, 2.0, 0.22], [2.4, 2.6, 0.14]]) { ball(g, r, M.dark, x - r * 2.2, r, z); ball(g, r, M.dark, x + r * 2.2, r, z); stick(g, V(x - r * 2.2, r, z), V(x + r * 2.2, r, z), 0.03, chrome); }
      add(g, new THREE.CylinderGeometry(0.4, 0.55, 0.5, 18), paint('#2f62b8'), 3.6, 0.28, 0.9); add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18), M.cream, 3.6, 0.55, 0.9); ball(g, 0.3, paint('#f0b83a'), 3.6, 0.88, 0.9);
      bunting(g, V(-2.8, 2.1, 1.2), V(0.7, 4.3, -0.9), 0.3); bunting(g, V(4.2, 1.9, 1.4), V(0.7, 4.3, -0.9), 0.3); stick(g, V(4.2, 0, 1.4), V(4.2, 1.95, 1.4), 0.04, M.timber);
      halo(g, 2, 0.7, 1.4, 1.7); pool(g, 3.2, 0.7, 2.6, 0.16);
    },
    coach(g) {
      const blue = paint('#3f86bf');
      body(g, [[-3.9, 0.55], [3.8, 0.55], [3.85, 2.5], [3.5, 2.85], [-3.3, 2.85], [-3.8, 2.3], [-3.95, 1.3]], 2.2, blue, { x: 0, z: -1.0, r: 0.16 });
      block(g, 7.5, 0.34, 2.24, M.cream, 0, 1.12, -1.0); block(g, 6.6, 0.1, 1.7, M.cream, 0, 2.96, -1.0);
      for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) pane(g, 0.86, 0.72, -2.3 + k * 1.02, 1.98, -1.0 + s * 1.125, s < 0 ? Math.PI : 0); for (const x of [-2.7, 2.5]) wheel(g, x, -1.0 + s * 1.04, s, 0.44); ball(g, 0.15, M.bulb, -3.96, 0.92, -1.0 + s * 0.7, 1, 10); }
      pane(g, 1.8, 0.86, -3.96, 1.94, -1.0, -Math.PI / 2);
      sign(g, 5.2, 0.32, [['WRONG TURN COACH TOURS', 0.72]], { bg: '#f0dfb8', ink: '#24507a', x: 0, y: 1.12, z: 0.13, frame: false });
      for (let k = 0; k < 5; k++) block(g, 0.5 + (k % 2) * 0.2, 0.3, 0.8, [M.leather, M.red, M.navy, M.green, M.leather][k], -1.6 + k * 0.8, 3.15, -1.0);
      // Passengers' things, all set up for the beach.
      [[-2.5, 1.7, 0.3], [-1.4, 2.0, -0.2], [1.4, 1.8, 0.1], [2.5, 2.1, -0.3]].forEach(([x, z, r], k) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); const s = add(c, new THREE.PlaneGeometry(0.62, 1.15), k % 2 ? paint('#f0b83a', { roughness: 0.95, metalness: 0 }) : M.stripe, 0, 0.5, 0); s.rotation.x = -0.95; for (const a of [-0.32, 0.32]) { stick(c, V(a, 0, 0.5), V(a, 0.92, -0.45), 0.02, M.timber, 5); stick(c, V(a, 0, -0.35), V(a, 0.62, 0.15), 0.02, M.timber, 5); } });
      parasol(g, 0, 2.1); ball(g, 0.24, paint('#f4f0e4'), 0.6, 0.24, 2.7); ball(g, 0.243, paint('#d8483a'), 0.6, 0.24, 2.7, 0.35);
      contactShadow(g, 0, -1.0, 4.3, 1.6, 0.6);
    },
    ferdie(g) {
      tarp(g, 3.4, 2.5, 0.2, -0.6, paint('#7c8c70', { roughness: 0.95, metalness: 0 }));
      // The bicycle that never goes anywhere, and the wheel it turns.
      const red = paint('#a8322a');
      stick(g, V(-0.6, 0.42, 1.1), V(0.0, 1.0, 1.1), 0.03, red); stick(g, V(0.0, 1.0, 1.1), V(0.7, 1.05, 1.1), 0.03, red); stick(g, V(-0.02, 0.4, 1.1), V(0.7, 1.05, 1.1), 0.03, red); stick(g, V(-0.6, 0.42, 1.1), V(-0.02, 0.4, 1.1), 0.03, red); stick(g, V(-0.02, 0.4, 1.1), V(-0.1, 1.15, 1.1), 0.03, red); stick(g, V(0.7, 0.42, 1.1), V(0.72, 1.3, 1.1), 0.03, red);
      block(g, 0.3, 0.06, 0.16, M.leather, -0.12, 1.18, 1.1); stick(g, V(0.72, 1.28, 0.85), V(0.72, 1.28, 1.35), 0.02, chrome, 6);
      for (const x of [-0.6, 0.72]) { const w = add(g, new THREE.TorusGeometry(0.36, 0.03, 8, 26), tyre, x, 0.42, 1.1); w.castShadow = true; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; stick(g, V(x + Math.cos(a) * 0.35, 0.42 + Math.sin(a) * 0.35, 1.1), V(x - Math.cos(a) * 0.35, 0.42 - Math.sin(a) * 0.35, 1.1), 0.006, chrome, 3); } }
      const [st, go] = turning(g, 1.55, 0.98, 1.1, 'z', 6); { const w = add(st, new THREE.CylinderGeometry(0.34, 0.34, 0.12, 26), M.concrete); w.rotation.x = Math.PI / 2; const c = add(st, new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), M.brass); c.rotation.x = Math.PI / 2; go(); }
      for (const z of [0.95, 1.25]) { stick(g, V(1.3, 0, z), V(1.55, 0.98, z), 0.03, M.timber, 6); stick(g, V(1.8, 0, z), V(1.55, 0.98, z), 0.03, M.timber, 6); }
      // A rack of everything with an edge.
      table(g, -1.9, 0.5, 1.7, 0.7); block(g, 2.0, 1.0, 0.06, M.timber, -1.9, 1.55, 0.1); for (let k = 0; k < 9; k++) { const x = -2.72 + k * 0.2; const h = 0.3 + (k % 4) * 0.1; block(g, 0.08, h, 0.012, chrome, x, 1.62, 0.15); block(g, 0.06, 0.16, 0.03, M.leather, x, 1.62 + h / 2 + 0.07, 0.15); }
      for (let k = 0; k < 4; k++) block(g, 0.24, 0.01, 0.05, chrome, -2.4 + k * 0.34, 0.8, 0.55, k * 0.4);
      board(g, 3.1, 1.8, 1.7, 0.6, [['SHARPENED', 0.36], ['mind the sign', 0.24]], { bg: '#3a4a50' });
      halo(g, 1.4, 0.2, 1.9, 0.4); pool(g, 2.8, 0.2, 1.2);
    },
    ida(g) {
      // The balloon, straining at its ropes.
      const b = new THREE.Group();
      const cols = ['#f08a3a', '#f6e6c4', '#d8483a', '#f0b83a'];
      const R = 2.7; const cy = 6.4;
      for (let k = 0; k < 16; k++) {
        const prof = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * 2.72; prof.push(new THREE.Vector2(Math.max(0.02, Math.sin(a) * R * (a > 1.57 ? 1 - (a - 1.57) * 0.16 : 1)), Math.cos(a) * R * (a > 1.57 ? 1.3 : 1.02))); }
        add(b, new THREE.LatheGeometry(prof.reverse(), 3, (k / 16) * Math.PI * 2, Math.PI / 8), paint(cols[k % 4], { roughness: 0.75, metalness: 0, emissive: cols[k % 4], emissiveIntensity: 0.1 }), 0, cy, 0);
      }
      const wick = paint('#a87840', { roughness: 0.95, metalness: 0 });
      add(b, new THREE.CylinderGeometry(0.6, 0.5, 0.85, 18, 1, true), wick, 0, 1.85, 0); add(b, new THREE.CylinderGeometry(0.5, 0.5, 0.05, 18), wick, 0, 1.44, 0); const rim = add(b, new THREE.TorusGeometry(0.61, 0.06, 8, 22), M.leather, 0, 2.28, 0); rim.rotation.x = Math.PI / 2;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; stick(b, V(Math.cos(a) * 0.6, 2.28, Math.sin(a) * 0.6), V(Math.cos(a) * 1.0, 3.35, Math.sin(a) * 1.0), 0.012, M.dark, 4); }
      ball(b, 0.13, M.coals, 0, 3.0, 0, 1.8, 10);
      for (let k = 0; k < 5; k++) { const a = k * 1.26; add(b, new THREE.CylinderGeometry(0.1, 0.13, 0.3, 8), M.straw, Math.cos(a) * 0.68, 1.75, Math.sin(a) * 0.68); }
      g.add(b); b.position.set(0.3, 0, -0.8);
      for (const [x, z] of [[-2.4, 1.2], [3.0, 1.2], [0.3, -3.0]]) { stick(g, V(0.3 + (x > 0.3 ? 0.4 : x < 0 ? -0.4 : 0), 1.6, -0.8), V(x, 0.05, z), 0.018, M.straw, 5); stick(g, V(x, -0.1, z), V(x * 1.06, 0.35, z), 0.045, M.timber, 6); }
      stick(g, V(1.1, 0, -0.1), V(0.8, 1.9, -0.5), 0.03, M.timber, 6); stick(g, V(1.5, 0, -0.3), V(1.2, 1.9, -0.7), 0.03, M.timber, 6); for (let k = 0; k < 6; k++) { const y = 0.25 + k * 0.28; const f = y / 1.9; stick(g, V(1.1 - 0.3 * f, y, -0.1 - 0.4 * f), V(1.5 - 0.3 * f, y, -0.3 - 0.4 * f), 0.02, M.timber, 5); }
      board(g, -1.7, 2.6, 1.9, 0.62, [['IS THIS THE GROUND?', 0.34], ['Capt. I. Plume', 0.24]], { bg: '#24507a' });
      contactShadow(g, 0.3, -0.8, 2.6, 2.6, 0.35); halo(g, 2.4, 0.3, 3.0, 0.4);
    },
    percival(g) {
      const f = caravan(g, paint('#8a9a72'), paint('#50603f'), { x: 1.4, z: -1.3 });
      sign(g, 2.2, 0.26, [['DEPARTMENT OF MAPS', 0.66]], { bg: '#f0e4c4', ink: '#33402a', x: 1.4, y: 2.2, z: f + 0.03 });
      // A table with the map on it, weighted down, and the theodolite.
      table(g, -1.4, 0.9, 2.2, 1.2);
      const map = add(g, new THREE.PlaneGeometry(2.0, 1.1), mapMat(), -1.4, 0.8, 0.9); map.rotation.x = -Math.PI / 2;
      for (const [x, z] of [[-2.3, 0.45], [-0.5, 1.35]]) ball(g, 0.07, M.concrete, x, 0.84, z, 0.7, 8);
      add(g, new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), M.cream, -0.6, 0.85, 0.5);
      for (const a of [0.3, 2.4, 4.5]) stick(g, V(1.4 + Math.cos(a) * 0.45, 0, 1.9 + Math.sin(a) * 0.45), V(1.4, 1.3, 1.9), 0.028, M.timber, 6);
      const tl = add(g, new THREE.CylinderGeometry(0.07, 0.09, 0.46, 14), M.brass, 1.4, 1.48, 1.9); tl.rotation.set(0.2, 0, Math.PI / 2); add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), M.brass, 1.4, 1.32, 1.9);
      for (let k = 0; k < 5; k++) { const x = 2.6 + k * 0.3; stick(g, V(x, 0, 2.2), V(x, 1.9 - k * 0.1, 2.2), 0.022, k % 2 ? M.red : M.white, 5); }
      board(g, -1.6, 2.8, 2.0, 0.66, [['YOU ARE NOT HERE', 0.38], ['(under review)', 0.22]], { bg: '#e8dcb8', ink: '#3a3020' });
      chair(g, -2.9, 0.9, Math.PI / 2, M.green); pot(g, 3.7, 0.6); halo(g, 1.3, 1.4, 2.0, 0.2); pool(g, 2.6, 0, 1.4);
    },
    yasmin(g) {
      caravan(g, paint('#3a4a8a'), paint('#26305e'), { x: 0.9, z: -1.2, l: 4.0 });
      const [dome, go] = turning(g, 0.9, 2.42, -1.2, 'y', 0.03);
      add(dome, new THREE.SphereGeometry(0.98, 28, 12, 0.24, Math.PI * 2 - 0.48, 0, Math.PI / 2), M.white, 0, 0, 0).material.side = THREE.DoubleSide;
      add(dome, new THREE.CylinderGeometry(1.0, 1.0, 0.14, 28), M.steel, 0, 0, 0);
      const dir = V(-1.0, 0.9, 0.0).normalize(); stick(dome, V(0.2, 0.3, 0), V(0.2, 0.3, 0).addScaledVector(dir, 1.9), 0.17, M.brass, 18); stick(dome, V(0.2, 0.3, 0).addScaledVector(dir, 1.78), V(0.2, 0.3, 0).addScaledVector(dir, 1.96), 0.21, M.dark, 18); go();
      // A smaller telescope for visitors, two deckchairs' worth of rug, and a lantern turned right down.
      for (const a of [0.3, 2.4, 4.5]) stick(g, V(-2.1 + Math.cos(a) * 0.5, 0, 1.3 + Math.sin(a) * 0.5), V(-2.1, 1.2, 1.3), 0.03, M.timber, 6);
      stick(g, V(-1.75, 1.0, 1.3), V(-2.75, 1.95, 1.3), 0.08, M.white, 14); stick(g, V(-2.68, 1.88, 1.3), V(-2.8, 2.0, 1.3), 0.1, M.dark, 14);
      block(g, 2.2, 0.03, 1.4, paint('#4a3a70', { roughness: 1, metalness: 0 }), 0.7, 0.1, 1.5); for (const [x, c] of [[0.1, M.red], [0.7, M.mint], [1.3, M.petal]]) ball(g, 0.24, c, x, 0.2, 1.5, 0.45);
      table(g, 2.7, 1.2, 1.0, 0.6); add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12), M.steel, 2.5, 0.92, 1.2); add(g, new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), M.cream, 2.85, 0.84, 1.25);
      board(g, -0.4, 2.8, 2.1, 0.62, [['SHH. LOOKING.', 0.42], ['no torches', 0.22]], { bg: '#1c2450', ink: '#ffe6b0' });
      halo(g, 0.8, 2.7, 1.1, 1.3);
    },
    barber(g) {
      const f = caravan(g, paint('#f0e6d0'), paint('#b8322e'), { x: 0.9, z: -1.4, l: 4.4 });
      awning(g, 4.0, 2.45, f, 1.6, M.stripe, 0.9);
      sign(g, 2.6, 0.5, [['LUIGI & SONS', 0.62]], { bg: '#7a1e1c', ink: '#ffe09a', x: 0.9, y: 2.75, z: f - 0.3, lit: true });
      // The chair: chrome, red leather, and a view.
      add(g, new THREE.CylinderGeometry(0.34, 0.4, 0.08, 22), chrome, -0.9, 0.12, 1.4); stick(g, V(-0.9, 0.1, 1.4), V(-0.9, 0.55, 1.4), 0.09, chrome, 12);
      body(g, curvy(0.62, 0.2, 0.09), 0.62, M.red, { x: -0.9, y: 0.52, z: 1.4, r: 0.07 }); const bk = body(g, curvy(0.56, 0.72, 0.12), 0.16, M.red, { x: -0.9, y: 0.7, z: 1.08, r: 0.06 }); bk.rotation.x = -0.14; body(g, curvy(0.34, 0.18, 0.07), 0.13, M.red, { x: -0.9, y: 1.46, z: 0.96, r: 0.05 });
      for (const s of [-1, 1]) { block(g, 0.08, 0.06, 0.5, chrome, -0.9 + s * 0.36, 0.92, 1.38); stick(g, V(-0.9 + s * 0.36, 0.62, 1.55), V(-0.9 + s * 0.36, 0.9, 1.55), 0.02, chrome, 6); } block(g, 0.44, 0.05, 0.24, chrome, -0.9, 0.24, 1.95);
      // A gilt mirror on an easel, and the pole.
      for (const s of [-1, 1]) stick(g, V(0.6 + s * 0.5, 0, 1.9), V(0.6 + s * 0.3, 1.9, 1.5), 0.03, M.timber, 6); const mir = block(g, 0.9, 1.15, 0.05, M.brass, 0.6, 1.2, 1.7); mir.rotation.x = -0.2; const gl = add(g, new THREE.PlaneGeometry(0.76, 1.0), paint('#c8d8dc', { roughness: 0.05, metalness: 0.9 }), 0.6, 1.206, 1.732); gl.rotation.x = -0.2;
      const [pole, go] = turning(g, -2.7, 1.25, 1.2, 'y', 1.4); add(pole, new THREE.CylinderGeometry(0.16, 0.16, 1.15, 18), poleMat()); go(); stick(g, V(-2.7, 0, 1.2), V(-2.7, 0.66, 1.2), 0.06, chrome, 10); ball(g, 0.2, chrome, -2.7, 0.68, 1.2, 0.5); ball(g, 0.2, chrome, -2.7, 1.84, 1.2, 0.5); ball(g, 0.12, M.bulb, -2.7, 2.0, 1.2, 1, 10);
      for (const x of [1.9, 2.6, 3.3]) chair(g, x, 1.3, 0, M.green);
      halo(g, 1.6, 0, 2.0, 1.2); pool(g, 3, 0, 1.6);
    },
    walter(g) {
      tarp(g, 2.6, 1.9, 1.2, -1.0, paint('#b8a47c', { roughness: 0.95, metalness: 0 }));
      // Everywhere he has stopped, it's wet: springs, each with a peg and an apology.
      [[-2.2, 0.6, 1.0], [-0.4, 1.9, 0.75], [2.4, 1.6, 0.9], [0.9, 0.7, 0.5]].forEach(([x, z, r], k) => { const w = add(g, new THREE.CircleGeometry(r, 26), M.water, x, 0.1, z); w.rotation.x = -Math.PI / 2; w.scale.y = 0.72; w.castShadow = false; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + k; ball(g, 0.09 + (i % 3) * 0.04, M.concrete, x + Math.cos(a) * r * 1.08, 0.08, z + Math.sin(a) * r * 0.8, 0.6, 7); } for (let i = 0; i < 3; i++) stick(g, V(x, 0.1, z), V(x + (i - 1) * 0.12, 0.42 + (i === 1 ? 0.16 : 0), z), 0.02, M.water, 5); stick(g, V(x + r, 0, z - 0.2), V(x + r, 0.75, z - 0.2), 0.02, M.timber, 5); block(g, 0.4, 0.2, 0.02, M.cream, x + r, 0.72, z - 0.2); });
      for (let k = 0; k < 6; k++) { const x = -3.3 + k * 0.42; add(g, new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14, 1, true), M.steel, x, 0.18, -0.8 + (k % 2) * 0.3); }
      M.steel.side = THREE.DoubleSide;
      // The stick, on a cushion.
      add(g, new THREE.CylinderGeometry(0.34, 0.36, 0.42, 16), M.timber, 3.5, 0.24, 0.2); ball(g, 0.33, M.red, 3.5, 0.5, 0.2, 0.32); stick(g, V(3.5, 0.6, 0.5), V(3.5, 0.62, 0.15), 0.022, M.leather, 5); stick(g, V(3.5, 0.62, 0.15), V(3.3, 0.7, -0.15), 0.018, M.leather, 5); stick(g, V(3.5, 0.62, 0.15), V(3.7, 0.7, -0.15), 0.018, M.leather, 5);
      board(g, -1.6, 2.9, 1.5, 0.6, [['SORRY', 0.5], ['about the water', 0.22]], { bg: '#2a6a78' });
      halo(g, 1.1, 1.2, 1.1, 0.4); pool(g, 2, 1.2, 0.8);
    },
    band(g) {
      const red = paint('#b04028');
      body(g, [[-3.1, 0.55], [3.2, 0.55], [3.2, 2.4], [2.9, 2.65], [-2.2, 2.65], [-2.4, 1.5], [-3.1, 1.3]], 2.1, red, { x: 0.2, z: -1.2, r: 0.16 });
      block(g, 5.4, 0.16, 2.14, M.cream, 0.5, 1.42, -1.2);
      for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) pane(g, 0.78, 0.64, -1.4 + k * 0.96, 1.98, -1.2 + s * 1.075, s < 0 ? Math.PI : 0); for (const x of [-2.1, 2.3]) wheel(g, x, -1.2 + s * 1.0, s, 0.42); }
      // Bonnet up, and a wisp of steam that has been there since Tuesday.
      const bon = block(g, 0.85, 0.05, 1.7, red, -2.62, 1.86, -1.2); bon.rotation.z = -0.95; stick(g, V(-2.9, 1.3, -0.6), V(-2.85, 1.98, -0.6), 0.015, chrome, 5); block(g, 0.6, 0.3, 1.2, M.dark, -2.65, 1.3, -1.2);
      sign(g, 3.6, 0.36, [['THE FLAT BATTERY BRASS BAND', 0.6]], { bg: '#f0dfb8', ink: '#7a2a18', x: 0.6, y: 2.98, z: -0.5 });
      M.brass.side = THREE.DoubleSide;
      // Tubas on their chairs, the big drum, and music stands.
      [[-2.3, 1.5], [-1.1, 1.9], [1.5, 1.9], [2.7, 1.5]].forEach(([x, z], k) => { chair(g, x, z, x > 0 ? -0.35 : 0.35, M.dark); const t = new THREE.Group(); t.position.set(x, 0.55, z + 0.02); t.rotation.y = (k % 2 ? 0.5 : -0.4); g.add(t); add(t, new THREE.TorusGeometry(0.2, 0.05, 8, 20), M.brass, 0, 0.24, 0); add(t, new THREE.TorusGeometry(0.12, 0.035, 8, 16), M.brass, 0.05, 0.22, 0.06); add(t, new THREE.LatheGeometry([[0.05, 0], [0.06, 0.3], [0.1, 0.5], [0.2, 0.64], [0.32, 0.7]].map(([a, b]) => new THREE.Vector2(a, b)), 20), M.brass, -0.16, 0.24, 0); stick(g, V(x, 0, z + 0.75), V(x, 0.95, z + 0.75), 0.015, chrome, 5); const p = block(g, 0.42, 0.3, 0.015, M.cream, x, 1.08, z + 0.75); p.rotation.x = 0.35; });
      const dr = add(g, new THREE.CylinderGeometry(0.52, 0.52, 0.42, 26), M.red, 0.2, 0.6, 1.5); dr.rotation.x = Math.PI / 2; for (const z of [1.28, 1.72]) { const h = add(g, new THREE.CylinderGeometry(0.53, 0.53, 0.05, 26), M.cream, 0.2, 0.6, z); h.rotation.x = Math.PI / 2; } sign(g, 0.62, 0.3, [['9 VOLTS', 0.6]], { bg: '#f0dfb8', ink: '#7a2a18', x: 0.2, y: 0.6, z: 1.75, frame: false });
      lights(g, V(-3.1, 2.6, 2.4), V(3.4, 2.6, 2.4), 14); for (const x of [-3.1, 3.4]) stick(g, V(x, 0, 2.4), V(x, 2.65, 2.4), 0.04, M.timber);
      halo(g, 2, 0.2, 2.2, 2.2); pool(g, 3.6, 0.2, 2, 0.14); contactShadow(g, 0.2, -1.2, 3.6, 1.5, 0.6);
    },
    harriet(g) {
      const L = lorry(g, { cab: paint('#8a4a80'), box: paint('#a060a0'), l: 4.4, h: 2.2, x: 0.6, z: -1.3 });
      const f = L.front;
      // The side folds up and it's all books.
      block(g, 3.7, 1.36, 0.06, M.timber, 1.3, 1.75, f - 0.02);
      const R = rng(11); const spines = ['#a8322a', '#2f62b8', '#3a6a48', '#d8a030', '#6a4a8a', '#e8dcc0', '#7a4a2c'];
      for (let r = 0; r < 3; r++) { block(g, 3.6, 0.04, 0.24, M.timber, 1.3, 1.12 + r * 0.44, f + 0.1); let x = -0.44; while (x < 3.02) { const w = 0.05 + R() * 0.05; const h = 0.24 + R() * 0.12; block(g, w, h, 0.17, paint(spines[Math.floor(R() * 7)], { roughness: 0.8, metalness: 0 }), x + w / 2, 1.14 + r * 0.44 + h / 2, f + 0.11); x += w + (R() < 0.06 ? 0.14 : 0.006); } }
      const lid = block(g, 3.8, 0.05, 1.3, paint('#a060a0'), 1.3, 2.76, f + 0.6); lid.rotation.x = -0.12;
      for (const x of [-0.5, 3.1]) stick(g, V(x, 2.0, f), V(x, 2.72, f + 1.05), 0.022, chrome, 5);
      block(g, 1.3, 0.2, 0.4, M.timber, 1.3, 0.2, f + 0.85); block(g, 1.3, 0.2, 0.4, M.timber, 1.3, 0.42, f + 0.5);
      // Somewhere to sit and find out what happens.
      block(g, 2.2, 0.03, 1.5, paint('#7a5038', { roughness: 1, metalness: 0 }), -1.6, 0.1, 1.6); chair(g, -2.1, 1.4, 0.4, M.red); chair(g, -1.0, 1.5, -0.4, M.navy); block(g, 0.5, 0.42, 0.42, M.timber, -1.55, 0.31, 1.2); stick(g, V(-1.55, 0.5, 1.2), V(-1.55, 0.95, 1.2), 0.02, M.brass, 6); add(g, new THREE.ConeGeometry(0.22, 0.22, 16, 1, true), M.petal, -1.55, 1.03, 1.2); ball(g, 0.06, M.bulb, -1.55, 0.97, 1.2, 1, 8);
      for (let k = 0; k < 6; k++) block(g, 0.3 - (k % 2) * 0.05, 0.05, 0.22, paint(spines[k], { roughness: 0.8, metalness: 0 }), -0.3, 0.12 + k * 0.052, 2.0, k * 0.35);
      board(g, 1.6, 2.9, 2.3, 0.66, [['TRAVELLING LIBRARY', 0.36], ['shh', 0.24]], { bg: '#4a2a46', ink: '#ffe6b0' });
      halo(g, 1.7, 1.3, 2.2, 0.6); pool(g, 3, 0.6, 1.4);
    },
  };
  // A ridge tent.
  function tarp(g, w, h, x, z, mat) {
    const d = 2.4;
    const half = w / 2 + 0.25;
    const canvas = new THREE.PlaneGeometry(2, d, 16, 6);
    canvas.rotateX(-Math.PI / 2);
    const q = canvas.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const across = q.getX(i); // -1 to 1, over the ridge; the cloth sags a little between ropes
      const off = Math.abs(across);
      q.setXYZ(i, across * half, h * (1 - off) - 0.16 * Math.sin(off * Math.PI) - 0.05 * Math.cos((q.getZ(i) / d) * Math.PI), q.getZ(i));
    }
    canvas.computeVertexNormals();
    add(g, canvas, mat, x, 0.06, z);
    stick(g, V(x, 0, z + d / 2), V(x, h + 0.2, z + d / 2), 0.04, M.timber); stick(g, V(x, 0, z - d / 2), V(x, h + 0.2, z - d / 2), 0.04, M.timber); stick(g, V(x, h, z - d / 2), V(x, h, z + d / 2), 0.03, M.timber);
    contactShadow(g, x, z, w * 0.62, d * 0.7, 0.5);
  }
  function mapMat() {
    return made.map || (made.map = std({ map: canvasTex(256, 140, (c, w, h) => { c.fillStyle = '#ecdfb8'; c.fillRect(0, 0, w, h); const R = rng(9); c.strokeStyle = 'rgba(120,80,30,.9)'; for (let k = 0; k < 16; k++) { c.beginPath(); const y = R() * h; c.moveTo(0, y); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.03 + k) * 14); c.stroke(); } c.strokeStyle = '#b03a2c'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, h); c.lineTo(110, 60); c.lineTo(w, 30); c.stroke(); c.clearRect(140, 60, 60, 46); c.fillStyle = '#fffbe8'; c.fillRect(140, 60, 60, 46); c.fillStyle = '#5a4a30'; c.font = 'italic 10px serif'; c.fillText('nothing', 153, 86); }) }));
  }
  function poleMat() {
    return made.pole || (made.pole = std({ roughness: 0.25, map: canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#f6efe0'; c.fillRect(0, 0, w, h); ['#c23430', '#f6efe0', '#2f58a8', '#f6efe0'].forEach((col, k) => { c.fillStyle = col; for (let y = -w; y < h + w; y += 64) { c.beginPath(); c.moveTo(0, y + k * 16); c.lineTo(w, y + k * 16 - 64); c.lineTo(w, y + k * 16 - 48); c.lineTo(0, y + k * 16 + 16); c.fill(); } }); }) }));
  }

  // ---- The show ground ----
  function show(g) {
    // The wheel: eight seats and a great many bulbs, turning slowly.
    const R = 3.6;
    const wx = -4.6;
    const wz = -3.2;
    for (const z of [-0.75, 0.75]) for (const x of [-1.7, 1.7]) stick(g, V(wx + x, 0, wz + z), V(wx, R + 0.9, wz + z * 0.62), 0.09, M.red, 8);
    const [w, go] = turning(g, wx, R + 0.9, wz, 'z', 0.12);
    for (const z of [-0.42, 0.42]) { add(w, new THREE.TorusGeometry(R, 0.05, 6, 48), M.cream, 0, 0, z); add(w, new THREE.TorusGeometry(R * 0.55, 0.035, 6, 36), M.cream, 0, 0, z); }
    const hub = add(w, new THREE.CylinderGeometry(0.28, 0.28, 1.1, 18), M.brass); hub.rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const e = V(Math.cos(a) * R, Math.sin(a) * R, 0);
      for (const z of [-0.42, 0.42]) { stick(w, V(0, 0, z), V(e.x, e.y, z), 0.03, M.cream, 5); for (let i = 1; i < 4; i++) ball(w, 0.07, M.bulb, e.x * i * 0.27, e.y * i * 0.27, z * 1.12, 1, 7); }
      stick(w, V(e.x, e.y, -0.45), V(e.x, e.y, 0.45), 0.04, chrome, 6);
      // Round tubs look right whichever way up the wheel has carried them.
      const tub = add(w, new THREE.SphereGeometry(0.42, 16, 12), paint(FLAGS[k % 5]), e.x, e.y, 0); tub.scale.z = 0.85;
      const band = add(w, new THREE.TorusGeometry(0.43, 0.03, 6, 22), M.brass, e.x, e.y, 0); band.scale.setScalar(1);
      for (let i = 0; i < 3; i++) { const b = a + ((i + 0.5) / 3) * (Math.PI / 4); ball(w, 0.075, M.bulb, Math.cos(b) * R, Math.sin(b) * R, 0.47, 1, 7); }
    }
    go();
    contactShadow(g, wx, wz, 2.6, 1.4, 0.5);
    // The big tent, where the judging is.
    tent(g, 3.3, 2.3, 5.4, 3.4, -2.6);
    sign(g, 2.6, 0.7, [['THE SHOW', 0.42], ['Vegetables, etc.', 0.22]], { bg: '#22406a', ink: '#ffe09a', x: 3.4, y: 2.75, z: 1.28, lit: true });
    for (const x of [2.2, 4.6]) stick(g, V(x, 0, 1.24), V(x, 3.1, 1.24), 0.045, M.brass);
    // Trestles of entries, each with a card, and one that had to go on the ground.
    const veg = ['#e87a1c', '#c8406a', '#8ac04a', '#e0c46a', '#a060c8', '#f0b83a', '#5ab0a0'];
    [[-1.0, 2.9], [1.6, 3.5], [4.4, 3.2]].forEach(([x, z], i) => { table(g, x, z, 2.1, 0.8, M.white); for (let k = 0; k < 5; k++) { const r = 0.13 + ((k * 7 + i * 3) % 4) * 0.03; const c = veg[(k * 2 + i) % 7]; produce(g, x - 0.8 + k * 0.4, 0.79 + r * 0.9, z, r, c, k % 3 === 1 ? 1.5 : 0.85); add(g, new THREE.ConeGeometry(0.05, 0.16, 6), M.leaf, x - 0.8 + k * 0.4, 0.84 + r * (k % 3 === 1 ? 2.5 : 1.75), z); block(g, 0.14, 0.09, 0.01, M.cream, x - 0.8 + k * 0.4, 0.85, z + 0.34); } });
    ball(g, 0.95, M.pumpkin, -3.6, 0.7, 2.6, 0.78, 26); stick(g, V(-3.6, 1.38, 2.6), V(-3.45, 1.7, 2.65), 0.09, M.leaf, 7); contactShadow(g, -3.6, 2.6, 1.3, 1.2, 0.5);
    // Its blue ribbon, on a stake: pinned to the pumpkin itself it looked like an eye.
    stick(g, V(-5.0, 0, 3.2), V(-5.0, 1.0, 3.2), 0.03, M.timber, 6); block(g, 0.5, 0.36, 0.03, M.cream, -5.0, 1.0, 3.22);
    const blue = paint('#2f62b8', { roughness: 0.7 }); add(g, new THREE.CircleGeometry(0.15, 18), blue, -5.0, 1.04, 3.25); add(g, new THREE.CircleGeometry(0.07, 14), M.cream, -5.0, 1.04, 3.26); for (const a of [-0.05, 0.05]) block(g, 0.06, 0.24, 0.01, blue, -5.0 + a, 0.84, 3.25);
    // Fairy floss, bunting and lights all round.
    block(g, 1.4, 1.0, 0.9, M.pink, 7.2, 0.55, 1.0); for (const s of [-0.65, 0.65]) stick(g, V(7.2 + s, 1, 0.7), V(7.2 + s, 2.2, 0.7), 0.03, M.white, 6); const top = add(g, new THREE.PlaneGeometry(1.8, 1.3), M.stripe, 7.2, 2.28, 0.9); top.rotation.x = -Math.PI / 2 + 0.2; for (let k = 0; k < 4; k++) { stick(g, V(6.8 + k * 0.26, 1.05, 1.2), V(6.8 + k * 0.26, 1.35, 1.2), 0.012, M.cream, 4); ball(g, 0.14, paint('#ffb0d4', { roughness: 1, metalness: 0 }), 6.8 + k * 0.26, 1.46, 1.2, 1.15, 10); } sign(g, 1.2, 0.36, [['FAIRY FLOSS', 0.55]], { bg: '#f8e0e8', ink: '#a83a70', x: 7.2, y: 0.62, z: 1.46 });
    const posts = [[-6.8, 4.6], [-2.4, 5.4], [2.8, 5.6], [7.8, 4.4]].map(([x, z]) => { stick(g, V(x, 0, z), V(x, 3.0, z), 0.05, M.timber); return V(x, 2.95, z); });
    for (let k = 0; k < 3; k++) { bunting(g, posts[k], posts[k + 1], 0.4, 12); lights(g, posts[k].clone().setY(2.7), posts[k + 1].clone().setY(2.7), 9, 0.4); }
    bunting(g, posts[0], V(wx, R + 0.9, wz + 0.6), 0.3, 11); bunting(g, posts[3], V(3.4, 5.2, -2.6), 0.4, 12);
    halo(g, 3, wx, R + 0.9, wz + 0.8); halo(g, 2.4, 3.4, 1.8, 1.4); pool(g, 5, 0, 3.4, 0.16);
    crates(g, 5.6, 4.2, ['#e87a1c', '#8ac04a']);
  }
  return { guests, show };
}
