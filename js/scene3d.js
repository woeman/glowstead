// The 3D farm: puts the world together, runs the time of day, and answers taps.
// The pieces live in js/world/. This file keeps the same small interface main.js uses:
// createScene(canvas) -> { resize, render, pick, controls }.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MOUSE, TOUCH } from 'three';
import { FUEL_MAX_H } from './state.js';
import { makeTextures } from './world/textures.js';
import { createSky } from './world/sky.js';
import { createGround } from './world/ground.js';
import { createMabel } from './world/mabel.js';
import { createBeds } from './world/beds.js';
import { createBuildings } from './world/buildings.js';
import { createCharacters } from './world/characters.js';
import { rng, bakeContactShadows, bakeStatic, bakeGroup, fixAllNormals } from './world/util.js';
import { createDistance, ROAD, roadPoles } from './world/distance.js';
import { weatherAt } from './weather.js';
import { createPost } from './world/post.js';
import { PHONE, SCENERY, createGovernor } from './world/quality.js';
import { createJunk } from './world/junk.js';
import { createPosters } from './world/posters.js';
import { createDiner } from './world/diner.js';
import { createYard, YARD_PATH } from './world/yard.js';
import { createPond } from './world/pond.js';
import { createTracks } from './world/tracks.js';
import { createGarden } from './world/garden.js';
import { createTown, SITES, SPOT_AT, FOREST } from './world/town.js';
import { GUEST_AT, SHOW_AT } from './world/visitors.js';
import { createOddSky } from './world/oddsky.js';
import { ODD } from './weeks/odd.js';
import { giantAge } from './town.js';
import { createGums } from './world/gums.js';
import { swapPair, underpaint, streakUnder } from './world/phototex.js';
import { heightAt, BACK_POND, GUMS } from './world/ground.js';
import { FIELD_POS, fieldBox, fieldOf, tileAtPoint } from './farmland.js';

const BED_X = [-0.5, 2.0, 4.5];
const BED_Z = [-1.0, 1.0];
const TARGET = new THREE.Vector3(0.9, 1.9, 0.4);

// Where everything sits. Metres; +z is towards the camera at the start.
const LAYOUT = {
  // The six little garden beds by the house are gone (Will, Dec 17: "Please lose it"): their ground is lawn.
  // BED_X and BED_Z only say where they stood, for older code that still reads them.
  beds: [],
  // Mabel stands out west by the caravan, the bowser and the solar panels, with the farm's other
  // machinery, not in front of the house (Will, Dec 17: "somewhere more sensible"). Her old spot by
  // the tank is lawn in the house garden now.
  mabel: { x: -31.8, z: -3.2, cableTo: [] },
  house: { x: 12.5, z: -10.5, ry: -0.42 },
  tank: { x: 5.6, z: -6.8 },
  pole: { x: 18.4, z: 3.0 },
  // The farm's tiles, spread over the open ground round the garden beds (ground.js lays them out):
  // one square of tilled earth for each tile you own, planted straight into the ground in rows.
  // Tiles you don't own yet stay grass. Nothing is fenced.
  field: { x0: 10.4, z0: -2.6, step: 1.25, size: 1.2 },
  // The rest of the green is farmable too, except the road and whatever stands on the ground:
  // [x, z, radius] for the old machinery, sheds, ruins, gums and the roadhouse (Will, Dec 12).
  road: ROAD,
  clearings: [
    [-30, -36, 3], [-32, -36, 6],
    // The caravan, the containers, the solar array and the old bowser, moved just off the green
    // (junk.js JUNK_AT). The ute, the broken shed and the billboard are gone (Will, Dec 12).
    [-34.5, 2.5, 3.6], [-33.5, -22.5, 4.2], [-34.2, -19.2, 4.2], [37.5, -15, 4.2], [-35.5, -9.5, 5.2], [-32.4, 5.6, 2.4],
    // The gums, moved out to the rim of the green (ground.js GUMS).
    ...GUMS.map(([x, z]) => [x, z, 2.6]),
    [-1.6, -26.2, 7], [-8.7, -21.8, 2.2], [6.7, -22.6, 3.6],
    ...roadPoles().map(([x, z]) => [x, z, 1.2]),
  ],
  // The hoarding stands out along the road past the roadhouse, and the yard runs straight
  // from the paddock to the roadhouse's back step.
  hoarding: { x: -12, z: -50, ry: 0.2 },
  diner: { x: -1.6, z: -26.2, ry: -0.08 },
  // Its footprint (diner.js: a 9 m body with 2.2 m round ends), for planting round its back.
  roadhouse: { x: -1.6, z: -26.2, ry: -0.08, len: 9, rad: 2.2 },
  yard: { path: YARD_PATH, spots: [[-0.9, -12.9, 2.9], [2.85, -16.6, 2.6], [-1.6, -26.2, 7.5]] },
  // The homestead's own yard, kept as lawn and garden between the main lane, the top lane, the cross
  // lane and the east lane: the house, the beds, Mabel, the tank, the pond, the fire pit, the pergola.
  homeYard: { x0: -4.0, x1: 19.8, z0: -19.5, z1: 4.3 },
  sign: { x: -30.6, z: -5.6 }, // beside Mabel, out by the caravan
  // The second ruin, out the back, made way for the big pond (Will, Dec 12).
  ruins: [{ x: -32, z: -36, ry: 0.3 }],
  // The clutter (old tyres, crates) sits round Mabel out by the caravan, out of the house garden and
  // off the planted ground. No more oil drums (Will, Dec 12).
  tyres: [[-34.4, -3.3, true, true], [-35.1, -4.0, true, false], [-34.0, -4.2, false, false], [-35.4, -2.4, true, true], [-36.2, -1.6, true, true], [-36.0, -3.1, true, true]],
  drums: [],
  crates: [[-34.6, -1.5, 0.3], [-33.7, -0.5, 0.8]],
  // The washing line, in the side yard between the tank and the house.
  clothesline: { x: 6.2, z: -10.7, ry: 1.05 },
  farmer: { x: 6.0, z: 0.9, ry: -Math.PI / 2 - 0.35 },
  dog: { x: 6.1, z: 2.0, ry: -2.3 },
  // What stood round the beds in tile layout 3 ([x, z, radius]): the patch round the beds keeps the
  // tiles it had then, in the same order, so saves don't shuffle. A tile there that something now
  // stands on hands its place to the nearest bit of ground that was freed up (ground.js).
  nearKeep: [
    [-8.6, -2.2, 2.3], [5.6, -6.8, 2.0], [6.0, 0.9, 0.9], [6.1, 2.0, 0.8], [-6.6, -0.2, 0.8], [18.2, 4.4, 1.2], [-4.8, -3.2, 2.6], [19.5, -1.5, 2.2],
    [7.6, -4.4, 0.85], [8.3, -5.1, 0.85], [7.2, -5.3, 0.85], [-10.2, -0.6, 0.85], [4.0, -4.0, 0.85], [-9.6, 0.9, 0.85],
    [8.9, -1.4, 0.75], [9.1, -0.5, 0.75], [4.4, -5.6, 0.75], [-10.6, -3.6, 0.75], [6.6, -7.6, 0.75],
    [7.8, -2.6, 0.8], [-8.0, -4.8, 0.8],
  ],
};

// The paddocks (farmland.js): the whole green between the farm lanes, every square a tile.
LAYOUT.field.spots = FIELD_POS.map((q) => ({ x: q.x, z: q.z }));
LAYOUT.field.spots.near = FIELD_POS.length;
// Where the town, the decorations and the forest go (js/world/town.js): kept clear of rocks and
// scrub from the start, so nothing pokes through a floor later. No tiles are on any of it.
const ROOM = { station: 13, bath: 10 };
LAYOUT.keepOff = [
  ...Object.entries(SITES).map(([id, [x, z]]) => [x, z, ROOM[id] || 6]), ...Object.values(SPOT_AT).map(([x, z]) => [x, z, 2.6]),
  [GUEST_AT[0], GUEST_AT[1], 5], [SHOW_AT[0], SHOW_AT[1], 10],
  [FOREST.x, FOREST.z, 13], [FOREST.x, FOREST.z - 9, 9], [FOREST.x, FOREST.z + 9, 9],
];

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
  // No anti-aliasing on the screen itself: the finishing pass does its own, so this would be wasted work.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  // Phones use the plainer shadow filter: nearly the same look for a fraction of the work.
  renderer.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  // Shadows are redrawn on a schedule set by the quality ladder, not automatically every frame.
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e6cdb0', 40, 240);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1200);
  camera.position.set(0.9, 9, 16);

  const post = createPost(renderer, scene, camera);
  let shadowEvery = 1;
  let frameNo = 0;
  const governor = createGovernor((q) => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
    shadowEvery = q.shadowEvery;
    post.configure(q);
  });
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  // Moving about: one finger (or the left mouse button) slides the camera across the farm,
  // two fingers pinch to zoom and twist to turn. The turn button swaps one finger to turning.
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.panSpeed = 1.1;
  // Steep enough to look nearly straight down on the fields (the FROM ABOVE camera).
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 1.42;
  // Free look turns all the way round.
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.9;
  controls.zoomToCursor = true;
  let dragMode = 'move';
  function setDragMode(m) {
    dragMode = m;
    const one = m === 'turn' ? TOUCH.ROTATE : TOUCH.PAN;
    controls.touches = { ONE: one, TWO: TOUCH.DOLLY_ROTATE };
    controls.mouseButtons = { LEFT: m === 'turn' ? MOUSE.ROTATE : MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: m === 'turn' ? MOUSE.PAN : MOUSE.ROTATE };
  }
  setDragMode('move');
  // Keep the camera over the farm: the point it looks at can't wander past the fields' outer edge.
  const FARM_BOUND = { x0: -36, x1: 62, z0: -84, z1: 21, y1: 3 }; // west to Mabel by the caravan, north to the railway, east to the forest
  let BOUND = FARM_BOUND; // the places further out have their own
  const clampV = new THREE.Vector3();
  let loose = false; // watch mode (js/watch.js) flies its own camera
  function clampTarget() {
    if (loose) return;
    clampV.copy(controls.target);
    if (focused && focused.kind === 'show') return; // the show ground is a little past the edge
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, BOUND.x0, BOUND.x1);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, BOUND.z0, BOUND.z1);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.3, BOUND.y1);
    clampV.sub(controls.target);
    if (clampV.lengthSq() > 0) camera.position.sub(clampV);
  }

  const T = makeTextures(renderer.capabilities.getMaxAnisotropy());
  const R = rng(99);
  const L = { sun: new THREE.Color(), hemiS: new THREE.Color(), hemiG: new THREE.Color(), fog: new THREE.Color(), sunI: 1, hemiI: 1, night: 0 };

  // ---- Lights: sky fill, the sun (the only shadow caster) ----
  const hemi = new THREE.HemisphereLight('#c8dcf0', '#9a5a3a', 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e4', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SCENERY.shadowMap, SCENERY.shadowMap);
  const sc = sun.shadow.camera;
  sc.left = -19; sc.right = 19; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  const FARM_SHADOW = new THREE.Vector3(3.5, 0, -2.5);
  const SHADOW_CENTRE = FARM_SHADOW.clone();
  sun.target.position.copy(SHADOW_CENTRE);

  // ---- The world ----
  const beforeSky = new Set(scene.children);
  const sky = createSky(scene, renderer, T);
  // The lights and the sky are the same wherever you are (see visit).
  const everywhere = new Set(scene.children);
  for (const o of scene.children) if (!beforeSky.has(o)) everywhere.add(o);
  const distance = createDistance(scene, T);
  let forcedWeather = null;
  let lastWeather = weatherAt(Date.now());
  const ground = createGround(scene, T, LAYOUT);
  LAYOUT.mabel.y = Math.min(...[[-1.5, -1.4], [1.5, -1.4], [-1.5, 1.4], [1.5, 1.4], [0, 0]].map(([dx, dz]) => heightAt(LAYOUT.mabel.x + dx, LAYOUT.mabel.z + dz))) - 0.02;
  const mabel = createMabel(scene, T, LAYOUT.mabel);
  const beds = createBeds(scene, T, LAYOUT.beds, LAYOUT.field);
  const before = new Set(scene.children);
  const buildings = createBuildings(scene, T, LAYOUT);
  scene.children.filter((c) => c.isGroup && !before.has(c)).forEach(bakeGroup);
  const people = createCharacters(scene, LAYOUT);
  // The satellite dish sits up on the homestead's ridge (homestead.js: roof apex 6.66 m up, ridge
  // running 1.4 m either side of the middle), off to one side of the middle.
  const H = LAYOUT.house;
  const dlx = -0.7;
  const dlz = 0;
  const junk = createJunk(scene, T, { dish: {
    x: H.x + dlx * Math.cos(H.ry) + dlz * Math.sin(H.ry),
    y: heightAt(H.x, H.z) + 6.6,
    z: H.z - dlx * Math.sin(H.ry) + dlz * Math.cos(H.ry),
    ry: H.ry,
  } });
  const posters = createPosters(scene, LAYOUT, heightAt);
  const diner = createDiner(scene, T, LAYOUT.diner);
  const yard = createYard(scene, T);
  const pond = createPond(scene, T);
  // The big pond out the back, with a dinghy tied up on it.
  const backPond = createPond(scene, T, BACK_POND, { seed: 777, dinghy: true });
  // The homestead's walled garden (Will, Dec 17), on the lawn round the cottage.
  createGarden(scene, T, { house: LAYOUT.house });
  // Festoon lights on every lane; their poles keep clear of the cottage, Mabel, the tank and the Galah.
  const H0 = LAYOUT.house;
  const hc = Math.cos(H0.ry);
  const hs = Math.sin(H0.ry);
  const D0 = LAYOUT.roadhouse;
  const tracks = createTracks(scene, T, (x, z) => {
    const dx = x - H0.x;
    const dz = z - H0.z;
    const lx = dx * hc - dz * hs;
    const lz = dx * hs + dz * hc;
    if (Math.abs(lx) < 6.1 && lz > -6.2 && lz < 8.3) return true;
    if (Math.hypot(x - LAYOUT.mabel.x, z - LAYOUT.mabel.z) < 2.6) return true;
    if (Math.hypot(x - LAYOUT.tank.x, z - LAYOUT.tank.z) < 1.6) return true;
    if (D0 && Math.abs(x - D0.x) < D0.len / 2 + 4.5 && z < D0.z + D0.rad + 2.6 && z > D0.z - D0.rad - 1) return true;
    return false;
  });
  bakeContactShadows(scene);
  bakeStatic(scene);
  // The town, the decorations and the forest, each built when the player has earned it.
  const town = createTown(scene, T, beds);
  fixAllNormals(scene);
  // Will's photo textures take over from the painted ones as each arrives.
  swapPair(scene, T.houseStone, 'sandstone');
  swapPair(scene, T.houseBrick, 'brick');
  swapPair(scene, T.dirt, 'dirt');
  swapPair(scene, T.soil, 'soil');
  swapPair(scene, T.bark, 'bark');
  swapPair(scene, T.concrete, 'concrete');
  swapPair(scene, T.oldWood, 'timber');
  // Mabel keeps her stencil and hazard plate, painted back over the riveted plate photo.
  // The plate photo shows about a metre and a half of steel; her drum is seven metres round,
  // so it is laid on in a grid of smaller copies.
  const plates = (c, img, w, h) => { const s = h / 1.6; for (let x = 0; x < w; x += s) for (let y = 0; y < h; y += s) c.drawImage(img, x, y, s, s); };
  underpaint(T.iron.map, 'iron', streakUnder);
  underpaint(T.steel.map, 'steel', (c, img, w, h) => { plates(c, img, w, h); T.steel.marks(c, w, h); });
  underpaint(T.steel.bump, 'steel', plates, true);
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

  const beforeOdd = new Set(scene.children);
  const oddSky = createOddSky(scene);
  for (const o of scene.children) if (!beforeOdd.has(o)) everywhere.add(o);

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
  const LENS = { p: 0.3, d: 0.24, pe: 0.5, de: 0.4, dx: 0.12, ...(window.__lens || {}) };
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
    // Fit the farm round the beds across the screen: about 26 m wide (a narrower slice on a phone).
    const dist = Math.max(portrait ? 16 : 18, (portrait ? 6.2 : 13) / halfW);
    home.target.set(portrait ? 3.0 : 4.0, portrait ? 0.4 : 0.8, portrait ? -0.8 : -1.2);
    const el = portrait ? LENS.pe : LENS.de;
    const dir = new THREE.Vector3(portrait ? -0.05 : LENS.dx, Math.sin(el), Math.cos(el)).normalize();
    home.pos.copy(home.target).addScaledVector(dir, dist);
    home.portrait = portrait;
    // Far enough out to take in the whole farm (the rim cameras sit 30 to 100 m off).
    controls.maxDistance = Math.max(dist * 1.6, 110);
    homeMinDist = 3.5;
    if (!focused && camMode === 'fixed') {
      // The cameras are bolted in place: refit the current one to the new screen shape.
      controls.minDistance = homeMinDist;
      const pose = camPose(camIx);
      camBase.t.copy(pose.t);
      camBase.p.copy(pose.p);
      controls.target.copy(pose.t);
      camera.position.copy(pose.p);
      framed = true;
    } else if (!focused) {
      controls.minDistance = homeMinDist;
      controls.target.copy(home.target);
      if (!framed) {
        camera.position.copy(home.pos);
        framed = true;
      }
    }
    controls.update();
  }

  // ---------- little bursts: sparks when you harvest, droplets when you water ----------
  const bursts = [];
  const burstGeo = new THREE.BufferGeometry();
  const BURST_N = PHONE ? 700 : 1100;
  const bPos = new Float32Array(BURST_N * 3);
  const bCol = new Float32Array(BURST_N * 3);
  const bVel = new Float32Array(BURST_N * 3);
  const bLife = new Float32Array(BURST_N);
  const bFloor = new Float32Array(BURST_N);
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  const burstMat = new THREE.PointsMaterial({ map: T.glow, size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const burstPts = new THREE.Points(burstGeo, burstMat);
  burstPts.frustumCulled = false;
  scene.add(burstPts);
  everywhere.add(burstPts).add(dust.pts).add(grit.pts);
  let bNext = 0;
  let lastBurstT = 0;
  const bTint = new THREE.Color();
  // kind: 'harvest' (up and out), 'water' (falling drops), 'plant' (a puff of dirt), 'build' (a big ring of dust and sparks).
  function burstAt(kind, x, y, z, colour, n) {
    // Seen from a high camera a spark needs to be bigger and fly further to read at all.
    const far = Math.max(1, Math.min(3.4, camera.position.distanceTo(bV.set(x, y, z)) / 15));
    burstMat.size = 0.24 * far;
    for (let k = 0; k < n; k++) {
      const j = bNext;
      bNext = (bNext + 1) % BURST_N;
      const a = R() * Math.PI * 2;
      const wide = kind === 'build' ? 2.5 + R() * 1.6 : 0.5;
      bPos[j * 3] = x + Math.cos(a) * wide * R();
      bPos[j * 3 + 1] = y + (kind === 'water' ? 1.5 + R() * 0.6 : 0.35 + R() * 0.4);
      bPos[j * 3 + 2] = z + Math.sin(a) * wide * R();
      const out = kind === 'water' ? 0.15 : kind === 'plant' ? 0.5 : kind === 'build' ? 2.6 : 1.1;
      const v = out * (0.4 + R() * 0.8) * Math.sqrt(far);
      bVel[j * 3] = Math.cos(a) * v;
      bVel[j * 3 + 1] = kind === 'water' ? -2.5 - R() * 1.5 : (kind === 'plant' ? 0.7 + R() : 2 + R() * 2.6) * Math.sqrt(far);
      bVel[j * 3 + 2] = Math.sin(a) * v;
      bLife[j] = kind === 'water' ? 0.7 : kind === 'plant' ? 0.6 : 0.9 + R() * 0.7;
      bFloor[j] = y + 0.05;
      bTint.set(k % 5 === 0 ? '#fff6d0' : colour).offsetHSL(0, 0, (R() - 0.5) * 0.2);
      bCol[j * 3] = bTint.r;
      bCol[j * 3 + 1] = bTint.g;
      bCol[j * 3 + 2] = bTint.b;
    }
    bursts.length = 1;
  }
  const bV = new THREE.Vector3();
  function burst(kind, i, colour) {
    const b = LAYOUT.beds[i];
    if (b) burstAt(kind, b.x, 0.3, b.z, colour, 60);
  }
  function burstTile(kind, i, colour, n = 9) {
    const q = FIELD_POS[i];
    if (q) burstAt(kind, q.x, heightAt(q.x, q.z), q.z, colour, n);
  }
  function stepBursts(t) {
    const dt = Math.min(0.05, t - lastBurstT || 0.016);
    lastBurstT = t;
    if (!bursts.length) return;
    let alive = 0;
    for (let j = 0; j < BURST_N; j++) {
      if (bLife[j] <= 0) { bPos[j * 3 + 1] = -50; continue; }
      alive++;
      bLife[j] -= dt;
      bVel[j * 3 + 1] -= 3.2 * dt;
      for (let a = 0; a < 3; a++) bPos[j * 3 + a] += bVel[j * 3 + a] * dt;
      if (bPos[j * 3 + 1] < bFloor[j]) { bPos[j * 3 + 1] = bFloor[j]; bVel[j * 3 + 1] *= -0.3; }
      const f = Math.min(1, bLife[j] * 2);
      bCol[j * 3] *= 0.985 + 0.015 * f;
      bCol[j * 3 + 1] *= 0.985 + 0.015 * f;
      bCol[j * 3 + 2] *= 0.985 + 0.015 * f;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;
    if (!alive) bursts.length = 0;
  }

  // ---------- camera moves: glide in to a bed or Mabel when tapped, and back out again ----------
  const home = { target: new THREE.Vector3(), pos: new THREE.Vector3(), portrait: true };
  let homeMinDist = 7;
  let focused = null;
  let glide = null;
  let back = null;
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  function glideTo(toT, toP, dur = 0.9) {
    // Glide only to a spot the camera is allowed to rest on, or it snaps when the glide ends.
    const lift = Math.max(0, 0.3 - toT.y);
    toT = toT.clone();
    toT.y += lift;
    toP = toP.clone();
    toP.y += lift;
    if (!focused || focused.kind !== 'show') toT.x = THREE.MathUtils.clamp(toT.x, BOUND.x0, BOUND.x1);
    toT.z = THREE.MathUtils.clamp(toT.z, BOUND.z0, BOUND.z1);
    glide = { fT: controls.target.clone(), fP: camera.position.clone(), toT, toP, start: performance.now(), dur: dur * 1000 };
  }
  function tileBox(ids) {
    const xs = ids.map((k) => FIELD_POS[k].x);
    const zs = ids.map((k) => FIELD_POS[k].z);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return { x: cx, z: cz, cx, cz, w: x1 - x0 + 1, d: z1 - z0 + 1 };
  }
  // `hands` is a list of tiles about to be picked by hand: come in on those, from higher up.
  function focusOn(kind, i, { hands = null } = {}) {
    let at;
    if (area) { const p = area.at(kind, i); if (p) focusPlace(p, kind, i); return; }
    if (kind === 'sky') {
      // Out by the front fence, looking level across the farm, so half the picture is sky.
      if (!focused) back = { t: controls.target.clone(), p: camera.position.clone() };
      focused = { kind, i };
      glideTo(new THREE.Vector3(-7, 4.6, 4), new THREE.Vector3(-1, 4.2, 27), 1.1);
      return;
    }
    if (kind === 'reactor') at = new THREE.Vector3(LAYOUT.mabel.x, LAYOUT.mabel.y + 1.2, LAYOUT.mabel.z);
    else if (town.at(kind, i)) { focusPlace(town.at(kind, i), kind, i); return; }
    else if (kind === 'field') { const b = hands ? tileBox(hands) : fieldBox(i); at = new THREE.Vector3(b.cx, heightAt(b.x, b.z) + 0.3, b.cz); }
    else at = new THREE.Vector3(LAYOUT.beds[i].x, 0.45, LAYOUT.beds[i].z);
    if (!focused) back = { t: controls.target.clone(), p: camera.position.clone() };
    focused = { kind, i };
    controls.minDistance = 2.5;
    // Keep looking from roughly the same side, but come in closer and a little higher.
    const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
    // A paddock can be 30 m across, so stand back far enough to see all of it (a section, less).
    let close = home.portrait ? (kind === 'reactor' ? 7 : 6.2) : (kind === 'reactor' ? 6 : 5);
    if (kind === 'field') {
      const b = hands ? tileBox(hands) : fieldBox(i);
      close = THREE.MathUtils.clamp(Math.max(b.w, b.d) * (home.portrait ? (hands ? 1.7 : 1.05) : 0.8), hands ? 7 : 9, hands ? 30 : 34);
    }
    const toP = at.clone().addScaledVector(dir, close * (hands ? 0.62 : 0.82)).add(new THREE.Vector3(0, close * (hands ? 0.85 : 0.55), 0));
    // On phones the sheet covers the bottom half of the screen, so the bed has to sit in the top
    // half. Aim at a spot on the ground just in front of it, found by trying the finished view (with
    // the lens shift) until the bed lands where we want it. The aim stays inside the bounds the
    // camera is held to, so nothing jumps when the glide ends.
    const toT = at.clone();
    toT.y = Math.max(0.3, at.y - 0.3);
    if (home.portrait) {
      const want = hands ? 0.02 : 0.42; // screen height above the centre, -1 to 1
      const probe = camera.clone();
      for (let k = 0; k < 6; k++) {
        probe.position.copy(toP);
        probe.lookAt(toT);
        probe.updateMatrixWorld();
        const y = at.clone().project(probe).y;
        toT.addScaledVector(dir, (want - y) * 1.6);
      }
      toT.x = THREE.MathUtils.clamp(toT.x, BOUND.x0, BOUND.x1);
      toT.z = THREE.MathUtils.clamp(toT.z, BOUND.z0, BOUND.z1);
    }
    glideTo(toT, toP);
  }
  // A place in town, a decorated spot or a giant: look at its front, from far enough off to see all of it.
  function focusPlace(p, kind, i) {
    if (!focused) back = { t: controls.target.clone(), p: camera.position.clone() };
    focused = { kind, i };
    controls.minDistance = 2.5;
    const dist = p.size * (home.portrait ? (kind === 'guest' || kind === 'show' ? 3.3 : area && kind === 'bed' ? 3.2 : 2.5) : area && kind === 'bed' ? 2.6 : 1.75) * (p.back || 1); // the visitors are wide, a phone isn't
    const a = p.ry + (kind === 'show' ? 0 : p.turn === undefined ? 0.42 : p.turn);
    const toT = new THREE.Vector3(p.x, Math.min(BOUND.y1, p.y + p.size * (home.portrait ? 0.02 : 0.3)), p.z);
    const toP = new THREE.Vector3(p.x + Math.sin(a) * dist * 0.94, p.y + dist * (p.lift || (kind === 'show' ? 0.26 : 0.32)), p.z + Math.cos(a) * dist * 0.94);
    // A bed's sheet covers the bottom half of the screen, so aim in front of it until it sits above that.
    if (area && kind === 'bed') {
      const probe = camera.clone();
      const side = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const at = new THREE.Vector3(p.x, p.y + 0.3, p.z);
      for (let k = 0; k < 6; k++) {
        probe.position.copy(toP);
        probe.lookAt(toT);
        probe.updateMatrixWorld();
        toT.addScaledVector(side, (0.5 - at.clone().project(probe).y) * 1.2);
      }
      toT.x = THREE.MathUtils.clamp(toT.x, BOUND.x0, BOUND.x1);
      toT.z = THREE.MathUtils.clamp(toT.z, BOUND.z0, BOUND.z1);
    }
    glideTo(toT, toP, 1.1);
  }
  function unfocus() {
    if (!focused) return;
    focused = null;
    controls.minDistance = homeMinDist;
    // Go back to wherever the player was looking before, not all the way home.
    if (camMode === 'fixed') { glideTo(camBase.t.clone(), camBase.p.clone(), 1.0); swayFrom = performance.now() + 1000; back = null; return; }
    if (back) glideTo(back.t, back.p, 1.0);
    else glideTo(home.target.clone(), home.pos.clone(), 1.0);
    back = null;
  }
  // The recentre button: glide back to the starting view.
  function goHome() {
    focused = null;
    back = null;
    controls.minDistance = homeMinDist;
    glideTo(home.target.clone(), home.pos.clone(), 1.0);
  }
  // Double-tap on open ground: glide in towards that spot, or back out if already close.
  const zPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3);
  const zHit = new THREE.Vector3();
  function zoomAt(x, y) {
    if (focused) return;
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const dist = camera.position.distanceTo(controls.target);
    const off = camera.position.clone().sub(controls.target).normalize();
    if (dist < homeMinDist * 1.6 || !ray.ray.intersectPlane(zPlane, zHit)) {
      // Close already (or tapped the sky): ease back out to the usual distance, keeping the view's direction.
      const out = home.pos.distanceTo(home.target);
      glideTo(controls.target.clone(), controls.target.clone().addScaledVector(off, out), 0.7);
      return;
    }
    zHit.x = THREE.MathUtils.clamp(zHit.x, BOUND.x0, BOUND.x1);
    zHit.z = THREE.MathUtils.clamp(zHit.z, BOUND.z0, BOUND.z1);
    zHit.y = 0.8;
    const to = Math.max(homeMinDist * 1.2, dist * 0.55);
    glideTo(zHit.clone(), zHit.clone().addScaledVector(off, to), 0.7);
  }
  function stepGlide() {
    if (!glide) return;
    const k = Math.min(1, (performance.now() - glide.start) / glide.dur);
    const e = ease(k);
    controls.target.lerpVectors(glide.fT, glide.toT, e);
    camera.position.lerpVectors(glide.fP, glide.toP, e);
    if (k >= 1) glide = null;
  }

  // ---------- security cameras: fixed views of the farm, flicked between like CCTV ----------
  // Each camera looks at a spot (t) from a spot (p). The first is the usual view of the paddock,
  // worked out to fit the screen. Phones stand upright, so their cameras step back a little (pull).
  const FARM_CAMS = [
    // Will, Dec 17: the cameras should "usefully see large amounts of the farmable land". So they sit
    // on tall poles round the rim, each looking in over one side of the fields, plus one high over the
    // whole farm, one straight down for planning, and Mabel and the house up close. On a phone, pt and
    // pp (if given) are its own aim and spot; otherwise it steps back by pull.
    // The whole farm from the south, the fields spread right round the house and the yard.
    { name: 'THE FARM', t: [2, 0, -6], p: [3, 44, 40], pt: [2, 0, -2], pp: [2.5, 66, 36] },
    // From a pole past the front fields, looking north over them to the house.
    { name: 'FRONT FIELDS', t: [2, 0, 8], p: [3, 15, 31], pull: 1.45 },
    // From the west, past the caravan, looking east across the west fields.
    { name: 'WEST FIELDS', t: [-17, 0, -10], p: [-41, 17, -4], pull: 1.3 },
    // From out past the roadhouse, looking back south over the back fields to the farm.
    { name: 'BACK FIELDS', t: [0, 0, -30], p: [6, 17, -54], pull: 1.3 },
    // From the east, looking west across the east fields and the big pond.
    { name: 'EAST FIELDS', t: [23, 0, -9], p: [46, 17, -14], pull: 1.3 },
    // Nearly straight down over the whole farm, like the map in the office.
    { name: 'FROM ABOVE', t: [2, 0, -10], p: [2, 72, 8], pull: 1.3 },
    // Mabel out by the caravan, from the edge of the west paddocks.
    { name: 'MABEL', t: [-32.6, 1.2, -2.2], p: [-26.4, 3.4, 2.4], pull: 1.25 },
    // The front of the house, from out past the picket fence.
    { name: 'HOMESTEAD', t: [11.2, 2.0, -8.0], p: [13.6, 3.2, 2.2], pull: 1.15 },
    // Up the road from the Galah, looking north along the town's one street.
    { name: 'MAIN STREET', t: [-20, 1.2, -57], p: [-12.2, 8.5, -29.5], pt: [-31, -1.5, -58], pp: [-12, 12, -28] },
    // Out east, past the gate, where things don't stop growing. Only once the gate is up.
    { name: 'THE FOREST', t: [51, 3, -1.5], p: [31, 7, -14], pt: [51.5, -1, 0], pp: [25, 13, -17], when: (st) => !!(st && st.town && st.town.built.gate) },
  ];
  let CAMS = FARM_CAMS;
  let lastState = null;
  let camMode = 'fixed';
  controls.enabled = false;
  let camIx = 0;
  let cutAt = -10;
  let swayFrom = 0;
  const camBase = { t: new THREE.Vector3(), p: new THREE.Vector3() };
  function camPose(i) {
    const c = CAMS[i];
    if (c.home) return { t: home.target.clone(), p: home.pos.clone() };
    const t = new THREE.Vector3(...(home.portrait && c.pt ? c.pt : c.t));
    const p = new THREE.Vector3(...(home.portrait && c.pp ? c.pp : c.p));
    if (home.portrait && !c.pp) p.sub(t).multiplyScalar(c.pull || 1.2).add(t);
    return { t, p };
  }
  function setCam(i, how = 'cut') {
    camIx = ((i % CAMS.length) + CAMS.length) % CAMS.length;
    focused = null;
    back = null;
    controls.minDistance = homeMinDist;
    const pose = camPose(camIx);
    camBase.t.copy(pose.t);
    camBase.p.copy(pose.p);
    if (how === 'glide') {
      glideTo(pose.t, pose.p, 1.0);
    } else {
      glide = null;
      controls.target.copy(pose.t);
      camera.position.copy(pose.p);
      cutAt = performance.now();
    }
    swayFrom = performance.now() + (how === 'glide' ? 1000 : 0);
    return CAMS[camIx].name;
  }
  function setCamMode(m) {
    camMode = m;
    controls.enabled = m === 'free';
    if (m === 'fixed') setCam(camIx, 'glide');
  }
  // A fixed camera sweeps slowly from side to side, like the real thing on its bracket.
  const swayOff = new THREE.Vector3();
  function stepSway(ms) {
    if (camMode !== 'fixed' || glide || focused) return;
    const k = Math.min(1, Math.max(0, (ms - swayFrom) / 2500));
    const yaw = (area ? 0.04 : 0.06) * Math.sin(ms / 1000 * 0.22) * k;
    swayOff.copy(camBase.p).sub(camBase.t).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    controls.target.copy(camBase.t);
    camera.position.copy(camBase.t).add(swayOff);
  }

  // ---------- screen positions, for the labels that float over each bed ----------
  const projV = new THREE.Vector3();
  function project(kind, i) {
    if (area) { const p = area.at(kind, i); if (!p) return { x: 0, y: 0, on: false, d: 0 }; projV.set(p.x, p.y + (p.tag || 1), p.z); }
    else if (kind === 'reactor') projV.set(LAYOUT.mabel.x, LAYOUT.mabel.y + 3.1, LAYOUT.mabel.z);
    else if (kind === 'tile') { const q = FIELD_POS[i]; projV.set(q.x, heightAt(q.x, q.z) + 0.7, q.z); }
    else if (town.at(kind, i)) { const q = town.at(kind, i); projV.set(q.x, q.y + 2, q.z); }
    else if (kind === 'field') { const b = fieldBox(i); projV.set(b.x, heightAt(b.x, b.z) + 1.2, b.z); }
    else projV.set(LAYOUT.beds[i].x, 1.25, LAYOUT.beds[i].z);
    const d = camera.position.distanceTo(projV);
    projV.project(camera);
    return { x: (projV.x * 0.5 + 0.5) * vw, y: (-projV.y * 0.5 + 0.5) * vh, on: projV.z < 1 && Math.abs(projV.x) < 1.1 && Math.abs(projV.y) < 1.1, d };
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (area) {
      // A secret beats whatever it's sitting on.
      const got = ray.intersectObjects(area.hits.filter((o) => o.visible), false);
      return got.length ? (got.find((g) => g.object.userData.kind === 'secret') || got[0]).object.userData : null;
    }
    const hits = ray.intersectObjects(hitTargets, false);
    if (hits.length) return hits[0].object.userData;
    // Otherwise the tile under the finger, if any: where the ray meets the ground (stepped onto the
    // rise and fall of the land a few times).
    const o = ray.ray.origin;
    const d = ray.ray.direction;
    if (d.y > -1e-4) return null;
    let gy = 0;
    let gx = o.x;
    let gz = o.z;
    for (let k = 0; k < 4; k++) {
      const s = (gy - o.y) / d.y;
      gx = o.x + d.x * s;
      gz = o.z + d.z * s;
      gy = heightAt(gx, gz);
    }
    const at = tileAtPoint(gx, gz);
    return at >= 0 ? { kind: 'field', index: fieldOf(at), tile: at } : null;
  }

  // ---------- per frame ----------
  let highUp = false;
  const dir = new THREE.Vector3();
  const groundCol = new THREE.Color();
  const dustCol = new THREE.Color();
  const puffOff = new THREE.Vector3();
  let lastPuff = 0;
  let lastAreaT = 0;
  let seenKids = 0;
  // Everything on the farm that moves or changes. Skipped while you're away somewhere else.
  function updateFarm(t, { info, state, dormant, fuelFrac, night, wind, w }) {
    const high = camera.position.y > (highUp ? 15 : 17); // a little slack, so it never flickers between the two
    if (high !== highUp) { highUp = high; ground.setFar(high); beds.setFar(high); }
    ground.update(t, wind);

    const wake = info.wakeAt ? Math.max(0, 1 - (t - info.wakeAt) / 2.5) : 0;
    mabel.update(t, { dormant, fuelFrac, night, wake });
    beds.update(t, { state, now: info.now, night, dormant, selected: info.selected, fieldSel: info.fieldSel || null, wind, showcase: !!info.showcase, camera });
    ground.setFieldOwned(beds.fieldOwned(state, !!info.showcase));
    buildings.update(t, { night, wind });
    people.update(t, { night });
    junk.update(t, { night, wind, dormant, cam: camera.position });
    diner.update(t, { night, dust: w.dust });
    yard.update(t, { night });
    pond.update(t, { wind });
    backPond.update(t, { wind });
    tracks.update({ night });
    town.update(t, { state, now: info.now, night, wind, age: giantAge, forestOn: controls.target.x > 30 || camera.position.x > 26 });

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
  }
  function render(info) {
    const t = info.time / 1000;
    const state = info.state;
    lastState = state;
    const dormant = state.fuel <= 0;
    const fuelFrac = Math.max(0, Math.min(1, state.fuel / FUEL_MAX_H));
    lightAt(info.hour, L);
    const night = L.night;
    const w = weatherAt(info.now, forcedWeather);
    lastWeather = w;
    const away = area ? area.air : null; // a place can keep its own light: it's always the same time down a mine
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
    // An odd sky colours the land under it too: green under the lights, warm under two suns.
    if (w.odd) {
      const { sky: skyCol, aurora, sun2 } = ODD[w.odd.id].look;
      hemi.color.lerp(cA.set(skyCol), w.odd.k * (aurora || sun2 ? 0.8 : 0.35));
      if (aurora || sun2) hemi.intensity *= 1 + w.odd.k * (aurora ? 0.25 + night * 0.9 : 0.5);
    }
    dustCol.copy(cA.set('#c8703e')).lerp(L.fog, 0.35).multiplyScalar(1 - night * 0.75);
    scene.fog.color.copy(L.fog).lerp(cB.set('#b8b2ac').multiplyScalar(1 - night * 0.8), w.cloudDark * 0.35).lerp(dustCol, w.dust * 0.8);
    if (w.odd) scene.fog.color.lerp(cA.set(ODD[w.odd.id].look.sky).multiplyScalar(1 - night * 0.8), w.odd.k * ODD[w.odd.id].look.k * 1.2);
    if (dormant) scene.fog.color.lerp(cA.set('#b89a7a'), 0.4);
    scene.fog.near = dormant ? 22 : 30 - w.haze * 18;
    scene.fog.far = 420 - w.haze * 300 - w.dust * 60;
    if (away && away.fog) {
      scene.fog.color.set(away.fog);
      scene.fog.near = away.near;
      scene.fog.far = away.far;
      hemi.color.set(away.hemiS);
      hemi.groundColor.set(away.hemiG);
      hemi.intensity = away.hemiI;
      sun.color.set(away.sun);
      sun.intensity = away.sunI;
      sun.position.copy(SHADOW_CENTRE).addScaledVector(lightDir.set(...away.dir).normalize(), 40);
    }
    groundCol.copy(L.hemiG);
    sky.update({ dir, night, sunCol: L.sun, time: t, camera, groundCol, weather: w, dustCol, now: info.now });
    // There's no sky down a mine.
    oddSky.update({ t, weather: away && away.fog ? { ...w, odd: null } : w, camera, target: controls.target, night, height: vh * renderer.getPixelRatio(), now: info.now });
    distance.update({ horizon: scene.fog.color, night, sun: L.sun, t, dust: w.dust });
    if (area) {
      // Anything that turned up on the farm since we left (Nell's model loads late) waits there.
      if (scene.children.length !== seenKids) {
        seenKids = scene.children.length;
        for (const o of scene.children) if (o.visible && o !== area.root && o !== area.lights && !everywhere.has(o) && !o.userData.far) { hidden.push([o, true]); o.visible = false; }
      }
      town.kit.lampsUp(t, away && away.night !== undefined ? away.night : night);
      area.update(t, { state, now: info.now, night, wind, weather: w, hour: info.hour, camera, dt: Math.min(0.1, t - lastAreaT) });
      lastAreaT = t;
    } else updateFarm(t, { info, state, dormant, fuelFrac, night, wind, w });

    // Spores, moths and dust drift.
    const gritOn = w.dust > 0.3 && !(away && away.fog);
    grit.pts.visible = gritOn;
    for (const P of area ? (gritOn ? [dust, grit] : [dust]) : gritOn ? [sporesG, sporesP, moths, dust, grit] : [sporesG, sporesP, moths, dust]) {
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


    stepGlide();
    stepSway(info.time);
    stepBursts(t);
    controls.update();
    if (!glide) clampTarget();
    if (++frameNo % shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
    governor.tick(performance.now(), info.full !== false);
    // Dormant: the finishing pass drains the colour from the whole scene.
    const cutK = Math.max(0, 1 - (performance.now() - cutAt) / 260);
    post.render(t, { night: away && away.night !== undefined ? away.night : night, dust: away && away.fog ? 0 : w.dust, dormant, cctv: camMode === 'fixed' && !focused ? 1 : 0, cut: cutK });
  }

  // ---------- further out: the creek, the mine and the lake (js/world/areas/) ----------
  // A place is only fetched and built when somebody goes there. While you're away nothing on the
  // farm is drawn or moved, so a place costs a phone less than the farm does, not more. The last
  // place visited is kept, so popping back is instant; going somewhere else clears it out.
  let area = null;
  let kept = null;
  const hidden = [];
  let farmCam = { i: 0, mode: 'fixed' };
  async function visit(id, state) {
    if (area && area.id === id) return true;
    if (!kept || kept.id !== id) {
      const { createArea } = await import('./world/areas/index.js');
      if (kept) { if (area === kept) leave(); kept.dispose(); kept = null; }
      const next = await createArea(id, { T, kit: town.kit, gums: createGums, state });
      // Get its materials ready before switching over, so nothing hitches on arrival.
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      renderer.setRenderTarget(rt);
      const compiled = renderer.compileAsync(next.root, camera, scene);
      renderer.setRenderTarget(null);
      await Promise.race([compiled, new Promise((ok) => setTimeout(ok, 6000))]).catch(() => {});
      rt.dispose();
      kept = next;
    }
    if (area) leave();
    farmCam = { i: camIx, mode: camMode };
    for (const o of scene.children) if (!everywhere.has(o) && !o.userData.far) { hidden.push([o, o.visible]); o.visible = false; }
    if (kept.air && kept.air.fog) for (const o of scene.children) if (o.userData.far) { hidden.push([o, o.visible]); o.visible = false; }
    area = kept;
    seenKids = 0;
    scene.environmentIntensity = area.air && area.air.env !== undefined ? area.air.env : 1;
    scene.add(area.root, area.lights);
    BOUND = area.bound;
    SHADOW_CENTRE.copy(area.shadow);
    sun.target.position.copy(SHADOW_CENTRE);
    CAMS = area.cams;
    camMode = 'fixed';
    controls.enabled = false;
    glide = null;
    setCam(0);
    renderer.shadowMap.needsUpdate = true;
    return true;
  }
  function leave() {
    if (!area) return;
    scene.remove(area.root, area.lights);
    area = null;
    for (const [o, v] of hidden) o.visible = v;
    hidden.length = 0;
    scene.environmentIntensity = 1;
    BOUND = FARM_BOUND;
    SHADOW_CENTRE.copy(FARM_SHADOW);
    sun.target.position.copy(SHADOW_CENTRE);
    CAMS = FARM_CAMS;
    glide = null;
    camMode = farmCam.mode;
    controls.enabled = camMode === 'free';
    setCam(farmCam.i);
    renderer.shadowMap.needsUpdate = true;
  }

  // For the private test tools: lets a test script move the camera.
  if (/[?&]dev\b/.test(location.search)) window.__glowCam = { camera, controls, renderer, scene, governor, setWeather: (k) => { forcedWeather = k || null; } };
  const api = {
    setDragMode, dragMode: () => dragMode, goHome,
    resize, render, pick, controls,
    weather: () => lastWeather,
    post,
    quality: governor,
    busy: () => !!glide || performance.now() - cutAt < 300,
    setCam: (i, how) => setCam(i, how),
    nextCam: (d) => {
      let i = camIx;
      do i = (i + d + CAMS.length) % CAMS.length; while (CAMS[i].when && !CAMS[i].when(lastState));
      return setCam(i);
    },
    camNamed: (name) => CAMS.findIndex((c) => c.name === name),
    burstTile, burstAt,
    placeAt: (kind, id) => town.at(kind, id),
    burstPlace: (kind, id, colour) => { const p = town.at(kind, id); if (p) burstAt('build', p.x, p.y, p.z, colour || '#ffd890', 160); },
    camIndex: () => camIx,
    get camCount() { return CAMS.length; },
    visit, leave,
    place: () => (area ? area.id : null),
    burstThere: (kind, i, colour, n = 40) => { const p = area && area.at(kind, i); if (p) burstAt(kind === 'build' ? 'build' : 'harvest', p.x, p.y, p.z, colour, n); },
    camName: () => CAMS[camIx].name,
    camMode: () => camMode,
    setCamMode,
    focusOn,
    zoomAt,
    unfocus,
    project,
    burst,
    setWeather: (kind) => { forcedWeather = kind || null; },
  };
  if (window.__glowCam) window.__glowScene = api;
  // For watch mode only (js/watch.js): the scene to add its roadside hoardings to, a camera free of the
  // farm's bounds, and the patch of ground the sun's shadows are drawn on.
  api.film = {
    scene, camera,
    free() { loose = true; camMode = 'free'; controls.enabled = false; controls.enableDamping = false; glide = null; },
    shadowAt(x, z) { SHADOW_CENTRE.set(x, 0, z); sun.target.position.copy(SHADOW_CENTRE); renderer.shadowMap.needsUpdate = true; },
    memory: () => ({ ...renderer.info.memory }),
  };
  return api;
}
