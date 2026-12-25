// The sky: a physically based daytime sky, painted clouds that catch the sunrise and sunset,
// a night sky with the Milky Way, a sun halo, a dust veil for storms, and a reflection map
// made from the sky so metal and glass pick up its colours.
import * as THREE from 'three';
import { ODD } from '../weeks/odd.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { rng } from './util.js';
import { PHONE } from './quality.js';

// Value noise and layered noise, shared by the cloud and night shaders.
const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ s += vnoise(p) * a; p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
`;

export function createSky(scene, renderer, T) {
  const R = rng(77);
  const group = new THREE.Group();
  scene.add(group);

  const sky = new Sky();
  sky.scale.setScalar(800);
  sky.material.fog = false;
  const u = sky.material.uniforms;
  u.turbidity.value = 7;
  u.rayleigh.value = 1.6;
  u.mieCoefficient.value = 0.006;
  u.mieDirectionalG.value = 0.88;
  // Tame the noon glare and deepen the colour, so the midday sky reads as hard outback blue, not white.
  u.gain = { value: 1 };
  u.sat = { value: 1 };
  u.blue = { value: 0 };
  const gradeSky = (m) => {
    m.fragmentShader = m.fragmentShader
      .replace('void main() {', 'uniform float gain; uniform float sat; uniform float blue;\nvoid main() {')
      .replace('gl_FragColor = vec4( retColor, 1.0 );', 'retColor = mix( vec3( dot( retColor, vec3( 0.3, 0.59, 0.11 ) ) ), retColor, sat ) * gain;\n' +
        // By day, lean on a painted gradient: pale at the horizon, deep blue overhead, a glow round the sun.
        'float yy = direction.y;\n' +
        // A warm apricot band on the ranges, a clear turquoise above it, then deep ultramarine overhead.
        'vec3 grad = mix( vec3( 0.86, 0.62, 0.42 ), vec3( 0.42, 0.68, 0.84 ), smoothstep( -0.02, 0.09, yy ) );\n' +
        'grad = mix( grad, vec3( 0.12, 0.36, 0.78 ), smoothstep( 0.07, 0.3, yy ) );\n' +
        'grad = mix( grad, vec3( 0.02, 0.08, 0.36 ), smoothstep( 0.3, 0.85, yy ) );\n' +
        'float sd = max( dot( direction, vSunDirection ), 0.0 );\n' +
        // Warmer air on the sun's side of the horizon, and a soft glow round the sun itself.
        'grad += vec3( 0.35, 0.16, 0.02 ) * pow( sd, 3.0 ) * ( 1.0 - smoothstep( 0.0, 0.35, yy ) );\n' +
        'grad += vec3( 1.0, 0.86, 0.66 ) * ( pow( sd, 8.0 ) * 0.45 + pow( sd, 80.0 ) * 1.6 );\n' +
        'retColor = mix( retColor, grad, blue );\n' +
        'gl_FragColor = vec4( max( retColor, 0.0 ), 1.0 );');
  };
  gradeSky(sky.material);
  group.add(sky);

  // ---- Night: the real southern sky over Sydney's latitude, turning with the real time ----
  // Everything at night lives in one group whose frame is the sky itself (x towards the March
  // equinox, z towards the south celestial pole's opposite), turned each frame by the real sidereal
  // time. So the Milky Way, the Magellanic Clouds and the constellations stand where they really
  // are at that hour: Orion up on a summer night, the Southern Cross and Scorpius in winter.
  // The constellations aren't labelled; their stars are just a little brighter (Will, Dec 12).
  const celestial = new THREE.Group();
  celestial.matrixAutoUpdate = false;
  group.add(celestial);
  const eq = (raH, decD) => {
    const a = (raH / 12) * Math.PI;
    const d = (decD * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
  };
  // The galactic pole: the Milky Way runs round the sky at right angles to it.
  const BAND = eq(12.857, 27.13);
  const LMC = eq(5.39, -69.76);
  const SMC = eq(0.88, -72.83);
  // The Coalsack beside the Southern Cross: the Emu in the Sky's head; its neck and body are the
  // dark lanes running from there along the Milky Way towards Scorpius.
  const COAL = eq(12.85, -62.5);
  const EMU = eq(17.6, -29);
  const nightMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      amount: { value: 0 },
      top: { value: new THREE.Color('#03061a') },
      bot: { value: new THREE.Color('#2a2546') },
      glowCol: { value: new THREE.Color('#5a3c48') },
      band: { value: BAND },
      lmc: { value: LMC },
      smc: { value: SMC },
      coal: { value: COAL },
      emu: { value: EMU },
    },
    vertexShader: `varying vec3 vDir; varying float vUp;
      void main(){ vDir = normalize(position); vUp = normalize((modelMatrix * vec4(position, 0.0)).xyz).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float amount; uniform vec3 top; uniform vec3 bot; uniform vec3 glowCol; uniform vec3 band;
      uniform vec3 lmc; uniform vec3 smc; uniform vec3 coal; uniform vec3 emu; varying vec3 vDir; varying float vUp;
      ${NOISE}
      void main(){
        float h = clamp(vUp * 2.2 + 0.08, 0.0, 1.0);
        vec3 c = mix(bot, top, sqrt(h));
        // A soft glow low on the horizon all the way round: the last of the dusk and the faint airglow.
        c += glowCol * exp(-max(vUp, 0.0) * 9.0) * 0.55;
        c += vec3(0.05, 0.12, 0.08) * exp(-abs(vUp - 0.06) * 18.0) * 0.35;
        // The Milky Way: a wide soft band with a brighter core, broken up by dark dust lanes.
        float b = dot(vDir, band);
        vec2 q = vec2(atan(vDir.y, vDir.x) * 3.0, b * 14.0);
        float n = fbm(q * 2.0);
        float clumps = fbm(q * 5.0 + 2.0);
        float lanes = smoothstep(0.38, 0.72, fbm(q * 3.5 + 4.0)) * exp(-b * b / 0.006);
        // The Emu: darker lanes from the Coalsack along the band towards Scorpius.
        float emuLine = smoothstep(0.55, 0.98, dot(normalize(vDir - band * b), normalize(mix(coal, emu, 0.5) - band * dot(mix(coal, emu, 0.5), band))));
        lanes = max(lanes, emuLine * exp(-b * b / 0.0025) * 0.55);
        float wide = exp(-b * b / 0.03);
        float core = exp(-b * b / 0.006);
        vec3 mw = vec3(0.5, 0.55, 0.82) * wide * (0.05 + 0.14 * n) + vec3(0.95, 0.82, 0.66) * core * (0.08 + 0.22 * clumps * n);
        c += mw * (1.0 - 0.75 * lanes);
        // The Coalsack itself: a dark blot beside the Cross.
        c *= 1.0 - 0.65 * smoothstep(0.9975, 0.9995, dot(vDir, coal));
        // The Magellanic Clouds: two small soft smudges near the south pole.
        c += vec3(0.62, 0.64, 0.8) * (smoothstep(0.9955, 0.9995, dot(vDir, lmc)) * 0.12 + smoothstep(0.9982, 0.9998, dot(vDir, smc)) * 0.08) * (0.6 + 0.6 * n);
        c *= smoothstep(-0.05, 0.02, vUp) * 0.6 + 0.4;
        gl_FragColor = vec4(c, amount);
        #include <colorspace_fragment>
      }`,
  });
  const night = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), nightMat);
  night.renderOrder = -2;
  celestial.add(night);

  // Stars: one draw for all of them. Thousands everywhere (fewer on phones), thicker along the
  // Milky Way, then the real bright stars of the southern sky on top.
  const pos = [];
  const sizes = [];
  const tints = [];
  const tmp = new THREE.Vector3();
  const side = new THREE.Vector3(1, 0, 0).cross(BAND).normalize();
  const side2 = BAND.clone().cross(side).normalize();
  const COUNT = PHONE ? 4200 : 9000;
  const tint = (warm) => tints.push(0.82 + warm * 0.18, 0.86 + R() * 0.1, 1.0 - warm * 0.28);
  for (let i = 0; i < COUNT; i++) {
    if (i < COUNT * 0.55) {
      tmp.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1);
      if (tmp.lengthSq() > 1 || tmp.lengthSq() < 0.01) { i--; continue; }
      tmp.normalize();
    } else {
      const a = R() * Math.PI * 2;
      const off = (R() + R() + R() - 1.5) * 0.16;
      tmp.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(side2, Math.sin(a)).addScaledVector(BAND, off).normalize();
    }
    pos.push(tmp.x * 360, tmp.y * 360, tmp.z * 360);
    // Mostly faint pinpricks, a few brighter ones.
    const r = R();
    sizes.push(r < 0.02 ? 2.4 + R() * 0.8 : r < 0.15 ? 1.4 + R() * 0.6 : 0.6 + R() * 0.8);
    tint(R());
  }
  // The named stars: [right ascension in hours, declination in degrees, magnitude, warmth 0 blue to 1 red].
  const BRIGHT = [
    // The Southern Cross and the Pointers.
    [12.443, -63.1, 0.8, 0.1], [12.795, -59.69, 1.25, 0.1], [12.519, -57.11, 1.6, 0.9], [12.252, -58.75, 2.8, 0.2], [12.356, -60.4, 3.6, 0.7],
    [14.66, -60.83, -0.1, 0.55], [14.064, -60.37, 0.6, 0.15],
    // Orion (the Saucepan, upside down from here).
    [5.919, 7.41, 0.5, 1], [5.242, -8.2, 0.1, 0.05], [5.418, 6.35, 1.6, 0.1], [5.796, -9.67, 2.1, 0.1],
    [5.679, -1.94, 1.7, 0.1], [5.603, -1.2, 1.7, 0.1], [5.533, -0.3, 2.2, 0.1], [5.585, 9.93, 3.4, 0.2], [5.588, -5.39, 3.8, 0.3], [5.59, -4.8, 4.2, 0.3],
    // Scorpius, with red Antares at its heart and the sting curling round.
    [16.49, -26.43, 1.0, 1], [16.091, -19.81, 2.6, 0.1], [16.006, -22.62, 2.3, 0.1], [15.981, -26.11, 2.9, 0.1], [16.353, -25.59, 2.9, 0.1],
    [16.598, -28.22, 2.8, 0.1], [16.836, -34.29, 2.3, 0.75], [16.864, -38.05, 3.0, 0.1], [16.909, -42.36, 3.6, 0.6], [17.203, -43.24, 3.3, 0.3],
    [17.622, -43.0, 1.9, 0.4], [17.793, -40.13, 3.0, 0.4], [17.708, -39.03, 2.4, 0.1], [17.56, -37.1, 1.6, 0.1], [17.513, -37.3, 2.7, 0.1],
    // A few of the brightest others: Sirius, Canopus, Achernar, Arcturus, Vega, Altair, Fomalhaut, Spica, Aldebaran.
    [6.752, -16.72, -1.46, 0.15], [6.399, -52.7, -0.7, 0.35], [1.629, -57.24, 0.5, 0.1], [14.261, 19.18, -0.05, 0.8],
    [18.616, 38.78, 0.0, 0.15], [19.846, 8.87, 0.8, 0.3], [22.961, -29.62, 1.2, 0.3], [13.42, -11.16, 1.0, 0.1], [4.599, 16.51, 0.9, 0.9],
  ];
  for (const [ra, dec, mag, warm] of BRIGHT) {
    tmp.copy(eq(ra, dec));
    pos.push(tmp.x * 360, tmp.y * 360, tmp.z * 360);
    sizes.push(Math.min(5.2, 2.2 * Math.pow(2.512, (2.2 - mag) * 0.42)));
    tints.push(0.8 + warm * 0.2, 0.84 + (1 - Math.abs(warm - 0.5)) * 0.1, 1.0 - warm * 0.4);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  starGeo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  starGeo.setAttribute('tint', new THREE.Float32BufferAttribute(tints, 3));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { amount: { value: 0 }, time: { value: 0 }, pr: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; attribute vec3 tint; uniform float time; uniform float pr; varying float vTw; varying vec3 vTint;
      void main(){ vTw = 0.7 + 0.3 * sin(time * (1.6 + fract(position.y * 0.37) * 2.4) + position.x * 0.13 + position.z * 0.07); vTint = tint;
        // Stars near the horizon fade into the haze, and twinkle harder there.
        float up = normalize((modelMatrix * vec4(position, 0.0)).xyz).y;
        vTw *= smoothstep(0.0, 0.17, up);
        gl_PointSize = size * pr * (size > 2.0 ? 1.0 : 0.9 + 0.1 * vTw); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float amount; varying float vTw; varying vec3 vTint;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a * 1.4;
        gl_FragColor = vec4(vTint, a * amount * vTw); }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -1;
  celestial.add(stars);
  // From the sky's frame to the farm's: east is -x and north is +z here (the sun rises at -x).
  const LAT = (-33.9 * Math.PI) / 180;
  const LON = 151.2;
  const toFarm = new THREE.Matrix4().set(
    0, -1, 0, 0,
    Math.cos(LAT), 0, Math.sin(LAT), 0,
    -Math.sin(LAT), 0, Math.cos(LAT), 0,
    0, 0, 0, 1,
  );
  const spin = new THREE.Matrix4();
  function turnSky(ms) {
    // Local sidereal time, in radians.
    const days = ms / 86400000 + 2440587.5 - 2451545.0;
    const lst = (((18.697374558 + 24.06570982441908 * days + LON / 15) % 24) / 12) * Math.PI;
    spin.makeRotationZ(-lst);
    celestial.matrix.multiplyMatrices(toFarm, spin);
    celestial.matrixWorldNeedsUpdate = true;
  }
  turnSky(Date.now());

  // ---- Moon, and a soft halo round the sun ----
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#f4f0e0', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  moon.scale.set(16, 16, 1);
  group.add(moon);
  const moonCore = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#f6f2e4', fog: false, transparent: true }));
  group.add(moonCore);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffd8a0', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(120, 120, 1);
  group.add(halo);

  // ---- Painted clouds on a dome, lit from the sun's side ----
  const cloudMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      time: { value: 0 },
      cover: { value: 0.3 },
      dark: { value: 0 },
      wind: { value: 1 },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      litCol: { value: new THREE.Color('#ffffff') },
      shadeCol: { value: new THREE.Color('#8890a8') },
      rimCol: { value: new THREE.Color('#ffe0b0') },
      night: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float time; uniform float cover; uniform float dark; uniform float wind; uniform vec3 sunDir;
      uniform vec3 litCol; uniform vec3 shadeCol; uniform vec3 rimCol; uniform float night; varying vec3 vDir;
      ${NOISE}
      void main(){
        if (vDir.y < 0.0) discard;
        // Project onto a high flat layer, so clouds bunch up towards the horizon like real ones.
        vec2 p = vDir.xz / (vDir.y + 0.1) * 0.9;
        vec2 drift = vec2(0.010, 0.004) * time * wind;
        float n = fbm(p + drift);
        // Long streaks of high cirrus over the top, mostly in fair weather.
        float cir = fbm(vec2(p.x * 0.6, p.y * 3.0) + drift * 2.0) * smoothstep(0.55, 0.9, fbm(p * 0.3 + 11.0));
        float lo = 1.0 - cover;
        float d = smoothstep(lo - 0.08, lo + 0.28, n);
        // Light: is the cloud thinner towards the sun? Then this side is lit.
        vec2 toward = normalize(sunDir.xz + 0.0001) * 0.18;
        float n2 = fbm(p + drift + toward);
        float lit = clamp(0.55 + (n - n2) * 4.0, 0.0, 1.0);
        vec3 c = mix(shadeCol, litCol, lit);
        c = mix(c, shadeCol * 0.75, dark * d);
        // Bright edges where the sun shines through thin cloud.
        float facing = pow(max(dot(vDir, normalize(sunDir)), 0.0), 6.0);
        c += rimCol * facing * (1.0 - d) * 1.8;
        float a = d * 0.96 + cir * 0.55 * (1.0 - cover);
        c = mix(c, litCol, cir * 0.4 * (1.0 - d));
        // Fade out low on the horizon, where the haze takes over.
        a *= smoothstep(0.0, 0.12, vDir.y);
        gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(370, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cloudMat);
  clouds.renderOrder = -1;
  group.add(clouds);

  // ---- Dust veil for haze and storms: thick at the horizon, thinner overhead ----
  const veilMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { amount: { value: 0 }, col: { value: new THREE.Color('#b0603a') }, time: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float amount; uniform vec3 col; uniform float time; varying vec3 vDir;
      ${NOISE}
      void main(){
        float h = clamp(vDir.y, 0.0, 1.0);
        float n = fbm(vec2(atan(vDir.z, vDir.x) * 4.0 + time * 0.05, h * 6.0 - time * 0.02));
        float a = amount * (1.0 - h * 0.55) * (0.8 + 0.3 * n);
        gl_FragColor = vec4(col * (0.85 + 0.3 * n), clamp(a, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const veil = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 16), veilMat);
  group.add(veil);

  // ---- Reflection map, rebuilt from the sky now and then (costly on phones, so not every frame) ----
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(800);
  envSky.material.uniforms = sky.material.uniforms;
  gradeSky(envSky.material);
  envScene.add(envSky);
  envScene.add(new THREE.Mesh(night.geometry, nightMat));
  envScene.add(new THREE.Mesh(clouds.geometry, cloudMat));
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: '#8a5030' }));
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -2;
  envScene.add(envGround);
  let envRT = null;
  let lastEnvKey = '';

  const white = new THREE.Color('#ffffff');
  const cTmp = new THREE.Color();
  function update(info) {
    const { dir, night: n, sunCol, time, camera, groundCol, weather: w, dustCol, now } = info;
    group.position.copy(camera.position);
    const sunH = Math.max(0, Math.min(1, dir.y * 2.5));
    u.sunPosition.value.copy(dir).multiplyScalar(100);
    // Redder, hazier light near the horizon; dust makes it murkier still.
    // A clear outback sky is a deep, hard blue overhead, so keep it clean unless there's haze.
    u.rayleigh.value = 2.6 + (1 - sunH) * 1.4 - w.haze * 1.6;
    u.turbidity.value = 2.2 + (1 - Math.min(1, Math.max(0, dir.y * 3))) * 6 + w.haze * 9;
    u.mieCoefficient.value = 0.0025 + w.haze * 0.014;
    u.gain.value = 1 - sunH * 0.3 * (1 - w.haze * 0.5);
    u.blue.value = Math.min(1, sunH * 1.4) * 0.94 * (1 - w.haze * 0.75) * (1 - w.cloudDark * 0.5);
    u.sat.value = 1 + sunH * 0.5 * (1 - w.haze) + (1 - sunH) * 0.15;
    nightMat.uniforms.amount.value = Math.min(1, n * 1.05);
    const clearSky = 1 - w.cover * 0.85 - w.dust * 0.9;
    starMat.uniforms.amount.value = Math.max(0, n - 0.35) * 1.6 * Math.max(0, clearSky);
    starMat.uniforms.time.value = time;
    turnSky(typeof now === 'number' ? now : Date.now());

    // Moon opposite the sun.
    const md = dir.clone().multiplyScalar(-1);
    md.y = Math.abs(md.y) * 0.8 + 0.25;
    md.normalize().multiplyScalar(320);
    moon.position.copy(md);
    moonCore.position.copy(md);
    moonCore.lookAt(camera.position);
    moon.material.opacity = n * 0.5 * Math.max(0.15, clearSky);
    moonCore.material.opacity = n * Math.max(0.1, 1 - w.dust);
    halo.position.copy(dir).multiplyScalar(330);
    halo.material.color.copy(sunCol);
    halo.material.opacity = dir.y > -0.05 ? (0.25 + (1 - sunH) * 0.45) * (1 - w.cover * 0.7) * (1 - n) : 0;

    // Cloud colours follow the light: white by day, gold and rose at the ends of the day, dim blue at night.
    const low = 1 - sunH;
    cloudMat.uniforms.time.value = time;
    cloudMat.uniforms.cover.value = w.cover;
    cloudMat.uniforms.dark.value = w.cloudDark;
    cloudMat.uniforms.wind.value = w.wind;
    cloudMat.uniforms.sunDir.value.copy(dir);
    cloudMat.uniforms.night.value = n;
    const lit = cloudMat.uniforms.litCol.value;
    lit.copy(white).lerp(cTmp.copy(sunCol).multiplyScalar(1.25), Math.min(1, low * 1.1)).multiplyScalar(1 - n * 0.85);
    cloudMat.uniforms.shadeCol.value.set('#7d86a2').lerp(cTmp.set('#7a4e6e'), low * 0.8).multiplyScalar(1 - n * 0.8);
    if (w.dust > 0) {
      lit.lerp(dustCol, w.dust * 0.6);
      cloudMat.uniforms.shadeCol.value.lerp(cTmp.copy(dustCol).multiplyScalar(0.6), w.dust * 0.7);
    }
    // Odd weather leans on the colours (js/weeks/odd.js): the clouds, and a wash over the whole sky.
    const odd = w.odd && ODD[w.odd.id].look;
    if (odd) {
      lit.lerp(cTmp.set(odd.cloud).multiplyScalar(1 - n * 0.8), w.odd.k * 0.75);
      cloudMat.uniforms.shadeCol.value.lerp(cTmp.set(odd.cloud).multiplyScalar(0.62 * (1 - n * 0.8)), w.odd.k * 0.6);
    }
    cloudMat.uniforms.rimCol.value.copy(sunCol).multiplyScalar((1 - n) * (0.5 + low));

    veilMat.uniforms.amount.value = w.dust * 0.9;
    veilMat.uniforms.col.value.copy(dustCol).multiplyScalar(1 - n * 0.8);
    if (odd) {
      const a = w.odd.k * odd.k * (1 - n * 0.4);
      veilMat.uniforms.col.value.lerp(cTmp.set(odd.sky).multiplyScalar(1 - n * 0.8), w.dust > 0.2 ? 0.5 : 1);
      veilMat.uniforms.amount.value = Math.max(veilMat.uniforms.amount.value, a);
    }
    veilMat.uniforms.time.value = time;

    envGround.material.color.copy(groundCol);
    const key = `${Math.round(dir.x * 20)},${Math.round(dir.y * 20)},${Math.round(n * 10)},${Math.round(w.cover * 5)},${Math.round(w.dust * 5)}`;
    if (key !== lastEnvKey) {
      lastEnvKey = key;
      if (envRT) envRT.dispose();
      envRT = pmrem.fromScene(envScene, 0, 0.1, 1000);
      scene.environment = envRT.texture;
    }
  }

  return { update };
}
