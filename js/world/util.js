// Small shared helpers for building the 3D world.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A repeatable random number generator, so the farm looks the same every visit.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise in 2D, roughly -1..1.
export function noise2(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const h = (i, j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * u;
  const b = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * u;
  return a + (b - a) * v;
}

export function fbm(x, y, oct = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += noise2(x * f, y * f) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}

// Draw onto a canvas and turn it into a texture.
export function canvasTex(w, h, draw, { repeat, srgb = true, canvasOut } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  if (canvasOut) canvasOut.canvas = c;
  return t;
}

// Scatter soft blobs of colour.
export function speckle(g, w, h, R, n, cols, size, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[Math.floor(R() * cols.length)];
    g.globalAlpha = alpha * (0.4 + R() * 0.6);
    const s = size[0] + R() * (size[1] - size[0]);
    g.beginPath();
    g.ellipse(R() * w, R() * h, s, s * (0.4 + R() * 0.6), R() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

// A box that casts and receives shadows.
export function box(w, h, d, mat, x, y, z, parent, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// A sheet of corrugated iron: real ridges in the geometry, w wide (across ridges) by h long.
export function corrugatedSheet(w, h, { pitch = 0.076, depth = 0.018, segH = 1 } = {}) {
  const ridges = Math.max(2, Math.round(w / pitch));
  const geo = new THREE.PlaneGeometry(w, h, ridges * 4, segH);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin((x / pitch) * Math.PI * 2) * depth);
  }
  geo.computeVertexNormals();
  return geo;
}

// Soft dark disc laid on the ground under objects, a cheap stand-in for ambient occlusion.
let aoTex = null;
export function contactShadow(parent, x, z, rx, rz, strength = 0.55, ry = 0) {
  if (!aoTex) {
    aoTex = canvasTex(128, 128, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(0.5, 'rgba(0,0,0,0.55)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }, { srgb: false });
  }
  if (!aoMat) aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, color: '#1a0e08', vertexColors: true });
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) col.set([1, 1, 1, strength], i * 4);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const m = new THREE.Mesh(geo, aoMat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = ry;
  m.position.set(x, 0.015, z);
  m.renderOrder = 1;
  parent.add(m);
  m.userData.ao = true;
  aoAll.push(m);
  return m;
}
let aoMat = null;
const aoAll = [];

// All the contact shadows share one material, so once the world is built they become one mesh (one draw call).
export function bakeContactShadows(scene) {
  if (!aoAll.length) return;
  scene.updateMatrixWorld(true);
  const geos = aoAll.map((m) => {
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    m.parent.remove(m);
    return g;
  });
  aoAll.length = 0;
  const merged = new THREE.Mesh(fixNormals(mergeGeometries(geos)), aoMat);
  merged.renderOrder = 1;
  scene.add(merged);
}

// Merge loose static meshes that share a material into one mesh each, to save draw calls.
// Only touches plain meshes sitting directly in the scene (fence posts, tyres, drums, mesas and so on).
// A normal of zero length (from a sliver of a triangle) or not-a-number makes the lighting
// produce broken pixels on some graphics cards, and the glow then spreads them into a full-screen
// flash. Point any such normal straight up instead.
export function fixNormals(geo) {
  const n = geo && geo.attributes && geo.attributes.normal;
  if (!n) return geo;
  const a = n.array;
  let bad = 0;
  for (let i = 0; i < a.length; i += 3) {
    const l = a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2];
    if (!(l > 1e-10) || !Number.isFinite(l)) { a[i] = 0; a[i + 1] = 1; a[i + 2] = 0; bad++; }
  }
  if (bad) n.needsUpdate = true;
  return geo;
}
export function fixAllNormals(root) {
  const seen = new Set();
  root.traverse((o) => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); fixNormals(o.geometry); } });
}

export function bakeStatic(scene) {
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  for (const o of scene.children) {
    if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material.isShaderMaterial || Array.isArray(o.material)) continue;
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  }
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const names = Object.keys(list[0].geometry.attributes).filter((n) => list.every((o) => o.geometry.attributes[n]));
    if (!names.includes('position') || !names.includes('normal')) continue;
    const geos = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
      g.morphAttributes = {};
      return g.applyMatrix4(o.matrixWorld);
    });
    const geo = fixNormals(mergeGeometries(geos));
    if (!geo) continue;
    const m = new THREE.Mesh(geo, list[0].material);
    m.castShadow = list[0].castShadow;
    m.receiveShadow = list[0].receiveShadow;
    m.renderOrder = list[0].renderOrder;
    for (const o of list) scene.remove(o);
    scene.add(m);
  }
}

// Merge every mesh inside a group that shares a material into one mesh, so a detailed prop costs a
// handful of draw calls instead of dozens. Parts under an object marked userData.keep (anything that
// moves) and contact shadows are left alone.
export function bakeGroup(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const parts = [];
  const walk = (o) => {
    for (const c of [...o.children]) {
      if (c.userData.keep) continue;
      if (c.isMesh && !c.isInstancedMesh && !c.userData.ao && !Array.isArray(c.material)) parts.push(c);
      walk(c);
    }
  };
  walk(root);
  for (const o of parts) {
    if (o.children.length) continue;
    const key = `${o.material.uuid}|${o.castShadow}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, list: [] });
    buckets.get(key).list.push(o);
  }
  for (const { mat, cast, list } of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    });
    const geo = fixNormals(mergeGeometries(geos));
    if (!geo) continue;
    for (const o of list) o.parent.remove(o);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
  }
}

// Like bakeGroup, but only merges a group's own meshes (not those of groups inside it), so jointed
// things such as the farmer's arms keep moving. Run it on every group in a rig.
export function bakeShallow(root) {
  const groups = [];
  root.traverse((o) => { if (o.isGroup || o === root) groups.push(o); });
  for (const gp of groups) {
    const buckets = new Map();
    for (const c of gp.children) {
      if (!c.isMesh || c.isInstancedMesh || c.children.length || c.userData.ao || c.userData.keep || Array.isArray(c.material)) continue;
      const key = `${c.material.uuid}|${c.castShadow}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(c);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const geos = list.map((o) => {
        o.updateMatrix();
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        return g.applyMatrix4(o.matrix);
      });
      const geo = fixNormals(mergeGeometries(geos));
      if (!geo) continue;
      for (const o of list) gp.remove(o);
      const m = new THREE.Mesh(geo, list[0].material);
      m.castShadow = list[0].castShadow;
      m.receiveShadow = true;
      gp.add(m);
    }
  }
}

// A lighter copy of a leafy shape for seeing from far off: keeps a share of its separate pieces
// (leaves, blades), spread evenly through the plant, and makes those bigger so it still looks as
// full. Large pieces such as fruit and stalks always stay. `blades` widens without making taller.
export function thinned(geo, keep, { blades = false } = {}) {
  if (keep >= 0.95) return geo;
  const pos = geo.attributes.position;
  const ix = geo.index ? geo.index.array : Uint32Array.from({ length: pos.count }, (_, i) => i);
  const up = new Int32Array(pos.count).map((_, i) => i);
  if (!geo.index) {
    // Triangles listed on their own: corners in the same place, facing the same way, belong to the
    // same piece (leaves often share the point they grow from, but not the way they face).
    const nor = geo.attributes.normal;
    const facing = (i) => (nor ? `${Math.round(nor.getX(i) * 50)},${Math.round(nor.getY(i) * 50)},${Math.round(nor.getZ(i) * 50)}` : '');
    const at = new Map();
    for (let i = 0; i < pos.count; i++) {
      const k = `${Math.round(pos.getX(i) * 1e5)},${Math.round(pos.getY(i) * 1e5)},${Math.round(pos.getZ(i) * 1e5)},${facing(i)}`;
      if (at.has(k)) up[i] = at.get(k); else at.set(k, i);
    }
  }
  const find = (a) => { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; };
  for (let i = 0; i < ix.length; i += 3) {
    const a = find(ix[i]);
    up[find(ix[i + 1])] = a;
    up[find(ix[i + 2])] = a;
  }
  const parts = new Map();
  for (let i = 0; i < ix.length; i += 3) {
    const k = find(ix[i]);
    let q = parts.get(k);
    if (!q) { q = { tris: [], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }; parts.set(k, q); }
    q.tris.push(ix[i], ix[i + 1], ix[i + 2]);
    for (let j = 0; j < 3; j++) {
      const v = ix[i + j];
      for (let c = 0; c < 3; c++) { const n = pos.getComponent(v, c); if (n < q.min[c]) q.min[c] = n; if (n > q.max[c]) q.max[c] = n; }
    }
  }
  const all = [...parts.values()];
  if (all.length < 6) return geo;
  for (const q of all) q.size = Math.hypot(q.max[0] - q.min[0], q.max[1] - q.min[1], q.max[2] - q.min[2]);
  const sizes = all.map((q) => q.size).sort((a, b) => a - b);
  const big = sizes[Math.floor(sizes.length / 2)] * 2.2;
  const out = geo.clone();
  const P = out.attributes.position;
  const grow = blades ? 1 / keep : Math.min(2.1, 1 / Math.sqrt(keep));
  const index = [];
  let due = 0.5;
  for (const q of all) {
    if (q.size < big || blades) {
      due += keep;
      if (due < 1) continue;
      due -= 1;
      const mid = q.min.map((n, c) => (n + q.max[c]) / 2);
      for (const v of new Set(q.tris)) for (let c = 0; c < 3; c++) if (!blades || c !== 1) P.setComponent(v, c, mid[c] + (pos.getComponent(v, c) - mid[c]) * grow);
    }
    for (const v of q.tris) index.push(v);
  }
  out.setIndex(index);
  return out;
}

// A rougher copy of any shape, for plants only ever a few pixels tall: corners that fall in the same
// small box become one, and the triangles that close up are dropped. `cells` is how many boxes fit
// along the longest side.
export function coarse(geo, cells) {
  const pos = geo.attributes.position;
  const ix = geo.index ? geo.index.array : Uint32Array.from({ length: pos.count }, (_, i) => i);
  if (!ix.length) return geo;
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (const v of ix) for (let c = 0; c < 3; c++) { const n = pos.getComponent(v, c); if (n < lo[c]) lo[c] = n; if (n > hi[c]) hi[c] = n; }
  const box = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / cells || 1;
  const first = new Map();
  const to = new Map();
  const one = (v) => {
    let r = to.get(v);
    if (r !== undefined) return r;
    let k = 0;
    for (let c = 0; c < 3; c++) k = k * 1024 + Math.round((pos.getComponent(v, c) - lo[c]) / box);
    r = first.get(k);
    if (r === undefined) { r = v; first.set(k, v); }
    to.set(v, r);
    return r;
  };
  const index = [];
  const seen = new Set();
  for (let i = 0; i < ix.length; i += 3) {
    const a = one(ix[i]);
    const b = one(ix[i + 1]);
    const c = one(ix[i + 2]);
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((x, y) => x - y).join();
    if (seen.has(k)) continue;
    seen.add(k);
    index.push(a, b, c);
  }
  if (!index.length) return geo;
  const out = geo.clone();
  out.setIndex(index);
  return out;
}
