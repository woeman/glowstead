// Mabel, the farm's old reactor. Just a machine: a squat riveted steel drum with a domed top,
// a louvred vent that glows when she runs, two fuel gauges, a red valve wheel and pipes into the ground.
import * as THREE from 'three';
import { contactShadow } from './util.js';

const R_BODY = 0.82;
const BASE = 0.14; // top of the concrete pad
const WALL = 1.55; // height of the straight wall
const FRONT = 0.3; // the side that faces the camera at the start

// A point on Mabel's wall, at angle a (0 faces +z) and height y.
function onWall(a, y, out = 0) {
  return new THREE.Vector3(Math.sin(a) * (R_BODY + out), y, Math.cos(a) * (R_BODY + out));
}

export function createMabel(scene, T, at) {
  const g = new THREE.Group();
  g.position.set(at.x, 0, at.z);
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
    color: '#a08c7c', roughness: 0.8, metalness: 0.5,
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
  const needleMat = new THREE.MeshStandardMaterial({ color: '#b2281e', roughness: 0.5 });

  // ---- Concrete pad, a little cracked ----
  const pad = add(new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.36, BASE, 40), concrete), g, false);
  pad.position.y = BASE / 2;
  contactShadow(g, 0, 0, 1.9, 1.9, 0.5);

  // ---- The body: a straight wall, a lip, then a shallow dome ----
  const prof = [];
  prof.push(new THREE.Vector2(R_BODY + 0.05, 0));
  prof.push(new THREE.Vector2(R_BODY + 0.05, 0.08));
  for (let i = 0; i <= 12; i++) prof.push(new THREE.Vector2(R_BODY, 0.08 + (i / 12) * (WALL - 0.08)));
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
  for (const y of [BASE + 0.5, BASE + 1.0, BASE + WALL - 0.02]) {
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(R_BODY + 0.006, 0.016, 6, 72), darkSteel), g, false);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    for (let k = 0; k < 56; k++) rivetSpots.push([(k / 56) * Math.PI * 2, y + 0.04]);
  }
  for (let k = 0; k < 14; k++) for (const y of [0.25, 0.75, 1.25]) rivetSpots.push([(k / 14) * Math.PI * 2 + 0.11, BASE + y]);
  const rivets = new THREE.InstancedMesh(rivetGeo, darkSteel, rivetSpots.length);
  const m4 = new THREE.Matrix4();
  rivetSpots.forEach(([a, y], i) => {
    const p = onWall(a, y, 0.005);
    m4.makeRotationY(a).setPosition(p);
    rivets.setMatrixAt(i, m4);
  });
  g.add(rivets);

  // Four short steel feet poking out under the lip.
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), darkSteel));
    foot.position.copy(onWall(a, BASE + 0.05, 0.08));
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
  vent.position.copy(onWall(FRONT + 0.3, BASE + 0.34, -0.02));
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
  plate.position.copy(onWall(gaugeA, BASE + 0.36, 0.0));
  plate.rotation.y = gaugeA;
  [-0.16, 0.16].forEach((dx) => {
    const gg = new THREE.Group();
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

  // ---- Red valve wheel on a stub pipe ----
  const valveA = FRONT - 1.25;
  const stub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), rusty));
  stub.position.copy(onWall(valveA, BASE + 0.66, 0.1));
  stub.rotation.set(Math.PI / 2, 0, 0);
  stub.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), valveA);
  const wheel = new THREE.Group();
  wheel.position.copy(onWall(valveA, BASE + 0.66, 0.22));
  wheel.rotation.y = valveA;
  g.add(wheel);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 28), redPaint), wheel);
  for (let k = 0; k < 3; k++) {
    const spoke = add(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.018, 0.016), redPaint), wheel, false);
    spoke.rotation.z = (k / 3) * Math.PI;
  }
  const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), darkSteel), wheel, false);
  hub.rotation.x = Math.PI / 2;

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
  const roofY = BASE + WALL + 0.32;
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
  const chimneyTop = new THREE.Vector3(at.x + chimX, roofY + 0.95, at.z + chimZ);

  // A hatch on the dome, with a handle.
  const hatch = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 24), darkSteel));
  hatch.position.set(0.25, BASE + WALL + 0.38, 0.2);
  hatch.rotation.set(0.25, 0, -0.22);
  const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), brass), hatch, false);
  handle.position.y = 0.03;

  // A cable to each row of beds, half buried in the dirt.
  const cableMat = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: 0.6 });
  for (const target of at.cableTo || []) {
    const s = onWall(FRONT + 1.6, BASE + 0.2, 0.02);
    const pts = [s, onWall(FRONT + 1.6, 0.06, 0.25), new THREE.Vector3((target.x - at.x) * 0.5, 0.02, (target.z - at.z) * 0.5 + 0.2), new THREE.Vector3(target.x - at.x, 0.12, target.z - at.z)];
    const tube = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 6), cableMat));
    tube.castShadow = true;
  }

  // ---- Light and tap target ----
  const light = new THREE.PointLight('#ffa64a', 0, 22, 1.6);
  light.position.copy(onWall(FRONT + 0.3, BASE + 0.4, 0.9)).add(g.position);
  scene.add(light);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(at.x, 1.2, at.z);
  hit.userData = { kind: 'reactor' };
  scene.add(hit);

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
