// The finishing pass: what makes the picture look filmed rather than drawn.
// Renders the scene with anti-aliasing into a high-range buffer, lets bright things bloom
// (crop glow, Mabel's vent, lit windows), then in one last pass tone-maps and grades it like film:
// gentle contrast, warm highlights and cool shadows, a soft vignette, light sharpening, a whisper
// of grain, and the washed-out look when the farm is dormant.
// How much of that runs is set by the quality ladder (quality.js), so phones stay smooth.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  defines: { FINE: 1 },
  uniforms: {
    tDiffuse: { value: null },
    texel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    time: { value: 0 },
    exposure: { value: 0.95 },
    sharpen: { value: 0.35 },
    vignette: { value: 0.38 },
    grain: { value: 0.055 },
    warm: { value: 1 },
    contrast: { value: 1.08 },
    saturation: { value: 1.0 },
    dormant: { value: 0 },
    cctv: { value: 0 },
    cut: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 texel; uniform float time; uniform float exposure; uniform float sharpen;
    uniform float vignette; uniform float grain; uniform float warm; uniform float contrast; uniform float saturation;
    uniform float dormant; uniform float cctv; uniform float cut;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    // Filmic tone mapping (the same curve three.js uses), then into screen colour.
    vec3 aces(vec3 c){
      const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      c = I * (c * exposure / 0.6);
      c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
      c = clamp(O * c, 0.0, 1.0);
      return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
    }
    // Any broken pixel (not a number, or infinitely bright, which a GPU can make from a tiny
    // degenerate triangle) becomes black instead of being spread over the screen by the glow.
    float ok(float v){ return (v >= 0.0 && v < 6.0e4) ? v : 0.0; }
    vec3 safe(vec3 c){ return vec3(ok(c.r), ok(c.g), ok(c.b)); }
    vec3 px(vec2 uv){ return aces(safe(texture2D(tDiffuse, uv).rgb)); }
    void main(){
    #if FINE == 1
      // A touch of lens fringing towards the edges, like old anamorphic glass.
      vec2 dc = (vUv - 0.5) * texel * 4.0 * length(vUv - 0.5);
      vec3 c = vec3(px(vUv + dc).r, px(vUv).g, px(vUv - dc).b);
      // Sharpen: push each pixel away from the average of its neighbours.
      vec3 n = px(vUv + vec2(texel.x, 0.0)) + px(vUv - vec2(texel.x, 0.0)) + px(vUv + vec2(0.0, texel.y)) + px(vUv - vec2(0.0, texel.y));
      c = c + (c - n * 0.25) * sharpen;
    #else
      vec3 c = px(vUv);
    #endif
      // Film grade: contrast round mid-grey, then a touch more colour.
      c = (c - 0.5) * contrast + 0.5;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, saturation);
      // Warm highlights, cool shadows.
      c += warm * (vec3(0.025, 0.01, -0.02) * smoothstep(0.45, 1.0, l) + vec3(-0.012, 0.0, 0.02) * (1.0 - smoothstep(0.0, 0.4, l)));
      // Faded 80s film stock, like a print left in a servo window for a few summers: milky, warm
      // blacks with a hint of teal in the deep shadows, creamy highlights that never reach white,
      // softer colour that leans to peach and dusty orange, and a fine veil of red dust over it all.
      float lf = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(lf), c, 0.84);
      c = mix(vec3(0.075, 0.07, 0.065), vec3(0.94, 0.9, 0.82), c);
      c += vec3(-0.012, 0.006, 0.014) * (1.0 - smoothstep(0.05, 0.35, lf));
      c *= mix(vec3(1.0), vec3(1.05, 0.99, 0.88), smoothstep(0.2, 0.8, lf));
      c = mix(c, vec3(0.83, 0.68, 0.54), 0.07 + 0.05 * smoothstep(0.35, 1.0, 1.0 - vUv.y * 0.6));
      // Dormant farm: the colour drains out, with a faint sepia, like an old photo.
      if (dormant > 0.0) {
        float g = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 sep = vec3(g * 1.07, g * 0.98, g * 0.84);
        c = mix(c, mix(vec3(g), sep, 0.4), dormant * 0.55) * (1.0 - dormant * 0.08);
      }
      // Vignette: darker towards the corners, like a real lens.
      vec2 d = vUv - 0.5;
      c *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      c += (hash(vUv * 731.0) - 0.5) * grain;
      // The odd fleck of dust on the film, a different few each frame.
      vec2 cell = floor(vUv * vec2(420.0, 260.0));
      float fleck = step(0.99965, fract(sin(dot(cell, vec2(41.7, 289.3)) + floor(time * 4.0) * 7.13) * 43758.5453));
      c = mix(c, c * 0.7 + vec3(0.02), fleck * 0.45);
      // Security camera: fine scanlines, a slow rolling band, and a burst of static when the view cuts.
      if (cctv > 0.0) {
        float line = mod(floor(gl_FragCoord.y * 0.5), 2.0);
        c *= 1.0 - cctv * 0.07 * line;
        float roll = fract(vUv.y * 0.6 - time * 0.06) - 0.5;
        c += cctv * 0.03 * exp(-roll * roll * 180.0);
      }
      if (cut > 0.0) {
        float n = hash(floor(gl_FragCoord.xy * 0.5) + floor(time * 30.0) * 17.0);
        c = mix(c, vec3(n * 0.8 + 0.1), cut * 0.75);
      }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export function createPost(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.55, 0.92);
  // Same guard where the glow picks out the bright parts: one broken or blinding pixel (a
  // glint off chrome, say) fed into the glow blurs out across the picture and makes it flash, so
  // each pixel's share of the glow is capped too.
  {
    const m = bloom.materialHighPassFilter;
    m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );',
      'vec4 texel = texture2D( tDiffuse, vUv );\n\t\t\ttexel.rgb = vec3((texel.r >= 0.0 && texel.r < 6.0e4) ? min(texel.r, 24.0) : 0.0, (texel.g >= 0.0 && texel.g < 6.0e4) ? min(texel.g, 24.0) : 0.0, (texel.b >= 0.0 && texel.b < 6.0e4) ? min(texel.b, 24.0) : 0.0);');
    m.needsUpdate = true;
  }
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  // The grade does the tone mapping itself, so the scene renders in plain linear light.
  renderer.toneMapping = THREE.NoToneMapping;

  let w = 1;
  let h = 1;
  let bloomDiv = 2;
  let samples = 4;
  function resize(width, height) {
    w = width;
    h = height;
    const pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr);
    composer.setSize(width, height);
    // Bloom works at reduced size: it's soft anyway, and it saves a lot of work on phones.
    if (bloomDiv) {
      bloom.resolution.set(width / bloomDiv, height / bloomDiv);
      bloom.setSize(Math.round((width * pr) / bloomDiv), Math.round((height * pr) / bloomDiv));
    }
    grade.uniforms.texel.value.set(1 / (width * pr), 1 / (height * pr));
  }

  // Takes one rung of the quality ladder.
  function configure(q) {
    bloomDiv = q.bloom;
    bloom.enabled = q.bloom > 0;
    const fine = q.fine ? 1 : 0;
    if (grade.material.defines.FINE !== fine) {
      grade.material.defines.FINE = fine;
      grade.material.needsUpdate = true;
    }
    if (q.msaa !== samples) {
      samples = q.msaa;
      for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
        rt.dispose();
        rt.samples = samples;
      }
    }
    resize(w, h);
  }

  let dormantK = 0;
  let lastT = 0;
  function render(t, { night, dust, dormant, cctv = 0, cut = 0 }) {
    // Ease in and out of the dormant look over a second and a half.
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    dormantK += ((dormant ? 1 : 0) - dormantK) * Math.min(1, dt * 2.2);
    if (Math.abs(dormantK - (dormant ? 1 : 0)) < 0.002) dormantK = dormant ? 1 : 0;
    // Glow blooms more at night, when it matters; storms soften everything.
    bloom.strength = 0.35 + night * 0.55;
    bloom.threshold = 0.95 - night * 0.35;
    const u = grade.uniforms;
    u.time.value = t % 100;
    u.warm.value = 1 - night * 0.6;
    u.sharpen.value = 0.22 * (1 - dust * 0.6);
    u.contrast.value = 1.06 - dust * 0.05;
    u.saturation.value = 0.98 - dust * 0.1;
    u.dormant.value = dormantK;
    u.cctv.value = cctv;
    u.cut.value = cut;
    composer.render();
  }

  return { resize, render, configure };
}
