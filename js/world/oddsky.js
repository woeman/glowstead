// The odd weather you can see (js/weeks/odd.js says what each kind looks like): whatever is falling or
// drifting about, green lights, and a second sun. Everything moves on the graphics chip, so it costs one
// draw and nothing per frame. Colours of the sky and cloud are leaned on in sky.js.
import * as THREE from 'three';
import { ODD } from '../weeks/odd.js';
import { PHONE } from './quality.js';

const SHAPES = { drop: 0, soft: 1, spark: 2, leaf: 3, frog: 4 };
const BOX = [46, 16, 46]; // metres round the spot the camera is looking at

export function createOddSky(scene) {
  const N = 900;
  const geo = new THREE.BufferGeometry();
  const at = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  // Evenly scattered, the same every time (the golden-ratio trick), so no part of the sky is bare.
  for (let i = 0; i < N; i++) { at[i * 3] = (i * 0.8191725) % 1; at[i * 3 + 1] = (i * 0.6710436) % 1; at[i * 3 + 2] = (i * 0.5497005) % 1; seed[i] = (i * 0.618034) % 1; }
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const u = {
    time: { value: 0 }, fall: { value: 1 }, wander: { value: 1 }, size: { value: 0.3 }, col: { value: new THREE.Color() }, amount: { value: 0 },
    shape: { value: 0 }, mid: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(...BOX) }, px: { value: 800 }, wind: { value: 1 }, light: { value: 1 },
  };
  const bits = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: `attribute float seed; uniform float time, fall, wander, size, px, wind; uniform vec3 mid, box; varying float vSeed; varying float vFade; varying float vSpin;
      void main() {
        vec3 q = position * box;
        q.y -= time * fall * (0.8 + 0.4 * seed);
        q.x += time * wander * 0.35 * wind * (0.6 + seed);
        // Always somewhere in a box round what's being looked at, wherever that is.
        vec3 lo = mid - vec3(box.x * 0.5, 0.0, box.z * 0.5);
        q = lo + mod(q - lo, box);
        q.x += sin(time * (0.7 + seed) + seed * 40.0) * wander * 0.35;
        q.z += cos(time * (0.5 + seed) + seed * 70.0) * wander * 0.35;
        vec4 mv = viewMatrix * vec4(q, 1.0);
        gl_Position = projectionMatrix * mv;
        float far = -mv.z;
        gl_PointSize = clamp(size * (0.7 + 0.6 * seed) * px / max(far, 0.5), 1.5, 46.0);
        vec3 e = abs(q - (mid + vec3(0.0, box.y * 0.5, 0.0))) / (box * 0.5);
        vFade = (1.0 - smoothstep(0.8, 1.0, max(e.x, e.z))) * (1.0 - smoothstep(0.85, 1.0, e.y)) * smoothstep(1.0, 3.0, far);
        vSeed = seed; vSpin = time * (0.6 + seed * 2.0) + seed * 6.28;
      }`,
    fragmentShader: `uniform vec3 col; uniform float amount, shape, light, time; varying float vSeed; varying float vFade; varying float vSpin;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float a = 0.0; vec3 c = col * light;
        if (shape < 0.5) { a = (1.0 - smoothstep(0.03, 0.11, abs(p.x + p.y * 0.07))) * smoothstep(-1.0, 0.5, p.y) * (1.0 - smoothstep(0.7, 1.0, p.y)) * 0.6; }
        else if (shape < 1.5) { a = exp(-dot(p, p) * 4.0) * 0.85; }
        else if (shape < 2.5) { float r = length(p); a = exp(-r * r * 14.0) + 0.45 * exp(-abs(p.x) * 16.0 - abs(p.y) * 3.5) + 0.45 * exp(-abs(p.y) * 16.0 - abs(p.x) * 3.5); a *= 0.55 + 0.45 * sin(time * 3.0 + vSeed * 50.0); c *= 1.7; }
        else if (shape < 3.5) { float s = sin(vSpin), k = cos(vSpin); vec2 q = vec2(p.x * k - p.y * s, p.x * s + p.y * k); q.y *= 1.4 + 1.2 * abs(sin(vSpin * 0.7)); a = 1.0 - smoothstep(0.55, 0.65, length(q * vec2(1.0 + abs(q.x) * 0.5, 2.2))); c = mix(c, c * vec3(0.8, 1.1, 0.7), vSeed); }
        else {
          // A small frog, arms out, enjoying it.
          p.y = -p.y;
          float body = length(p * vec2(1.7, 1.35) + vec2(0.0, 0.12));
          float head = length((p - vec2(0.0, 0.36)) * vec2(1.75, 2.5));
          vec2 m = vec2(abs(p.x), p.y);
          float eye = length(m - vec2(0.24, 0.56));
          float arm = length((m - vec2(0.56, 0.24 - (m.x - 0.56) * -0.9)) * vec2(2.4, 8.0));
          float leg = length((m - vec2(0.5, -0.56 + (m.x - 0.5) * -0.7)) * vec2(2.2, 7.0));
          float d = min(min(body, head), min(min(arm, leg), eye * 4.6));
          a = 1.0 - smoothstep(0.62, 0.72, d * 0.95);
          c = mix(c, c * 1.5 + 0.08, 1.0 - smoothstep(0.2, 0.55, body));
          c = mix(c, vec3(0.02), 1.0 - smoothstep(0.05, 0.08, eye));
        }
        a *= amount * vFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(c, a);
      }`,
  }));
  bits.frustumCulled = false;
  bits.renderOrder = 4;
  bits.visible = false;
  scene.add(bits);

  // Curtains of green light across the back of the sky.
  const au = { time: { value: 0 }, amount: { value: 0 } };
  const aurora = new THREE.Mesh(new THREE.SphereGeometry(340, 64, 20, 0, Math.PI * 2, 0.25, Math.PI / 2 - 0.25), new THREE.ShaderMaterial({
    uniforms: au, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, amount; varying vec3 vDir;
      float ribbon(float az, float h, float k) {
        float foot = 0.2 + 0.09 * sin(az * 2.0 + time * 0.05 * k + k * 2.1) + 0.04 * sin(az * 5.0 - time * 0.09 + k);
        float rays = 0.55 + 0.45 * sin(az * (46.0 + k * 9.0) + 5.0 * sin(az * 3.0 + time * 0.12 * k));
        float up = h - foot;
        return smoothstep(-0.015, 0.03, up) * exp(-max(up, 0.0) * (6.5 - k)) * (0.5 + 0.5 * rays) * (0.55 + 0.45 * sin(az * 1.7 + time * 0.07 + k * 3.0));
      }
      void main() {
        float az = atan(vDir.z, vDir.x);
        float h = vDir.y;
        float a = ribbon(az, h, 1.0), b = ribbon(az + 0.7, h - 0.12, 2.0);
        vec3 c = mix(vec3(0.12, 1.0, 0.5), vec3(0.6, 0.25, 1.0), clamp((h - 0.32) * 1.9, 0.0, 1.0)) * a + mix(vec3(0.1, 0.9, 0.75), vec3(0.9, 0.3, 0.8), clamp((h - 0.45) * 1.8, 0.0, 1.0)) * b * 0.8;
        gl_FragColor = vec4(c * amount * smoothstep(0.02, 0.14, h), 1.0);
      }`,
  }));
  aurora.renderOrder = -1;
  aurora.frustumCulled = false;
  aurora.visible = false;
  scene.add(aurora);

  // The encore: a second sun, low on the other side of the sky, taking its bow.
  const sun2 = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(11, 40), new THREE.MeshBasicMaterial({ color: '#ff9a50', transparent: true, fog: false, depthWrite: false }));
  sun2.add(disc);
  const ring = document.createElement('canvas'); ring.width = ring.height = 128;
  const rc = ring.getContext('2d');
  if (rc) { const gr = rc.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,190,120,1)'); gr.addColorStop(0.3, 'rgba(255,130,70,.42)'); gr.addColorStop(1, 'rgba(255,90,60,0)'); rc.fillStyle = gr; rc.fillRect(0, 0, 128, 128); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(ring), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(150, 150, 1);
  sun2.add(glow);
  sun2.visible = false;
  sun2.renderOrder = -1;
  scene.add(sun2);

  let id = null;
  function update({ t, weather: w, camera, target, night, height, now }) {
    const o = w.odd;
    const k = o ? o.k : 0;
    const L = o ? ODD[o.id].look : null;
    bits.visible = k > 0.02;
    aurora.visible = sun2.visible = false;
    if (!L) return;
    const [n, colour, size, fall, wander, shape] = L.bits;
    if (id !== o.id) { id = o.id; geo.setDrawRange(0, Math.round(n * (PHONE ? 0.6 : 1))); u.col.value.set(colour); u.size.value = size; u.fall.value = fall; u.wander.value = wander; u.shape.value = SHAPES[shape]; }
    u.time.value = t % 3600;
    u.amount.value = k;
    u.wind.value = w.wind;
    u.light.value = shape === 'spark' ? 1 : 1 - night * 0.55;
    u.px.value = height * 0.5 * camera.projectionMatrix.elements[5];
    // Round the spot in front of the camera, from the ground up.
    u.mid.value.copy(target).sub(camera.position).clampLength(0, 20).add(camera.position);
    u.mid.value.y = Math.max(-1, Math.min(u.mid.value.y, camera.position.y) - BOX[1] * 0.55);
    if (L.aurora) { aurora.visible = true; aurora.position.copy(camera.position); au.time.value = t % 3600; au.amount.value = k * (0.12 + night * 0.24); }
    if (L.sun2) {
      // It sets over the paddocks to the north, slowly, and starts again.
      const s = (now / 3600000) % 1;
      sun2.visible = true;
      sun2.position.set(-0.42, 0.035 + 0.12 * (1 - s), -1).normalize().multiplyScalar(320).add(camera.position);
      disc.lookAt(camera.position);
      disc.material.opacity = k; glow.material.opacity = k * 0.75;
    }
  }
  return { update };
}
