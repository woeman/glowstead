// The twelve crops from further out, each its own shape, and one draw for every bed of the same crop.
// A plant is one mesh with its colours painted on the corners. The fruit comes in three helpings (a bed
// holds three harvests): the graphics card swells each helping on its own stalk as it ripens, so
// nothing is rebuilt when a bed is picked.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fixNormals } from '../util.js';
import { PHONE } from '../quality.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cA = new THREE.Color();
const cB = new THREE.Color();
const UP = V(0, 1, 0);

// Collects bits of plant. lot: which harvest a bit belongs to (-1 is the plant itself, always there).
// lit: how much of it shines after dark. hub: the point a fruit grows from.
class Sprout {
  constructor() { this.parts = []; }
  put(geo, a, b, { lot = -1, lit = 0, hub = null, along = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const n = p.count;
    const c = new Float32Array(n * 3);
    const pv = new Float32Array(n * 3);
    let lo = Infinity;
    let hi = -Infinity;
    const at = along || ((x, y) => y);
    for (let i = 0; i < n; i++) { const k = at(p.getX(i), p.getY(i), p.getZ(i), i); lo = Math.min(lo, k); hi = Math.max(hi, k); }
    cA.set(a);
    cB.set(b || a);
    const h = hub || V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const k = (at(p.getX(i), p.getY(i), p.getZ(i), i) - lo) / (hi - lo || 1);
      c.set([cA.r + (cB.r - cA.r) * k, cA.g + (cB.g - cA.g) * k, cA.b + (cB.b - cA.b) * k], i * 3);
      pv.set([h.x, h.y, h.z], i * 3);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', p);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(c, 3));
    out.setAttribute('aHub', new THREE.BufferAttribute(pv, 3));
    out.setAttribute('aLot', new THREE.BufferAttribute(new Float32Array(n).fill(lot), 1));
    out.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n).fill(lit), 1));
    this.parts.push(out);
    return this;
  }
  // A leaf that arches out from a point: w wide, len long, up steep at first and then drooping.
  leaf(at, turn, len, w, a, b, { rise = 0.7, droop = 1, fold = 0.25, tip = 1, seg = 5, o } = {}) {
    const pos = [];
    const ix = [];
    const along = [];
    for (let i = 0; i <= seg; i++) {
      const k = i / seg;
      const ang = rise - droop * k * k * 1.4;
      const prev = pos.length ? [pos[(i - 1) * 9 + 3], pos[(i - 1) * 9 + 4]] : [0, 0];
      const step = i ? len / seg : 0;
      const x = prev[0] + Math.cos(ang) * step;
      const y = prev[1] + Math.sin(ang) * step;
      const half = w * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)) ** (tip * 0.8) * 0.5 + 0.002;
      pos.push(x, y + half * fold, -half, x, y, 0, x, y + half * fold, half);
      along.push(k, k * 0.8, k);
      if (i < seg) for (const s of [0, 1]) { const q = i * 3 + s; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(along, 1));
    g.setIndex(ix);
    g.computeVertexNormals();
    g.rotateY(-turn).translate(at.x, at.y, at.z);
    const flat = g.toNonIndexed();
    const kk = flat.attributes.aK;
    return this.put(flat, a, b, { ...o, along: (x, y, z, i) => kk.getX(i) });
  }
  stem(pts, r0, r1, a, b, o) {
    const c = new THREE.CatmullRomCurve3(pts);
    const seg = Math.max(3, pts.length * 2);
    const g = new THREE.TubeGeometry(c, seg, 1, PHONE ? 5 : 7);
    const p = g.attributes.position;
    const ring = (PHONE ? 5 : 7) + 1;
    for (let i = 0; i <= seg; i++) {
      const mid = c.getPointAt(i / seg);
      const r = r0 + (r1 - r0) * (i / seg);
      for (let j = 0; j < ring; j++) { const k = i * ring + j; p.setXYZ(k, mid.x + (p.getX(k) - mid.x) * r, mid.y + (p.getY(k) - mid.y) * r, mid.z + (p.getZ(k) - mid.z) * r); }
    }
    return this.put(g, a, b, o);
  }
  // A turned shape: profile is [radius, height] pairs from the bottom up.
  turn(profile, at, a, b, { seg = PHONE ? 12 : 18, tilt = null, wob = null, ...o } = {}) {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    if (wob) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = wob(Math.atan2(p.getZ(i), p.getX(i)), p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
    if (tilt) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, tilt.clone().normalize()));
    g.translate(at.x, at.y, at.z);
    return this.put(g, a, b, { hub: at, ...o });
  }
  ball(r, at, a, b, { sy = 1, seg = PHONE ? 9 : 13, tilt = null, ...o } = {}) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.65))).scale(1, sy, 1);
    if (tilt) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, tilt.clone().normalize()));
    g.translate(at.x, at.y, at.z);
    return this.put(g, a, b, { hub: at, ...o });
  }
  done() { return fixNormals(mergeGeometries(this.parts)); }
}
const polar = (a, r, y = 0) => V(Math.cos(a) * r, y, Math.sin(a) * r);
// Three helpings of fruit spread round a bed: calls make(lot, k, angle, radius) for each fruit.
const helpings = (R, each, r0, r1, make) => {
  for (let lot = 0; lot < 3; lot++) for (let k = 0; k < each; k++) make(lot, k, ((k + lot / 3 + (R() - 0.5) * 0.2) / each) * Math.PI * 2, r0 + (r1 - r0) * ((lot * 0.37 + R() * 0.6) % 1));
};

// Each makes one bed's worth, about 1.1 m across, standing on y = 0.
export const PLANTS = {
  // Broad pads with cupped, steaming lilies like tin billies.
  billylily(R) {
    const s = new Sprout();
    for (let i = 0; i < 9; i++) {
      const at = polar(i * 2.4, 0.2 + 0.085 * i * 0.9, 0.02 + R() * 0.02);
      const g = new THREE.CircleGeometry(0.17 + R() * 0.07, 14, 0.2, Math.PI * 2 - 0.4).rotateX(-Math.PI / 2).rotateY(R() * 6);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) p.setY(k, Math.hypot(p.getX(k), p.getZ(k)) ** 2 * 1.2);
      g.computeVertexNormals();
      s.put(g.translate(at.x, at.y, at.z), '#3f7a3a', '#8aba58', { along: (x, y, z) => Math.hypot(x - at.x, z - at.z) });
    }
    helpings(R, 3, 0.12, 0.42, (lot, k, a, r) => {
      const at = polar(a, r, 0.3 + R() * 0.14);
      s.stem([polar(a, r * 0.6, 0), polar(a, r * 0.95, 0.15), at], 0.016, 0.012, '#4a7a3a', '#a0b868');
      for (let j = 0; j < 7; j++) s.leaf(at, (j / 7) * Math.PI * 2 + a, 0.17, 0.1, '#ffb27a', '#fff4e4', { rise: 1.25, droop: 0.55, fold: 0.4, seg: 4, o: { lot, lit: 0.35, hub: at } });
      s.turn([[0, 0], [0.045, 0.01], [0.05, 0.06], [0.043, 0.065], [0, 0.05]], at, '#ffcf6a', '#ffe9b0', { lot, lit: 1.2, seg: 9 });
    });
    return s.done();
  },
  // Tall ringed canes, red cordial showing through between the rings.
  cordialcane(R) {
    const s = new Sprout();
    helpings(R, 3, 0.1, 0.42, (lot, k, a, r) => {
      const b = polar(a, r);
      const h = 0.85 + R() * 0.45;
      const lean = polar(a, 0.1 + R() * 0.08);
      const at = (y) => V(b.x + lean.x * y * y, y, b.z + lean.z * y * y);
      const n = 6;
      for (let j = 0; j < n; j++) {
        const y0 = (j / n) * h;
        const y1 = ((j + 0.9) / n) * h;
        s.stem([at(y0), at((y0 + y1) / 2), at(y1)], 0.036, 0.033, '#c8204a', '#ff6a80', { lot, lit: 0.8, hub: b });
        s.ball(0.042, at(y0), '#8aa84a', '#c8d878', { sy: 0.35, lot, hub: b, seg: 7 });
      }
      for (let j = 0; j < 5; j++) s.leaf(at(h * 0.96), a + j * 1.26, 0.42 + R() * 0.15, 0.055, '#4a8038', '#b8d86a', { rise: 1.1, droop: 1.3, o: { lot, hub: b } });
    });
    for (let j = 0; j < 14; j++) s.leaf(polar(j * 2.1, 0.1 + R() * 0.32), j * 2.1 + R(), 0.4, 0.05, '#3a6a30', '#8ab850', { rise: 1.1, droop: 1.1 });
    return s.done();
  },
  // A blue-green cabbage with a pair of yabby claws and feelers.
  yabbage(R) {
    const s = new Sprout();
    helpings(R, 1, 0.26, 0.3, (lot, k, a) => {
      const c = polar(lot * 2.09 + 0.4, 0.31, 0.02);
      for (let ring = 0; ring < 3; ring++) for (let j = 0; j < 7; j++) s.leaf(V(c.x, 0.02 + ring * 0.02, c.z), j * 0.9 + ring * 0.45, 0.27 - ring * 0.045, 0.24 - ring * 0.03, '#2f6a78', '#a8e0d0', { rise: 0.35 + ring * 0.4, droop: -0.5, fold: 0.35, seg: 4, o: ring < 1 ? {} : { lot, lit: 0.1, hub: c } });
      const mid = V(c.x, 0.12, c.z);
      s.ball(0.115, mid, '#4a98a8', '#c0f0e0', { lot, lit: 0.5, sy: 0.95 });
      const out = polar(lot * 2.09 + 0.4, 1);
      const side = V(-out.z, 0, out.x);
      for (const q of [-1, 1]) {
        const p = (o, w, y) => c.clone().addScaledVector(out, o).addScaledVector(side, w * q).setY(y);
        s.stem([p(0.05, 0.06, 0.14), p(0.14, 0.14, 0.2), p(0.23, 0.13, 0.17)], 0.018, 0.022, '#2a7a98', '#5ac0d8', { lot, hub: c });
        s.ball(0.05, p(0.28, 0.115, 0.17), '#3a9ab8', '#9af0ff', { lot, lit: 0.5, hub: c, sy: 0.7, seg: 8 });
        for (const j of [-1, 1]) s.stem([p(0.3, 0.115 + j * 0.025, 0.17), p(0.36, 0.115 + j * 0.035, 0.18), p(0.4, 0.115 + j * 0.008, 0.17)], 0.018, 0.004, '#3a9ab8', '#e0ffff', { lot, lit: 0.5, hub: c });
        s.stem([p(0.06, 0.03, 0.2), p(0.17, 0.07, 0.36), p(0.31, 0.12, 0.4)], 0.005, 0.002, '#7ad8ff', '#d8f8ff', { lot, lit: 0.8, hub: c });
        s.ball(0.016, p(0.09, 0.035, 0.22), '#101820', '#101820', { lot, hub: c, seg: 6 });
      }
    });
    return s.done();
  },
  // A climbing pea on a wigwam whose pods end in a flat brown bill.
  platypea(R) {
    const s = new Sprout();
    const top = V(0, 1.15, 0);
    for (let i = 0; i < 4; i++) s.stem([polar(i * 1.57 + 0.4, 0.42), polar(i * 1.57 + 0.4, 0.2, 0.6), top.clone().add(polar(i * 1.57 + 3.5, 0.06, 0.08))], 0.014, 0.011, '#7a5a3a', '#a8845a');
    for (let i = 0; i < 40; i++) {
      const y = 0.06 + (i / 40) * 1.05;
      const r = 0.4 * (1 - y / 1.25);
      s.leaf(polar(i * 1.7, r, y), i * 1.7 + (R() - 0.5), 0.15, 0.1, '#3a7a48', '#a0d890', { rise: 0.3, droop: 0.8, seg: 3 });
    }
    helpings(R, 4, 0, 1, (lot, k, a, rr) => {
      const y = 0.3 + rr * 0.6;
      const at = polar(a, 0.4 * (1 - y / 1.25) + 0.05, y);
      const o = { lot, hub: at };
      const dir = polar(a, 0.45, -1).normalize();
      const p = (d) => at.clone().addScaledVector(dir, d);
      s.stem([p(0), p(0.07), p(0.14), p(0.2)], 0.03, 0.042, '#58b878', '#c8ffd8', { ...o, lit: 0.9 });
      for (let j = 0; j < 3; j++) s.ball(0.045, p(0.04 + j * 0.065), '#7ad898', '#d8ffe0', { ...o, lit: 0.9, seg: 7 });
      const bill = new THREE.SphereGeometry(0.06, 9, 6).scale(0.95, 0.24, 1.5).translate(0, 0, 0.06);
      bill.lookAt(dir);
      const bp = p(0.21);
      s.put(bill.translate(bp.x, bp.y, bp.z), '#4a3426', '#7a5a42', o);
      const sd = V(-dir.z, 0, dir.x).normalize();
      for (const q of [-1, 1]) s.ball(0.009, p(0.18).addScaledVector(sd, q * 0.035).add(polar(a, 0.03)), '#0a0a0a', '#0a0a0a', { ...o, seg: 5 });
    });
    return s.done();
  },
  // Yellow bell mushrooms in a cheerful crowd.
  canarycap(R) {
    const s = new Sprout();
    const cap = (at, r, o) => {
      const top = at.clone();
      s.stem([V(at.x * 0.93, 0, at.z * 0.93), V(at.x * 0.97, at.y * 0.55, at.z * 0.97), top], r * 0.24, r * 0.17, '#d8c890', '#fff8d8', { ...o, lit: o.lit * 0.3, hub: V(at.x, 0, at.z) });
      s.turn([[0, -0.12 * r], [r * 0.6, -0.28 * r], [r, -0.34 * r], [r * 1.02, -0.16 * r], [r * 0.82, 0.3 * r], [r * 0.45, 0.62 * r], [0.0, 0.76 * r]], top, '#ffb800', '#fff27a', { ...o, hub: V(at.x, 0, at.z) });
    };
    helpings(R, 5, 0.06, 0.46, (lot, k, a, r) => cap(polar(a, r, 0.15 + (0.5 - r) * 0.5 + R() * 0.1), 0.075 + R() * 0.045, { lot, lit: 0.75 }));
    for (let i = 0; i < 9; i++) cap(polar(i * 2.4 + 0.5, 0.15 + R() * 0.36, 0.05 + R() * 0.03), 0.028 + R() * 0.012, { lot: -1, lit: 0.4 });
    return s.done();
  },
  // A black, cracked bud like a lump of coal, opening on embers.
  coalflower(R) {
    const s = new Sprout();
    for (let i = 0; i < 12; i++) s.leaf(polar(i * 0.52, 0.08 + (i % 3) * 0.12), i * 0.52 + 0.2, 0.36, 0.14, '#1e2620', '#5a6a58', { rise: 0.55, droop: 0.8, fold: 0.4 });
    helpings(R, 2, 0.2, 0.36, (lot, k, a, r) => {
      const c = polar(a + lot, r, 0.2 + R() * 0.12);
      s.stem([polar(a + lot, r * 0.8), c], 0.028, 0.03, '#2a2622', '#3a342e');
      const o = { lot, hub: c };
      s.ball(0.075, c.clone().setY(c.y + 0.07), '#ff4a10', '#ffd060', { ...o, lit: 2 });
      for (let ring = 0; ring < 2; ring++) for (let j = 0; j < 6; j++) {
        const g = new THREE.IcosahedronGeometry(0.06 - ring * 0.012, 0).scale(1, 1.35, 0.6);
        const p = g.attributes.position;
        for (let q = 0; q < p.count; q++) p.setX(q, p.getX(q) * (0.9 + ((q * 7) % 5) * 0.05));
        const aa = (j / 6) * Math.PI * 2 + ring * 0.52;
        g.rotateX(0.55 - ring * 0.4).rotateY(-aa + Math.PI / 2);
        const at = c.clone().add(polar(aa, 0.1 - ring * 0.025, 0.055 + ring * 0.055));
        s.put(g.translate(at.x, at.y, at.z), '#4a2010', '#15120f', { ...o, lit: 0.05 });
      }
    });
    return s.done();
  },
  // Pearly onions, each skin another colour.
  opalonion(R) {
    const s = new Sprout();
    const skins = [['#6ae0d8', '#ffd0f0'], ['#ff9ac8', '#b0f0ff'], ['#9ab0ff', '#d8ffd0'], ['#8af0b0', '#ffe0b0']];
    helpings(R, 3, 0.14, 0.42, (lot, k, a, r) => {
      const at = polar(a, r, 0.0);
      const z = 0.85 + R() * 0.4;
      const [c1, c2] = skins[(lot + k) % 4];
      s.turn([[0, 0], [0.07, 0.015], [0.115, 0.07], [0.105, 0.125], [0.05, 0.175], [0.018, 0.22], [0.012, 0.27]].map(([q, y]) => [q * z, y * z]), at, c1, c2, { lot, lit: 0.7, wob: (g) => 1 + Math.sin(g * 9) * 0.02 });
      for (let j = 0; j < 4; j++) s.leaf(V(at.x, 0.25 * z, at.z), a + j * 1.6, 0.3 + R() * 0.12, 0.024, '#58a888', '#c8f8e0', { rise: 1.35, droop: 0.7, fold: 0.8, o: { lot, lit: 0.2, hub: at } });
    });
    for (let j = 0; j < 16; j++) s.leaf(polar(j * 2.4, 0.08 + R() * 0.38), R() * 6, 0.24, 0.02, '#3a7a68', '#8ad0b0', { rise: 1.3, droop: 0.7, fold: 0.8, seg: 3 });
    return s.done();
  },
  // Knobbly gold lumps among mossy roots.
  foolstruffle(R) {
    const s = new Sprout();
    for (let i = 0; i < 9; i++) { const a = i * 0.7; s.stem([polar(a, 0.05, 0.05), polar(a + 0.2, 0.25, 0.1 + R() * 0.05), polar(a + 0.1, 0.42, 0.06), polar(a + 0.3, 0.54, -0.02)], 0.032, 0.01, '#3e2e22', '#6a5038'); }
    for (let i = 0; i < 26; i++) s.leaf(polar(R() * 6.3, R() * 0.48, 0.02), R() * 6, 0.1, 0.045, '#3a5a30', '#8ab058', { rise: 1.1, droop: 0.8, seg: 3 });
    helpings(R, 2, 0.16, 0.36, (lot, k, a, r) => {
      const c = polar(a + lot * 0.8, r, 0.09);
      const g = new THREE.IcosahedronGeometry(0.105 + R() * 0.03, PHONE ? 1 : 2);
      const p = g.attributes.position;
      const v = V(0, 0, 0);
      for (let q = 0; q < p.count; q++) { v.fromBufferAttribute(p, q); const l = v.length(); const n = v.clone().normalize(); v.multiplyScalar(1 + 0.16 * Math.sin(n.x * 11 + lot) * Math.sin(n.y * 12) * Math.cos(n.z * 10)); p.setXYZ(q, v.x, v.y * 0.85, v.z); if (!l) break; }
      g.computeVertexNormals();
      s.put(g.translate(c.x, c.y, c.z), '#7a4a10', '#ffd868', { lot, lit: 0.6, hub: c });
      for (let j = 0; j < 9; j++) { const n = V(R() - 0.5, R() * 0.7, R() - 0.5).normalize(); const at = c.clone().addScaledVector(n, 0.12); s.put(new THREE.OctahedronGeometry(0.017).translate(at.x, at.y, at.z), '#fff0a8', '#ffffff', { lot, lit: 2, hub: c }); }
    });
    return s.done();
  },
  // Samphire with crinkled crisps for leaves.
  crispweed(R) {
    const s = new Sprout();
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.05 + 0.088 * Math.sqrt(i);
      const h = 0.2 + R() * 0.16;
      const pts = [polar(a, r), polar(a, r + 0.03, h * 0.5), polar(a + 0.1, r + 0.08, h)];
      s.stem(pts, 0.02, 0.013, '#4a8a4a', i % 3 ? '#a0d070' : '#f08a90');
      for (const q of [-1, 1]) s.stem([pts[1], pts[1].clone().add(polar(a + q, 0.06, 0.05)), pts[1].clone().add(polar(a + q, 0.08, 0.12))], 0.014, 0.01, '#5a9a50', i % 3 ? '#b8e080' : '#ff9a98');
    }
    helpings(R, 8, 0.06, 0.48, (lot, k, a, r) => {
      const c = polar(a, r, 0.27 + R() * 0.13);
      const g = new THREE.CircleGeometry(0.085, 11).rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      const f = R() * 6;
      for (let q = 0; q < p.count; q++) p.setY(q, Math.sin(p.getX(q) * 45 + f) * 0.014 + p.getZ(q) ** 2 * 3.2);
      g.computeVertexNormals();
      g.rotateZ((R() - 0.5) * 1.4).rotateY(R() * 6);
      s.put(g.translate(c.x, c.y, c.z), '#b8e060', '#f8ffc0', { lot, lit: 0.55, hub: c, along: (x, y, z) => Math.hypot(x - c.x, z - c.z) });
    });
    return s.done();
  },
  // Pink figs, each standing on one thin leg.
  flamingofig(R) {
    const s = new Sprout();
    for (let j = 0; j < 18; j++) s.leaf(polar(j * 2.4, 0.06 + R() * 0.3), j * 2.4, 0.32, 0.12, '#3f7a5a', '#a8d8a0', { rise: 0.5, droop: 0.9 });
    helpings(R, 3, 0.14, 0.44, (lot, k, a, r) => {
      const h = 0.5 + R() * 0.3;
      const b = polar(a, r);
      const knee = polar(a, r + 0.035, h * 0.45);
      const top = polar(a, r - 0.01, h);
      const o = { lot, hub: b };
      s.stem([b, knee, top], 0.011, 0.012, '#ff6a9a', '#ff9ac0', o);
      s.ball(0.019, knee, '#ff5a90', '#ff8ab0', { ...o, seg: 6 });
      s.turn([[0, -0.09], [0.06, -0.075], [0.095, -0.015], [0.082, 0.05], [0.038, 0.105], [0.016, 0.15], [0.0, 0.16]], top.clone().setY(h + 0.06), '#ff4a90', '#ffd0e4', { ...o, hub: b, lit: 0.7, tilt: V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3) });
      const nk = V(top.x, h + 0.2, top.z);
      s.stem([nk, nk.clone().add(polar(a, 0.05, 0.1)), nk.clone().add(polar(a, 0.12, 0.1)), nk.clone().add(polar(a, 0.13, 0.03))], 0.013, 0.009, '#ff8ab8', '#ffc0d8', { ...o, lit: 0.5 });
      s.leaf(top.clone().setY(h + 0.03), a + 2, 0.16, 0.08, '#ff7ab0', '#ffe0ee', { rise: 0.3, droop: 0.6, o: { ...o, lit: 0.4 } });
    });
    return s.done();
  },
  // Fat glowing cucumbers with soft spines, lying on frilly sea-green weed.
  seacucumber(R) {
    const s = new Sprout();
    for (let j = 0; j < 30; j++) s.leaf(polar(j * 2.4, 0.05 + R() * 0.42), j * 2.4 + R(), 0.26, 0.09, '#1f6a5a', '#6ad8a8', { rise: 0.75, droop: 0.9, fold: 0.6, seg: 4 });
    helpings(R, 2, 0.2, 0.36, (lot, k, a, r) => {
      const c = polar(a + lot * 0.7, r, 0.13);
      const d = polar(a + lot * 0.7 + 1.3, 1);
      const p = (q, y) => c.clone().addScaledVector(d, q).setY(y);
      const o = { lot, lit: 0.75, hub: c };
      const g = new THREE.CapsuleGeometry(0.075, 0.24, 5, PHONE ? 9 : 13).rotateZ(Math.PI / 2);
      const pp = g.attributes.position;
      for (let q = 0; q < pp.count; q++) pp.setY(q, pp.getY(q) - pp.getX(q) ** 2 * 1.1 + 0.03);
      g.computeVertexNormals();
      g.rotateY(-Math.atan2(d.z, d.x));
      s.put(g.translate(c.x, c.y, c.z), '#0f8a78', '#8affd8', o);
      for (let j = 0; j < 14; j++) {
        const q = -0.17 + ((j % 7) / 6) * 0.34;
        const up = V(-d.z * (j < 7 ? 0.6 : -0.6), 1, d.x * (j < 7 ? 0.6 : -0.6)).normalize();
        const at = p(q, 0.16 - q * q * 1.1).addScaledVector(up, 0.062);
        s.put(new THREE.ConeGeometry(0.014, 0.05, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, up)).translate(at.x, at.y, at.z), '#6affd0', '#f0fff8', { ...o, lit: 1.6 });
      }
    });
    return s.done();
  },
  // Pale pocked moons rising on silver stalks.
  othermoon(R) {
    const s = new Sprout();
    for (let j = 0; j < 14; j++) s.leaf(polar(j * 2.4, 0.06 + R() * 0.34), j * 2.4, 0.36, 0.1, '#5a6a88', '#c8d4f0', { rise: 0.6, droop: 0.9, fold: 0.4 });
    helpings(R, 1, 0.2, 0.26, (lot) => {
      const a = lot * 2.09 + 0.8;
      const h = 0.48 + lot * 0.2;
      const b = polar(a, 0.2);
      const c = polar(a, 0.26, h);
      s.stem([b, polar(a, 0.32, h * 0.5), c], 0.014, 0.01, '#8a98b8', '#e0e8ff', { lot, hub: b });
      const g = new THREE.IcosahedronGeometry(0.15, PHONE ? 3 : 4);
      const p = g.attributes.position;
      const v = V(0, 0, 0);
      const pits = Array.from({ length: 11 }, () => [V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.2 + R() * 0.28]);
      for (let q = 0; q < p.count; q++) { v.fromBufferAttribute(p, q).normalize(); let k = 1; for (const [d, w] of pits) { const f = Math.acos(Math.min(1, v.dot(d))) / w; if (f < 1) k -= 0.07 * (1 - f * f); else if (f < 1.25) k += 0.02; } p.setXYZ(q, v.x * 0.15 * k, v.y * 0.15 * k, v.z * 0.15 * k); }
      g.computeVertexNormals();
      s.put(g.translate(c.x, c.y + 0.12, c.z), '#a8b0d8', '#ffffff', { lot, lit: 1.1, hub: b, along: (x, y, z) => Math.hypot(x - c.x, y - c.y - 0.12, z - c.z) });
    });
    return s.done();
  },
};

const uniforms = { uTime: { value: 0 }, uWind: { value: 1 }, uNight: { value: 0 } };
const HEAD = 'attribute vec3 aHub; attribute float aLot; attribute float aRipe; uniform float uTime; uniform float uWind;\n';
const GROW = `#include <begin_vertex>
  float grown = aLot < -0.5 ? 1.0 : clamp(aRipe - aLot, 0.0, 1.0);
  grown = smoothstep(0.0, 1.0, grown);
  transformed = aHub + (transformed - aHub) * max(grown, 0.0001);
  float lean = max(transformed.y, 0.0);
  transformed.x += sin(uTime * 1.6 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z) * uWind * lean * lean * 0.035;
  transformed.z += cos(uTime * 1.2 + instanceMatrix[3].z) * uWind * lean * lean * 0.02;`;
function dressed(mat, lit) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = HEAD + (lit ? 'attribute float aLit; varying float vLit;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', GROW + (lit ? '\n vLit = aLit;' : ''));
    if (lit) sh.fragmentShader = 'varying float vLit; uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor * vLit * (0.14 + uNight * 0.75);');
  };
  mat.customProgramCacheKey = () => `further-plant${lit ? 1 : 0}`;
  return mat;
}
let plantMat = null;
let shadeMat = null;
const geos = new Map();
export function plantGeo(id) {
  if (!geos.has(id)) geos.set(id, PLANTS[id](rng(id.length * 977 + id.charCodeAt(1))));
  return geos.get(id);
}
export function plantMaterial() {
  if (!plantMat) plantMat = dressed(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }), true);
  return plantMat;
}

// spots: where the beds are. set(beds) says what's in each: { crop, ripe } where ripe runs 0 to 3.
export function createPlants(root, crops, spots) {
  shadeMat = shadeMat || dressed(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false);
  const meshes = new Map();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = V(0, 0, 0);
  const s = V(1, 1, 1);
  let key = '';
  function set(beds) {
    const now = beds.map((b) => (b ? b.crop : '')).join();
    if (now !== key) {
      key = now;
      for (const id of crops) {
        const n = beds.filter((b) => b && b.crop === id).length;
        let m = meshes.get(id);
        if (!n) { if (m) m.visible = false; continue; }
        if (!m) {
          const g = plantGeo(id).clone();
          g.setAttribute('aRipe', new THREE.InstancedBufferAttribute(new Float32Array(spots.length), 1));
          m = new THREE.InstancedMesh(g, plantMaterial(), spots.length);
          m.customDepthMaterial = shadeMat;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          root.add(m);
          meshes.set(id, m);
        }
        let k = 0;
        beds.forEach((b, i) => { if (b && b.crop === id) { const w = spots[i]; m4.compose(p.set(w.x, w.y, w.z), q.setFromAxisAngle(UP, i * 1.7), s.setScalar(w.s || 1)); m.setMatrixAt(k++, m4); } });
        m.count = n;
        m.visible = true;
        m.instanceMatrix.needsUpdate = true;
      }
    }
    for (const id of crops) {
      const m = meshes.get(id);
      if (!m || !m.visible) continue;
      const a = m.geometry.attributes.aRipe;
      let k = 0;
      for (const b of beds) if (b && b.crop === id) a.setX(k++, b.ripe);
      a.needsUpdate = true;
    }
  }
  function update(t, wind, night) { uniforms.uTime.value = t; uniforms.uWind.value = wind; uniforms.uNight.value = night; }
  function dispose() { for (const m of meshes.values()) { m.geometry.dispose(); m.dispose(); } }
  return { set, update, dispose };
}
