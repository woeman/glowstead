// The sky: a physically based daytime sky, painted clouds that catch the sunrise and sunset,
// a night sky with the Milky Way, a sun halo, a dust veil for storms, and a reflection map
// made from the sky so metal and glass pick up its colours.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { rng } from './util.js';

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

  // ---- Night: a deep gradient with the Milky Way across it ----
  const BAND = new THREE.Vector3(0.35, 0.55, 0.76).normalize();
  const nightMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      amount: { value: 0 },
      top: { value: new THREE.Color('#040818') },
      bot: { value: new THREE.Color('#24203f') },
      band: { value: BAND },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float amount; uniform vec3 top; uniform vec3 bot; uniform vec3 band; varying vec3 vDir;
      ${NOISE}
      void main(){
        float h = clamp(vDir.y * 2.2 + 0.08, 0.0, 1.0);
        vec3 c = mix(bot, top, sqrt(h));
        // The Milky Way: a soft band, broken up by dark dust lanes.
        float b = dot(vDir, band);
        float glow = exp(-b * b / 0.018);
        vec2 q = vec2(atan(vDir.z, vDir.x) * 3.0, b * 14.0);
        float n = fbm(q * 2.0);
        float lanes = smoothstep(0.35, 0.75, fbm(q * 3.5 + 4.0));
        c += vec3(0.55, 0.58, 0.8) * glow * (0.05 + 0.16 * n) * (1.0 - 0.6 * lanes) * smoothstep(-0.05, 0.25, vDir.y);
        c += vec3(0.9, 0.75, 0.6) * exp(-b * b / 0.004) * 0.05 * n;
        gl_FragColor = vec4(c, amount);
        #include <colorspace_fragment>
      }`,
  });
  const night = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), nightMat);
  night.renderOrder = -2;
  group.add(night);

  // Stars: a scatter everywhere, thicker along the Milky Way.
  const pos = [];
  const sizes = [];
  const tints = [];
  const tmp = new THREE.Vector3();
  const side = new THREE.Vector3(1, 0, 0).cross(BAND).normalize();
  const side2 = BAND.clone().cross(side).normalize();
  for (let i = 0; i < 2600; i++) {
    if (i < 1500) {
      const th = R() * Math.PI * 2;
      const ph = Math.acos(0.02 + R() * 0.98);
      tmp.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    } else {
      const a = R() * Math.PI * 2;
      const off = (R() + R() + R() - 1.5) * 0.18;
      tmp.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(side2, Math.sin(a)).addScaledVector(BAND, off).normalize();
      if (tmp.y < 0) tmp.multiplyScalar(-1);
    }
    pos.push(tmp.x * 360, tmp.y * 360, tmp.z * 360);
    sizes.push(R() < 0.035 ? 2.8 : 0.8 + R() * 1.1);
    const warm = R();
    tints.push(0.85 + warm * 0.15, 0.88 + R() * 0.1, 1.0 - warm * 0.2);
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
      void main(){ vTw = 0.65 + 0.35 * sin(time * 2.3 + position.x * 0.13 + position.z * 0.07); vTint = tint;
        // Stars near the horizon fade into the haze.
        vTw *= smoothstep(0.0, 60.0, position.y);
        gl_PointSize = size * pr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float amount; varying float vTw; varying vec3 vTint;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vTint, a * amount * vTw); }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -1;
  group.add(stars);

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
    const { dir, night: n, sunCol, time, camera, groundCol, weather: w, dustCol } = info;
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
    stars.rotation.y = time * 0.0008;
    night.rotation.y = stars.rotation.y;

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
    cloudMat.uniforms.rimCol.value.copy(sunCol).multiplyScalar((1 - n) * (0.5 + low));

    veilMat.uniforms.amount.value = w.dust * 0.9;
    veilMat.uniforms.col.value.copy(dustCol).multiplyScalar(1 - n * 0.8);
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
