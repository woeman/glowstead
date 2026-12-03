// The homestead: a high-set outback house with a hipped iron roof, a front gable with a bay window,
// a bullnose verandah wrapping round three sides, iron lace, lattice under the floor and brick chimneys.
import * as THREE from 'three';
import { rng, canvasTex, corrugatedSheet, contactShadow } from './util.js';
import { heightAt } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function uvScale(geo, sx, sy) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geo;
}
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// A curved "bullnose" verandah roof: starts nearly flat at the wall, rolls down over the posts.
// Built with real corrugations. Runs along x, curving out towards +z.
function bullnose(length, depth, drop, pitch = 0.076) {
  const ridges = Math.round(length / pitch);
  const nu = ridges * 4;
  const nv = 12;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= nv; j++) {
    const th = (j / nv) * Math.PI / 2;
    const out = depth * Math.sin(th);
    const y = -drop * (1 - Math.cos(th));
    // Outward normal of the curve, for pushing the corrugations.
    const nz = Math.sin(th) * drop;
    const ny = Math.cos(th) * depth;
    const nl = Math.hypot(nz, ny);
    for (let i = 0; i <= nu; i++) {
      const x = -length / 2 + (i / nu) * length;
      const c = Math.sin((x / pitch) * Math.PI * 2) * 0.018;
      pos.push(x, y + (ny / nl) * c, out + (nz / nl) * c);
      uv.push((i / nu) * length / 2, (j / nv) * 1.2);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + nu + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createHomestead(scene, T, at) {
  const R = rng(808);
  const house = new THREE.Group();
  house.position.set(at.x, heightAt(at.x, at.z), at.z);
  house.rotation.y = at.ry;
  scene.add(house);

  // ---- Textures painted here: iron lace, lattice, brick, corrugation bump ----
  const lace = canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#f2ead8';
    g.fillStyle = '#f2ead8';
    g.lineWidth = 5;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      const cx = w * (k + 0.5) / 4;
      g.beginPath(); g.arc(cx, h * 0.55, 20, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, h * 0.55, 7, 0, Math.PI * 2); g.fill();
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2 + Math.PI / 4;
        g.beginPath(); g.ellipse(cx + Math.cos(a) * 30, h * 0.55 + Math.sin(a) * 30, 10, 5, a, 0, Math.PI * 2); g.stroke();
      }
    }
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 10); g.quadraticCurveTo(x + 8, 24, x + 16, 10); g.stroke(); }
  });
  lace.wrapS = THREE.RepeatWrapping;
  const lattice = canvasTex(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#d8ccb0';
    g.lineWidth = 7;
    for (let k = -w; k < w * 2; k += 32) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + w, w); g.stroke();
      g.beginPath(); g.moveTo(k + w, 0); g.lineTo(k, w); g.stroke();
    }
  });
  lattice.wrapS = lattice.wrapT = THREE.RepeatWrapping;
  const brick = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a8070';
    g.fillRect(0, 0, w, h);
    const bh = 16;
    for (let y = 0, row = 0; y < h; y += bh, row++) {
      for (let x = (row % 2) * -24; x < w; x += 48) {
        const r = 150 + R() * 40;
        g.fillStyle = `rgb(${r},${r * 0.45 + R() * 15},${r * 0.32})`;
        g.fillRect(x + 2, y + 2, 44, bh - 3);
      }
    }
  });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  const balTex = canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#e8dcc0';
    g.fillRect(0, 0, w, 12);
    g.fillRect(0, h - 10, w, 10);
    for (let x = 6; x < w; x += 18) g.fillRect(x, 12, 7, h - 22);
  });
  balTex.wrapS = THREE.RepeatWrapping;

  // ---- Materials ----
  const board = new THREE.MeshStandardMaterial({ map: T.weatherboard.map, bumpMap: T.weatherboard.bump, bumpScale: 2.5, roughness: 0.88, color: '#f4ecdc' });
  const trim = new THREE.MeshStandardMaterial({ color: '#3f7468', roughness: 0.7 });
  const cream = new THREE.MeshStandardMaterial({ color: '#ece2cc', roughness: 0.75 });
  const ironMat = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, roughness: 0.55, metalness: 0.6, side: THREE.DoubleSide });
  const redIron = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, color: '#b8685a', roughness: 0.65, metalness: 0.45, side: THREE.DoubleSide });
  const timber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#c8b8a0', roughness: 0.95 });
  const darkTimber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#7a6450', roughness: 0.95 });
  const brickMat = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 });
  const pots = new THREE.MeshStandardMaterial({ color: '#b0603e', roughness: 0.8 });
  const laceMat = new THREE.MeshStandardMaterial({ map: lace, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
  const latticeMat = new THREE.MeshStandardMaterial({ map: lattice, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const balMat = new THREE.MeshStandardMaterial({ map: balTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#1a1a1e', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.8 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.6, metalness: 0.7 });
  const solarTex = canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#1a2436';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a98a8';
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += h / 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#c0c8cc';
    g.lineWidth = 8;
    g.strokeRect(0, 0, w, h);
  });
  const solarMat = new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.2, metalness: 0.6, envMapIntensity: 1.4 });

  // ---- Dimensions ----
  const W = 8.4;
  const D = 7.0;
  const FLOOR = 1.0;
  const WALL_H = 3.0;
  const TOP = FLOOR + WALL_H;
  const VD = 2.4; // verandah depth
  const pitch = 0.6;
  const over = 0.35;
  contactShadow(house, 0, 0.8, W / 2 + VD + 1, D / 2 + VD + 1, 0.5);

  // ---- High stumps, bearers and a lattice skirt round the verandah edge ----
  for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 4; iz++) {
    mesh(new THREE.BoxGeometry(0.16, FLOOR, 0.16), darkTimber, house, -W / 2 + 0.2 + ix * ((W - 0.4) / 4), FLOOR / 2, -D / 2 + 0.2 + iz * ((D - 0.4) / 3));
  }
  mesh(uvScale(new THREE.BoxGeometry(W + 2 * VD, 0.1, D + VD), 4, 3), timber, house, 0, FLOOR - 0.05, VD / 2);
  // Skirting: front and both sides of the verandah, with a gap for the stairs.
  const skirtH = FLOOR - 0.12;
  const sk = (w, x, z, ry) => {
    const s = mesh(uvScale(new THREE.PlaneGeometry(w, skirtH), w * 2, skirtH * 2), latticeMat, house, x, skirtH / 2, z, false);
    s.rotation.y = ry;
  };
  const FZ = D / 2 + VD; // front edge of the verandah
  const SX = W / 2 + VD; // side edge
  sk(SX - 1.1, -SX / 2 - 0.55, FZ, 0);
  sk(SX - 2.3, SX / 2 + 1.15, FZ, 0);
  sk(D + VD, -SX, VD / 2, Math.PI / 2);
  sk(D + VD, SX, VD / 2, Math.PI / 2);

  // ---- Walls ----
  const wall = (w, h, x, y, z, ry) => {
    const m = mesh(uvScale(new THREE.BoxGeometry(w, h, 0.12), w / 2.4, h / 2.4), board, house, x, y, z);
    m.rotation.y = ry;
    return m;
  };
  wall(W, WALL_H, 0, FLOOR + WALL_H / 2, D / 2, 0);
  wall(W, WALL_H, 0, FLOOR + WALL_H / 2, -D / 2, 0);
  wall(D, WALL_H, W / 2, FLOOR + WALL_H / 2, 0, Math.PI / 2);
  wall(D, WALL_H, -W / 2, FLOOR + WALL_H / 2, 0, Math.PI / 2);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.BoxGeometry(0.14, WALL_H, 0.14), trim, house, x * (W / 2 + 0.02), FLOOR + WALL_H / 2, z * (D / 2 + 0.02));

  // ---- The hipped main roof, with a corrugation pattern and gutters ----
  const hw = W / 2 + over;
  const hd = D / 2 + over;
  const rise = Math.min(hw, hd) * Math.tan(pitch);
  const ridgeHalf = Math.max(0.01, hw - hd);
  const eaveY = TOP - over * Math.tan(pitch);
  const apexY = eaveY + rise;
  const roofGeo = new THREE.BufferGeometry();
  const rv = [
    // front trapezoid
    -hw, eaveY, hd, hw, eaveY, hd, ridgeHalf, apexY, 0, -hw, eaveY, hd, ridgeHalf, apexY, 0, -ridgeHalf, apexY, 0,
    // back trapezoid
    hw, eaveY, -hd, -hw, eaveY, -hd, -ridgeHalf, apexY, 0, hw, eaveY, -hd, -ridgeHalf, apexY, 0, ridgeHalf, apexY, 0,
    // right hip
    hw, eaveY, hd, hw, eaveY, -hd, ridgeHalf, apexY, 0,
    // left hip
    -hw, eaveY, -hd, -hw, eaveY, hd, -ridgeHalf, apexY, 0,
  ];
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  // UVs: u along the eave (so corrugations run down the slope), v up the slope.
  const ruv = [];
  for (let i = 0; i < rv.length; i += 3) {
    const x = rv[i];
    const y = rv[i + 1];
    const z = rv[i + 2];
    const tri = Math.floor(i / 9);
    const along = tri < 4 ? x : z;
    ruv.push(along * 6.6, (y - eaveY) * 0.6);
  }
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  roofGeo.computeVertexNormals();
  const corr = canvasTex(64, 8, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#202020'); gr.addColorStop(0.5, '#e0e0e0'); gr.addColorStop(1, '#202020');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });
  corr.wrapS = corr.wrapT = THREE.RepeatWrapping;
  const roofMat = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: corr, bumpScale: 6, roughness: 0.5, metalness: 0.65, side: THREE.DoubleSide, color: '#d8dcd8' });
  mesh(roofGeo, roofMat, house);
  // Ridge and hip capping.
  const capMat = new THREE.MeshStandardMaterial({ color: '#9aa09c', roughness: 0.5, metalness: 0.6 });
  const capLine = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = mesh(new THREE.CylinderGeometry(0.07, 0.07, d.length(), 8), capMat, house);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  capLine(new THREE.Vector3(-ridgeHalf, apexY + 0.03, 0), new THREE.Vector3(ridgeHalf, apexY + 0.03, 0));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) capLine(new THREE.Vector3(sx * ridgeHalf, apexY + 0.03, 0), new THREE.Vector3(sx * hw, eaveY + 0.03, sz * hd));
  // Gutters on all four sides.
  for (const [len, x, z, ry] of [[W + 2 * over, 0, hd, 0], [W + 2 * over, 0, -hd, 0], [D + 2 * over, hw, 0, Math.PI / 2], [D + 2 * over, -hw, 0, Math.PI / 2]]) {
    const gu = mesh(new THREE.BoxGeometry(len, 0.12, 0.12), trim, house, x, eaveY - 0.04, z);
    gu.rotation.y = ry;
  }
  // Rust-red patch sheets and a whirlybird vent.
  const whirly = mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), capMat, house, 0.4, apexY + 0.15, 0);
  whirly.scale.y = 1.2;
  mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 12), capMat, house, 0.4, apexY + 0.06, 0);

  // Solar panels on the right slope, facing the morning camera.
  const slopeN = new THREE.Vector3(Math.sin(pitch), Math.cos(pitch), 0);
  for (const dz of [-1.6, 0, 1.6]) {
    const p = mesh(new THREE.BoxGeometry(1.0, 0.05, 1.5), solarMat, house, hw - 1.4, eaveY + 1.0 * Math.tan(pitch) + 0.12, dz);
    p.rotation.z = -pitch;
    void slopeN;
  }

  // ---- Two brick chimneys with chimney pots ----
  for (const [x, z] of [[-W / 2 + 1.6, -0.9], [W / 2 - 2.6, 1.3]]) {
    const h = apexY + 0.9 - FLOOR;
    mesh(uvScale(new THREE.BoxGeometry(0.7, h, 0.55), 1.2, h / 1.2), brickMat, house, x, FLOOR + h / 2, z);
    mesh(new THREE.BoxGeometry(0.86, 0.12, 0.7), brickMat, house, x, FLOOR + h + 0.04, z);
    mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.35, 10), pots, house, x - 0.14, FLOOR + h + 0.27, z);
    mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 10), pots, house, x + 0.16, FLOOR + h + 0.25, z);
  }

  // ---- Front gable bay with a bay window, pushing out into the verandah ----
  const BW = 3.4;
  const BP = 1.3; // how far it projects
  const bx = -1.6;
  const bay = new THREE.Group();
  bay.position.set(bx, 0, D / 2);
  house.add(bay);
  wall(0.12, WALL_H, 0, 0, 0, 0).visible = false;
  for (const s of [-1, 1]) {
    const m = mesh(uvScale(new THREE.BoxGeometry(BP, WALL_H, 0.12), BP / 2.4, WALL_H / 2.4), board, bay, s * (BW / 2), FLOOR + WALL_H / 2, BP / 2);
    m.rotation.y = Math.PI / 2;
  }
  // The bay window: three angled panes of glass, the middle facing out.
  const bwH = 1.7;
  const panes = [[-0.95, 0.6, 0.55], [0, 0.95, 0], [0.95, 0.6, -0.55]];
  for (const [x, z, ry] of panes) {
    const g = new THREE.Group();
    g.position.set(x, FLOOR + 1.0 + bwH / 2, BP - 0.05 + (z - 0.95) * 0.6);
    g.rotation.y = ry;
    bay.add(g);
    mesh(new THREE.PlaneGeometry(0.9, bwH), winMat, g, 0, 0, 0.01, false);
    for (const [w, h, xx, yy] of [[1.0, 0.07, 0, bwH / 2], [1.0, 0.07, 0, -bwH / 2], [0.06, bwH, 0.47, 0], [0.06, bwH, -0.47, 0], [0.9, 0.04, 0, bwH * 0.18], [0.04, bwH, 0, 0]]) {
      mesh(new THREE.BoxGeometry(w, h, 0.06), cream, g, xx, yy, 0.03, false);
    }
  }
  // Wall boards filling the front of the bay above and below the window.
  mesh(uvScale(new THREE.BoxGeometry(BW, 1.0, 0.12), BW / 2.4, 1 / 2.4), board, bay, 0, FLOOR + 0.5, BP);
  mesh(uvScale(new THREE.BoxGeometry(BW, WALL_H - 1.0 - bwH, 0.12), BW / 2.4, 0.15), board, bay, 0, FLOOR + 1.0 + bwH + (WALL_H - 1.0 - bwH) / 2, BP);
  // The bay's gable roof and its decorated gable end.
  const gp = 0.75;
  const gRise = (BW / 2 + 0.3) * Math.tan(gp);
  const gRidge = TOP + gRise;
  const gSlope = (BW / 2 + 0.3) / Math.cos(gp);
  const gLen = BP + D / 2 - 0.5;
  const groof = new THREE.Group();
  groof.position.set(0, 0, BP - gLen / 2 + 0.3);
  bay.add(groof);
  for (const s of [-1, 1]) {
    const sheet = mesh(uvScale(corrugatedSheet(gSlope, gLen, { pitch: 0.076, depth: 0.02 }), gSlope / 2, gLen / 2), ironMat, groof, s * Math.cos(gp) * gSlope / 2, gRidge - Math.sin(gp) * gSlope / 2, 0);
    sheet.rotation.set(-Math.PI / 2, 0, 0, 'YXZ');
    sheet.rotation.set(0, 0, 0);
    sheet.rotateX(-Math.PI / 2);
    sheet.rotateY(-s * gp);
    sheet.rotateZ(Math.PI / 2);
  }
  const tri = new THREE.Shape();
  tri.moveTo(-BW / 2 - 0.06, 0);
  tri.lineTo(0, gRise - 0.25);
  tri.lineTo(BW / 2 + 0.06, 0);
  const triGeo = new THREE.ShapeGeometry(tri);
  uvScale(triGeo, 1 / 2.4, 1 / 2.4);
  mesh(triGeo, board, bay, 0, TOP, BP + 0.07);
  // Decorative barge boards, a finial and a timber sunburst in the gable.
  for (const s of [-1, 1]) {
    const bb = mesh(new THREE.BoxGeometry(gSlope + 0.1, 0.2, 0.06), cream, bay, s * (BW / 4 + 0.08), TOP + gRise / 2 - 0.08, BP + 0.2);
    bb.rotation.z = -s * gp;
  }
  mesh(new THREE.ConeGeometry(0.06, 0.6, 8), cream, bay, 0, gRidge + 0.15, BP + 0.2);
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (0.12 + (k / 6) * 0.76);
    const ray = mesh(new THREE.BoxGeometry(0.04, 0.75, 0.03), trim, bay, Math.cos(a) * 0.38, TOP + 0.12 + Math.sin(a) * 0.38, BP + 0.1, false);
    ray.rotation.z = a - Math.PI / 2;
  }
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16, 1, false, 0, Math.PI), trim, bay, 0, TOP + 0.1, BP + 0.1, false).rotation.set(Math.PI / 2, 0, 0);
  // A little bracketed hood over the bay window.
  const hood = mesh(uvScale(corrugatedSheet(BW + 0.2, 0.7), BW / 2, 0.35), redIron, bay, 0, FLOOR + 1.0 + bwH + 0.2, BP + 0.3);
  hood.rotation.x = -Math.PI / 2 + 0.5;

  // ---- French doors with fanlights, and side windows ----
  function frenchDoor(x, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, FLOOR, z);
    g.rotation.y = ry;
    house.add(g);
    mesh(new THREE.PlaneGeometry(1.2, 2.1), winMat, g, 0, 1.05, 0.07, false);
    mesh(new THREE.PlaneGeometry(1.2, 0.4), winMat, g, 0, 2.38, 0.07, false);
    for (const [w, h, xx, yy] of [[1.34, 0.08, 0, 2.15], [1.34, 0.08, 0, 2.6], [0.08, 2.6, 0.63, 1.3], [0.08, 2.6, -0.63, 1.3], [0.06, 2.1, 0, 1.05], [1.2, 0.16, 0, 0.5], [1.2, 0.05, 0, 1.4]]) {
      mesh(new THREE.BoxGeometry(w, h, 0.06), trim, g, xx, yy, 0.09, false);
    }
    return g;
  }
  frenchDoor(1.3, D / 2, 0);
  frenchDoor(3.1, D / 2, 0);
  frenchDoor(W / 2, 1.6, Math.PI / 2);
  frenchDoor(W / 2, -1.4, Math.PI / 2);
  frenchDoor(-W / 2, 0.8, -Math.PI / 2);
  frenchDoor(-W / 2, -1.6, -Math.PI / 2);

  // ---- The verandah: posts, iron lace, balustrade, and the bullnose roof ----
  const postH = 2.55;
  const posts = [];
  const nFront = 6;
  for (let k = 0; k < nFront; k++) posts.push([-SX + 0.1 + k * ((2 * SX - 0.2) / (nFront - 1)), FZ - 0.1]);
  for (let k = 1; k < 4; k++) for (const s of [-1, 1]) posts.push([s * (SX - 0.1), FZ - 0.1 - k * ((D + VD - 0.2) / 3.4)]);
  for (const [x, z] of posts) {
    mesh(new THREE.BoxGeometry(0.12, postH, 0.12), cream, house, x, FLOOR + postH / 2, z);
    mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), cream, house, x, FLOOR + 0.04, z, false);
  }
  // Lace frieze and balustrade along each run, leaving a gap for the steps.
  const stairX = 1.9;
  const frieze = (len, x, z, ry, gapAt) => {
    const f = mesh(uvScale(new THREE.PlaneGeometry(len, 0.45), len / 1.6, 1), laceMat, house, x, FLOOR + postH - 0.3, z, true);
    f.rotation.y = ry;
    const balParts = gapAt === undefined ? [[len, 0]] : [[gapAt + len / 2 - 0.8, -len / 2 + (gapAt + len / 2 - 0.8) / 2], [len / 2 - gapAt - 0.8, gapAt + 0.8 + (len / 2 - gapAt - 0.8) / 2]];
    for (const [bl, bo] of balParts) {
      if (bl <= 0.1) continue;
      const b = mesh(uvScale(new THREE.PlaneGeometry(bl, 0.9), bl / 1.4, 1), balMat, house, 0, FLOOR + 0.45, 0, false);
      b.rotation.y = ry;
      const off = new THREE.Vector3(bo, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      b.position.set(x + off.x, FLOOR + 0.45, z + off.z);
    }
  };
  frieze(2 * SX - 0.2, 0, FZ - 0.1, 0, stairX);
  frieze(D + VD - 0.2, -SX + 0.1, VD / 2, Math.PI / 2);
  frieze(D + VD - 0.2, SX - 0.1, VD / 2, Math.PI / 2);
  // The curved roof: front run and both sides.
  const vTop = TOP - 0.15;
  const drop = vTop - (FLOOR + postH);
  const front = mesh(bullnose(2 * SX + 0.3, VD + 0.2, drop), redIron, house, 0, vTop, D / 2);
  void front;
  for (const s of [-1, 1]) {
    const sideRoof = mesh(bullnose(D + 0.1, VD + 0.2, drop), redIron, house, s * (W / 2), vTop, -0.05);
    sideRoof.rotation.y = s * Math.PI / 2;
  }
  // Fascia beam along the post tops.
  mesh(new THREE.BoxGeometry(2 * SX, 0.12, 0.1), cream, house, 0, FLOOR + postH, FZ - 0.1);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.1, 0.12, D + VD), cream, house, s * (SX - 0.1), FLOOR + postH, VD / 2 - 0.1);

  // ---- Wide front steps with handrails ----
  const steps = 5;
  for (let k = 0; k < steps; k++) {
    const y = FLOOR - (k + 1) * (FLOOR / (steps + 0.5));
    mesh(uvScale(new THREE.BoxGeometry(1.6, 0.06, 0.34), 1, 0.3), timber, house, stairX, y + 0.03, FZ + 0.17 + k * 0.32);
  }
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(stairX + s * 0.82, FLOOR + 0.9, FZ);
    const b = new THREE.Vector3(stairX + s * 0.82, 0.9, FZ + steps * 0.32 + 0.1);
    const d = new THREE.Vector3().subVectors(b, a);
    const rail = mesh(new THREE.BoxGeometry(0.06, d.length(), 0.06), cream, house);
    rail.position.copy(a).addScaledVector(d, 0.5);
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), cream, house, stairX + s * 0.82, 0.47, FZ + steps * 0.32 + 0.1);
    for (let k = 0; k < steps; k++) mesh(new THREE.BoxGeometry(0.1, FLOOR - k * 0.18, 0.08), darkTimber, house, stairX + s * 0.8, (FLOOR - k * 0.18) / 2, FZ + 0.17 + k * 0.32, false);
  }

  // ---- Verandah life: cane chairs, a daybed, ferns in pots, a hanging lamp ----
  const cane = new THREE.MeshStandardMaterial({ color: '#c8a870', roughness: 0.9 });
  const cushion = new THREE.MeshStandardMaterial({ color: '#6a8a7e', roughness: 1 });
  const fern = new THREE.MeshStandardMaterial({ color: '#5a7a38', roughness: 0.8 });
  const chair = (x, z, ry) => {
    const c = new THREE.Group();
    c.position.set(x, FLOOR, z);
    c.rotation.y = ry;
    house.add(c);
    mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.42, 14), cane, c, 0, 0.21, 0);
    const back = mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.5, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), cane, c, 0, 0.66, 0);
    mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 14), cushion, c, 0, 0.45, 0);
    void back;
  };
  chair(-3.2, D / 2 + 1.0, 2.6);
  chair(-2.2, D / 2 + 1.6, 3.4);
  chair(SX - 1.0, 1.0, -1.9);
  for (const [x, z] of [[-SX + 0.5, FZ - 0.5], [SX - 0.5, FZ - 0.5], [stairX - 1.1, FZ - 0.4], [stairX + 1.1, FZ - 0.4]]) {
    mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 12), pots, house, x, FLOOR + 0.17, z);
    for (let k = 0; k < 7; k++) {
      const fr = mesh(new THREE.ConeGeometry(0.05, 0.6, 4), fern, house, x + Math.cos(k) * 0.08, FLOOR + 0.6, z + Math.sin(k) * 0.08, false);
      fr.rotation.set(Math.cos(k * 2) * 0.7, 0, Math.sin(k * 2) * 0.7);
    }
  }
  const lamp = mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd8a0', emissive: '#ffb860', emissiveIntensity: 0 }), house, stairX, FLOOR + postH - 0.25, D / 2 + 1.3, false);
  mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 4), darkMetal, house, stairX, FLOOR + postH, D / 2 + 1.3, false);

  const houseLight = new THREE.PointLight('#ffc070', 0, 12, 1.8);
  houseLight.position.set(stairX, FLOOR + 1.9, D / 2 + 1.4);
  house.add(houseLight);
  const backLight = new THREE.PointLight('#ffb060', 0, 8, 2);
  backLight.position.set(bx, FLOOR + 1.6, D / 2 + BP + 1.2);
  house.add(backLight);

  // Hundreds of little parts would mean hundreds of draw calls, which phones hate.
  // Bake every part that shares a material into one mesh.
  house.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(house.matrixWorld).invert();
  const buckets = new Map();
  const parts = [];
  house.traverse((o) => { if (o.isMesh && o !== lamp && !o.userData.ao) parts.push(o); });
  for (const o of parts) {
    const key = `${o.material.uuid}|${o.castShadow}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, geos: [] });
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    buckets.get(key).geos.push(g);
    o.parent.remove(o);
  }
  for (const { mat, cast, geos } of buckets.values()) {
    const merged = new THREE.Mesh(mergeGeometries(geos), mat);
    merged.castShadow = cast;
    merged.receiveShadow = true;
    house.add(merged);
  }
  // Empty groups left behind can go too.
  for (const c of [...house.children]) if (c.isGroup && c.children.length === 0) house.remove(c);
  house.updateMatrixWorld(true);
  const wireTo = new THREE.Vector3(SX - 0.2, FLOOR + postH + 0.1, FZ - 0.2).applyMatrix4(house.matrixWorld);

  function update(t, { night }) {
    const n = Math.max(0, night - 0.3);
    winMat.emissiveIntensity = n * 3;
    lamp.material.emissiveIntensity = n * 6;
    houseLight.intensity = n * 8;
    backLight.intensity = n * 4;
  }

  return { group: house, update, wireTo };
}
