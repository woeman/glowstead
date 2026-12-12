// The pond, where the windmill used to stand: a shallow bowl of still water by the rainwater tank,
// ringed with reeds and rushes, lilies on the water, river stones and wildflowers along the bank,
// and a pair of wood ducks who have decided this is home. The water mirrors the sky and ripples
// a little in the wind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from './util.js';
import { heightAt, groundAt, pondAt, POND } from './ground.js';
import { createDinghy } from './dinghy.js';

// P is which pond (POND by the house, BACK_POND out the back); the big one gets a dinghy.
export function createPond(scene, T, P = POND, { seed = 4242, dinghy = false } = {}) {
  const R = rng(seed);
  // How much bigger than the house pond: more reeds and flowers round a longer bank.
  const grow = (P.rx + P.rz) / (POND.rx + POND.rz);
  const g = new THREE.Group();
  scene.add(g);
  const waterY = groundAt(P.x, P.z) - 0.14;

  // ---- The water: a glossy surface that mirrors the sky, with soft ripples drifting across ----
  const ripples = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = 'rgb(128,128,255)';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = R() * w;
      const y = R() * h;
      const r = 4 + R() * 14;
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      const dx = (R() - 0.5) * 60;
      const dy = (R() - 0.5) * 60;
      gr.addColorStop(0, `rgba(${128 + dx},${128 + dy},255,0.35)`);
      gr.addColorStop(1, 'rgba(128,128,255,0)');
      c.fillStyle = gr;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { srgb: false });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.repeat.set(3 * grow, 2.2 * grow);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#2f5a62', roughness: 0.06, metalness: 0.15, envMapIntensity: 1.25,
    normalMap: ripples, normalScale: new THREE.Vector2(0.18, 0.18), transparent: true, opacity: 0.92,
  });
  // Deeper in the middle, clearer and browner at the shallow edge.
  const wGeo = new THREE.CircleGeometry(1, 64);
  wGeo.rotateX(-Math.PI / 2);
  wGeo.scale(P.rx * 1.04, 1, P.rz * 1.04);
  const water = new THREE.Mesh(wGeo, waterMat);
  water.position.set(P.x, waterY, P.z);
  water.receiveShadow = true;
  g.add(water);
  // The pond floor: dark silt, seen through the water near the edge.
  const floor = new THREE.Mesh(wGeo, new THREE.MeshStandardMaterial({ color: '#3a3226', roughness: 1 }));
  floor.position.set(P.x, waterY - 0.25, P.z);
  g.add(floor);

  // A point on the bank: angle a round the pond, e how far out (1 is the water's edge).
  const bank = (a, e) => {
    const x = P.x + Math.cos(a) * P.rx * e;
    const z = P.z + Math.sin(a) * P.rz * e;
    return [x, z, Math.max(heightAt(x, z), waterY - 0.05)];
  };

  // ---- Reeds and rushes: tall thin blades in clumps round most of the edge, some with brown heads ----
  const blade = (h, lean) => {
    const geo = new THREE.ConeGeometry(0.012, h, 3, 1);
    geo.translate(0, h / 2, 0);
    geo.rotateZ(lean);
    return geo;
  };
  const reedParts = [];
  const headParts = [];
  for (let k = 0; k < 9; k++) {
    const h = 0.7 + R() * 0.7;
    const lean = (R() - 0.5) * 0.35;
    const geo = blade(h, lean);
    const a = R() * Math.PI * 2;
    const r = R() * 0.12;
    geo.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    reedParts.push(geo);
    if (k % 3 === 0) {
      const head = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6);
      head.translate(0, h - 0.12, 0);
      head.rotateZ(lean);
      head.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
      headParts.push(head);
    }
  }
  const reedGeo = mergeGeometries(reedParts);
  const headGeo = mergeGeometries(headParts);
  const reedMat = new THREE.MeshStandardMaterial({ color: '#6f8a3c', roughness: 0.8 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.9 });
  const CLUMPS = Math.round(46 * grow);
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, CLUMPS);
  const heads = new THREE.InstancedMesh(headGeo, headMat, CLUMPS);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();
  let n = 0;
  for (let i = 0; i < CLUMPS; i++) {
    const a = (i / CLUMPS) * Math.PI * 2 + (R() - 0.5) * 0.12;
    // Leave the side facing the house and the yard path open, so the water can be seen.
    if (Math.sin(a) > 0.55 && Math.cos(a) > -0.2) continue;
    const [x, z, y] = bank(a, 0.86 + R() * 0.16);
    const sc = 0.7 + R() * 0.6;
    m4.compose(v.set(x, y, z), q.setFromEuler(e3.set(0, R() * 6, 0)), s3.set(sc, sc, sc));
    reeds.setMatrixAt(n, m4);
    heads.setMatrixAt(n, m4);
    reeds.setColorAt(n, col.set('#6f8a3c').offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.12));
    n++;
  }
  reeds.count = heads.count = n;
  reeds.castShadow = true;
  g.add(reeds, heads);

  // ---- Lilies: flat round pads with a notch, a few white flowers ----
  const padGeo = new THREE.CircleGeometry(0.16, 14, 0.25, Math.PI * 2 - 0.5);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: '#4f7a34', roughness: 0.5, side: THREE.DoubleSide });
  const PADS = 34;
  const pads = new THREE.InstancedMesh(padGeo, padMat, PADS);
  const flowerGeo = new THREE.ConeGeometry(0.06, 0.07, 7, 1, true);
  flowerGeo.rotateX(Math.PI);
  flowerGeo.translate(0, 0.04, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#f6eef2', emissive: '#f0d0e0', emissiveIntensity: 0.08, roughness: 0.6, side: THREE.DoubleSide });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 8);
  let fl = 0;
  for (let i = 0; i < PADS; i++) {
    // In two drifts, on the far side of the water.
    const a = (i < PADS / 2 ? -2.2 : -0.6) + (R() - 0.5) * 0.9;
    const d = 0.35 + R() * 0.5;
    const x = P.x + Math.cos(a) * P.rx * d;
    const z = P.z + Math.sin(a) * P.rz * d;
    const sc = 0.7 + R() * 0.7;
    m4.compose(v.set(x, waterY + 0.006, z), q.setFromEuler(e3.set(0, R() * 6, 0)), s3.set(sc, 1, sc));
    pads.setMatrixAt(i, m4);
    pads.setColorAt(i, col.set('#4f7a34').offsetHSL((R() - 0.5) * 0.05, 0, (R() - 0.5) * 0.1));
    if (fl < 8 && R() < 0.3) { flowers.setMatrixAt(fl++, m4); }
  }
  flowers.count = fl;
  g.add(pads, flowers);

  // ---- River stones half in the water, and a wide flat rock to sit on ----
  const stoneGeo = new THREE.IcosahedronGeometry(1, 1);
  stoneGeo.scale(1, 0.55, 1);
  const stoneMat = new THREE.MeshStandardMaterial({ map: T.concrete.map, color: '#c8b8a2', roughness: 0.85 });
  const STONES = 28;
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, STONES);
  for (let i = 0; i < STONES; i++) {
    const big = i === 0;
    const a = big ? 1.2 : R() * Math.PI * 2;
    const [x, z, y] = bank(a, big ? 1.08 : 0.92 + R() * 0.2);
    const sc = big ? 0.55 : 0.08 + R() * 0.2;
    m4.compose(v.set(x, y - sc * 0.15, z), q.setFromEuler(e3.set(R() * 0.3, R() * 6, R() * 0.3)), s3.set(sc * (1 + R() * 0.4), sc, sc));
    stones.setMatrixAt(i, m4);
    stones.setColorAt(i, col.set('#c8b8a2').offsetHSL(0, (R() - 0.5) * 0.1, (R() - 0.5) * 0.15));
  }
  stones.castShadow = true;
  stones.receiveShadow = true;
  g.add(stones);

  // ---- Lush clumps and wildflowers on the bank: the richest soil on the farm ----
  const leafTex = canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `hsl(${88 + R() * 30}, ${40 + R() * 25}%, ${28 + R() * 22}%)`;
      c.lineWidth = 2 + R() * 3;
      c.beginPath();
      const x = w * (0.2 + R() * 0.6);
      c.moveTo(w / 2 + (R() - 0.5) * 10, h);
      c.quadraticCurveTo(x, h * 0.5, w * (0.05 + R() * 0.9), h * (0.05 + R() * 0.5));
      c.stroke();
    }
  });
  const cross = [];
  for (let k = 0; k < 3; k++) {
    const pg = new THREE.PlaneGeometry(0.7, 0.55).translate(0, 0.26, 0);
    pg.rotateY((k / 3) * Math.PI);
    cross.push(pg);
  }
  const lushGeo = mergeGeometries(cross);
  const ln = lushGeo.attributes.normal;
  for (let i = 0; i < ln.count; i++) ln.setXYZ(i, ln.getX(i) * 0.3, 0.95, ln.getZ(i) * 0.3);
  const lushMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
  const LUSH = Math.round(70 * grow);
  const lush = new THREE.InstancedMesh(lushGeo, lushMat, LUSH);
  const bloomGeo = new THREE.IcosahedronGeometry(0.035, 0);
  const bloomMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const BLOOMS = Math.round(160 * grow);
  const blooms = new THREE.InstancedMesh(bloomGeo, bloomMat, BLOOMS);
  const bcols = ['#f4d860', '#f8f2e4', '#e86aa8', '#9a7ae0', '#f49a50'].map((x) => new THREE.Color(x));
  for (let i = 0; i < LUSH; i++) {
    const [x, z, y] = bank(R() * Math.PI * 2, 1.05 + R() * 0.55);
    const sc = 0.8 + R() * 0.8;
    m4.compose(v.set(x, y, z), q.setFromEuler(e3.set(0, R() * 6, 0)), s3.set(sc, sc * (0.8 + R() * 0.5), sc));
    lush.setMatrixAt(i, m4);
  }
  for (let i = 0; i < BLOOMS; i++) {
    const [x, z, y] = bank(R() * Math.PI * 2, 1.05 + R() * 0.9);
    m4.compose(v.set(x, y + 0.12 + R() * 0.2, z), q.identity(), s3.set(1, 0.6, 1));
    blooms.setMatrixAt(i, m4);
    blooms.setColorAt(i, bcols[Math.floor(R() * bcols.length)]);
  }
  lush.receiveShadow = true;
  g.add(lush, blooms);

  // ---- Two wood ducks, paddling slow circles ----
  const duckBody = new THREE.MeshStandardMaterial({ color: '#8a7a68', roughness: 0.8 });
  const duckHead = new THREE.MeshStandardMaterial({ color: '#5a3a26', roughness: 0.7 });
  const duckBill = new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.6 });
  const ducks = [0, 1].map((k) => {
    const d = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), duckBody);
    body.scale.set(1.5, 0.75, 0.9);
    body.position.y = 0.05;
    d.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), duckBody);
    tail.rotation.z = Math.PI / 2 + 0.5;
    tail.position.set(-0.19, 0.09, 0);
    d.add(tail);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), duckHead);
    head.position.set(0.14, 0.19, 0);
    d.add(head);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.03), duckBill);
    bill.position.set(0.2, 0.18, 0);
    d.add(bill);
    d.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    d.scale.setScalar(k ? 0.9 : 1);
    g.add(d);
    return d;
  });

  const boat = dinghy ? createDinghy(g, P, waterY, R) : null;

  function update(t, { wind = 1 } = {}) {
    if (boat) boat.update(t, wind);
    ripples.offset.set((t * 0.012 * wind) % 1, (t * 0.008) % 1);
    waterMat.normalScale.setScalar(0.12 + 0.1 * Math.min(2, wind));
    ducks.forEach((d, k) => {
      const a = t * 0.05 + k * 0.9;
      const x = P.x + Math.cos(a) * P.rx * 0.45;
      const z = P.z + Math.sin(a) * P.rz * 0.45 + k * 0.25;
      d.position.set(x, waterY + Math.sin(t * 1.6 + k) * 0.008, z);
      d.rotation.y = -a - Math.PI / 2 + Math.sin(t * 0.4 + k) * 0.2;
    });
  }

  return { group: g, update, waterY, pondAt };
}
