// Mabel, the farm's old reactor. Just a machine: a squat riveted steel drum with a domed top,
// a louvred vent that glows when she runs, two fuel gauges, a red valve wheel and pipes into the ground.
import * as THREE from 'three';
import { contactShadow, bakeGroup } from './util.js';
import { dress } from './phototex.js';

const R_BODY = 0.82;
const BASE = 0.14; // top of the concrete pad
const WALL = 1.95;
const TIER = 0.66; // the lower, slightly fatter ring of plates
const TIER_OUT = 0.045; // height of the straight wall
const FRONT = 0.3; // the side that faces the camera at the start

// A point on Mabel's wall, at angle a (0 faces +z) and height y.
function onWall(a, y, out = 0) {
  return new THREE.Vector3(Math.sin(a) * (R_BODY + out), y, Math.cos(a) * (R_BODY + out));
}

export function createMabel(scene, T, at) {
  const g = new THREE.Group();
  const Y = at.y || 0; // she stands on the ground where she is (scene3d gives the height)
  g.position.set(at.x, Y, at.z);
  scene.add(g);
  const add = (mesh, parent = g, cast = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---- Materials ----
  const steel = new THREE.MeshStandardMaterial({
    map: T.steel.map, bumpMap: T.steel.bump, bumpScale: 1.6, roughnessMap: T.steelRough,
    color: '#c4c6c0', roughness: 0.82, metalness: 0.28,
  });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#3a3c3a', roughness: 0.55, metalness: 0.75, roughnessMap: T.steelRough });
  const rusty = new THREE.MeshStandardMaterial({ color: '#7d5440', roughness: 0.85, metalness: 0.45, roughnessMap: T.steelRough });
  const brass = new THREE.MeshStandardMaterial({ color: '#b08a4a', roughness: 0.35, metalness: 0.9 });
  const redPaint = new THREE.MeshStandardMaterial({ color: '#a8302a', roughness: 0.55, metalness: 0.3, roughnessMap: T.steelRough });
  const iron = new THREE.MeshStandardMaterial({ map: T.iron.map, bumpMap: T.iron.bump, bumpScale: 1, roughness: 0.75, metalness: 0.5, side: THREE.DoubleSide });
  const concrete = new THREE.MeshStandardMaterial({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 1, color: '#8a8074', roughness: 0.95 });
  const ventMat = new THREE.MeshStandardMaterial({ color: '#201610', emissive: '#ff9a3a', emissiveIntensity: 2, roughness: 0.5 });
  const dialMat = new THREE.MeshStandardMaterial({ map: T.dial, roughness: 0.5, emissive: '#ffd9a0', emissiveMap: T.dial, emissiveIntensity: 0 });
  const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.1, envMapIntensity: 2.2, depthWrite: false });
  // Old copper for the two big pipes; the brass and red paint take their photos once they load.
  const copper = new THREE.MeshStandardMaterial({ color: '#a8643e', roughness: 0.45, metalness: 0.85 });
  dress(copper, 'copper', { repeat: [4, 0.22], tint: '#f0d8c8', bumpScale: 1, roughness: 0.42 });
  dress(brass, 'brass', { tint: '#f4e4c4', roughness: 0.32 });
  dress(redPaint, 'red-drum', { tint: '#f0d0c8', bumpScale: 0.8 });
  const needleMat = new THREE.MeshStandardMaterial({ color: '#b2281e', roughness: 0.5 });

  // ---- Concrete pad, a little cracked ----
  // A square slab, chipped at the corners, with a crack across it.
  const padGeo = new THREE.BoxGeometry(2.9, BASE, 2.6, 12, 1, 12);
  const pp = padGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const z = pp.getZ(i);
    const corner = Math.max(0, Math.abs(x) / 1.45 + Math.abs(z) / 1.3 - 1.75);
    pp.setX(i, x * (1 - corner * 0.12));
    pp.setZ(i, z * (1 - corner * 0.12));
    if (pp.getY(i) > 0) pp.setY(i, BASE / 2 - corner * 0.06 - Math.max(0, 0.02 - Math.abs(x * 0.4 + z - 0.3) * 0.08));
  }
  padGeo.computeVertexNormals();
  const pad = add(new THREE.Mesh(padGeo, concrete), g, false);
  pad.position.y = BASE / 2;
  pad.rotation.y = FRONT - 0.2;
  contactShadow(g, 0, 0, 2.1, 2.0, 0.5, FRONT - 0.2);

  // ---- The body: a straight wall, a lip, then a shallow dome ----
  const prof = [];
  prof.push(new THREE.Vector2(R_BODY + TIER_OUT + 0.04, 0));
  prof.push(new THREE.Vector2(R_BODY + TIER_OUT + 0.04, 0.06));
  for (let i = 0; i <= 5; i++) prof.push(new THREE.Vector2(R_BODY + TIER_OUT, 0.06 + (i / 5) * (TIER - 0.06)));
  // The step where the upper ring of plates sits inside the lower one.
  prof.push(new THREE.Vector2(R_BODY + TIER_OUT + 0.025, TIER + 0.005));
  prof.push(new THREE.Vector2(R_BODY + TIER_OUT + 0.025, TIER + 0.04));
  prof.push(new THREE.Vector2(R_BODY, TIER + 0.045));
  for (let i = 1; i <= 12; i++) prof.push(new THREE.Vector2(R_BODY, TIER + 0.045 + (i / 12) * (WALL - TIER - 0.045)));
  prof.push(new THREE.Vector2(R_BODY + 0.03, WALL + 0.01));
  prof.push(new THREE.Vector2(R_BODY + 0.03, WALL + 0.05));
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    prof.push(new THREE.Vector2(Math.cos(a) * R_BODY + 0.0001, WALL + 0.05 + Math.sin(a) * 0.42));
  }
  // Start the wrap so the stencilled name sits to the left of the front.
  const body = add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64, FRONT - 0.15 - 0.13 * Math.PI * 2, Math.PI * 2), steel));
  body.position.y = BASE;

  // Riveted seam bands.
  const rivetGeo = new THREE.SphereGeometry(0.014, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  rivetGeo.rotateX(Math.PI / 2);
  const rivetSpots = [];
  for (const [y, out] of [[BASE + TIER + 0.02, TIER_OUT + 0.03], [BASE + 1.32, 0], [BASE + WALL - 0.02, 0]]) {
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(R_BODY + out + 0.006, 0.018, 6, 72), darkSteel), g, false);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    for (let k = 0; k < 64; k++) rivetSpots.push([(k / 64) * Math.PI * 2, y + 0.045, out]);
    for (let k = 0; k < 64; k++) rivetSpots.push([(k / 64) * Math.PI * 2 + 0.05, y - 0.045, out]);
  }
  for (let k = 0; k < 64; k++) rivetSpots.push([(k / 64) * Math.PI * 2, BASE + 0.1, TIER_OUT]);
  // Vertical seams where the plates were joined, a line of rivets down each one.
  const seams = [FRONT + 0.78, FRONT + 2.3, FRONT + 3.7, FRONT + 5.1];
  for (const a of seams) {
    for (let y = 0.16; y < TIER - 0.05; y += 0.075) rivetSpots.push([a + 0.35, BASE + y, TIER_OUT]);
    for (let y = TIER + 0.12; y < WALL - 0.06; y += 0.075) rivetSpots.push([a, BASE + y, 0]);
    const strap = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, WALL - TIER - 0.08, 0.012), steel), g, false);
    strap.position.copy(onWall(a, BASE + (WALL + TIER) / 2, 0.004));
    strap.rotation.y = a;
  }
  const rivets = new THREE.InstancedMesh(rivetGeo, darkSteel, rivetSpots.length);
  const m4 = new THREE.Matrix4();
  rivetSpots.forEach(([a, y, out], i) => {
    const p = onWall(a, y, 0.005 + (out || 0));
    m4.makeRotationY(a).setPosition(p);
    rivets.setMatrixAt(i, m4);
  });
  g.add(rivets);

  // Four short steel feet poking out under the lip.
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), darkSteel));
    foot.position.copy(onWall(a, BASE + 0.05, 0.08 + TIER_OUT));
    foot.rotation.y = a;
  }

  // ---- A patch of corrugated iron, bent round the wall and screwed on ----
  function patch(a, y, w, h) {
    const geo = new THREE.PlaneGeometry(w, h, 24, 1);
    const p = geo.attributes.position;
    const pitch = 0.07;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const rr = R_BODY + 0.02 + Math.sin((x / pitch) * Math.PI * 2) * 0.01;
      const th = x / R_BODY;
      p.setXYZ(i, Math.sin(th) * rr, p.getY(i), Math.cos(th) * rr - R_BODY);
    }
    geo.computeVertexNormals();
    const m = add(new THREE.Mesh(geo, iron));
    const pos = onWall(a, y);
    m.position.copy(pos);
    m.rotation.y = a;
    return m;
  }
  patch(FRONT - 0.9, BASE + 0.5, 0.5, 0.5);
  patch(FRONT + 2.6, BASE + 0.3, 0.5, 0.38);

  // ---- The vent: a housing with louvres and a warm glow behind ----
  const vent = new THREE.Group();
  vent.position.copy(onWall(FRONT + 0.3, BASE + 0.36, TIER_OUT - 0.03));
  vent.scale.set(1.15, 1.25, 1);
  vent.rotation.y = FRONT + 0.3;
  g.add(vent);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.1), darkSteel), vent).position.z = 0.03;
  const glowPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), ventMat);
  glowPanel.position.z = 0.081;
  vent.add(glowPanel);
  for (let k = 0; k < 6; k++) {
    const slat = add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.012, 0.07), darkSteel), vent, false);
    slat.position.set(0, -0.13 + k * 0.052, 0.11);
    slat.rotation.x = 0.7;
  }
  // Frame around the louvres.
  for (const [w, h, x, y] of [[0.62, 0.04, 0, 0.19], [0.62, 0.04, 0, -0.19], [0.04, 0.42, 0.29, 0], [0.04, 0.42, -0.29, 0]]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), darkSteel), vent, false).position.set(x, y, 0.12);
  }
  const ventGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffa04a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  ventGlow.position.set(0, 0, 0.45);
  ventGlow.scale.set(2.2, 1.5, 1);
  vent.add(ventGlow);

  // ---- Two gauges with glass faces on a little backing plate ----
  const needles = [];
  const gaugeA = FRONT - 0.45;
  const plate = add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.3, 0.03), darkSteel));
  plate.position.copy(onWall(gaugeA, BASE + 0.4, TIER_OUT));
  plate.rotation.y = gaugeA;
  [-0.16, 0.16].forEach((dx) => {
    const gg = new THREE.Group();
    gg.userData.keep = true;
    plate.add(gg);
    gg.position.set(dx, 0, 0.02);
    const housing = add(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.06, 32), brass), gg, false);
    housing.rotation.x = Math.PI / 2;
    housing.position.z = 0.02;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.098, 32), dialMat);
    face.position.z = 0.051;
    gg.add(face);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.082, 0.004), needleMat);
    needle.geometry.translate(0, 0.036, 0);
    needle.position.z = 0.056;
    gg.add(needle);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 8), darkSteel);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.058;
    gg.add(hub);
    needles.push(needle);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 8, 0, Math.PI * 2, 0, 0.5), glass);
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.012;
    gg.add(lens);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.012, 8, 32), brass);
    bezel.position.z = 0.054;
    gg.add(bezel);
  });

  // ---- Two big flanged pipes elbowing out of the side and down into the ground, a red valve wheel on the lower ----
  const valveA = FRONT - 1.35;
  const side = new THREE.Group();
  side.position.copy(onWall(valveA, 0, 0));
  side.rotation.y = valveA;
  g.add(side);
  const flange = (r, x, y, z, axis) => {
    const f = add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.045, r + 0.045, 0.045, 18), rusty), side, false);
    f.position.set(x, y, z);
    if (axis === 'z') f.rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), darkSteel);
      const ang = (k / 6) * Math.PI * 2;
      if (axis === 'z') bolt.position.set(x + Math.cos(ang) * (r + 0.028), y + Math.sin(ang) * (r + 0.028), z), bolt.rotation.x = Math.PI / 2;
      else bolt.position.set(x + Math.cos(ang) * (r + 0.028), y, z + Math.sin(ang) * (r + 0.028));
      side.add(bolt);
    }
  };
  let valveAt = null;
  for (const [y, r, reach] of [[BASE + 1.45, 0.075, 0.55], [BASE + 0.86, 0.085, 0.85]]) {
    // Out from the wall, a tight elbow, then straight down into the dirt.
    const bend = 0.16;
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(new THREE.Vector3(0, y, -0.02), new THREE.Vector3(0, y, reach - bend)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y, reach - bend), new THREE.Vector3(0, y, reach), new THREE.Vector3(0, y - bend, reach)));
    path.add(new THREE.LineCurve3(new THREE.Vector3(0, y - bend, reach), new THREE.Vector3(0, -0.25, reach)));
    add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, r, 14), copper), side);
    flange(r, 0, y, 0.04, 'z');
    flange(r, 0, y, reach * 0.5, 'z');
    flange(r, 0, 0.08, reach, 'y');
    if (r > 0.08) valveAt = new THREE.Vector3(0.0, y, reach * 0.5);
  }
  // Join the two downpipes where they meet the ground with a little concrete footing.
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), concrete), side, false).position.set(0, 0.06, 0.85);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.36), concrete), side, false).position.set(0, 0.05, 0.55);
  const wheel = new THREE.Group();
  wheel.userData.keep = true;
  wheel.position.copy(valveAt).add(new THREE.Vector3(-0.17, 0, 0));
  wheel.rotation.y = -Math.PI / 2;
  side.add(wheel);
  const stem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), darkSteel), side, false);
  stem.position.copy(valveAt).add(new THREE.Vector3(-0.09, 0, 0));
  stem.rotation.z = Math.PI / 2;
  add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 28), redPaint), wheel);
  for (let k = 0; k < 4; k++) {
    const spoke = add(new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.02, 0.016), redPaint), wheel, false);
    spoke.rotation.z = (k / 4) * Math.PI;
  }
  const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), darkSteel), wheel, false);
  hub.rotation.x = Math.PI / 2;

  // ---- A yellow warning plate, screwed on and a bit bent ----
  const signTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#d8b832'; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#2a2416'; x.lineWidth = 8; x.strokeRect(10, 10, 236, 140);
    x.fillStyle = '#2a2416'; x.font = 'bold 50px Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('CAUTION:', 128, 72); x.fillText('MAY HUM', 128, 128);
    x.globalAlpha = 0.35; x.fillStyle = '#7a4a20';
    for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 256, Math.random() * 160, 2 + Math.random() * 8, 2 + Math.random() * 10);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const caution = add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, metalness: 0.3 })), g, false);
  caution.position.copy(onWall(FRONT + 1.05, BASE + 1.15, 0.012));
  caution.rotation.y = FRONT + 1.05;

  // ---- Pipes running out and down into the ground ----
  const pipeA = FRONT + 1.95;
  [[BASE + 0.55, 0.06, 0], [BASE + 0.3, 0.045, 0.28]].forEach(([y, r, da]) => {
    const a = pipeA + da;
    const s = onWall(a, y, -0.02);
    const out = onWall(a, y, 0.35);
    const down = onWall(a, 0.1, 0.5);
    const under = onWall(a, -0.3, 0.55);
    const curve = new THREE.CatmullRomCurve3([s, onWall(a, y, 0.2), out, onWall(a, y - 0.15, 0.48), down, under], false, 'centripetal');
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, r, 10), rusty));
    for (const p of [onWall(a, y, 0.04), onWall(a, 0.06, 0.5)]) {
      const fl = add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.03, 14), darkSteel), g, false);
      fl.position.copy(p);
      if (p.y > 0.2) { fl.rotation.set(Math.PI / 2, 0, 0); fl.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), a); }
    }
  });

  // ---- Chimney with a rain cap ----
  const chimX = -0.32;
  const chimZ = -0.22;
  const roofY = BASE + WALL + 0.3;
  const flue = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.8, 16), darkSteel));
  flue.position.set(chimX, roofY + 0.36, chimZ);
  const collar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 16), rusty), g, false);
  collar.position.set(chimX, roofY + 0.0, chimZ);
  const capCone = add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.1, 18), darkSteel));
  capCone.position.set(chimX, roofY + 0.86, chimZ);
  for (let k = 0; k < 3; k++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.09, 0.01), darkSteel);
    const a = (k / 3) * Math.PI * 2;
    leg.position.set(chimX + Math.cos(a) * 0.07, roofY + 0.79, chimZ + Math.sin(a) * 0.07);
    g.add(leg);
  }
  const chimneyTop = new THREE.Vector3(at.x + chimX, Y + roofY + 0.95, at.z + chimZ);

  // A hatch on the dome, with a handle.
  // A big bolted manway on the dome: a short neck, a flange ring of bolts and a domed lid.
  const hatch = new THREE.Group();
  hatch.position.set(0.22, BASE + WALL + 0.3, 0.18);
  hatch.rotation.set(0.2, 0, -0.18);
  g.add(hatch);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.2, 28), steel), hatch).position.y = 0.05;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28), darkSteel), hatch).position.y = 0.17;
  const lid = add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 8, 0, Math.PI * 2, 0, 0.45), steel), hatch);
  lid.position.y = 0.19 - 0.34 * Math.cos(0.45);
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6), darkSteel);
    bolt.position.set(Math.cos(ang) * 0.32, 0.2, Math.sin(ang) * 0.32);
    hatch.add(bolt);
  }
  const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), brass), hatch, false);
  handle.position.y = 0.2;

  // A cable to each row of beds, half buried in the dirt.
  const cableMat = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: 0.6 });
  for (const target of at.cableTo || []) {
    const s = onWall(FRONT + 1.6, BASE + 0.2, TIER_OUT + 0.02);
    const pts = [s, onWall(FRONT + 1.6, 0.06, 0.25), new THREE.Vector3((target.x - at.x) * 0.5, 0.02, (target.z - at.z) * 0.5 + 0.2), new THREE.Vector3(target.x - at.x, 0.12, target.z - at.z)];
    const tube = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 6), cableMat));
    tube.castShadow = true;
  }

  // ---- Light and tap target ----
  const light = new THREE.PointLight('#ffa64a', 0, 22, 1.6);
  light.position.copy(onWall(FRONT + 0.3, BASE + 0.4, 0.9)).add(g.position);
  scene.add(light);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(at.x, Y + 1.5, at.z);
  hit.userData = { kind: 'reactor' };
  scene.add(hit);

  bakeGroup(g);

  function update(t, { dormant, fuelFrac, night, wake }) {
    const pulse = 0.92 + 0.08 * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 5.3);
    const glowAmt = dormant ? 0 : (0.35 + 0.65 * fuelFrac) * pulse;
    light.intensity = glowAmt * (1.2 + 12 * night) + wake * 40;
    ventMat.emissiveIntensity = dormant ? 0.02 : 1 + 2.4 * glowAmt + wake * 6;
    ventGlow.material.opacity = Math.min(1, glowAmt * (0.12 + 0.6 * night) + wake);
    ventGlow.scale.set(2.2 + wake * 8, 1.5 + wake * 6, 1);
    dialMat.emissiveIntensity = dormant ? 0 : night * 0.35;
    // Gauge 1 shows fuel; gauge 2 is the "hum", which wobbles about.
    const fuelRot = Math.PI * 0.65 * (1 - 2 * fuelFrac);
    needles[0].rotation.z = fuelRot + Math.sin(t * 3) * 0.01;
    needles[1].rotation.z = dormant ? Math.PI * 0.65 : -0.3 + Math.sin(t * 0.9) * 0.25 + Math.sin(t * 7.1) * 0.03;
    wheel.rotation.z = wake ? -wake * 3 : wheel.rotation.z;
  }

  return { group: g, hit, update, chimneyTop };
}
