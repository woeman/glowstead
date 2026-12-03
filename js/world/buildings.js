// The farmhouse, rainwater tank, windmill, fence, billboard, sign, and the yard clutter
// (tyres, drums, crates, the washing line) that makes the place look lived in.
import * as THREE from 'three';
import { rng, canvasTex, corrugatedSheet, contactShadow } from './util.js';
import { heightAt } from './ground.js';

// Scale a geometry's UVs so a texture keeps its real-world size.
function uvScale(geo, sx, sy) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geo;
}

// A box beam from point a to point b.
const _up = new THREE.Vector3(0, 1, 0);
function beam(a, b, t, mat, parent, cast = true) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(t, len, t), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function mesh(geo, mat, parent, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function createBuildings(scene, T, L) {
  const R = rng(555);
  for (const k of ['weatherboard', 'iron', 'oldWood']) {
    T[k].map.wrapS = T[k].map.wrapT = T[k].bump.wrapS = T[k].bump.wrapT = THREE.RepeatWrapping;
    T[k].map.repeat.set(1, 1);
    T[k].bump.repeat.set(1, 1);
  }

  // ---- Materials ----
  const board = new THREE.MeshStandardMaterial({ map: T.weatherboard.map, bumpMap: T.weatherboard.bump, bumpScale: 2.5, roughness: 0.88 });
  const trim = new THREE.MeshStandardMaterial({ color: '#4f8478', roughness: 0.75, map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 1 });
  const ironMat = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, roughness: 0.6, metalness: 0.55, side: THREE.DoubleSide });
  const rustIron = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, color: '#c08060', roughness: 0.8, metalness: 0.4, side: THREE.DoubleSide });
  const timber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#c8b8a0', roughness: 0.95 });
  const darkTimber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#7a6450', roughness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#1e1c1b', roughness: 0.85 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.6, metalness: 0.7 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#1a1a1e', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#2e2620' });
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
    g.fillStyle = 'rgba(200,170,130,0.25)';
    for (let i = 0; i < 30; i++) g.fillRect(R() * w, R() * h, 4 + R() * 20, 2 + R() * 8);
  });
  const solarMat = new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.2, metalness: 0.6, envMapIntensity: 1.4 });

  function solarPanel(parent, x, y, z, rx = 0, ry = 0) {
    const p = mesh(new THREE.BoxGeometry(0.95, 0.04, 1.45), solarMat, parent, x, y, z);
    p.rotation.set(rx, ry, 0, 'YXZ');
    return p;
  }

  // ---------------- The farmhouse ----------------
  // Gable end faces the front, a verandah across it, a rusty lean-to down one side, on stumps.
  const house = new THREE.Group();
  house.position.set(L.house.x, heightAt(L.house.x, L.house.z), L.house.z);
  house.rotation.y = L.house.ry;
  scene.add(house);
  const W = 5.2;
  const D = 6.0;
  const FLOOR = 0.55;
  const WALL_H = 2.5;
  const TOP = FLOOR + WALL_H;
  const pitch = 0.52;
  const ridgeY = TOP + (W / 2) * Math.tan(pitch) + 0.06;
  contactShadow(house, 0, 0.8, W * 0.8, D * 0.85, 0.55);

  // Stumps and bearers.
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++) {
    mesh(new THREE.BoxGeometry(0.14, FLOOR, 0.14), darkTimber, house, -W / 2 + 0.2 + ix * ((W - 0.4) / 3), FLOOR / 2, -D / 2 + 0.2 + iz * ((D - 0.4) / 3));
  }
  mesh(new THREE.BoxGeometry(W + 0.1, 0.14, D + 0.1), darkTimber, house, 0, FLOOR - 0.07, 0);

  // Walls, each a weatherboard slab with the texture at true size.
  const wall = (w, h, x, y, z, ry) => {
    const m = mesh(uvScale(new THREE.BoxGeometry(w, h, 0.1), w / 2.4, h / 2.4), board, house, x, y, z);
    m.rotation.y = ry;
    return m;
  };
  wall(W, WALL_H, 0, FLOOR + WALL_H / 2, D / 2, 0);
  wall(W, WALL_H, 0, FLOOR + WALL_H / 2, -D / 2, 0);
  wall(D, WALL_H, W / 2, FLOOR + WALL_H / 2, 0, Math.PI / 2);
  wall(D, WALL_H, -W / 2, FLOOR + WALL_H / 2, 0, Math.PI / 2);
  // Gable triangles, front and back.
  const tri = new THREE.Shape();
  tri.moveTo(-W / 2 - 0.05, 0);
  tri.lineTo(0, ridgeY - TOP);
  tri.lineTo(W / 2 + 0.05, 0);
  const triGeo = new THREE.ShapeGeometry(tri);
  uvScale(triGeo, 1 / 2.4, 1 / 2.4);
  for (const z of [D / 2 + 0.05, -D / 2 - 0.05]) {
    const gm = mesh(triGeo, board, house, 0, TOP, z);
    if (z < 0) gm.rotation.y = Math.PI;
  }
  // A louvred vent up in the front gable.
  const louvre = new THREE.Group();
  louvre.position.set(0, TOP + 0.6, D / 2 + 0.08);
  house.add(louvre);
  mesh(new THREE.BoxGeometry(0.62, 0.72, 0.05), trim, louvre);
  for (let k = 0; k < 6; k++) {
    const s = mesh(new THREE.BoxGeometry(0.5, 0.025, 0.1), trim, louvre, 0, -0.26 + k * 0.105, 0.04, false);
    s.rotation.x = 0.6;
  }
  // Corner boards and barge boards in the teal trim.
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.BoxGeometry(0.12, WALL_H, 0.12), trim, house, x * (W / 2 + 0.02), FLOOR + WALL_H / 2, z * (D / 2 + 0.02));
  for (const s of [-1, 1]) {
    const len = (W / 2 + 0.4) / Math.cos(pitch);
    const bb = mesh(new THREE.BoxGeometry(len, 0.16, 0.05), trim, house, s * (W / 4 + 0.2), (ridgeY + TOP) / 2 - 0.1, D / 2 + 0.27);
    bb.rotation.z = -s * pitch;
  }

  // The roof: real corrugated sheets, a ridge cap and gutters.
  const roof = new THREE.Group();
  roof.rotation.y = Math.PI / 2;
  house.add(roof);
  const over = 0.4;
  const slope = (W / 2 + over) / Math.cos(pitch);
  const sheetGeo = uvScale(corrugatedSheet(D + 0.5, slope, { pitch: 0.076, depth: 0.02 }), (D + 0.5) / 2, slope / 2);
  for (const s of [1, -1]) {
    const m = mesh(sheetGeo, ironMat, roof, 0, ridgeY - Math.sin(pitch) * slope / 2, s * Math.cos(pitch) * slope / 2);
    m.rotation.x = -Math.PI / 2 + s * pitch;
    // Gutter along the eave.
    const gut = mesh(new THREE.CylinderGeometry(0.07, 0.07, D + 0.5, 10, 1, true, 0, Math.PI), darkMetal, roof, 0, ridgeY - Math.sin(pitch) * slope - 0.04, s * (Math.cos(pitch) * slope + 0.03));
    gut.rotation.set(0, 0, Math.PI / 2);
  }
  const cap = mesh(new THREE.CylinderGeometry(0.1, 0.1, D + 0.5, 8, 1, true, 0, Math.PI), ironMat, roof, 0, ridgeY + 0.02, 0);
  cap.rotation.z = Math.PI / 2;
  // A few rusty sheets laid over the top, and solar panels on the sunny side.
  for (const [zx, w] of [[-1.2, 1.1], [1.8, 0.8]]) {
    const patch = mesh(uvScale(corrugatedSheet(w, 1.4, { pitch: 0.076, depth: 0.02 }), w / 2, 0.7), rustIron, roof, zx, ridgeY - Math.sin(pitch) * 1.4, Math.cos(pitch) * 1.4 + 0.03);
    patch.rotation.x = -Math.PI / 2 + pitch;
  }
  // Panels sit on the side facing the camera at the start (+x in house space is -z in roof space).
  [[-0.6, 1.1], [0.5, 1.1], [1.6, 1.1]].forEach(([zx, d]) => {
    const along = d + 0.3;
    solarPanel(roof, zx, ridgeY - Math.sin(pitch) * along + 0.1, -Math.cos(pitch) * along - 0.02, -pitch, 0);
  });
  // A stove flue with a cap.
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 12), darkMetal, house, -1.2, ridgeY - 0.2, -1.6);
  mesh(new THREE.ConeGeometry(0.16, 0.12, 12), darkMetal, house, -1.2, ridgeY + 0.52, -1.6);

  // The verandah across the front: deck, posts, a skillion roof, steps.
  const VD = 2.0;
  mesh(uvScale(new THREE.BoxGeometry(W + 0.6, 0.08, VD), 3, 1), timber, house, 0, FLOOR, D / 2 + VD / 2);
  for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.12, FLOOR, 0.12), darkTimber, house, -W / 2 + k * (W / 3), FLOOR / 2, D / 2 + VD - 0.1);
  const vPosts = 4;
  for (let k = 0; k < vPosts; k++) {
    const x = -W / 2 - 0.2 + k * ((W + 0.4) / (vPosts - 1));
    mesh(new THREE.BoxGeometry(0.11, 2.15, 0.11), trim, house, x, FLOOR + 1.08, D / 2 + VD - 0.1);
    // Little brackets at the top of each post.
    for (const s of [-1, 1]) {
      const br = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), trim, house, x + s * 0.12, FLOOR + 2.0, D / 2 + VD - 0.1, false);
      br.rotation.z = s * 0.7;
    }
  }
  mesh(new THREE.BoxGeometry(W + 0.5, 0.14, 0.12), trim, house, 0, FLOOR + 2.2, D / 2 + VD - 0.1);
  // Rail between posts, leaving a gap for the steps.
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(W / 2 - 0.6, 0.06, 0.06), trim, house, s * (W / 4 + 0.35), FLOOR + 0.8, D / 2 + VD - 0.1, false);
  const vRise = TOP - 0.15 - (FLOOR + 2.25);
  const vSlope = Math.hypot(VD + 0.3, vRise);
  const vPitch = Math.atan2(vRise, VD + 0.3);
  const vRoof = new THREE.Group();
  vRoof.rotation.y = Math.PI / 2;
  vRoof.position.z = 0;
  house.add(vRoof);
  const vSheet = mesh(uvScale(corrugatedSheet(W + 0.7, vSlope, { pitch: 0.076, depth: 0.018 }), (W + 0.7) / 2, vSlope / 2), rustIron, vRoof, 0, TOP - 0.15 - vRise / 2, 0);
  vSheet.rotation.x = -Math.PI / 2 + vPitch;
  // In roof space +z is house -x, so move it out along house +z instead.
  vRoof.rotation.y = 0;
  vSheet.rotation.set(-Math.PI / 2 + vPitch, 0, 0);
  vSheet.geometry = uvScale(corrugatedSheet(W + 0.7, vSlope, { pitch: 0.076, depth: 0.018 }), (W + 0.7) / 2, vSlope / 2);
  vSheet.position.set(0, TOP - 0.15 - vRise / 2, D / 2 + (VD + 0.3) / 2);
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(0.16, 0.04, 0.4 + k * 0.4), timber, house, 0, 0.12 + k * 0.17, D / 2 + VD + 0.5 - k * 0.2).scale.set(6, 1, 1);

  // Front door with a screen door, and windows that glow at night.
  mesh(new THREE.BoxGeometry(0.95, 2.05, 0.06), new THREE.MeshStandardMaterial({ color: '#6a4632', roughness: 0.8, map: T.oldWood.map }), house, 0.4, FLOOR + 1.03, D / 2 + 0.06);
  const doorGlow = mesh(new THREE.PlaneGeometry(0.8, 1.9), winMat, house, 0.4, FLOOR + 1.03, D / 2 + 0.095, false);
  doorGlow.scale.set(0.35, 0.3, 1);
  doorGlow.position.y = FLOOR + 1.6;
  for (const [w, h, x, y] of [[1.05, 0.08, 0.4, FLOOR + 2.08], [0.08, 2.1, -0.08, FLOOR + 1.04], [0.08, 2.1, 0.88, FLOOR + 1.04]]) mesh(new THREE.BoxGeometry(w, h, 0.08), trim, house, x, y, D / 2 + 0.1);
  function windowAt(x, y, z, ry, w = 0.85, h = 1.0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    house.add(g);
    mesh(new THREE.PlaneGeometry(w, h), winMat, g, 0, 0, 0.0, false);
    for (const [ww, hh, xx, yy] of [[w + 0.16, 0.08, 0, h / 2 + 0.04], [w + 0.22, 0.07, 0, -h / 2 - 0.04], [0.08, h, w / 2 + 0.04, 0], [0.08, h, -w / 2 - 0.04, 0], [w, 0.035, 0, 0], [0.035, h, 0, 0]]) {
      mesh(new THREE.BoxGeometry(ww, hh, 0.07), trim, g, xx, yy, 0.03, false);
    }
    // A sill.
    mesh(new THREE.BoxGeometry(w + 0.3, 0.05, 0.16), trim, g, 0, -h / 2 - 0.09, 0.06, false);
    return g;
  }
  windowAt(-1.5, FLOOR + 1.45, D / 2 + 0.06, 0);
  windowAt(1.75, FLOOR + 1.45, D / 2 + 0.06, 0, 0.7, 0.9);
  windowAt(W / 2 + 0.06, FLOOR + 1.45, 1.2, Math.PI / 2);
  windowAt(W / 2 + 0.06, FLOOR + 1.45, -1.4, Math.PI / 2);
  windowAt(-W / 2 - 0.06, FLOOR + 1.45, 0, -Math.PI / 2);

  // Verandah furniture: two old chairs, an upturned crate, a hanging lamp.
  const chair = (x, z, ry) => {
    const c = new THREE.Group();
    c.position.set(x, FLOOR + 0.04, z);
    c.rotation.y = ry;
    house.add(c);
    mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), darkTimber, c, 0, 0.45, 0);
    for (const [lx, lz, lh] of [[-0.2, -0.19, 1.0], [0.2, -0.19, 1.0], [-0.2, 0.19, 0.45], [0.2, 0.19, 0.45]]) mesh(new THREE.BoxGeometry(0.04, lh, 0.04), darkTimber, c, lx, lh / 2, lz, false);
    for (const y of [0.7, 0.88]) mesh(new THREE.BoxGeometry(0.44, 0.06, 0.03), darkTimber, c, 0, y, -0.19, false);
  };
  chair(-1.7, D / 2 + 0.9, 0.3);
  chair(1.9, D / 2 + 0.8, -0.4);
  mesh(new THREE.BoxGeometry(0.45, 0.35, 0.35), timber, house, -2.3, FLOOR + 0.2, D / 2 + 0.5);
  const lamp = mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd8a0', emissive: '#ffb860', emissiveIntensity: 0 }), house, -0.6, FLOOR + 2.0, D / 2 + 0.9, false);

  // The rusty lean-to down the right side.
  const lean = new THREE.Group();
  lean.position.set(W / 2 + 1.1, 0, -0.6);
  house.add(lean);
  const LW = 2.1;
  const LD = 3.6;
  for (const [w, h, x, z, ry] of [[LD, 2.0, LW / 2, 0, Math.PI / 2], [LW, 2.0, 0, LD / 2, 0], [LW, 2.0, 0, -LD / 2, 0]]) {
    const geo = uvScale(corrugatedSheet(w, h, { pitch: 0.076, depth: 0.016 }), w / 2, h / 2);
    // Ridges run up and down on walls.
    const m = mesh(geo, rustIron, lean, x, 1.05, z);
    m.rotation.y = ry + Math.PI / 2 * 0;
    m.rotation.y = ry;
  }
  const lRise = 0.55;
  const lSlope = Math.hypot(LW + 0.3, lRise);
  const lRoof = mesh(uvScale(corrugatedSheet(LD + 0.3, lSlope, { pitch: 0.076, depth: 0.018 }), (LD + 0.3) / 2, lSlope / 2), ironMat, lean, 0.1, 2.05 + lRise / 2, 0);
  lRoof.rotation.set(-Math.PI / 2 + Math.atan2(lRise, LW + 0.3), Math.PI / 2, 0, 'YXZ');
  const lDoor = mesh(new THREE.PlaneGeometry(0.8, 1.7), new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 1 }), lean, 0.2, 0.9, LD / 2 + 0.03, false);
  lDoor.rotation.y = 0;

  // Rainwater pipe and a drum under the gutter.
  mesh(new THREE.CylinderGeometry(0.04, 0.04, TOP - 0.1, 8), darkMetal, house, -W / 2 - 0.38, (TOP - 0.1) / 2 + 0.05, D / 2 - 0.3);

  const houseLight = new THREE.PointLight('#ffc070', 0, 10, 1.8);
  houseLight.position.set(0, FLOOR + 1.6, D / 2 + 1.2);
  house.add(houseLight);

  // ---------------- Rainwater tank on a timber stand ----------------
  const tank = new THREE.Group();
  tank.position.set(L.tank.x, heightAt(L.tank.x, L.tank.z), L.tank.z);
  scene.add(tank);
  contactShadow(tank, 0, 0, 1.6, 1.6, 0.5);
  const SH = 2.5;
  const legs = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
  legs.forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.16, SH, 0.16), darkTimber, tank, x, SH / 2, z));
  for (let k = 0; k < 4; k++) {
    const [ax, az] = legs[k];
    const [bx, bz] = legs[(k + 1) % 4];
    beam(new THREE.Vector3(ax, 0.3, az), new THREE.Vector3(bx, SH - 0.3, bz), 0.07, darkTimber, tank);
    beam(new THREE.Vector3(ax, SH - 0.1, az), new THREE.Vector3(bx, SH - 0.1, bz), 0.1, darkTimber, tank);
  }
  mesh(uvScale(new THREE.BoxGeometry(2.0, 0.1, 2.0), 2, 2), timber, tank, 0, SH + 0.05, 0);
  // The tank: horizontal corrugations in the shape itself.
  const tp = [];
  const TH = 1.9;
  for (let i = 0; i <= 80; i++) {
    const y = (i / 80) * TH;
    tp.push(new THREE.Vector2(0.98 + Math.sin((y / 0.076) * Math.PI * 2) * 0.016, y));
  }
  const tankMat = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, color: '#d0b8a0', roughness: 0.7, metalness: 0.5 });
  mesh(uvScale(new THREE.LatheGeometry(tp, 48), 6, 2), tankMat, tank, 0, SH + 0.1, 0);
  const lid = mesh(new THREE.ConeGeometry(1.02, 0.3, 48, 1, true), tankMat, tank, 0, SH + 0.1 + TH + 0.15, 0);
  lid.material = tankMat;
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), darkMetal, tank, 0, SH + TH + 0.35, 0);
  // Tap and an overflow pipe.
  mesh(new THREE.CylinderGeometry(0.03, 0.03, SH, 8), darkMetal, tank, 0.95, SH / 2 + 0.15, 0.3);
  mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: '#a8302a', roughness: 0.6 }), tank, 0.95, 0.9, 0.36, false);

  // ---------------- Windmill ----------------
  const mill = new THREE.Group();
  mill.position.set(L.mill.x, heightAt(L.mill.x, L.mill.z), L.mill.z);
  mill.rotation.y = 0.5;
  scene.add(mill);
  const steelLat = new THREE.MeshStandardMaterial({ color: '#7a6658', roughness: 0.75, metalness: 0.55, map: T.iron.map });
  const MH = 9;
  const base = 1.3;
  const top = 0.22;
  const corner = (sx, sz, y) => {
    const k = y / MH;
    const r = base + (top - base) * k;
    return new THREE.Vector3(sx * r, y, sz * r);
  };
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([sx, sz]) => beam(corner(sx, sz, 0), corner(sx, sz, MH), 0.07, steelLat, mill));
  for (let y = 1.2, i = 0; y < MH - 0.5; y += 1.6, i++) {
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k];
      const [bx, bz] = corners[(k + 1) % 4];
      beam(corner(ax, az, y), corner(bx, bz, y), 0.04, steelLat, mill, false);
      beam(corner(ax, az, y), corner(bx, bz, Math.min(MH - 0.3, y + 1.6)), 0.025, steelLat, mill, false);
    }
  }
  // Platform, head and turning fan.
  mesh(new THREE.BoxGeometry(0.9, 0.05, 0.9), darkTimber, mill, 0, MH - 0.7, 0);
  const head = new THREE.Group();
  head.position.set(0, MH, 0);
  mill.add(head);
  mesh(new THREE.BoxGeometry(0.3, 0.3, 0.7), darkMetal, head, 0, 0, 0);
  const fan = new THREE.Group();
  fan.position.set(0, 0, 0.5);
  head.add(fan);
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#c8c0ac', roughness: 0.55, metalness: 0.5, side: THREE.DoubleSide, map: T.iron.map });
  const bladeRust = new THREE.MeshStandardMaterial({ color: '#a86040', roughness: 0.8, metalness: 0.35, side: THREE.DoubleSide, map: T.iron.map });
  const bladeNew = new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
  const bladeGeo = new THREE.PlaneGeometry(0.34, 1.35, 1, 4);
  {
    const p = bladeGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setX(i, x * (0.6 + (y + 0.675) / 1.35 * 0.5));
      p.setZ(i, Math.abs(x) * 0.25);
    }
    bladeGeo.translate(0, 1.05, 0);
    bladeGeo.computeVertexNormals();
  }
  const NB = 18;
  for (let k = 0; k < NB; k++) {
    const mat = k % 7 === 3 ? bladeNew : k % 5 === 0 ? bladeRust : bladeMat;
    const b = new THREE.Mesh(bladeGeo, mat);
    b.rotation.z = (k / NB) * Math.PI * 2;
    b.rotateY(0.55);
    b.castShadow = true;
    fan.add(b);
  }
  for (const r of [0.6, 1.62]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.02, 6, 48), darkMetal, fan, 0, 0, 0, false);
    ring.rotation.set(0, 0, 0);
  }
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12), darkMetal, fan).rotation.x = Math.PI / 2;
  // Tail boom and vane.
  beam(new THREE.Vector3(0, 0, -0.2), new THREE.Vector3(0, 0.05, -2.0), 0.05, darkMetal, head);
  const vane = mesh(uvScale(new THREE.PlaneGeometry(1.4, 0.8), 1, 1), bladeRust, head, 0, 0.1, -2.1);
  vane.rotation.y = Math.PI / 2;
  // A solar panel bolted on half way up.
  solarPanel(mill, 0, 5.0, base * 0.55 + 0.25, -1.0, 0);
  // Pump rod and a trough at the bottom.
  mesh(new THREE.CylinderGeometry(0.02, 0.02, MH, 6), darkMetal, mill, 0, MH / 2, 0, false);
  mesh(new THREE.BoxGeometry(2.0, 0.4, 0.6), new THREE.MeshStandardMaterial({ color: '#8a8a84', roughness: 0.9, map: T.concrete.map }), mill, 1.8, 0.2, 0.6);

  // Power pole with sagging wires to the house.
  const pole = new THREE.Group();
  pole.position.set(L.pole.x, heightAt(L.pole.x, L.pole.z), L.pole.z);
  scene.add(pole);
  mesh(new THREE.CylinderGeometry(0.09, 0.12, 6, 8), darkTimber, pole, 0, 3, 0);
  mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), darkTimber, pole, 0, 5.6, 0);
  const houseTop = new THREE.Vector3(0, TOP + 0.2, D / 2 - 0.2).applyMatrix4(house.matrixWorld.compose(house.position, house.quaternion, house.scale));
  for (const dx of [-0.5, 0.5]) {
    const a = new THREE.Vector3(L.pole.x + dx, pole.position.y + 5.65, L.pole.z);
    const b = houseTop.clone().add(new THREE.Vector3(dx * 0.3, 0, 0));
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.6;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(16)), wireMat));
  }

  // ---------------- Fence round the paddock, with a wire gate ----------------
  const { x0, x1, z0, z1 } = L.fence;
  const posts = [];
  const nX = 9;
  const nZ = 5;
  for (let i = 0; i <= nX; i++) { const x = x0 + (i / nX) * (x1 - x0); posts.push([x, z0]); if (Math.abs(x - 1.6) > 0.7) posts.push([x, z1]); }
  for (let i = 1; i < nZ; i++) { const z = z0 + (i / nZ) * (z1 - z0); posts.push([x0, z], [x1, z]); }
  const postGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6);
  const fencePost = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#a89880', roughness: 0.95 });
  posts.forEach(([x, z]) => {
    const p = mesh(postGeo, fencePost, scene, x, 0.42, z);
    p.rotation.set((R() - 0.5) * 0.08, R() * 3, (R() - 0.5) * 0.08);
    p.scale.y = 0.9 + R() * 0.2;
  });
  const gateL = 1.0;
  const gateR = 2.2;
  for (const yy of [0.3, 0.52, 0.74]) {
    const pts = [[gateL, z1], [x0, z1], [x0, z0], [x1, z0], [x1, z1], [gateR, z1]].map(([x, z]) => new THREE.Vector3(x, yy + (R() - 0.5) * 0.02, z));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }
  // The gate: a steel frame with mesh, left half open.
  const gate = new THREE.Group();
  gate.position.set(gateL, 0, z1);
  gate.rotation.y = -0.9;
  scene.add(gate);
  const gw = gateR - gateL;
  for (const [a, b] of [[[0, 0.12], [gw, 0.12]], [[0, 0.8], [gw, 0.8]], [[0, 0.12], [0, 0.8]], [[gw, 0.12], [gw, 0.8]], [[0, 0.12], [gw, 0.8]]]) {
    beam(new THREE.Vector3(a[0], a[1], 0), new THREE.Vector3(b[0], b[1], 0), 0.035, darkMetal, gate, false);
  }
  const meshTex = canvasTex(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#9a9a92';
    g.lineWidth = 3;
    for (let k = -w; k < w * 2; k += 16) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + w, w); g.stroke();
      g.beginPath(); g.moveTo(k + w, 0); g.lineTo(k, w); g.stroke();
    }
  });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
  meshTex.repeat.set(gw * 4, 3.2);
  const gm = mesh(new THREE.PlaneGeometry(gw, 0.66), new THREE.MeshStandardMaterial({ map: meshTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.6 }), gate, gw / 2, 0.46, 0, true);
  gm.castShadow = true;
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), fencePost, scene, gateR, 0.45, z1);

  // ---------------- Billboard ----------------
  const bb = new THREE.Group();
  bb.position.set(L.billboard.x, heightAt(L.billboard.x, L.billboard.z), L.billboard.z);
  bb.rotation.y = L.billboard.ry;
  scene.add(bb);
  for (const x of [-1.9, 1.9]) mesh(new THREE.BoxGeometry(0.16, 4.4, 0.16), darkTimber, bb, x, 2.2, -0.05);
  beam(new THREE.Vector3(-1.9, 0.8, -0.1), new THREE.Vector3(1.9, 2.6, -0.1), 0.08, darkTimber, bb);
  mesh(new THREE.BoxGeometry(4.9, 2.3, 0.1), darkTimber, bb, 0, 3.4, -0.1);
  const board2 = mesh(new THREE.PlaneGeometry(4.7, 2.1), new THREE.MeshStandardMaterial({ map: T.billboard.map, bumpMap: T.billboard.bump, bumpScale: 2, roughness: 0.9 }), bb, 0, 3.4, -0.04);
  board2.rotation.z = -0.02;
  contactShadow(bb, 0, 0, 2.6, 0.8, 0.4);

  // ---------------- The sign beside Mabel ----------------
  const sg = new THREE.Group();
  sg.position.set(L.sign.x, 0, L.sign.z);
  sg.rotation.y = 0.35;
  scene.add(sg);
  mesh(new THREE.BoxGeometry(0.07, 1.15, 0.07), darkTimber, sg, 0, 0.57, 0);
  const sb = mesh(new THREE.BoxGeometry(0.82, 0.36, 0.03), timber, sg, 0, 1.0, 0.05);
  sb.rotation.z = 0.04;
  const face = mesh(new THREE.PlaneGeometry(0.8, 0.34), new THREE.MeshStandardMaterial({ map: T.sign.map, bumpMap: T.sign.bump, bumpScale: 1.5, roughness: 0.9 }), sg, 0, 1.0, 0.067, false);
  face.rotation.z = 0.04;

  // ---------------- A collapsed shed ----------------
  const shed = new THREE.Group();
  shed.position.set(L.shed.x, heightAt(L.shed.x, L.shed.z), L.shed.z);
  shed.rotation.y = 0.6;
  scene.add(shed);
  const sheet = (w, h) => uvScale(corrugatedSheet(w, h, { pitch: 0.076, depth: 0.018 }), w / 2, h / 2);
  mesh(sheet(3, 1.7), rustIron, shed, 0, 0.85, -1);
  const fallen = mesh(sheet(3.1, 2.3), ironMat, shed, 0.2, 0.85, -0.1);
  fallen.rotation.set(-Math.PI / 2 + 0.35, 0, 0.1);
  const side = mesh(sheet(2.0, 1.2), rustIron, shed, -1.5, 0.6, 0);
  side.rotation.y = Math.PI / 2;
  for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1]]) mesh(new THREE.BoxGeometry(0.1, 1.8, 0.1), darkTimber, shed, x, 0.9, z);

  // ---------------- Ruins of an old homestead, out past the creek ----------------
  const stone = new THREE.MeshStandardMaterial({ color: '#c8a888', roughness: 1, map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2 });
  for (const ru of L.ruins) {
    const rg = new THREE.Group();
    rg.position.set(ru.x, heightAt(ru.x, ru.z), ru.z);
    rg.rotation.y = ru.ry;
    scene.add(rg);
    const walls = [[6, 0, -2, 0], [4, -3, 0, Math.PI / 2], [3.5, 3, 0.2, Math.PI / 2]];
    walls.forEach(([len, x, z, ry]) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      rg.add(g);
      // A solid lower wall, then a broken upper edge stepping down at one end.
      const lower = 1.1;
      mesh(uvScale(new THREE.BoxGeometry(len, lower, 0.4), len / 2, 0.6), stone, g, 0, lower / 2, 0);
      const n = Math.floor(len / 0.8);
      for (let k = 0; k < n; k++) {
        if (k % 4 === 1) continue; // a window gap
        const h = Math.max(0.2, 2.2 - k * (1.6 / n) + Math.sin(k * 2.3 + x) * 0.3);
        mesh(new THREE.BoxGeometry(0.8, h, 0.4), stone, g, -len / 2 + k * 0.8 + 0.4, lower + h / 2, 0);
      }
    });
  }

  // ---------------- Yard clutter ----------------
  const tyreGeo = new THREE.TorusGeometry(0.3, 0.12, 10, 24);
  tyreGeo.scale(1, 1, 1.4);
  const tyre = (x, z, lying = true, planted = false) => {
    const y = heightAt(x, z);
    const t = mesh(tyreGeo, rubber, scene, x, y + (lying ? 0.17 : 0.42), z);
    if (lying) t.rotation.x = Math.PI / 2;
    else t.rotation.set(0, R() * 3, 0.15);
    if (planted) {
      const s = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), new THREE.MeshStandardMaterial({ map: T.soil.map, roughness: 1 }), scene, x, y + 0.27, z, false);
      s.receiveShadow = true;
      for (let k = 0; k < 5; k++) {
        const l = mesh(new THREE.ConeGeometry(0.06, 0.35, 5), new THREE.MeshStandardMaterial({ color: '#6c8a3c', roughness: 0.8 }), scene, x + (R() - 0.5) * 0.25, y + 0.42, z + (R() - 0.5) * 0.25);
        l.rotation.set((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6);
      }
    }
    contactShadow(scene, x, z, 0.55, 0.55, 0.45);
  };
  for (const [x, z, lying, planted] of L.tyres) tyre(x, z, lying, planted);

  const drumMats = ['#7a4a30', '#4f7a70', '#8a8478', '#a85a30'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.5, map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 0.8 }));
  const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 24);
  const ringGeo = new THREE.TorusGeometry(0.295, 0.012, 6, 28);
  ringGeo.rotateX(Math.PI / 2);
  for (const [x, z, k] of L.drums) {
    const y = heightAt(x, z);
    const m = drumMats[k % drumMats.length];
    mesh(drumGeo, m, scene, x, y + 0.44, z);
    for (const ry of [0.3, 0.58]) mesh(ringGeo, m, scene, x, y + ry, z, false);
    contactShadow(scene, x, z, 0.45, 0.45, 0.5);
  }
  for (const [x, z, ry] of L.crates) {
    const y = heightAt(x, z);
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = ry;
    scene.add(c);
    for (let k = 0; k < 3; k++) {
      mesh(new THREE.BoxGeometry(0.6, 0.1, 0.03), timber, c, 0, 0.07 + k * 0.13, 0.22);
      mesh(new THREE.BoxGeometry(0.6, 0.1, 0.03), timber, c, 0, 0.07 + k * 0.13, -0.22);
      mesh(new THREE.BoxGeometry(0.03, 0.1, 0.42), timber, c, 0.3, 0.07 + k * 0.13, 0);
      mesh(new THREE.BoxGeometry(0.03, 0.1, 0.42), timber, c, -0.3, 0.07 + k * 0.13, 0);
    }
    contactShadow(scene, x, z, 0.45, 0.4, 0.45);
  }

  // Washing line: two T-posts, wires, and a few things pegged out that move in the breeze.
  const cl = L.clothesline;
  const line = new THREE.Group();
  line.position.set(cl.x, heightAt(cl.x, cl.z), cl.z);
  line.rotation.y = cl.ry;
  scene.add(line);
  const span = 4.2;
  for (const x of [-span / 2, span / 2]) {
    mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 8), darkMetal, line, x, 0.95, 0);
    mesh(new THREE.BoxGeometry(0.05, 0.05, 0.9), darkMetal, line, x, 1.85, 0);
  }
  const clothes = [];
  const clothCols = ['#e8e0cc', '#7a9a92', '#c87a5a', '#e4d6a4', '#8a8aa8'];
  for (const zz of [-0.3, 0.3]) {
    const pts = [new THREE.Vector3(-span / 2, 1.85, zz), new THREE.Vector3(0, 1.72, zz), new THREE.Vector3(span / 2, 1.85, zz)];
    const c = new THREE.QuadraticBezierCurve3(...pts);
    line.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(12)), wireMat));
    for (let k = 0; k < 3; k++) {
      const t = 0.2 + k * 0.3 + (zz > 0 ? 0.08 : 0);
      const p = c.getPoint(t);
      const w = 0.4 + R() * 0.3;
      const h = 0.5 + R() * 0.4;
      const geo = new THREE.PlaneGeometry(w, h, 4, 4);
      geo.translate(0, -h / 2, 0);
      const cm = mesh(geo, new THREE.MeshStandardMaterial({ color: clothCols[(k + (zz > 0 ? 2 : 0)) % clothCols.length], side: THREE.DoubleSide, roughness: 1 }), line, p.x, p.y, p.z);
      clothes.push(cm);
    }
  }

  function update(t, { night, wind }) {
    const n = Math.max(0, night - 0.3);
    winMat.emissiveIntensity = n * 3;
    lamp.material.emissiveIntensity = n * 6;
    houseLight.intensity = n * 7;
    fan.rotation.z = -t * 0.9 * wind;
    clothes.forEach((c, k) => {
      c.rotation.x = 0.15 * wind + Math.sin(t * 1.6 + k) * 0.12 * wind;
      c.rotation.y = Math.sin(t * 0.9 + k * 2) * 0.08;
    });
  }

  return { update };
}
