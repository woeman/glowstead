// The sky: a physically based daytime sky, a starry night dome over it, a few soft clouds,
// and a reflection map made from the sky so metal and glass pick up its colours.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { rng } from './util.js';

export function createSky(scene, renderer, T) {
  const R = rng(77);
  const group = new THREE.Group();
  scene.add(group);

  const sky = new Sky();
  sky.scale.setScalar(800);
  sky.material.fog = false;
  const u = sky.material.uniforms;
  u.turbidity.value = 7; // dusty outback air
  u.rayleigh.value = 1.6;
  u.mieCoefficient.value = 0.006;
  u.mieDirectionalG.value = 0.86;
  group.add(sky);

  // Night: a deep gradient laid over the sky as the sun goes down.
  const nightMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { amount: { value: 0 }, top: { value: new THREE.Color('#050920') }, bot: { value: new THREE.Color('#2a2048') } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float amount; uniform vec3 top; uniform vec3 bot; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y * 2.2 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, sqrt(h)), amount);
      #include <colorspace_fragment>
      }`,
  });
  const night = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), nightMat);
  night.renderOrder = -1;
  group.add(night);

  // Stars, a few brighter than others.
  const pos = [];
  const sizes = [];
  for (let i = 0; i < 1400; i++) {
    const th = R() * Math.PI * 2;
    const ph = Math.acos(0.06 + R() * 0.94);
    pos.push(Math.sin(ph) * Math.cos(th) * 360, Math.cos(ph) * 360, Math.sin(ph) * Math.sin(th) * 360);
    sizes.push(R() < 0.04 ? 2.6 : 1 + R());
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  starGeo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { amount: { value: 0 }, time: { value: 0 }, pr: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; uniform float time; uniform float pr; varying float vTw;
      void main(){ vTw = 0.7 + 0.3 * sin(time * 2.0 + position.x * 0.13 + position.z * 0.07);
        gl_PointSize = size * pr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float amount; varying float vTw;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.9), a * amount * vTw); }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  group.add(stars);

  // Moon.
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#f4f0e0', transparent: true, depthWrite: false, fog: false }));
  moon.scale.set(14, 14, 1);
  group.add(moon);
  const moonCore = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#f6f2e4', fog: false, transparent: true }));
  group.add(moonCore);

  // Soft clouds, lit by the sun's colour.
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.cloud, color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
    const a = -Math.PI * 0.9 + R() * Math.PI * 0.8;
    const d = 220 + R() * 100;
    m.position.set(Math.cos(a) * d, 45 + R() * 45, Math.sin(a) * d);
    const s = 90 + R() * 110;
    m.scale.set(s, s * 0.35, 1);
    m.userData = { a, d, sp: 0.002 + R() * 0.003 };
    group.add(m);
    clouds.push(m);
  }

  // Reflection map, rebuilt from the sky now and then (not every frame: it's costly on phones).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(800);
  envSky.material.uniforms = sky.material.uniforms;
  envScene.add(envSky);
  const envNight = new THREE.Mesh(night.geometry, nightMat);
  envScene.add(envNight);
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: '#8a5030' }));
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -2;
  envScene.add(envGround);
  let envRT = null;
  let lastEnvKey = '';

  const sunDir = new THREE.Vector3();
  function update(info) {
    const { dir, night: n, sunCol, time, camera, groundCol } = info;
    group.position.copy(camera.position);
    sunDir.copy(dir);
    u.sunPosition.value.copy(dir).multiplyScalar(100);
    // Redder, hazier light near the horizon.
    u.rayleigh.value = 1.2 + (1 - Math.min(1, Math.max(0, dir.y * 2.5))) * 1.8;
    u.turbidity.value = 6 + (1 - Math.min(1, Math.max(0, dir.y * 3))) * 4;
    nightMat.uniforms.amount.value = Math.min(1, n * 1.05);
    starMat.uniforms.amount.value = Math.max(0, n - 0.35) * 1.5;
    starMat.uniforms.time.value = time;
    stars.rotation.y = time * 0.0008;
    // Moon opposite the sun.
    const md = dir.clone().multiplyScalar(-1);
    md.y = Math.abs(md.y) * 0.8 + 0.25;
    md.normalize().multiplyScalar(320);
    moon.position.copy(md);
    moonCore.position.copy(md);
    moonCore.lookAt(camera.position);
    moon.material.opacity = n * 0.55;
    moonCore.material.opacity = n;
    for (const c of clouds) {
      c.userData.a += c.userData.sp * 0.016;
      c.position.x = Math.cos(c.userData.a) * c.userData.d;
      c.position.z = Math.sin(c.userData.a) * c.userData.d;
      c.material.color.copy(sunCol).lerp(new THREE.Color('#ffffff'), 0.4).multiplyScalar(1 - n * 0.75);
      c.material.opacity = 0.55 - n * 0.3;
    }
    envGround.material.color.copy(groundCol);
    const key = `${Math.round(dir.x * 20)},${Math.round(dir.y * 20)},${Math.round(n * 10)}`;
    if (key !== lastEnvKey) {
      lastEnvKey = key;
      if (envRT) envRT.dispose();
      envRT = pmrem.fromScene(envScene, 0, 0.1, 1000);
      scene.environment = envRT.texture;
    }
  }

  return { update };
}
