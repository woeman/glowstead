// Sculpts the farmer offline, like modelling in clay: her body, face and hands are built from smooth
// shapes blended together (signed distance fields), turned into a mesh (surface nets), painted
// with vertex colours, and given bone weights so the game can move her. Writes art/models/farmer.bin.
//
//   node tools/sculpt_farmer.mjs
//
// The game reads the file in js/world/sculpt.js. Units are metres; she faces +z, feet at y = 0.
import { writeFileSync, mkdirSync } from 'node:fs';

// ---------------------------------------------------------------- shape helpers
const { sqrt, abs, min, max, sin, cos, exp, atan2, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const len = (x, y, z) => sqrt(x * x + y * y + z * z);
function smin(a, b, k) { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
const smax = (a, b, k) => -smin(-a, -b, k);

function sphere(x, y, z, c, r) { return len(x - c[0], y - c[1], z - c[2]) - r; }
function ellipsoid(x, y, z, c, r) {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2];
  const k0 = len(px, py, pz), k1 = len(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
}
// A cone with rounded ends between points a and b (radius r1 at a, r2 at b). Inigo Quilez's formula.
function cone(x, y, z, a, b, r1, r2) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = x - a[0], pay = y - a[1], paz = z - a[2];
  const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
  const xvx = pax * l2 - bax * yy, xvy = pay * l2 - bay * yy, xvz = paz * l2 - baz * yy;
  const x2 = xvx * xvx + xvy * xvy + xvz * xvz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
}
function rbox(x, y, z, c, b, r) {
  const qx = abs(x - c[0]) - b[0], qy = abs(y - c[1]) - b[1], qz = abs(z - c[2]) - b[2];
  return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, max(qy, qz)), 0) - r;
}
// A ring round the y axis through centre c.
function ringY(x, y, z, c, R, r) { const q = sqrt((x - c[0]) ** 2 + (z - c[2]) ** 2) - R; return sqrt(q * q + (y - c[1]) ** 2) - r; }
// A ring round the segment a-b at fraction f (for cuffs on sloping limbs).
function ringOn(x, y, z, a, b, f, R, r) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = len(dx, dy, dz);
  const ux = dx / L, uy = dy / L, uz = dz / L;
  const cx = a[0] + dx * f, cy = a[1] + dy * f, cz = a[2] + dz * f;
  const px = x - cx, py = y - cy, pz = z - cz;
  const h = px * ux + py * uy + pz * uz;
  const rad = len(px - ux * h, py - uy * h, pz - uz * h) - R;
  return sqrt(rad * rad + h * h) - r;
}
// Where p sits along segment a-b (0 to 1).
function along(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  return clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
}

// Smooth value noise, for sun spots, stains and wear.
function hash(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---------------------------------------------------------------- the skeleton (rest pose)
export const BONES = [
  ['root', -1, [0, 0, 0]],
  ['hips', 0, [0, 0.93, 0]],
  ['torso', 1, [0, 0.95, 0]],
  ['neck', 2, [0, 1.4, -0.01]],
  ['head', 3, [0, 1.46, 0.0]],
  ['shR', 2, [-0.165, 1.338, -0.012]],
  ['elR', 5, [-0.19, 1.075, -0.022]],
  ['shL', 2, [0.165, 1.338, -0.012]],
  ['elL', 7, [0.19, 1.075, -0.022]],
  ['hipR', 1, [-0.094, 0.9, 0]],
  ['kneeR', 9, [-0.086, 0.49, 0.012]],
  ['hipL', 1, [0.094, 0.9, 0]],
  ['kneeL', 11, [0.086, 0.49, 0.012]],
];
const B = Object.fromEntries(BONES.map(([n], i) => [n, i]));
const P = Object.fromEntries(BONES.map(([n, , p]) => [n, p]));

// Limb landmarks, side s = -1 (her right, toward -x) or +1.
const L = (s) => ({
  sh: [s * 0.165, 1.338, -0.012], el: [s * 0.19, 1.075, -0.022], wr: [s * 0.202, 0.835, 0.0],
  hip: [s * 0.094, 0.9, 0], knee: [s * 0.086, 0.49, 0.012], ank: [s * 0.08, 0.115, -0.005],
});

// ---------------------------------------------------------------- materials (paint kinds)
// Each painted point gets a colour, a roughness and a detail mix: [canvas weave, denim twill, skin, cotton].
const C = {
  shirt: hex('#a69a88'), shirtShade: hex('#887c6c'), sweat: hex('#857262'),
  skin: hex('#b5856a'), skinSun: hex('#a07058'), skinPale: hex('#c09478'), blush: hex('#b86a5a'), lip: hex('#a0605a'),
  apron: hex('#5c4834'), apronDark: hex('#3e3024'), soil: hex('#33261a'), stitch: hex('#9a8a70'),
  denim: hex('#3a4446'), denimPale: hex('#56605e'), denimDark: hex('#2a3234'), patch: hex('#4e4a3a'),
  boot: hex('#6a5038'), bootDark: hex('#3a2a1e'), sole: hex('#2a221c'), lace: hex('#c8b890'),
  belt: hex('#4a3422'), buckle: hex('#b08a48'), hair: hex('#3a2a20'), hairDark: hex('#1e1612'), hairPale: hex('#6a4e38'),
  brow: hex('#2e221a'), nail: hex('#c8a090'),
  batik: hex('#8a5530'), batikDark: hex('#3a2416'), batikPale: hex('#c8a46e'),
};

// ---------------------------------------------------------------- her body (everything below the collar)
// Returns the distance and, if asked, which part won (for paint and bone weights).
const Ls = { [-1]: L(-1), [1]: L(1) };
// The torso on its own (pelvis to neck), for the body and for laying the apron and straps on.
function torsoD(x, y, z) {
  const ax = abs(x);
  const pelvis = ellipsoid(x, y, z, [0, 0.925, -0.005], [0.165, 0.125, 0.112]);
  const waist = ellipsoid(x, y, z, [0, 1.04, 0.0], [0.132, 0.12, 0.1]);
  const ribs = ellipsoid(x, y, z, [0, 1.2, -0.005], [0.148, 0.15, 0.106]);
  const bust = ellipsoid(ax, y, z, [0.064, 1.19, 0.058], [0.068, 0.06, 0.058]);
  const yoke = cone(x, y, z, [-0.135, 1.326, -0.018], [0.135, 1.326, -0.018], 0.05, 0.05);
  const trap = ellipsoid(x, y, z, [0, 1.36, -0.025], [0.105, 0.05, 0.065]);
  let torso = smin(pelvis, waist, 0.09);
  torso = smin(torso, ribs, 0.1);
  torso = smin(torso, bust, 0.06);
  torso = smin(torso, yoke, 0.07);
  torso = smin(torso, trap, 0.05);
  const fold = (sin(atan2(x, z) * 9 + y * 20) * 0.5 + 0.5) * smooth(1.13, 1.03, y) * smooth(0.97, 1.02, y);
  torso += -fold * 0.003;
  const neck = cone(x, y, z, [0, 1.34, -0.012], [0, 1.47, -0.008], 0.054, 0.046);
  return { torso: smin(torso, neck, 0.03), pelvis, waist, ribs, bust, yoke, trap, neck };
}
// Hips and legs on their own, for hanging the apron skirt in front of them.
function lowerD(x, y, z) {
  const l = Ls[x < 0 ? -1 : 1];
  const pelvis = ellipsoid(x, y, z, [0, 0.925, -0.005], [0.165, 0.125, 0.112]);
  const thigh = cone(x, y, z, l.hip, l.knee, 0.087, 0.058);
  const shin = cone(x, y, z, l.knee, l.ank, 0.057, 0.05);
  return smin(pelvis, smin(thigh, shin, 0.04), 0.06);
}
function body(x, y, z, info) {
  const sx = x < 0 ? -1 : 1, l = Ls[sx];
  const ax = abs(x);
  const T = torsoD(x, y, z);
  const torso = T.torso, pelvis = T.pelvis, neck = T.neck;

  // Arms: loose sleeves to the elbow with a rolled cuff, then bare forearms.
  const upper = cone(x, y, z, l.sh, l.el, 0.048, 0.045);
  const fu = along(x, y, z, l.sh, l.el);
  const creases = sin(fu * 30 + ax * 40) * 0.0025 * smooth(0.45, 0.9, fu);
  const sleeve = upper + creases;
  const cuff = ringOn(x, y, z, l.sh, l.el, 0.97, 0.043, 0.015);
  const fore = cone(x, y, z, l.el, l.wr, 0.038, 0.027);
  const arm = smin(smin(sleeve, cuff, 0.012), fore, 0.02);

  // Legs: loose canvas jeans, a turned-up cuff, solid boots.
  const thigh = cone(x, y, z, l.hip, l.knee, 0.087, 0.058);
  const shin = cone(x, y, z, l.knee, l.ank, 0.057, 0.05);
  const fl = along(x, y, z, l.hip, l.ank);
  const jeanFold = (sin(y * 55 + sx * 1.7) * 0.0022) * (smooth(0.42, 0.55, y) * smooth(0.6, 0.5, y) + smooth(0.3, 0.17, y));
  let leg = smin(thigh, shin, 0.04) + jeanFold;
  const jcuff = ringY(x, y, z, [l.ank[0], 0.155, l.ank[2] + 0.002], 0.05, 0.016);
  leg = smin(leg, jcuff, 0.01);
  const shaft = cone(x, y, z, [l.ank[0], 0.165, l.ank[2]], [l.ank[0], 0.05, 0.005], 0.05, 0.054);
  const foot = rbox(x, y, z, [l.ank[0], 0.05, 0.05], [0.026, 0.02, 0.085], 0.028);
  const toe = ellipsoid(x, y, z, [l.ank[0], 0.04, 0.13], [0.05, 0.036, 0.05]);
  const boot = smin(smin(shaft, foot, 0.04), toe, 0.03);
  const sole = rbox(x, y, z, [l.ank[0], 0.012, 0.05], [0.042, 0.004, 0.115], 0.009);
  const shoe = min(boot, sole);
  const crotch = smin(leg, pelvis, 0.06);
  // Belt at the waist, mostly hidden under the apron but showing at the sides and back.
  const belt = max(abs(y - 0.99) - 0.02, ellipsoid(x, y, z, [0, 0.99, -0.004], [0.17, 0.06, 0.127]));
  // Her batik scarf: wound loosely round her neck, knotted at the front with the ends tucked in.
  const sa = atan2(x, z);
  const scarfFold = sin(sa * 7 + y * 70) * 0.004 + sin(sa * 13) * 0.002;
  let scarf = ringY(x, y, z, [0, 1.392, -0.008], 0.058, 0.026) + scarfFold;
  scarf = smin(scarf, ringY(x, y, z, [0, 1.36, 0.0], 0.068, 0.022) + scarfFold, 0.02);
  scarf = smin(scarf, ellipsoid(x, y, z, [0.006, 1.35, 0.068], [0.034, 0.032, 0.024]) + scarfFold * 0.5, 0.02);
  scarf = smin(scarf, cone(x, y, z, [0.008, 1.34, 0.075], [0.016, 1.27, 0.095], 0.022, 0.013) + scarfFold * 0.5, 0.015);

  let d = smin(torso, crotch, 0.03);
  d = smin(d, arm, 0.035);
  d = min(d, shoe);
  d = min(d, belt);
  d = min(d, scarf);
  if (!info) return d;

  const parts = [['torso', torso], ['arm', arm], ['leg', leg], ['shoe', shoe], ['belt', belt], ['scarf', scarf]];
  let best = parts[0];
  for (const p of parts) if (p[1] < best[1]) best = p;
  info.part = best[0];
  info.sx = sx;
  info.fu = fu;
  info.fl = fl;
  info.soleD = sole;
  info.foreD = fore;
  info.cuffD = cuff;
  info.jcuffD = jcuff;
  info.neckD = neck;
  info.bones = {
    hips: min(pelvis, belt),
    torso: min(T.waist, T.ribs, T.bust, T.yoke, T.trap),
    neck: min(neck, scarf),
    [sx < 0 ? 'shR' : 'shL']: sleeve,
    [sx < 0 ? 'elR' : 'elL']: fore,
    [sx < 0 ? 'hipR' : 'hipL']: thigh,
    [sx < 0 ? 'kneeR' : 'kneeL']: min(shin, shoe),
  };
  return d;
}

function paintBody(x, y, z, info) {
  const sx = info.sx, ax = abs(x);
  const n = fbm(x * 9, y * 9, z * 9);
  const grime = fbm(x * 3 + 4, y * 3, z * 3);
  let col, rough = 0.9, det = [0, 0, 0, 1], glow = 0;
  switch (info.part) {
    case 'scarf': {
      // Batik: wax-resist flowers and dots in cream and dark brown on rust, crinkled by the folds.
      const a = atan2(x, z) * 6, b = y * 90;
      const motif = sin(a * 1.0 + sin(b * 0.5) * 1.2) * sin(b + cos(a * 1.7) * 1.4);
      col = mixc(C.batik, hex('#a0683a'), n * 0.5);
      if (motif > 0.55) col = mixc(col, C.batikPale, 0.75);
      else if (motif < -0.6) col = mixc(col, C.batikDark, 0.8);
      if (noise(a * 3, b * 0.6, 3) > 0.78) col = mixc(col, C.batikDark, 0.6);
      rough = 0.85;
      det = [0, 0, 0, 1];
      break;
    }
    case 'torso': case 'arm': {
      if (info.part === 'torso' && y < 0.985) {
        // Below the belt: the seat of her jeans, with back pockets.
        col = mixc(C.denim, C.denimPale, smooth(0.5, 0.8, n) * 0.4);
        if (z < -0.06 && abs(ax - 0.07) < 0.045 && y > 0.86 && y < 0.95) {
          col = mixc(col, C.denimDark, 0.35);
        }
        rough = 0.92;
        det = [0, 1, 0, 0];
        break;
      }
      // Shirt, with sun-faded shoulders, a darker underarm and dust; skin at the open neck and forearms.
      col = mixc(C.shirt, C.shirtShade, smooth(0.45, 0.75, n) * 0.6);
      col = mixc(col, C.sweat, smooth(0.55, 0.85, grime) * 0.5 * smooth(1.25, 1.05, y));
      if (info.part === 'arm' && info.cuffD < 0.004) col = mixc(C.shirtShade, C.shirt, 0.4 + n * 0.3);
      // Bare forearms below the rolled cuff.
      const bare = info.part === 'arm' && info.foreD < info.cuffD - 0.002 && info.fu > 0.96;
      // The open collar: a V of sun-browned skin, edged with the collar's fold.
      const vee = z > 0 && ax < (y - 1.29) * 0.75 && y > 1.29;
      const neckSkin = info.neckD < 0.002 && y > 1.39;
      if (bare || vee || neckSkin) {
        col = mixc(C.skin, C.skinSun, smooth(0.4, 0.8, n) * 0.5);
        if (bare) col = mixc(col, C.skinSun, 0.2);
        rough = 0.6;
        det = [0, 0, 1, 0];
        // The glow in her veins: strongest at the wrists and the neck.
        glow = bare ? 0.12 + smooth(0.98, 0.86, y) * 0.8 : 0.7;
      } else {
        const collarEdge = z > 0 && y > 1.27 && abs(ax - (y - 1.29) * 0.75) < 0.012;
        if (collarEdge) col = mixc(col, C.shirtShade, 0.7);
        // Buttons down the placket where it shows above the bib.
        if (z > 0.08 && ax < 0.006 && y > 1.3 && y < 1.34) col = hex('#ece6d6');
      }
      break;
    }
    case 'leg': {
      col = mixc(C.denim, C.denimPale, smooth(0.5, 0.8, n) * 0.5);
      // Faded thighs and knees, worn from kneeling, a patch on her left knee, dusty shins.
      const knee = len(x - sx * 0.086, y - 0.49, z - 0.06);
      col = mixc(col, C.denimPale, smooth(0.1, 0.03, knee) * 0.6);
      if (sx > 0 && abs(x - 0.09) < 0.04 && abs(y - 0.48) < 0.05 && z > 0.02) {
        col = mixc(C.patch, C.apronDark, n * 0.3);
        if (abs(abs(x - 0.09) - 0.036) < 0.004 || abs(abs(y - 0.48) - 0.046) < 0.004) col = C.stitch;
      }
      col = mixc(col, hex('#8a6a4a'), smooth(0.35, 0.15, y) * 0.35 + smooth(0.6, 0.85, grime) * 0.2);
      if (info.jcuffD < 0.003) col = mixc(C.denimPale, C.denim, 0.3);
      rough = 0.92;
      det = [0, 1, 0, 0];
      break;
    }
    case 'shoe': {
      col = mixc(C.boot, C.bootDark, smooth(0.4, 0.8, n) * 0.6);
      // Scuffed toes, dust, laces up the front, a dark sole.
      col = mixc(col, hex('#9a7a5a'), smooth(0.6, 0.9, grime) * 0.4 + (z > 0.12 ? 0.15 : 0));
      if (z > 0.03 && ax > abs(sx * 0.08) - 0.02 && abs(ax - 0.08) < 0.018 && y > 0.06 && y < 0.165 && ((y * 70) % 1) < 0.35) col = C.lace;
      if (info.soleD < 0.002 || y < 0.022) col = C.sole;
      rough = 0.7;
      det = [0, 0, 0.5, 0];
      break;
    }
    case 'belt': {
      col = mixc(C.belt, hex('#2e2016'), n * 0.4);
      rough = 0.6;
      det = [0, 0, 0.5, 0];
      break;
    }
  }
  return { col, rough, det, glow };
}

// ---------------------------------------------------------------- her head (and the grey bob under her hat)
// In head-bone space (head bone at the origin, rest pose).
const HY = 1.46;
function head(x, y, z, info) {
  y += HY; // work in world heights, it's easier to read
  const ax = abs(x);
  const cran = ellipsoid(x, y, z, [0, 1.588, -0.008], [0.077, 0.094, 0.096]);
  const face = ellipsoid(x, y, z, [0, 1.535, 0.022], [0.061, 0.076, 0.071]);
  const jaw = cone(x, y, z, [-0.032, 1.494, 0.008], [0.032, 1.494, 0.008], 0.022, 0.022);
  const chin = ellipsoid(x, y, z, [0, 1.474, 0.064], [0.021, 0.019, 0.02]);
  const cheek = sphere(ax, y, z, [0.044, 1.55, 0.06], 0.022);
  const cheekFat = sphere(ax, y, z, [0.028, 1.518, 0.066], 0.015);
  const brow = cone(ax, y, z, [0.0, 1.586, 0.08], [0.045, 1.588, 0.07], 0.014, 0.012);
  let d = smin(cran, face, 0.05);
  d = smin(d, jaw, 0.04);
  d = smin(d, chin, 0.025);
  d = smin(d, cheek, 0.03);
  d = smin(d, cheekFat, 0.025);
  d = smin(d, brow, 0.02);
  // Eye sockets, then lids around the eyeballs (the eyeballs themselves are separate spheres).
  const eyeC = [0.031, 1.563, 0.072];
  const socket = sphere(ax, y, z, [0.031, 1.566, 0.088], 0.019);
  d = smax(d, -socket, 0.012);
  const lidR = 0.0146;
  const eyeD = sphere(ax, y, z, eyeC, lidR);
  const upper = max(eyeD, -(y - (eyeC[1] + 0.0014 + (ax - eyeC[0]) * 0.05)));
  const lower = max(eyeD, (y - (eyeC[1] - 0.0056)));
  d = smin(d, upper, 0.006);
  d = smin(d, lower, 0.005);
  // Nose: a straight bridge, a rounded tip and the wings either side.
  const nose = cone(x, y, z, [0, 1.572, 0.083], [0, 1.527, 0.101], 0.0064, 0.0092);
  const ala = sphere(ax, y, z, [0.0108, 1.521, 0.095], 0.0072);
  d = smin(d, nose, 0.014);
  d = smin(d, ala, 0.007);
  d = smax(d, -sphere(ax, y, z, [0.006, 1.513, 0.104], 0.0035), 0.003);
  // Mouth: lips curved into a warm smile, the corners tucked up, laugh lines beside.
  const by = y - 9 * x * x; // bend for the smile
  const upLip = ellipsoid(x, by, z, [0, 1.4985, 0.086], [0.02, 0.0062, 0.0076]);
  const loLip = ellipsoid(x, by, z, [0, 1.4905, 0.0835], [0.018, 0.0078, 0.0078]);
  d = smin(d, upLip, 0.006);
  d = smin(d, loLip, 0.006);
  d = smax(d, -ellipsoid(x, by, z, [0, 1.4945, 0.091], [0.02, 0.0013, 0.011]), 0.002);
  // Ears.
  const ear = ellipsoid(ax, y, z, [0.077, 1.556, -0.006], [0.011, 0.029, 0.019]);
  d = smin(d, ear, 0.012);
  // Neck, up into the skull.
  const neck = cone(x, y, z, [0, 1.38, -0.012], [0, 1.53, -0.022], 0.05, 0.045);
  d = smin(d, neck, 0.03);
  // Hair: dark and shoulder-length, blown about by the wind (more of it streams to her left).
  const blow = smooth(1.6, 1.4, y);
  const hx = x - blow * 0.05 - blow * blow * 0.03;
  const ahx = abs(hx);
  const sa2 = atan2(hx, -z);
  const strands = sin(sa2 * 60 + y * 25) * 0.0012 + sin(sa2 * 19 + y * 9) * 0.0025 + (noise(sa2 * 5, y * 14, 1) - 0.5) * 0.009 * blow;
  const crown = ellipsoid(x, y, z, [0, 1.59, -0.014], [0.09, 0.106, 0.106]);
  const fall = cone(hx, y, z, [0, 1.56, -0.035], [0, 1.43, -0.045], 0.088, 0.075);
  const sides = ellipsoid(ahx, y, z, [0.068, 1.49, -0.005], [0.03, 0.085, 0.06]);
  // A side-swept fringe: a soft roll of hair from her right temple across the brow to the left,
  // so the forehead isn't bare and the hairline has a thick, rounded edge rather than a sliver.
  const fringe = cone(x, y, z, [0.07, 1.656, 0.04], [-0.062, 1.622, 0.07], 0.011, 0.006);
  const part = ellipsoid(x, y, z, [0.012, 1.668, 0.034], [0.062, 0.02, 0.05]);
  let hairVol = smin(smin(crown, fall, 0.05), sides, 0.03) + strands;
  // Leave the face clear: cut away in front of it, below a soft hairline and fringe.
  const hairline = 1.628 - ax * ax * 3 + x * 0.06;
  const front = z - (0.028 + smooth(0.05, 0.08, ax) * 0.045 + max(0, y - hairline) * 2.2);
  let hairCut = smax(hairVol, front, 0.008);
  hairCut = smax(hairCut, 1.405 - y + (noise(hx * 60, z * 60, 2) - 0.5) * 0.03, 0.01);
  // The fringe sits over the forehead, so it joins after the face is cut clear.
  hairCut = smin(hairCut, smax(smin(fringe, part, 0.015) + strands * 0.4, -(cran + 0.001), 0.003), 0.012);
  // Keep it outside the skull.
  hairCut = smax(hairCut, -(cran + 0.002), 0.004);
  d = min(d, hairCut);
  if (!info) return d;
  info.hair = hairCut <= d + 1e-6 && hairCut < 0.002;
  info.neckOnly = neck < min(face, cran) - 0.002;
  info.lip = min(upLip, loLip);
  info.nose = min(nose, ala);
  info.ear = ear;
  info.neck = neck;
  return d;
}

function paintHead(x, y, z, info) {
  const wy = y + HY, ax = abs(x);
  const n = fbm(x * 30, wy * 30, z * 30);
  if (info.hair) {
    const strand = noise(atan2(x, -z) * 50, wy * 5, 0);
    let col = mixc(C.hairDark, C.hair, smooth(0.25, 0.7, strand));
    col = mixc(col, C.hairPale, smooth(0.72, 0.95, strand) * 0.5 * smooth(1.5, 1.64, wy));
    return { col, rough: 0.55, det: [0, 0, 0, 0.4], glow: 0 };
  }
  // Sun-browned, freckled skin, warmer on the nose and cheeks, paler under the jaw.
  let col = mixc(C.skin, C.skinSun, smooth(0.45, 0.85, n) * 0.25);
  const spots = noise(x * 160, wy * 160, z * 160);
  col = mixc(col, C.skinSun, smooth(0.78, 0.9, spots) * 0.3);
  const cheekBlush = smooth(0.03, 0.0, len(ax - 0.042, wy - 1.535, z - 0.068));
  col = mixc(col, C.blush, cheekBlush * 0.35);
  if (info.nose < 0.003 && wy < 1.54) col = mixc(col, C.blush, 0.3);
  col = mixc(col, C.skinPale, smooth(1.49, 1.44, wy) * 0.4);
  if (info.ear < 0.002) col = mixc(col, C.blush, 0.25);
  // Lips, eyebrows, the shadow in the creases.
  let rough = 0.58;
  if (info.lip < 0.0012 && z > 0.08) { col = mixc(C.lip, col, smooth(0.0, 0.0012, info.lip) * 0.6); rough = 0.4; }
  const browY = 1.583 + (ax - 0.03) * 0.04 - (ax - 0.03) ** 2 * 6;
  if (z > 0.06 && ax > 0.012 && ax < 0.052 && abs(wy - browY) < 0.0042 - (ax - 0.012) * 0.04) {
    col = mixc(col, C.brow, 0.75 + noise(x * 900, wy * 900, 0) * 0.25);
  }
  // Around the eyes: a little darker, a soft green cast from the glow in them.
  const eyeDist = len(ax - 0.031, wy - 1.563, z - 0.08);
  col = mixc(col, hex('#7a5a46'), smooth(0.022, 0.012, eyeDist) * 0.25);
  col = mixc(col, hex('#8aa070'), smooth(0.03, 0.012, eyeDist) * 0.12);
  // Glowing veins climb her neck to just under the jaw.
  const glow = info.neckOnly ? smooth(1.5, 1.4, wy) * 0.9 : smooth(1.5, 1.47, wy) * 0.4 * smooth(0.0, -0.02, -z);
  return { col, rough, det: [0, 0, 1, 0], glow };
}

// ---------------------------------------------------------------- her hands (in elbow-bone space)
function hand(s, curl) {
  const l = L(s);
  const E = l.el;
  // Built in world space at rest, then shifted to the elbow.
  const pts = (p) => p;
  const wr = l.wr;
  return {
    origin: E,
    d(x, y, z, info) {
      x += E[0]; y += E[1]; z += E[2];
      const lx = (x - wr[0]) * s; // + is outward, away from her body
      const palm = rbox(lx, y, z, [0.003, 0.785, 0.006], [0.0035, 0.038, 0.027], 0.0115);
      const wrist = cone(lx, y, z, [0.0, 0.86, 0.0], [0.002, 0.8, 0.004], 0.029, 0.026);
      let d = smin(palm, wrist, 0.015);
      // Fingers, two joints each, curling in toward the palm (-x).
      const F = [[0.024, 0.9, 0.0095], [0.008, 1.0, 0.0098], [-0.008, 0.95, 0.0092], [-0.022, 0.78, 0.0082]];
      let fingers = 1;
      for (const [fz, lenK, r] of F) {
        const k0 = [0.003, 0.738, fz];
        const k1 = [0.003 - 0.01 * curl, 0.738 - 0.043 * lenK, fz * 1.05];
        const k2 = [0.003 - 0.03 * curl, 0.738 - 0.043 * lenK - 0.03 * lenK * (1 - curl * 0.4), fz * 1.08];
        fingers = min(fingers, smin(cone(lx, y, z, k0, k1, r, r * 0.92), cone(lx, y, z, k1, k2, r * 0.92, r * 0.78), 0.004));
      }
      d = smin(d, fingers, 0.007);
      const t0 = [-0.006, 0.8, 0.026], t1 = [-0.012, 0.768, 0.041], t2 = [-0.02, 0.748, 0.045];
      const thumb = smin(cone(lx, y, z, t0, t1, 0.0125, 0.0105), cone(lx, y, z, t1, t2, 0.0105, 0.0088), 0.004);
      d = smin(d, thumb, 0.01);
      // Knuckles.
      d = smin(d, cone(lx, y, z, [0.008, 0.742, -0.024], [0.008, 0.742, 0.026], 0.008, 0.009), 0.01);
      if (info) { info.tip = y < 0.735 - 0.05 ? 1 : 0; info.fingers = fingers; }
      return d;
    },
    paint(x, y, z, info) {
      const wy = y + E[1];
      const n = fbm((x + E[0]) * 30, wy * 30, (z + E[2]) * 30);
      let col = mixc(C.skinSun, C.skin, smooth(0.3, 0.7, n) * 0.6);
      col = mixc(col, hex('#8a5a3e'), smooth(0.6, 0.85, n) * 0.3);
      // A little dirt under the nails and on the fingertips.
      if (wy < 0.69) col = mixc(col, hex('#7a5a40'), 0.25);
      return { col, rough: 0.6, det: [0, 0, 1, 0], glow: smooth(0.74, 0.84, wy) * 0.7 };
    },
  };
}

// ---------------------------------------------------------------- the apron, as real cloth panels
// The apron is made of thin panels laid over her (rather than sculpted), so its edges, hems and
// stitching come out crisp: each panel is a grid of points with a front, a back and an edge strip.
const torsoOnly = (x, y, z) => torsoD(x, y, z).torso;
const beltD = (x, y, z) => max(abs(y - 0.99) - 0.02, ellipsoid(x, y, z, [0, 0.99, -0.004], [0.17, 0.06, 0.127]));
const underBib = (x, y, z) => min(torsoOnly(x, y, z), beltD(x, y, z));
const underSkirt = (x, y, z) => min(min(torsoOnly(x, y, z), lowerD(x, y, z)), beltD(x, y, z));
// Where a surface is, looking straight back from the front at (x, y).
function frontZ(sdf, x, y, from = 0.32) {
  let z = from, prev = sdf(x, y, z);
  for (; z > -0.1; z -= 0.004) {
    const d = sdf(x, y, z);
    if (d < 0) {
      let a = z, b = z + 0.004;
      for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (sdf(x, y, m) < 0) a = m; else b = m; }
      return (a + b) / 2;
    }
    prev = d;
  }
  return null;
}
// Grid spacing with extra rows near the edges, so stitching and hems have rows to sit on.
function steps(n, edge) {
  const out = [0, edge * 0.55, edge];
  for (let i = 1; i < n; i++) out.push(edge + ((1 - 2 * edge) * i) / n);
  out.push(1 - edge, 1 - edge * 0.55, 1);
  return [...new Set(out.map((v) => +v.toFixed(5)))].sort((a, b) => a - b);
}
// A slab of cloth. at(u, v) gives the front surface point; it's thickened backwards along its normal.
function slab(us, vs, at, thick, paint, bone, outward = () => [0, 0, 1]) {
  const nu = us.length, nv = vs.length;
  const P = [], N = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) P.push(at(us[i], vs[j]));
  const g = (i, j) => P[clamp(j, 0, nv - 1) * nu + clamp(i, 0, nu - 1)];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = g(i + 1, j), b = g(i - 1, j), c = g(i, j + 1), d = g(i, j - 1);
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = len(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const o = outward(g(i, j));
    if (nx * o[0] + ny * o[1] + nz * o[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    N.push([nx, ny, nz]);
  }
  const pos = [], nrm = [], col = [], det = [], glw = [], sk = [], sw = [], idx = [];
  const vert = (p, n, pt) => {
    pos.push(...p); nrm.push(...n);
    col.push(clamp(pt.col[0] * 255, 0, 255), clamp(pt.col[1] * 255, 0, 255), clamp(pt.col[2] * 255, 0, 255), clamp(pt.rough * 255, 0, 255));
    det.push(...pt.det.map((v) => clamp(v * 255, 0, 255)));
    glw.push(clamp((pt.glow || 0) * 255, 0, 255));
    const w = bone(p);
    for (let q = 0; q < 4; q++) { sk.push(w[q][0]); sw.push(w[q][1]); }
    return pos.length / 3 - 1;
  };
  const F = [], Bk = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * nu + i, p = P[k], n = N[k];
    F.push(vert(p, n, paint(us[i], vs[j], 1, p)));
    Bk.push(vert([p[0] - n[0] * thick, p[1] - n[1] * thick, p[2] - n[2] * thick], [-n[0], -n[1], -n[2]], paint(us[i], vs[j], 0, p)));
  }
  // Which way round the grid winds compared with its outward side.
  const mi = Math.floor(nu / 2), mj = Math.floor(nv / 2);
  const p0 = g(mi, mj), pu = g(mi + 1, mj), pv = g(mi, mj + 1), n0 = N[mj * nu + mi];
  const du = [pu[0] - p0[0], pu[1] - p0[1], pu[2] - p0[2]], dvv = [pv[0] - p0[0], pv[1] - p0[1], pv[2] - p0[2]];
  const wind = (du[1] * dvv[2] - du[2] * dvv[1]) * n0[0] + (du[2] * dvv[0] - du[0] * dvv[2]) * n0[1] + (du[0] * dvv[1] - du[1] * dvv[0]) * n0[2] > 0;
  const tri = (a, b, c) => (wind ? idx.push(a, b, c) : idx.push(a, c, b));
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
    const a = j * nu + i, b = a + 1, c = a + nu + 1, d = a + nu;
    tri(F[a], F[b], F[c]); tri(F[a], F[c], F[d]);
    tri(Bk[a], Bk[c], Bk[b]); tri(Bk[a], Bk[d], Bk[c]);
  }
  // The edge strip all the way round, with its own outward normals for a clean, lit edge.
  const ring = [];
  for (let i = 0; i < nu; i++) ring.push([i, 0]);
  for (let j = 1; j < nv; j++) ring.push([nu - 1, j]);
  for (let i = nu - 2; i >= 0; i--) ring.push([i, nv - 1]);
  for (let j = nv - 2; j > 0; j--) ring.push([0, j]);
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length, cz = P.reduce((a, p) => a + p[2], 0) / P.length;
  const er = ring.map(([i, j]) => {
    const k = j * nu + i, p = P[k], n = N[k];
    let ox = p[0] - cx, oy = p[1] - cy, oz = p[2] - cz;
    const dn = ox * n[0] + oy * n[1] + oz * n[2];
    ox -= n[0] * dn; oy -= n[1] * dn; oz -= n[2] * dn;
    const l = len(ox, oy, oz) || 1;
    const on = [ox / l, oy / l, oz / l];
    const pt = paint(us[i], vs[j], 2, p);
    return [vert(p, on, pt), vert([p[0] - n[0] * thick, p[1] - n[1] * thick, p[2] - n[2] * thick], on, pt)];
  });
  // The ring runs one way or the other round the panel; wind the strip to face outward.
  const [ea, eb] = er[0], [ec, ed] = er[1];
  const A = pos.slice(ea * 3, ea * 3 + 3), Bv = pos.slice(eb * 3, eb * 3 + 3), D = pos.slice(ed * 3, ed * 3 + 3), On = nrm.slice(ea * 3, ea * 3 + 3);
  const e1 = [Bv[0] - A[0], Bv[1] - A[1], Bv[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
  const flip = (e1[1] * e2[2] - e1[2] * e2[1]) * On[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * On[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * On[2] < 0;
  for (let r = 0; r < er.length; r++) {
    const [a, b] = er[r], [c, d] = er[(r + 1) % er.length];
    if (flip) idx.push(a, d, b, a, c, d); else idx.push(a, b, d, a, d, c);
  }
  return { pos, nrm, col, det, glw, sk, sw, idx };
}
const one = (bone) => () => [[B[bone], 255], [0, 0], [0, 0], [0, 0]];
const waistBlend = (p) => { const t = Math.round(smooth(0.95, 1.03, p[1]) * 255); return [[B.torso, t], [B.hips, 255 - t], [0, 0], [0, 0]]; };

function canvasPaint(opts = {}) {
  return (u, v, side, p) => {
    const [x, y, z] = p;
    const n = fbm(x * 9, y * 9, z * 9), grime = fbm(x * 3 + 4, y * 3, z * 3);
    let col = mixc(C.apron, C.apronDark, smooth(0.35, 0.8, n) * 0.5);
    col = mixc(col, C.soil, smooth(0.45, 0.85, grime) * smooth(0.95, 0.55, y) * 0.6);
    if (opts.tint) col = mixc(col, opts.tint, 0.25);
    if (side === 0) col = mixc(col, C.apronDark, 0.45);
    if (side === 2) col = mixc(col, C.apronDark, 0.3);
    // Double rows of stitching just inside every edge.
    const e = min(u, 1 - u, v, 1 - v);
    if (side === 1 && opts.stitch !== false && e > 0.0 && e <= opts.edge * 1.01 && e >= opts.edge * 0.5) col = mixc(col, C.stitch, 0.5);
    if (opts.divider && side === 1 && abs(u - 0.5) < 0.012) col = mixc(col, C.stitch, 0.5);
    return { col, rough: 0.95, det: [1, 0, 0, 0] };
  };
}

function apronParts() {
  const out = [];
  const anchors = {};
  // Skirt: hangs from the belly to just below the knee, curving round her thighs, with soft folds.
  const skW = (y) => mix(0.165, 0.218, smooth(1.0, 0.55, y));
  const skirtZ = (x, y) => {
    let z = 0.118 + (1.0 - y) * 0.05 - 1.25 * x * x;
    const f = frontZ(underSkirt, x, y);
    if (f !== null) z = max(z, f + 0.009);
    return z + sin(x * 36 + 0.5) * 0.005 * smooth(0.88, 0.55, y) + sin(x * 71) * 0.0015;
  };
  const skAt = (u, v) => { const y = 1.0 - v * 0.475; const x = (u * 2 - 1) * skW(y); return [x, y, skirtZ(x, y)]; };
  out.push(slab(steps(26, 0.022), steps(30, 0.018), skAt, 0.006, canvasPaint({ edge: 0.022 }), waistBlend));
  // Pouch across the skirt, divided in two.
  const poAt = (u, v) => { const y = 0.86 - v * 0.17; const x = (u * 2 - 1) * 0.168; return [x, y, skirtZ(x, y) + 0.0042]; };
  out.push(slab(steps(16, 0.035), steps(8, 0.06), poAt, 0.004, canvasPaint({ edge: 0.035, divider: true, tint: C.apronDark }), one('hips')));
  anchors.pouch = [-0.085, 0.07].map((x) => [x, 0.876, skirtZ(x, 0.86) + 0.006]);
  // Bib: lies on her chest from the waist to just under the collarbones.
  const bibW = (y) => mix(0.118, 0.152, smooth(1.3, 1.05, y));
  const bibAt = (u, v) => { const y = 0.985 + v * 0.32; const x = (u * 2 - 1) * bibW(y); return [x, y, frontZ(underBib, x, y) + 0.0055]; };
  out.push(slab(steps(16, 0.03), steps(18, 0.025), bibAt, 0.005, canvasPaint({ edge: 0.03 }), waistBlend));
  const bpAt = (u, v) => { const y = 1.2 - v * 0.09; const x = (u * 2 - 1) * 0.1; return [x, y, frontZ(underBib, x, y) + 0.0095]; };
  out.push(slab(steps(10, 0.05), steps(5, 0.1), bpAt, 0.004, canvasPaint({ edge: 0.05, tint: C.apronDark }), one('torso')));
  anchors.bib = [-0.058, 0, 0.058].map((x) => [x, 1.215, frontZ(torsoOnly, x, 1.2) + 0.011]);
  // Straps: up over each shoulder and crossing down her back, lying on the shirt.
  for (const s of [-1, 1]) {
    const path = [[s * 0.104, 1.298, null], [s * 0.112, 1.36, null], [s * 0.115, 1.392, -0.01], [s * 0.1, 1.33, -0.115], [s * 0.04, 1.18, -0.13], [-s * 0.06, 1.03, -0.12]];
    const pts = [];
    const N = 40;
    for (let k = 0; k <= N; k++) {
      const t = (k / N) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(t)), f = t - i;
      const a = path[i], b = path[i + 1];
      pts.push([mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2] ?? 0.15, b[2] ?? 0.15, f)]);
    }
    // Pull each point onto the shirt, then lift it a few millimetres.
    const onShirt = (p) => {
      let [x, y, z] = p;
      for (let it = 0; it < 12; it++) {
        const d = torsoOnly(x, y, z), h = 0.001;
        const gx = torsoOnly(x + h, y, z) - torsoOnly(x - h, y, z), gy = torsoOnly(x, y + h, z) - torsoOnly(x, y - h, z), gz = torsoOnly(x, y, z + h) - torsoOnly(x, y, z - h);
        const gl = len(gx, gy, gz) || 1;
        x -= (gx / gl) * (d - 0.0045); y -= (gy / gl) * (d - 0.0045); z -= (gz / gl) * (d - 0.0045);
      }
      return [x, y, z];
    };
    const C2 = pts.map(onShirt);
    const at = (u, v) => {
      const k = Math.round(v * N), p = C2[k], q = C2[Math.min(N, k + 1)], r = C2[Math.max(0, k - 1)];
      const tx = q[0] - r[0], ty = q[1] - r[1], tz = q[2] - r[2];
      const h = 0.001;
      const gx = torsoOnly(p[0] + h, p[1], p[2]) - torsoOnly(p[0] - h, p[1], p[2]), gy = torsoOnly(p[0], p[1] + h, p[2]) - torsoOnly(p[0], p[1] - h, p[2]), gz = torsoOnly(p[0], p[1], p[2] + h) - torsoOnly(p[0], p[1], p[2] - h);
      let ax = gy * tz - gz * ty, ay = gz * tx - gx * tz, az = gx * ty - gy * tx;
      const al = len(ax, ay, az) || 1;
      const w = (u * 2 - 1) * 0.016;
      return onShirt([p[0] + (ax / al) * w, p[1] + (ay / al) * w, p[2] + (az / al) * w]).map((c, i2) => c);
    };
    const us = [0, 0.15, 0.3, 0.7, 0.85, 1];
    const vs = Array.from({ length: N + 1 }, (_, k) => k / N);
    const grad = (p) => { const h = 0.001; return [torsoOnly(p[0] + h, p[1], p[2]) - torsoOnly(p[0] - h, p[1], p[2]), torsoOnly(p[0], p[1] + h, p[2]) - torsoOnly(p[0], p[1] - h, p[2]), torsoOnly(p[0], p[1], p[2] + h) - torsoOnly(p[0], p[1], p[2] - h)]; };
    out.push(slab(us, vs, at, 0.004, canvasPaint({ edge: 0.15, stitch: true, tint: C.apronDark }), one('torso'), grad));
  }
  return { out, anchors };
}

function joinParts(list) {
  const r = { pos: [], nrm: [], col: [], det: [], glw: [], sk: [], sw: [], idx: [] };
  for (const m of list) {
    const base = r.pos.length / 3;
    for (const k of ['pos', 'nrm', 'col', 'det', 'glw', 'sk', 'sw']) for (const v of m[k]) r[k].push(v);
    for (const i of m.idx) r.idx.push(i + base);
  }
  return r;
}

// ---------------------------------------------------------------- surface nets
function mesh(sdf, paint, bounds, cell, weights) {
  let [x0, y0, z0, x1, y1, z1] = bounds;
  // Centre the grid on x = 0 when the shape straddles it, so both sides come out mirror images.
  if (x0 < 0 && x1 > 0) { const m = Math.ceil(max(-x0, x1) / cell) * cell; x0 = -m; x1 = m; }
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
  const F = new Float32Array(nx * ny * nz);
  const idx = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[idx(i, j, k)] = sdf(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (const [a, b, cc, d, e, f] of E) {
      const va = F[idx(i + a, j + b, k + cc)], vb = F[idx(i + d, j + e, k + f)];
      if ((va < 0) !== (vb < 0)) {
        const t = va / (va - vb);
        sx += a + (d - a) * t; sy += b + (e - b) * t; sz += cc + (f - cc) * t; c++;
      }
    }
    if (!c) continue;
    vid[idx(i, j, k)] = pos.length / 3;
    pos.push(x0 + (i + sx / c) * cell, y0 + (j + sy / c) * cell, z0 + (k + sz / c) * cell);
  }
  const tris = [];
  const quad = (a, b, c2, d, flip) => {
    if (a < 0 || b < 0 || c2 < 0 || d < 0) return;
    if (flip) tris.push(a, c2, b, a, d, c2); else tris.push(a, b, c2, a, c2, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = F[idx(i, j, k)] < 0;
    if (v !== (F[idx(i + 1, j, k)] < 0)) quad(vid[idx(i, j - 1, k - 1)], vid[idx(i, j, k - 1)], vid[idx(i, j, k)], vid[idx(i, j - 1, k)], !v);
    if (v !== (F[idx(i, j + 1, k)] < 0)) quad(vid[idx(i - 1, j, k - 1)], vid[idx(i - 1, j, k)], vid[idx(i, j, k)], vid[idx(i, j, k - 1)], !v);
    if (v !== (F[idx(i, j, k + 1)] < 0)) quad(vid[idx(i - 1, j - 1, k)], vid[idx(i, j - 1, k)], vid[idx(i, j, k)], vid[idx(i - 1, j, k)], !v);
  }
  // Pull each vertex onto the true surface, take the normal from the field, then paint it.
  const count = pos.length / 3;
  const nrm = new Float32Array(count * 3), col = new Uint8Array(count * 4), det = new Uint8Array(count * 4), glw = new Uint8Array(count);
  const sk = new Uint8Array(count * 4), sw = new Uint8Array(count * 4);
  const h = cell * 0.25;
  for (let v = 0; v < count; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    for (let it = 0; it < 3; it++) {
      const d = sdf(x, y, z);
      const gx = sdf(x + h, y, z) - sdf(x - h, y, z), gy = sdf(x, y + h, z) - sdf(x, y - h, z), gz = sdf(x, y, z + h) - sdf(x, y, z - h);
      const gl = len(gx, gy, gz) || 1;
      const step = clamp(d, -cell * 0.5, cell * 0.5);
      x -= (gx / gl) * step; y -= (gy / gl) * step; z -= (gz / gl) * step;
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    const e = 0.0012;
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const gl = len(gx, gy, gz) || 1;
    nrm[v * 3] = gx / gl; nrm[v * 3 + 1] = gy / gl; nrm[v * 3 + 2] = gz / gl;
    const info = {};
    sdf(x, y, z, info);
    const p = paint(x, y, z, info);
    col[v * 4] = clamp(p.col[0] * 255, 0, 255); col[v * 4 + 1] = clamp(p.col[1] * 255, 0, 255); col[v * 4 + 2] = clamp(p.col[2] * 255, 0, 255);
    col[v * 4 + 3] = clamp(p.rough * 255, 0, 255);
    for (let q = 0; q < 4; q++) det[v * 4 + q] = clamp(p.det[q] * 255, 0, 255);
    glw[v] = clamp((p.glow || 0) * 255, 0, 255);
    if (weights) {
      const w = weights(info);
      for (let q = 0; q < 4; q++) { sk[v * 4 + q] = w[q][0]; sw[v * 4 + q] = w[q][1]; }
    }
  }
  return { pos: new Float32Array(pos), nrm, col, det, glw, sk, sw, idx: count > 65535 ? new Uint32Array(tris) : new Uint16Array(tris), count };
}

// ---------------------------------------------------------------- simplify
// Quadric error simplification (Garland and Heckbert) by half-edge collapses: each step folds one
// vertex into a neighbour where that changes the shape least, so flat areas lose triangles and the
// face, the fingers and the folds keep theirs. Colour changes count as shape, so the edges of lips,
// stitching and pockets stay crisp. Collapses that would flip a triangle are refused.
function simplify(m, target, colourWeight = 0.002, importance = null) {
  const n = m.count;
  const imp = new Float32Array(n).fill(1);
  if (importance) for (let v = 0; v < n; v++) imp[v] = importance(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]);
  const P = m.pos, I = Array.from(m.idx);
  const Q = new Float64Array(n * 10);
  const faces = [];
  const vf = Array.from({ length: n }, () => new Set());
  for (let f = 0; f < I.length / 3; f++) {
    const a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2];
    if (a === b || b === c || a === c) continue;
    const id = faces.length;
    faces.push([a, b, c]);
    vf[a].add(id); vf[b].add(id); vf[c].add(id);
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const area = len(nx, ny, nz);
    if (area < 1e-14) continue;
    nx /= area; ny /= area; nz /= area;
    const d = -(nx * P[a * 3] + ny * P[a * 3 + 1] + nz * P[a * 3 + 2]);
    const w = area;
    const q = [nx * nx, nx * ny, nx * nz, nx * d, ny * ny, ny * nz, ny * d, nz * nz, nz * d, d * d];
    for (const v of [a, b, c]) for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * w;
  }
  const alive = new Uint8Array(faces.length).fill(1);
  const gone = new Uint8Array(n);
  const stamp = new Uint32Array(n);
  let live = faces.length;
  const err = (q, v) => {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  };
  const qsum = new Float64Array(10);
  const colDiff = (u, v) => {
    const C = m.col;
    let s = 0;
    for (let k = 0; k < 3; k++) s += ((C[u * 4 + k] - C[v * 4 + k]) / 255) ** 2;
    return s;
  };
  const cost = (u, v) => { // move u onto v
    for (let k = 0; k < 10; k++) qsum[k] = Q[u * 10 + k] + Q[v * 10 + k];
    const dx = P[u * 3] - P[v * 3], dy = P[u * 3 + 1] - P[v * 3 + 1], dz = P[u * 3 + 2] - P[v * 3 + 2];
    return (max(0, err(qsum, v)) + colDiff(u, v) * colourWeight * (dx * dx + dy * dy + dz * dz) * 400) * imp[u];
  };
  // A small binary heap of [cost, u, v, stamp of u, stamp of v].
  const heap = [];
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let s = i; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return top; };
  const neighbours = (v) => { const s = new Set(); for (const f of vf[v]) for (const w of faces[f]) if (w !== v) s.add(w); return s; };
  const consider = (u) => { for (const w of neighbours(u)) { push([cost(u, w), u, w, stamp[u], stamp[w]]); push([cost(w, u), w, u, stamp[w], stamp[u]]); } };
  for (let v = 0; v < n; v++) for (const w of neighbours(v)) if (w > v) { push([cost(v, w), v, w, 0, 0]); push([cost(w, v), w, v, 0, 0]); }
  const normal = (a, b, c) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  while (live > target && heap.length) {
    const [, u, v, su, sv] = pop();
    if (gone[u] || gone[v] || stamp[u] !== su || stamp[v] !== sv) continue;
    // Refuse a collapse that flips or squashes any surviving triangle round u, or pinches the mesh
    // (u and v sharing more than two neighbours would make a non-manifold fin).
    const nu = neighbours(u), nv = neighbours(v);
    let shared = 0;
    for (const w of nu) if (nv.has(w)) shared++;
    if (shared > 2) continue;
    let ok = true;
    for (const f of vf[u]) {
      const tri = faces[f];
      if (tri.includes(v)) continue;
      const n0 = normal(tri[0], tri[1], tri[2]);
      const t2 = tri.map((w) => (w === u ? v : w));
      const n1 = normal(t2[0], t2[1], t2[2]);
      const l0 = len(...n0), l1 = len(...n1);
      if (l1 < 1e-14 || (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) / (l0 * l1) < 0.3) { ok = false; break; }
    }
    if (!ok) { stamp[u]++; continue; }
    for (const f of [...vf[u]]) {
      const tri = faces[f];
      if (tri.includes(v)) {
        alive[f] = 0; live--;
        for (const w of tri) vf[w].delete(f);
      } else {
        tri[tri.indexOf(u)] = v;
        vf[v].add(f);
      }
    }
    vf[u].clear();
    gone[u] = 1;
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
    stamp[v]++;
    consider(v);
  }
  // Re-index what's left.
  const map = new Int32Array(n).fill(-1);
  let c2 = 0;
  for (let v = 0; v < n; v++) if (!gone[v] && vf[v].size) map[v] = c2++;
  const pick = (arr, k, T) => { const o = new T(c2 * k); for (let v = 0; v < n; v++) if (map[v] >= 0) for (let j = 0; j < k; j++) o[map[v] * k + j] = arr[v * k + j]; return o; };
  const tris = [];
  faces.forEach((t, f) => { if (alive[f]) tris.push(map[t[0]], map[t[1]], map[t[2]]); });
  return {
    pos: pick(m.pos, 3, Float32Array), nrm: pick(m.nrm, 3, Float32Array), col: pick(m.col, 4, Uint8Array), det: pick(m.det, 4, Uint8Array), glw: pick(m.glw, 1, Uint8Array),
    sk: pick(m.sk, 4, Uint8Array), sw: pick(m.sw, 4, Uint8Array), idx: c2 > 65535 ? new Uint32Array(tris) : new Uint16Array(tris), count: c2,
  };
}

// Bone weights from how close each bone's parts are: the nearest bone wins, with a soft blend
// over a couple of centimetres where two meet (elbows, knees, the waist).
function bodyWeights(info) {
  const list = Object.entries(info.bones).map(([n, d]) => [B[n], d]).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const d0 = list[0][1];
  let ws = list.map(([b, d]) => [b, exp(-(d - d0) / 0.012)]);
  const sum = ws.reduce((a, w) => a + w[1], 0);
  ws = ws.map(([b, w]) => [b, Math.round((w / sum) * 255)]);
  // Fix rounding so the weights add to exactly 255.
  ws[0][1] += 255 - ws.reduce((a, w) => a + w[1], 0);
  while (ws.length < 4) ws.push([0, 0]);
  return ws;
}

// ---------------------------------------------------------------- build and write
const t0 = Date.now();
const parts = [];
const bodyMesh = simplify(mesh(body, paintBody, [-0.33, -0.005, -0.2, 0.33, 1.5, 0.24], 0.008, bodyWeights), 10500);
const ap = apronParts();
const plain = (m) => ({ pos: Array.from(m.pos), nrm: Array.from(m.nrm), col: Array.from(m.col), det: Array.from(m.det), glw: Array.from(m.glw), sk: Array.from(m.sk), sw: Array.from(m.sw), idx: Array.from(m.idx) });
const joined = joinParts([plain(bodyMesh), ...ap.out]);
const bodyCount = joined.pos.length / 3;
parts.push({
  name: 'body', bone: -1, count: bodyCount,
  pos: new Float32Array(joined.pos), nrm: new Float32Array(joined.nrm), col: new Uint8Array(joined.col), det: new Uint8Array(joined.det), glw: new Uint8Array(joined.glw),
  sk: new Uint8Array(joined.sk), sw: new Uint8Array(joined.sw), idx: bodyCount > 65535 ? new Uint32Array(joined.idx) : new Uint16Array(joined.idx),
});
// The face keeps far more of its detail than the back of the head (which the hat and hair hide).
const faceImp = (x, y, z) => 1 + 40 * smooth(0.0, 0.06, z) * smooth(-0.03, 0.0, y) * smooth(0.16, 0.12, y);
const headMesh = mesh((x, y, z, i) => head(x, y, z, i), paintHead, [-0.16, 1.37 - HY, -0.17, 0.16, 1.71 - HY, 0.125], 0.003);
parts.push({ name: 'head', bone: B.head, ...simplify(headMesh, 9500, 0.002, faceImp) });
for (const [s, bone, curl] of [[-1, B.elR, 0.85], [1, B.elL, 0.45]]) {
  const hd = hand(s, curl);
  const E = hd.origin;
  const bx = [s * 0.202 - 0.05 - E[0], 0.66 - E[1], -0.05 - E[2], s * 0.202 + 0.05 - E[0], 0.88 - E[1], 0.075 - E[2]];
  parts.push({ name: s < 0 ? 'handR' : 'handL', bone, ...simplify(mesh(hd.d, hd.paint, bx, 0.0042), 1400) });
}

// File: "GLWM", a JSON header, then the arrays one after another (each padded to 4 bytes).
const header = { bones: BONES, parts: [], anchors: ap.anchors };
const chunks = [];
let off = 0;
const add = (arr) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const o = off; chunks.push(b); off += b.length; const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } return o; };
let tris = 0;
for (const p of parts) {
  const e = { name: p.name, bone: p.bone, count: p.count, tris: p.idx.length / 3 };
  e.pos = add(p.pos);
  // Normals packed to bytes.
  const n8 = new Int8Array(p.nrm.length);
  for (let i = 0; i < n8.length; i++) n8[i] = Math.round(p.nrm[i] * 127);
  e.nrm = add(n8);
  e.col = add(p.col);
  e.det = add(p.det);
  e.glw = add(p.glw);
  if (p.name === 'body') { e.sk = add(p.sk); e.sw = add(p.sw); }
  e.idx = add(p.idx);
  e.idx32 = p.idx instanceof Uint32Array;
  header.parts.push(e);
  tris += e.tris;
  console.log(p.name, p.count, 'verts', e.tris, 'tris');
}
const hj = Buffer.from(JSON.stringify(header));
const hpad = (4 - ((8 + hj.length) % 4)) % 4;
const head8 = Buffer.alloc(8);
head8.write('GLWM', 0);
head8.writeUInt32LE(hj.length + hpad, 4);
const out = Buffer.concat([head8, hj, Buffer.alloc(hpad, 32), ...chunks]);
mkdirSync(new URL('../art/models/', import.meta.url), { recursive: true });
writeFileSync(new URL('../art/models/farmer.bin', import.meta.url), out);
console.log('total', tris, 'tris,', (out.length / 1024).toFixed(0), 'KB,', Date.now() - t0, 'ms');
