// The painted farm scene, drawn entirely in code as placeholder art.
// Everything is in "world" units: the scene is W x H and the camera pans across it.
import { CROPS } from './crops.js';
import { FUEL_MAX_H, isRipe } from './state.js';

export const W = 1600;
export const H = 1000;
export const HORIZON = 430;
export const SKY_TOP = -520; // extra sky above the painting, for tall phone screens

// Where things stand in the world.
export const REACTOR = { x: 645, base: 712, w: 150, h: 132 };
const HOUSE = { x: 1150, base: 650, w: 230, h: 120 };
const TANK = { x: 1405, base: 632 };
const MILL = { x: 1500, base: 612, hubY: 418 };

// Field geometry: a trapezoid in perspective, split into 2 rows x 3 plots.
const FIELD = { yTop: 598, yBot: 786, topL: 770, topR: 1050, botL: 722, botR: 1098 };
const ROWS = [[598, 680], [698, 786]];

function fieldX(frac, y) {
  const k = (y - FIELD.yTop) / (FIELD.yBot - FIELD.yTop);
  const l = FIELD.topL + (FIELD.botL - FIELD.topL) * k;
  const r = FIELD.topR + (FIELD.botR - FIELD.topR) * k;
  return l + (r - l) * frac;
}

export const PLOTS = [];
for (const [y0, y1] of ROWS) {
  for (let c = 0; c < 3; c++) {
    const a = c / 3 + 0.012;
    const b = (c + 1) / 3 - 0.012;
    PLOTS.push({
      quad: [
        [fieldX(a, y0), y0], [fieldX(b, y0), y0],
        [fieldX(b, y1), y1], [fieldX(a, y1), y1],
      ],
      y0, y1, a, b,
    });
  }
}

// Point on a plot: u across (0..1), v down (0..1).
function plotPoint(p, u, v) {
  const y = p.y0 + (p.y1 - p.y0) * v;
  return [fieldX(p.a + (p.b - p.a) * u, y), y];
}

export function hitTest(x, y) {
  for (let i = 0; i < PLOTS.length; i++) {
    if (pointInQuad(x, y, PLOTS[i].quad)) return { kind: 'plot', index: i };
  }
  const r = REACTOR;
  if (x > r.x - r.w / 2 - 20 && x < r.x + r.w / 2 + 20 && y > r.base - r.h - 40 && y < r.base + 20) {
    return { kind: 'reactor' };
  }
  return null;
}

function pointInQuad(x, y, q) {
  let inside = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [xi, yi] = q[i];
    const [xj, yj] = q[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function plotCentre(i) {
  return plotPoint(PLOTS[i], 0.5, 0.5);
}

// ---------- colour and randomness helpers ----------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(c1, c2, t) {
  const a = hex(c1);
  const b = hex(c2);
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function rgb(arr, alpha = 1) {
  return `rgba(${arr[0]},${arr[1]},${arr[2]},${alpha})`;
}

function jitter(c, R, amt = 18) {
  const a = hex(c);
  const d = (R() - 0.5) * amt;
  return [a[0] + d + (R() - 0.5) * amt * 0.5, a[1] + d, a[2] + d * 0.8].map((v) => Math.max(0, Math.min(255, Math.round(v))));
}

// A soft painterly dab: a rotated ellipse.
function dab(ctx, x, y, rx, ry, rot, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// Fill a region with many dabs from a palette.
function paint(ctx, R, box, palette, n, size, alpha, clip, sizeByY) {
  ctx.save();
  if (clip) { clip(ctx); ctx.clip(); }
  for (let i = 0; i < n; i++) {
    const x = box.x + R() * box.w;
    const y = box.y + R() * box.h;
    const s = sizeByY ? sizeByY(y) : 1;
    const rx = (size[0] + R() * (size[1] - size[0])) * s;
    const c = palette[Math.floor(R() * palette.length)];
    dab(ctx, x, y, rx, rx * (0.25 + R() * 0.35), (R() - 0.5) * 0.5, rgb(jitter(c, R), alpha * (0.5 + R() * 0.5)));
  }
  ctx.restore();
}

// A wobbly hand-painted line.
function brushLine(ctx, R, pts, width, colour, passes = 3) {
  for (let k = 0; k < passes; k++) {
    ctx.strokeStyle = rgb(jitter(colour, R, 14), 0.55 + R() * 0.35);
    ctx.lineWidth = width * (0.6 + R() * 0.6);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = x + (R() - 0.5) * width * 0.6;
      const jy = y + (R() - 0.5) * width * 0.6;
      if (i) ctx.lineTo(jx, jy); else ctx.moveTo(jx, jy);
    });
    ctx.stroke();
  }
}

// ---------- time of day ----------

const SKY = [
  { h: 0, top: '#0b1030', bot: '#2a2350', tint: '#2c3a6e', ts: 0.72, night: 1 },
  { h: 4.6, top: '#111640', bot: '#3a2b55', tint: '#33407a', ts: 0.68, night: 1 },
  { h: 6.0, top: '#3b4a7a', bot: '#f0a77a', tint: '#d98a78', ts: 0.42, night: 0.6 },
  { h: 7.5, top: '#6fa3c8', bot: '#f3d2a2', tint: '#ffe2c0', ts: 0.18, night: 0.12 },
  { h: 12, top: '#5c9cd0', bot: '#d6e4e4', tint: '#fff8ee', ts: 0.05, night: 0 },
  { h: 16.5, top: '#5f93c0', bot: '#f2d6a8', tint: '#ffe0b0', ts: 0.14, night: 0.08 },
  { h: 18.3, top: '#2f5a78', bot: '#f39a6a', tint: '#e88a6a', ts: 0.38, night: 0.5 },
  { h: 19.5, top: '#1c2350', bot: '#a8577a', tint: '#5a4a8a', ts: 0.58, night: 0.85 },
  { h: 21, top: '#0e1236', bot: '#3a2a5a', tint: '#30407a', ts: 0.7, night: 1 },
  { h: 24, top: '#0b1030', bot: '#2a2350', tint: '#2c3a6e', ts: 0.72, night: 1 },
];

export function lightAt(hour) {
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1].h <= hour) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a.h) / (b.h - a.h)));
  const e = t * t * (3 - 2 * t);
  return {
    top: mix(a.top, b.top, e),
    bot: mix(a.bot, b.bot, e),
    tint: mix(a.tint, b.tint, e),
    ts: a.ts + (b.ts - a.ts) * e,
    night: a.night + (b.night - a.night) * e,
    hour,
  };
}

// ---------- the static painted layer ----------

const SS = 1.5; // supersampling for the painted layer

function buildLand() {
  const cv = document.createElement('canvas');
  cv.width = W * SS;
  cv.height = H * SS;
  const ctx = cv.getContext('2d');
  ctx.scale(SS, SS);
  const R = rng(20261203);

  // Far hills, three bands from far (mauve) to near (rust).
  const bands = [
    { base: HORIZON + 4, amp: 70, col: '#8f7a95', seed: 1, top: 'rgba(180,160,190,0.0)' },
    { base: HORIZON + 8, amp: 45, col: '#8a6560', seed: 2 },
    { base: HORIZON + 12, amp: 24, col: '#9b5b3d', seed: 3 },
  ];
  for (const b of bands) {
    const Rb = rng(b.seed * 999);
    const pts = [];
    let y = 0;
    for (let x = -20; x <= W + 20; x += 20) {
      y = y * 0.82 + (Rb() - 0.5) * 0.9;
      const mesa = Math.sin(x / 210 + b.seed) * 0.5 + Math.sin(x / 77 + b.seed * 3) * 0.2;
      pts.push([x, b.base - b.amp * (0.55 + mesa * 0.6 + y * 0.3)]);
    }
    const shape = (c) => {
      c.beginPath();
      c.moveTo(-20, b.base + 30);
      pts.forEach(([x, yy]) => c.lineTo(x, yy));
      c.lineTo(W + 20, b.base + 30);
      c.closePath();
    };
    ctx.fillStyle = b.col;
    shape(ctx);
    ctx.fill();
    paint(ctx, Rb, { x: 0, y: b.base - b.amp * 1.4, w: W, h: b.amp * 1.6 }, [b.col, '#a88a8a', '#7a5a5a'], 700, [6, 18], 0.35, shape);
  }

  // The ground: red dirt, lighter and hazier towards the horizon.
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#c9906a');
  g.addColorStop(0.25, '#b86a40');
  g.addColorStop(0.65, '#9a4c2c');
  g.addColorStop(1, '#6e3420');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON + 6, W, H - HORIZON);
  const persp = (y) => 0.35 + ((y - HORIZON) / (H - HORIZON)) * 1.4;
  paint(ctx, R, { x: 0, y: HORIZON + 6, w: W, h: H - HORIZON }, ['#c47a4a', '#a9552f', '#d39a6a', '#8a4428', '#b5683c', '#9c6a50'], 5200, [6, 22], 0.4, null, persp);

  // Cracks in the dead ground.
  for (let i = 0; i < 70; i++) {
    let x = R() * W;
    let y = HORIZON + 60 + R() * (H - HORIZON - 60);
    if (Math.abs(x - 900) < 560 && Math.abs(y - 700) < 170) continue;
    const pts = [[x, y]];
    const s = persp(y);
    for (let k = 0; k < 4 + R() * 4; k++) {
      x += (R() - 0.5) * 50 * s;
      y += (R() - 0.3) * 10 * s;
      pts.push([x, y]);
    }
    brushLine(ctx, R, pts, 1.6 * s, '#5a2a18', 1);
  }

  // The dry creek bed across the foreground.
  const creek = (c) => {
    c.beginPath();
    c.moveTo(-30, 905);
    c.bezierCurveTo(300, 850, 520, 930, 820, 900);
    c.bezierCurveTo(1100, 872, 1300, 950, 1630, 915);
    c.lineTo(1630, 975);
    c.bezierCurveTo(1300, 1000, 1100, 940, 820, 965);
    c.bezierCurveTo(520, 990, 300, 920, -30, 975);
    c.closePath();
  };
  ctx.fillStyle = '#c99c72';
  creek(ctx);
  ctx.fill();
  paint(ctx, R, { x: -30, y: 840, w: W + 60, h: 160 }, ['#d8b48a', '#bf9068', '#e2c59c', '#a77a55'], 900, [8, 22], 0.55, creek);
  for (let i = 0; i < 90; i++) {
    const x = R() * W;
    const y = 880 + R() * 90;
    dab(ctx, x, y, 3 + R() * 6, 2 + R() * 3, 0, rgb(jitter('#8a7a6a', R, 30), 0.8));
  }

  // The healed paddock: green spreading from the reactor and field.
  const heal = (c) => {
    c.beginPath();
    c.ellipse(880, 712, 560, 175, 0, 0, Math.PI * 2);
  };
  ctx.save();
  heal(ctx);
  ctx.clip();
  const hg = ctx.createRadialGradient(880, 712, 60, 880, 712, 560);
  hg.addColorStop(0, 'rgba(96,128,52,0.95)');
  hg.addColorStop(0.7, 'rgba(110,128,56,0.75)');
  hg.addColorStop(1, 'rgba(120,110,60,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(300, 520, 1160, 380);
  ctx.restore();
  for (let i = 0; i < 4200; i++) {
    const ang = R() * Math.PI * 2;
    const rr = Math.sqrt(R());
    const x = 880 + Math.cos(ang) * 560 * rr;
    const y = 712 + Math.sin(ang) * 175 * rr;
    if (R() > 1.15 - rr) continue;
    const s = persp(y);
    const c = ['#6f8a3a', '#58782f', '#8a9a44', '#4f6e34', '#93a35a'][Math.floor(R() * 5)];
    dab(ctx, x, y, (4 + R() * 9) * s, (1.5 + R() * 3) * s, -0.3 + R() * 0.6, rgb(jitter(c, R), 0.45 + R() * 0.4));
  }
  // Grass tufts and wildflowers.
  for (let i = 0; i < 520; i++) {
    const ang = R() * Math.PI * 2;
    const rr = Math.sqrt(R()) * 0.92;
    const x = 880 + Math.cos(ang) * 560 * rr;
    const y = 712 + Math.sin(ang) * 175 * rr;
    if (y > 590 && y < 792 && x > 700 && x < 1110) continue;
    const s = persp(y);
    for (let k = 0; k < 4; k++) {
      brushLine(ctx, R, [[x + k * 2 * s, y], [x + (k - 1.5) * 3 * s, y - (6 + R() * 8) * s]], 1.1 * s, '#7c9a46', 1);
    }
    if (R() < 0.45) {
      const fc = ['#f2d45a', '#f6efe0', '#e26aa8', '#c9a6e8'][Math.floor(R() * 4)];
      dab(ctx, x + (R() - 0.5) * 6 * s, y - 9 * s, 2.2 * s, 2.2 * s, 0, rgb(hex(fc), 0.9));
    }
  }

  drawBillboard(ctx, R);
  drawToppledMill(ctx, R);
  drawGum(ctx, R, 120, 668, 1.3);
  drawGum(ctx, R, 1550, 640, 1.05);
  drawGum(ctx, R, 430, 452, 0.38);
  drawGum(ctx, R, 1260, 448, 0.32);
  drawRuin(ctx, R);
  drawFence(ctx, R);
  drawField(ctx, R);
  drawMillTower(ctx, R);
  drawTank(ctx, R);
  drawHouse(ctx, R);
  drawReactorBody(ctx, R);
  drawSign(ctx, R);

  // A light wash of paper texture so it reads as painted.
  paint(ctx, R, { x: 0, y: HORIZON - 120, w: W, h: H - HORIZON + 120 }, ['#ffffff', '#000000'], 2600, [1, 3], 0.05);
  return cv;
}

function drawBillboard(ctx, R) {
  const x = 230;
  const y = 470;
  brushLine(ctx, R, [[x - 52, y], [x - 50, y - 58]], 3, '#5a4030');
  brushLine(ctx, R, [[x + 52, y], [x + 50, y - 58]], 3, '#5a4030');
  ctx.save();
  ctx.translate(x, y - 74);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#d9c4a0';
  ctx.fillRect(-70, -26, 140, 46);
  paint(ctx, R, { x: -70, y: -26, w: 140, h: 46 }, ['#e8b07a', '#d98a5a', '#e9d8b0', '#c9a070'], 160, [3, 10], 0.5, (c) => { c.beginPath(); c.rect(-70, -26, 140, 46); });
  dab(ctx, -48, -2, 13, 12, 0, 'rgba(232,140,70,0.85)');
  dab(ctx, -44, -6, 4, 3, 0, 'rgba(255,220,160,0.7)');
  ctx.fillStyle = 'rgba(120,50,30,0.85)';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillText('GOLDEN HOUR', -30, -9);
  ctx.fillText('PEACHES', -30, 2);
  ctx.font = 'italic 6.5px Georgia, serif';
  ctx.fillText('Now with 40% less fallout!', -30, 13);
  // Peeling corner.
  ctx.fillStyle = 'rgba(150,120,90,0.9)';
  ctx.beginPath();
  ctx.moveTo(70, -26);
  ctx.lineTo(52, -26);
  ctx.lineTo(70, -10);
  ctx.fill();
  ctx.restore();
}

function drawToppledMill(ctx, R) {
  const x = 1370;
  const y = 462;
  brushLine(ctx, R, [[x - 40, y], [x + 30, y - 10]], 2, '#5f4a40');
  brushLine(ctx, R, [[x - 40, y], [x + 20, y - 22]], 1.5, '#5f4a40');
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    brushLine(ctx, R, [[x + 32, y - 14], [x + 32 + Math.cos(a) * 16, y - 14 + Math.sin(a) * 9]], 1.2, '#6a5850', 1);
  }
}

function drawGum(ctx, R, x, y, s) {
  // A dead, pale gum tree with a few vines.
  function branch(x0, y0, ang, len, w, depth) {
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    brushLine(ctx, R, [[x0, y0], [(x0 + x1) / 2 + (R() - 0.5) * len * 0.2, (y0 + y1) / 2], [x1, y1]], w, depth > 2 ? '#d8cbb8' : '#bfae98', 2);
    if (depth >= 5 || len < 8) return;
    const n = 2 + (R() < 0.3 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x1, y1, ang + (R() - 0.5) * 1.3, len * (0.62 + R() * 0.2), w * 0.66, depth + 1);
  }
  branch(x, y, -Math.PI / 2 + (R() - 0.5) * 0.2, 110 * s, 14 * s, 0);
  dab(ctx, x, y + 2, 34 * s, 7 * s, 0, 'rgba(60,30,20,0.25)');
  for (let i = 0; i < 18; i++) {
    dab(ctx, x + (R() - 0.5) * 18 * s, y - R() * 70 * s, 5 * s, 2.5 * s, R(), rgb(jitter('#5f7f3a', R), 0.75));
  }
}

function drawRuin(ctx, R) {
  // A collapsed shed swallowed by vines, left of the reactor.
  const x = 330;
  const y = 610;
  ctx.fillStyle = '#7d6a5a';
  ctx.beginPath();
  ctx.moveTo(x - 70, y);
  ctx.lineTo(x - 64, y - 60);
  ctx.lineTo(x + 10, y - 80);
  ctx.lineTo(x + 70, y - 40);
  ctx.lineTo(x + 74, y);
  ctx.closePath();
  ctx.fill();
  paint(ctx, R, { x: x - 75, y: y - 85, w: 150, h: 90 }, ['#9a6a4a', '#6e5a4e', '#b07a50', '#8a8a80'], 260, [4, 10], 0.6, (c) => {
    c.beginPath(); c.moveTo(x - 70, y); c.lineTo(x - 64, y - 60); c.lineTo(x + 10, y - 80); c.lineTo(x + 70, y - 40); c.lineTo(x + 74, y); c.closePath();
  });
  for (let k = -60; k < 70; k += 9) brushLine(ctx, R, [[x + k, y], [x + k + 4, y - 50 + Math.abs(k) * 0.3]], 1.2, '#5a4438', 1);
  for (let i = 0; i < 160; i++) {
    const vx = x + (R() - 0.5) * 150;
    const vy = y - R() * R() * 80;
    dab(ctx, vx, vy, 3 + R() * 5, 2 + R() * 2, R() * 3, rgb(jitter('#5e7d38', R), 0.8));
  }
}

function drawFence(ctx, R) {
  const posts = [];
  for (let f = -0.06; f <= 1.07; f += 0.095) posts.push([fieldX(f, 586), 586]);
  for (let f = -0.08; f <= 1.09; f += 0.08) posts.push([fieldX(f, 800), 800]);
  posts.forEach(([x, y]) => {
    const s = 0.8 + (y - 586) / 600;
    brushLine(ctx, R, [[x, y], [x + 1, y - 22 * s]], 3.2 * s, '#5d4130', 2);
  });
  brushLine(ctx, R, [[fieldX(-0.06, 586), 572], [fieldX(1.07, 586), 572]], 1, '#3e3028', 1);
  brushLine(ctx, R, [[fieldX(-0.08, 800), 784], [fieldX(1.09, 800), 784]], 1.2, '#3e3028', 1);
}

function drawField(ctx, R) {
  for (const p of PLOTS) {
    const shape = (c) => {
      c.beginPath();
      p.quad.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };
    ctx.fillStyle = '#4a2c1e';
    shape(ctx);
    ctx.fill();
    paint(ctx, R, { x: p.quad[3][0] - 5, y: p.y0, w: p.quad[2][0] - p.quad[3][0] + 10, h: p.y1 - p.y0 }, ['#5a3626', '#3e2418', '#6a4230', '#4f3022'], 220, [3, 9], 0.7, shape);
    // Furrows.
    for (let v = 0.12; v < 1; v += 0.15) {
      const [x0, y0] = plotPoint(p, 0.04, v);
      const [x1, y1] = plotPoint(p, 0.96, v);
      brushLine(ctx, R, [[x0, y0], [x1, y1]], 1.6, '#2e1a10', 1);
      brushLine(ctx, R, [[x0, y0 - 2], [x1, y1 - 2]], 1, '#7a5440', 1);
    }
    // Timber edging.
    brushLine(ctx, R, [p.quad[2], p.quad[3]], 3, '#8a6a4a', 2);
    brushLine(ctx, R, [p.quad[0], p.quad[3]], 1.8, '#6a4e38', 1);
    brushLine(ctx, R, [p.quad[1], p.quad[2]], 1.8, '#6a4e38', 1);
  }
  // Cables from the reactor to the field.
  brushLine(ctx, R, [[REACTOR.x + 70, REACTOR.base - 10], [712, 736], [724, 716]], 2.2, '#2a2a2a', 1);
  brushLine(ctx, R, [[REACTOR.x + 70, REACTOR.base - 60], [730, 640], [770, 630]], 2, '#2a2a2a', 1);
}

function drawMillTower(ctx, R) {
  const { x, base, hubY } = MILL;
  brushLine(ctx, R, [[x - 34, base], [x - 4, hubY + 10]], 3, '#6b5a50');
  brushLine(ctx, R, [[x + 34, base], [x + 4, hubY + 10]], 3, '#6b5a50');
  for (let y = base - 30; y > hubY + 20; y -= 34) {
    const k = (base - y) / (base - hubY);
    const half = 34 - 30 * k;
    brushLine(ctx, R, [[x - half, y], [x + half, y]], 1.6, '#6b5a50', 1);
    brushLine(ctx, R, [[x - half, y], [x + half - 4, y - 30]], 1, '#6b5a50', 1);
  }
  // Tail vane.
  ctx.fillStyle = '#9a6a4a';
  ctx.beginPath();
  ctx.moveTo(x + 6, hubY - 2);
  ctx.lineTo(x + 70, hubY - 14);
  ctx.lineTo(x + 70, hubY + 10);
  ctx.closePath();
  ctx.fill();
  paint(ctx, R, { x, y: hubY - 16, w: 70, h: 28 }, ['#b07a4a', '#7a5a4a', '#c99a6a'], 50, [3, 7], 0.6);
}

function drawTank(ctx, R) {
  const { x, base } = TANK;
  [-26, 26].forEach((dx) => brushLine(ctx, R, [[x + dx, base], [x + dx * 0.8, base - 70]], 4, '#5d4130'));
  brushLine(ctx, R, [[x - 26, base - 20], [x + 22, base - 64]], 2, '#5d4130', 1);
  brushLine(ctx, R, [[x - 34, base - 72], [x + 34, base - 72]], 4, '#5d4130');
  const shape = (c) => {
    c.beginPath();
    c.rect(x - 34, base - 140, 68, 66);
  };
  ctx.fillStyle = '#6f8c86';
  shape(ctx);
  ctx.fill();
  for (let k = -32; k < 34; k += 5) brushLine(ctx, R, [[x + k, base - 140], [x + k, base - 74]], 1.4, k % 10 ? '#5a7672' : '#86a49c', 1);
  paint(ctx, R, { x: x - 34, y: base - 140, w: 68, h: 66 }, ['#a8643a', '#8a4a2a', '#c07a4a'], 90, [2, 7], 0.6, shape);
  dab(ctx, x, base - 141, 35, 6, 0, 'rgba(110,130,124,1)');
  dab(ctx, x, base - 143, 30, 4, 0, 'rgba(150,120,90,0.8)');
}

function drawHouse(ctx, R) {
  const { x, base, w, h } = HOUSE;
  const l = x - w / 2;
  const r = x + w / 2;
  // Walls: weathered weatherboard.
  const wall = (c) => { c.beginPath(); c.rect(l + 10, base - h, w - 20, h); };
  ctx.fillStyle = '#d6c5a0';
  wall(ctx);
  ctx.fill();
  paint(ctx, R, { x: l, y: base - h, w, h }, ['#e2d4b2', '#c4b08a', '#bfae94', '#a8b2a0'], 420, [4, 10], 0.55, wall);
  for (let y = base - h + 8; y < base; y += 9) brushLine(ctx, R, [[l + 12, y], [r - 12, y]], 1, '#9a8a6a', 1);
  // Windows and door (dark; lit at night by the glow pass).
  HOUSE_WINDOWS.forEach(([wx, wy, ww, wh]) => {
    ctx.fillStyle = '#2e2a2a';
    ctx.fillRect(wx, wy, ww, wh);
    brushLine(ctx, R, [[wx - 2, wy - 2], [wx + ww + 2, wy - 2], [wx + ww + 2, wy + wh + 2], [wx - 2, wy + wh + 2], [wx - 2, wy - 2]], 2, '#6f8c86', 1);
    brushLine(ctx, R, [[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 1.4, '#6f8c86', 1);
  });
  ctx.fillStyle = '#5a3a2a';
  ctx.fillRect(x - 12, base - 58, 26, 58);
  // Roof: corrugated iron with rust.
  const roof = (c) => {
    c.beginPath();
    c.moveTo(l - 14, base - h + 6);
    c.lineTo(l + 26, base - h - 46);
    c.lineTo(r - 26, base - h - 46);
    c.lineTo(r + 14, base - h + 6);
    c.closePath();
  };
  ctx.fillStyle = '#8c908a';
  roof(ctx);
  ctx.fill();
  for (let k = 0; k < 40; k++) {
    const f = k / 40;
    brushLine(ctx, R, [[l - 14 + (w + 28) * f, base - h + 6], [l + 26 + (w - 52) * f, base - h - 46]], 1.2, k % 2 ? '#a4a8a0' : '#6e726c', 1);
  }
  paint(ctx, R, { x: l - 14, y: base - h - 46, w: w + 28, h: 52 }, ['#a8643a', '#8a4a2a', '#c07a4a', '#7a3a22'], 160, [3, 9], 0.55, roof);
  // Verandah: a deep awning and posts.
  const ver = (c) => {
    c.beginPath();
    c.moveTo(l - 20, base - h + 30);
    c.lineTo(r + 20, base - h + 30);
    c.lineTo(r + 34, base - h + 46);
    c.lineTo(l - 34, base - h + 46);
    c.closePath();
  };
  ctx.fillStyle = '#7e827c';
  ver(ctx);
  ctx.fill();
  paint(ctx, R, { x: l - 34, y: base - h + 28, w: w + 68, h: 20 }, ['#a8643a', '#8e928a', '#6e726c'], 80, [3, 7], 0.6, ver);
  for (let px = l - 26; px <= r + 30; px += (w + 56) / 5) brushLine(ctx, R, [[px, base - h + 46], [px, base + 4]], 3, '#e4d8bc', 2);
  brushLine(ctx, R, [[l - 34, base + 4], [r + 34, base + 4]], 5, '#6a4e38', 2);
  // A washing line and a chair on the verandah.
  brushLine(ctx, R, [[r + 40, base - 40], [r + 140, base - 50]], 0.8, '#3e3028', 1);
  [[r + 60, '#e26aa8'], [r + 84, '#f6efe0'], [r + 108, '#6f8c86']].forEach(([cx, c]) => {
    ctx.fillStyle = c;
    ctx.fillRect(cx, base - 46 + (cx - r - 40) * -0.1, 14, 18);
  });
  brushLine(ctx, R, [[l + 20, base - 4], [l + 20, base - 24], [l + 36, base - 24], [l + 36, base - 4]], 2, '#4a3426', 1);
  // Vines climbing the posts.
  for (let i = 0; i < 120; i++) {
    const vx = l - 26 + R() * 30;
    const vy = base - R() * (h - 20);
    dab(ctx, vx, vy, 3 + R() * 4, 2 + R() * 2, R() * 3, rgb(jitter('#5e7d38', R), 0.8));
  }
}

const HOUSE_WINDOWS = [
  [HOUSE.x - HOUSE.w / 2 + 34, HOUSE.base - 82, 34, 34],
  [HOUSE.x + HOUSE.w / 2 - 68, HOUSE.base - 82, 34, 34],
];

function drawReactorBody(ctx, R) {
  const { x, base, w, h } = REACTOR;
  const l = x - w / 2;
  // Concrete pad and shadow.
  dab(ctx, x + 10, base + 4, w * 0.75, 16, 0, 'rgba(80,70,60,0.9)');
  paint(ctx, R, { x: l - 20, y: base - 10, w: w + 60, h: 26 }, ['#9a9488', '#7a756c', '#b0a898'], 120, [4, 10], 0.6, (c) => { c.beginPath(); c.ellipse(x + 10, base + 4, w * 0.75, 16, 0, 0, Math.PI * 2); });
  // Body: a squat rounded drum with a dome.
  const body = (c) => {
    c.beginPath();
    c.moveTo(l, base);
    c.lineTo(l, base - h + 46);
    c.quadraticCurveTo(l, base - h, x, base - h);
    c.quadraticCurveTo(l + w, base - h, l + w, base - h + 46);
    c.lineTo(l + w, base);
    c.closePath();
  };
  const bg = ctx.createLinearGradient(l, 0, l + w, 0);
  bg.addColorStop(0, '#5d6a66');
  bg.addColorStop(0.45, '#8f9c96');
  bg.addColorStop(1, '#55605c');
  ctx.fillStyle = bg;
  body(ctx);
  ctx.fill();
  paint(ctx, R, { x: l, y: base - h, w, h }, ['#9aa8a2', '#6e7a76', '#a8643a', '#7a8a84'], 380, [3, 9], 0.45, body);
  // Patches of corrugated iron and rivets.
  ctx.save();
  body(ctx);
  ctx.clip();
  ctx.fillStyle = '#a06a44';
  ctx.fillRect(l + 8, base - 40, 44, 34);
  for (let k = 0; k < 9; k++) brushLine(ctx, R, [[l + 10 + k * 5, base - 40], [l + 10 + k * 5, base - 6]], 1.2, k % 2 ? '#b8845a' : '#7a4a2a', 1);
  ctx.fillStyle = '#7d8a7a';
  ctx.fillRect(l + w - 46, base - h + 30, 36, 28);
  ctx.restore();
  for (let k = 0; k < 14; k++) dab(ctx, l + 8 + k * ((w - 16) / 13), base - h + 52, 1.6, 1.6, 0, 'rgba(40,40,40,0.7)');
  for (let k = 0; k < 14; k++) dab(ctx, l + 8 + k * ((w - 16) / 13), base - 4, 1.6, 1.6, 0, 'rgba(40,40,40,0.7)');
  // Little chimney stack.
  ctx.fillStyle = '#5a5f5a';
  ctx.fillRect(x + 28, base - h - 22, 16, 30);
  brushLine(ctx, R, [[x + 26, base - h - 22], [x + 46, base - h - 22]], 3, '#3e423e', 1);
  // Stencilled nickname.
  ctx.save();
  ctx.fillStyle = 'rgba(240,226,190,0.75)';
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.translate(l + w - 54, base - 18);
  ctx.fillText('MABEL', 0, 0);
  ctx.restore();
  // Dial bezels (the faces are drawn live).
  REACTOR_EYES.forEach(([ex, ey]) => {
    dab(ctx, ex, ey, 21, 21, 0, '#3e423e');
    dab(ctx, ex, ey, 18, 18, 0, '#b8b2a0');
  });
  // Vent "mouth" frame.
  ctx.fillStyle = '#2e2e2a';
  roundRect(ctx, x - 30, base - h + 86, 60, 13, 6);
  ctx.fill();
}

export const REACTOR_EYES = [
  [REACTOR.x - 30, REACTOR.base - REACTOR.h + 62],
  [REACTOR.x + 30, REACTOR.base - REACTOR.h + 62],
];
const VENT = { x: REACTOR.x, y: REACTOR.base - REACTOR.h + 92 };

function drawSign(ctx, R) {
  const x = 540;
  const y = 744;
  brushLine(ctx, R, [[x, y], [x + 2, y - 46]], 3, '#5d4130');
  ctx.save();
  ctx.translate(x + 1, y - 52);
  ctx.rotate(0.04);
  ctx.fillStyle = '#e6d8b4';
  ctx.fillRect(-36, -14, 72, 26);
  paint(ctx, R, { x: -36, y: -14, w: 72, h: 26 }, ['#efe2c0', '#d8c6a0', '#c9a070'], 40, [2, 6], 0.5, (c) => { c.beginPath(); c.rect(-36, -14, 72, 26); });
  ctx.fillStyle = 'rgba(140,40,30,0.9)';
  ctx.font = 'bold 7px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PLEASE DO NOT', 0, -3);
  ctx.fillText('HUG THE REACTOR', 0, 7);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------- live drawing ----------

export function createScene() {
  const land = buildLand();
  const R = rng(7);
  const stars = Array.from({ length: 220 }, () => [R() * W, SKY_TOP + R() * (HORIZON - 40 - SKY_TOP), 0.4 + R() * 1.2, R() * 6]);
  const spores = Array.from({ length: 70 }, () => ({
    x: 400 + R() * 1000, y: 520 + R() * 320, s: 1 + R() * 2.2, ph: R() * 6, sp: 0.2 + R() * 0.5, c: R() < 0.7 ? '#c6ff7a' : '#ff8ad0',
  }));
  const dust = Array.from({ length: 90 }, () => ({ x: R() * W, y: HORIZON + R() * (H - HORIZON), s: 0.6 + R() * 1.6, ph: R() * 6, sp: 4 + R() * 10 }));
  const puffs = [];
  let lastPuff = 0;
  let blinkAt = 3;

  function draw(ctx, cam, info) {
    const t = info.time / 1000; // seconds, animation clock
    const L = lightAt(info.hour);
    const sv = info.state;
    const dormant = sv.fuel <= 0;
    const fuelFrac = Math.max(0, Math.min(1, sv.fuel / FUEL_MAX_H));
    const night = L.night;

    // Sky.
    const sg = ctx.createLinearGradient(0, SKY_TOP, 0, HORIZON + 10);
    sg.addColorStop(0, rgb(L.top.map((v) => Math.round(v * 0.8))));
    sg.addColorStop(0.45, rgb(L.top));
    sg.addColorStop(1, rgb(L.bot));
    ctx.fillStyle = sg;
    ctx.fillRect(-10, SKY_TOP - 10, W + 20, HORIZON - SKY_TOP + 40);
    if (night > 0.3) {
      for (const [sx, sy, sr, ph] of stars) {
        ctx.fillStyle = `rgba(255,250,235,${(night - 0.3) * (0.5 + 0.5 * Math.sin(t * 1.3 + ph))})`;
        ctx.fillRect(sx, sy, sr, sr);
      }
    }
    // Sun or moon on an arc across the sky.
    const h = info.hour;
    if (h > 5.5 && h < 19.2) {
      const k = (h - 5.5) / (19.2 - 5.5);
      const sx = 180 + k * 1240;
      const sy = HORIZON - Math.sin(k * Math.PI) * 330 + 10;
      const sun = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
      sun.addColorStop(0, 'rgba(255,240,200,0.95)');
      sun.addColorStop(0.2, 'rgba(255,210,150,0.6)');
      sun.addColorStop(1, 'rgba(255,180,120,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(sx - 90, sy - 90, 180, 180);
    } else {
      const k = ((h + 24 - 19.2) % 24) / 10.3;
      const mx = 220 + k * 1160;
      const my = HORIZON - Math.sin(Math.min(1, k) * Math.PI) * 280 + 20;
      dab(ctx, mx, my, 14, 14, 0, 'rgba(240,236,220,0.9)');
      dab(ctx, mx + 5, my - 3, 12, 12, 0, rgb(L.top, 0.85));
    }
    // Soft streaks of cloud.
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 430 + t * 3) % (W + 400)) - 200;
      const cy = 120 + i * 60;
      dab(ctx, cx, cy, 160, 10, 0, rgb(mix('#fff4e6', '#7a6aa0', night), 0.18));
      dab(ctx, cx + 60, cy + 8, 110, 7, 0, rgb(mix('#ffe0c0', '#6a5a90', night), 0.15));
    }

    // The painted land.
    ctx.drawImage(land, 0, 0, W, H);

    // Windmill blades turn slowly.
    const spin = t * 0.6;
    ctx.save();
    ctx.translate(MILL.x, MILL.hubY);
    for (let k = 0; k < 12; k++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.fillStyle = k % 4 === 0 ? '#8a5a3a' : '#c9c2b0';
      ctx.beginPath();
      const a = spin;
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a - 0.12) * 46, Math.sin(a - 0.12) * 46);
      ctx.lineTo(Math.cos(a + 0.08) * 46, Math.sin(a + 0.08) * 46);
      ctx.closePath();
      ctx.fill();
    }
    dab(ctx, 0, 0, 6, 6, 0, '#4a4040');
    ctx.restore();

    // Crops.
    sv.plots.forEach((p, i) => drawPlot(ctx, p, i, t, night, info.selected === i, info.now));

    // Reactor face.
    drawFace(ctx, t, dormant, fuelFrac);

    // Steam puffs, or sleepy "z"s when dormant.
    if (t - lastPuff > (dormant ? 1.6 : 0.9)) {
      lastPuff = t;
      puffs.push({ x: REACTOR.x + 36, y: REACTOR.base - REACTOR.h - 26, born: t, z: dormant });
    }
    while (puffs.length && t - puffs[0].born > 4) puffs.shift();
    for (const pf of puffs) {
      const age = t - pf.born;
      const a = Math.max(0, 1 - age / 4);
      if (pf.z) {
        ctx.fillStyle = `rgba(240,230,210,${a * 0.9})`;
        ctx.font = `bold ${10 + age * 4}px Georgia, serif`;
        ctx.fillText('z', pf.x + age * 10 + Math.sin(age * 2) * 4, pf.y - age * 16);
      } else {
        dab(ctx, pf.x + age * 6, pf.y - age * 18, 5 + age * 5, 4 + age * 4, 0, `rgba(235,230,220,${a * 0.35})`);
      }
    }

    // Time-of-day tint, fading in below the sky.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const tg = ctx.createLinearGradient(0, HORIZON - 140, 0, HORIZON + 10);
    tg.addColorStop(0, rgb(L.tint, 0));
    tg.addColorStop(1, rgb(L.tint, L.ts));
    ctx.fillStyle = tg;
    ctx.fillRect(-10, HORIZON - 140, W + 20, 150);
    ctx.fillStyle = rgb(L.tint, L.ts);
    ctx.fillRect(-10, HORIZON + 10, W + 20, H);
    ctx.restore();

    // Glows: additive light on top of the tinted scene.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.9 + 0.1 * Math.sin(t * 1.7);
    if (!dormant) {
      const amber = (0.16 + 0.42 * night) * pulse * (0.4 + 0.6 * fuelFrac);
      const rg = ctx.createRadialGradient(VENT.x, VENT.y, 10, VENT.x, VENT.y, 420);
      rg.addColorStop(0, `rgba(255,170,70,${amber})`);
      rg.addColorStop(0.35, `rgba(255,130,50,${amber * 0.45})`);
      rg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(VENT.x - 420, VENT.y - 420, 840, 840);
      ctx.fillStyle = `rgba(255,190,90,${0.6 + 0.3 * pulse})`;
      roundRect(ctx, VENT.x - 26, VENT.y - 4, 52, 8, 4);
      ctx.fill();
    }
    // Crop glow, stronger at dusk and night.
    sv.plots.forEach((p, i) => {
      if (!p.crop) return;
      const c = CROPS[p.crop];
      const f = Math.min(1, p.growth / c.growH);
      const strength = (0.05 + 0.35 * night) * f * (isRipe(p) ? 1.4 : 0.7) * (dormant ? 0.3 : 1);
      const [cx, cy] = plotCentre(i);
      const gg = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, 110);
      const gc = hex(c.glow);
      gg.addColorStop(0, rgb(gc, strength * (0.9 + 0.1 * Math.sin(t * 2 + i))));
      gg.addColorStop(1, rgb(gc, 0));
      ctx.fillStyle = gg;
      ctx.fillRect(cx - 110, cy - 120, 220, 220);
    });
    // House windows at night.
    if (night > 0.35) {
      HOUSE_WINDOWS.forEach(([wx, wy, ww, wh]) => {
        const a = (night - 0.35) * 1.2;
        ctx.fillStyle = `rgba(255,200,110,${a * 0.85})`;
        ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        const wg = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, 70);
        wg.addColorStop(0, `rgba(255,190,100,${a * 0.4})`);
        wg.addColorStop(1, 'rgba(255,190,100,0)');
        ctx.fillStyle = wg;
        ctx.fillRect(wx - 70, wy - 70, ww + 140, wh + 140);
      });
    }
    // Drifting spores.
    for (const s of spores) {
      const x = s.x + Math.sin(t * s.sp + s.ph) * 30;
      const y = s.y - ((t * 6 * s.sp + s.ph * 50) % 260) + 100;
      const a = (0.15 + 0.75 * night) * (dormant ? 0.3 : 1) * (0.6 + 0.4 * Math.sin(t * 3 + s.ph));
      const sg2 = ctx.createRadialGradient(x, y, 0, x, y, s.s * 5);
      sg2.addColorStop(0, rgb(hex(s.c), a));
      sg2.addColorStop(1, rgb(hex(s.c), 0));
      ctx.fillStyle = sg2;
      ctx.fillRect(x - s.s * 5, y - s.s * 5, s.s * 10, s.s * 10);
    }
    ctx.restore();

    // Daylight dust motes drifting on the wind.
    const dustA = (1 - night) * 0.5 + (dormant ? 0.35 : 0);
    for (const d of dust) {
      const x = (d.x + t * d.sp) % W;
      const y = d.y + Math.sin(t * 0.7 + d.ph) * 6;
      ctx.fillStyle = `rgba(250,225,190,${dustA * (0.4 + 0.4 * Math.sin(t + d.ph))})`;
      ctx.fillRect(x, y, d.s, d.s);
    }

    // Dormant: the colour drains and dust settles.
    if (dormant) {
      ctx.save();
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = 'rgba(128,128,128,0.55)';
      ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.restore();
      ctx.fillStyle = 'rgba(190,160,120,0.16)';
      ctx.fillRect(-10, -10, W + 20, H + 20);
    }

    // Wake-up flash after refuelling.
    if (info.wakeAt && t - info.wakeAt < 2.5) {
      const k = (t - info.wakeAt) / 2.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wg = ctx.createRadialGradient(VENT.x, VENT.y, 10, VENT.x, VENT.y, 200 + k * 900);
      wg.addColorStop(0, `rgba(255,190,90,${0.6 * (1 - k)})`);
      wg.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.restore();
    }

    function drawFace(c, tt, sleeping, frac) {
      if (tt > blinkAt + 0.18) blinkAt = tt + 3 + ((tt * 7.3) % 4);
      const blinking = tt > blinkAt && tt < blinkAt + 0.18;
      REACTOR_EYES.forEach(([ex, ey], k) => {
        // Dial face and needle (needle shows fuel).
        dab(c, ex, ey, 16, 16, 0, '#efe6cc');
        c.strokeStyle = 'rgba(60,50,40,0.6)';
        c.lineWidth = 1;
        for (let m = 0; m <= 4; m++) {
          const a = Math.PI * (0.85 + m * 0.325);
          c.beginPath();
          c.moveTo(ex + Math.cos(a) * 12, ey + Math.sin(a) * 12);
          c.lineTo(ex + Math.cos(a) * 15, ey + Math.sin(a) * 15);
          c.stroke();
        }
        const na = Math.PI * (0.85 + frac * 1.3) + Math.sin(tt * 3 + k) * 0.03;
        c.strokeStyle = '#a8302a';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(ex, ey);
        c.lineTo(ex + Math.cos(na) * 12, ey + Math.sin(na) * 12);
        c.stroke();
        dab(c, ex, ey, 2.5, 2.5, 0, '#3e3a34');
        // Eyelid: half-closed and content when running, shut when dormant.
        const lid = sleeping ? 1 : blinking ? 1 : 0.38;
        c.save();
        c.beginPath();
        c.arc(ex, ey, 18.5, 0, Math.PI * 2);
        c.clip();
        c.fillStyle = '#6e7a76';
        c.fillRect(ex - 20, ey - 20, 40, 38 * lid);
        c.strokeStyle = '#3e423e';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(ex - 20, ey - 20 + 38 * lid);
        c.lineTo(ex + 20, ey - 20 + 38 * lid);
        c.stroke();
        c.restore();
      });
    }
  }

  return { draw };
}

function drawPlot(ctx, p, i, t, night, selected, gameNow) {
  const plot = PLOTS[i];
  const shape = () => {
    ctx.beginPath();
    plot.quad.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  if (p.crop && p.wetUntil > gameNow) {
    ctx.fillStyle = 'rgba(30,30,50,0.28)';
    shape();
    ctx.fill();
  }
  if (selected) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,240,200,${0.6 + 0.3 * Math.sin(t * 4)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    shape();
    ctx.stroke();
    ctx.restore();
  }
  if (!p.crop) return;
  const c = CROPS[p.crop];
  const f = Math.min(1, p.growth / c.growH);
  const ripe = f >= 1;
  const spots = [[0.2, 0.32], [0.5, 0.3], [0.8, 0.32], [0.22, 0.78], [0.5, 0.76], [0.78, 0.78]];
  for (let k = 0; k < spots.length; k++) {
    const [x, y] = plotPoint(plot, spots[k][0], spots[k][1]);
    const s = (0.75 + (y - 598) / 190 * 0.35) * (0.25 + 0.75 * Math.min(1, f * 1.15));
    const sway = Math.sin(t * 1.2 + i * 2 + k) * 0.06;
    drawPlant(ctx, p.crop, c, x, y, s, f, ripe, sway, night, t + k);
  }
}

function drawPlant(ctx, id, c, x, y, s, f, ripe, sway, night, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  // Shadow.
  dab(ctx, 0, 1, 12 * s, 3 * s, 0, 'rgba(20,10,5,0.35)');
  const leaf = hex(c.leaf);
  const leafLight = mix(c.leaf, '#d8e8a0', 0.35);
  const fruit = hex(c.fruit);
  if (f < 0.12) {
    // A seedling: two little leaves.
    dab(ctx, -3 * s, -5 * s, 4 * s, 2 * s, -0.6, rgb(leafLight));
    dab(ctx, 3 * s, -5 * s, 4 * s, 2 * s, 0.6, rgb(leafLight));
    ctx.restore();
    return;
  }
  if (id === 'sparkbeet') {
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.38;
      dab(ctx, Math.cos(a) * 10 * s, -8 * s + Math.sin(a) * 12 * s, 11 * s, 4 * s, a, rgb(k % 2 ? leaf : leafLight, 0.95));
      ctx.strokeStyle = rgb(fruit, 0.7);
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(0, -2 * s);
      ctx.lineTo(Math.cos(a) * 18 * s, -8 * s + Math.sin(a) * 20 * s);
      ctx.stroke();
    }
    if (f > 0.5) {
      dab(ctx, 0, -1 * s, 7 * s * f, 6 * s * f, 0, rgb(fruit));
      dab(ctx, -2 * s, -3 * s, 2.5 * s * f, 2 * s * f, 0, 'rgba(255,200,220,0.7)');
    }
  } else if (id === 'duskspud') {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      dab(ctx, Math.cos(a) * 9 * s, -10 * s + Math.sin(a) * 6 * s, 8 * s, 5 * s, a, rgb(k % 3 ? leaf : leafLight, 0.95));
    }
    dab(ctx, 0, -14 * s, 9 * s, 6 * s, 0, rgb(leafLight, 0.9));
    if (f > 0.45) {
      for (let k = 0; k < 4; k++) {
        const fx = (k - 1.5) * 6 * s;
        const fy = -18 * s - (k % 2) * 4 * s;
        dab(ctx, fx, fy, 2.6 * s, 2.6 * s, 0, rgb(fruit, 0.95));
        if (ripe) dab(ctx, fx, fy, 4.5 * s, 4.5 * s, 0, `rgba(255,220,130,${0.25 + 0.35 * night})`);
      }
    }
  } else {
    // Lantern gourd: a vine and a big ribbed gourd.
    ctx.strokeStyle = rgb(leaf);
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -2 * s);
    ctx.quadraticCurveTo(0, -18 * s, 14 * s, -4 * s);
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      dab(ctx, (k - 2.5) * 6 * s, -10 * s - Math.sin(k) * 6 * s, 7 * s, 5 * s, k, rgb(k % 2 ? leaf : leafLight, 0.95));
    }
    if (f > 0.35) {
      const r = 11 * s * Math.min(1, (f - 0.3) * 1.5);
      dab(ctx, 2 * s, -r * 0.8, r * 1.1, r * 0.9, 0, rgb(fruit));
      ctx.strokeStyle = 'rgba(120,60,20,0.45)';
      ctx.lineWidth = 1;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(2 * s + k * r * 0.4, -r * 0.8, r * 0.35, r * 0.88, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      dab(ctx, -r * 0.3, -r * 1.1, r * 0.3, r * 0.2, -0.5, 'rgba(255,230,180,0.6)');
      if (ripe) dab(ctx, 2 * s, -r * 0.8, r * 0.6, r * 0.5, 0, `rgba(200,255,120,${0.15 + 0.5 * night})`);
    }
  }
  if (ripe) {
    // A little sparkle so ripe crops stand out.
    const tw = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(255,250,220,${0.5 + 0.4 * tw})`;
    ctx.beginPath();
    const sx = 10 * s;
    const sy = -26 * s;
    const r = 3 + tw * 2;
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx + r * 0.3, sy);
    ctx.lineTo(sx, sy + r);
    ctx.lineTo(sx - r * 0.3, sy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
