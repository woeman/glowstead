// The farm in real-time 3D (Three.js). Placeholder models are built from code;
// they can be swapped for proper 3D models later without touching the game logic.
// Units are metres. The farm sits around the origin; the camera looks from +z.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CROPS } from './crops.js';
import { FUEL_MAX_H, isRipe } from './state.js';

// ---------- layout ----------
const BED_W = 2.1;
const BED_D = 1.5;
const BED_H = 0.32;
const BED_X = [-0.5, 2.0, 4.5];
const BED_Z = [-1.0, 1.0];
export const BEDS = [];
for (const z of BED_Z) for (const x of BED_X) BEDS.push({ x, z });
const MABEL = { x: -3.3, z: 0.3, r: 0.9, h: 1.1 };
const TARGET = new THREE.Vector3(0.9, 1.9, 0.4);

// ---------- small helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function speckle(g, w, h, R, n, cols, size, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[Math.floor(R() * cols.length)];
    g.globalAlpha = alpha * (0.4 + R() * 0.6);
    const s = size[0] + R() * (size[1] - size[0]);
    g.beginPath();
    g.ellipse(R() * w, R() * h, s, s * (0.4 + R() * 0.6), R() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

// ---------- textures, all generated ----------
function makeTextures() {
  const R = rng(4242);
  const T = {};
  T.dirt = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d8d0c6';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 2600, ['#e8e0d4', '#c4b8aa', '#efe8de', '#b0a496', '#d0c4b4'], [1, 6], 0.55);
    speckle(g, w, h, R, 500, ['#8a7a6a', '#fff8ee'], [0.6, 1.8], 0.7);
    g.strokeStyle = 'rgba(90,70,55,0.3)';
    for (let i = 0; i < 14; i++) {
      g.lineWidth = 0.6 + R();
      g.beginPath();
      let x = R() * w;
      let y = R() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 30; g.lineTo(x, y); }
      g.stroke();
    }
  }, { repeat: [48, 48] });
  T.soil = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3e2418';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 1400, ['#5a3626', '#2e1a10', '#6a4230', '#4f3022'], [1, 4], 0.8);
    for (let y = 18; y < h; y += 36) {
      g.fillStyle = 'rgba(20,10,5,0.45)';
      g.fillRect(0, y, w, 6);
      g.fillStyle = 'rgba(120,80,60,0.25)';
      g.fillRect(0, y - 4, w, 3);
    }
  });
  T.timber = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#7a5a3e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(${R() < 0.5 ? '50,32,20' : '150,120,90'},${0.2 + R() * 0.3})`;
      g.lineWidth = 0.5 + R() * 1.5;
      g.beginPath();
      const y = R() * h;
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (R() - 0.5) * 6, w * 0.7, y + (R() - 0.5) * 6, w, y + (R() - 0.5) * 4);
      g.stroke();
    }
    speckle(g, w, h, R, 60, ['#4a3020', '#9a8a70'], [1, 3], 0.4);
  });
  T.weatherboard = canvasTex(512, 512, (g, w, h) => {
    const board = 32;
    for (let y = 0; y < h; y += board) {
      g.fillStyle = R() < 0.5 ? '#d9c9a3' : '#cfbd96';
      g.fillRect(0, y, w, board);
      g.fillStyle = 'rgba(60,40,20,0.35)';
      g.fillRect(0, y + board - 4, w, 4);
      g.fillStyle = 'rgba(255,250,235,0.3)';
      g.fillRect(0, y, w, 3);
    }
    // Peeling paint showing grey timber.
    speckle(g, w, h, R, 70, ['#9a9a8a', '#8a8070', '#b0a890'], [4, 18], 0.8);
    speckle(g, w, h, R, 300, ['#a8643a', '#7a6a50'], [1, 3], 0.4);
  });
  T.corrugated = canvasTex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const v = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 * 16);
      const c = Math.round(110 + v * 70);
      g.fillStyle = `rgb(${c},${c + 4},${c})`;
      g.fillRect(x, 0, 1, h);
    }
    // Rust streaks running down.
    g.filter = 'blur(3px)';
    for (let i = 0; i < 26; i++) {
      const x = R() * w;
      const y = R() * h * 0.6;
      const len = 20 + R() * 140;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, 'rgba(150,70,30,0.85)');
      gr.addColorStop(1, 'rgba(150,70,30,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 4 + R() * 14, len);
    }
    g.filter = 'none';
    speckle(g, w, h, R, 200, ['#8a4a2a', '#c07a4a'], [1, 4], 0.6);
  }, { repeat: [1, 1] });
  T.corrBump = canvasTex(256, 4, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const v = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 * 16);
      const c = Math.round(v * 255);
      g.fillStyle = `rgb(${c},${c},${c})`;
      g.fillRect(x, 0, 1, h);
    }
  }, { srgb: false });
  T.steel = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8e9a96');
    gr.addColorStop(1, '#6e7a76');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 500, ['#9aa8a2', '#5d6a66', '#7a8a84'], [2, 8], 0.5);
    for (let i = 0; i < 30; i++) {
      const x = R() * w;
      const y = R() * h * 0.5;
      const len = 30 + R() * 120;
      const gr2 = g.createLinearGradient(0, y, 0, y + len);
      gr2.addColorStop(0, 'rgba(140,70,35,0.8)');
      gr2.addColorStop(1, 'rgba(140,70,35,0)');
      g.fillStyle = gr2;
      g.fillRect(x, y, 2 + R() * 6, len);
    }
    // Riveted seams.
    g.fillStyle = 'rgba(40,44,42,0.8)';
    for (const y of [30, h - 24]) for (let x = 6; x < w; x += 18) { g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill(); }
    // Stencilled nickname.
    g.font = 'bold 30px "Courier New", monospace';
    g.fillStyle = 'rgba(236,222,186,0.82)';
    g.fillText('MABEL', w * 0.62, h * 0.78);
  });
  T.dial = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#efe6cc';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3e3a34';
    g.lineWidth = 3;
    for (let m = 0; m <= 8; m++) {
      const a = Math.PI * (0.85 + m * 0.1625);
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * 44, w / 2 + Math.sin(a) * 44);
      g.lineTo(w / 2 + Math.cos(a) * (m % 2 ? 52 : 56), w / 2 + Math.sin(a) * (m % 2 ? 52 : 56));
      g.stroke();
    }
    g.fillStyle = '#a8302a';
    g.beginPath();
    g.arc(w / 2 + Math.cos(Math.PI * 2.15) * 50, w / 2 + Math.sin(Math.PI * 2.15) * 50, 4, 0, Math.PI * 2);
    g.fill();
  });
  T.billboard = canvasTex(512, 220, (g, w, h) => {
    g.fillStyle = '#e8d4ac';
    g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, 'rgba(240,160,90,0.7)');
    gr.addColorStop(1, 'rgba(230,120,70,0.3)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8873e';
    g.beginPath();
    g.arc(100, 115, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,225,170,0.8)';
    g.beginPath();
    g.ellipse(82, 92, 18, 12, -0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#6f8a3a';
    g.beginPath();
    g.ellipse(120, 50, 26, 10, -0.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7a321e';
    g.font = 'bold 50px Georgia, serif';
    g.fillText('GOLDEN HOUR', 185, 92);
    g.fillText('PEACHES', 185, 145);
    g.font = 'italic 25px Georgia, serif';
    g.fillText('Now with 40% less fallout!', 185, 188);
    speckle(g, w, h, R, 260, ['#c8b090', '#a89070', '#ffffff'], [3, 16], 0.5);
    g.fillStyle = '#9a8060';
    g.beginPath();
    g.moveTo(w, 0);
    g.lineTo(w - 70, 0);
    g.lineTo(w, 60);
    g.fill();
  });
  T.sign = canvasTex(256, 110, (g, w, h) => {
    g.fillStyle = '#e6d8b4';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 120, ['#d0bf98', '#b8a078'], [2, 8], 0.5);
    g.fillStyle = '#8c281e';
    g.font = 'bold 28px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('PLEASE DO NOT', w / 2, 46);
    g.fillText('HUG THE REACTOR', w / 2, 84);
  });
  T.leaf = canvasTex(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#3e6a2e');
    gr.addColorStop(1, '#8ab04a');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.bezierCurveTo(-w * 0.15, h * 0.65, w * 0.1, h * 0.1, w / 2, 0);
    g.bezierCurveTo(w * 0.9, h * 0.1, w * 1.15, h * 0.65, w / 2, h);
    g.fill();
    g.strokeStyle = 'rgba(220,240,170,0.7)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.lineTo(w / 2, h * 0.08);
    g.stroke();
    g.lineWidth = 1.5;
    for (let y = h * 0.25; y < h * 0.9; y += 26) {
      g.beginPath();
      g.moveTo(w / 2, y + 16);
      g.lineTo(w * 0.2, y);
      g.moveTo(w / 2, y + 16);
      g.lineTo(w * 0.8, y);
      g.stroke();
    }
  });
  T.glow = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  T.z = canvasTex(64, 64, (g) => {
    g.fillStyle = '#f4ead6';
    g.font = 'bold 48px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('z', 32, 46);
  });
  return T;
}

// ---------- time of day ----------
const KEYS = [
  { h: 0, top: '#060a22', bot: '#1f1a3e', sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#1d1a34', night: 1 },
  { h: 4.8, top: '#0b1236', bot: '#2e2550', sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#272444', night: 1 },
  { h: 6.0, top: '#34467a', bot: '#f2a576', sun: '#ffb07a', sunI: 1.2, hemiS: '#9aa8d0', hemiG: '#6a3a28', hemiI: 0.6, fog: '#d8a088', night: 0.55 },
  { h: 7.6, top: '#5e98c8', bot: '#f0d4a8', sun: '#ffe2b8', sunI: 2.6, hemiS: '#b8d0e8', hemiG: '#8a5038', hemiI: 0.9, fog: '#e6cdb0', night: 0.08 },
  { h: 12, top: '#4a8cc8', bot: '#d6e2e2', sun: '#fff4e4', sunI: 3.2, hemiS: '#c8dcf0', hemiG: '#9a5a3a', hemiI: 1.0, fog: '#dccfbc', night: 0 },
  { h: 16.5, top: '#5288bc', bot: '#f2d6a8', sun: '#ffd8a0', sunI: 2.8, hemiS: '#c0d0e0', hemiG: '#9a5a3a', hemiI: 0.9, fog: '#e8cfaa', night: 0.05 },
  { h: 18.3, top: '#2c5476', bot: '#f6925e', sun: '#ff9858', sunI: 1.8, hemiS: '#8a90c0', hemiG: '#7a3a24', hemiI: 0.65, fog: '#e69a72', night: 0.45 },
  { h: 19.5, top: '#18204a', bot: '#a6527a', sun: '#c87aa0', sunI: 0.8, hemiS: '#6a6aaa', hemiG: '#4a3028', hemiI: 1.0, fog: '#5e3e62', night: 0.85 },
  { h: 21, top: '#0a0e2e', bot: '#33264e', sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#221d3a', night: 1 },
  { h: 24, top: '#060a22', bot: '#1f1a3e', sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#1d1a34', night: 1 },
];
const cA = new THREE.Color();
const cB = new THREE.Color();
function lerpCol(out, a, b, t) {
  cA.set(a);
  cB.set(b);
  return out.copy(cA).lerp(cB, t);
}
function lightAt(hour, out) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  let t = Math.max(0, Math.min(1, (hour - a.h) / (b.h - a.h)));
  t = t * t * (3 - 2 * t);
  for (const k of ['top', 'bot', 'sun', 'hemiS', 'hemiG', 'fog']) lerpCol(out[k], a[k], b[k], t);
  out.sunI = a.sunI + (b.sunI - a.sunI) * t;
  out.hemiI = a.hemiI + (b.hemiI - a.hemiI) * t;
  out.night = a.night + (b.night - a.night) * t;
  return out;
}

// ---------- the scene ----------
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e6cdb0', 35, 230);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  camera.position.set(0.9, 9, 16);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minPolarAngle = 0.7;
  controls.maxPolarAngle = 1.42;
  controls.minAzimuthAngle = -1.0;
  controls.maxAzimuthAngle = 1.0;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;

  const T = makeTextures();
  const R = rng(99);
  const L = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), hemiS: new THREE.Color(), hemiG: new THREE.Color(), fog: new THREE.Color(), sunI: 1, hemiI: 1, night: 0 };

  // Lights.
  const hemi = new THREE.HemisphereLight('#c8dcf0', '#9a5a3a', 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e4', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.copy(TARGET);
  const reactorLight = new THREE.PointLight('#ffa64a', 0, 22, 1.6);
  reactorLight.position.set(MABEL.x + 0.2, 0.75, MABEL.z + 1.1);
  scene.add(reactorLight);
  const houseLight = new THREE.PointLight('#ffc070', 0, 9, 1.8);
  houseLight.position.set(8.6, 1.4, -1.6);
  scene.add(houseLight);

  // Sky dome with a gradient and a sun glow.
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color() },
      bot: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunCol: { value: new THREE.Color() },
      sunVis: { value: 1 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunVis; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y * 1.6 + 0.05, 0.0, 1.0); vec3 c = mix(bot, top, pow(h, 0.7));
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.35) * sunVis;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), skyMat);
  scene.add(sky);

  // Stars.
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 700; i++) {
    const th = R() * Math.PI * 2;
    const ph = Math.acos(0.15 + R() * 0.85);
    starPos.push(Math.sin(ph) * Math.cos(th) * 200, Math.cos(ph) * 200, Math.sin(ph) * Math.sin(th) * 200);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#fff8e8', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));

  // Ground: gently undulating red dirt, green where the land has healed.
  const groundGeo = new THREE.PlaneGeometry(240, 240, 180, 180);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  const gcol = [];
  const red = new THREE.Color('#d49470');
  const redDark = new THREE.Color('#b06a46');
  const green = new THREE.Color('#8ea852');
  const greenDeep = new THREE.Color('#6c8a3c');
  const sand = new THREE.Color('#e8cca4');
  const tmp = new THREE.Color();
  const noise = (x, z) => Math.sin(x * 0.13) * Math.cos(z * 0.11) + 0.5 * Math.sin(x * 0.31 + z * 0.17) + 0.25 * Math.sin(x * 0.7 - z * 0.53);
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i);
    const z = gp.getZ(i);
    const dFarm = Math.hypot((x - 1) / 15, z / 8);
    const flat = Math.min(1, Math.max(0, (dFarm - 0.9) / 1.5));
    let y = noise(x, z) * 0.6 * flat;
    const creek = Math.abs(z - 10 - Math.sin(x * 0.12) * 2.5);
    if (creek < 1.6) y -= (1.6 - creek) * 0.35;
    gp.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.3) * Math.cos(x * 0.9 - z * 1.3);
    tmp.copy(red).lerp(redDark, n * 0.6 + Math.min(1, Math.hypot(x, z) / 120) * 0.2);
    const healed = 1 - Math.min(1, Math.max(0, (dFarm - 0.75 - noise(x * 2, z * 2) * 0.08) / 0.3));
    if (healed > 0) tmp.lerp(cA.copy(green).lerp(greenDeep, n), healed);
    if (creek < 1.8) tmp.lerp(sand, (1.8 - creek) / 1.8 * 0.85);
    gcol.push(tmp.r, tmp.g, tmp.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3));
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: T.dirt, vertexColors: true, roughness: 0.95, metalness: 0 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Far-off mesas, softened by haze.
  const mesaMat = new THREE.MeshStandardMaterial({ color: '#9a6a58', roughness: 1, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 0.9 + (R() - 0.5) * 0.1;
    const dist = 140 + R() * 40;
    const rad = 10 + R() * 18;
    const mh = 3 + R() * 6;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * (0.55 + R() * 0.25), rad, mh, 9), mesaMat);
    m.position.set(Math.cos(a) * dist, mh / 2 - 0.5, Math.sin(a) * dist);
    m.rotation.y = R() * 3;
    scene.add(m);
  }

  // Materials shared by the buildings.
  const timberMat = new THREE.MeshStandardMaterial({ map: T.timber, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ map: T.corrugated, bumpMap: T.corrBump, bumpScale: 2, roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2e2a28', roughness: 0.8 });

  function addBox(w, h, d, mat, x, y, z, ry = 0, parent = scene) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---- Raised garden beds ----
  const bedGroups = [];
  const soilMats = [];
  const hitBoxes = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const selectMat = new THREE.LineBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0 });
  BEDS.forEach((b, i) => {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    scene.add(g);
    const plank = 0.07;
    addBox(BED_W, BED_H, plank, timberMat, 0, BED_H / 2, BED_D / 2, 0, g);
    addBox(BED_W, BED_H, plank, timberMat, 0, BED_H / 2, -BED_D / 2, 0, g);
    addBox(plank, BED_H, BED_D, timberMat, BED_W / 2, BED_H / 2, 0, 0, g);
    addBox(plank, BED_H, BED_D, timberMat, -BED_W / 2, BED_H / 2, 0, 0, g);
    const sm = new THREE.MeshStandardMaterial({ map: T.soil, roughness: 1, color: '#ffffff' });
    soilMats.push(sm);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(BED_W - plank, BED_H - 0.04, BED_D - plank), sm);
    soil.position.y = (BED_H - 0.04) / 2;
    soil.receiveShadow = true;
    g.add(soil);
    const plants = new THREE.Group();
    plants.position.y = BED_H - 0.03;
    g.add(plants);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(BED_W + 0.2, 1.4, BED_D + 0.2), hitMat);
    hit.position.y = 0.6;
    hit.userData = { kind: 'plot', index: i };
    g.add(hit);
    hitBoxes.push(hit);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BED_W + 0.12, BED_H + 0.02, BED_D + 0.12)), selectMat);
    outline.position.y = BED_H / 2;
    g.add(outline);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#b6ff6a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.set(3.2, 2.2, 1);
    glow.position.y = 0.8;
    g.add(glow);
    bedGroups.push({ g, plants, key: '', glow, sway: [] });
  });

  // ---- Fence around the paddock ----
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#5d4130', roughness: 1 });
  const fx0 = -2.3;
  const fx1 = 6.3;
  const fz0 = -2.4;
  const fz1 = 2.5;
  const posts = [];
  for (let x = fx0; x <= fx1 + 0.01; x += (fx1 - fx0) / 8) { posts.push([x, fz0], [x, fz1]); }
  for (let z = fz0; z <= fz1; z += (fz1 - fz0) / 4) { posts.push([fx0, z], [fx1, z]); }
  posts.forEach(([x, z]) => addBox(0.09, 0.9 + R() * 0.1, 0.09, fenceMat, x, 0.45, z, R() * 0.2));
  const wireMat = new THREE.LineBasicMaterial({ color: '#3e3028' });
  for (const yy of [0.55, 0.82]) {
    const pts = [[fx0, fz0], [fx1, fz0], [fx1, fz1], [1.2, fz1]].map(([x, z]) => new THREE.Vector3(x, yy, z));
    pts.push(new THREE.Vector3(0.2, yy, fz1), new THREE.Vector3(fx0, yy, fz1), new THREE.Vector3(fx0, yy, fz0));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // ---- Mabel the reactor ----
  const mabel = new THREE.Group();
  mabel.position.set(MABEL.x, 0, MABEL.z);
  mabel.rotation.y = 0.35;
  scene.add(mabel);
  const steelMat = new THREE.MeshStandardMaterial({ map: T.steel, roughness: 0.55, metalness: 0.6 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(MABEL.r, MABEL.r * 1.04, MABEL.h, 40, 1, false), steelMat);
  body.position.y = MABEL.h / 2 + 0.12;
  body.castShadow = true;
  body.receiveShadow = true;
  mabel.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(MABEL.r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
  dome.scale.y = 0.55;
  dome.position.y = MABEL.h + 0.12;
  dome.castShadow = true;
  mabel.add(dome);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.14, 32), new THREE.MeshStandardMaterial({ color: '#9a9488', roughness: 1 }));
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  mabel.add(pad);
  const band = new THREE.Mesh(new THREE.TorusGeometry(MABEL.r + 0.01, 0.035, 8, 48), darkMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.3;
  mabel.add(band);
  const band2 = band.clone();
  band2.position.y = MABEL.h + 0.08;
  mabel.add(band2);
  // A corrugated iron patch, riveted on.
  const patch = new THREE.Mesh(new THREE.CylinderGeometry(MABEL.r + 0.02, MABEL.r + 0.02, 0.45, 16, 1, true, -0.9, 0.6), ironMat);
  patch.position.y = 0.55;
  mabel.add(patch);
  // Chimney.
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#555a56', roughness: 0.6, metalness: 0.6 }));
  chimney.position.set(0.35, MABEL.h + 0.55, -0.2);
  chimney.castShadow = true;
  mabel.add(chimney);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), darkMat);
  cap.position.set(0.35, MABEL.h + 0.92, -0.2);
  mabel.add(cap);
  // Face: two gauge dials as eyes, eyelids, and a glowing vent.
  const faceZ = MABEL.r + 0.02;
  const eyeY = 0.98;
  const eyeR = 0.2;
  const bezelMat = new THREE.MeshStandardMaterial({ color: '#3e423e', roughness: 0.5, metalness: 0.7 });
  const dialMat = new THREE.MeshStandardMaterial({ map: T.dial, roughness: 0.4, emissive: '#3a3020', emissiveIntensity: 0 });
  const lidPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const lidMat = new THREE.MeshStandardMaterial({ color: '#76837e', roughness: 0.5, metalness: 0.6, clippingPlanes: [lidPlane], side: THREE.DoubleSide });
  const needles = [];
  const face = new THREE.Group();
  mabel.add(face);
  [-0.32, 0.32].forEach((ex) => {
    const angle = ex / MABEL.r;
    const eye = new THREE.Group();
    eye.position.set(Math.sin(angle) * faceZ, eyeY, Math.cos(angle) * faceZ);
    eye.rotation.y = angle;
    face.add(eye);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(eyeR + 0.02, 0.035, 10, 32), bezelMat);
    bezel.position.z = 0.04;
    eye.add(bezel);
    const dialMesh = new THREE.Mesh(new THREE.CircleGeometry(eyeR, 32), dialMat);
    dialMesh.position.z = 0.03;
    eye.add(dialMesh);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.015, eyeR * 0.85, 0.01), new THREE.MeshStandardMaterial({ color: '#a8302a' }));
    needle.geometry.translate(0, eyeR * 0.42, 0);
    needle.position.z = 0.045;
    eye.add(needle);
    needles.push(needle);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(eyeR + 0.015, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    lid.rotation.x = Math.PI / 2;
    lid.scale.set(1, 0.35, 1);
    lid.position.z = 0.035;
    eye.add(lid);
  });
  const ventMat = new THREE.MeshStandardMaterial({ color: '#2a2018', emissive: '#ffa03a', emissiveIntensity: 2, roughness: 0.4 });
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.08), ventMat);
  vent.position.set(0, 0.62, faceZ + 0.01);
  face.add(vent);
  const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.17, 0.05), darkMat);
  ventFrame.position.set(0, 0.62, faceZ - 0.01);
  face.add(ventFrame);
  const reactorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffa04a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  reactorGlow.position.set(0, 0.7, faceZ + 0.3);
  reactorGlow.scale.set(3.4, 2.4, 1);
  face.add(reactorGlow);
  // Cables from Mabel to the beds.
  const cableMat = new THREE.MeshStandardMaterial({ color: '#202020', roughness: 0.7 });
  [[[MABEL.x + 0.8, 0.25, MABEL.z + 0.1], [-2.0, 0.05, 0.2], [-1.55, 0.2, 1.0]], [[MABEL.x + 0.85, 0.4, MABEL.z - 0.3], [-2.0, 0.05, -0.9], [-1.55, 0.2, -1.0]]].forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.03, 6), cableMat);
    tube.castShadow = true;
    scene.add(tube);
  });
  const mabelHit = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 12), hitMat);
  mabelHit.position.set(MABEL.x, 1.1, MABEL.z);
  mabelHit.userData = { kind: 'reactor' };
  scene.add(mabelHit);

  // The sign beside Mabel.
  const signPost = addBox(0.07, 1.1, 0.07, timberMat, MABEL.x - 1.5, 0.55, MABEL.z + 1.6, 0.3);
  signPost.castShadow = true;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.34), new THREE.MeshStandardMaterial({ map: T.sign, roughness: 0.9, side: THREE.DoubleSide }));
  sign.position.set(MABEL.x - 1.5, 1.0, MABEL.z + 1.65);
  sign.rotation.set(0, 0.3, 0.04);
  sign.castShadow = true;
  scene.add(sign);

  // ---- The farmhouse ----
  const house = new THREE.Group();
  house.position.set(9.5, 0, -4.2);
  house.rotation.y = -0.35;
  scene.add(house);
  const wbMat = new THREE.MeshStandardMaterial({ map: T.weatherboard, roughness: 0.85 });
  wbMat.map.wrapS = wbMat.map.wrapT = THREE.RepeatWrapping;
  wbMat.map.repeat.set(2, 1);
  addBox(6, 2.6, 4, wbMat, 0, 1.3 + 0.3, 0, 0, house);
  addBox(6.3, 0.3, 4.3, new THREE.MeshStandardMaterial({ color: '#6a4e38', roughness: 1 }), 0, 0.15, 0, 0, house);
  const roofGeo = new THREE.PlaneGeometry(6.8, 2.6);
  [-1, 1].forEach((s) => {
    const roof = new THREE.Mesh(roofGeo, ironMat);
    roof.position.set(0, 3.45, s * 1.05);
    roof.rotation.x = s > 0 ? -Math.PI / 2 + 0.62 : -Math.PI / 2 - 0.62 + Math.PI;
    roof.castShadow = true;
    roof.receiveShadow = true;
    house.add(roof);
  });
  const gable = new THREE.Shape();
  gable.moveTo(-2, 0);
  gable.lineTo(0, 1.4);
  gable.lineTo(2, 0);
  const gableGeo = new THREE.ShapeGeometry(gable);
  [-3.0, 3.0].forEach((x) => {
    const gm = new THREE.Mesh(gableGeo, wbMat);
    gm.position.set(x, 2.9, 0);
    gm.rotation.y = Math.PI / 2;
    house.add(gm);
  });
  // Verandah across the front.
  const verMat = ironMat;
  const ver = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.9), verMat);
  ver.position.set(0, 2.55, 2.85);
  ver.rotation.x = -Math.PI / 2 + 0.22;
  ver.castShadow = true;
  house.add(ver);
  const postMat = new THREE.MeshStandardMaterial({ color: '#e4d8bc', roughness: 0.8 });
  for (let k = 0; k < 5; k++) addBox(0.1, 2.3, 0.1, postMat, -3.1 + k * 1.55, 1.3, 3.7, 0, house);
  addBox(6.6, 0.12, 1.8, timberMat, 0, 0.32, 2.9, 0, house);
  // Windows (lit at night) and a door.
  const winMat = new THREE.MeshStandardMaterial({ color: '#1e1c1c', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.2, metalness: 0.3 });
  [-1.8, 1.8].forEach((x) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), winMat);
    w.position.set(x, 1.85, 2.01);
    house.add(w);
    addBox(1.04, 0.07, 0.06, postMat, x, 2.33, 2.03, 0, house);
    addBox(1.04, 0.07, 0.06, postMat, x, 1.37, 2.03, 0, house);
    addBox(0.05, 0.9, 0.05, postMat, x, 1.85, 2.03, 0, house);
  });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), new THREE.MeshStandardMaterial({ color: '#5a3a2a', roughness: 0.8 }));
  door.position.set(0, 1.25, 2.01);
  house.add(door);
  // A chair on the verandah, and a washing line.
  addBox(0.5, 0.06, 0.5, timberMat, -2.4, 0.75, 3.0, 0.3, house);
  addBox(0.5, 0.6, 0.06, timberMat, -2.45, 1.05, 2.77, 0.3, house);
  const lineCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(3.4, 1.9, 2.5), new THREE.Vector3(5.2, 1.75, 3.1), new THREE.Vector3(7, 1.9, 3.6)]);
  house.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lineCurve.getPoints(10)), wireMat));
  ['#e26aa8', '#f6efe0', '#6f8c86'].forEach((c, k) => {
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 1 }));
    const p = lineCurve.getPoint(0.25 + k * 0.25);
    cloth.position.set(p.x, p.y - 0.32, p.z);
    cloth.rotation.y = -0.3;
    cloth.castShadow = true;
    house.add(cloth);
  });

  // ---- Water tank on a timber stand ----
  const tank = new THREE.Group();
  tank.position.set(14, 0, -2.5);
  scene.add(tank);
  [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([x, z]) => addBox(0.16, 2.4, 0.16, timberMat, x, 1.2, z, 0, tank));
  addBox(2, 0.14, 2, timberMat, 0, 2.45, 0, 0, tank);
  const tankMat = new THREE.MeshStandardMaterial({ map: T.corrugated, bumpMap: T.corrBump, bumpScale: 2, color: '#a8c8c0', roughness: 0.5, metalness: 0.5 });
  const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.9, 32), tankMat);
  tankBody.position.y = 3.5;
  tankBody.castShadow = true;
  tank.add(tankBody);
  const tankTop = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.35, 32), tankMat);
  tankTop.position.y = 4.62;
  tank.add(tankTop);

  // ---- Windmill (the blades turn) ----
  const mill = new THREE.Group();
  mill.position.set(16, 0, -8);
  scene.add(mill);
  const lattice = new THREE.MeshStandardMaterial({ color: '#6b5a50', roughness: 0.7, metalness: 0.5 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 8.4, 6), lattice);
    leg.position.set(sx * 0.6, 4.1, sz * 0.6);
    leg.rotation.set(sz * 0.08, 0, -sx * 0.08);
    leg.castShadow = true;
    mill.add(leg);
  });
  for (let y = 1.2; y < 8; y += 1.4) {
    const k = 1 - y / 9;
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([dx, dz]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.04 : 1.4 * k + 0.1, 0.04, dz ? 0.04 : 1.4 * k + 0.1), lattice);
      bar.position.set(dx * (0.72 * k + 0.05), y, dz * (0.72 * k + 0.05));
      mill.add(bar);
    });
  }
  const wheel = new THREE.Group();
  wheel.position.set(0, 8.4, 0.5);
  mill.add(wheel);
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#cfc8b4', roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
  const bladeRust = new THREE.MeshStandardMaterial({ color: '#9a5a3a', roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide });
  for (let k = 0; k < 14; k++) {
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.4), k % 5 === 0 ? bladeRust : bladeMat);
    blade.geometry.translate(0, 1.0, 0);
    blade.rotation.z = (k / 14) * Math.PI * 2;
    blade.rotateY(0.5);
    blade.castShadow = true;
    wheel.add(blade);
  }
  const vane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), bladeRust);
  vane.position.set(0, 8.4, -1.3);
  vane.rotation.y = Math.PI / 2;
  mill.add(vane);

  // ---- Dead gum trees ----
  const barkMat = new THREE.MeshStandardMaterial({ color: '#d8cbb8', roughness: 0.9 });
  function gum(x, z, s) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    scene.add(tree);
    function branch(parent, len, rad, depth) {
      const geo = new THREE.CylinderGeometry(rad * 0.65, rad, len, 6);
      geo.translate(0, len / 2, 0);
      const m = new THREE.Mesh(geo, barkMat);
      m.castShadow = true;
      parent.add(m);
      if (depth >= 4) return;
      const n = depth === 0 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const pivot = new THREE.Group();
        pivot.position.y = len * (0.75 + R() * 0.25);
        pivot.rotation.set((R() - 0.5) * 1.3, R() * Math.PI * 2, (R() - 0.5) * 1.3);
        m.add(pivot);
        branch(pivot, len * (0.6 + R() * 0.2), rad * 0.6, depth + 1);
      }
    }
    branch(tree, 2.6, 0.22, 0);
  }
  gum(-10, 4, 1.2);
  gum(19, 3, 1.0);
  gum(-22, -22, 1.4);
  gum(26, -30, 1.3);
  gum(-35, -45, 1.6);

  // ---- Distant billboard and a collapsed shed ----
  const bb = new THREE.Group();
  bb.position.set(-15, 0, -16);
  bb.rotation.y = 0.45;
  scene.add(bb);
  [-1.8, 1.8].forEach((x) => addBox(0.15, 3.4, 0.15, timberMat, x, 1.7, 0, 0, bb));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.0), new THREE.MeshStandardMaterial({ map: T.billboard, roughness: 0.9 }));
  board.position.set(0, 3.4, 0.1);
  board.rotation.z = -0.03;
  board.castShadow = true;
  bb.add(board);
  const shed = new THREE.Group();
  shed.position.set(-11, 0, -5);
  shed.rotation.set(0, 0.6, 0);
  scene.add(shed);
  addBox(3, 1.6, 0.08, ironMat, 0, 0.8, -1, 0, shed);
  const fallen = addBox(3.1, 0.06, 2.2, ironMat, 0.2, 0.9, -0.1, 0, shed);
  fallen.rotation.z = 0.35;
  addBox(0.08, 1.2, 2, ironMat, -1.5, 0.6, 0, 0, shed);

  // ---- Grass tufts and wildflowers on the healed ground ----
  const tuftGeo = new THREE.ConeGeometry(0.035, 0.22, 3);
  tuftGeo.translate(0, 0.1, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: '#8aa04a', roughness: 1 });
  const TUFTS = 3200;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, TUFTS);
  const flowerGeo = new THREE.SphereGeometry(0.03, 6, 4);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const FLOWERS = 420;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWERS);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const fcols = ['#f2d45a', '#f6efe0', '#e26aa8', '#c9a6e8'].map((c) => new THREE.Color(c));
  let ti = 0;
  let fi = 0;
  while (ti < TUFTS || fi < FLOWERS) {
    const a = R() * Math.PI * 2;
    const rr = Math.sqrt(R()) * 0.95;
    const x = 1 + Math.cos(a) * 15 * rr;
    const z = Math.sin(a) * 8 * rr;
    if (x > fx0 - 0.3 && x < fx1 + 0.3 && z > fz0 - 0.3 && z < fz1 + 0.3) continue;
    if (Math.hypot(x - MABEL.x, z - MABEL.z) < 1.6) continue;
    if (Math.abs(x - 9.5) < 4.2 && Math.abs(z + 3) < 4) continue;
    if (ti < TUFTS) {
      for (let k = 0; k < 5 && ti < TUFTS; k++, ti++) {
        e.set((R() - 0.5) * 0.7, R() * 3, (R() - 0.5) * 0.7);
        q.setFromEuler(e);
        const sz = 0.5 + R() * 0.8;
        m4.compose(v3.set(x + (R() - 0.5) * 0.12, 0, z + (R() - 0.5) * 0.12), q, s3.set(sz, sz * (0.7 + R() * 0.6), sz));
        tufts.setMatrixAt(ti, m4);
        tufts.setColorAt(ti, cA.set('#a4b860').offsetHSL((R() - 0.5) * 0.05, (R() - 0.5) * 0.2, (R() - 0.5) * 0.15));
      }
    }
    if (fi < FLOWERS && R() < 0.45) {
      m4.compose(v3.set(x + 0.08, 0.16 + R() * 0.12, z), q.identity(), s3.set(1, 1, 1));
      flowers.setMatrixAt(fi, m4);
      flowers.setColorAt(fi, fcols[Math.floor(R() * fcols.length)]);
      fi++;
    }
  }
  scene.add(tufts);
  scene.add(flowers);

  // ---- Spores and dust ----
  function makePoints(n, area, colour, size) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = area.x + (R() - 0.5) * area.w;
      pos[i * 3 + 1] = R() * area.h;
      pos[i * 3 + 2] = area.z + (R() - 0.5) * area.d;
      seed[i] = R() * 100;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: T.glow, color: colour, size, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts, pos, seed, base: pos.slice(), mat, area };
  }
  const sporesG = makePoints(60, { x: 1, z: 0, w: 22, d: 12, h: 3 }, '#c6ff7a', 0.22);
  const sporesP = makePoints(25, { x: 1, z: 0, w: 22, d: 12, h: 3 }, '#ff8ad0', 0.2);
  const dust = makePoints(160, { x: 1, z: 0, w: 40, d: 26, h: 4 }, '#ffe6c0', 0.08);

  // Steam puffs (or sleepy "z"s) from the chimney.
  const puffMat = new THREE.SpriteMaterial({ map: T.glow, color: '#e8e2d8', transparent: true, opacity: 0, depthWrite: false });
  const zMat = new THREE.SpriteMaterial({ map: T.z, transparent: true, opacity: 0, depthWrite: false });
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(puffMat.clone());
    const z = new THREE.Sprite(zMat.clone());
    scene.add(s);
    scene.add(z);
    puffs.push({ s, z, born: -99 + i * 0.8 });
  }
  const chimneyTop = new THREE.Vector3();
  cap.getWorldPosition(chimneyTop);

  // ---------- crops ----------
  const leafGeo = new THREE.PlaneGeometry(1, 1, 1, 4);
  leafGeo.translate(0, 0.5, 0);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    lp.setZ(i, y * y * 0.35);
  }
  leafGeo.computeVertexNormals();
  const cropMats = {};
  for (const [id, c] of Object.entries(CROPS)) {
    cropMats[id] = {
      leaf: new THREE.MeshStandardMaterial({ map: T.leaf, color: new THREE.Color(c.leaf).lerp(new THREE.Color('#ffffff'), 0.15), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }),
      fruit: new THREE.MeshStandardMaterial({ color: c.fruit, roughness: 0.45, emissive: c.glow, emissiveIntensity: 0 }),
    };
  }
  const bulbGeo = new THREE.SphereGeometry(0.09, 16, 12);
  const flowerBudGeo = new THREE.SphereGeometry(0.035, 8, 6);
  const gourdGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.2 * (1 - 0.15 * t), (t - 0.5) * 0.34));
    }
    const g = new THREE.LatheGeometry(pts, 36);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.cos(a * 10);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    return g;
  })();
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.1, 5);

  const SPOTS = [[-0.62, -0.38], [0, -0.38], [0.62, -0.38], [-0.62, 0.36], [0, 0.36], [0.62, 0.36]];
  function buildPlant(id, f, ripe) {
    const g = new THREE.Group();
    const M = cropMats[id];
    const leaf = (len, wid, yaw, tilt) => {
      const l = new THREE.Mesh(leafGeo, M.leaf);
      l.scale.set(wid, len, 1);
      l.rotation.set(0, yaw, 0);
      l.rotateX(tilt);
      l.castShadow = true;
      g.add(l);
    };
    if (f < 0.12) {
      leaf(0.08, 0.05, 0, -0.6);
      leaf(0.08, 0.05, Math.PI, -0.6);
      return g;
    }
    const s = 0.35 + 0.65 * Math.min(1, f * 1.15);
    if (id === 'sparkbeet') {
      for (let k = 0; k < 7; k++) leaf(0.42 * s, 0.16 * s, (k / 7) * Math.PI * 2, -0.35 - (k % 2) * 0.2);
      if (f > 0.45) {
        const b = new THREE.Mesh(bulbGeo, M.fruit);
        b.scale.setScalar(0.5 + f * 0.7);
        b.position.y = 0.02;
        g.add(b);
      }
    } else if (id === 'duskspud') {
      for (let k = 0; k < 11; k++) leaf(0.3 * s, 0.17 * s, (k / 11) * Math.PI * 2 + k, -0.7 - (k % 3) * 0.25);
      if (f > 0.4) {
        for (let k = 0; k < 6; k++) {
          const b = new THREE.Mesh(flowerBudGeo, M.fruit);
          const a = (k / 6) * Math.PI * 2;
          b.position.set(Math.cos(a) * 0.1 * s, 0.26 * s + (k % 2) * 0.05, Math.sin(a) * 0.1 * s);
          g.add(b);
        }
      }
    } else {
      for (let k = 0; k < 5; k++) leaf(0.36 * s, 0.3 * s, (k / 5) * Math.PI * 2, -1.15);
      if (f > 0.3) {
        const gd = new THREE.Mesh(gourdGeo, M.fruit);
        const gs = Math.min(1, (f - 0.25) * 1.4);
        gd.scale.setScalar(gs);
        gd.position.set(0.05, 0.17 * gs, 0);
        gd.rotation.z = 0.25;
        gd.castShadow = true;
        g.add(gd);
        const stem = new THREE.Mesh(stemGeo, M.leaf);
        stem.position.set(0.0, 0.34 * gs, 0);
        g.add(stem);
      }
    }
    return g;
  }

  function syncPlots(state) {
    state.plots.forEach((p, i) => {
      const bg = bedGroups[i];
      const f = p.crop ? Math.min(1, p.growth / CROPS[p.crop].growH) : 0;
      const key = p.crop ? `${p.crop}:${Math.floor(f * 12)}` : '';
      if (key === bg.key) return;
      bg.key = key;
      bg.plants.clear();
      bg.sway = [];
      if (!p.crop) return;
      const ripe = isRipe(p);
      SPOTS.forEach(([sx, sz], k) => {
        const pl = buildPlant(p.crop, f, ripe);
        pl.position.set(sx * (BED_W / 2) * 0.95, 0, sz * (BED_D / 2) * 1.0);
        pl.rotation.y = (i * 7 + k * 13) % 6;
        bg.plants.add(pl);
        bg.sway.push(pl);
      });
    });
  }

  // ---------- camera framing for any screen shape ----------
  let vw = 1;
  let vh = 1;
  function resize(w, h) {
    vw = w;
    vh = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the reactor and the field across the screen: about 12 m wide.
    const portrait = w / h < 0.9;
    camera.fov = portrait ? 50 : 40;
    camera.updateProjectionMatrix();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = halfH * camera.aspect;
    const dist = Math.max(11, (portrait ? 4.8 : 8.5) / halfW);
    controls.target.set(TARGET.x, portrait ? 2.8 : TARGET.y, TARGET.z);
    controls.minDistance = Math.min(8, dist * 0.6);
    controls.maxDistance = dist * 1.5;
    if (!resize.done) {
      const dir = new THREE.Vector3(0.12, Math.sin(0.3), Math.cos(0.3)).normalize();
      camera.position.copy(controls.target).addScaledVector(dir, dist);
      resize.done = true;
    }
    controls.update();
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...hitBoxes, mabelHit], false);
    return hits.length ? hits[0].object.userData : null;
  }

  // ---------- per frame ----------
  let blinkAt = 3;
  let lastPuff = 0;
  let dormantFilter = null;
  function render(info) {
    const t = info.time / 1000;
    const state = info.state;
    const dormant = state.fuel <= 0;
    const fuelFrac = Math.max(0, Math.min(1, state.fuel / FUEL_MAX_H));
    lightAt(info.hour, L);
    const night = L.night;

    // Sun and moon.
    const h = info.hour;
    const dayK = (h - 5.6) / (19.4 - 5.6);
    const sunUp = dayK > 0 && dayK < 1;
    const ang = sunUp ? dayK * Math.PI : ((h + 24 - 19.4) % 24) / 10.2 * Math.PI;
    const dir = new THREE.Vector3(-Math.cos(ang) * 0.9, Math.max(0.08, Math.sin(ang)) * 0.8, -0.45).normalize();
    sun.position.copy(TARGET).addScaledVector(dir, 60);
    sun.color.copy(L.sun);
    sun.intensity = L.sunI;
    hemi.color.copy(L.hemiS);
    hemi.groundColor.copy(L.hemiG);
    hemi.intensity = L.hemiI;
    skyMat.uniforms.top.value.copy(L.top);
    skyMat.uniforms.bot.value.copy(L.bot);
    skyMat.uniforms.sunDir.value.copy(dir);
    skyMat.uniforms.sunCol.value.copy(sunUp ? L.sun : cA.set('#cfd8ff'));
    skyMat.uniforms.sunVis.value = sunUp ? 1 : 0.35;
    starMat.opacity = Math.max(0, night - 0.3) * 1.2;
    scene.fog.color.copy(L.fog);
    if (dormant) scene.fog.color.lerp(cA.set('#b89a7a'), 0.4);
    scene.fog.near = dormant ? 18 : 30;
    sky.position.copy(camera.position);

    // Mabel.
    const pulse = 0.9 + 0.1 * Math.sin(t * 1.7);
    const wake = info.wakeAt ? Math.max(0, 1 - (t - info.wakeAt) / 2.5) : 0;
    const glowAmt = dormant ? 0 : (0.35 + 0.65 * fuelFrac) * pulse;
    reactorLight.intensity = (glowAmt * (1.5 + 14 * night)) + wake * 40;
    ventMat.emissiveIntensity = dormant ? 0.02 : 1.2 + 2.5 * glowAmt + wake * 6;
    reactorGlow.material.opacity = Math.min(1, glowAmt * (0.15 + 0.7 * night) + wake);
    reactorGlow.scale.set(3.4 + wake * 8, 2.4 + wake * 6, 1);
    dialMat.emissiveIntensity = dormant ? 0 : night * 0.6;
    if (t > blinkAt + 0.16) blinkAt = t + 3 + ((t * 7.3) % 4);
    const blinking = t > blinkAt && t < blinkAt + 0.16;
    const lid = dormant || blinking ? 1 : 0.4;
    // Eyelids are clipped to a level that drops as the lid closes.
    const eyeWorldY = eyeY;
    lidPlane.constant = -(eyeWorldY + eyeR + 0.03 - lid * (2 * eyeR + 0.06));
    const na = -Math.PI * 0.65 + fuelFrac * Math.PI * 1.3;
    needles.forEach((n, k) => { n.rotation.z = -na + Math.sin(t * 3 + k) * 0.02; });

    // Puffs from the chimney.
    if (t - lastPuff > (dormant ? 1.6 : 0.9)) {
      lastPuff = t;
      const p = puffs.reduce((a, b) => (a.born < b.born ? a : b));
      p.born = t;
    }
    for (const p of puffs) {
      const age = t - p.born;
      const a = Math.max(0, 1 - age / 4);
      const pos = chimneyTop.clone().add(new THREE.Vector3(age * 0.25, 0.15 + age * 0.5, 0));
      p.s.position.copy(pos);
      p.z.position.copy(pos);
      const sz = 0.3 + age * 0.35;
      p.s.scale.set(sz, sz, 1);
      p.z.scale.set(0.25 + age * 0.08, 0.25 + age * 0.08, 1);
      p.s.material.opacity = dormant ? 0 : a * 0.35;
      p.z.material.opacity = dormant ? a * 0.95 : 0;
    }

    // Crops.
    syncPlots(state);
    state.plots.forEach((p, i) => {
      const bg = bedGroups[i];
      const wet = p.crop && p.wetUntil > info.now;
      soilMats[i].color.set(wet ? '#8a8a9a' : '#ffffff');
      soilMats[i].roughness = wet ? 0.55 : 1;
      bg.sway.forEach((pl, k) => { pl.rotation.z = Math.sin(t * 1.3 + i * 2 + k) * 0.05; });
      if (!p.crop) { bg.glow.material.opacity = 0; return; }
      const c = CROPS[p.crop];
      const f = Math.min(1, p.growth / c.growH);
      const ripe = isRipe(p);
      bg.glow.material.color.set(c.glow);
      bg.glow.material.opacity = (dormant ? 0.25 : 1) * f * (ripe ? 0.6 : 0.3) * (0.02 + 0.3 * night) * (0.9 + 0.1 * Math.sin(t * 2 + i));
    });
    for (const id of Object.keys(cropMats)) {
      cropMats[id].fruit.emissiveIntensity = (dormant ? 0.1 : 1) * (0.15 + 0.9 * night);
    }
    selectMat.opacity = 0;
    if (info.selected >= 0) {
      selectMat.opacity = 0.6 + 0.35 * Math.sin(t * 4);
    }
    bedGroups.forEach((bg, i) => { bg.g.children[bg.g.children.length - 2].visible = info.selected === i; });

    // House windows glow at night.
    winMat.emissiveIntensity = Math.max(0, night - 0.3) * 3;
    houseLight.intensity = Math.max(0, night - 0.3) * 6;

    // Spores and dust drift.
    for (const P of [sporesG, sporesP, dust]) {
      const n = P.seed.length;
      const isDust = P === dust;
      for (let i = 0; i < n; i++) {
        const s = P.seed[i];
        if (isDust) {
          P.pos[i * 3] = P.area.x - P.area.w / 2 + ((P.base[i * 3] - P.area.x + P.area.w / 2 + t * (0.4 + (s % 1) * 0.8)) % P.area.w);
          P.pos[i * 3 + 1] = P.base[i * 3 + 1] + Math.sin(t * 0.7 + s) * 0.15;
        } else {
          P.pos[i * 3] = P.base[i * 3] + Math.sin(t * 0.3 + s) * 0.8;
          P.pos[i * 3 + 1] = ((P.base[i * 3 + 1] + t * (0.08 + (s % 1) * 0.12)) % P.area.h) + 0.2;
          P.pos[i * 3 + 2] = P.base[i * 3 + 2] + Math.cos(t * 0.25 + s) * 0.8;
        }
      }
      P.pts.geometry.attributes.position.needsUpdate = true;
    }
    sporesG.mat.opacity = (dormant ? 0.15 : 1) * (0.15 + 0.85 * night);
    sporesP.mat.opacity = sporesG.mat.opacity * 0.9;
    dust.mat.opacity = (1 - night) * 0.35 + (dormant ? 0.4 : 0);

    // Windmill.
    wheel.rotation.z = -t * 0.7;

    // Dormant: drain the colour from the whole scene.
    const filter = dormant ? 'saturate(0.45) sepia(0.18) brightness(0.92)' : 'none';
    if (filter !== dormantFilter) {
      canvas.style.filter = filter;
      dormantFilter = filter;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  canvas.style.transition = 'filter 1.5s ease';
  return { resize, render, pick, controls };
}
