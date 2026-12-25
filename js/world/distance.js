// Depth: everything past the farm. Layered ranges that fade into the haze like a painting,
// a far plain, a dirt road with telegraph poles running off to the horizon, and scattered dead trees.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, canvasTex } from './util.js';
import { heightAt } from './ground.js';
import { underpaint, weatherOver, dress } from './phototex.js';

// The road's path: from behind the farm, past the billboard, off to the horizon.
export const ROAD = [
  [-11.6, -20.1], [-11.6, -25], [-12.8, -30], [-15.6, -37.5], [-18, -45], [-22, -62], [-24, -85], [-30, -110], [-38, -140], [-44, -160],
];

// Where the telegraph poles stand: every 16 m along the road, 5 m off to one side.
export function roadPoles() {
  const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.floor(curve.getLength() / 16);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    out.push([pt.x - tan.z * 5, pt.z + tan.x * 5]);
  }
  return out;
}

export function createDistance(scene, T) {
  const R = rng(9001);

  // ---- Ranges: three rings of hills, each further and paler, like layers of painted card ----
  const layers = [];
  const LAYERS = [
    { r: 240, h: 14, flat: 0.65, base: '#8a4630', haze: 0.36, seed: 1 },
    { r: 360, h: 26, flat: 0.55, base: '#7a4638', haze: 0.56, seed: 7 },
    { r: 520, h: 46, flat: 0.45, base: '#6a4a5c', haze: 0.74, seed: 13 },
  ];
  for (const Lr of LAYERS) {
    const SEG = 320;
    const pos = [];
    const col = [];
    const idx = [];
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const x = Math.cos(a);
      const z = Math.sin(a);
      // Flat-topped mesas: noise pushed through a step, so tops plateau and sides drop.
      let n = fbm(x * 3 + Lr.seed, z * 3 - Lr.seed, 4) * 0.5 + 0.5;
      const step = Math.round(n * 3) / 3;
      n = n * (1 - Lr.flat) + step * Lr.flat;
      const top = Math.max(0.5, (n - 0.3) * Lr.h * 2.2 + fbm(x * 40, z * 40, 2) * 0.6);
      const rr = Lr.r + fbm(x * 2, z * 2, 2) * 30;
      pos.push(x * rr, -3, z * rr, x * rr, top, z * rr);
      // Slightly lighter at the base, where the haze pools.
      col.push(1.12, 1.12, 1.12, 0.92, 0.92, 0.92);
      if (i < SEG) {
        const k = i * 2;
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, color: Lr.base });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = -0.5;
    m.userData.far = true; // still there from the places further out (areas/index.js)
    scene.add(m);
    layers.push({ m, mat, base: new THREE.Color(Lr.base), haze: Lr.haze });
  }

  // ---- The far plain, out past the edge of the detailed ground ----
  const plainGeo = new THREE.RingGeometry(150, 760, 96, 8);
  plainGeo.rotateX(-Math.PI / 2);
  const plainMat = new THREE.MeshLambertMaterial({ color: '#b87a58' });
  const plain = new THREE.Mesh(plainGeo, plainMat);
  plain.position.y = -1.0;
  plain.receiveShadow = false;
  plain.userData.far = true;
  scene.add(plain);

  // ---- The road: a ribbon of pale dirt with wheel ruts ----
  const roadTex = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const edge = g.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(196,140,100,0)');
    edge.addColorStop(0.12, 'rgba(206,154,112,0.9)');
    edge.addColorStop(0.88, 'rgba(206,154,112,0.9)');
    edge.addColorStop(1, 'rgba(196,140,100,0)');
    g.fillStyle = edge;
    g.fillRect(0, 0, w, h);
    for (const x of [0.3, 0.7]) {
      const rut = g.createLinearGradient(w * (x - 0.08), 0, w * (x + 0.08), 0);
      rut.addColorStop(0, 'rgba(120,70,45,0)');
      rut.addColorStop(0.5, 'rgba(120,70,45,0.55)');
      rut.addColorStop(1, 'rgba(120,70,45,0)');
      g.fillStyle = rut;
      g.fillRect(w * (x - 0.08), 0, w * 0.16, h);
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${90 + R() * 80},${60 + R() * 40},${40 + R() * 30},${0.2 + R() * 0.3})`;
      g.fillRect(w * (0.12 + R() * 0.76), R() * h, 1 + R() * 3, 1 + R() * 3);
    }
  });
  roadTex.wrapT = THREE.RepeatWrapping;
  const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const N = 220;
  const rp = [];
  const ruv = [];
  const ri = [];
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const len = curve.getLength();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    const w = 2.4 + t * 1.2;
    const nx = -tan.z;
    const nz = tan.x;
    for (const s of [-1, 1]) {
      const x = pt.x + nx * w * s;
      const z = pt.z + nz * w * s;
      rp.push(x, heightAt(x, z) + 0.04, z);
      ruv.push(s < 0 ? 0 : 1, (t * len) / 9);
    }
    if (i < N) {
      const k = i * 2;
      ri.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  roadGeo.setIndex(ri);
  roadGeo.computeVertexNormals();
  const road = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ map: roadTex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  // Real cracked bitumen under the painted lines, keeping the painted fade at the road's edges.
  underpaint(roadTex, 'asphalt', (c, img, w, h) => {
    const t = document.createElement('canvas');
    t.width = w; t.height = h;
    const g = t.getContext('2d');
    g.drawImage(c.canvas, 0, 0);
    weatherOver(g, img, w, h, 0.75);
    c.save();
    c.globalCompositeOperation = 'source-in';
    c.drawImage(t, 0, 0);
    c.restore();
  });
  road.receiveShadow = true;
  road.renderOrder = 1;
  scene.add(road);

  // ---- Telegraph poles beside the road, shrinking into the distance, wires sagging between ----
  const poleMat = new THREE.MeshStandardMaterial({ map: T.oldWood.map, color: '#6a5444', roughness: 1 });
  dress(poleMat, 'pole', { repeat: [1, 3], tint: '#a89888' });
  const poleGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.1, 0.13, 7, 6).translate(0, 3.5, 0),
    new THREE.BoxGeometry(1.5, 0.1, 0.1).translate(0, 6.6, 0),
  ]);
  const tops = [];
  const poleCount = Math.floor(len / 16);
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < poleCount; i++) {
    const t = (i + 0.5) / poleCount;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    const x = pt.x - tan.z * 5;
    const z = pt.z + tan.x * 5;
    const y = heightAt(x, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(tan.x, tan.z) + Math.PI / 2);
    const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (R() - 0.5) * 0.08);
    q.multiply(lean);
    m4.compose(new THREE.Vector3(x, y, z), q, one);
    poles.setMatrixAt(i, m4);
    tops.push(new THREE.Vector3(x, y + 6.65, z));
  }
  poles.castShadow = true;
  scene.add(poles);
  const wirePts = [];
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i];
    const b = tops[i + 1];
    for (let k = 0; k < 8; k++) {
      const t0 = k / 8;
      const t1 = (k + 1) / 8;
      const p0 = a.clone().lerp(b, t0);
      const p1 = a.clone().lerp(b, t1);
      p0.y -= Math.sin(t0 * Math.PI) * 0.6;
      p1.y -= Math.sin(t1 * Math.PI) * 0.6;
      wirePts.push(p0, p1);
    }
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#2e2622' })));

  // ---- Dead trees scattered out on the plain, smaller and paler with distance ----
  const twig = (len, rad, x, y, z, rx, rz) => new THREE.CylinderGeometry(rad * 0.5, rad, len, 5).translate(0, len / 2, 0).rotateX(rx).rotateZ(rz).translate(x, y, z);
  const treeGeo = mergeGeometries([
    twig(3.2, 0.16, 0, 0, 0, 0, 0.05),
    twig(1.8, 0.09, 0.05, 2.4, 0, 0.3, -0.7),
    twig(1.6, 0.08, 0, 2.7, 0, -0.5, 0.6),
    twig(1.3, 0.06, 0.1, 3.0, 0, 0.6, 0.2),
    twig(1.0, 0.05, -0.6, 3.4, 0.1, 0.2, 0.9),
  ]);
  const treeMat = new THREE.MeshStandardMaterial({ color: '#d8cdbd', roughness: 0.9 });
  const TREES = 46;
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, TREES);
  for (let i = 0; i < TREES; i++) {
    const a = -Math.PI * 0.95 + R() * Math.PI * 0.9;
    const d = 35 + R() * 110;
    const x = Math.cos(a) * d * 1.2;
    const z = Math.sin(a) * d - 10;
    const s = 0.7 + R() * 0.9;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6);
    m4.compose(new THREE.Vector3(x, heightAt(x, z) - 0.1, z), q, new THREE.Vector3(s, s * (0.8 + R() * 0.5), s));
    trees.setMatrixAt(i, m4);
  }
  trees.castShadow = true;
  scene.add(trees);


  const cTmp = new THREE.Color();
  function update({ horizon, night, sun, t = 0, dust = 0 }) {
    // Aerial perspective: each layer of hills takes on more of the sky's colour.
    for (const l of layers) {
      cTmp.copy(l.base).multiplyScalar(0.55 + 0.45 * (1 - night)).lerp(sun, 0.12 * (1 - night));
      l.mat.color.copy(cTmp).lerp(horizon, l.haze);
    }
  }

  return { update };
}
