// Every texture in the game, painted in code. Most come as a colour map plus a matching
// greyscale bump map, so surfaces catch the light like the real material.
import { rng, canvasTex, speckle, fbm } from './util.js';

// Paint a colour canvas and a height canvas together from one recipe.
function pair(w, h, paint, opts = {}) {
  let heightCanvas = null;
  const map = canvasTex(w, h, (g) => {
    const hc = document.createElement('canvas');
    hc.width = w;
    hc.height = h;
    const hg = hc.getContext('2d');
    hg.fillStyle = '#808080';
    hg.fillRect(0, 0, w, h);
    paint(g, hg, w, h);
    heightCanvas = hc;
  }, opts);
  const bump = canvasTex(w, h, (g) => g.drawImage(heightCanvas, 0, 0), { ...opts, srgb: false });
  return { map, bump };
}

function grain(g, w, h, R, colours, lines, alpha) {
  for (let i = 0; i < lines; i++) {
    g.strokeStyle = colours[Math.floor(R() * colours.length)];
    g.globalAlpha = alpha * (0.4 + R() * 0.6);
    g.lineWidth = 0.5 + R() * 1.6;
    const y = R() * h;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + (R() - 0.5) * 8, w * 0.7, y + (R() - 0.5) * 8, w, y + (R() - 0.5) * 6);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function rustStreaks(g, w, h, R, n, colour = '140,66,30', maxA = 0.8) {
  g.save();
  g.filter = 'blur(2px)';
  for (let i = 0; i < n; i++) {
    const x = R() * w;
    const y = R() * h * 0.7;
    const len = 20 + R() * h * 0.5;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, `rgba(${colour},${maxA * (0.5 + R() * 0.5)})`);
    gr.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + R() * 10, len);
  }
  g.restore();
}

export function makeTextures(maxAniso = 8) {
  const R = rng(4242);
  const T = {};

  // Red dirt detail: neutral, so the ground's own colours show through. Pebbles in the bump.
  T.dirt = pair(1024, 1024, (g, hg, w, h) => {
    g.fillStyle = '#d6cbbd';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        const n = fbm(x / 90, y / 90, 4);
        const c = Math.round(205 + n * 40);
        g.fillStyle = `rgb(${c},${c - 6},${c - 14})`;
        g.fillRect(x, y, 8, 8);
      }
    }
    speckle(g, w, h, R, 9000, ['#efe6da', '#b8aa98', '#c8bcae', '#a89886'], [0.6, 2.5], 0.5);
    // Pebbles: a lit top in colour, a raised bump in height.
    for (let i = 0; i < 900; i++) {
      const x = R() * w;
      const y = R() * h;
      const r = 1.5 + R() * R() * 7;
      const shade = 120 + R() * 100;
      g.fillStyle = `rgba(${shade},${shade * 0.86},${shade * 0.74},0.9)`;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.75, R() * 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(40,25,15,0.35)';
      g.beginPath();
      g.ellipse(x + r * 0.3, y + r * 0.35, r, r * 0.6, 0, 0, Math.PI * 2);
      g.fill();
      const hgr = hg.createRadialGradient(x, y, 0, x, y, r);
      hgr.addColorStop(0, '#e8e8e8');
      hgr.addColorStop(1, '#808080');
      hg.fillStyle = hgr;
      hg.beginPath();
      hg.arc(x, y, r, 0, Math.PI * 2);
      hg.fill();
    }
    // Fine cracks.
    hg.strokeStyle = '#404040';
    g.strokeStyle = 'rgba(80,60,45,0.35)';
    for (let i = 0; i < 40; i++) {
      let x = R() * w;
      let y = R() * h;
      g.lineWidth = hg.lineWidth = 0.8 + R();
      g.beginPath();
      hg.beginPath();
      g.moveTo(x, y);
      hg.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        x += (R() - 0.5) * 50;
        y += (R() - 0.5) * 50;
        g.lineTo(x, y);
        hg.lineTo(x, y);
      }
      g.stroke();
      hg.stroke();
    }
  }, { repeat: [36, 36] });

  // Cracked claypan: red = crack lines (dark = crack), green = big soft blotches that say where cracks appear.
  // Built from a tiling Voronoi pattern, so it repeats without seams.
  T.cracks = canvasTex(512, 512, (g, w, h) => {
    const N = 7;
    const pts = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + 0.15 + R() * 0.7) / N, (j + 0.15 + R() * 0.7) / N]);
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = y / h;
        const ci = Math.floor(u * N);
        const cj = Math.floor(v * N);
        let f1 = 9;
        let f2 = 9;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ii = (ci + di + N) % N;
          const jj = (cj + dj + N) % N;
          const pt = pts[jj * N + ii];
          const px = pt[0] + Math.floor((ci + di) / N) * 1 + (ci + di < 0 ? 0 : 0);
          const ox = (ci + di) < 0 ? -1 : (ci + di) >= N ? 1 : 0;
          const oy = (cj + dj) < 0 ? -1 : (cj + dj) >= N ? 1 : 0;
          void px;
          const dx = pt[0] + ox - u;
          const dy = pt[1] + oy - v;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
        }
        const edge = f2 - f1;
        // Wobbly crack width.
        const wob = 0.004 + 0.004 * (fbm(u * 18, v * 18, 2) * 0.5 + 0.5);
        const crack = Math.min(1, Math.max(0, (edge - wob) / 0.01));
        const blot = fbm(Math.cos(u * 6.283) * 1.3 + 3, Math.sin(v * 6.283) * 1.3 + Math.sin(u * 6.283) * 0.6, 3) * 0.5 + 0.5;
        const k = (y * w + x) * 4;
        img.data[k] = Math.round(crack * 255);
        img.data[k + 1] = Math.round(blot * 255);
        img.data[k + 2] = Math.round((1 - f1 * N * 0.7) * 255);
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [1, 1], srgb: false });

  // Tilled soil with furrows.
  T.soil = pair(512, 512, (g, hg, w, h) => {
    g.fillStyle = '#3a2216';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 5000, ['#5a3626', '#2a160c', '#6a4430', '#4a2c1c', '#7a5440'], [0.8, 3.5], 0.85);
    for (let i = 0; i < 700; i++) {
      const x = R() * w;
      const y = R() * h;
      const r = 1 + R() * 4;
      const hgr = hg.createRadialGradient(x, y, 0, x, y, r);
      hgr.addColorStop(0, '#c0c0c0');
      hgr.addColorStop(1, 'rgba(128,128,128,0)');
      hg.fillStyle = hgr;
      hg.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Straw mulch flecks.
    g.strokeStyle = 'rgba(200,170,110,0.55)';
    for (let i = 0; i < 160; i++) {
      g.lineWidth = 0.8;
      const x = R() * w;
      const y = R() * h;
      const a = R() * Math.PI;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      g.stroke();
    }
  }, { repeat: [2, 2] });

  // Weathered grey hardwood for the garden beds and fences.
  T.oldWood = pair(512, 128, (g, hg, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8a7a68');
    gr.addColorStop(1, '#6e6050');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, R, ['#4a3e32', '#a89a88', '#5a4c3e', '#b8ac9a'], 120, 0.5);
    grain(hg, w, h, R, ['#505050', '#a0a0a0'], 120, 0.7);
    speckle(g, w, h, R, 50, ['#3a2e24'], [2, 5], 0.6);
    rustStreaks(g, w, h, R, 3, '60,40,25', 0.5);
  }, { repeat: [1, 1] });

  // Painted weatherboards, peeling, with board ledges in the bump.
  T.weatherboard = pair(512, 512, (g, hg, w, h) => {
    const board = 32;
    for (let y = 0; y < h; y += board) {
      const tone = 200 + R() * 20;
      g.fillStyle = `rgb(${tone + 14},${tone + 4},${tone - 26})`;
      g.fillRect(0, y, w, board);
      const sh = g.createLinearGradient(0, y, 0, y + board);
      sh.addColorStop(0, 'rgba(255,250,235,0.35)');
      sh.addColorStop(0.85, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(50,35,20,0.55)');
      g.fillStyle = sh;
      g.fillRect(0, y, w, board);
      const hgr = hg.createLinearGradient(0, y, 0, y + board);
      hgr.addColorStop(0, '#606060');
      hgr.addColorStop(1, '#c8c8c8');
      hg.fillStyle = hgr;
      hg.fillRect(0, y, w, board);
    }
    // Peeling paint showing grey timber underneath.
    for (let i = 0; i < 140; i++) {
      const x = R() * w;
      const y = R() * h;
      const rw = 3 + R() * 14;
      const rh = 1.5 + R() * 4;
      g.fillStyle = `rgba(${130 + R() * 30},${120 + R() * 20},${100 + R() * 20},0.95)`;
      g.beginPath();
      g.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
      g.fill();
      hg.fillStyle = '#707070';
      hg.beginPath();
      hg.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
      hg.fill();
    }
    grain(g, w, h, R, ['rgba(90,70,50,1)'], 60, 0.18);
    rustStreaks(g, w, h, R, 6, '120,80,50', 0.35);
  }, { repeat: [2, 1] });

  // Galvanised iron, weathered and rusting. Used with real corrugated geometry.
  T.iron = pair(512, 512, (g, hg, w, h) => {
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const n = fbm(x / 70, y / 70, 4);
        const c = Math.round(150 + n * 50);
        g.fillStyle = `rgb(${c},${c + 4},${c + 2})`;
        g.fillRect(x, y, 4, 4);
      }
    }
    // Spangle of galvanising.
    speckle(g, w, h, R, 1400, ['#c8ccc8', '#8a908c', '#a8aeaa'], [2, 8], 0.35);
    // Rust patches, soft-edged.
    g.save();
    g.filter = 'blur(6px)';
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(${130 + R() * 40},${60 + R() * 25},${30 + R() * 15},${0.22 + R() * 0.25})`;
      g.beginPath();
      g.ellipse(R() * w, R() * h, 20 + R() * 70, 10 + R() * 40, R() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    rustStreaks(g, w, h, R, 30);
    speckle(hg, w, h, R, 300, ['#606060', '#a0a0a0'], [2, 6], 0.6);
  }, { repeat: [1, 1] });

  // Mabel's steel skin: painted blue-grey, chipped, rust streaks below seams. Panel lines and rivets in the bump.
  T.steel = pair(1024, 512, (g, hg, w, h) => {
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const n = fbm(x / 120, y / 120, 4);
        const c = Math.round(128 + n * 30);
        g.fillStyle = `rgb(${c - 12},${c + 4},${c})`;
        g.fillRect(x, y, 4, 4);
      }
    }
    // Chips in the paint, showing dark steel.
    speckle(g, w, h, R, 700, ['#4a4e4c', '#5c5a54'], [1, 5], 0.7);
    // Panel seams: vertical every 1/6, horizontal at 1/3 and 2/3.
    hg.strokeStyle = '#404040';
    g.strokeStyle = 'rgba(30,34,32,0.8)';
    hg.lineWidth = g.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      const x = (k / 6) * w + 8;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x, h); hg.stroke();
    }
    for (const yf of [0.33, 0.66]) {
      const y = yf * h;
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      hg.beginPath(); hg.moveTo(0, y); hg.lineTo(w, y); hg.stroke();
      for (let x = 6; x < w; x += 22) {
        const rg = hg.createRadialGradient(x, y - 9, 0, x, y - 9, 5);
        rg.addColorStop(0, '#f0f0f0');
        rg.addColorStop(1, '#808080');
        hg.fillStyle = rg;
        hg.beginPath(); hg.arc(x, y - 9, 5, 0, Math.PI * 2); hg.fill();
        g.fillStyle = 'rgba(70,74,72,0.9)';
        g.beginPath(); g.arc(x, y - 9, 3.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(200,210,205,0.5)';
        g.beginPath(); g.arc(x - 1, y - 10, 1.2, 0, Math.PI * 2); g.fill();
      }
    }
    rustStreaks(g, w, h, R, 70, '135,62,28', 0.75);
    steelMarks(g, w, h);
  });
  // The stencil and hazard plate, kept separate so they can be painted back over a photo.
  T.steel.marks = steelMarks;
  function steelMarks(g, w, h) {
    // Stencilled nickname, a little worn: painted on its own sheet so the wear only takes paint off.
    const t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    const q = t.getContext('2d');
    q.font = 'bold 60px "Courier New", monospace';
    q.fillStyle = 'rgba(232,218,180,0.85)';
    q.fillText('MABEL', w * 0.04, h * 0.56);
    q.globalCompositeOperation = 'destination-out';
    speckle(q, w * 0.3, h, R, 120, ['#000'], [1, 3], 0.6);
    g.drawImage(t, 0, 0);
    // A hazard plate with a dry note, on the back.
    g.fillStyle = '#d8b030';
    g.fillRect(w * 0.55, h * 0.4, 150, 70);
    g.fillStyle = '#222';
    for (let k = 0; k < 7; k++) g.fillRect(w * 0.55 + k * 22, h * 0.4, 10, 12);
    g.font = 'bold 18px Georgia, serif';
    g.fillText('CAUTION:', w * 0.55 + 10, h * 0.4 + 36);
    g.fillText('MAY HUM', w * 0.55 + 10, h * 0.4 + 58);
  }

  // A rough map to go with the steel: rust and chips are rough, paint is satin.
  T.steelRough = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#7a7a7a';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 400, ['#d0d0d0', '#5a5a5a'], [1, 6], 0.6);
  }, { srgb: false });

  T.concrete = pair(256, 256, (g, hg, w, h) => {
    g.fillStyle = '#a8a298';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, R, 2400, ['#c0bab0', '#8a847a', '#9a948a', '#b8b0a4'], [0.5, 2.5], 0.6);
    g.strokeStyle = 'rgba(60,55,50,0.6)';
    hg.strokeStyle = '#404040';
    for (let i = 0; i < 6; i++) {
      let x = R() * w;
      let y = R() * h;
      g.lineWidth = hg.lineWidth = 1.2;
      g.beginPath(); hg.beginPath(); g.moveTo(x, y); hg.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); hg.lineTo(x, y); }
      g.stroke(); hg.stroke();
    }
    rustStreaks(g, w, h, R, 4, '120,70,40', 0.3);
  });

  // Pale gum bark with peeling strips.
  T.bark = pair(256, 512, (g, hg, w, h) => {
    g.fillStyle = '#d4c8b6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = R() * w;
      const len = 30 + R() * 160;
      const y = R() * h;
      g.fillStyle = ['#b8a890', '#e6dccc', '#a8987e', '#c8b8a0', '#8a7a68'][Math.floor(R() * 5)];
      g.globalAlpha = 0.6;
      g.fillRect(x, y, 3 + R() * 12, len);
      hg.fillStyle = R() < 0.5 ? '#a0a0a0' : '#606060';
      hg.fillRect(x, y, 3 + R() * 12, len);
    }
    g.globalAlpha = 1;
  }, { repeat: [2, 2] });

  T.dial = canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c * 0.8, 10, c, c, c);
    gr.addColorStop(0, '#f6efda');
    gr.addColorStop(1, '#d8ccac');
    g.fillStyle = gr;
    g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3e3a34';
    for (let m = 0; m <= 20; m++) {
      const a = Math.PI * (0.85 + m * 0.065);
      g.lineWidth = m % 5 ? 2 : 4;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * (m % 5 ? 96 : 88), c + Math.sin(a) * (m % 5 ? 96 : 88));
      g.lineTo(c + Math.cos(a) * 110, c + Math.sin(a) * 110);
      g.stroke();
    }
    // Red zone near empty.
    g.strokeStyle = '#b8302a';
    g.lineWidth = 8;
    g.beginPath(); g.arc(c, c, 104, Math.PI * 0.85, Math.PI * 1.05); g.stroke();
    g.fillStyle = '#3e3a34';
    g.font = 'bold 22px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('E', c - 70, c + 40);
    g.fillText('F', c + 70, c + 40);
    g.font = 'italic 16px Georgia, serif';
    g.fillText('fuel', c, c + 62);
    // Age stains.
    speckle(g, w, w, R, 40, ['#a89a70'], [4, 14], 0.15);
  });

  T.billboard = pair(1024, 440, (g, hg, w, h) => {
    g.fillStyle = '#ead6ae';
    g.fillRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, 'rgba(120,180,210,0.6)');
    sky.addColorStop(1, 'rgba(250,200,140,0.6)');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // A tin of peaches with a cheerful glow.
    g.fillStyle = '#c8ccc8';
    g.fillRect(80, 120, 220, 260);
    g.fillStyle = '#e8873e';
    g.fillRect(80, 170, 220, 160);
    g.fillStyle = '#f6c070';
    g.beginPath(); g.arc(190, 250, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(180,255,120,0.5)';
    g.beginPath(); g.arc(190, 250, 90, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7a321e';
    g.font = 'bold 84px Georgia, serif';
    g.fillText('GOLDEN HOUR', 330, 175);
    g.fillText('PEACHES', 330, 280);
    g.font = 'italic 48px Georgia, serif';
    g.fillText('Now with 40% less fallout!', 330, 360);
    // Weather: fading, peeling, streaks.
    g.globalCompositeOperation = 'source-atop';
    speckle(g, w, h, R, 220, ['#f0e6d0', '#c8b498', '#e8dcc4'], [3, 18], 0.3);
    g.globalCompositeOperation = 'source-over';
    rustStreaks(g, w, h, R, 20, '110,70,40', 0.4);
    g.fillStyle = '#8a7058';
    g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 160, 0); g.lineTo(w, 130); g.fill();
    speckle(hg, w, h, R, 200, ['#a0a0a0', '#606060'], [4, 20], 0.5);
  });

  T.sign = pair(512, 220, (g, hg, w, h) => {
    g.fillStyle = '#e6d8b4';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, R, ['#c8b890', '#a89870'], 40, 0.5);
    g.fillStyle = '#8c281e';
    g.font = 'bold 56px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('PLEASE DO NOT', w / 2, 92);
    g.fillText('HUG THE REACTOR', w / 2, 168);
    g.globalCompositeOperation = 'destination-out';
    speckle(g, w, h, R, 80, ['#000'], [2, 6], 0.5);
    grain(hg, w, h, R, ['#606060', '#a0a0a0'], 40, 0.7);
  });

  // Leaf with veins; alpha cut-out.
  // A leaf with a crinkled, toothed edge, a pale midrib, curving side veins that branch into a fine
  // net, sun-scorch at the tip and a few nibbled holes. A matching bump map raises the veins.
  {
    const LR = rng(4242);
    const outline = (g, w, h) => {
      g.beginPath();
      g.moveTo(w / 2, h);
      const N = 28;
      const side = (dir) => {
        for (let i = 0; i <= N; i++) {
          const t = dir > 0 ? i / N : 1 - i / N;
          const y = h * (1 - t);
          const wid = Math.sin(Math.min(1, t * 1.04) * Math.PI) ** 0.75 * w * 0.46 * (t < 0.06 ? 0.3 : 1);
          const tooth = (i % 2 ? 1 : 0.9);
          g.lineTo(w / 2 + dir * wid * tooth, y);
        }
      };
      side(-1);
      side(1);
      g.closePath();
    };
    const veins = (g, w, h, light, wMain, wSide, wFine) => {
      g.strokeStyle = light;
      g.lineCap = 'round';
      g.lineWidth = wMain;
      g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w * 0.52, h * 0.5, w / 2, h * 0.03); g.stroke();
      for (let y = h * 0.12, k = 0; y < h * 0.95; y += 30, k++) {
        for (const d of [-1, 1]) {
          const len = Math.sin(((y / h) * 0.95) * Math.PI) * w * 0.44;
          g.lineWidth = wSide;
          g.beginPath();
          g.moveTo(w / 2, y + 22);
          const ex = w / 2 + d * len, ey = y - 8;
          g.quadraticCurveTo(w / 2 + d * len * 0.45, y + 8, ex, ey);
          g.stroke();
          // Fine branching net between the side veins.
          g.lineWidth = wFine;
          for (let j = 1; j < 4; j++) {
            const f = j / 4, sx = w / 2 + d * len * f * 0.9, sy = y + 22 - f * 26;
            g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + d * 10 * LR(), sy + 12 + LR() * 6); g.stroke();
          }
        }
      }
    };
    T.leaf = canvasTex(256, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, h, 0, 0);
      gr.addColorStop(0, '#3d6229');
      gr.addColorStop(0.55, '#6a943a');
      gr.addColorStop(1, '#93b852');
      g.fillStyle = gr;
      outline(g, w, h);
      g.fill();
      g.save();
      outline(g, w, h);
      g.clip();
      speckle(g, w, h, R, 500, ['#557f34', '#86ae4c', '#3e6228', '#7a9a40'], [2, 10], 0.3);
      // Darker between the veins, lighter along them.
      veins(g, w, h, 'rgba(30,55,20,0.35)', 9, 6, 2.5);
      veins(g, w, h, 'rgba(205,230,150,0.7)', 4, 2, 0.8);
      // Sun-scorched tip and edges.
      const tip = g.createLinearGradient(0, 0, 0, h * 0.22);
      tip.addColorStop(0, 'rgba(140,105,45,0.65)');
      tip.addColorStop(1, 'rgba(140,105,45,0)');
      g.fillStyle = tip;
      g.fillRect(0, 0, w, h * 0.22);
      g.strokeStyle = 'rgba(150,120,50,0.35)';
      g.lineWidth = 6;
      outline(g, w, h);
      g.stroke();
      g.restore();
      // A few holes where something had a nibble.
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w * (0.3 + LR() * 0.4), h * (0.3 + LR() * 0.5), 4 + LR() * 7, 0, Math.PI * 2); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    });
    T.leafBump = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      veins(g, w, h, '#e0e0e0', 6, 3, 1.2);
    });
  }

  T.glow = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.2, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });

  T.z = canvasTex(64, 64, (g) => {
    g.fillStyle = '#f4ead6';
    g.font = 'bold 48px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('z', 32, 46);
  });

  T.cloud = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = w * 0.15 + R() * w * 0.7;
      const y = h * 0.35 + R() * h * 0.35;
      const r = 20 + R() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.35)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });

  for (const v of Object.values(T)) {
    for (const t of v.map ? [v.map, v.bump] : [v]) t.anisotropy = maxAniso;
  }
  return T;
}
