// The farmer and her kelpie. Built from smooth simple shapes so they read clearly on a phone,
// with small idle movements: breathing, looking about, a tail that never stops.
import * as THREE from 'three';
import { contactShadow, bakeShallow, canvasTex } from './util.js';
import { SCENERY, PHONE } from './quality.js';
import { imgSrc } from '../paper-util.js';
import { underpaint } from './phototex.js';
import { loadSculpt, glowLevel } from './sculpt.js';
import { loadMeshy } from './meshy.js';

function mat(color, rough = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
}

// A soft woven look for cloth: fine noise and a faint weave, multiplied over the colour.
let clothTexCache = null;
function clothTex() {
  if (clothTexCache) return clothTexCache;
  clothTexCache = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 200 + Math.random() * 55;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1);
    }
    g.globalAlpha = 0.18;
    g.strokeStyle = '#999';
    for (let y = 0; y < h; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // Wear and dirt blotches.
    for (let i = 0; i < 14; i++) {
      g.globalAlpha = 0.12;
      g.fillStyle = '#7a5a3a';
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 12, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: [2, 2] });
  return clothTexCache;
}
function cloth(color, rough = 0.95) {
  return mat(color, rough, { map: clothTex() });
}

function part(geo, m, parent, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  // On phones the farmer and the dog rely on their soft contact shadows: their dozens of jointed
  // parts would otherwise each be drawn again into the sun's shadow.
  mesh.castShadow = SCENERY.smallShadows;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// A tapered limb segment hanging down from its joint: radius r0 at the top, r1 at the bottom,
// with a softly rounded cap at each end and a slight bulge part-way down (muscle, or loose cloth).
function taper(r0, r1, len, m, parent, bulge = 0.1, at = 0.35) {
  const pts = [];
  const n = 12;
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r0, Math.cos(a) * r0 * 0.6)); }
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const r = r0 + (r1 - r0) * f + Math.sin(Math.min(1, f / (at * 2)) * Math.PI) * bulge * r0;
    pts.push(new THREE.Vector2(r, -f * len));
  }
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * r1), -len - Math.sin(a) * r1 * 0.6)); }
  // Lathe wants points from bottom to top for outward normals.
  const geo = new THREE.LatheGeometry(pts.reverse(), 14);
  return part(geo, m, parent);
}

function joint(parent, x, y, z) {
  const j = new THREE.Group();
  j.position.set(x, y, z);
  parent.add(j);
  return j;
}

// Her face, painted onto the front of the head: kind eyes with crow's feet, brows, a sun-browned
// nose and cheeks, and a broad smile.
function faceTex() {
  return canvasTex(512, 256, (g, w, h) => {
    // Sphere UVs: u = 0.25 faces forward (+z).
    const cx = w * 0.25;
    g.fillStyle = '#b07e62';
    g.fillRect(0, 0, w, h);
    // Weathering: freckles and sun spots everywhere.
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${120 + Math.random() * 40},${70 + Math.random() * 20},50,${0.1 + Math.random() * 0.15})`;
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    const blob = (x, y, rx, ry, col) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      gr.addColorStop(0, col);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2); g.fill(); g.restore();
    };
    // Draw the features a little larger, centred on the face.
    g.translate(cx, 135); g.scale(1.35, 1.45); g.translate(-cx, -135);
    // Rosy, sunburnt cheeks and nose.
    blob(cx - 34, 150, 22, 16, 'rgba(200,90,70,0.45)');
    blob(cx + 34, 150, 22, 16, 'rgba(200,90,70,0.45)');
    blob(cx, 140, 10, 22, 'rgba(190,100,70,0.4)');
    // Eye sockets shade.
    blob(cx - 24, 118, 16, 9, 'rgba(110,60,45,0.45)');
    blob(cx + 24, 118, 16, 9, 'rgba(110,60,45,0.45)');
    for (const s of [-1, 1]) {
      const ex = cx + s * 24;
      // Smiling eyes: a dark crescent with a glint.
      g.fillStyle = '#f2e6d8';
      g.beginPath(); g.ellipse(ex, 120, 8, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4a3a2a';
      g.beginPath(); g.arc(ex, 120, 3.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1a1210';
      g.beginPath(); g.arc(ex, 120, 1.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex + 1.4, 118.6, 0.9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a3628'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.ellipse(ex, 121, 9, 5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.lineWidth = 1;
      g.beginPath(); g.ellipse(ex, 119, 9, 5, 0, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      // Crow's feet from years of squinting at the sun.
      g.strokeStyle = 'rgba(110,60,45,0.55)';
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(ex + s * 10, 120 + k * 2); g.lineTo(ex + s * 17, 118 + k * 5); g.stroke(); }
      // Grey brows.
      g.strokeStyle = '#8a8278'; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(ex - s * 9, 108); g.quadraticCurveTo(ex, 103, ex + s * 11, 108); g.stroke();
    }
    // Nose shadow and nostrils.
    g.strokeStyle = 'rgba(110,60,45,0.5)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(cx - 5, 146); g.quadraticCurveTo(cx, 151, cx + 5, 146); g.stroke();
    // Laugh lines and a wide smile.
    g.strokeStyle = 'rgba(120,60,45,0.5)'; g.lineWidth = 1.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 12, 148); g.quadraticCurveTo(cx + s * 22, 160, cx + s * 18, 174); g.stroke(); }
    g.fillStyle = '#7a2e26';
    g.beginPath(); g.moveTo(cx - 16, 164); g.quadraticCurveTo(cx, 182, cx + 16, 164); g.quadraticCurveTo(cx, 170, cx - 16, 164); g.fill();
    g.fillStyle = '#efe6da';
    g.beginPath(); g.moveTo(cx - 12, 165.5); g.quadraticCurveTo(cx, 172, cx + 12, 165.5); g.quadraticCurveTo(cx, 168, cx - 12, 165.5); g.fill();
    g.strokeStyle = '#8a4036'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(cx - 17, 163); g.quadraticCurveTo(cx, 183, cx + 17, 163); g.stroke();
  });
}

// Five seed packets painted side by side on one small sheet, so all of them share one material:
// each a little printed illustration of its crop, the name in an old seed company's lettering.
let packetTexCache = null;
function packetTex() {
  if (packetTexCache) return packetTexCache;
  const P = [
    ['#e8dcc0', '#c84a2a', 'TOMATO', 'tomato'],
    ['#d8e0c0', '#3a7a3a', 'SILVERBEET', 'leaf'],
    ['#f0d8a8', '#d88a20', 'PUMPKIN', 'pumpkin'],
    ['#e0d0e0', '#8a3a7a', 'BEETROOT', 'beet'],
    ['#e8e0b0', '#c8a020', 'SUNFLOWER', 'sun'],
  ];
  packetTexCache = canvasTex(320, 96, (g, w, h) => {
    P.forEach(([bg, ink, name, kind], k) => {
      const x = k * 64;
      g.fillStyle = bg;
      g.fillRect(x, 0, 64, h);
      g.fillStyle = ink;
      g.fillRect(x, 0, 64, 14);
      g.fillStyle = '#f8f2e0';
      g.font = 'bold 9px "Arial Narrow", Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText(name, x + 32, 10, 60);
      // The crop, drawn simply.
      g.save();
      g.translate(x + 32, 50);
      if (kind === 'tomato' || kind === 'pumpkin' || kind === 'beet') {
        g.fillStyle = ink;
        g.beginPath(); g.ellipse(0, 4, kind === 'pumpkin' ? 20 : 15, kind === 'beet' ? 16 : 13, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#3a6a2a';
        g.beginPath(); g.moveTo(-6, -8); g.lineTo(0, -18); g.lineTo(6, -8); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath(); g.ellipse(-5, 0, 4, 3, 0, 0, Math.PI * 2); g.fill();
      } else if (kind === 'leaf') {
        g.fillStyle = '#3a7a3a';
        for (const a of [-0.5, 0, 0.5]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -8, 8, 18, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
        g.strokeStyle = '#e8e0c0'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -20); g.stroke();
      } else {
        g.fillStyle = '#e8b820';
        for (let a = 0; a < 12; a++) { g.save(); g.rotate((a / 12) * Math.PI * 2); g.beginPath(); g.ellipse(0, -13, 4, 9, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
        g.fillStyle = '#5a3a1a';
        g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
      }
      g.restore();
      g.fillStyle = '#3a2a1a';
      g.font = '7px Georgia, serif';
      g.fillText('BELLWETHER SEEDS', x + 32, 84, 60);
      g.fillText('plant after the dust', x + 32, 92, 60);
      // Dog-eared and grubby.
      g.fillStyle = 'rgba(110,80,50,0.25)';
      for (let i = 0; i < 6; i++) g.fillRect(x + Math.random() * 60, Math.random() * h, 3 + Math.random() * 6, 2 + Math.random() * 4);
    });
  });
  return packetTexCache;
}
// Point a box's UVs at one packet (0 to 4) on the sheet.
function packetUV(geo, k) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + uv.getX(i)) / 5, uv.getY(i));
  return geo;
}

// Heavy canvas for the apron: a coarse weave, double-stitched seams round the edges, and soil
// ground into the lap and knees from kneeling at the beds.
let apronTexCache = null;
function apronTex() {
  if (apronTexCache) return apronTexCache;
  apronTexCache = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.05})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.04})`; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 1800; i++) { const v = 190 + Math.random() * 65; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); }
    // Stitching: dashed lines just inside the edges.
    g.strokeStyle = 'rgba(230,220,180,0.9)';
    g.lineWidth = 1.5;
    g.setLineDash([4, 3]);
    for (const d of [6, 11]) g.strokeRect(d, d, w - d * 2, h - d * 2);
    g.setLineDash([]);
    // Soil: dark smudges, heaviest low down.
    for (let i = 0; i < 40; i++) {
      const y = h * (0.4 + Math.random() * 0.6);
      const gr = g.createRadialGradient(Math.random() * w, y, 1, Math.random() * w, y, 10 + Math.random() * 26);
      gr.addColorStop(0, 'rgba(70,40,20,0.35)');
      gr.addColorStop(1, 'rgba(70,40,20,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
  });
  return apronTexCache;
}

// ---------------- The farmer ----------------
function buildFarmer() {
  const skin = mat('#b07e62', 0.62);
  const face = mat('#ffffff', 0.62, { map: faceTex() });
  const shirt = cloth('#e4d9bc');
  const shirtDark = cloth('#cbbf9c');
  const apron = mat('#6f6a3e', 0.95, { map: apronTex() });
  const apronDark = mat('#59552f', 0.95, { map: apronTex() });
  // With the canvas photo underneath, the photo brings its own olive, so the tint goes pale.
  underpaint(apronTex(), 'canvas', (c, img, w, h) => {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.drawImage(img, 0, 0, w, h);
    c.restore();
    apron.color.set('#f2eee0');
    apronDark.color.set('#c4c0ac');
  });
  const trousers = cloth('#3f7f78', 0.92);
  const patchMat = cloth('#2f6560');
  const boots = mat('#5a4636', 0.75);
  const sole = mat('#2a221c', 0.9);
  const hair = mat('#8f8a84', 0.85);
  const hatMat = cloth('#5f6a44');
  const band = mat('#3a2c22', 0.7);
  const brass = mat('#b08a48', 0.3, { metalness: 0.85 });
  const lens = mat('#3a4a48', 0.05, { metalness: 0.6 });
  const packetMat = mat('#ffffff', 0.8, { map: packetTex() });
  const leather = mat('#a87a4a', 0.75);
  const button = mat('#e8e0d0', 0.4);

  const root = new THREE.Group();
  const hips = joint(root, 0, 0.93, 0);

  // Legs: tapered thighs and shins in canvas jeans, a patch on one knee, solid work boots.
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = joint(hips, s * 0.095, 0, 0);
    taper(0.085, 0.065, 0.42, trousers, hip, 0.12);
    const knee = joint(hip, 0, -0.44, 0);
    taper(0.068, 0.058, 0.37, trousers, knee, 0.15, 0.3);
    if (s > 0) part(new THREE.SphereGeometry(0.06, 10, 8, 0, Math.PI * 2, 0, 1.1), patchMat, knee, 0, -0.01, 0.025).rotation.x = Math.PI / 2;
    // Turned-up cuff.
    part(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 14), patchMat, knee, 0, -0.34, 0);
    // Boot: ankle shaft, rounded toe, thick sole and a heel.
    part(new THREE.CylinderGeometry(0.062, 0.068, 0.12, 14), boots, knee, 0, -0.4, 0);
    const toe = part(new THREE.SphereGeometry(0.07, 14, 10), boots, knee, 0, -0.455, 0.09);
    toe.scale.set(0.95, 0.65, 1.5);
    part(new THREE.BoxGeometry(0.13, 0.03, 0.3), sole, knee, 0, -0.49, 0.06);
    legs.push({ hip, knee });
  }

  // Torso: a shirt with shoulders and a little middle-aged softness, tucked in at a leather belt.
  const torso = joint(hips, 0, 0.02, 0);
  const prof = [[0.0, -0.02], [0.17, -0.02], [0.18, 0.08], [0.175, 0.22], [0.185, 0.36], [0.2, 0.46], [0.19, 0.53], [0.13, 0.6], [0.06, 0.62], [0.0, 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = part(new THREE.LatheGeometry(prof, 24), shirt, torso);
  body.scale.set(1.1, 1, 0.74);
  // Open collar.
  for (const s of [-1, 1]) {
    const c = part(new THREE.BoxGeometry(0.09, 0.07, 0.012), shirtDark, torso, s * 0.05, 0.6, 0.08);
    c.rotation.set(-0.7, 0, s * 0.5);
  }
  part(new THREE.CircleGeometry(0.035, 12), skin, torso, 0, 0.585, 0.122).rotation.x = -0.25;
  // Apron bib, straps over the shoulders, and seed packets in the pockets.
  const bib = part(new THREE.CylinderGeometry(0.19, 0.2, 0.34, 18, 1, true, -0.85, 1.7), apron, torso, 0, 0.3, 0);
  bib.scale.set(1.04, 1, 0.8);
  for (const s of [-1, 1]) {
    const st = part(new THREE.BoxGeometry(0.035, 0.26, 0.012), apronDark, torso, s * 0.1, 0.52, 0.11);
    st.rotation.set(-0.3, 0, s * 0.18);
    const back = part(new THREE.BoxGeometry(0.035, 0.36, 0.012), apronDark, torso, s * 0.09, 0.38, -0.13);
    back.rotation.z = -s * 0.35;
  }
  part(new THREE.BoxGeometry(0.24, 0.11, 0.015), apronDark, torso, 0, 0.24, 0.152);
  [0, 1, 2].forEach((k) => {
    const p = part(packetUV(new THREE.BoxGeometry(0.055, 0.085, 0.004), k), packetMat, torso, -0.07 + k * 0.07, 0.305 + (k === 1 ? 0.01 : 0), 0.158);
    p.rotation.z = (k - 1) * 0.12;
  });
  // A pencil stub in the bib pocket.
  const pencil = part(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), mat('#d8a830', 0.6), torso, 0.1, 0.31, 0.156);
  pencil.rotation.z = -0.2;
  // Shirt buttons down the placket and a chest pocket peeking past the strap.
  for (let k = 0; k < 2; k++) part(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 8), button, torso, 0, 0.52 - k * 0.06, 0.128).rotation.x = Math.PI / 2;
  // Work gloves tucked into the apron tie at her hip.
  const glove = part(new THREE.BoxGeometry(0.07, 0.13, 0.02), leather, hips, 0.16, -0.08, 0.13);
  glove.rotation.set(0.1, -0.7, 0.15);
  const glove2 = part(new THREE.BoxGeometry(0.065, 0.12, 0.02), leather, hips, 0.175, -0.09, 0.11);
  glove2.rotation.set(0.2, -0.9, -0.1);
  // Secateurs in the skirt pocket: red handles poking out.
  for (const s2 of [-1, 1]) {
    const hdl = part(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), mat('#b8302a', 0.5), hips, -0.04 + s2 * 0.008, -0.07, 0.215);
    hdl.rotation.z = s2 * 0.12;
  }
  part(new THREE.TorusGeometry(0.172, 0.014, 6, 24), band, torso, 0, 0.0, 0).scale.set(1.1, 0.76, 1);
  torso.children[torso.children.length - 1].rotation.x = Math.PI / 2;
  part(new THREE.BoxGeometry(0.05, 0.04, 0.01), brass, torso, 0, 0.0, 0.142);
  // Apron skirt to the knee, tied at the waist.
  const skirt = part(new THREE.CylinderGeometry(0.205, 0.25, 0.44, 18, 2, true, -1.0, 2.0), apron, hips, 0, -0.21, 0.0);
  skirt.scale.set(1.04, 1, 0.82);
  part(new THREE.BoxGeometry(0.22, 0.12, 0.012), apronDark, hips, 0, -0.17, 0.205);
  for (const [x, k] of [[-0.075, 3], [0.06, 4]]) part(packetUV(new THREE.BoxGeometry(0.055, 0.08, 0.004), k), packetMat, hips, x, -0.105, 0.212).rotation.z = x * 2;
  // Hip pads under the jeans so the legs join smoothly.
  part(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), trousers, hips, 0, 0.0, 0).scale.set(1.05, 0.55, 0.78);

  // Arms: loose sleeves rolled to the elbow, sun-browned forearms, hands with a thumb.
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = joint(torso, s * 0.205, 0.5, 0);
    part(new THREE.SphereGeometry(0.064, 12, 10), shirt, sh, 0, -0.01, 0);
    taper(0.07, 0.06, 0.26, shirt, sh, 0.1);
    part(new THREE.TorusGeometry(0.062, 0.022, 6, 14), shirtDark, sh, 0, -0.26, 0).rotation.x = Math.PI / 2;
    const el = joint(sh, 0, -0.27, 0);
    taper(0.05, 0.036, 0.24, skin, el, 0.18, 0.2);
    const hand = part(new THREE.SphereGeometry(0.045, 12, 10), skin, el, 0, -0.29, 0.01);
    hand.scale.set(0.7, 1.15, 0.95);
    const thumb = part(new THREE.CapsuleGeometry(0.014, 0.04, 3, 6), skin, el, -s * 0.02, -0.275, 0.035);
    thumb.rotation.x = 0.6;
    // Four fingers, gently curled.
    for (let f = 0; f < 4; f++) {
      const fg = part(new THREE.CapsuleGeometry(0.0095, 0.035, 3, 6), skin, el, (f - 1.5) * 0.016 * s * -1 + s * 0.004, -0.335, 0.018);
      fg.rotation.x = 0.35 + f * 0.04;
    }
    sh.rotation.z = s * 0.1;
    arms.push({ sh, el });
  }

  // Head: a face painted on, a nose, ears, a strong jaw, grey hair in a short bob under the hat.
  const neck = joint(torso, 0, 0.6, 0.0);
  part(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 12), skin, neck, 0, 0.03, 0);
  const head = joint(neck, 0, 0.055, 0.01);
  const skull = part(new THREE.SphereGeometry(0.1, 32, 24), face, head, 0, 0.11, 0.0);
  skull.scale.set(0.9, 1.15, 0.98);
  const nose = part(new THREE.SphereGeometry(0.016, 10, 8), skin, head, 0, 0.1, 0.098);
  nose.scale.set(0.9, 1.3, 1.1);
  for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.022, 8, 6), skin, head, s * 0.092, 0.11, -0.005).scale.set(0.45, 1, 0.75);
  const hairBack = part(new THREE.SphereGeometry(0.108, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, head, 0, 0.12, -0.012);
  hairBack.scale.set(0.95, 1.12, 1);
  hairBack.rotation.x = -0.72;
  // Wisps of a grey bob escaping at the sides.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const w = part(new THREE.SphereGeometry(0.032, 8, 6), hair, head, s * (0.078 - k * 0.006), 0.1 - k * 0.012, -0.02 - k * 0.035); w.scale.set(0.5, 1.2, 0.8);
    }
  }

  // Hat: an olive bush hat with a brim that turns down a little, a pinched crown and goggles.
  const hat = joint(head, 0, 0.2, -0.005);
  hat.rotation.x = -0.1;
  const brimProf = [[0.1, 0.012], [0.2, 0.005], [0.245, -0.02], [0.25, -0.03], [0.24, -0.028], [0.195, -0.005], [0.1, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const brim = part(new THREE.LatheGeometry(brimProf, 32), hatMat, hat);
  brim.scale.set(1, 1, 0.92);
  const crownProf = [[0.0, 0.12], [0.05, 0.12], [0.085, 0.105], [0.105, 0.06], [0.112, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse();
  const crown = part(new THREE.LatheGeometry(crownProf, 22), hatMat, hat);
  crown.scale.set(1, 1, 0.92);
  part(new THREE.CylinderGeometry(0.113, 0.113, 0.03, 22, 1, true), band, hat, 0, 0.018, 0).scale.set(1, 1, 0.92);
  // Rings of stitching round the brim, and a sweat-darkened band.
  for (const r of [0.15, 0.2]) {
    const st = part(new THREE.TorusGeometry(r, 0.0022, 3, 40), mat('#4a5434', 0.9), hat, 0, 0.012 - (r - 0.15) * 0.15, 0);
    st.rotation.x = Math.PI / 2;
    st.scale.set(1, 0.92, 1);
  }
  // Goggles sitting on the front of the crown.
  for (const s of [-1, 1]) {
    const gg = part(new THREE.CylinderGeometry(0.03, 0.032, 0.035, 16), brass, hat, s * 0.04, 0.055, 0.1);
    gg.rotation.x = Math.PI / 2 - 0.25;
    const l = part(new THREE.CircleGeometry(0.024, 16), lens, hat, s * 0.04, 0.06, 0.118);
    l.rotation.x = -0.25;
  }
  part(new THREE.BoxGeometry(0.03, 0.012, 0.012), brass, hat, 0, 0.055, 0.105);

  // Dented watering can in her left hand.
  const can = joint(arms[0].el, 0, -0.32, 0.06);
  const canMat = mat('#9aa29a', 0.38, { metalness: 0.75 });
  photoMap(canMat, 'art/tex/galvanised.jpg', '#c8ccc8');
  const body2 = part(new THREE.CylinderGeometry(0.075, 0.085, 0.17, 18), canMat, can, 0, -0.1, 0);
  body2.scale.set(1, 1, 0.92);
  part(new THREE.TorusGeometry(0.08, 0.006, 4, 18), canMat, can, 0, -0.025, 0).rotation.x = Math.PI / 2;
  const spout = part(new THREE.CylinderGeometry(0.01, 0.018, 0.24, 8), canMat, can, 0, -0.08, 0.12);
  spout.rotation.x = 1.0;
  part(new THREE.CylinderGeometry(0.026, 0.016, 0.03, 10), canMat, can, 0, -0.015, 0.215).rotation.x = 1.0;
  part(new THREE.TorusGeometry(0.06, 0.009, 6, 14, Math.PI), canMat, can, 0, -0.02, 0).rotation.y = Math.PI / 2;

  return { root, hips, torso, head, neck, arms, legs, can };
}

// ---------------- The sculpted farmer ----------------
// The proper farmer: a smooth sculpted body, face and hands (tools/sculpt_farmer.mjs), with her
// hat, goggles, eyes, seed packets, gloves, secateurs and watering can added here. The bones
// carry the same names as the simple farmer's joints, so the same idle animation drives either.
function irisTex() {
  // Sphere UVs: u = 0.25, v = 0.5 looks forward (+z). Grey-green irises, a dark rim and a glint.
  return canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#c9a89a';
    g.fillRect(0, 0, w, h);
    const cx = w * 0.25, cy = h * 0.5;
    g.fillStyle = '#d6cbbd';
    g.beginPath(); g.ellipse(cx, cy, 30, 22, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, 12.5);
    gr.addColorStop(0, '#3a8a2a');
    gr.addColorStop(0.5, '#8ef06a');
    gr.addColorStop(0.85, '#4ab838');
    gr.addColorStop(1, '#1e4a18');
    g.fillStyle = gr;
    g.beginPath(); g.arc(cx, cy, 12.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0e0c0a';
    g.beginPath(); g.arc(cx, cy, 4.4, 0, Math.PI * 2); g.fill();
  });
}

function irisGlowTex() {
  return canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w * 0.25, h * 0.5, 2, w * 0.25, h * 0.5, 13);
    gr.addColorStop(0, 'rgba(40,120,30,1)');
    gr.addColorStop(0.45, 'rgba(110,255,80,1)');
    gr.addColorStop(1, 'rgba(30,90,20,1)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(w * 0.25, h * 0.5, 12.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#000';
    g.beginPath(); g.arc(w * 0.25, h * 0.5, 4.2, 0, Math.PI * 2); g.fill();
  });
}
let eyeGlowMat = null;

function buildSculptedFarmer(sc) {
  const bn = sc.bones;
  const root = new THREE.Group();
  root.add(sc.meshes.body);
  for (const m of Object.values(sc.meshes)) { m.castShadow = SCENERY.smallShadows; m.receiveShadow = true; }
  // Static extras ride on a group under each bone, so each bone's extras merge into a few meshes.
  const on = (bone) => { const g = new THREE.Group(); bone.add(g); return g; };
  const headG = on(bn.head), torsoG = on(bn.torso), hipsG = on(bn.hips), handG = on(bn.elR);

  // Eyes, set into the sculpted lids, looking a touch down at the beds.
  // Nell's eyes glow green: the iris lights itself, the white doesn't.
  const iris = irisTex();
  const eyeMat = mat('#ffffff', 0.12, { map: iris, emissive: '#ffffff', emissiveMap: irisGlowTex(), emissiveIntensity: 1 });
  eyeGlowMat = eyeMat;
  for (const s of [-1, 1]) {
    const e = part(new THREE.SphereGeometry(0.0118, 16, 12), eyeMat, headG, s * 0.031, 1.563 - 1.46, 0.072);
    e.rotation.set(0.12, -s * 0.06, 0);
  }

  const brass = mat('#b08a48', 0.3, { metalness: 0.85 });

  // Seed packets poking out of the bib pocket and the pouch, a pencil, gloves at her hip, secateurs.
  const packetMat = mat('#ffffff', 0.8, { map: packetTex() });
  const A = sc.anchors;
  (A.pouch || []).forEach(([x, y, z], k) => {
    const p = part(packetUV(new THREE.BoxGeometry(0.052, 0.075, 0.003), k + 3), packetMat, hipsG, x, y - 0.93, z - 0.004);
    p.rotation.set(-0.05, x * 2.2, x * 2);
  });
  const leather = mat('#a87a4a', 0.75);
  const glove = part(new THREE.BoxGeometry(0.065, 0.12, 0.018), leather, hipsG, 0.168, 1.0 - 0.93 - 0.06, 0.07);
  glove.rotation.set(0.1, -1.1, 0.15);
  const glove2 = part(new THREE.BoxGeometry(0.06, 0.11, 0.018), leather, hipsG, 0.178, 1.0 - 0.93 - 0.07, 0.05);
  glove2.rotation.set(0.2, -1.3, -0.12);
  for (const s2 of [-1, 1]) {
    const hdl = part(new THREE.CylinderGeometry(0.0065, 0.0065, 0.075, 6), mat('#b8302a', 0.5), hipsG, 0.03 + s2 * 0.008, 0.875 - 0.93, 0.15);
    hdl.rotation.z = s2 * 0.14;
  }
  part(new THREE.BoxGeometry(0.03, 0.022, 0.006), brass, hipsG, 0, 1.0 - 0.93, 0.122);

  // The dented watering can, its handle in her right hand.
  const can = joint(handG, -0.012, -0.355, 0.012);
  const canMat = mat('#9aa29a', 0.38, { metalness: 0.75 });
  photoMap(canMat, 'art/tex/galvanised.jpg', '#c8ccc8');
  const body2 = part(new THREE.CylinderGeometry(0.075, 0.085, 0.17, 20), canMat, can, 0, -0.12, 0);
  body2.scale.set(1, 1, 0.92);
  part(new THREE.TorusGeometry(0.08, 0.006, 4, 20), canMat, can, 0, -0.035, 0).rotation.x = Math.PI / 2;
  const spout = part(new THREE.CylinderGeometry(0.01, 0.018, 0.24, 8), canMat, can, 0, -0.1, 0.12);
  spout.rotation.x = 1.0;
  part(new THREE.CylinderGeometry(0.026, 0.016, 0.03, 10), canMat, can, 0, -0.035, 0.215).rotation.x = 1.0;
  part(new THREE.TorusGeometry(0.06, 0.009, 6, 14, Math.PI), canMat, can, 0, -0.035, 0).rotation.y = Math.PI / 2;

  return {
    root, hips: bn.hips, torso: bn.torso, head: bn.head, neck: bn.neck,
    arms: [{ sh: bn.shR, el: bn.elR }, { sh: bn.shL, el: bn.elL }],
    legs: [{ hip: bn.hipR, knee: bn.kneeR }, { hip: bn.hipL, knee: bn.kneeL }], can,
  };
}

// ---------------- The kelpie ----------------
function coatTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    // Short fur strokes.
    for (let i = 0; i < 2600; i++) {
      const v = 170 + Math.random() * 85;
      g.strokeStyle = `rgba(${v},${v * 0.92},${v * 0.85},0.7)`;
      const x = Math.random() * w;
      const y = Math.random() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 2, y + 3 + Math.random() * 3); g.stroke();
    }
  }, { repeat: [3, 2] });
}

// Swap a material's painted map for one of Will's photos when it has loaded (phones get the half-size one).
const photoLoader = new THREE.TextureLoader();
function photoMap(m, file, colour, repeat = [1, 1]) {
  const f = PHONE ? file.replace('art/tex/', 'art/tex/sm/') : file;
  photoLoader.load(imgSrc(f), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    m.map = t;
    m.color.set(colour);
    m.needsUpdate = true;
  });
}

function buildKelpie() {
  const fur = coatTex();
  const coat = mat('#9a4a26', 0.85, { map: fur });
  const tan = mat('#c4844e', 0.85, { map: fur });
  // Will's photo of a red kelpie's coat takes over once it loads.
  photoMap(coat, 'art/tex/kelpie-coat.jpg', '#ffffff', [2, 2]);
  photoMap(tan, 'art/tex/kelpie-coat.jpg', '#f4c89a', [2, 2]);
  const dark = mat('#1e1410', 0.35);
  const eye = mat('#6a3a14', 0.15);
  const pink = mat('#6a3a34', 0.6);
  const collar = mat('#2f5a7a', 0.6);

  const root = new THREE.Group();
  // Sitting upright: deep chest, narrow waist, haunches folded under.
  const body = joint(root, 0, 0.2, -0.02);
  body.rotation.x = 0.55;
  const torso = part(new THREE.CapsuleGeometry(0.1, 0.26, 8, 16), coat, body, 0, 0.18, 0);
  torso.scale.set(0.85, 1, 1.0);
  const chest = part(new THREE.SphereGeometry(0.115, 16, 12), coat, body, 0, 0.32, 0.015);
  chest.scale.set(0.74, 1.05, 1.05);
  part(new THREE.SphereGeometry(0.07, 12, 10), tan, body, 0, 0.33, 0.07).scale.set(0.8, 1.3, 0.62);
  // Haunches and hind feet.
  for (const s of [-1, 1]) {
    const haunch = part(new THREE.SphereGeometry(0.1, 14, 12), coat, root, s * 0.075, 0.11, -0.1);
    haunch.scale.set(0.6, 0.95, 1.25);
    const hock = part(new THREE.CapsuleGeometry(0.025, 0.12, 4, 8), coat, root, s * 0.085, 0.06, -0.06);
    hock.rotation.x = 1.1;
    const foot = part(new THREE.CapsuleGeometry(0.026, 0.07, 4, 8), tan, root, s * 0.085, 0.022, 0.03);
    foot.rotation.x = Math.PI / 2;
  }
  // Front legs: slim, straight, a little wrist and neat paws.
  for (const s of [-1, 1]) {
    const leg = joint(root, s * 0.055, 0.4, 0.12);
    taper(0.034, 0.024, 0.37, coat, leg, 0.1);
    const lower = joint(leg, 0, -0.26, 0);
    taper(0.026, 0.026, 0.1, tan, lower, 0);
    part(new THREE.SphereGeometry(0.03, 10, 8), tan, leg, 0, -0.385, 0.018).scale.set(1, 0.55, 1.45);
  }
  part(new THREE.TorusGeometry(0.058, 0.012, 6, 18), collar, root, 0, 0.5, 0.09).rotation.x = Math.PI / 2 - 0.5;
  part(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10), mat('#c0a050', 0.3, { metalness: 0.8 }), root, 0, 0.455, 0.15).rotation.x = Math.PI / 2;

  // Head: a wedge-shaped skull, long tapering muzzle, amber eyes and tall pricked ears.
  const neck = joint(root, 0, 0.5, 0.09);
  part(new THREE.CapsuleGeometry(0.05, 0.08, 4, 10), coat, neck, 0, 0.03, 0).rotation.x = 0.35;
  const head = joint(neck, 0, 0.09, 0.02);
  const skull = part(new THREE.SphereGeometry(0.07, 18, 14), coat, head, 0, 0.03, 0);
  skull.scale.set(0.95, 0.85, 1.1);
  const muzzleProf = [[0.0, -0.005], [0.02, 0.0], [0.026, 0.03], [0.036, 0.08], [0.046, 0.12], [0.0, 0.12]].map(([r, y]) => new THREE.Vector2(r, y));
  const muzzle = part(new THREE.LatheGeometry(muzzleProf, 14), tan, head, 0, -0.005, 0.195);
  muzzle.rotation.x = -Math.PI / 2 + 0.12;
  muzzle.scale.set(1, 1, 0.85);
  part(new THREE.SphereGeometry(0.014, 10, 8), dark, head, 0, -0.004, 0.198).scale.set(1.2, 0.85, 1);
  part(new THREE.BoxGeometry(0.035, 0.004, 0.07), pink, head, 0, -0.03, 0.14);
  for (const s of [-1, 1]) {
    // Tall pricked ears, cupped, with a lighter inside.
    const ear = joint(head, s * 0.042, 0.085, -0.01);
    ear.rotation.set(-0.1, s * 0.25, -s * 0.28);
    const outer = part(new THREE.ConeGeometry(0.038, 0.12, 10, 1, true, -1.8, 3.6), coat, ear, 0, 0.05, 0);
    outer.scale.set(1, 1, 0.45);
    outer.material = coat;
    const inner = part(new THREE.ConeGeometry(0.03, 0.1, 8, 1, true, Math.PI - 1.2, 2.4), tan, ear, 0, 0.045, 0.004);
    inner.scale.set(1, 1, 0.3);
    inner.material = new THREE.MeshStandardMaterial({ color: '#d8a07a', roughness: 0.8, side: THREE.DoubleSide });
    outer.material = new THREE.MeshStandardMaterial({ color: '#9a4a26', roughness: 0.85, map: fur, side: THREE.DoubleSide });
    // Eyes and a tan brow spot.
    part(new THREE.SphereGeometry(0.013, 10, 8), eye, head, s * 0.032, 0.035, 0.06);
    part(new THREE.SphereGeometry(0.006, 6, 4), dark, head, s * 0.033, 0.036, 0.071);
    part(new THREE.SphereGeometry(0.01, 8, 6), tan, head, s * 0.028, 0.058, 0.055).scale.set(1.3, 0.7, 0.6);
    // Cheeks.
    part(new THREE.SphereGeometry(0.03, 10, 8), tan, head, s * 0.028, -0.008, 0.08).scale.set(0.75, 0.75, 1.3);
  }
  // Tail: thick at the root, brushy, curving out behind along the ground.
  const tailRoot = joint(root, 0, 0.07, -0.2);
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, -0.04, -0.1), new THREE.Vector3(0.12, -0.055, -0.2), new THREE.Vector3(0.26, -0.05, -0.25)]);
  const tg = new THREE.TubeGeometry(tailCurve, 16, 0.032, 8);
  // Taper the tube towards the tip (and fatten the middle like a brush).
  const pos = tg.attributes.position;
  const v = new THREE.Vector3();
  const segs = 17;
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 9);
    const f = ring / (segs - 1);
    const c = tailCurve.getPointAt(Math.min(1, f));
    v.fromBufferAttribute(pos, i).sub(c);
    const k = (0.75 + Math.sin(f * Math.PI) * 0.45) * (1 - f * 0.55);
    v.multiplyScalar(k).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  tg.computeVertexNormals();
  part(tg, coat, tailRoot);
  return { root, head, neck, tailRoot };
}

// Nell's green eyes and the faint green veins at her neck and wrists, on the Meshy model. Found by
// where they are on her as she was made (1.68 m tall, arms out) and only on skin, so the scarf,
// shirt and apron never light up. Uses the same glow level as the sculpted farmer.
function nellGlow(root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material.roughness = 0.85;
    o.material.onBeforeCompile = (sh) => {
      sh.uniforms.uNell = glowLevel;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBind;
        uniform float uNell;
        float nHash(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
        float nNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          vec2 o = vec2(0.0, 1.0);
          return mix(mix(mix(nHash(i), nHash(i + o.yxx), f.x), mix(nHash(i + o.xyx), nHash(i + o.yyx), f.x), f.y),
            mix(mix(nHash(i + o.xxy), nHash(i + o.yxy), f.x), mix(nHash(i + o.xyy), nHash(i + o.yyy), f.x), f.y), f.z);
        }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 c = diffuseColor.rgb;
          float skin = smoothstep(0.1, 0.2, c.r) * smoothstep(1.35, 1.7, c.r / max(c.g, 0.01)) * (1.0 - smoothstep(2.7, 3.2, c.r / max(c.b, 0.01)));
          float neck = smoothstep(1.33, 1.37, vBind.y) * (1.0 - smoothstep(1.41, 1.45, vBind.y)) * (1.0 - smoothstep(0.06, 0.08, abs(vBind.x)));
          float arm = smoothstep(0.2, 0.24, abs(vBind.x)) * smoothstep(0.78, 0.84, vBind.y) * (1.0 - smoothstep(0.98, 1.04, vBind.y));
          float n = nNoise(vBind * vec3(70.0, 24.0, 70.0)) + 0.35 * nNoise(vBind * vec3(150.0, 60.0, 150.0));
          float vein = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.67));
          totalEmissiveRadiance += vec3(0.16, 0.95, 0.2) * uNell * skin * max(neck, arm) * (vein * 0.32 + 0.04);
        }`);
    };
    o.material.needsUpdate = true;
  });
}

export function createCharacters(scene, L) {
  // The simple farmer stands in straight away; the sculpted one replaces her once her file arrives
  // (and if it never does, the simple one simply stays).
  let farmer = buildFarmer();
  farmer.root.position.set(L.farmer.x, 0, L.farmer.z);
  farmer.root.rotation.y = L.farmer.ry;
  scene.add(farmer.root);
  // Anything the animation moves directly stays its own mesh; the rest is merged to save draw calls.
  const keepRefs = (rig) => Object.values(rig).flat().forEach((o) => { if (o && o.isMesh) o.userData.keep = true; });
  keepRefs(farmer);
  bakeShallow(farmer.root);
  // Best of all is a Meshy model (art/models/farmer.glb), if one has been added; it plays its own
  // animations. Otherwise the sculpted farmer.
  let mixer = null;
  let stand = null; // the easy stand for a model with no animations of its own
  loadMeshy('art/models/farmer.glb').then((g) => {
    if (!g) return false;
    g.root.position.copy(farmer.root.position);
    g.root.rotation.copy(farmer.root.rotation);
    scene.remove(farmer.root);
    scene.add(g.root);
    mixer = g.mixer;
    stand = g.stand;
    if (g.stand) nellGlow(g.root);
    farmer = null;
    return true;
  }).then((meshy) => (meshy ? null : loadSculpt('art/models/farmer.bin'))).then((sc) => {
    // The simple farmer (an older look) only shows if neither model could load.
    if (!sc || !farmer) { if (farmer) farmer.root.visible = true; return; }
    const f = buildSculptedFarmer(sc);
    f.root.position.copy(farmer.root.position);
    f.root.rotation.copy(farmer.root.rotation);
    bakeShallow(f.root);
    scene.remove(farmer.root);
    scene.add(f.root);
    farmer = f;
  }).catch((e) => { console.warn('Nell could not load', e); if (farmer) farmer.root.visible = true; });
  farmer.root.visible = false;
  contactShadow(scene, L.farmer.x, L.farmer.z, 0.45, 0.45, 0.6);

  const dog = buildKelpie();
  dog.root.position.set(L.dog.x, 0, L.dog.z);
  dog.root.rotation.y = L.dog.ry;
  scene.add(dog.root);
  keepRefs(dog);
  bakeShallow(dog.root);
  contactShadow(scene, L.dog.x, L.dog.z, 0.35, 0.4, 0.55);

  // Every so often the farmer tips the can over the nearest bed.
  let lastT = null;
  function update(t, { night }) {
    // Nell's glow: soft by day, bright by night.
    glowLevel.value = 0.3 + night * 1.5;
    if (eyeGlowMat) eyeGlowMat.emissiveIntensity = 0.5 + night * 1.5;
    if (mixer) { mixer.update(lastT === null ? 0 : Math.min(0.1, t - lastT)); }
    lastT = t;
    if (stand) stand(t);
    if (farmer) animateFarmer(t);
    animateDog(t, night);
  }
  function animateFarmer(t) {
    const breath = Math.sin(t * 1.6) * 0.01;
    farmer.torso.scale.set(1, 1 + breath, 1 + breath);
    // A slow look around, with a longer look at the crops.
    farmer.neck.rotation.y = Math.sin(t * 0.35) * 0.5;
    farmer.neck.rotation.x = 0.1 + Math.sin(t * 0.21) * 0.08;
    const cycle = (t % 14) / 14;
    const pour = cycle > 0.55 && cycle < 0.8 ? Math.sin(((cycle - 0.55) / 0.25) * Math.PI) : 0;
    farmer.arms[0].sh.rotation.x = -0.25 - pour * 0.9;
    farmer.arms[0].el.rotation.x = -0.5 + pour * 0.3;
    farmer.can.rotation.x = pour * 0.9;
    farmer.arms[1].sh.rotation.x = Math.sin(t * 0.8) * 0.05;
    farmer.arms[1].el.rotation.x = -0.15;
    farmer.torso.rotation.x = pour * 0.15;
    // Weight shifts from foot to foot.
    farmer.hips.rotation.z = Math.sin(t * 0.3) * 0.025;
  }
  function animateDog(t, night) {

    // The dog: ears up, head following something only she can see, tail sweeping the dirt.
    dog.neck.rotation.y = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 2.3) * 0.1;
    dog.head.rotation.x = -0.2 + Math.sin(t * 0.5) * 0.15 - night * 0.2;
    dog.head.rotation.z = Math.sin(t * 0.4) * 0.15;
    dog.tailRoot.rotation.y = Math.sin(t * 7) * 0.45;
  }

  return { update };
}
