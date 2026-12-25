// What the places further out are built with: ground you can walk about on in your head, photo tufts,
// grass, stones, water, crystals and ropes. Buildings use the town's own helpers and materials
// (js/world/town.js), so nothing here is paid for twice.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, noise2, canvasTex } from '../util.js';
import { cardsFor, dress } from '../phototex.js';
import { photoTex } from '../gums.js';
import { PHONE } from '../quality.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export { rng, fbm, noise2, canvasTex, PHONE, mergeGeometries };

let grey = null;
const greyTex = () => {
  if (!grey) { grey = new THREE.DataTexture(new Uint8Array([107, 107, 107, 255]), 1, 1); grey.needsUpdate = true; }
  return grey;
};

// Wind for anything rooted to the ground: the higher up a blade, the further it leans.
export function sway(mat, wind, much = 1) {
  const was = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (was) was.call(mat, sh, r);
    sh.uniforms.uTime = wind.uTime;
    sh.uniforms.uWind = wind.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = position;
      #endif
      float hh = max(position.y, 0.0);
      transformed.x += sin(uTime * 1.9 + ip.x * 0.9 + ip.z * 0.6) * uWind * hh * hh * ${(0.5 * much).toFixed(3)};
      transformed.z += cos(uTime * 1.5 + ip.z * 0.8) * uWind * hh * hh * ${(0.3 * much).toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => `sway${much}${was ? 'x' : ''}`;
  return mat;
}
// Light both sides of a card as if it faced up, so the back of it doesn't go dark.
export function upLit(mat) {
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  mat.customProgramCacheKey = () => 'uplit';
  return mat;
}

export function createKit(town, T, root) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  const wind = { uTime: { value: 0 }, uWind: { value: 1 } };
  const own = new Set(); // materials and textures made for this place, thrown out when you go somewhere else
  const mine = (m) => { own.add(m); return m; };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = V(0, 0, 0);
  const s3 = V(1, 1, 1);
  const col = new THREE.Color();
  const cA = new THREE.Color();
  const cB = new THREE.Color();

  // ---- Ground: a square net, fine in the middle and coarse at the rim, coloured by paint(x, z, y)
  // ([colour, mix]) with the light and shade of two photos (a, and b where mix is 1). ----
  function terrain(height, paint, { size = 155, n = PHONE ? 150 : 180, a = 'dirt', b = 'gibber', sa = 0.4, sb = 0.5, rough = 0.95, wet = false } = {}) {
    const geo = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const mix = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const f = (k) => Math.sign(k) * (0.2 * Math.abs(k) + 0.8 * Math.abs(k) ** 3) * size;
      const x = f(p.getX(i));
      const z = f(p.getZ(i));
      const y = height(x, z);
      p.setXYZ(i, x, y, z);
      const [c, k] = paint(x, z, y);
      col.set(c);
      cols.set([col.r, col.g, col.b], i * 3);
      mix[i] = k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mix, 1));
    geo.computeVertexNormals();
    const mat = mine(std({ vertexColors: true, roughness: rough }));
    const ta = { value: greyTex() };
    const tb = { value: greyTex() };
    photoTex(a).then((t) => { if (t) { ta.value = t; own.add(t); } });
    photoTex(b).then((t) => { if (t) { tb.value = t; own.add(t); } });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tA = ta;
      sh.uniforms.tB = tb;
      sh.vertexShader = 'attribute float aMix; varying float vMix; varying vec2 vWXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = aMix; vWXZ = position.xz;');
      sh.fragmentShader = 'uniform sampler2D tA; uniform sampler2D tB; varying float vMix; varying vec2 vWXZ;\nvec3 shade(sampler2D t, vec2 u) { vec3 m = textureLod(t, vec2(0.5), 12.0).rgb; vec3 c = texture2D(t, u).rgb / m; vec3 d = texture2D(t, u.yx * 0.23 + 0.3).rgb / m; return clamp(mix(c, d, 0.35), 0.1, 2.2); }\n'
        + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gA = shade(tA, vWXZ * ${sa.toFixed(3)});
        vec3 gB = shade(tB, vWXZ * ${sb.toFixed(3)});
        diffuseColor.rgb *= mix(gA, gB, clamp(vMix, 0.0, 1.0));`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${wet ? 'roughnessFactor = mix(roughnessFactor, 0.12, smoothstep(1.2, 2.0, vMix));' : ''}`);
    };
    mat.customProgramCacheKey = () => `further${sa}${sb}${wet}`;
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    root.add(m);
    return m;
  }

  // Rock with a photo's light and shade laid on from all three sides, so it never stretches.
  function rockMat(photo, tint, { scale = 0.35, side = THREE.FrontSide, rough = 0.92 } = {}) {
    const mat = mine(std({ color: tint, roughness: rough, side, vertexColors: true }));
    const tex = { value: greyTex() };
    photoTex(photo).then((t) => { if (t) { tex.value = t; own.add(t); } });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tRock = tex;
      sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = mat3(modelMatrix) * normal;');
      sh.fragmentShader = 'uniform sampler2D tRock; varying vec3 vWP; varying vec3 vWN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw = pow(abs(normalize(vWN)), vec3(4.0)); bw /= bw.x + bw.y + bw.z;
        vec3 rm = textureLod(tRock, vec2(0.5), 12.0).rgb;
        vec3 rq = vWP * ${scale.toFixed(3)};
        vec3 rc = texture2D(tRock, rq.zy).rgb * bw.x + texture2D(tRock, rq.xz).rgb * bw.y + texture2D(tRock, rq.xy).rgb * bw.z;
        diffuseColor.rgb *= clamp(rc / rm, 0.12, 2.3);`);
    };
    mat.customProgramCacheKey = () => `rock${scale}`;
    return mat;
  }
  // Give a shape one flat colour, or paint(x, y, z), so it can wear rockMat.
  function tone(geo, paint) {
    const p = geo.attributes.position;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { col.set(typeof paint === 'function' ? paint(p.getX(i), p.getY(i), p.getZ(i)) : paint); c.set([col.r, col.g, col.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  }

  // Put one shape in many places: spots are [x, y, z, size, turn, colour?, tall?].
  function scatter(geo, mat, spots, { cast = false, tilt = 0, R = rng(5) } = {}) {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
    spots.forEach(([x, y, z, s = 1, ry = 0, c = null, tall = 1], i) => {
      m4.compose(v.set(x, y, z), q.setFromEuler(e.set((R() - 0.5) * tilt, ry, (R() - 0.5) * tilt)), s3.set(s, s * tall, s));
      mesh.setMatrixAt(i, m4);
      if (c) mesh.setColorAt(i, col.set(c));
    });
    mesh.count = spots.length;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  // Points somewhere in a box that pass a test. where: [x0, x1, z0, z1].
  function spread(R, n, [x0, x1, z0, z1], ok = () => true) {
    const out = [];
    for (let g = 0; out.length < n && g < n * 30; g++) {
      const x = lerp(x0, x1, R());
      const z = lerp(z0, z1, R());
      if (ok(x, z)) out.push([x, z]);
    }
    return out;
  }
  const crossGeo = (w, h, n = 2) => {
    const parts = [];
    for (let k = 0; k < n; k++) parts.push(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.02, 0).rotateY((k / n) * Math.PI));
    const g = mergeGeometries(parts);
    const nn = g.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, nn.getX(i) * 0.3, 0.95, nn.getZ(i) * 0.3);
    return g;
  };
  // Photo plants on crossed cards.
  function tufts(name, w, h, spots, { tint = '#ffffff', n = 2, much = 1 } = {}) {
    const mat = mine(sway(upLit(std({ side: THREE.DoubleSide })), wind, much));
    cardsFor(mat, name, [], { tint, alphaTest: 0.4 });
    return scatter(crossGeo(w, h, n), mat, spots);
  }
  // Modelled grass: a clump of bent blades.
  let bladeGeo = null;
  function grass(spots, { h = 0.34 } = {}) {
    if (!bladeGeo) {
      const R = rng(41);
      const parts = [];
      for (let k = 0; k < 9; k++) {
        const g = new THREE.PlaneGeometry(0.035, 1, 1, 2).translate(0, 0.5, 0);
        const p = g.attributes.position;
        const lean = 0.2 + R() * 0.5;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.9)); p.setZ(i, y * y * lean); }
        g.scale(1, 0.6 + R() * 0.5, 1).rotateY(R() * 6.3).translate((R() - 0.5) * 0.32, 0, (R() - 0.5) * 0.32);
        const c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) c.fill(0.45 + p.getY(i) * 0.75, i * 3, i * 3 + 3);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        const nn = g.attributes.normal;
        for (let i = 0; i < nn.count; i++) nn.setXYZ(i, nn.getX(i) * 0.3, 0.95, nn.getZ(i) * 0.3);
        parts.push(g);
      }
      bladeGeo = mergeGeometries(parts);
    }
    const g = bladeGeo.clone().scale(1, h, 1);
    return scatter(g, mine(sway(upLit(std({ side: THREE.DoubleSide, vertexColors: true })), wind, 2)), spots);
  }
  // Bulrushes: tall bent blades with a brown head on two of them.
  function rushes(spots) {
    const R = rng(77);
    const parts = [];
    const paint = (g, f) => { const p = g.attributes.position; const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { col.set(f(p.getY(i))); c.set([col.r, col.g, col.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
    const green = (y) => cA.set('#4a6a2c').lerp(cB.set('#a8c060'), Math.min(1, y / 1.2));
    for (let k = 0; k < 11; k++) {
      const h = 0.75 + R() * 0.65;
      const lean = 0.05 + R() * 0.32;
      const g = new THREE.PlaneGeometry(0.03, h, 1, 3).translate(0, h / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) * (1 - y * y * 0.8)); p.setZ(i, y * y * lean); }
      const a = R() * 6.3;
      const x = (R() - 0.5) * 0.24;
      const z = (R() - 0.5) * 0.24;
      const flat = g.toNonIndexed();
      flat.computeVertexNormals();
      parts.push(paint(flat.rotateY(a).translate(x, 0, z), green));
      if (k % 5 === 0) {
        const s = new THREE.CylinderGeometry(0.006, 0.008, 1.25, 4).translate(0, 0.62, 0).toNonIndexed();
        parts.push(paint(s.translate(x, 0, z), green));
        parts.push(paint(new THREE.CapsuleGeometry(0.026, 0.15, 3, 7).translate(x, 1.18, z).toNonIndexed(), () => cA.set('#5a3820')));
      }
    }
    return scatter(mergeGeometries(parts), mine(sway(std({ side: THREE.DoubleSide, vertexColors: true }), wind, 0.35)), spots, { cast: !PHONE });
  }
  // Stones: lumpy, never two the same way up.
  function stones(spots, photo, tint, { repeat = 1.4, flat = 0.6, rough = 0.85 } = {}) {
    const geo = new THREE.IcosahedronGeometry(1, PHONE ? 2 : 3);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + fbm(v.x * 1.3 + 4, v.y * 1.3 + v.z * 1.7, 3) * 0.5;
      p.setXYZ(i, v.x * k, v.y * k * flat, v.z * k);
    }
    geo.computeVertexNormals();
    const mat = mine(std({ color: tint, roughness: rough }));
    dress(mat, photo, { repeat: [repeat, repeat], tint });
    return scatter(geo, mat, spots, { cast: true, tilt: 0.5 });
  }

  // ---- Still water that mirrors the sky, with ripples drifting over ----
  let ripples = null;
  function waterMat({ color = '#2f6a66', opacity = 0.86, rough = 0.06, glow = '#000000', glowI = 0 } = {}) {
    if (!ripples) {
      const R = rng(808);
      ripples = mine(canvasTex(256, 256, (c, w, h) => {
        c.fillStyle = 'rgb(128,128,255)';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          const r = 4 + R() * 14;
          const x = R() * w;
          const y = R() * h;
          const a = 128 + (R() - 0.5) * 60;
          const b = 128 + (R() - 0.5) * 60;
          for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
            const gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            gr.addColorStop(0, `rgba(${a},${b},255,0.35)`);
            gr.addColorStop(1, 'rgba(128,128,255,0)');
            c.fillStyle = gr;
            c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
          }
        }
      }, { srgb: false, repeat: [1, 1] }));
    }
    return mine(std({ color, roughness: rough, metalness: 0.15, envMapIntensity: 1.25, normalMap: ripples, normalScale: new THREE.Vector2(0.2, 0.2), transparent: opacity < 1, opacity, emissive: glow, emissiveIntensity: glowI }));
  }

  // A rope, wire or rail along points.
  function rope(g, pts, r, mat, { seg = pts.length * 6, sides = 5, closed = false } = {}) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, sides, closed), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  // A wire that sags between two points.
  const sag = (a, b, drop, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return a.clone().lerp(b, k).setY(lerp(a.y, b.y, k) - drop * 4 * k * (1 - k)); });
  // Rows of planks along +z from the middle of a deck.
  function deck(g, w, len, mat, x, y, z, ry = 0, R = rng(9)) {
    const d = new THREE.Group();
    const n = Math.round(len / 0.24);
    for (let i = 0; i < n; i++) town.block(d, w + (R() - 0.5) * 0.08, 0.05, 0.2, mat, (R() - 0.5) * 0.04, (R() - 0.5) * 0.015, -len / 2 + (i + 0.5) * (len / n), (R() - 0.5) * 0.03);
    d.position.set(x, y, z);
    d.rotation.y = ry;
    g.add(d);
    return d;
  }

  const canvasTexture = (size, draw) => mine(canvasTex(size, size, draw));

  function update(t, w) {
    wind.uTime.value = t;
    wind.uWind.value = w;
    if (ripples) ripples.offset.set((t * 0.012 * w) % 1, (t * 0.008) % 1);
  }
  function dispose() {
    for (const x of own) x.dispose();
  }
  return { ...town, T, V, std, mine, wind, root, terrain, rockMat, tone, scatter, spread, tufts, grass, rushes, stones, waterMat, rope, sag, deck, crossGeo, canvasTexture, update, dispose };
}
