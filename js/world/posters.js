// Advertising from before (and, worryingly, after) the end of the world: Will's wasteland ads,
// pasted up around the homestead as sun-bleached, dusty, torn paper posters.
// The posters change each real day, like a bill-poster came round in the night.
import * as THREE from 'three';

export const ADS = [
  { file: 'art/ads/southern-shade.jpg', name: 'Southern Shade Co.', line: 'Slip. Slop. Subscribe. Your first shadow is free.' },
  { file: 'art/ads/cockys-pies.jpg', name: 'Cocky’s Servo Pies', line: 'Guess the meat. Win the ute. Same ute since 1983.' },
  { file: 'art/ads/harbour-glimpses.jpg', name: 'Port Jackson Realty', line: 'Harbour glimpses. Two bedrooms. Shared periscope.' },
  { file: 'art/ads/mallee-flywire.jpg', name: 'Mallee Flywire', line: 'Now load-bearing.' },
  { file: 'art/ads/sunland-plaza.jpg', name: 'Sunland Plaza', line: 'See the Great Barrier Reef. Level 2, opposite the food court.' },
  { file: 'art/ads/long-paddock-mobile.jpg', name: 'Long Paddock Mobile', line: 'We now cover six states. One square metre in each.' },
  { file: 'art/ads/magpie-mutual.jpg', name: 'Magpie Mutual', line: 'Home loans. Miss a repayment? Look up.' },
  { file: 'art/ads/border-fry.jpg', name: 'Border Fry', line: 'Potato cakes or scallops. Same spud, different jurisdiction.' },
  { file: 'art/ads/nullarbor-bullet.jpg', name: 'The Nullarbor Bullet', line: 'Book now. Track to follow.' },
  { file: 'art/ads/barra-box.jpg', name: 'Barra-Box', line: 'Dingo-proof lid. We’re working on the handle.' },
];

// The single-file preview swaps in inlined copies of the pictures.
const src = (f) => (typeof window !== 'undefined' && window.__glowAssets && window.__glowAssets[f]) || f;

// A photo of old card stock (from Will's Intergram folder), multiplied over each poster so the
// stains, foxing and fold show through the print. Optional: posters still age without it.
let paperImg = null;
const paperReady = new Promise((resolve) => {
  if (typeof Image === 'undefined') return resolve(null);
  const im = new Image();
  im.onload = () => { paperImg = im; resolve(im); };
  im.onerror = () => resolve(null);
  im.src = src('art/tex/paper.jpg');
});

// Age a poster: fade it in the sun, dust the bottom red, scuff it, fold a corner and tear an edge.
function weather(img, seed) {
  let s = seed * 9301 + 49297;
  const R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const w = 512;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  // Ragged paper edge.
  g.beginPath();
  const edge = (x0, y0, x1, y1, n) => {
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      g.lineTo(x0 + (x1 - x0) * f + (R() - 0.5) * 4, y0 + (y1 - y0) * f + (R() - 0.5) * 4);
    }
  };
  g.moveTo(4, 4);
  edge(4, 4, w - 4, 4, 30);
  edge(w - 4, 4, w - 4, h - 4, 40);
  edge(w - 4, h - 4, 4, h - 4, 30);
  edge(4, h - 4, 4, 4, 40);
  g.closePath();
  g.save();
  g.clip();
  g.drawImage(img, 0, 0, w, h);
  if (paperImg) {
    g.globalCompositeOperation = 'multiply';
    // A different patch of the card for each poster.
    const sx = R() * 300, sy = R() * 200;
    g.drawImage(paperImg, sx, sy, 1024 - sx, 1024 - sy, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  // Sun-bleached: lift the blacks and push towards a warm paper colour.
  g.globalCompositeOperation = 'screen';
  g.fillStyle = 'rgba(120, 90, 60, 0.32)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(255, 228, 190, 0.85)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  // Red dust settles on the lower half.
  const dust = g.createLinearGradient(0, h * 0.4, 0, h);
  dust.addColorStop(0, 'rgba(170, 90, 50, 0)');
  dust.addColorStop(1, 'rgba(170, 90, 50, 0.45)');
  g.fillStyle = dust;
  g.fillRect(0, 0, w, h);
  // Water stains, scuffs and creases.
  for (let i = 0; i < 6; i++) {
    const x = R() * w;
    const y = R() * h;
    const r = 30 + R() * 90;
    const st = g.createRadialGradient(x, y, r * 0.6, x, y, r);
    st.addColorStop(0, 'rgba(120, 80, 40, 0.0)');
    st.addColorStop(0.85, 'rgba(110, 70, 35, 0.22)');
    st.addColorStop(1, 'rgba(110, 70, 35, 0)');
    g.fillStyle = st;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgba(255, 245, 225, 0.35)';
  for (let i = 0; i < 40; i++) {
    g.lineWidth = 0.5 + R() * 1.2;
    const x = R() * w;
    const y = R() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 20);
    g.stroke();
  }
  // Fold creases, the way a poster comes out of the bundle.
  g.strokeStyle = 'rgba(80, 50, 30, 0.25)';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, h / 2 + (R() - 0.5) * 6); g.lineTo(w, h / 2 + (R() - 0.5) * 6); g.stroke();
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2 + (R() - 0.5) * 6, h); g.stroke();
  // Fine grain.
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(255,240,220,0.12)' : 'rgba(60,30,15,0.12)';
    g.fillRect(R() * w, R() * h, 1.5, 1.5);
  }
  g.restore();
  // Tear away one corner with a jagged rip.
  const k = Math.floor(R() * 4);
  const cx = k === 1 || k === 2 ? w : 0;
  const cy = k >= 2 ? h : 0;
  const sx = cx ? -1 : 1;
  const sy = cy ? -1 : 1;
  const cut = 50 + R() * 90;
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + sx * cut * (1.2 + R() * 0.6), cy);
  for (let i = 1; i < 8; i++) {
    const f = i / 8;
    g.lineTo(cx + sx * cut * (1.3 - f * 1.3) + (R() - 0.5) * 16, cy + sy * cut * f * 1.4 + (R() - 0.5) * 16);
  }
  g.lineTo(cx, cy + sy * cut * 1.5);
  g.closePath();
  g.fill();
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createPosters(scene, L, heightAt) {
  const day = Math.floor(Date.now() / 86400000);
  const pick = (k) => ADS[(day + k) % ADS.length];
  const timber = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.95 });
  const ply = new THREE.MeshStandardMaterial({ color: '#7a6a54', roughness: 0.95 });

  // Each poster is a slightly bowed sheet of paper that waits for its picture to load.
  function paper(parent, w, h, x, y, z, rz, ad, seed) {
    const geo = new THREE.PlaneGeometry(w, h, 6, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * Math.PI) * 0.015);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: '#d8c8a8', roughness: 0.92, alphaTest: 0.5, transparent: false, side: THREE.FrontSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    m.receiveShadow = true;
    m.userData.keep = true;
    parent.add(m);
    const img = new Image();
    img.onload = async () => {
      await paperReady;
      mat.map = weather(img, seed);
      mat.color.set('#ffffff');
      mat.needsUpdate = true;
    };
    img.src = src(ad.file);
    return m;
  }

  // Two fresh posters pasted over the left of the old peaches billboard.
  const bb = new THREE.Group();
  bb.position.set(L.billboard.x, heightAt(L.billboard.x, L.billboard.z), L.billboard.z);
  bb.rotation.y = L.billboard.ry;
  scene.add(bb);
  paper(bb, 1.32, 1.98, -1.55, 3.42, -0.02, 0.025, pick(0), day);
  paper(bb, 1.32, 1.98, -0.12, 3.38, -0.015, -0.03, pick(1), day + 1);

  // A tall roadside hoarding facing the farm, on two posts with a strut, plywood backing.
  const hd = new THREE.Group();
  const hx = L.hoarding.x;
  const hz = L.hoarding.z;
  hd.position.set(hx, heightAt(hx, hz), hz);
  hd.rotation.y = L.hoarding.ry;
  scene.add(hd);
  for (const x of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 0.14), timber);
    post.position.set(x, 2.6, -0.12);
    post.castShadow = true;
    hd.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 0.06), ply);
  back.position.set(0, 3.25, -0.04);
  back.castShadow = true;
  back.receiveShadow = true;
  hd.add(back);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 0.22), timber);
  cap.position.set(0, 5.04, 0);
  hd.add(cap);
  paper(hd, 2.3, 3.3, 0, 3.25, 0.0, 0.01, pick(2), day + 2);
  // Scraps of an older poster still stuck at the edge.
  paper(hd, 0.5, 0.8, 1.0, 1.8, -0.005, 0.2, pick(3), day + 7);

  // A small one tacked to the tank stand, at head height, for anyone close enough to read it.
  if (L.tankPoster) {
    const tp = new THREE.Group();
    tp.position.set(L.tankPoster.x, L.tankPoster.y, L.tankPoster.z);
    tp.rotation.y = L.tankPoster.ry;
    scene.add(tp);
    paper(tp, 0.42, 0.63, 0, 0, 0, 0.04, pick(4), day + 4);
  }

  return { today: [pick(0), pick(1), pick(2)] };
}
