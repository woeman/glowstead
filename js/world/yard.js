// The back yard: one lived-in yard that ties the farm, the cottage and the Galah Roadhouse together.
// A flagstone path with saw-tooth brick edging runs from a stile over the back fence of the paddock,
// under the washing, past a fire pit with a retired couch and a vine-covered pergola with a long
// table made from an old door, through a timber arch and on to the roadhouse's back step.
// Festoon lights strung on poles zig-zag over the path and glow warm at night.
import * as THREE from 'three';
import { rng, canvasTex, contactShadow, bakeGroup } from './util.js';
import { heightAt } from './ground.js';
import { SCENERY } from './quality.js';
import { underpaint, dress, cardsFor } from './phototex.js';

// The path's centre line, from the paddock's back fence to the roadhouse. Also read by ground.js,
// so rocks and spinifex keep off it.
export const YARD_PATH = [
  [1.4, -2.9], [1.0, -5.8], [-0.1, -9.2], [0.2, -12.6], [-0.4, -15.8], [-1.0, -18.6], [-1.2, -21.4],
];

const _up = new THREE.Vector3(0, 1, 0);

export function createYard(scene, T) {
  const R = rng(2718);
  const g = new THREE.Group();
  scene.add(g);
  const small = SCENERY.smallShadows;
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = g, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // A round or square stick from a to b.
  const stick = (a, b, r, mat, parent = g, cast = true, square = false) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const geo = square ? new THREE.BoxGeometry(r * 2, len, r * 2) : new THREE.CylinderGeometry(r * 0.9, r, len, 6);
    const m = add(geo, mat, 0, 0, 0, parent, cast);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(_up, d.normalize());
    return m;
  };
  const place = (x, z, ry = 0) => {
    const p = new THREE.Group();
    p.position.set(x, heightAt(x, z), z);
    p.rotation.y = ry;
    g.add(p);
    return p;
  };

  // ---- Materials ----
  const timber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#b8a48a', roughness: 0.95 });
  const greyTimber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#9a948a', roughness: 0.95 });
  const wire = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.5 });
  const tin = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, color: '#c8b8a0', roughness: 0.55, metalness: 0.6 });
  const stone = new THREE.MeshStandardMaterial({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2, color: '#c49a72', roughness: 0.92, flatShading: true });
  // Small painted things (flowers, leaves, enamelware, charred logs, the lounge's vinyl) all share
  // one material: each piece's UVs point at its own colour on a tiny palette strip.
  const PAL = ['#d0303a', '#f0c83a', '#e890b8', '#5a3a5a', '#5a7a3a', '#40602e', '#e8eef0', '#2a2220', '#b08a48', '#d8a830'];
  const palTex = canvasTex(PAL.length, 1, (c) => PAL.forEach((col, i) => { c.fillStyle = col; c.fillRect(i, 0, 1, 1); }));
  palTex.magFilter = palTex.minFilter = THREE.NearestFilter;
  palTex.generateMipmaps = false;
  const palMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.7, flatShading: true });
  const paint = (geo, i) => {
    const g2 = geo.clone();
    const uv = g2.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.5) / PAL.length, 0.5);
    return g2;
  };
  const RED = 0, YELLOW = 1, PINK = 2, GRAPE = 3, LEAF = 4, LEAF_DARK = 5, ENAMEL = 6, CHAR = 7, VINYL = 8;
  // A mesh in one of the palette colours.
  const dab = (geo, i, x, y, z, parent, cast) => add(paint(geo, i), palMat, x, y, z, parent, cast);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#e8d8b0', emissive: '#ffb45a', emissiveIntensity: 0.05, roughness: 0.2, metalness: 0.1 });
  const emberMat = new THREE.MeshStandardMaterial({ color: '#5a4c46', emissive: '#ff5a1a', emissiveIntensity: 0.1, roughness: 1 });
  // Photo materials (each swaps in its picture once it loads; until then they look much the same).
  dress(stone, 'river-rocks', { repeat: [0.6, 0.6], tint: '#e8dccc', bumpScale: 1.5 });
  const vinylMat = new THREE.MeshStandardMaterial({ color: '#b04a3a', roughness: 0.55 });
  dress(vinylMat, 'vinyl', { tint: '#f0dcd0', bumpScale: 1, roughness: 0.5 });
  const vineMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.7, flatShading: true });
  const grapeMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.4, flatShading: true });
  const vineCard = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide });
  const grapeCard = new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide });
  cardsFor(vineCard, 'grape-leaf', [vineMat], { tint: '#d8e0c8' });
  cardsFor(grapeCard, 'grapes', [grapeMat]);
  const leafCardGeo = new THREE.PlaneGeometry(0.26, 0.26);
  const bunchCardGeo = new THREE.PlaneGeometry(0.16, 0.2);
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#f8e8c0', emissive: '#ffb050', emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.85 });

  // ---- The path: flagstones set in pale gravel ----
  const pathTex = canvasTex(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const edge = c.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(170,120,90,0)');
    edge.addColorStop(0.1, 'rgba(196,160,124,0.95)');
    edge.addColorStop(0.9, 'rgba(196,160,124,0.95)');
    edge.addColorStop(1, 'rgba(170,120,90,0)');
    c.fillStyle = edge;
    c.fillRect(0, 0, w, h);
    // Gravel.
    for (let i = 0; i < 2600; i++) {
      const v = 120 + R() * 90;
      c.fillStyle = `rgba(${v + 20},${v - 5},${v - 30},${0.35 + R() * 0.4})`;
      c.fillRect(w * (0.1 + R() * 0.8), R() * h, 1 + R() * 3, 1 + R() * 2.5);
    }
    // Irregular sandstone flags, two or three across, with dark joints and worn centres.
    let y = 4;
    while (y < h - 20) {
      const rowH = 56 + R() * 40;
      let x = w * 0.13;
      while (x < w * 0.85) {
        const fw = 50 + R() * 60;
        const x1 = Math.min(w * 0.87, x + fw);
        const pts = [[x + R() * 6, y + R() * 6], [x1 - R() * 6, y + R() * 8], [x1 - R() * 4, y + rowH - R() * 8], [x + R() * 8, y + rowH - R() * 6]];
        c.beginPath();
        pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py)));
        c.closePath();
        const tone = R();
        c.fillStyle = tone < 0.33 ? '#b88c66' : tone < 0.66 ? '#a87e5c' : '#c49a72';
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(80,48,30,0.55)';
        c.stroke();
        // Wear and lichen.
        const cx = (x + x1) / 2;
        const cy = y + rowH / 2;
        const gr = c.createRadialGradient(cx, cy, 2, cx, cy, fw * 0.6);
        gr.addColorStop(0, 'rgba(240,210,170,0.22)');
        gr.addColorStop(1, 'rgba(255,240,215,0)');
        c.fillStyle = gr;
        c.fill();
        for (let k = 0; k < 4; k++) {
          c.fillStyle = R() < 0.5 ? 'rgba(150,150,90,0.35)' : 'rgba(110,80,60,0.3)';
          c.beginPath();
          c.arc(x + R() * fw, y + R() * rowH, 1 + R() * 4, 0, Math.PI * 2);
          c.fill();
        }
        x = x1 + 3 + R() * 6;
      }
      y += rowH + 3 + R() * 5;
    }
    // Red sand blown across in drifts.
    for (let i = 0; i < 12; i++) {
      const yy = R() * h;
      const gr = c.createLinearGradient(0, yy - 30, 0, yy + 30);
      gr.addColorStop(0, 'rgba(190,110,70,0)');
      gr.addColorStop(0.5, 'rgba(186,104,66,0.6)');
      gr.addColorStop(1, 'rgba(190,110,70,0)');
      c.fillStyle = gr;
      c.fillRect(R() < 0.5 ? 0 : w * 0.4, yy - 30, w * 0.6, 60);
    }
  });
  pathTex.wrapT = THREE.RepeatWrapping;
  // The photo of real flagstones takes over when it loads, faded out at the edges into the dirt.
  underpaint(pathTex, 'flagstones', (c, img, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += w) c.drawImage(img, 0, y, w, w);
    // Warmed and dulled with red dust, so it sits in the dirt instead of glaring.
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#c4a088';
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    const e = c.createLinearGradient(0, 0, w, 0);
    e.addColorStop(0, 'rgba(0,0,0,0)');
    e.addColorStop(0.1, 'rgba(0,0,0,1)');
    e.addColorStop(0.9, 'rgba(0,0,0,1)');
    e.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = e;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  });
  const curve = new THREE.CatmullRomCurve3(YARD_PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const len = curve.getLength();
  const N = 90;
  const HW = 0.72;
  const pp = [];
  const puv = [];
  const pi = [];
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    for (const s of [-1, 1]) {
      const x = pt.x - tan.z * HW * s;
      const z = pt.z + tan.x * HW * s;
      pp.push(x, heightAt(x, z) + 0.05, z);
      puv.push(s < 0 ? 0 : 1, (t * len) / 2.2);
    }
    if (i < N) {
      const k = i * 2;
      pi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(puv, 2));
  pathGeo.setIndex(pi);
  pathGeo.computeVertexNormals();
  const path = new THREE.Mesh(pathGeo, new THREE.MeshStandardMaterial({ map: pathTex, transparent: true, side: THREE.DoubleSide, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  path.receiveShadow = true;
  path.renderOrder = 1;
  path.userData.keep = true;
  scene.add(path);

  // Edging: a line of rough sandstone rocks and the odd old brick, picked up round the place.
  const edgeGeo = new THREE.DodecahedronGeometry(0.1, 0);
  const edgeMat = new THREE.MeshStandardMaterial({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2, color: '#c8a07a', roughness: 0.92, flatShading: true });
  const step = 0.3;
  const count = Math.floor(len / step) * 2 + 2;
  const edging = new THREE.InstancedMesh(edgeGeo, edgeMat, count);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  let bi = 0;
  for (let k = 0; k < count / 2; k++) {
    const t = (k * step + 0.15) / len;
    if (t > 1) break;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    for (const s of [-1, 1]) {
      if (R() < 0.12) continue;
      const off = HW + 0.02 + (R() - 0.5) * 0.06;
      const x = pt.x - tan.z * off * s;
      const z = pt.z + tan.x * off * s;
      const brick = R() < 0.2;
      const k2 = 0.8 + R() * 0.6;
      sc.set(brick ? 1.1 : k2 * 1.2, brick ? 0.45 : k2 * 0.6, brick ? 0.55 : k2);
      q.setFromEuler(e3.set((R() - 0.5) * 0.4, Math.atan2(tan.x, tan.z) + (R() - 0.5) * 0.6, (R() - 0.5) * 0.4));
      m4.compose(new THREE.Vector3(x, heightAt(x, z) + 0.02, z), q, sc);
      edging.setMatrixAt(bi, m4);
      edging.setColorAt(bi, brick ? col.set('#a8583e').offsetHSL(0, 0, (R() - 0.5) * 0.1) : col.set('#c8a07a').offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.15, (R() - 0.5) * 0.2));
      bi++;
    }
  }
  edging.count = bi;
  edging.castShadow = small;
  edging.receiveShadow = true;
  scene.add(edging);

  // A low stile where the path meets the paddock's back fence.
  {
    const s = place(1.4, -2.55, 0.12);
    for (const x of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.09, 1.0, 0.09), greyTimber, x, 0.5, 0, s);
    add(new THREE.BoxGeometry(1.1, 0.06, 0.3), timber, 0, 0.3, -0.35, s);
    add(new THREE.BoxGeometry(1.1, 0.06, 0.3), timber, 0, 0.3, 0.35, s);
    add(new THREE.BoxGeometry(1.0, 0.06, 0.22), timber, 0, 0.62, 0, s);
    for (const z of [-0.35, 0.35]) for (const x of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.06, 0.3, 0.06), greyTimber, x, 0.15, z, s);
  }

  // ---- Festoon lights on poles, zig-zagging across the path ----
  const poles = [];
  [0.04, 0.24, 0.45, 0.66, 0.86, 0.99].forEach((t, k) => {
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    const s = k % 2 ? 1 : -1;
    const x = pt.x - tan.z * 1.35 * s;
    const z = pt.z + tan.x * 1.35 * s;
    const y = heightAt(x, z);
    const top = new THREE.Vector3(x, y + 2.75, z);
    stick(new THREE.Vector3(x, y - 0.1, z), top.clone().add(new THREE.Vector3(0, 0.1, 0)), 0.055, greyTimber);
    // A little crossbar and an insulator at the top.
    stick(top.clone().add(new THREE.Vector3(-0.12, 0, 0)), top.clone().add(new THREE.Vector3(0.12, 0, 0)), 0.02, wire, g, false);
    poles.push(top);
    contactShadow(scene, x, z, 0.25, 0.25, 0.35);
  });
  const bulbGeo = new THREE.SphereGeometry(0.032, 6, 4);
  bulbGeo.scale(1, 1.3, 1);
  const pools = [];
  for (let k = 0; k < poles.length - 1; k++) {
    const a = poles[k];
    const b = poles[k + 1];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.55;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    add(new THREE.TubeGeometry(c, 14, 0.007, 3), wire, 0, 0, 0, g, false);
    const n = Math.round(a.distanceTo(b) / 0.5);
    for (let i = 1; i < n; i++) {
      const p = c.getPoint(i / n);
      add(bulbGeo, bulbMat, p.x, p.y - 0.07, p.z, g, false);
    }
    pools.push(c.getPoint(0.5));
  }
  // Warm pools of light on the ground under each string at night (a cheap glow, no extra lights).
  const poolMat = new THREE.MeshBasicMaterial({ map: T.glow, color: '#ffb060', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const poolGeos = [];
  for (const p of pools) {
    const pg = new THREE.PlaneGeometry(3.4, 3.4);
    pg.rotateX(-Math.PI / 2);
    pg.translate(p.x, heightAt(p.x, p.z) + 0.06, p.z);
    poolGeos.push(pg);
  }
  const poolMesh = new THREE.Mesh(poolGeos.reduce((acc, x) => (acc ? mergeTwo(acc, x) : x), null), poolMat);
  poolMesh.renderOrder = 2;
  poolMesh.userData.keep = true;
  scene.add(poolMesh);

  // ---- The fire pit, with a retired lounge and two stumps ----
  {
    const f = place(-3.0, -12.6, 0.3);
    const rockGeo = new THREE.DodecahedronGeometry(0.17, 0);
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2;
      const r = add(rockGeo, stone, Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, f, small);
      r.scale.set(1 + R() * 0.4, 0.7 + R() * 0.3, 0.9 + R() * 0.3);
      r.rotation.set(R() * 3, R() * 3, R() * 3);
    }
    const ember = add(new THREE.CircleGeometry(0.4, 12), emberMat, 0, 0.05, 0, f, false);
    ember.rotation.x = -Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const lg = stick(new THREE.Vector3(Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45), new THREE.Vector3(-Math.cos(a) * 0.05, 0.3, -Math.sin(a) * 0.05), 0.055, palMat, f);
      lg.geometry = paint(lg.geometry, CHAR);
    }
    // A camp oven sitting on the stones.
    dab(new THREE.CylinderGeometry(0.17, 0.15, 0.17, 10), CHAR, 0.62, 0.26, 0.05, f);
    dab(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 10), CHAR, 0.62, 0.36, 0.05, f);
    // Two stumps for sitting on.
    for (const [x, z, h] of [[1.25, -0.6, 0.42], [-1.1, -0.85, 0.36]]) {
      add(new THREE.CylinderGeometry(0.22, 0.25, h, 9), timber, x, h / 2, z, f);
    }
    contactShadow(f, 0, 0, 0.95, 0.95, 0.5);
    contactShadow(f, 1.25, -0.6, 0.3, 0.3, 0.4);
    contactShadow(f, -1.1, -0.85, 0.3, 0.3, 0.4);

    // An old vinyl lounge, sun-faded red, dragged out years ago and never taken back in.
    const lounge = new THREE.Group();
    lounge.position.set(-0.2, 0, 1.55);
    lounge.rotation.y = Math.PI + 0.1;
    f.add(lounge);
        add(new THREE.BoxGeometry(1.75, 0.28, 0.78), vinylMat, 0, 0.3, 0, lounge);
    for (const x of [-0.42, 0.42]) {
      const cu = add(new THREE.BoxGeometry(0.82, 0.14, 0.66), vinylMat, x, 0.51, 0.04, lounge);
      cu.rotation.z = (x < 0 ? 1 : -1) * 0.02;
    }
    const back = add(new THREE.BoxGeometry(1.75, 0.55, 0.18), vinylMat, 0, 0.66, -0.32, lounge);
    back.rotation.x = -0.14;
    for (const x of [-0.94, 0.94]) add(new THREE.BoxGeometry(0.16, 0.5, 0.78), vinylMat, x, 0.45, 0, lounge);
    for (const x of [-0.8, 0.8]) for (const z of [-0.3, 0.3]) add(new THREE.CylinderGeometry(0.03, 0.02, 0.16, 5), wire, x, 0.08, z, lounge, false);
    contactShadow(lounge, 0, 0, 1.0, 0.5, 0.55);
  }

  // ---- The pergola: rough posts, a shade cloth gone ragged, a grapevine, and a long table ----
  {
    const p = place(2.85, -16.6, -0.18);
    const W = 3.2;
    const D = 2.4;
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) {
      stick(new THREE.Vector3(x, -0.1, z), new THREE.Vector3(x + (R() - 0.5) * 0.04, 2.45, z), 0.06, greyTimber, p);
    }
    for (const z of [-D / 2, D / 2]) add(new THREE.BoxGeometry(W + 0.5, 0.14, 0.08), timber, 0, 2.45, z, p);
    for (let k = 0; k < 7; k++) add(new THREE.BoxGeometry(0.06, 0.08, D + 0.4), timber, -W / 2 + (k / 6) * W, 2.56, 0, p);
    const clothTex = canvasTex(256, 192, (c, w, h) => {
      c.fillStyle = '#4e6a58';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(30,40,34,0.6)';
      for (let x = 0; x < w; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y < h; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      // Sun-bleached patches and ragged holes.
      for (let i = 0; i < 6; i++) {
        c.fillStyle = 'rgba(200,210,180,0.25)';
        c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 40, 10 + R() * 20, R() * 3, 0, Math.PI * 2); c.fill();
      }
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        const x = R() * w;
        const y = R() * h;
        c.moveTo(x, y);
        for (let k = 0; k < 6; k++) c.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 30);
        c.fill();
      }
      c.fillRect(w * 0.7, 0, w * 0.3, h * 0.25);
      c.globalCompositeOperation = 'source-over';
    });
    // Will's shade-cloth photo replaces the painted weave, keeping the ragged holes.
    underpaint(clothTex, 'shade-cloth', (c, img, w, h) => {
      c.save();
      c.globalCompositeOperation = 'source-atop';
      for (let x = 0; x < w; x += 128) for (let y = 0; y < h; y += 128) c.drawImage(img, x, y, 128, 128);
      c.restore();
    });
    const cloth = add(new THREE.PlaneGeometry(W + 0.2, D + 0.2, 6, 4), new THREE.MeshStandardMaterial({ map: clothTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }), 0, 2.62, 0, p);
    cloth.rotation.x = -Math.PI / 2;
    const cp = cloth.geometry.attributes.position;
    for (let i = 0; i < cp.count; i++) cp.setZ(i, -Math.abs(Math.sin(cp.getX(i) * 1.2)) * 0.07);
    cloth.geometry.computeVertexNormals();
    // The grapevine: up two posts and along the front beam and rafters, in small leafy clusters.
    const cluster = new THREE.IcosahedronGeometry(0.13, 1);
    const vineAt = (x, y, z, k) => {
      const cm = add(paint(cluster, k % 3 ? LEAF : LEAF_DARK), vineMat, x, y, z, p, small);
      cm.scale.set(0.8 + R() * 0.9, 0.5 + R() * 0.4, 0.7 + R() * 0.7);
      cm.rotation.set(R() * 3, R() * 3, R() * 3);
      // Photo leaves, three to a cluster, turned every which way.
      for (let j = 0; j < 3; j++) {
        const lc = add(leafCardGeo, vineCard, x + (R() - 0.5) * 0.18, y + (R() - 0.5) * 0.1, z + (R() - 0.5) * 0.18, p, false);
        lc.rotation.set(-0.9 + R() * 1.8, R() * 6.3, R() * 1.2 - 0.6);
        lc.scale.setScalar(0.8 + R() * 0.5);
      }
    };
    for (let k = 0; k < 26; k++) vineAt(-W / 2 + R() * W, 2.5 + (R() - 0.4) * 0.22, D / 2 + (R() - 0.5) * 0.35, k);
    for (let k = 0; k < 10; k++) vineAt(-W / 2 + R() * W * 0.5, 2.62, D / 2 - R() * D * 0.7, k);
    for (const x of [-W / 2, W / 2]) for (let k = 0; k < 7; k++) vineAt(x + (R() - 0.5) * 0.12, 0.25 + k * 0.32, D / 2 + 0.05, k);
    // Bunches of grapes hanging under the front beam.
    for (let k = 0; k < 6; k++) {
      const gx = -W / 2 + 0.3 + R() * (W - 0.6), gz = D / 2 + (R() - 0.5) * 0.2;
      const gb = add(paint(new THREE.ConeGeometry(0.06, 0.16, 6), GRAPE), grapeMat, gx, 2.3, gz, p, false);
      gb.rotation.x = Math.PI;
      for (const ry of [0, Math.PI / 2]) add(bunchCardGeo, grapeCard, gx, 2.31, gz, p, false).rotation.y = ry + R() * 0.4;
    }
    // The table: an old panelled door, flaking teal paint, on two trestles.
    const doorTex = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = '#5a9a8e';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#3e7066';
      c.lineWidth = 5;
      for (const [x0, x1] of [[10, 118], [138, 246]]) for (const [y0, y1] of [[12, 58], [70, 116]]) c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      for (let i = 0; i < 70; i++) {
        c.fillStyle = R() < 0.6 ? 'rgba(150,120,90,0.85)' : 'rgba(230,226,210,0.5)';
        c.beginPath(); c.ellipse(R() * w, R() * h, 2 + R() * 9, 1 + R() * 4, R() * 3, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#c8a040';
      c.beginPath(); c.arc(w * 0.94, h * 0.5, 5, 0, Math.PI * 2); c.fill();
      // Rings from years of mugs.
      c.strokeStyle = 'rgba(60,40,30,0.3)';
      c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(R() * w, R() * h, 7, 0, Math.PI * 2); c.stroke(); }
    });
    const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.8 });
    underpaint(doorTex, 'painted', (c, img, w, h) => c.drawImage(img, 0, 0, w, h));
    add(new THREE.BoxGeometry(2.05, 0.05, 0.86), doorMat, 0, 0.76, 0, p);
    for (const x of [-0.75, 0.75]) {
      for (const z of [-0.33, 0.33]) stick(new THREE.Vector3(x - 0.1, 0, z), new THREE.Vector3(x + 0.1, 0.74, z * 0.85), 0.03, greyTimber, p, small, true);
      add(new THREE.BoxGeometry(0.06, 0.06, 0.7), greyTimber, x, 0.6, 0, p, small);
    }
    for (const z of [-0.78, 0.78]) {
      add(new THREE.BoxGeometry(1.9, 0.05, 0.26), timber, 0, 0.44, z, p);
      for (const x of [-0.8, 0.8]) add(new THREE.BoxGeometry(0.05, 0.42, 0.2), greyTimber, x, 0.21, z, p, small);
    }
    // On the table: an enamel teapot, mugs, a jar of paper daisies and a kero lantern.
    const pot = dab(new THREE.SphereGeometry(0.11, 10, 8), ENAMEL, -0.4, 0.88, 0.05, p, small);
    pot.scale.set(1, 0.85, 1);
    const spout = stick(new THREE.Vector3(-0.31, 0.86, 0.05), new THREE.Vector3(-0.2, 0.95, 0.05), 0.015, palMat, p, false);
    spout.geometry = paint(spout.geometry, ENAMEL);
    dab(new THREE.TorusGeometry(0.06, 0.012, 4, 10, Math.PI), ENAMEL, -0.5, 0.93, 0.05, p, false).rotation.z = Math.PI / 2;
    for (const [x, z] of [[-0.1, 0.25], [0.25, -0.2], [0.55, 0.22], [-0.7, -0.22]]) dab(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 8), ENAMEL, x, 0.83, z, p, false);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), lanternMat, 0.2, 0.85, 0.05, p, false);
    for (let k = 0; k < 7; k++) dab(new THREE.SphereGeometry(0.03, 5, 4), k % 2 ? YELLOW : PINK, 0.2 + (R() - 0.5) * 0.12, 0.95 + R() * 0.06, 0.05 + (R() - 0.5) * 0.12, p, false);
    // The lantern.
    add(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 8), wire, 0.85, 0.8, -0.05, p, false);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), lanternMat, 0.85, 0.88, -0.05, p, false);
    add(new THREE.ConeGeometry(0.07, 0.07, 8), wire, 0.85, 0.98, -0.05, p, false);
    contactShadow(p, 0, 0, 1.9, 1.5, 0.45);
  }

  // ---- Garden pots: geraniums in old kero tins, everlasting daisies along the edges ----
  const tinGeo = new THREE.BoxGeometry(0.24, 0.3, 0.24);
  const bush = new THREE.IcosahedronGeometry(0.17, 0);
  const bloom = new THREE.SphereGeometry(0.045, 5, 4);
  function geranium(x, z) {
    const p = place(x, z, R() * 3);
    add(tinGeo, tin, 0, 0.15, 0, p, small);
    const b = dab(bush, LEAF, 0, 0.38, 0, p, small);
    b.scale.set(1.2, 0.8, 1.2);
    for (let k = 0; k < 6; k++) {
      const a = R() * Math.PI * 2;
      dab(bloom, RED, Math.cos(a) * 0.14, 0.42 + R() * 0.12, Math.sin(a) * 0.14, p, false);
    }
    contactShadow(p, 0, 0, 0.22, 0.22, 0.4);
  }
  function daisies(x, z, colMat) {
    const p = place(x, z, R() * 3);
    for (let k = 0; k < 3; k++) {
      const b = dab(bush, LEAF_DARK, (R() - 0.5) * 0.3, 0.06, (R() - 0.5) * 0.3, p, false);
      b.scale.set(0.9, 0.5, 0.9);
    }
    for (let k = 0; k < 9; k++) dab(bloom, colMat, (R() - 0.5) * 0.45, 0.14 + R() * 0.08, (R() - 0.5) * 0.45, p, false);
  }
  const side = (t, off) => {
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);
    return [pt.x - tan.z * off, pt.z + tan.x * off];
  };
  for (const [t, off] of [[0.02, 1.0], [0.03, -1.0], [0.55, 1.05], [0.93, -1.05], [0.95, 1.05]]) geranium(...side(t, off));
  for (const [t, off, m] of [[0.12, 1.1, YELLOW], [0.18, -1.15, PINK], [0.33, 1.1, YELLOW], [0.4, -1.2, YELLOW], [0.62, -1.15, PINK], [0.75, 1.1, YELLOW], [0.8, -1.15, YELLOW]]) daisies(...side(t, off), m);

  // ---- A timber arch at the roadhouse end, with a sign hung on chains ----
  {
    curve.getPointAt(0.93, pt);
    curve.getTangentAt(0.93, tan);
    const a = place(pt.x, pt.z, Math.atan2(tan.x, tan.z));
    for (const x of [-1.0, 1.0]) add(new THREE.BoxGeometry(0.12, 2.6, 0.12), greyTimber, x, 1.25, 0, a);
    add(new THREE.BoxGeometry(2.5, 0.14, 0.16), timber, 0, 2.6, 0, a);
    for (const x of [-0.9, 0.9]) {
      const br = add(new THREE.BoxGeometry(0.07, 0.5, 0.07), timber, x * 0.86, 2.4, 0, a);
      br.rotation.z = x > 0 ? 0.8 : -0.8;
    }
    const signTex = canvasTex(512, 160, (c, w, h) => {
      c.fillStyle = '#d8c8a8';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(120,90,60,${0.1 + R() * 0.2})`; c.fillRect(0, R() * h, w, 1 + R() * 2); }
      c.fillStyle = '#9a2a24';
      c.font = '700 54px "Stencil", "Black Ops One", "Arial Black", sans-serif';
      c.textAlign = 'center';
      c.fillText('THE GALAH', w / 2, 62);
      c.fillStyle = '#2a2420';
      c.font = '600 28px "Arial Narrow", Arial, sans-serif';
      c.fillText('SHORTCUT  ·  PIES THIS WAY', w / 2, 102);
      c.font = 'italic 22px Georgia, serif';
      c.fillText('Beware of the kelpie. She will lick you.', w / 2, 138);
    });
    const plank = add(new THREE.BoxGeometry(1.5, 0.46, 0.04), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 }), 0, 1.98, 0, a);
    plank.rotation.y = Math.PI;
    for (const x of [-0.6, 0.6]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 3), wire, x, 2.36, 0, a, false);
    contactShadow(a, -1, 0, 0.2, 0.2, 0.4);
    contactShadow(a, 1, 0, 0.2, 0.2, 0.4);
  }

  // ---- A finger post where the path bends, for anyone who's forgotten where everything is ----
  {
    const [x, z] = side(0.36, -1.3);
    const s = place(x, z, 0.2);
    add(new THREE.BoxGeometry(0.09, 2.1, 0.09), greyTimber, 0, 1.05, 0, s);
    const fingers = [
      ['THE GALAH  20 m', '#e8dcc0', '#8a2a20', -0.45, 1.85],
      ['HOME  YOU\'RE IN IT', '#c8d8c8', '#24402c', 2.6, 1.55],
      ['THE COAST  1,400 km (ISH)', '#e8d8b0', '#2a2420', 1.1, 1.25],
    ];
    // All three arms, both faces, painted on one sheet: row 2k is the front, 2k+1 the back
    // (arrow flipped so it reads the right way round from behind).
    const rows = fingers.length * 2;
    const sheet = canvasTex(256, 48 * rows, (c, w) => {
      fingers.forEach(([txt, bg, fg], k) => {
        for (const flip of [false, true]) {
          const y0 = (k * 2 + (flip ? 1 : 0)) * 48;
          const h = 48;
          c.fillStyle = bg;
          c.beginPath();
          if (flip) { c.moveTo(w, y0); c.lineTo(24, y0); c.lineTo(0, y0 + h / 2); c.lineTo(24, y0 + h); c.lineTo(w, y0 + h); } else { c.moveTo(0, y0); c.lineTo(w - 24, y0); c.lineTo(w, y0 + h / 2); c.lineTo(w - 24, y0 + h); c.lineTo(0, y0 + h); }
          c.fill();
          for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(90,60,40,${R() * 0.25})`; c.fillRect(R() * w, y0 + R() * h, 3 + R() * 10, 1 + R() * 3); }
          c.fillStyle = fg;
          c.font = '700 24px "Arial Narrow", Arial, sans-serif';
          c.textBaseline = 'middle';
          c.fillText(txt, flip ? 34 : 10, y0 + h / 2 + 1, w - 44);
        }
      });
    });
    const sheetMat = new THREE.MeshStandardMaterial({ map: sheet, alphaTest: 0.5, roughness: 0.9 });
    const rowGeo = (row) => {
      const geo = new THREE.PlaneGeometry(0.85, 0.16);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / rows);
      return geo;
    };
    fingers.forEach(([, , , ry, y], k) => {
      const arm = new THREE.Group();
      arm.position.y = y;
      arm.rotation.y = ry;
      s.add(arm);
      add(rowGeo(k * 2), sheetMat, 0.47, 0, 0.012, arm, small);
      add(rowGeo(k * 2 + 1), sheetMat, 0.47, 0, -0.012, arm, false).rotation.y = Math.PI;
    });
    contactShadow(s, 0, 0, 0.2, 0.2, 0.4);
  }

  bakeGroup(g);

  let flick = 0;
  function update(t, { night }) {
    const n = Math.max(0, night - 0.15);
    bulbMat.emissiveIntensity = 0.05 + n * 3.4;
    poolMat.opacity = n * 0.32;
    flick = 0.75 + Math.sin(t * 7.3) * 0.12 + Math.sin(t * 13.7 + 1) * 0.08 + Math.sin(t * 2.1) * 0.05;
    emberMat.emissiveIntensity = (0.08 + n * 2.2) * flick;
    lanternMat.emissiveIntensity = n * 2.4 * (0.92 + flick * 0.1);
  }
  return { update };
}

// Join two plain geometries (both non-indexed position/normal/uv) without pulling in the utils.
function mergeTwo(a, b) {
  const A = a.index ? a.toNonIndexed() : a;
  const B = b.index ? b.toNonIndexed() : b;
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const x = A.attributes[k];
    const y = B.attributes[k];
    const arr = new Float32Array(x.array.length + y.array.length);
    arr.set(x.array, 0);
    arr.set(y.array, x.array.length);
    out.setAttribute(k, new THREE.BufferAttribute(arr, x.itemSize));
  }
  return out;
}
