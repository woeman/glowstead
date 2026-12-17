// The Galah Roadhouse: an atomic-age chrome diner and servo out on the road, still open, somehow.
// Streamlined stainless body with rounded ends, a red racing stripe, a ribbon of windows with
// booths inside, tail fins on the parapet, a tall pylon sign with a neon galah and a starburst,
// and the old fuel canopy, its bowsers long gone, now a shady verandah with tables under it
// (Will, Dec 17). At night the neon hums pink and teal.
// The brand is our own; nothing here comes from any existing game.
import * as THREE from 'three';
import { canvasTex, contactShadow, bakeGroup } from './util.js';
import { heightAt } from './ground.js';
import { underpaint, dress } from './phototex.js';

// A wall that runs round a stadium-shaped footprint (two straights joined by half-circles),
// with u measured along the wall in metres so a painted band texture wraps round it cleanly.
function stadiumWall(len, r, h, segs = 20) {
  const pts = [];
  const half = len / 2;
  // Straight front (+z), right end, straight back, left end.
  const push = (x, z, nx, nz) => pts.push([x, z, nx, nz]);
  for (let i = 0; i <= 8; i++) push(-half + (i / 8) * len, r, 0, 1);
  for (let i = 1; i <= segs; i++) { const a = Math.PI / 2 - (i / segs) * Math.PI; push(half + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)); }
  for (let i = 1; i <= 8; i++) push(half - (i / 8) * len, -r, 0, -1);
  for (let i = 1; i <= segs; i++) { const a = -Math.PI / 2 - (i / segs) * Math.PI; push(-half + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)); }
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let u = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) u += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const [x, z, nx, nz] = pts[i];
    pos.push(x, 0, z, x, h, z);
    nor.push(nx, 0, nz, nx, 0, nz);
    uv.push(u, 0, u, 1);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return { geo: g, perimeter: u };
}

function stadiumShape(len, r) {
  const s = new THREE.Shape();
  const half = len / 2;
  s.moveTo(-half, -r);
  s.lineTo(half, -r);
  s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-half, r);
  s.absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}


// Forty-odd years of outback on stainless steel and enamel: panel seams with rows of rivets
// (rust weeping from each), dents, chipped paint on the red stripe showing grey primer, grime
// running down from the roof, and a galah's opinion here and there. Painted into the wall band's
// colour (bump false) and, in matching places, its bump map (bump true).
function weather(c, w, h, bump) {
  let q = 4242;
  const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  // Vertical panel seams every 128 px (half a metre), with rivets up the cream and the skirt.
  for (let x = 64; x < w; x += 128) {
    for (const [y0, y1] of [[0, 0.23], [0.7, 1.0]]) {
      c.fillStyle = bump ? '#404040' : 'rgba(60,50,40,0.35)';
      c.fillRect(x, y0 * h, 2, (y1 - y0) * h);
      for (let y = y0 * h + 6; y < y1 * h - 4; y += 9) {
        for (const dx of [-5, 6]) {
          if (bump) { c.fillStyle = '#d0d0d0'; c.beginPath(); c.ellipse(x + dx, y, 3.5, 1.2, 0, 0, Math.PI * 2); c.fill(); continue; }
          c.fillStyle = 'rgba(250,250,245,0.6)';
          c.beginPath(); c.ellipse(x + dx, y, 3.2, 1.1, 0, 0, Math.PI * 2); c.fill();
          if (r() < 0.35) {
            const run = c.createLinearGradient(0, y, 0, y + 14 + r() * 26);
            run.addColorStop(0, 'rgba(140,70,30,0.5)');
            run.addColorStop(1, 'rgba(140,70,30,0)');
            c.fillStyle = run;
            c.fillRect(x + dx - 2, y, 4, 40);
          }
        }
      }
    }
  }
  // A horizontal seam along the cream band.
  c.fillStyle = bump ? '#505050' : 'rgba(70,60,50,0.3)';
  c.fillRect(0, h * 0.115, w, 1.5);
  // Dents: a soft dark dish with a light lip, mostly low down where things get backed into.
  for (let i = 0; i < 18; i++) {
    const x = r() * w;
    const y = h * (r() < 0.7 ? 0.72 + r() * 0.26 : 0.02 + r() * 0.2);
    const rad = 5 + r() * 12;
    const g = c.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
    if (bump) { g.addColorStop(0, 'rgba(40,40,40,0.8)'); g.addColorStop(1, 'rgba(128,128,128,0)'); }
    else { g.addColorStop(0, 'rgba(40,30,20,0.18)'); g.addColorStop(0.7, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rad * 3, rad, 0, 0, Math.PI * 2); c.fill();
  }
  // Chips in the red stripe and the cream, down to grey primer and bare metal.
  for (let i = 0; i < 40; i++) {
    const stripe = r() < 0.75;
    const x = r() * w;
    const y = stripe ? h - (0.3 + r() * 0.07) * h : r() * h * 0.23;
    const cw = 3 + r() * 9;
    const ch = 0.8 + r() * 1.6;
    c.fillStyle = bump ? '#606060' : r() < 0.7 ? 'rgba(160,160,152,0.85)' : 'rgba(130,84,58,0.7)';
    c.beginPath(); c.ellipse(x, y, cw, ch, (r() - 0.5) * 0.3, 0, Math.PI * 2); c.fill();
  }
  if (bump) return;
  // Grime running down from the roof edge, heaviest at the seams.
  for (let i = 0; i < 70; i++) {
    const x = r() < 0.4 ? 64 + Math.floor(r() * 8) * 128 + (r() - 0.5) * 10 : r() * w;
    const len = h * (0.05 + r() * 0.2);
    const g = c.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, 'rgba(80,60,40,0.3)');
    g.addColorStop(1, 'rgba(80,60,40,0)');
    c.fillStyle = g;
    c.fillRect(x, 0, 2 + r() * 6, len);
  }
  // Sun-fade: the cream goes chalky towards the top.
  const sf = c.createLinearGradient(0, 0, 0, h * 0.23);
  sf.addColorStop(0, 'rgba(255,250,235,0.18)');
  sf.addColorStop(1, 'rgba(255,250,235,0)');
  c.fillStyle = sf;
  c.fillRect(0, 0, w, h * 0.23);
  // Galah droppings. They are loyal customers.
  for (let i = 0; i < 12; i++) {
    const x = r() * w;
    const y = h * (0.02 + r() * 0.15);
    c.fillStyle = 'rgba(240,238,228,0.75)';
    c.beginPath(); c.ellipse(x, y, 3 + r() * 4, 1 + r() * 1, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(x - 1, y, 2, 2 + r() * 4);
  }
  // A thicker skirt of red dirt where the wind piles it against the base.
  const dg = c.createLinearGradient(0, h, 0, h * 0.82);
  dg.addColorStop(0, 'rgba(160,80,40,0.55)');
  dg.addColorStop(1, 'rgba(160,80,40,0)');
  c.fillStyle = dg;
  c.fillRect(0, h * 0.82, w, h * 0.18);
}

// The window layout, shared between the painted band and its night-glow map.
const WIN = [];
let doorMat = null;
let fridgeMat = null;

export function createDiner(scene, T, at) {
  const g = new THREE.Group();
  g.position.set(at.x, heightAt(at.x, at.z), at.z);
  g.rotation.y = at.ry;
  scene.add(g);
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = g, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const LEN = 9;
  const RAD = 2.2;
  const H = 3.2;

  // ---- The wall band: fluted steel skirt, red stripe, windows with booths, chrome trim, cream top ----
  const wallTex = canvasTex(1024, 256, (c, w, h) => {
    // Height map of the band, bottom (row h) to top (row 0).
    const band = (y0, y1, fill) => { c.fillStyle = fill; c.fillRect(0, h - y1 * h, w, (y1 - y0) * h); };
    // Fluted stainless skirt.
    band(0, 0.3, '#b8bcbc');
    for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, h - 0.3 * h, 2, 0.3 * h); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 5, h - 0.3 * h, 2, 0.3 * h); }
    band(0.3, 0.37, '#c43a32');
    band(0.37, 0.39, '#e8ecec');
    // Window ribbon: one big pane per metre. Inside, red vinyl booths, chrome-edged tables,
    // a pendant lamp, and venetian blinds let down to different heights. A sticker here and
    // there, one cracked pane, and dust caught along the bottom of the glass.
    band(0.39, 0.74, '#1a2024');
    const gTop = h - 0.74 * h;
    const gH = 0.35 * h;
    const R = (() => { let q = 77; return () => ((q = (q * 16807) % 2147483647) / 2147483647); })();
    WIN.length = 0;
    for (let k = 0; k < 4; k++) {
      const x = k * 256;
      const blind = [0.18, 0.45, 0.1, 0.3][k];
      WIN.push({ x, blind });
      // Back wall of the diner: warm cream tiles with a chequered dado.
      c.fillStyle = '#3a3026';
      c.fillRect(x + 8, gTop, 240, gH);
      for (let q = 0; q < 240; q += 12) { c.fillStyle = (q / 12) % 2 ? '#2a2420' : '#4a4036'; c.fillRect(x + 8 + q, gTop + gH * 0.5, 12, 8); }
      // Two booths back to back, red vinyl with tuck lines and a chrome edge.
      for (const bx of [x + 22, x + 136]) {
        c.fillStyle = '#8a2a26';
        c.fillRect(bx, gTop + gH * 0.56, 98, gH * 0.44);
        c.fillStyle = 'rgba(0,0,0,0.25)';
        for (let t = 1; t < 5; t++) c.fillRect(bx + t * 19.6, gTop + gH * 0.58, 2, gH * 0.4);
        c.fillStyle = '#c8ccd0';
        c.fillRect(bx, gTop + gH * 0.55, 98, 3);
      }
      // A table between them: chrome rim, pale laminate top, sauce bottle.
      c.fillStyle = '#d8d0bc';
      c.fillRect(x + 104, gTop + gH * 0.72, 48, 6);
      c.fillStyle = '#b8bcc0';
      c.fillRect(x + 104, gTop + gH * 0.72 + 6, 48, 2);
      c.fillStyle = '#b02a20';
      c.fillRect(x + 118, gTop + gH * 0.64, 5, gH * 0.08);
      // Pendant lamp.
      c.fillStyle = '#222';
      c.fillRect(x + 127, gTop, 1, gH * 0.22);
      c.fillStyle = '#e8c070';
      c.beginPath(); c.arc(x + 128, gTop + gH * 0.24, 9, Math.PI, 0); c.fill();
      // Venetian blinds let down from the top.
      for (let y = 0; y < gH * blind; y += 4) { c.fillStyle = y % 8 ? '#d8ccb0' : '#b0a488'; c.fillRect(x + 8, gTop + y, 240, 3); }
      c.fillStyle = '#c8ccd0';
      c.fillRect(x + 8, gTop + gH * blind, 240, 2);
      // Chrome mullion.
      c.fillStyle = '#dfe3e3';
      c.fillRect(x, gTop, 8, gH);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(x + 6, gTop, 2, gH);
    }
    // Stickers: our own, sun-faded.
    const sticker = (x, y, wd, ht, bg, fg, text, size) => {
      c.fillStyle = bg; c.fillRect(x, y, wd, ht);
      c.fillStyle = fg; c.font = `bold ${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, x + wd / 2, y + ht / 2 + 1);
    };
    sticker(40, gTop + gH * 0.62, 56, 16, 'rgba(220, 200, 150, 0.9)', '#8a2a20', 'OPEN', 13);
    sticker(300, gTop + gH * 0.6, 70, 18, 'rgba(60, 120, 140, 0.85)', '#f0e8d0', 'COLD DRINKS', 9);
    sticker(860, gTop + gH * 0.62, 64, 18, 'rgba(230, 120, 140, 0.8)', '#fff', 'PIES HOT', 10);
    // A cracked pane.
    c.strokeStyle = 'rgba(230, 240, 245, 0.55)'; c.lineWidth = 1;
    const cx0 = 600;
    const cy0 = gTop + gH * 0.35;
    for (let k = 0; k < 7; k++) {
      c.beginPath(); c.moveTo(cx0, cy0);
      let px = cx0; let py = cy0; const a = (k / 7) * Math.PI * 2;
      for (let q = 0; q < 4; q++) { px += Math.cos(a + (R() - 0.5)) * (8 + R() * 14); py += Math.sin(a + (R() - 0.5)) * (6 + R() * 8); c.lineTo(px, py); }
      c.stroke();
    }
    // Red dust caught along the bottom of the glass.
    const dg = c.createLinearGradient(0, gTop + gH, 0, gTop + gH * 0.75);
    dg.addColorStop(0, 'rgba(180, 100, 60, 0.6)'); dg.addColorStop(1, 'rgba(180, 100, 60, 0)');
    c.fillStyle = dg; c.fillRect(0, gTop + gH * 0.75, w, gH * 0.25);
    // Sky reflection streak across the glass.
    const gr = c.createLinearGradient(0, h - 0.74 * h, 0, h - 0.39 * h);
    gr.addColorStop(0, 'rgba(200,220,230,0.35)'); gr.addColorStop(0.5, 'rgba(200,220,230,0.05)'); gr.addColorStop(1, 'rgba(200,220,230,0.15)');
    c.fillStyle = gr; c.fillRect(0, h - 0.74 * h, w, 0.35 * h);
    band(0.74, 0.77, '#e8ecec');
    band(0.77, 1.0, '#e6dcc4');
    // Three chrome speed lines in the cream.
    for (const y of [0.83, 0.88, 0.93]) band(y, y + 0.012, '#c8ccd0');
    // Dust and rust running down from the trims.
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(150,80,40,${Math.random() * 0.18})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 3 + Math.random() * 14); }
    c.fillStyle = 'rgba(170,90,50,0.35)';
    c.fillRect(0, h - 0.1 * h, w, 0.1 * h);
    weather(c, w, h, false);
  }, { repeat: [1, 1] });
  const wallBump = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, h);
    // The flutes on the skirt stand out in relief.
    for (let x = 0; x < w; x += 8) { c.fillStyle = '#b0b0b0'; c.fillRect(x, h - 0.3 * h, 4, 0.3 * h); c.fillStyle = '#505050'; c.fillRect(x + 5, h - 0.3 * h, 2, 0.3 * h); }
    weather(c, w, h, true);
  }, { srgb: false });
  wallBump.wrapS = THREE.RepeatWrapping;
  wallBump.repeat.set(1 / 4, 1);
  wallTex.wrapS = THREE.RepeatWrapping;
  const wallGlow = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    const gTop = h - 0.74 * h;
    const gH = 0.35 * h;
    // Warm light inside each pane, dimmer behind the blinds, bright at the pendant lamps.
    for (const { x, blind } of WIN) {
      c.fillStyle = '#3a2410';
      c.fillRect(x + 8, gTop, 240, gH);
      c.fillStyle = '#1a1008';
      c.fillRect(x + 8, gTop, 240, gH * blind);
      const lg = c.createRadialGradient(x + 128, gTop + gH * 0.26, 0, x + 128, gTop + gH * 0.26, 60);
      lg.addColorStop(0, '#ffd8a0'); lg.addColorStop(0.3, 'rgba(200, 140, 80, 0.5)'); lg.addColorStop(1, 'rgba(255, 200, 140, 0)');
      c.fillStyle = lg;
      c.fillRect(x + 8, gTop, 240, gH);
    }
  });
  wallGlow.wrapS = THREE.RepeatWrapping;
  const { geo: wallGeo, perimeter } = stadiumWall(LEN, RAD, H);
  wallTex.repeat.set(1 / 4, 1);
  wallGlow.repeat.set(1 / 4, 1);
  void perimeter;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, bumpMap: wallBump, bumpScale: 1.5, emissiveMap: wallGlow, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.32, metalness: 0.55 });
  add(wallGeo, wallMat, 0, 0.3, 0);

  // Plinth, roof slab with a chrome edge, and a raised sign parapet.
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dcdc', roughness: 0.18, metalness: 1.0 });
  const cream = new THREE.MeshStandardMaterial({ color: '#e6dcc4', roughness: 0.6 });
  const red = new THREE.MeshStandardMaterial({ color: '#c43a32', roughness: 0.45, metalness: 0.3 });
  const teal = new THREE.MeshStandardMaterial({ color: '#3a8a86', roughness: 0.45, metalness: 0.3 });
  const concrete = new THREE.MeshStandardMaterial({ map: T.concrete.map, color: '#b8ac9c', roughness: 0.95 });
  const plinth = add(new THREE.ExtrudeGeometry(stadiumShape(LEN + 0.3, RAD + 0.15), { depth: 0.3, bevelEnabled: false }), concrete);
  plinth.rotation.x = -Math.PI / 2;
  const roof = add(new THREE.ExtrudeGeometry(stadiumShape(LEN + 0.7, RAD + 0.45), { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), cream, 0, H + 0.3, 0);
  roof.rotation.x = -Math.PI / 2;
  const edge = add(new THREE.ExtrudeGeometry(stadiumShape(LEN + 0.82, RAD + 0.57), { depth: 0.08, bevelEnabled: false }), chrome, 0, H + 0.38, 0);
  edge.rotation.x = -Math.PI / 2;

  // The parapet sign along the front, with the name in neon.
  const signTex = canvasTex(1024, 192, (c, w, h) => {
    c.fillStyle = '#1e2a30';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d8dcdc';
    c.lineWidth = 8;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.font = 'italic 900 118px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ff7aa8';
    c.fillText('The Galah', w * 0.42, h * 0.5);
    c.font = '700 44px "Arial Narrow", Arial, sans-serif';
    c.fillStyle = '#7ae8e0';
    c.fillText('ROADHOUSE', w * 0.83, h * 0.38);
    c.font = '600 26px "Arial Narrow", Arial, sans-serif';
    c.fillText('EAT · FUEL · REST', w * 0.83, h * 0.66);
    // Sun-faded and dusty: chalky at the top, red dust along the bottom, scratches all over.
    const fg = c.createLinearGradient(0, 0, 0, h);
    fg.addColorStop(0, 'rgba(230,220,200,0.18)');
    fg.addColorStop(0.6, 'rgba(230,220,200,0)');
    fg.addColorStop(1, 'rgba(170,90,50,0.35)');
    c.fillStyle = fg;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      c.strokeStyle = `rgba(220,210,190,${Math.random() * 0.12})`;
      c.lineWidth = 1;
      const x = Math.random() * w;
      const y = Math.random() * h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 8); c.stroke();
    }
  });
  const signGlow = canvasTex(1024, 192, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.font = 'italic 900 118px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = '#ff4a8a';
    c.shadowBlur = 18;
    c.fillStyle = '#ff6aa0';
    c.fillText('The Galah', w * 0.42, h * 0.5);
    // The second 'a' in Galah blew its tube years ago. Nobody has the part.
    c.shadowBlur = 0;
    c.fillStyle = '#000';
    c.fillRect(w * 0.545, h * 0.28, w * 0.05, h * 0.5);
    c.shadowBlur = 18;
    c.font = '700 44px "Arial Narrow", Arial, sans-serif';
    c.shadowColor = '#3affe8';
    c.fillStyle = '#5afff0';
    c.fillText('ROADHOUSE', w * 0.83, h * 0.38);
    c.font = '600 26px "Arial Narrow", Arial, sans-serif';
    c.fillText('EAT · FUEL · REST', w * 0.83, h * 0.66);
  });
  const neonSign = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signGlow, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 });
  add(new THREE.BoxGeometry(LEN * 0.9, 1.05, 0.14), teal, 0, H + 1.15, RAD + 0.2);
  add(new THREE.PlaneGeometry(LEN * 0.86, 0.95), neonSign, 0, H + 1.15, RAD + 0.28, g, false);

  // Swept tail fins at each end of the roof, red with a chrome leading edge.
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.9, 0);
  finShape.quadraticCurveTo(1.2, 0.6, 0.35, 2.3);
  finShape.lineTo(0.05, 2.3);
  finShape.quadraticCurveTo(0.25, 1.0, 0, 0);
  for (const s of [-1, 1]) {
    const fin = add(new THREE.ExtrudeGeometry(finShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), red, s * (LEN / 2 + 0.6), H + 0.5, -0.06);
    fin.rotation.y = s > 0 ? Math.PI : 0;
    fin.scale.set(1, 1, 1);
    const tip = add(new THREE.SphereGeometry(0.1, 10, 8), chrome, s * (LEN / 2 + 0.6 - 0.2 * s), H + 2.8, 0);
    void tip;
  }

  // Front door: a chrome-framed porthole door under a little rounded hood.
  add(new THREE.BoxGeometry(1.2, 2.3, 0.1), chrome, 1.2, 1.45, RAD + 0.02);
  // The door itself: a glass door in a chrome frame, the diner glimpsed inside, a push bar,
  // a hand-lettered hours card and a little bell.
  const doorTex = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#c8ccd0'; c.fillRect(0, 0, w, h);
    const gl = c.createLinearGradient(0, 14, 30, h - 30);
    gl.addColorStop(0, '#6a7a86'); gl.addColorStop(0.35, '#2a2a28'); gl.addColorStop(1, '#3a2c22');
    c.fillStyle = gl; c.fillRect(12, 14, w - 24, h - 44);
    // Counter and stools inside.
    c.fillStyle = '#8a2a26'; c.fillRect(12, 150, w - 24, 26);
    c.fillStyle = '#d8d0bc'; c.fillRect(12, 146, w - 24, 5);
    c.fillStyle = '#c8ccd0'; for (const x of [30, 64, 98]) c.fillRect(x - 1, 176, 3, 30);
    // Push bar.
    c.fillStyle = '#eef0f0'; c.fillRect(14, 128, w - 28, 7);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(14, 135, w - 28, 2);
    // Hours card, slightly crooked.
    c.save(); c.translate(64, 70); c.rotate(-0.06);
    c.fillStyle = '#efe6cc'; c.fillRect(-30, -20, 60, 40);
    c.fillStyle = '#8a2a20'; c.font = 'bold 11px Arial, sans-serif'; c.textAlign = 'center';
    c.fillText('OPEN', 0, -6); c.font = '8px Arial, sans-serif'; c.fillStyle = '#333';
    c.fillText('ALL HOURS', 0, 6); c.fillText('ALL DAYS', 0, 15);
    c.restore();
    // Glint and dust.
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(20, 120); c.lineTo(100, 20); c.stroke();
    const dg = c.createLinearGradient(0, h - 30, 0, h - 90);
    dg.addColorStop(0, 'rgba(180,100,60,0.6)'); dg.addColorStop(1, 'rgba(180,100,60,0)');
    c.fillStyle = dg; c.fillRect(12, h - 90, w - 24, 60);
    c.fillStyle = '#b8bcbc'; c.fillRect(0, h - 30, w, 30);
    c.fillStyle = 'rgba(170,90,50,0.5)'; c.fillRect(0, h - 12, w, 12);
  });
  const doorGlow = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a2410'; c.fillRect(12, 14, w - 24, h - 44);
  });
  doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.2, metalness: 0.2, emissiveMap: doorGlow, emissive: '#ffb070', emissiveIntensity: 0 });
  add(new THREE.BoxGeometry(1.0, 2.1, 0.1), doorMat, 1.2, 1.45, RAD + 0.05);
  const hood = add(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 20, 1, false, -Math.PI / 2, Math.PI), red, 1.2, 2.75, RAD + 0.05);
  hood.rotation.z = Math.PI / 2;
  hood.scale.set(0.3, 1, 0.6);
  // Steps.
  add(new THREE.BoxGeometry(1.6, 0.15, 0.5), concrete, 1.2, 0.08, RAD + 0.45);
  // A cracked concrete apron along the front, half buried in red sand at the edges.
  const apron = add(new THREE.BoxGeometry(LEN + 4.4, 0.06, 3.2), concrete, 0, 0.02, RAD + 1.6, g, false);
  apron.receiveShadow = true;

  // ---- The pylon sign: a tall mast, a galah-pink boomerang board, a starburst on top ----
  const pylon = new THREE.Group();
  pylon.position.set(-LEN / 2 - 2.6, 0, RAD + 2.2);
  g.add(pylon);
  add(new THREE.CylinderGeometry(0.16, 0.2, 9, 10), chrome, 0, 4.5, 0, pylon);
  add(new THREE.BoxGeometry(0.9, 0.5, 0.9), concrete, 0, 0.25, 0, pylon);
  const boardTex = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#e6dcc4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c43a32';
    c.fillRect(0, h * 0.62, w, h * 0.38);
    // A galah, side on, in neon outline.
    c.lineWidth = 9;
    c.strokeStyle = '#ff6aa0';
    c.beginPath(); c.ellipse(w * 0.3, h * 0.33, 70, 48, -0.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(w * 0.44, h * 0.18, 30, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#d8dcdc';
    c.beginPath(); c.moveTo(w * 0.16, h * 0.38); c.lineTo(w * 0.04, h * 0.5); c.stroke();
    c.strokeStyle = '#ffd890';
    c.beginPath(); c.moveTo(w * 0.49, h * 0.18); c.lineTo(w * 0.53, h * 0.21); c.stroke();
    c.font = '900 58px "Arial Narrow", Arial, sans-serif';
    c.fillStyle = '#1e2a30';
    c.textAlign = 'left';
    c.fillText('GALAH', w * 0.55, h * 0.36, w * 0.36);
    c.font = '700 40px "Arial Narrow", Arial, sans-serif';
    c.fillStyle = '#e6dcc4';
    c.textAlign = 'center';
    c.fillText('OPEN 24 HRS', w / 2, h * 0.76);
    c.font = '600 24px "Arial Narrow", Arial, sans-serif';
    c.fillText('SINCE THE END OF THE WORLD', w / 2, h * 0.9);
  });
  const boardGlow = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.lineWidth = 12;
    c.shadowBlur = 16;
    c.shadowColor = '#ff4a8a';
    c.strokeStyle = '#ff6aa0';
    c.beginPath(); c.ellipse(w * 0.3, h * 0.33, 70, 48, -0.2, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(w * 0.44, h * 0.18, 30, 0, Math.PI * 2); c.stroke();
    c.font = '700 40px "Arial Narrow", Arial, sans-serif';
    c.textAlign = 'center';
    c.shadowColor = '#3affe8';
    c.fillStyle = '#5afff0';
    c.fillText('OPEN 24 HRS', w / 2, h * 0.76);
  });
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, emissiveMap: boardGlow, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.5 });
  // A boomerang-ish board: a rounded panel, slightly kinked.
  const bShape = new THREE.Shape();
  bShape.moveTo(-1.8, -1.0);
  bShape.quadraticCurveTo(0, -1.35, 1.9, -0.9);
  bShape.quadraticCurveTo(2.2, 0.1, 1.7, 1.05);
  bShape.quadraticCurveTo(0, 1.3, -1.9, 0.95);
  bShape.quadraticCurveTo(-2.15, 0, -1.8, -1.0);
  const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  // Map the face UVs to the board.
  const uvA = bGeo.attributes.uv;
  const pA = bGeo.attributes.position;
  for (let i = 0; i < uvA.count; i++) uvA.setXY(i, (pA.getX(i) + 2.2) / 4.4, (pA.getY(i) + 1.35) / 2.7);
  const board = add(bGeo, [boardMat, red], 0, 7.2, 0.1, pylon);
  void board;
  // Chrome orbit rings and a starburst on top.
  const ring = add(new THREE.TorusGeometry(0.7, 0.04, 6, 32), chrome, 0, 9.2, 0, pylon);
  ring.rotation.x = 1.1;
  const ring2 = add(new THREE.TorusGeometry(0.7, 0.04, 6, 32), chrome, 0, 9.2, 0, pylon);
  ring2.rotation.set(1.1, 1.2, 0);
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#ffb347', emissiveIntensity: 0.4, roughness: 0.3, metalness: 0.4 });
  for (let k = 0; k < 8; k++) {
    const spike = add(new THREE.ConeGeometry(0.06, 0.9, 6), starMat, 0, 9.2, 0, pylon);
    spike.rotation.z = (k / 8) * Math.PI * 2;
    spike.position.x = Math.sin(-spike.rotation.z) * 0.45;
    spike.position.y = 9.2 + Math.cos(spike.rotation.z) * 0.45;
  }
  add(new THREE.SphereGeometry(0.2, 12, 10), starMat, 0, 9.2, 0, pylon);
  // A changeable letter board under it, with today's specials.
  const specials = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#f2ecd8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1e2a30';
    c.lineWidth = 6;
    c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#1e2a30';
    c.font = '700 34px "Arial Narrow", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('MYSTERY PIE $4', w / 2, 52);
    c.fillText('NOW 30% LESS MYSTERY', w / 2, 98);
    c.font = '600 22px "Arial Narrow", Arial, sans-serif';
    c.fillText('NO SHOES NO SHIRT NO WORRIES', w / 2, 138);
  });
  add(new THREE.BoxGeometry(2.7, 0.9, 0.1), chrome, 0, 5.0, 0.05, pylon);
  add(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshStandardMaterial({ map: specials, roughness: 0.7 }), 0, 5.0, 0.11, pylon, false);

  // ---- The old fuel canopy, now the outdoor seating (Will, Dec 17) ----
  // The bowsers are gone. The roof stays, on four proper columns at its corners standing on a
  // concrete slab, with the tables and stools in its shade.
  const can = new THREE.Group();
  can.position.set(LEN / 2 + 3.8, 0, RAD + 1.4);
  g.add(can);
  add(new THREE.BoxGeometry(4.6, 0.32, 3.0), cream, 0, 3.8, 0, can);
  add(new THREE.BoxGeometry(4.66, 0.12, 3.06), red, 0, 3.6, 0, can);
  // A soffit under the roof, and a beam along each long side from column to column.
  add(new THREE.BoxGeometry(4.5, 0.04, 2.9), cream, 0, 3.52, 0, can, false);
  for (const z of [-1.15, 1.15]) add(new THREE.BoxGeometry(4.3, 0.18, 0.2), cream, 0, 3.45, z, can);
  for (const x of [-1.95, 1.95]) {
    for (const z of [-1.15, 1.15]) {
      // A square column: cream, a red kick at the foot, chrome bands, a footing under it.
      add(new THREE.BoxGeometry(0.24, 3.4, 0.24), cream, x, 1.75, z, can);
      add(new THREE.BoxGeometry(0.27, 0.45, 0.27), red, x, 0.3, z, can);
      for (const y of [0.55, 3.25]) add(new THREE.BoxGeometry(0.28, 0.05, 0.28), chrome, x, y, z, can, false);
      add(new THREE.BoxGeometry(0.4, 0.1, 0.4), concrete, x, 0.05, z, can, false);
    }
  }
  // The slab, joining the front apron.
  const slab = add(new THREE.BoxGeometry(4.9, 0.06, 3.3), concrete, 0, 0.02, 0, can, false);
  slab.receiveShadow = true;
  // Two tin tables with chrome stools, and the esky by a column.
  for (const tx of [-0.95, 0.95]) {
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), chrome, tx, 0.38, 0, can);
    add(new THREE.CylinderGeometry(0.25, 0.3, 0.04, 12), chrome, tx, 0.02, 0, can, false);
    add(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 16), chrome, tx, 0.76, 0, can);
    for (const a of [0.5, 2.6, 4.7]) {
      const sx = tx + Math.cos(a) * 0.78;
      const sz = Math.sin(a) * 0.78;
      add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), red, sx, 0.5, sz, can);
      add(new THREE.CylinderGeometry(0.03, 0.05, 0.48, 6), chrome, sx, 0.24, sz, can);
    }
  }
  add(new THREE.BoxGeometry(0.7, 0.4, 0.45), new THREE.MeshStandardMaterial({ color: '#2a6ab0', roughness: 0.6 }), 1.6, 0.25, -0.75, can);
  add(new THREE.BoxGeometry(0.74, 0.08, 0.49), new THREE.MeshStandardMaterial({ color: '#e8e4d8', roughness: 0.7 }), 1.6, 0.49, -0.75, can);

  // On the roof: an evaporative cooler (the outback's answer to everything), a TV aerial
  // that hasn't picked anything up in decades, and a vent pipe.
  const galv = new THREE.MeshStandardMaterial({ color: '#a8aca8', roughness: 0.55, metalness: 0.7, map: T.steelRough });
  const coolerTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#b8b8b0';
    c.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 10; y += 7) { c.fillStyle = '#6a6a64'; c.fillRect(12, y, w - 24, 3); }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(150,80,40,${Math.random() * 0.3})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 4 + Math.random() * 12); }
  });
  const coolerMat = new THREE.MeshStandardMaterial({ map: coolerTex, roughness: 0.6, metalness: 0.5 });
  add(new THREE.BoxGeometry(1.1, 0.8, 1.1), coolerMat, -2.2, H + 0.95, -0.6);
  add(new THREE.BoxGeometry(1.2, 0.08, 1.2), galv, -2.2, H + 1.39, -0.6);
  add(new THREE.BoxGeometry(0.4, 0.5, 0.4), galv, -2.2, H + 0.5, -0.6);
  add(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), galv, 2.8, H + 1.6, -1.0, g, false);
  for (const [y, l] of [[H + 2.3, 1.4], [H + 2.05, 1.1], [H + 1.8, 0.8]]) {
    const el = add(new THREE.CylinderGeometry(0.012, 0.012, l, 4), galv, 2.8, y, -1.0, g, false);
    el.rotation.z = Math.PI / 2;
    el.rotation.y = 0.3;
  }
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 8), galv, 0.6, H + 0.75, -1.2, g, false);
  add(new THREE.ConeGeometry(0.14, 0.14, 8), galv, 0.6, H + 1.2, -1.2, g, false);

  // By the door: a glass-fronted drinks fridge humming against the wall, glowing at night,
  // a stack of milk crates and a chalk A-frame board.
  const fridgeTex = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#c43a32';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2ecd8';
    c.font = 'bold 20px "Arial Narrow", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('ICE COLD', w / 2, 26);
    c.fillStyle = '#20343a';
    c.fillRect(12, 40, w - 24, h - 70);
    const cols = ['#e8c040', '#d04040', '#4a8ac0', '#60b060', '#e88040'];
    for (let y = 56; y < h - 40; y += 36) {
      c.fillStyle = '#9aa4a8';
      c.fillRect(14, y + 24, w - 28, 3);
      for (let x = 20; x < w - 24; x += 13) { c.fillStyle = cols[Math.floor(Math.random() * cols.length)]; c.fillRect(x, y, 9, 24); }
    }
    c.fillStyle = 'rgba(220,240,250,0.18)';
    c.fillRect(12, 40, 30, h - 70);
    c.fillStyle = '#f2ecd8';
    c.font = 'bold 14px "Arial Narrow", Arial, sans-serif';
    c.fillText('MOSTLY COLD', w / 2, h - 12);
  });
  const fridgeGlow = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a7a80';
    c.fillRect(12, 40, w - 24, h - 70);
  });
  fridgeMat = new THREE.MeshStandardMaterial({ map: fridgeTex, emissiveMap: fridgeGlow, emissive: '#ffffff', emissiveIntensity: 0.05, roughness: 0.4, metalness: 0.2 });
  const fr = add(new THREE.BoxGeometry(0.7, 1.75, 0.6), red, 2.55, 0.88, RAD + 0.4);
  void fr;
  add(new THREE.PlaneGeometry(0.66, 1.7), fridgeMat, 2.55, 0.88, RAD + 0.705, g, false);
  const crateMat = new THREE.MeshStandardMaterial({ color: '#2a6aa8', roughness: 0.7 });
  for (const [x, y, z, ry] of [[3.4, 0.17, RAD + 0.45, 0.1], [3.4, 0.51, RAD + 0.45, -0.05], [3.95, 0.17, RAD + 0.6, 0.4]]) {
    const cr = add(new THREE.BoxGeometry(0.42, 0.32, 0.42), crateMat, x, y, z);
    cr.rotation.y = ry;
  }
  const chalk = canvasTex(128, 192, (c, w, h) => {
    c.fillStyle = '#7a5a3a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#20282a';
    c.fillRect(8, 8, w - 16, h - 16);
    c.fillStyle = 'rgba(240,240,230,0.85)';
    c.textAlign = 'center';
    c.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
    c.fillText('TODAY', w / 2, 34);
    c.font = '14px Georgia, serif';
    c.fillText('Pie', w / 2, 60);
    c.font = 'bold 16px "Arial Narrow", Arial, sans-serif';
    c.fillText('TOMORROW', w / 2, 96);
    c.font = '14px Georgia, serif';
    c.fillText('Also pie', w / 2, 122);
    c.font = 'italic 11px Georgia, serif';
    c.fillText('(probably)', w / 2, 146);
    c.fillStyle = 'rgba(240,240,230,0.15)';
    for (let i = 0; i < 30; i++) c.fillRect(10 + Math.random() * (w - 20), 10 + Math.random() * (h - 20), 6 + Math.random() * 18, 2);
  });
  const chalkMat = new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.9 });
  const af = new THREE.Group();
  af.position.set(0.0, 0, RAD + 1.3);
  af.rotation.y = 0.35;
  g.add(af);
  for (const s of [-1, 1]) {
    const pnl = add(new THREE.BoxGeometry(0.55, 0.85, 0.03), chalkMat, 0, 0.42, s * 0.14, af);
    pnl.rotation.x = s * 0.3;
    if (s < 0) pnl.rotation.y = Math.PI;
  }

  contactShadow(g, 0, 0.3, LEN / 2 + 3, RAD + 2.5, 0.5);
  contactShadow(g, LEN / 2 + 3.8, RAD + 1.4, 2.6, 1.8, 0.4);

  // Neon light spilling onto the forecourt at night.
  const glow = new THREE.PointLight('#ff6aa0', 0, 16, 1.8);
  glow.position.set(0, H + 1.2, RAD + 2);
  g.add(glow);

  bakeGroup(g);

  // Once the photos arrive: brushed stainless worked into the fluted skirt, and old chipped enamel
  // into the cream band, over the painted layout. One texel here is 4 mm across but 12.5 mm high,
  // so each photo is drawn squashed to a third of its height to come out the right shape.
  // The booths through the windows pick up the real tuck-and-roll vinyl, and the chrome its polish.
  underpaint(wallTex, 'vinyl', (c, img, w, h) => {
    const gTop = h * 0.26, gH = h * 0.35;
    c.save();
    c.beginPath();
    for (let k = 0; k < 4; k++) for (const bx of [22, 136]) c.rect(k * 256 + bx, gTop + gH * 0.56, 98, gH * 0.44);
    c.clip();
    c.globalCompositeOperation = 'multiply';
    for (let k = 0; k < 8; k++) c.drawImage(img, k * 128, gTop + gH * 0.5, 128, gH * 0.5);
    c.restore();
  });
  dress(chrome, 'chrome', { tint: '#e8ecec', roughness: 0.15 });
  underpaint(wallTex, 'stainless', (c, img, w, h) => {
    c.save();
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = 0.75;
    for (let x = 0; x < w; x += 300) for (let y = h * 0.7; y < h; y += 100) c.drawImage(img, x, y, 300, 100);
    c.restore();
  });
  underpaint(wallTex, 'enamel', (c, img, w, h) => {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h * 0.23);
    c.rect(0, h * 0.63, w, h * 0.07);
    c.clip();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.85;
    for (let x = 0; x < w; x += 256) for (let y = 0; y < h; y += 80) c.drawImage(img, x, y, 256, 80);
    c.restore();
  });

  function update(t, { night, dust = 0 }) {
    const n = Math.max(0, night - 0.2);
    // A neon hum with the odd stutter, the way old tubes go.
    const stutter = Math.sin(t * 13.1) > 0.985 || Math.sin(t * 0.7 + 1.3) > 0.995 ? 0.35 : 1;
    neonSign.emissiveIntensity = 0.25 + n * 2.4 * stutter + dust * 0.4;
    boardMat.emissiveIntensity = 0.3 + n * 2.2 + dust * 0.4;
    starMat.emissiveIntensity = 0.4 + n * 2.5;
    wallMat.emissiveIntensity = n * 1.1;
    doorMat.emissiveIntensity = n * 0.9;
    fridgeMat.emissiveIntensity = 0.05 + n * 0.9;
    glow.intensity = n * 6;
  }

  return { group: g, update };
}
