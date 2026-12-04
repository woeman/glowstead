// Loads a character sculpted offline by tools/sculpt_farmer.mjs (art/models/*.bin): a skinned body
// on a small skeleton, plus a head and hands that ride on their bones. Colour, roughness and a
// fabric or skin "detail" mix are stored per vertex; the material adds fine detail on top (canvas
// weave, denim twill, skin pores, cotton) by sampling a small tiling texture from three sides.
import * as THREE from 'three';
import { imgSrc } from '../paper-util.js';

// One 256 px tiling texture, a different fine pattern in each channel. Made with numbers rather
// than a canvas, because a canvas would mangle the colour channels wherever alpha is low.
let detailTex = null;
function detailMap() {
  if (detailTex) return detailTex;
  const N = 256;
  const d = new Uint8Array(N * N * 4);
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    const r = rnd(i + 1), r2 = rnd(i + 7);
    // Canvas weave: over-under threads, 4 px each way, with uneven thickness.
    const wx = Math.sin((x / 4) * Math.PI), wy = Math.sin((y / 4) * Math.PI);
    const over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? Math.abs(wx) : Math.abs(wy);
    d[i] = 90 + over * 110 + r * 50;
    // Denim twill: diagonal ribs and slubby threads.
    const tw = Math.sin(((x + y * 0.5) / 3) * Math.PI);
    d[i + 1] = 110 + tw * 45 + (rnd(Math.floor(y / 2) * 7 + 3) - 0.5) * 60 + r2 * 30;
    // Skin: soft pores and blotches.
    const pore = rnd(Math.floor(x / 2) * 31 + Math.floor(y / 2) * 977) < 0.08 ? -50 : 0;
    d[i + 2] = 135 + pore + (r - 0.5) * 30;
    // Cotton: fine plain weave, softer than the canvas.
    d[i + 3] = 125 + Math.sin(x * Math.PI * 0.5) * Math.sin(y * Math.PI * 0.5) * 25 + (r2 - 0.5) * 40;
  }
  detailTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping;
  detailTex.magFilter = THREE.LinearFilter;
  detailTex.minFilter = THREE.LinearMipmapLinearFilter;
  detailTex.generateMipmaps = true;
  detailTex.needsUpdate = true;
  return detailTex;
}

// Once Will's cloth photos have loaded (art/tex/nell-detail.jpg: apron canvas, jeans and shirt
// linen, one per colour channel), their real weave replaces the made-up patterns. Skin stays.
function photoDetail() {
  const img = new Image();
  img.onload = () => {
    const N = 256;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, N, N);
    const px = g.getImageData(0, 0, N, N).data;
    const d = detailMap().image.data;
    for (let i = 0; i < N * N; i++) {
      d[i * 4] = px[i * 4];
      d[i * 4 + 1] = px[i * 4 + 1];
      d[i * 4 + 3] = px[i * 4 + 2];
    }
    detailMap().needsUpdate = true;
  };
  img.src = imgSrc('art/tex/nell-detail.jpg');
}

// Nell's veins: branching lines, wandering mostly one way, for the green glow under her skin.
let veinTex = null;
function veinMap() {
  if (veinTex) return veinTex;
  const N = 256;
  const f = new Float32Array(N * N);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const walk = (x, y, a, life, w) => {
    for (let i = 0; i < life; i++) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > w + 1) continue;
        const k = (((Math.round(y) + dy) % N + N) % N) * N + (((Math.round(x) + dx) % N + N) % N);
        f[k] = Math.max(f[k], Math.max(0, 1 - Math.max(0, d - w * 0.5) / 1.2));
      }
      a += (rnd() - 0.5) * 0.5;
      x += Math.cos(a); y += Math.sin(a);
      if (w > 0.6 && rnd() < 0.025) walk(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), life * 0.45, w * 0.6);
    }
  };
  for (let i = 0; i < 5; i++) walk(rnd() * N, rnd() * N, Math.PI / 2 + (rnd() - 0.5) * 0.8, 240, 1.0);
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const v = Math.round(f[i] * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  veinTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  veinTex.wrapS = veinTex.wrapT = THREE.RepeatWrapping;
  veinTex.magFilter = THREE.LinearFilter;
  veinTex.minFilter = THREE.LinearMipmapLinearFilter;
  veinTex.generateMipmaps = true;
  veinTex.needsUpdate = true;
  return veinTex;
}
// How brightly the veins glow: set from the scene (stronger at night).
export const glowLevel = { value: 0.6 };

export function sculptMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.detailMap = { value: detailMap() };
    sh.uniforms.veinMap = { value: veinMap() };
    sh.uniforms.glowLevel = glowLevel;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float rough; attribute vec4 detail; attribute float glow;
varying float vRough; varying vec4 vDetail; varying vec3 vRest; varying vec3 vRestN; varying float vGlow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vRough = rough; vDetail = detail; vRest = position; vRestN = normal; vGlow = glow;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D detailMap; uniform sampler2D veinMap; uniform float glowLevel;
varying float vRough; varying vec4 vDetail; varying vec3 vRest; varying vec3 vRestN; varying float vGlow;
float triVein(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  const float S = 5.0;
  return texture2D(veinMap, p.yz * S).r * w.x + texture2D(veinMap, p.xz * S).r * w.y + texture2D(veinMap, p.xy * S).r * w.z;
}
vec4 triDetail(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  const float S = 9.0; // repeats per metre
  return texture2D(detailMap, p.yz * S) * w.x + texture2D(detailMap, p.xz * S) * w.y + texture2D(detailMap, p.xy * S) * w.z;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = pow(diffuseColor.rgb, vec3(2.2)); // the painted colours are stored as sRGB
vec4 dt = triDetail(vRest, normalize(vRestN));
float dsum = vDetail.x + vDetail.y + vDetail.z + vDetail.w;
float dv = dot(dt, vDetail);
float dShade = 1.0 + (dv - 0.5 * dsum) * 0.7;
diffuseColor.rgb *= dShade;
float vein = vGlow > 0.004 ? triVein(vRest, normalize(vRestN)) * vGlow : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.5, 0.18), vein * 0.22);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(0.32, 1.0, 0.22) * vein * glowLevel;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(vRough + (dShade - 1.0) * 0.3, 0.05, 1.0);`);
  };
  return m;
}

function geometryFrom(buf, p, skinned) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, p.pos, p.count * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, p.nrm, p.count * 3), 3, true));
  // Colour and roughness share one 4-byte record.
  const cr = new THREE.InterleavedBuffer(new Uint8Array(buf, p.col, p.count * 4), 4);
  g.setAttribute('color', new THREE.InterleavedBufferAttribute(cr, 3, 0, true));
  g.setAttribute('rough', new THREE.InterleavedBufferAttribute(cr, 1, 3, true));
  g.setAttribute('detail', new THREE.BufferAttribute(new Uint8Array(buf, p.det, p.count * 4), 4, true));
  g.setAttribute('glow', new THREE.BufferAttribute(p.glw !== undefined ? new Uint8Array(buf, p.glw, p.count) : new Uint8Array(p.count), 1, true));
  if (skinned) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, p.sk, p.count * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, p.sw, p.count * 4), 4, true));
  }
  const I = p.idx32 ? new Uint32Array(buf, p.idx, p.tris * 3) : new Uint16Array(buf, p.idx, p.tris * 3);
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
}

// Fetch and build. Resolves to { bones: {name: Bone}, rootBone, meshes: {name: Mesh} } or null.
export async function loadSculpt(file) {
  try {
    const res = await fetch(imgSrc(file));
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const dv = new DataView(buf);
    if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'GLWM') return null;
    const hl = dv.getUint32(4, true);
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    const base = 8 + hl;
    // The arrays are offset from the end of the header; copy so each typed array lines up.
    const data = buf.slice(base);
    const bones = [];
    const byName = {};
    header.bones.forEach(([name, parent, pos]) => {
      const b = new THREE.Bone();
      b.name = name;
      const pp = parent >= 0 ? header.bones[parent][2] : [0, 0, 0];
      b.position.set(pos[0] - pp[0], pos[1] - pp[1], pos[2] - pp[2]);
      if (parent >= 0) bones[parent].add(b);
      bones.push(b);
      byName[name] = b;
    });
    const mat = sculptMaterial();
    photoDetail();
    const meshes = {};
    for (const p of header.parts) {
      if (p.bone < 0) {
        const m = new THREE.SkinnedMesh(geometryFrom(data, p, true), mat);
        m.add(bones[0]);
        m.updateMatrixWorld(true);
        m.bind(new THREE.Skeleton(bones));
        meshes[p.name] = m;
      } else {
        const m = new THREE.Mesh(geometryFrom(data, p, false), mat);
        bones[p.bone].add(m);
        meshes[p.name] = m;
      }
      meshes[p.name].userData.keep = true;
      meshes[p.name].frustumCulled = false;
    }
    return { bones: byName, rootBone: bones[0], meshes, material: mat, anchors: header.anchors || {} };
  } catch (e) {
    console.warn('sculpt load failed', e);
    return null;
  }
}
