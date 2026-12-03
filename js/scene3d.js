// The 3D farm: puts the world together, runs the time of day, and answers taps.
// The pieces live in js/world/. This file keeps the same small interface main.js uses:
// createScene(canvas) -> { resize, render, pick, controls }.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FUEL_MAX_H } from './state.js';
import { makeTextures } from './world/textures.js';
import { createSky } from './world/sky.js';
import { createGround } from './world/ground.js';
import { createMabel } from './world/mabel.js';
import { createBeds } from './world/beds.js';
import { createBuildings } from './world/buildings.js';
import { createCharacters } from './world/characters.js';
import { rng, bakeContactShadows, bakeStatic } from './world/util.js';
import { createDistance } from './world/distance.js';
import { weatherAt } from './weather.js';
import { createPost } from './world/post.js';

const BED_X = [-0.5, 2.0, 4.5];
const BED_Z = [-1.0, 1.0];
const TARGET = new THREE.Vector3(0.9, 1.9, 0.4);

// Where everything sits. Metres; +z is towards the camera at the start.
const LAYOUT = {
  beds: BED_Z.flatMap((z) => BED_X.map((x) => ({ x, z }))),
  mabel: { x: -3.3, z: 0.3, cableTo: [{ x: -1.55, z: -1.0 }, { x: -1.55, z: 1.0 }] },
  fence: { x0: -2.3, x1: 6.5, z0: -2.4, z1: 2.6 },
  house: { x: 12.5, z: -10.5, ry: -0.42 },
  tank: { x: 5.6, z: -6.8 },
  mill: { x: 4.5, z: -12.5 },
  pole: { x: 17, z: 3 },
  billboard: { x: -14, z: -14, ry: 0.35 },
  sign: { x: -4.9, z: 1.9 },
  shed: { x: -14, z: -4 },
  ruins: [{ x: -32, z: -36, ry: 0.3 }, { x: 26, z: -28, ry: -0.5 }],
  tyres: [[7.4, 1.4, true, true], [8.1, 2.1, true, false], [8.3, 1.1, false, false], [-5.0, -1.3, true, true], [4.0, -4.0, true, true], [-1.2, 3.4, true, true]],
  drums: [[8.9, -1.4, 0], [9.5, -1.0, 1], [4.4, -5.6, 2], [-5.3, -0.4, 3], [6.6, -7.6, 0]],
  crates: [[7.8, -2.6, 0.3], [-4.7, -2.2, 0.8]],
  clothesline: { x: 1.8, z: -5.6, ry: 0.1 },
  farmer: { x: 6.0, z: 0.9, ry: -Math.PI / 2 - 0.35 },
  dog: { x: 6.1, z: 2.0, ry: -2.3 },
};

// ---------- light through the day ----------
const KEYS = [
  { h: 0, sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#1d1a34', night: 1 },
  { h: 4.8, sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#272444', night: 1 },
  { h: 6.0, sun: '#ffb07a', sunI: 1.4, hemiS: '#9aa8d0', hemiG: '#6a3a28', hemiI: 0.6, fog: '#d8a088', night: 0.55 },
  { h: 7.6, sun: '#ffe2b8', sunI: 2.8, hemiS: '#b8d0e8', hemiG: '#8a5038', hemiI: 0.75, fog: '#e6cdb0', night: 0.08 },
  { h: 12, sun: '#fff4e4', sunI: 3.3, hemiS: '#c8dcf0', hemiG: '#9a5a3a', hemiI: 0.8, fog: '#dccfbc', night: 0 },
  { h: 16.5, sun: '#ffd8a0', sunI: 3.0, hemiS: '#c0d0e0', hemiG: '#9a5a3a', hemiI: 0.75, fog: '#e8cfaa', night: 0.05 },
  { h: 18.3, sun: '#ff9858', sunI: 2.0, hemiS: '#8a90c0', hemiG: '#7a3a24', hemiI: 0.6, fog: '#e69a72', night: 0.45 },
  { h: 19.5, sun: '#c87aa0', sunI: 0.8, hemiS: '#6a6aaa', hemiG: '#4a3028', hemiI: 0.95, fog: '#5e3e62', night: 0.85 },
  { h: 21, sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#221d3a', night: 1 },
  { h: 24, sun: '#8aa0ff', sunI: 0.7, hemiS: '#4a5aa0', hemiG: '#3a2a24', hemiI: 1.1, fog: '#1d1a34', night: 1 },
];
const cA = new THREE.Color();
const cB = new THREE.Color();
function lightAt(hour, out) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  let t = Math.max(0, Math.min(1, (hour - a.h) / (b.h - a.h)));
  t = t * t * (3 - 2 * t);
  for (const k of ['sun', 'hemiS', 'hemiG', 'fog']) out[k].copy(cA.set(a[k])).lerp(cB.set(b[k]), t);
  out.sunI = a.sunI + (b.sunI - a.sunI) * t;
  out.hemiI = a.hemiI + (b.hemiI - a.hemiI) * t;
  out.night = a.night + (b.night - a.night) * t;
  return out;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e6cdb0', 40, 240);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1200);
  camera.position.set(0.9, 9, 16);

  const post = createPost(renderer, scene, camera);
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

  const T = makeTextures(renderer.capabilities.getMaxAnisotropy());
  const R = rng(99);
  const L = { sun: new THREE.Color(), hemiS: new THREE.Color(), hemiG: new THREE.Color(), fog: new THREE.Color(), sunI: 1, hemiI: 1, night: 0 };

  // ---- Lights: sky fill, the sun (the only shadow caster) ----
  const hemi = new THREE.HemisphereLight('#c8dcf0', '#9a5a3a', 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e4', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -19; sc.right = 19; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  const SHADOW_CENTRE = new THREE.Vector3(3.5, 0, -2.5);
  sun.target.position.copy(SHADOW_CENTRE);

  // ---- The world ----
  const sky = createSky(scene, renderer, T);
  const distance = createDistance(scene, T);
  let forcedWeather = null;
  let lastWeather = weatherAt(Date.now());
  const ground = createGround(scene, T, LAYOUT);
  const mabel = createMabel(scene, T, LAYOUT.mabel);
  const beds = createBeds(scene, T, LAYOUT.beds);
  const buildings = createBuildings(scene, T, LAYOUT);
  const people = createCharacters(scene, LAYOUT);
  bakeContactShadows(scene);
  bakeStatic(scene);
  const hitTargets = [...beds.hits, mabel.hit];

  // ---- Spores, moths and dust ----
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
  const sporesG = makePoints(70, { x: 1.5, z: 0, w: 20, d: 10, h: 2.6 }, '#c6ff7a', 0.2);
  const sporesP = makePoints(25, { x: 1.5, z: 0, w: 20, d: 10, h: 2.6 }, '#ff8ad0', 0.18);
  const moths = makePoints(14, { x: 1.5, z: 0.3, w: 10, d: 5, h: 1.6 }, '#fff0b0', 0.3);
  const dust = makePoints(160, { x: 1, z: 0, w: 40, d: 26, h: 4 }, '#ffe6c0', 0.07);
  // Storm dust: streaks of red grit blowing through, only when the wind brings dust.
  const grit = makePoints(700, { x: 2, z: 0, w: 60, d: 40, h: 7 }, '#d88a5a', 0.16);
  grit.mat.blending = THREE.NormalBlending;

  // Steam from Mabel's chimney while she runs.
  const puffs = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#e8e2d8', transparent: true, opacity: 0, depthWrite: false }));
    scene.add(s);
    puffs.push({ s, born: -99 + i * 0.8, drift: R() });
  }

  // ---------- camera framing for any screen shape ----------
  let vw = 1;
  let vh = 1;
  let framed = false;
  const LENS = { p: 0.3, d: 0.24, pe: 0.38, de: 0.22, dx: 0.12, ...(window.__lens || {}) };
  function resize(w, h) {
    vw = w;
    vh = h;
    renderer.setSize(w, h, false);
    post.resize(w, h);
    camera.aspect = w / h;
    const portrait = w / h < 0.9;
    camera.fov = portrait ? 50 : 40;
    camera.updateProjectionMatrix();
    // Lens shift: slide the picture down so the farm sits low and the sky gets the top of the screen,
    // without tipping the camera (which would make everything lean).
    camera.projectionMatrix.elements[9] = portrait ? LENS.p : LENS.d;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = halfH * camera.aspect;
    // Fit Mabel and the beds across the screen: about 11 m wide.
    const dist = Math.max(portrait ? 9 : 11, (portrait ? 5.3 : 8.5) / halfW);
    controls.target.set(portrait ? 0.4 : TARGET.x, portrait ? 1.0 : TARGET.y, portrait ? TARGET.z - 0.6 : TARGET.z);
    controls.minDistance = Math.min(7, dist * 0.55);
    controls.maxDistance = dist * 1.5;
    if (!framed) {
      const el = portrait ? LENS.pe : LENS.de;
      const dir = new THREE.Vector3(portrait ? -0.05 : LENS.dx, Math.sin(el), Math.cos(el)).normalize();
      camera.position.copy(controls.target).addScaledVector(dir, dist);
      framed = true;
    }
    controls.update();
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(hitTargets, false);
    return hits.length ? hits[0].object.userData : null;
  }

  // ---------- per frame ----------
  const dir = new THREE.Vector3();
  const groundCol = new THREE.Color();
  const dustCol = new THREE.Color();
  const puffOff = new THREE.Vector3();
  let lastPuff = 0;
  let dormantFilter = null;
  function render(info) {
    const t = info.time / 1000;
    const state = info.state;
    const dormant = state.fuel <= 0;
    const fuelFrac = Math.max(0, Math.min(1, state.fuel / FUEL_MAX_H));
    lightAt(info.hour, L);
    const night = L.night;
    const w = weatherAt(info.now, forcedWeather);
    lastWeather = w;
    const wind = (0.8 + 0.35 * Math.sin(t * 0.13) + 0.15 * Math.sin(t * 0.47)) * w.wind;

    // Sun by day, moonlight by night (from the same side, so shadows stay sensible).
    const h = info.hour;
    const dayK = (h - 5.6) / (19.4 - 5.6);
    const sunUp = dayK > 0 && dayK < 1;
    const ang = sunUp ? dayK * Math.PI : ((h + 24 - 19.4) % 24) / 10.2 * Math.PI;
    const elev = sunUp ? Math.sin(ang) : -0.2;
    dir.set(-Math.cos(ang) * 0.9, elev * 0.8, -0.45).normalize();
    const lightDir = dir.clone();
    lightDir.y = Math.max(0.12, lightDir.y);
    if (!sunUp) lightDir.set(0.4, 0.75, 0.3).normalize();
    sun.position.copy(SHADOW_CENTRE).addScaledVector(lightDir, 70);
    sun.color.copy(L.sun);
    sun.intensity = L.sunI * (1 - w.sunDim);
    // Cloud and dust soften shadows: less direct sun, more sky light.
    hemi.color.copy(L.hemiS).lerp(cA.set('#b8b4ac'), w.cloudDark * 0.5 * (1 - night));
    hemi.groundColor.copy(L.hemiG);
    hemi.intensity = L.hemiI * (1 + w.sunDim * 0.45);
    dustCol.copy(cA.set('#c8703e')).lerp(L.fog, 0.35).multiplyScalar(1 - night * 0.75);
    scene.fog.color.copy(L.fog).lerp(cB.set('#b8b2ac').multiplyScalar(1 - night * 0.8), w.cloudDark * 0.35).lerp(dustCol, w.dust * 0.8);
    if (dormant) scene.fog.color.lerp(cA.set('#b89a7a'), 0.4);
    scene.fog.near = dormant ? 22 : 30 - w.haze * 18;
    scene.fog.far = 420 - w.haze * 300 - w.dust * 60;
    groundCol.copy(L.hemiG);
    sky.update({ dir, night, sunCol: L.sun, time: t, camera, groundCol, weather: w, dustCol });
    distance.update({ horizon: scene.fog.color, night, sun: L.sun });
    ground.update(t, wind);

    const wake = info.wakeAt ? Math.max(0, 1 - (t - info.wakeAt) / 2.5) : 0;
    mabel.update(t, { dormant, fuelFrac, night, wake });
    beds.update(t, { state, now: info.now, night, dormant, selected: info.selected, wind });
    buildings.update(t, { night, wind });
    people.update(t, { night });

    // Steam from the chimney, drifting with the wind.
    if (!dormant && t - lastPuff > 0.8) {
      lastPuff = t;
      const p = puffs.reduce((a, b) => (a.born < b.born ? a : b));
      p.born = t;
    }
    for (const p of puffs) {
      const age = t - p.born;
      const a = Math.max(0, 1 - age / 4.5);
      p.s.position.copy(mabel.chimneyTop).add(puffOff.set(age * 0.3 * wind + p.drift * 0.1, 0.1 + age * 0.45, -age * 0.1));
      const sz = 0.25 + age * 0.35;
      p.s.scale.set(sz, sz, 1);
      p.s.material.opacity = a * (0.28 - night * 0.12);
    }

    // Spores, moths and dust drift.
    const gritOn = w.dust > 0.3;
    grit.pts.visible = gritOn;
    for (const P of gritOn ? [sporesG, sporesP, moths, dust, grit] : [sporesG, sporesP, moths, dust]) {
      const n = P.seed.length;
      for (let i = 0; i < n; i++) {
        const s = P.seed[i];
        if (P === grit) {
          P.pos[i * 3] = P.area.x - P.area.w / 2 + ((P.base[i * 3] - P.area.x + P.area.w / 2 + t * (3 + (s % 1) * 4) * wind) % P.area.w);
          P.pos[i * 3 + 1] = P.base[i * 3 + 1] * (0.4 + 0.6 * ((s * 7) % 1)) + Math.sin(t * 2 + s) * 0.3;
          P.pos[i * 3 + 2] = P.base[i * 3 + 2] + Math.sin(t * 0.8 + s) * 0.6;
        } else if (P === dust) {
          P.pos[i * 3] = P.area.x - P.area.w / 2 + ((P.base[i * 3] - P.area.x + P.area.w / 2 + t * (0.4 + (s % 1) * 0.8) * wind) % P.area.w);
          P.pos[i * 3 + 1] = P.base[i * 3 + 1] + Math.sin(t * 0.7 + s) * 0.15;
        } else if (P === moths) {
          // Moths flutter in little loops.
          P.pos[i * 3] = P.base[i * 3] + Math.sin(t * 0.9 + s) * 1.2 + Math.sin(t * 7 + s) * 0.05;
          P.pos[i * 3 + 1] = 0.5 + P.base[i * 3 + 1] * 0.6 + Math.sin(t * 1.7 + s * 2) * 0.25;
          P.pos[i * 3 + 2] = P.base[i * 3 + 2] + Math.cos(t * 0.7 + s) * 1.0;
        } else {
          P.pos[i * 3] = P.base[i * 3] + Math.sin(t * 0.3 + s) * 0.8;
          P.pos[i * 3 + 1] = ((P.base[i * 3 + 1] + t * (0.08 + (s % 1) * 0.12)) % P.area.h) + 0.2;
          P.pos[i * 3 + 2] = P.base[i * 3 + 2] + Math.cos(t * 0.25 + s) * 0.8;
        }
      }
      P.pts.geometry.attributes.position.needsUpdate = true;
    }
    sporesG.mat.opacity = (dormant ? 0.15 : 1) * (0.12 + 0.88 * night);
    sporesP.mat.opacity = sporesG.mat.opacity * 0.9;
    moths.mat.opacity = (dormant ? 0.1 : 1) * Math.max(0, night - 0.2) * 1.2;
    dust.mat.opacity = (1 - night) * 0.3 + (dormant ? 0.4 : 0) + w.dust * 0.3;
    grit.mat.opacity = Math.min(1, (w.dust - 0.3) * 1.2) * (0.55 - night * 0.3);

    // Dormant: drain the colour from the whole scene.
    const filter = dormant ? 'saturate(0.45) sepia(0.18) brightness(0.92)' : 'none';
    if (filter !== dormantFilter) {
      canvas.style.filter = filter;
      dormantFilter = filter;
    }

    controls.update();
    post.render(t, { night, dust: w.dust });
  }

  canvas.style.transition = 'filter 1.5s ease';
  // For the private test tools: lets a test script move the camera.
  if (/[?&]dev\b/.test(location.search)) window.__glowCam = { camera, controls, renderer, scene, setWeather: (k) => { forcedWeather = k || null; } };
  return {
    resize, render, pick, controls,
    weather: () => lastWeather,
    post,
    setWeather: (kind) => { forcedWeather = kind || null; },
  };
}
