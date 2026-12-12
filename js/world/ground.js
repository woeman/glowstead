// The land: red dirt plains, the healed green paddock, rocks, grass that moves in the wind,
// spinifex and saltbush, dead gums and far-off mesas.
import * as THREE from 'three';
import { dress, loadPhoto, cardsFor } from './phototex.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, contactShadow, canvasTex } from './util.js';
import { SCENERY } from './quality.js';

// Areas to keep clear of plants (the field, Mabel, the house, the tank).
export function isClear(x, z, layout) {
  const { fence, mabel, house, tank } = layout;
  if (x > fence.x0 - 0.35 && x < fence.x1 + 0.35 && z > fence.z0 - 0.35 && z < fence.z1 + 0.35) return false;
  if (Math.hypot(x - mabel.x, z - mabel.z) < 1.9) return false;
  // The house is turned, so test in its own frame. Its front (with the verandah) faces +z.
  const dx = x - house.x;
  const dz = z - house.z;
  const c = Math.cos(house.ry || 0);
  const s = Math.sin(house.ry || 0);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (lx > -6.9 && lx < 6.9 && lz > -6.6 && lz < 8.2) return false;
  if (Math.hypot(x - tank.x, z - tank.z) < 1.6) return false;
  // The open ground grows its own grass, tile by tile, so keep the scattered grass off it.
  if (layout.field && inField(x, z, layout.field, 0.2)) return false;
  // The back yard: keep the path and its outdoor rooms clear.
  if (layout.yard) {
    const P = layout.yard.path;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i];
      const bx = P[i + 1][0] - ax;
      const bz = P[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 1.7) return false;
    }
    for (const [cx, cz, r] of layout.yard.spots) if (Math.hypot(x - cx, z - cz) < r) return false;
  }
  return true;
}

// The open ground's tiles: the centre of tile i, and whether a point is on the block of tiles.
export function fieldSpot(i, F) {
  return { x: F.x0 + (i % F.cols) * F.step, z: F.z0 + Math.floor(i / F.cols) * F.step };
}
export function inField(x, z, F, pad = 0) {
  const rows = Math.ceil(36 / F.cols);
  const h = F.size / 2 + pad;
  return x > F.x0 - h && x < F.x0 + (F.cols - 1) * F.step + h && z > F.z0 - h && z < F.z0 + (rows - 1) * F.step + h;
}

// How healed the land is here, 0 (dead) to 1 (lush), with a ragged edge.
// The green reaches well past the fence now, out over the open ground, so there's room to grow.
export const HEAL = { x: 4, z: -0.2, rx: 17, rz: 10 };
export function healedAt(x, z) {
  const d = Math.hypot((x - HEAL.x) / HEAL.rx, (z - HEAL.z) / HEAL.rz);
  return 1 - Math.min(1, Math.max(0, (d - 0.72 - fbm(x * 0.25, z * 0.25) * 0.18) / 0.32));
}

// Sand dunes out past the farm: long wind-combed ridges with soft crests, growing taller with distance.
export function duneAt(x, z) {
  const d = Math.hypot(x - 1, z);
  let k = Math.min(1, Math.max(0, (d - 45) / 45));
  if (k <= 0) return 0;
  k = k * k * (3 - 2 * k);
  const u = x * 0.8 + z * 0.6 + fbm(x * 0.02, z * 0.02, 2) * 30;
  const ridge = Math.pow(1 - Math.abs(Math.sin(u * 0.085)), 2.2);
  const size = 2.5 + (fbm(x * 0.012 + 4, z * 0.012, 2) * 0.5 + 0.5) * 5;
  return k * ridge * size;
}

export function heightAt(x, z) {
  const d = Math.hypot((x - 2) / 18, z / 9);
  const flat = Math.min(1, Math.max(0, (d - 0.9) / 1.5));
  let y = fbm(x * 0.045, z * 0.045, 4) * 1.6 * flat + fbm(x * 0.4, z * 0.4, 2) * 0.05;
  const creek = Math.abs(z - 10 - Math.sin(x * 0.12) * 2.5);
  if (creek < 1.8) y -= (1.8 - creek) * 0.32;
  return y + duneAt(x, z);
}

// One clump of grass blades as geometry, coloured from base to tip.
function clumpGeometry(R, blades, hMin, hMax, base, tip, spread = 0.06, width = 0.014) {
  const pos = [];
  const col = [];
  const idx = [];
  const cBase = new THREE.Color(base);
  const cTip = new THREE.Color(tip);
  const c = new THREE.Color();
  for (let b = 0; b < blades; b++) {
    const a = R() * Math.PI * 2;
    const r = R() * spread;
    const x0 = Math.cos(a) * r;
    const z0 = Math.sin(a) * r;
    const h = hMin + R() * (hMax - hMin);
    const lean = 0.25 + R() * 0.55;
    const dirA = a + (R() - 0.5) * 0.8;
    const dx = Math.cos(dirA);
    const dz = Math.sin(dirA);
    const px = -dz;
    const pz = dx;
    const start = pos.length / 3;
    const SEG = 3;
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG;
      const w = width * (1 - t * 0.95);
      const bend = lean * t * t * h;
      const cx = x0 + dx * bend;
      const cz = z0 + dz * bend;
      const cy = h * t * (1 - lean * 0.25 * t);
      pos.push(cx - px * w, cy, cz - pz * w, cx + px * w, cy, cz + pz * w);
      c.copy(cBase).lerp(cTip, Math.pow(t, 0.8));
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    for (let s = 0; s < SEG; s++) {
      const i = start + s * 2;
      idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Point normals up so blades light softly like real grass rather than flat cards.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.95, n.getZ(i) * 0.3);
  return g;
}

// Grass sways with a gentle wind, done on the graphics card so it's cheap.
function windMaterial(params, windU) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, ...params });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windU.uTime;
    sh.uniforms.uWind = windU.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hh = max(position.y, 0.0);
      float gust = sin(uTime * 0.6 + ip.x * 0.08) * 0.5 + 0.5;
      float sway = sin(uTime * 2.1 + ip.x * 0.9 + ip.z * 0.6) * (0.35 + gust * 0.65) * uWind;
      transformed.x += sway * hh * hh * 2.2;
      transformed.z += cos(uTime * 1.7 + ip.z * 0.8) * 0.4 * uWind * hh * hh * 1.4;`,
    );
  };
  return m;
}

// A 1 px mid-grey, for photo slots in a shader before the photo arrives.
let grey = null;
function greyTex() {
  if (!grey) { grey = new THREE.DataTexture(new Uint8Array([107, 107, 107, 255]), 1, 1); grey.needsUpdate = true; }
  return grey;
}
// A seamless photo as a repeating texture (null if it can't load).
function photoTex(name) {
  return loadPhoto(name).then((img) => {
    if (!img) return null;
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
}
// A soft round fade, white in the middle to black at the rim, as an alpha map for ground decals.
function radialFade() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#ddd'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createGround(scene, T, layout) {
  const R = rng(1234);
  const windU = { uTime: { value: 0 }, uWind: { value: 1 } };

  // ---- The ground itself ----
  const geo = new THREE.PlaneGeometry(320, 320, 170, 170);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const cols = [];
  const red = new THREE.Color('#c98a62');
  const redDeep = new THREE.Color('#a8603e');
  const ochre = new THREE.Color('#d6a676');
  const green = new THREE.Color('#7f9a4a');
  const greenDeep = new THREE.Color('#5e7a36');
  const dryGrass = new THREE.Color('#b09a5e');
  const sand = new THREE.Color('#e2c9a2');
  const duneCol = new THREE.Color('#e08a4e');
  const c = new THREE.Color();
  const c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, heightAt(x, z));
    const n1 = fbm(x * 0.06, z * 0.06, 4) * 0.5 + 0.5;
    const n2 = fbm(x * 0.35 + 9, z * 0.35, 3) * 0.5 + 0.5;
    c.copy(red).lerp(redDeep, n1 * 0.7).lerp(ochre, Math.max(0, n2 - 0.55) * 1.2);
    const heal = healedAt(x, z);
    if (heal > 0) {
      c2.copy(green).lerp(greenDeep, n2).lerp(dryGrass, Math.max(0, 0.6 - heal) * 0.9);
      c.lerp(c2, Math.min(1, heal * 1.3));
    }
    const creek = Math.abs(z - 10 - Math.sin(x * 0.12) * 2.5);
    if (creek < 2) c.lerp(sand, ((2 - creek) / 2) * 0.85);
    // Dune crests catch the light: paler, more orange sand.
    const dune = duneAt(x, z);
    if (dune > 0) c.lerp(duneCol, Math.min(0.75, dune / 6));
    // Fade distant ground towards a hazy dusty tone.
    const far = Math.min(1, Math.hypot(x, z) / 160);
    c.lerp(ochre, far * 0.25);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ map: T.dirt.map, bumpMap: T.dirt.bump, bumpScale: 1.2, vertexColors: true, roughness: 0.96, metalness: 0 });
  // Up close the dirt gets a second, finer layer of detail, and dry patches crack into a claypan,
  // the way it does in the reference pictures. Both are worked out per pixel from world position.
  // Will's claypan and gibber photos, mixed in once they load (a 1 px grey stands in till then).
  const tClay = { value: greyTex() };
  const tGibber = { value: greyTex() };
  const photoOn = { value: 0 };
  Promise.all([photoTex('claypan'), photoTex('gibber')]).then(([a, b]) => { if (a && b) { tClay.value = a; tGibber.value = b; photoOn.value = 1; } });
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.tCracks = { value: T.cracks };
    sh.uniforms.tClay = tClay;
    sh.uniforms.tGibber = tGibber;
    sh.uniforms.photoOn = photoOn;
    sh.vertexShader = 'varying vec2 vWXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform sampler2D tCracks; uniform sampler2D tClay; uniform sampler2D tGibber; uniform float photoOn; varying vec2 vWXZ;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 fine = texture2D(map, vWXZ * 0.42).rgb;
      diffuseColor.rgb *= mix(vec3(1.0), fine * 1.12, 0.55);
      vec4 ck = texture2D(tCracks, vWXZ * 0.16);
      float patchy = smoothstep(0.52, 0.7, texture2D(tCracks, vWXZ * 0.011).g);
      float dry = clamp((vColor.r - vColor.g) * 4.0, 0.0, 1.0);
      float crack = (1.0 - ck.r) * patchy * dry;
      // Each clay plate is slightly domed: lighter in the middle, darker near the cracks.
      diffuseColor.rgb *= 1.0 + (ck.b - 0.5) * 0.18 * patchy * dry;
      diffuseColor.rgb *= 1.0 - crack * 0.5 * (1.0 - photoOn * 0.6);
      // The photos: real claypan plates in the dry patches, and a gibber plain further out.
      // Only their light and shade is used, so the ground keeps its own reds.
      float clay = dot(texture2D(tClay, vWXZ * 0.45).rgb, vec3(0.3, 0.59, 0.11)) / 0.18;
      float gib = dot(texture2D(tGibber, vWXZ * 0.6).rgb, vec3(0.3, 0.59, 0.11)) / 0.114;
      float far = smoothstep(16.0, 30.0, length(vWXZ - vec2(1.5, -0.5))) * smoothstep(0.35, 0.65, texture2D(tCracks, vWXZ * 0.006 + 0.3).g);
      float clayK = patchy * dry * photoOn;
      diffuseColor.rgb *= mix(1.0, clamp(clay, 0.2, 1.8), clayK * 0.75);
      diffuseColor.rgb *= mix(1.0, clamp(gib, 0.15, 2.0), far * dry * photoOn * 0.8);`);
  };
  const ground = new THREE.Mesh(geo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Rocks: lumpy, half buried, darker on the shaded side ----
  const rockGeos = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const rp = g.attributes.position;
    const s = k * 10;
    for (let i = 0; i < rp.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(rp, i);
      const d = 1 + fbm(v.x * 1.6 + s, v.y * 1.6 + v.z * 1.3, 3) * 0.45;
      v.multiplyScalar(d);
      v.y *= 0.62;
      rp.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    rockGeos.push(g);
  }
  const rockMat = new THREE.MeshStandardMaterial({ map: T.concrete.map, bumpMap: T.concrete.bump, bumpScale: 2, color: '#b88a70', roughness: 0.9 });
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  rockGeos.forEach((g, k) => {
    const N = 70;
    const rocks = new THREE.InstancedMesh(g, rockMat, N);
    for (let i = 0; i < N; i++) {
      let x;
      let z;
      let tries = 0;
      do {
        const a = R() * Math.PI * 2;
        const d = 4 + Math.pow(R(), 0.7) * 50;
        x = 1 + Math.cos(a) * d * 1.4;
        z = Math.sin(a) * d - 5;
        tries++;
      } while (!isClear(x, z, layout) && tries < 20);
      const big = R() < 0.08;
      const sc = big ? 0.5 + R() * 0.7 : 0.05 + R() * R() * 0.3;
      e.set(R() * 0.4, R() * 6, R() * 0.4);
      m4.compose(v.set(x, heightAt(x, z) - sc * 0.25, z), q.setFromEuler(e), s3.set(sc * (0.8 + R() * 0.5), sc, sc * (0.8 + R() * 0.5)));
      rocks.setMatrixAt(i, m4);
      rocks.setColorAt(i, c.set('#b88a70').offsetHSL((R() - 0.5) * 0.04, (R() - 0.5) * 0.2, (R() - 0.5) * 0.2));
    }
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    scene.add(rocks);
  });
  // River stones along the dry creek.
  const stoneMat = new THREE.MeshStandardMaterial({ map: T.concrete.map, color: '#d8ccbc', roughness: 0.7 });
  const stones = new THREE.InstancedMesh(rockGeos[1], stoneMat, 160);
  for (let i = 0; i < 160; i++) {
    const x = -40 + R() * 80;
    const z = 10 + Math.sin(x * 0.12) * 2.5 + (R() - 0.5) * 2.4;
    const sc = 0.06 + R() * 0.18;
    m4.compose(v.set(x, heightAt(x, z) - sc * 0.2, z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc * 1.3, sc * 0.7, sc));
    stones.setMatrixAt(i, m4);
  }
  stones.castShadow = SCENERY.smallShadows;
  stones.receiveShadow = true;
  scene.add(stones);

  // ---- Grass on the healed paddock; spinifex hummocks out on the dead plain ----
  const grassGeos = [
    clumpGeometry(R, 10, 0.1, 0.24, '#3e5e22', '#8cb04a', 0.08, 0.018),
    clumpGeometry(R, 12, 0.07, 0.18, '#44662a', '#9cba56', 0.1, 0.02),
    clumpGeometry(R, 8, 0.16, 0.32, '#3a5a20', '#a4b458', 0.07, 0.016),
  ];
  const grassMat = windMaterial({}, windU);
  const GRASS = Math.round((5400 * SCENERY.grass) / 3) * 3;
  grassGeos.forEach((g, gi) => {
    const mesh = new THREE.InstancedMesh(g, grassMat, GRASS / 3);
    let n = 0;
    let guard = 0;
    while (n < GRASS / 3 && guard++ < 60000) {
      const a = R() * Math.PI * 2;
      const rr = Math.sqrt(R());
      const x = HEAL.x + Math.cos(a) * (HEAL.rx + 1) * rr;
      const z = HEAL.z + Math.sin(a) * (HEAL.rz + 0.5) * rr;
      const heal = healedAt(x, z);
      if (R() > heal || !isClear(x, z, layout)) continue;
      const sc = (0.7 + R() * 0.7) * SCENERY.grassScale;
      m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.6 + heal * 0.6), sc));
      mesh.setMatrixAt(n, m4);
      mesh.setColorAt(n, c.setHSL(0.24 + (R() - 0.5) * 0.05, 0.25 + R() * 0.15, 0.62 + R() * 0.16));
      n++;
    }
    mesh.count = n;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });
  const spinGeo = clumpGeometry(R, 26, 0.18, 0.45, '#a08a52', '#e8d494', 0.22, 0.012);
  const spinMat = windMaterial({}, windU);
  const SPIN = 260;
  const spin = new THREE.InstancedMesh(spinGeo, spinMat, SPIN);
  for (let i = 0; i < SPIN; i++) {
    let x;
    let z;
    do {
      const a = R() * Math.PI * 2;
      const d = 10 + R() * 60;
      x = 1 + Math.cos(a) * d * 1.3;
      z = Math.sin(a) * d - 8;
    } while (healedAt(x, z) > 0.2);
    const sc = 0.8 + R() * 1.4;
    m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * 0.8, sc));
    spin.setMatrixAt(i, m4);
    spin.setColorAt(i, c.setHSL(0.11, 0.3, 0.8 + R() * 0.4));
  }
  spin.castShadow = SCENERY.smallShadows;
  spin.receiveShadow = true;
  scene.add(spin);

  // Saltbush: silvery blue-green shrubs around the paddock's edge. Each is a dome of leaf cards
  // (a painted cluster of tiny leaves with gaps you can see through), lit as if it were one soft
  // ball, which is how real shrubs read from a few metres away. A few bare twigs poke out.
  const leafTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = w * (0.08 + R() * 0.84);
      const y = h * (0.08 + R() * 0.84);
      const dx = x / w - 0.5;
      const dy = y / h - 0.5;
      if (dx * dx + dy * dy > 0.19) continue;
      const l = 55 + R() * 35;
      g.fillStyle = `hsl(${85 + R() * 40}, ${10 + R() * 14}%, ${l}%)`;
      g.beginPath();
      g.ellipse(x, y, 3 + R() * 4, 1.6 + R() * 2, R() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(70,60,45,0.9)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(w / 2 + (R() - 0.5) * 30, h);
      g.quadraticCurveTo(w * R(), h * 0.6, w * (0.15 + R() * 0.7), h * (0.15 + R() * 0.5));
      g.stroke();
    }
  });
  const bushParts = [];
  const centre = new THREE.Vector3(0, 0.3, 0);
  for (let k = 0; k < 16; k++) {
    const sz = 0.42 + R() * 0.28;
    const card = new THREE.PlaneGeometry(sz, sz);
    const a = (k / 16) * Math.PI * 2 + R() * 0.4;
    const up = k < 4 ? 0.35 : 0.12 + R() * 0.25;
    const rad = k < 4 ? 0.08 : 0.2 + R() * 0.12;
    card.rotateX(-0.2 - R() * 0.6 + (k < 4 ? -0.9 : 0));
    card.rotateY(a + Math.PI / 2 + (R() - 0.5) * 0.8);
    card.translate(Math.cos(a) * rad, up + sz * 0.35, Math.sin(a) * rad);
    bushParts.push(card);
  }
  const bushGeo = mergeGeometries(bushParts);
  // Soft-ball normals: every leaf faces away from the middle of the shrub.
  const bp = bushGeo.attributes.position;
  const bn = bushGeo.attributes.normal;
  const tmpN = new THREE.Vector3();
  for (let i = 0; i < bp.count; i++) {
    tmpN.fromBufferAttribute(bp, i).sub(centre).normalize();
    tmpN.y = tmpN.y * 0.8 + 0.25;
    tmpN.normalize();
    bn.setXYZ(i, tmpN.x, tmpN.y, tmpN.z);
  }
  const bushMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.45, side: THREE.DoubleSide, color: '#c8d2bc', roughness: 0.9 });
  dress(bushMat, 'saltbush', { png: true, tint: '#f4f6f0' });
  const BUSH = 90;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, BUSH);
  for (let i = 0; i < BUSH; i++) {
    let x;
    let z;
    let heal;
    do {
      const a = R() * Math.PI * 2;
      const d = 0.75 + R() * 0.45;
      x = HEAL.x + Math.cos(a) * (HEAL.rx + 0.5) * d;
      z = -0.5 + Math.sin(a) * (HEAL.rz + 0.5) * d;
      heal = healedAt(x, z);
    } while (!isClear(x, z, layout) || z > 3.5);
    const sc = 0.7 + R() * 0.9;
    m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.7 + R() * 0.3), sc));
    bushes.setMatrixAt(i, m4);
    bushes.setColorAt(i, c.set('#8a9c84').lerp(new THREE.Color('#a89a70'), 1 - heal).offsetHSL(0, 0, (R() - 0.5) * 0.08));
  }
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  scene.add(bushes);

  // Wildflowers: everlasting daisies, a few magenta.
  const flowerGeo = new THREE.IcosahedronGeometry(0.028, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const FL = 560;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, FL);
  const fcols = ['#f4d860', '#f8f2e4', '#e86aa8', '#d4b4f0', '#f4d860'].map((x) => new THREE.Color(x));
  let fn = 0;
  let guard = 0;
  while (fn < FL && guard++ < 20000) {
    const a = R() * Math.PI * 2;
    const rr = Math.sqrt(R());
    const x = HEAL.x + Math.cos(a) * HEAL.rx * rr;
    const z = HEAL.z + Math.sin(a) * HEAL.rz * rr;
    if (healedAt(x, z) < 0.6 || !isClear(x, z, layout)) continue;
    m4.compose(v.set(x, heightAt(x, z) + 0.14 + R() * 0.14, z), q.identity(), s3.set(1, 0.6, 1));
    flowers.setMatrixAt(fn, m4);
    flowers.setColorAt(fn, fcols[Math.floor(R() * fcols.length)]);
    fn++;
  }
  flowers.count = fn;
  scene.add(flowers);

  // ---- Photo tufts: real grass, dry grass, spinifex and paper daisies, as crossed picture cards ----
  // Scattered among the modelled clumps, so close up the ground has real seed heads and petals.
  // Each kind stays hidden until its picture loads. Cheap: four triangles each, one draw per kind.
  const crossGeo = (w, h, n = 2) => {
    const parts = [];
    for (let k = 0; k < n; k++) {
      const pg = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.01, 0);
      pg.rotateY((k / n) * Math.PI);
      parts.push(pg);
    }
    const gg = mergeGeometries(parts);
    const nn = gg.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, nn.getX(i) * 0.3, 0.95, nn.getZ(i) * 0.3);
    return gg;
  };
  const tufts = (name, geo, count, where, scale, tint) => {
    const mat = windMaterial({ vertexColors: false }, windU);
    // Both sides of a card are lit as if facing up, so the back of a card doesn't turn dark.
    const wind = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh) => {
      wind(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    };
    cardsFor(mat, name, [], { tint, alphaTest: 0.4 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    let n = 0;
    let guard = 0;
    while (n < count && guard++ < count * 60) {
      const p2 = where();
      if (!p2) continue;
      const [x, z] = p2;
      const sc = scale * (0.7 + R() * 0.6);
      m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.85 + R() * 0.3), sc));
      mesh.setMatrixAt(n++, m4);
    }
    mesh.count = n;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  const inPaddock = (lo, hi, rx = HEAL.rx + 1, rz = HEAL.rz + 0.5) => () => {
    const a = R() * Math.PI * 2;
    const rr = Math.sqrt(R());
    const x = HEAL.x + Math.cos(a) * rx * rr;
    const z = -0.2 + Math.sin(a) * rz * rr;
    const h = healedAt(x, z);
    return h >= lo && h <= hi && isClear(x, z, layout) ? [x, z] : null;
  };
  tufts('grass-green', crossGeo(0.34, 0.3), Math.round(900 * SCENERY.grass), inPaddock(0.55, 1), 1, '#e4ecd8');
  tufts('grass-dry', crossGeo(0.36, 0.32), Math.round(480 * SCENERY.grass), inPaddock(0.05, 0.6, 21, 13), 1.1, '#f0e8d8');
  tufts('daisies', crossGeo(0.26, 0.26), Math.round(240 * SCENERY.grass), inPaddock(0.6, 1, 16, 9.5), 1, '#ffffff');
  tufts('spinifex', crossGeo(0.8, 0.52, 4), 160, () => {
    const a = R() * Math.PI * 2;
    const d = 9 + R() * 40;
    const x = 1 + Math.cos(a) * d * 1.3;
    const z = Math.sin(a) * d - 8;
    return healedAt(x, z) <= 0.2 && isClear(x, z, layout) ? [x, z] : null;
  }, 0.9, '#f4ecdc');

  // ---- Gum trees: smooth, continuous limbs that taper from a flared, buttressed base ----
  // Each limb is one bent tube (no joins to show), thinner and with fewer sides the further out it
  // goes. Most of the gums are long dead and bleached; the one beside the cottage is hanging on,
  // with a thin crown of drooping grey-green leaves.
  const barkMat = new THREE.MeshStandardMaterial({ map: T.bark.map, bumpMap: T.bark.bump, bumpScale: 1.5, color: '#efe6da', roughness: 0.85 });
  // Living gums get Will's ghost gum bark photo, the dead ones his bleached dead-wood photo.
  const liveBarkMat = barkMat.clone();
  dress(liveBarkMat, 'ghost-bark', { repeat: [2, 2], bumpScale: 1.5, roughness: 0.7 });
  dress(barkMat, 'dead-wood', { repeat: [2, 2], bumpScale: 2 });
  // Gum leaves: long, sickle-shaped, hanging in loose sprays, drawn on a see-through sheet.
  const gumLeafTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const LR = rng(77);
    for (let i = 0; i < 70; i++) {
      const x = 20 + LR() * (w - 40), y = 10 + LR() * (h - 60);
      const ln = 26 + LR() * 30, wd = 4 + LR() * 3.5, bend = (LR() - 0.5) * 0.6;
      const tone = LR();
      g.save();
      g.translate(x, y);
      g.rotate((LR() - 0.5) * 0.9);
      g.fillStyle = `rgb(${92 + tone * 40},${112 + tone * 36},${86 + tone * 30})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(wd + bend * ln, ln * 0.45, bend * ln * 1.4, ln);
      g.quadraticCurveTo(-wd + bend * ln, ln * 0.45, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(210,200,160,0.5)';
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend * ln, ln * 0.45, bend * ln * 1.4, ln); g.stroke();
      g.restore();
    }
    // Thin twigs holding the sprays.
    g.strokeStyle = '#6a4a38';
    g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(LR() * w, h * 0.3, LR() * w, h * 0.6); g.stroke(); }
  });
  const leafMat = new THREE.MeshStandardMaterial({ map: gumLeafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: '#dfe4d0' });
  dress(leafMat, 'gum-spray', { png: true, tint: '#f2f4ea' });
  // Fallen leaves, twigs and bark under each gum: a disc of Will's leaf-litter photo that fades out.
  const litterMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, alphaMap: radialFade(), roughness: 1, color: '#ffffff', opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  photoTex('leaf-litter').then((t) => { if (t) { t.repeat.set(2, 2); litterMat.map = t; litterMat.opacity = 0.95; litterMat.needsUpdate = true; } });

  function limb(parts, pts, r0, r1, radial, flare) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.max(3, pts.length * 2);
    const tg = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = tg.attributes.position;
    const uv = tg.attributes.uv;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    const lenTot = curve.getLength();
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / (radial + 1)), f = ring / segs;
      curve.getPointAt(f, c);
      v.fromBufferAttribute(pos, i).sub(c);
      const a = (i % (radial + 1)) / radial * Math.PI * 2;
      let r = r0 + (r1 - r0) * Math.pow(f, 0.8);
      // Buttress roots at the base of the trunk; knobbly bumps elsewhere.
      if (flare) r *= 1 + 1.1 * Math.exp(-f * lenTot * 3.2) * (0.75 + 0.25 * Math.sin(a * 5 + 1));
      r *= 1 + 0.06 * Math.sin(a * 3 + f * 17) + 0.04 * Math.sin(f * 41);
      v.multiplyScalar(r).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
      // Bark streaks run along the limb: around the limb is across the texture, along it is down it.
      uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 9)), uv.getX(i) * lenTot * 0.45);
    }
    // Cap the far end so it doesn't show a hole.
    tg.computeVertexNormals();
    parts.push(tg);
    return curve;
  }

  function gum(x, z, s, seed, alive = false) {
    const Rt = rng(seed);
    const parts = [];
    const leaves = [];
    const tips = [];
    function branch(start, dir, len, rad, depth) {
      const n = depth === 0 ? 5 : 3;
      const pts = [start.clone()];
      const d = dir.clone();
      let p = start.clone();
      for (let k = 0; k < n; k++) {
        d.add(new THREE.Vector3((Rt() - 0.5) * 0.5, depth === 0 ? 0.05 : 0.12, (Rt() - 0.5) * 0.5)).normalize();
        p = p.clone().addScaledVector(d, len / n);
        pts.push(p);
      }
      const radial = [12, 9, 7, 5, 4][depth];
      const end = rad * 0.55;
      limb(parts, pts, rad, end, radial, depth === 0);
      if (depth >= 4 || rad < 0.02) { tips.push([p, d.clone()]); return; }
      const kids = depth === 0 ? 3 : 2 + (Rt() < 0.3 ? 1 : 0);
      for (let i = 0; i < kids; i++) {
        // Branch from partway up the parent too, not only its tip.
        const at = pts[Math.max(1, pts.length - 1 - (i === 0 ? 0 : Math.floor(Rt() * 2)))];
        const nd = d.clone().add(new THREE.Vector3((Rt() - 0.5) * 1.7, Rt() * 0.5, (Rt() - 0.5) * 1.7)).normalize();
        branch(at.clone().addScaledVector(nd, -rad * 0.3), nd, len * (0.55 + Rt() * 0.22), end * (0.75 + Rt() * 0.15), depth + 1);
      }
    }
    branch(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3((Rt() - 0.5) * 0.25, 1, (Rt() - 0.5) * 0.25).normalize(), 2.9, 0.26, 0);
    const tree = new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), alive ? liveBarkMat : barkMat);
    tree.position.set(x, heightAt(x, z), z);
    tree.scale.setScalar(s);
    tree.rotation.y = Rt() * 6;
    tree.castShadow = true;
    tree.receiveShadow = true;
    scene.add(tree);
    if (alive) {
      // Loose sprays of leaves hanging from the outer twigs: two crossed cards each.
      for (const [p, d] of tips) {
        if (Rt() < 0.15) continue;
        const sz = 0.7 + Rt() * 0.5;
        for (let k = 0; k < 2; k++) {
          const q = new THREE.PlaneGeometry(sz, sz * 1.1);
          q.translate(0, -sz * 0.45, 0);
          q.rotateY(k * Math.PI / 2 + Rt() * 0.6);
          q.rotateX((Rt() - 0.5) * 0.5);
          q.translate(p.x, p.y + 0.05, p.z);
          leaves.push(q);
        }
      }
      const crown = new THREE.Mesh(mergeGeometries(leaves), leafMat);
      crown.position.copy(tree.position);
      crown.scale.copy(tree.scale);
      crown.rotation.copy(tree.rotation);
      crown.castShadow = true;
      crown.receiveShadow = true;
      scene.add(crown);
    }
    contactShadow(scene, x, z, 1.3 * s, 1.3 * s, 0.5);
    const lit = new THREE.Mesh(new THREE.CircleGeometry(2.4 * s, 20).rotateX(-Math.PI / 2), litterMat);
    lit.position.set(x, heightAt(x, z) + 0.02, z);
    lit.receiveShadow = true;
    lit.userData.keep = true;
    scene.add(lit);
  }
  gum(-10.5, 4.5, 1.25, 11, true);
  gum(19, 3, 1.05, 12);
  gum(-22, -22, 1.5, 13);
  gum(28, -30, 1.4, 14, true);
  gum(-38, -48, 1.7, 15);
  gum(8, -36, 1.2, 16);

  // ---- Far-off mesas, flat-topped and banded, softened by haze ----
  const mesaMat = new THREE.MeshStandardMaterial({ color: '#b07a5e', roughness: 1 });
  dress(mesaMat, 'red-rock', { repeat: [6, 1], tint: '#d8b8a4' });
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI * 0.97 + (i / 17) * Math.PI * 0.94 + (R() - 0.5) * 0.08;
    const dist = 150 + R() * 50;
    const rad = 10 + R() * 22;
    const mh = 3 + R() * 7;
    const g = new THREE.CylinderGeometry(rad * (0.55 + R() * 0.2), rad, mh, 28, 6);
    const mp = g.attributes.position;
    for (let k = 0; k < mp.count; k++) {
      const vx = mp.getX(k);
      const vy = mp.getY(k);
      const vz = mp.getZ(k);
      const n = 1 + fbm(vx * 0.15 + i, vz * 0.15, 2) * 0.25;
      mp.setXYZ(k, vx * n, vy, vz * n);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mesaMat);
    m.position.set(Math.cos(a) * dist, mh / 2 - 0.8, Math.sin(a) * dist);
    m.rotation.y = R() * 3;
    scene.add(m);
  }

  // ---- The open ground: thick grass on each tile you haven't taken on yet, pegs round the block ----
  // A tile you own is tilled earth (drawn with the beds), so its grass is hidden.
  const F = layout.field;
  const fieldGrass = [];
  if (F) {
    const PER = Math.round(26 * Math.max(0.5, SCENERY.grass));
    const tiles = 36;
    grassGeos.forEach((g, gi) => {
      const mesh = new THREE.InstancedMesh(g, grassMat, tiles * PER);
      const base = [];
      for (let t = 0; t < tiles; t++) {
        const { x: cx, z: cz } = fieldSpot(t, F);
        for (let k = 0; k < PER; k++) {
          const x = cx + (R() - 0.5) * F.step * 0.98;
          const z = cz + (R() - 0.5) * F.step * 0.98;
          const sc = (0.75 + R() * 0.7) * SCENERY.grassScale;
          m4.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set(0, R() * 6, 0)), s3.set(sc, sc * (0.9 + R() * 0.4), sc));
          base.push(m4.clone());
          mesh.setMatrixAt(t * PER + k, m4);
          mesh.setColorAt(t * PER + k, c.setHSL(0.23 + (R() - 0.5) * 0.05, 0.28 + R() * 0.15, 0.6 + R() * 0.16));
        }
      }
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      fieldGrass.push({ mesh, base, PER });
    });
    // Surveyor's pegs with orange tops round the edge of the block: land that's there to take on.
    const pegGeo = new THREE.BoxGeometry(0.04, 0.32, 0.04);
    const pegMat = new THREE.MeshStandardMaterial({ color: '#b08a60', roughness: 0.9 });
    const tipGeo = new THREE.BoxGeometry(0.05, 0.07, 0.05);
    const tipMat = new THREE.MeshStandardMaterial({ color: '#f07a1e', roughness: 0.6, emissive: '#5a2000', emissiveIntensity: 0.2 });
    const rows = Math.ceil(tiles / F.cols);
    const h = F.step / 2;
    const xs = [];
    for (let i = 0; i <= F.cols; i++) xs.push(F.x0 - h + i * F.step);
    const zs = [];
    for (let i = 0; i <= rows; i++) zs.push(F.z0 - h + i * F.step);
    const edge = [];
    for (const x of xs) { edge.push([x, zs[0]]); edge.push([x, zs[zs.length - 1]]); }
    for (const z of zs.slice(1, -1)) { edge.push([xs[0], z]); edge.push([xs[xs.length - 1], z]); }
    for (const [x, z] of edge) {
      const y = heightAt(x, z);
      const peg = new THREE.Mesh(pegGeo, pegMat);
      peg.position.set(x, y + 0.12, z);
      peg.rotation.set((R() - 0.5) * 0.1, R(), (R() - 0.5) * 0.1);
      peg.castShadow = true;
      scene.add(peg);
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(x, y + 0.3, z);
      tip.rotation.copy(peg.rotation);
      scene.add(tip);
    }
  }
  let ownedKey = '';
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

  return {
    update(t, wind = 1) {
      windU.uTime.value = t;
      windU.uWind.value = wind;
    },
    // owned: one true or false for each tile of the open ground.
    setFieldOwned(owned) {
      const key = owned.map((o) => (o ? 1 : 0)).join('');
      if (key === ownedKey) return;
      ownedKey = key;
      for (const { mesh, base, PER } of fieldGrass) {
        for (let t = 0; t < 36; t++) for (let k = 0; k < PER; k++) mesh.setMatrixAt(t * PER + k, owned[t] ? hidden : base[t * PER + k]);
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
