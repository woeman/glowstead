// The finishing pass: what makes the picture look filmed rather than drawn.
// Renders the scene with 4x anti-aliasing into a high-range buffer, lets bright things bloom
// (crop glow, Mabel's vent, lit windows), then grades it like film: gentle contrast, warm
// highlights and cool shadows, a soft vignette, light sharpening and a whisper of grain.
// On slow devices it falls back to drawing straight to the screen.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    texel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    time: { value: 0 },
    sharpen: { value: 0.35 },
    vignette: { value: 0.32 },
    grain: { value: 0.04 },
    warm: { value: 1 },
    contrast: { value: 1.08 },
    saturation: { value: 1.0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 texel; uniform float time; uniform float sharpen;
    uniform float vignette; uniform float grain; uniform float warm; uniform float contrast; uniform float saturation;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){
      // A touch of lens fringing towards the edges, like old anamorphic glass.
      vec2 dc = (vUv - 0.5) * texel * 4.0 * length(vUv - 0.5);
      vec3 c = vec3(texture2D(tDiffuse, vUv + dc).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - dc).b);
      // Sharpen: push each pixel away from the average of its neighbours.
      vec3 n = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb
             + texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
      c = c + (c - n * 0.25) * sharpen;
      // Film grade: contrast round mid-grey, then a touch more colour.
      c = (c - 0.5) * contrast + 0.5;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, saturation);
      // Warm highlights, cool shadows.
      c += warm * (vec3(0.025, 0.01, -0.02) * smoothstep(0.45, 1.0, l) + vec3(-0.012, 0.0, 0.02) * (1.0 - smoothstep(0.0, 0.4, l)));
      // Dusty 80s film stock: lifted, warm blacks and a slightly faded top end.
      c = mix(vec3(0.045, 0.03, 0.02), vec3(0.97, 0.95, 0.9), c);
      c = mix(c, c * vec3(1.04, 0.98, 0.9), 0.5);
      // Vignette: darker towards the corners, like a real lens.
      vec2 d = vUv - 0.5;
      c *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      c += (hash(vUv * 731.0) - 0.5) * grain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export function createPost(renderer, scene, camera) {
  let mode = 'high';
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.55, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  let w = 1;
  let h = 1;
  function resize(width, height) {
    w = width;
    h = height;
    const pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr);
    composer.setSize(width, height);
    // Bloom works at half size: it's soft anyway, and it saves a lot of work on phones.
    bloom.resolution.set(width / 2, height / 2);
    bloom.setSize(Math.round(width * pr / 2), Math.round(height * pr / 2));
    grade.uniforms.texel.value.set(1 / (width * pr), 1 / (height * pr));
  }

  // Watch how long frames take for the first few seconds, and step down if the device is struggling.
  let frames = 0;
  let slow = 0;
  let last = 0;
  let autoDone = false;
  let onAutoDrop = null;

  function render(t, { night, dust }) {
    const now = performance.now();
    if (!autoDone && last) {
      const dt = now - last;
      frames++;
      if (frames > 30) {
        if (dt > 45) slow++;
        if (frames > 150) {
          autoDone = true;
          if (slow > 70 && mode === 'high') {
            setMode('low');
            if (onAutoDrop) onAutoDrop();
          }
        }
      }
    }
    last = now;
    if (mode === 'low') {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.render(scene, camera);
      return;
    }
    // Glow blooms more at night, when it matters; storms soften everything.
    bloom.strength = 0.35 + night * 0.55;
    bloom.threshold = 0.95 - night * 0.35;
    grade.uniforms.time.value = t % 100;
    grade.uniforms.warm.value = 1 - night * 0.6;
    grade.uniforms.sharpen.value = 0.35 * (1 - dust * 0.6);
    grade.uniforms.contrast.value = 1.1 - dust * 0.05;
    grade.uniforms.saturation.value = 0.98 - dust * 0.1;
    composer.render();
  }

  function setMode(m) {
    mode = m;
    if (m === 'high') resize(w, h);
  }

  return {
    resize,
    render,
    setMode,
    mode: () => mode,
    onAutoDrop: (fn) => { onAutoDrop = fn; },
  };
}
