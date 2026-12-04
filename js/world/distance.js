// Depth: everything past the farm. Layered ranges that fade into the haze like a painting,
// a far plain, a dirt road with telegraph poles running off to the horizon, and scattered dead trees.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, canvasTex } from './util.js';
import { heightAt } from './ground.js';
import { underpaint, weatherOver, dress } from './phototex.js';

// The road's path: from behind the farm, past the billboard, off to the horizon.
export const ROAD = [
  [-4.5, -4.5], [-7.5, -10], [-9, -16], [-12, -28], [-18, -45], [-22, -62], [-24, -85], [-30, -110], [-38, -140], [-44, -160],
];

export function createDistance(scene, T) {
  const R = rng(9001);

  // ---- Ranges: three rings of hills, each further and paler, like layers of painted card ----
  const layers = [];
  const LAYERS = [
    { r: 240, h: 9, flat: 0.6, base: '#7a4232', haze: 0.42, seed: 1 },
    { r: 360, h: 16, flat: 0.5, base: '#6e4440', haze: 0.62, seed: 7 },
    { r: 520, h: 30, flat: 0.35, base: '#6a5060', haze: 0.8, seed: 13 },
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


  // ---- The old power station's cooling tower, far off and overgrown (after Will's photos) ----
  // Vines pour down from a crown of golden crops on the rim; at night the arches round its foot
  // glow where a settlement has moved in. Steam still drifts from the top on a still day.
  const TW = { x: -150, z: -290, h: 44 };
  const towerTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#9a9286';
    g.fillRect(0, 0, w, h);
    // Panels of poured concrete, darker rain streaks running down.
    for (let y = 0; y < h; y += 28) { g.fillStyle = `rgba(60,50,40,${0.05 + Math.random() * 0.06})`; g.fillRect(0, y, w, 2); }
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h * 0.6;
      const len = 40 + Math.random() * 260;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, 'rgba(50,40,32,0.35)');
      gr.addColorStop(1, 'rgba(50,40,32,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 1 + Math.random() * 5, len);
    }
    // Vines spilling over the rim in long ragged curtains.
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w;
      const len = 40 + Math.pow(Math.random(), 1.6) * 300;
      const wd = 6 + Math.random() * 26;
      for (let k = 0; k < len; k += 4) {
        const f = k / len;
        g.fillStyle = `rgba(${60 + Math.random() * 40},${100 + Math.random() * 50},${40 + Math.random() * 20},${0.85 - f * 0.5})`;
        g.beginPath();
        g.arc(x + Math.sin(k * 0.05 + i) * 4 + (Math.random() - 0.5) * wd, k, 2 + Math.random() * 4 * (1 - f * 0.6), 0, Math.PI * 2);
        g.fill();
      }
    }
    // Golden crop line along the rim.
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${210 + Math.random() * 40},${170 + Math.random() * 40},60,1)`; g.fillRect(x, 0, 2, 6 + Math.random() * 8); }
    // Dark arches round the base.
    g.fillStyle = '#2a2420';
    for (let i = 0; i < 24; i++) {
      const x = (i + 0.5) * (w / 24);
      g.beginPath();
      g.moveTo(x - 14, h);
      g.lineTo(x - 14, h - 34);
      g.quadraticCurveTo(x, h - 58, x + 14, h - 34);
      g.lineTo(x + 14, h);
      g.fill();
    }
  });
  // The glow map: lamp-lit arches, and a few windows dotted up a stair.
  const towerGlow = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      if (Math.random() < 0.25) continue;
      const x = (i + 0.5) * (w / 24);
      const gr = g.createRadialGradient(x, h - 14, 2, x, h - 14, 22);
      gr.addColorStop(0, 'rgba(255,190,110,1)');
      gr.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = gr;
      g.fillRect(x - 24, h - 50, 48, 50);
    }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,200,120,0.9)'; g.fillRect(Math.random() * w, h * 0.3 + Math.random() * h * 0.55, 2, 3); }
  });
  const prof = [];
  for (let i = 0; i <= 24; i++) {
    const f = i / 24;
    const y = f * TW.h;
    const r = 10 * Math.sqrt(1 + Math.pow((y - TW.h * 0.76) / 23, 2));
    prof.push(new THREE.Vector2(r, y));
  }
  const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, emissiveMap: towerGlow, emissive: '#ffb070', emissiveIntensity: 0, roughness: 0.95, side: THREE.DoubleSide });
  // Fog it as if it were a little nearer than it is, so its stains and vines still show on a clear
  // day, but a dust storm still swallows it.
  towerMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'float fogF = smoothstep(fogNear, fogFar, vFogDepth * 0.6); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogF);');
  };
  const tower = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), towerMat);
  tower.position.set(TW.x, heightAt(TW.x, TW.z) - 1, TW.z);
  scene.add(tower);
  // The crown of crops on the rim.
  const crown = new THREE.Mesh(new THREE.TorusGeometry(prof[24].x - 0.4, 1.1, 6, 48), new THREE.MeshStandardMaterial({ color: '#c8a040', roughness: 0.9, emissive: '#5a4010', emissiveIntensity: 0.15 }));
  crown.rotation.x = Math.PI / 2;
  crown.position.set(TW.x, tower.position.y + TW.h + 0.4, TW.z);
  crown.scale.set(1, 1, 0.6);
  scene.add(crown);
  // A slow plume of steam from the top.
  const steamMat = new THREE.SpriteMaterial({ map: T.cloud, color: '#f4ece4', transparent: true, opacity: 0.35, depthWrite: false });
  const plume = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(steamMat.clone());
    sp.scale.set(15 + i * 5, 8 + i * 2.5, 1);
    scene.add(sp);
    plume.push(sp);
  }

  const cTmp = new THREE.Color();
  function update({ horizon, night, sun, t = 0, dust = 0 }) {
    towerMat.emissiveIntensity = night * 1.6;
    for (let i = 0; i < plume.length; i++) {
      const k = ((t * 0.01 + i / plume.length) % 1);
      plume[i].position.set(TW.x + k * 18, tower.position.y + TW.h + 3 + k * 16, TW.z + k * 4);
      plume[i].material.opacity = Math.sin(k * Math.PI) * (0.4 - night * 0.25) * (1 - dust * 0.7);
    }
    // Aerial perspective: each layer of hills takes on more of the sky's colour.
    for (const l of layers) {
      cTmp.copy(l.base).multiplyScalar(0.55 + 0.45 * (1 - night)).lerp(sun, 0.12 * (1 - night));
      l.mat.color.copy(cTmp).lerp(horizon, l.haze);
    }
  }

  return { update };
}
