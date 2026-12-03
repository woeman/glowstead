// The farmer and her kelpie. Built from smooth simple shapes so they read clearly on a phone,
// with small idle movements: breathing, looking about, a tail that never stops.
import * as THREE from 'three';
import { contactShadow, bakeShallow } from './util.js';

function mat(color, rough = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
}

function part(geo, m, parent, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// A limb segment hanging down from a joint: a capsule of length len.
function limb(r, len, m, parent) {
  const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10);
  geo.translate(0, -len / 2, 0);
  return part(geo, m, parent);
}

function joint(parent, x, y, z) {
  const j = new THREE.Group();
  j.position.set(x, y, z);
  parent.add(j);
  return j;
}

// ---------------- The farmer ----------------
function buildFarmer() {
  const skin = mat('#c8916c', 0.7);
  const shirt = mat('#cdc0a0', 0.95);
  const shirtDark = mat('#b4a888', 0.95);
  const apron = mat('#7c7250', 0.95);
  const trousers = mat('#4f8a80', 0.9);
  const patchMat = mat('#3e6e66', 0.95);
  const boots = mat('#6a5644', 0.8);
  const hair = mat('#a8a49e', 0.9);
  const hatMat = mat('#7e765a', 0.95);
  const band = mat('#3a2c22', 0.8);
  const brass = mat('#a08040', 0.35, { metalness: 0.8 });
  const lens = mat('#5a8a8a', 0.1, { metalness: 0.4 });
  const packetCols = ['#c8406a', '#e0a02a', '#6a9a4a'].map((c) => mat(c, 0.7));

  const root = new THREE.Group();
  const hips = joint(root, 0, 0.92, 0);

  // Legs.
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = joint(hips, s * 0.1, 0, 0);
    limb(0.075, 0.46, trousers, hip);
    const knee = joint(hip, 0, -0.44, 0);
    limb(0.066, 0.44, trousers, knee);
    const boot = part(new THREE.BoxGeometry(0.12, 0.1, 0.26), boots, knee, 0, -0.43, 0.05);
    boot.geometry.translate(0, 0, 0);
    part(new THREE.CylinderGeometry(0.075, 0.08, 0.14, 10), boots, knee, 0, -0.36, 0);
    part(new THREE.TorusGeometry(0.07, 0.022, 6, 14), trousers, knee, 0, -0.28, 0).rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(0.09, 0.1, 0.02), patchMat, knee, s * 0.01, -0.02, 0.064);
    legs.push({ hip, knee });
  }

  // Torso: a tapered lathe shape for the shirt, an apron on the front.
  const torso = joint(hips, 0, 0.02, 0);
  const prof = [[0.0, 0], [0.165, 0], [0.17, 0.12], [0.16, 0.3], [0.18, 0.46], [0.15, 0.56], [0.06, 0.6], [0.0, 0.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = part(new THREE.LatheGeometry(prof, 20), shirt, torso);
  body.scale.set(1.12, 1, 0.78);
  const apronGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.62, 16, 1, true, -1.0, 2.0);
  const ap = part(apronGeo, apron, torso, 0, 0.1, 0.0);
  ap.scale.set(1.0, 1, 0.75);
  part(new THREE.BoxGeometry(0.2, 0.18, 0.02), apron, torso, 0, 0.46, 0.13);
  // A pocket with seed packets.
  part(new THREE.BoxGeometry(0.2, 0.1, 0.02), shirtDark, torso, 0, 0.02, 0.165);
  packetCols.forEach((m, k) => {
    const p = part(new THREE.BoxGeometry(0.05, 0.08, 0.01), m, torso, -0.06 + k * 0.06, 0.08, 0.172);
    p.rotation.z = (k - 1) * 0.15;
  });
  const skirt = part(new THREE.CylinderGeometry(0.2, 0.25, 0.42, 16, 1, true, -0.95, 1.9), apron, hips, 0, -0.2, 0.0);
  skirt.scale.set(1.0, 1, 0.78);
  part(new THREE.BoxGeometry(0.26, 0.12, 0.015), mat('#6e6646', 0.95), hips, 0, -0.17, 0.19);
  for (const [x, m] of [[-0.08, packetCols[2]], [0.09, packetCols[1]]]) part(new THREE.BoxGeometry(0.05, 0.07, 0.008), m, hips, x, -0.1, 0.198);
  // Apron straps.
  for (const s of [-1, 1]) {
    const st = part(new THREE.BoxGeometry(0.03, 0.2, 0.01), apron, torso, s * 0.08, 0.6, 0.11);
    st.rotation.z = s * 0.25;
  }
  // Belt.
  part(new THREE.TorusGeometry(0.17, 0.02, 6, 20), band, torso, 0, 0.02, 0).rotation.x = Math.PI / 2;

  // Arms: shirt to the elbow (rolled sleeves), then skin.
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = joint(torso, s * 0.2, 0.52, 0);
    limb(0.058, 0.3, shirt, sh);
    part(new THREE.TorusGeometry(0.058, 0.02, 6, 12), shirtDark, sh, 0, -0.28, 0).rotation.x = Math.PI / 2;
    const el = joint(sh, 0, -0.28, 0);
    limb(0.045, 0.27, skin, el);
    part(new THREE.SphereGeometry(0.05, 10, 8), skin, el, 0, -0.29, 0.01).scale.set(0.8, 1.1, 0.6);
    sh.rotation.z = s * 0.12;
    arms.push({ sh, el });
  }

  // Head and neck.
  const neck = joint(torso, 0, 0.58, 0.01);
  part(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), skin, neck, 0, 0.04, 0);
  const head = joint(neck, 0, 0.1, 0);
  const skull = part(new THREE.SphereGeometry(0.105, 20, 16), skin, head, 0, 0.1, 0.0);
  skull.scale.set(0.95, 1.08, 1);
  part(new THREE.SphereGeometry(0.02, 8, 6), skin, head, 0, 0.09, 0.105).scale.set(1, 1.2, 1.2);
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.022, 8, 6), skin, head, s * 0.1, 0.09, 0).scale.set(0.5, 1, 0.8);
    part(new THREE.SphereGeometry(0.011, 8, 6), mat('#2a2220', 0.4), head, s * 0.036, 0.12, 0.095);
  }
  // Smile lines and grey hair tied back under the hat.
  part(new THREE.TorusGeometry(0.03, 0.005, 4, 10, Math.PI), mat('#8a5040', 0.7), head, 0, 0.055, 0.098).rotation.z = Math.PI;
  const hairBack = part(new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, head, 0, 0.11, -0.015);
  hairBack.rotation.x = -0.35;
  part(new THREE.SphereGeometry(0.045, 10, 8), hair, head, 0, 0.08, -0.12);

  // Hat: a battered wide brim and a creased crown, goggles on the brim.
  const hat = joint(head, 0, 0.19, -0.005);
  hat.rotation.x = -0.12;
  const brim = part(new THREE.CylinderGeometry(0.22, 0.23, 0.012, 28), hatMat, hat);
  brim.scale.set(1, 1, 0.92);
  const crownProf = [[0.0, 0.13], [0.07, 0.125], [0.1, 0.1], [0.115, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const crown = part(new THREE.LatheGeometry(crownProf.reverse(), 18), hatMat, hat);
  crown.material = hatMat;
  part(new THREE.CylinderGeometry(0.117, 0.117, 0.03, 18, 1, true), band, hat, 0, 0.02, 0);
  // Goggles resting on the front of the hat band.
  for (const s of [-1, 1]) {
    const gg = part(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 14), brass, hat, s * 0.035, 0.03, 0.11);
    gg.rotation.x = Math.PI / 2 - 0.3;
    const l = part(new THREE.CircleGeometry(0.022, 14), lens, hat, s * 0.035, 0.035, 0.126);
    l.rotation.x = -0.3;
  }

  // Watering can in her left hand.
  const can = joint(arms[0].el, 0, -0.34, 0.06);
  const canMat = mat('#8a948c', 0.4, { metalness: 0.7 });
  part(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 14), canMat, can, 0, -0.1, 0);
  const spout = part(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 8), canMat, can, 0, -0.07, 0.11);
  spout.rotation.x = 1.0;
  part(new THREE.TorusGeometry(0.06, 0.008, 6, 12, Math.PI), canMat, can, 0, -0.02, 0).rotation.y = Math.PI / 2;

  return { root, hips, torso, head, neck, arms, legs, can };
}

// ---------------- The kelpie ----------------
function buildKelpie() {
  const coat = mat('#a4552e', 0.9);
  const tan = mat('#c8885a', 0.9);
  const dark = mat('#2a1c16', 0.5);
  const collar = mat('#3a6a8a', 0.6);

  const root = new THREE.Group();
  // Sitting: the body tilts up, hind legs folded under.
  const body = joint(root, 0, 0.26, 0);
  body.rotation.x = 0.4;
  const chest = part(new THREE.CapsuleGeometry(0.11, 0.3, 6, 14), coat, body, 0, 0.18, 0);
  chest.scale.set(0.95, 1, 1.05);
  part(new THREE.SphereGeometry(0.1, 12, 10), tan, body, 0, 0.3, 0.07).scale.set(0.8, 1, 0.6);
  // Haunches.
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.1, 12, 10), coat, root, s * 0.08, 0.12, -0.08).scale.set(0.7, 0.9, 1.3);
    const foot = part(new THREE.CapsuleGeometry(0.03, 0.1, 4, 8), tan, root, s * 0.08, 0.03, 0.04);
    foot.rotation.x = Math.PI / 2;
  }
  // Front legs, straight down.
  for (const s of [-1, 1]) {
    const leg = joint(root, s * 0.06, 0.42, 0.13);
    limb(0.03, 0.42, coat, leg);
    part(new THREE.SphereGeometry(0.034, 8, 6), tan, leg, 0, -0.41, 0.02).scale.set(1, 0.6, 1.4);
  }
  part(new THREE.TorusGeometry(0.07, 0.015, 6, 16), collar, root, 0, 0.52, 0.1).rotation.x = Math.PI / 2 - 0.4;

  // Head with a long snout and big upright ears.
  const neck = joint(root, 0, 0.54, 0.1);
  const head = joint(neck, 0, 0.06, 0.02);
  part(new THREE.SphereGeometry(0.085, 14, 12), coat, head, 0, 0.03, 0).scale.set(0.9, 0.9, 1);
  const snout = part(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 10), tan, head, 0, 0.0, 0.1);
  snout.rotation.x = Math.PI / 2;
  part(new THREE.SphereGeometry(0.018, 8, 6), dark, head, 0, 0.01, 0.17);
  for (const s of [-1, 1]) {
    const ear = part(new THREE.ConeGeometry(0.035, 0.11, 6), coat, head, s * 0.045, 0.12, -0.01);
    ear.rotation.z = -s * 0.25;
    part(new THREE.SphereGeometry(0.012, 8, 6), dark, head, s * 0.035, 0.05, 0.07);
  }
  // Tail, curving out behind along the ground.
  const tailRoot = joint(root, 0, 0.08, -0.18);
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.04, -0.03, -0.12), new THREE.Vector3(0.14, -0.05, -0.22), new THREE.Vector3(0.28, -0.04, -0.26)]);
  part(new THREE.TubeGeometry(tailCurve, 12, 0.025, 6), coat, tailRoot);
  return { root, head, neck, tailRoot };
}

export function createCharacters(scene, L) {
  const farmer = buildFarmer();
  farmer.root.position.set(L.farmer.x, 0, L.farmer.z);
  farmer.root.rotation.y = L.farmer.ry;
  scene.add(farmer.root);
  // Anything the animation moves directly stays its own mesh; the rest is merged to save draw calls.
  const keepRefs = (rig) => Object.values(rig).flat().forEach((o) => { if (o && o.isMesh) o.userData.keep = true; });
  keepRefs(farmer);
  bakeShallow(farmer.root);
  contactShadow(scene, L.farmer.x, L.farmer.z, 0.45, 0.45, 0.6);

  const dog = buildKelpie();
  dog.root.position.set(L.dog.x, 0, L.dog.z);
  dog.root.rotation.y = L.dog.ry;
  scene.add(dog.root);
  keepRefs(dog);
  bakeShallow(dog.root);
  contactShadow(scene, L.dog.x, L.dog.z, 0.35, 0.4, 0.55);

  // Every so often the farmer tips the can over the nearest bed.
  function update(t, { night }) {
    const breath = Math.sin(t * 1.6) * 0.01;
    farmer.torso.scale.set(1, 1 + breath, 1 + breath);
    // A slow look around, with a longer look at the crops.
    farmer.neck.rotation.y = Math.sin(t * 0.35) * 0.5;
    farmer.neck.rotation.x = 0.1 + Math.sin(t * 0.21) * 0.08;
    const cycle = (t % 14) / 14;
    const pour = cycle > 0.55 && cycle < 0.8 ? Math.sin(((cycle - 0.55) / 0.25) * Math.PI) : 0;
    farmer.arms[0].sh.rotation.x = -0.25 - pour * 0.9;
    farmer.arms[0].el.rotation.x = -0.5 + pour * 0.3;
    farmer.can.rotation.x = pour * 0.9;
    farmer.arms[1].sh.rotation.x = Math.sin(t * 0.8) * 0.05;
    farmer.arms[1].el.rotation.x = -0.15;
    farmer.torso.rotation.x = pour * 0.15;
    // Weight shifts from foot to foot.
    farmer.hips.rotation.z = Math.sin(t * 0.3) * 0.025;

    // The dog: ears up, head following something only she can see, tail sweeping the dirt.
    dog.neck.rotation.y = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 2.3) * 0.1;
    dog.head.rotation.x = -0.2 + Math.sin(t * 0.5) * 0.15 - night * 0.2;
    dog.head.rotation.z = Math.sin(t * 0.4) * 0.15;
    dog.tailRoot.rotation.y = Math.sin(t * 7) * 0.45;
  }

  return { update };
}
