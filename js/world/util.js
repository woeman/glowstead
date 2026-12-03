// Small shared helpers for building the 3D world.
import * as THREE from 'three';

// A repeatable random number generator, so the farm looks the same every visit.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise in 2D, roughly -1..1.
export function noise2(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const h = (i, j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * u;
  const b = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * u;
  return a + (b - a) * v;
}

export function fbm(x, y, oct = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += noise2(x * f, y * f) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}

// Draw onto a canvas and turn it into a texture.
export function canvasTex(w, h, draw, { repeat, srgb = true, canvasOut } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  if (canvasOut) canvasOut.canvas = c;
  return t;
}

// Scatter soft blobs of colour.
export function speckle(g, w, h, R, n, cols, size, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[Math.floor(R() * cols.length)];
    g.globalAlpha = alpha * (0.4 + R() * 0.6);
    const s = size[0] + R() * (size[1] - size[0]);
    g.beginPath();
    g.ellipse(R() * w, R() * h, s, s * (0.4 + R() * 0.6), R() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

// A box that casts and receives shadows.
export function box(w, h, d, mat, x, y, z, parent, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// A sheet of corrugated iron: real ridges in the geometry, w wide (across ridges) by h long.
export function corrugatedSheet(w, h, { pitch = 0.076, depth = 0.018, segH = 1 } = {}) {
  const ridges = Math.max(2, Math.round(w / pitch));
  const geo = new THREE.PlaneGeometry(w, h, ridges * 4, segH);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin((x / pitch) * Math.PI * 2) * depth);
  }
  geo.computeVertexNormals();
  return geo;
}

// Soft dark disc laid on the ground under objects, a cheap stand-in for ambient occlusion.
let aoTex = null;
export function contactShadow(parent, x, z, rx, rz, strength = 0.55, ry = 0) {
  if (!aoTex) {
    aoTex = canvasTex(128, 128, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(0.5, 'rgba(0,0,0,0.55)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }, { srgb: false });
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: strength, depthWrite: false, color: '#1a0e08' }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = ry;
  m.position.set(x, 0.015, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}
