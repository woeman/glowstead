// The homestead: a South Australian colonial cottage that has outlived the world.
// Honey sandstone laid in rough courses, red-brick quoins and window dressings, a hipped
// corrugated-iron roof with tall corbelled brick chimneys, a candy-striped bullnose verandah on
// cast-iron posts with lace, a panelled front door with a fanlight and sash windows either side.
// Weathered and patched: a rusty sheet here, a boarded pane there, solar panels bolted on,
// wisteria taking over one end of the verandah and roses that refused to give up.
import * as THREE from 'three';
import { rng, canvasTex, contactShadow } from './util.js';
import { heightAt } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { underpaint, streakUnder, dress, weatherOver, cardsFor } from './phototex.js';

// A cut-out photo card: a plane standing on its base, or hanging from its top.
function card(mat, parent, w, h, x, y, z, ry = 0, hang = false) {
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(0, hang ? -h / 2 : h / 2, 0);
  const m = mesh(g, mat, parent, x, y, z, false);
  m.rotation.y = ry;
  return m;
}

function uvScale(geo, sx, sy) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geo;
}
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// A curved "bullnose" verandah roof: nearly flat at the wall, rolling down over the posts.
// Built with real corrugations. Runs along x, curving out towards +z.
export function bullnose(length, depth, drop, pitch = 0.076) {
  const ridges = Math.round(length / pitch);
  const nu = ridges * 4;
  const nv = 12;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= nv; j++) {
    const th = (j / nv) * Math.PI / 2;
    const out = depth * Math.sin(th);
    const y = -drop * (1 - Math.cos(th));
    const nz = Math.sin(th) * drop;
    const ny = Math.cos(th) * depth;
    const nl = Math.hypot(nz, ny);
    for (let i = 0; i <= nu; i++) {
      const x = -length / 2 + (i / nu) * length;
      const c = Math.sin((x / pitch) * Math.PI * 2) * 0.018;
      pos.push(x, y + (ny / nl) * c, out + (nz / nl) * c);
      uv.push((i / nu) * length, j / nv);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + nu + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Paint a colour map and a matching bump map from the same random layout.
function paintPair(w, h, seed, draw) {
  const col = canvasTex(w, h, (g) => draw(g, rng(seed), false));
  const bump = canvasTex(w, h, (g) => draw(g, rng(seed), true), { srgb: false });
  for (const t of [col, bump]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map: col, bump };
}

export function createHomestead(scene, T, at) {
  const R = rng(808);
  const house = new THREE.Group();
  house.position.set(at.x, heightAt(at.x, at.z), at.z);
  house.rotation.y = at.ry;
  scene.add(house);

  // ---------------- Textures ----------------
  // Sandstone: rough rectangular courses of honey, ochre and cream stone with deep lime pointing,
  // darker at the base where the red dust splashes up.
  const stone = paintPair(1024, 1024, 31, (g, r, bump) => {
    const S = 1024;
    // Deep lime pointing, gritty and a little sandy.
    g.fillStyle = bump ? '#1a1a1a' : '#8e7a5e';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 6000; i++) {
      const v = bump ? 30 + r() * 40 : 0;
      g.fillStyle = bump ? `rgb(${v},${v},${v})` : `rgba(${120 + r() * 80},${100 + r() * 60},${70 + r() * 50},0.5)`;
      g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
    }
    // One stone: a rounded, slightly lumpy block, lit from above like a real rough face.
    const one = (ix, iy, iw, ih) => {
      const rr = Math.min(iw, ih) * (0.18 + r() * 0.2);
      const path = () => {
        g.beginPath();
        g.moveTo(ix + rr, iy + (r() - 0.5) * 3);
        g.quadraticCurveTo(ix + iw * 0.5, iy - 2 + r() * 4, ix + iw - rr, iy + (r() - 0.5) * 3);
        g.quadraticCurveTo(ix + iw, iy, ix + iw + (r() - 0.5) * 3, iy + rr);
        g.quadraticCurveTo(ix + iw + 2 - r() * 4, iy + ih * 0.5, ix + iw + (r() - 0.5) * 3, iy + ih - rr);
        g.quadraticCurveTo(ix + iw, iy + ih, ix + iw - rr, iy + ih + (r() - 0.5) * 3);
        g.quadraticCurveTo(ix + iw * 0.5, iy + ih + 2 - r() * 4, ix + rr, iy + ih + (r() - 0.5) * 3);
        g.quadraticCurveTo(ix, iy + ih, ix + (r() - 0.5) * 3, iy + ih - rr);
        g.quadraticCurveTo(ix - 2 + r() * 4, iy + ih * 0.5, ix + (r() - 0.5) * 3, iy + rr);
        g.quadraticCurveTo(ix, iy, ix + rr, iy);
        g.closePath();
      };
      const k = r();
      if (bump) {
        // Domed: high in the middle, falling off to the joints.
        path();
        const v = 150 + r() * 60;
        const gr = g.createRadialGradient(ix + iw * 0.45, iy + ih * 0.4, 2, ix + iw / 2, iy + ih / 2, Math.max(iw, ih) * 0.62);
        gr.addColorStop(0, `rgb(${v + 12},${v + 12},${v + 12})`);
        gr.addColorStop(0.82, `rgb(${v},${v},${v})`);
        gr.addColorStop(1, `rgb(${v - 50},${v - 50},${v - 50})`);
        g.fillStyle = gr;
        g.fill();
        // Pitting and chisel marks.
        for (let p = 0; p < iw * ih * 0.012; p++) {
          const q = 60 + r() * 120;
          g.fillStyle = `rgba(${q},${q},${q},0.6)`;
          g.fillRect(ix + r() * iw, iy + r() * ih, 1 + r() * 4, 1 + r() * 2);
        }
        return;
      }
      // Honey, ochre, cream and the odd iron-red or grey-blue stone, as quarried stone varies.
      const base = k < 0.4 ? [196, 158, 106] : k < 0.68 ? [180, 134, 86] : k < 0.88 ? [210, 182, 136] : k < 0.95 ? [168, 104, 70] : [150, 146, 132];
      const j = (r() - 0.5) * 22;
      path();
      const gr = g.createLinearGradient(ix, iy, ix + iw * 0.3, iy + ih);
      gr.addColorStop(0, `rgb(${base[0] + j + 22},${base[1] + j + 20},${base[2] + j * 0.8 + 14})`);
      gr.addColorStop(0.55, `rgb(${base[0] + j},${base[1] + j},${base[2] + j * 0.8})`);
      gr.addColorStop(1, `rgb(${base[0] + j - 30},${base[1] + j - 30},${base[2] + j * 0.8 - 26})`);
      g.fillStyle = gr;
      g.fill();
      g.save();
      path();
      g.clip();
      // Bedding lines: the layers the sandstone was laid down in, running across each stone.
      const tilt = (r() - 0.5) * 0.15;
      for (let y = iy; y < iy + ih; y += 3 + r() * 6) {
        g.strokeStyle = r() < 0.5 ? 'rgba(120,80,40,0.08)' : 'rgba(250,230,190,0.07)';
        g.lineWidth = 1 + r() * 1.5;
        g.beginPath();
        g.moveTo(ix, y);
        g.lineTo(ix + iw, y + iw * tilt);
        g.stroke();
      }
      // Iron staining, lichen and pitting.
      for (let p = 0; p < 3; p++) {
        if (r() < 0.5) continue;
        const sg = g.createRadialGradient(ix + r() * iw, iy + r() * ih, 1, ix + iw / 2, iy + ih / 2, iw * 0.4);
        sg.addColorStop(0, r() < 0.6 ? 'rgba(150,80,40,0.28)' : 'rgba(150,150,110,0.3)');
        sg.addColorStop(1, 'rgba(150,80,40,0)');
        g.fillStyle = sg;
        g.fillRect(ix, iy, iw, ih);
      }
      for (let p = 0; p < iw * ih * 0.01; p++) {
        g.fillStyle = `rgba(${70 + r() * 50},${50 + r() * 30},${30 + r() * 20},${0.15 + r() * 0.25})`;
        g.fillRect(ix + r() * iw, iy + r() * ih, 1 + r() * 2.5, 1 + r() * 2.5);
      }
      // A shadow under the lower edge where it meets the pointing.
      const sh = g.createLinearGradient(0, iy + ih * 0.7, 0, iy + ih);
      sh.addColorStop(0, 'rgba(40,24,12,0)');
      sh.addColorStop(1, 'rgba(40,24,12,0.38)');
      g.fillStyle = sh;
      g.fillRect(ix, iy + ih * 0.7, iw, ih * 0.32);
      g.restore();
    };
    // Roughly coursed rubble: courses of uneven height, stones of every width, the odd tall one
    // spanning two courses and little gallet chips knocked into the wider joints.
    let y = 0;
    while (y < S) {
      const ch = 70 + r() * 64;
      let x = -r() * 120;
      while (x < S) {
        const cw = 110 + r() * 200;
        const tall = r() < 0.1 && y + ch * 2 < S;
        const gap = 6 + r() * 5;
        one(x + gap / 2, y + gap / 2 + (r() - 0.5) * 3, cw - gap, (tall ? ch * 2 : ch) - gap);
        if (r() < 0.35) one(x + cw - 6 - r() * 6, y + ch * (0.2 + r() * 0.5), 10 + r() * 8, 8 + r() * 6);
        x += cw;
      }
      y += ch;
    }
    if (!bump) {
      // Ghosts of old whitewash and patches of lime render that have hung on.
      for (let i = 0; i < 8; i++) {
        const px = r() * S;
        const py = r() * S;
        const pr = 40 + r() * 120;
        const wg = g.createRadialGradient(px, py, 4, px, py, pr);
        wg.addColorStop(0, `rgba(236,226,204,${0.12 + r() * 0.15})`);
        wg.addColorStop(1, 'rgba(236,226,204,0)');
        g.fillStyle = wg;
        g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      // Rain streaks: darker runs washing down the face.
      for (let i = 0; i < 26; i++) {
        const px = r() * S;
        const len = 80 + r() * 300;
        const sg = g.createLinearGradient(0, 0, 0, len);
        sg.addColorStop(0, 'rgba(70,50,32,0.16)');
        sg.addColorStop(1, 'rgba(70,50,32,0)');
        g.fillStyle = sg;
        g.save();
        g.translate(px, r() * S);
        g.fillRect(0, 0, 4 + r() * 10, len);
        g.restore();
      }
    }
  });
  stone.map.anisotropy = 8;
  // Photo textures replace these once they load (phototex.js).
  T.houseStone = stone;

  // Red brick for the quoins, dressings and chimneys: soft old reds, some burnt nearly purple.
  const brick = paintPair(512, 512, 77, (g, r, bump) => {
    g.fillStyle = bump ? '#282828' : '#c4b49a';
    g.fillRect(0, 0, 512, 512);
    const bh = 32;
    for (let y = 0, row = 0; y < 512; y += bh, row++) {
      for (let x = (row % 2) * -48; x < 512; x += 96) {
        const bx = x + 3 + (r() - 0.5) * 1.5;
        const by = y + 3;
        const bw = 90;
        const bhh = bh - 6;
        if (bump) {
          const v = 160 + r() * 70;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(bx, by, bw, bhh);
          // Chipped arrises: knocked corners sit lower.
          for (let k = 0; k < 3; k++) {
            g.fillStyle = 'rgb(80,80,80)';
            const cx = r() < 0.5 ? bx : bx + bw - 6;
            g.fillRect(cx, by + (r() < 0.5 ? 0 : bhh - 5), 4 + r() * 6, 3 + r() * 3);
          }
          continue;
        }
        const rr = 150 + r() * 50;
        const burnt = r() < 0.15;
        const pale = r() < 0.1;
        const c0 = burnt ? [rr * 0.6, rr * 0.28, rr * 0.28] : pale ? [rr * 1.08, rr * 0.62, rr * 0.45] : [rr, rr * 0.42 + r() * 14, rr * 0.3];
        const gr = g.createLinearGradient(bx, by, bx, by + bhh);
        gr.addColorStop(0, `rgb(${c0[0] + 18},${c0[1] + 12},${c0[2] + 10})`);
        gr.addColorStop(1, `rgb(${c0[0] - 22},${c0[1] - 14},${c0[2] - 10})`);
        g.fillStyle = gr;
        g.fillRect(bx, by, bw, bhh);
        // Firing marks, specks of grit and the odd spall.
        for (let p = 0; p < 40; p++) {
          g.fillStyle = `rgba(${r() < 0.5 ? '60,20,15' : '230,170,130'},${0.1 + r() * 0.2})`;
          g.fillRect(bx + r() * bw, by + r() * bhh, 1 + r() * 3, 1 + r() * 2);
        }
        if (r() < 0.12) {
          g.fillStyle = 'rgba(200,120,90,0.6)';
          g.beginPath(); g.ellipse(bx + r() * bw, by + r() * bhh, 6 + r() * 8, 3 + r() * 5, 0, 0, Math.PI * 2); g.fill();
        }
        // Salt bloom: the white efflorescence old bricks get out here.
        if (r() < 0.18) {
          const sg = g.createRadialGradient(bx + bw / 2, by + bhh, 2, bx + bw / 2, by + bhh, bw * 0.5);
          sg.addColorStop(0, 'rgba(240,236,224,0.45)');
          sg.addColorStop(1, 'rgba(240,236,224,0)');
          g.fillStyle = sg;
          g.fillRect(bx, by, bw, bhh);
        }
        g.fillStyle = 'rgba(30,14,8,0.25)';
        g.fillRect(bx, by + bhh - 2, bw, 2);
      }
    }
  });

  T.houseBrick = brick;

  // Cast-iron lace frieze: scrolls, roundels and a scalloped fringe.
  const lace = canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(0, 5); g.lineTo(w, 5); g.moveTo(0, h - 22); g.lineTo(w, h - 22); g.stroke();
    g.lineWidth = 4.5;
    for (let k = 0; k < 2; k++) {
      const cx = w * (k + 0.5) / 2;
      const cy = (h - 22) / 2 + 3;
      g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
      for (const s of [-1, 1]) {
        // Scrolls out from the roundel.
        g.beginPath();
        g.moveTo(cx + s * 16, cy);
        g.bezierCurveTo(cx + s * 36, cy - 30, cx + s * 58, cy + 22, cx + s * 40, cy + 14);
        g.stroke();
        g.beginPath();
        g.moveTo(cx + s * 12, cy - 12);
        g.bezierCurveTo(cx + s * 24, cy - 32, cx + s * 50, cy - 30, cx + s * 60, cy - 20);
        g.stroke();
        g.beginPath(); g.arc(cx + s * 40, cy + 9, 5, 0, Math.PI * 2); g.stroke();
      }
    }
    // Scalloped drops along the bottom.
    for (let x = 0; x < w; x += 16) {
      g.beginPath(); g.moveTo(x, h - 22); g.quadraticCurveTo(x + 8, h - 2, x + 16, h - 22); g.stroke();
      g.beginPath(); g.arc(x + 8, h - 8, 2.5, 0, Math.PI * 2); g.fill();
    }
  });
  lace.wrapS = THREE.RepeatWrapping;
  // A lace corner bracket for the top of each post.
  const bracketTex = canvasTex(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, 4); g.moveTo(4, 4); g.lineTo(4, w - 4); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(w - 6, 6); g.quadraticCurveTo(10, 10, 6, w - 6); g.stroke();
    g.beginPath(); g.arc(34, 34, 12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(46, 30); g.bezierCurveTo(70, 18, 90, 28, 96, 12); g.stroke();
    g.beginPath(); g.moveTo(30, 46); g.bezierCurveTo(18, 70, 28, 90, 12, 96); g.stroke();
  });
  // Candy-striped verandah iron: red and cream bands down the curve.
  const stripes = canvasTex(256, 16, (g, w, h) => {
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#b84a3a'; g.fillRect(x, 0, 32, h);
      g.fillStyle = '#e6dcc4'; g.fillRect(x + 32, 0, 32, h);
    }
    // Age: rust freckles.
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(110,50,25,${Math.random() * 0.35})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  underpaint(stripes, 'awning', (c, img, w, h) => weatherOver(c, img, w, h, 0.7));
  // The front door: four panels, deep heritage green, worn at the handle.
  const doorTex = canvasTex(256, 512, (g, w, h) => {
    const R2 = rng(99);
    g.fillStyle = '#2f4a3a';
    g.fillRect(0, 0, w, h);
    // Brush marks running with the grain.
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R2() < 0.5 ? '20,36,28' : '70,100,84'},${0.15 + R2() * 0.2})`; g.fillRect(R2() * w, R2() * h, 1, 20 + R2() * 70); }
    // Four raised-and-fielded panels: each with a light top-left bevel and dark bottom-right.
    for (const [x, y, ww, hh] of [[26, 28, 90, 200], [140, 28, 90, 200], [26, 262, 90, 222], [140, 262, 90, 222]]) {
      g.fillStyle = '#1a2a20';
      g.fillRect(x - 4, y - 4, ww + 8, hh + 8);
      g.fillStyle = '#466a56';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + ww, y); g.lineTo(x + ww - 14, y + 14); g.lineTo(x + 14, y + 14); g.lineTo(x + 14, y + hh - 14); g.lineTo(x, y + hh); g.fill();
      g.fillStyle = '#1e3228';
      g.beginPath(); g.moveTo(x + ww, y); g.lineTo(x + ww, y + hh); g.lineTo(x, y + hh); g.lineTo(x + 14, y + hh - 14); g.lineTo(x + ww - 14, y + hh - 14); g.lineTo(x + ww - 14, y + 14); g.fill();
      g.fillStyle = '#34503f';
      g.fillRect(x + 14, y + 14, ww - 28, hh - 28);
    }
    // Paint flaking off to old grey timber and a cream undercoat, mostly low down and near the handle.
    for (let i = 0; i < 60; i++) {
      const low = R2() < 0.8;
      const x = low ? R2() * w : 180 + R2() * 60;
      const y = low ? h * (0.82 + R2() * 0.18) : h * (0.44 + R2() * 0.14);
      g.fillStyle = R2() < 0.6 ? 'rgba(140,120,96,0.8)' : 'rgba(220,210,180,0.6)';
      g.beginPath(); g.ellipse(x, y, 2 + R2() * 7, 1 + R2() * 3, R2() * 3, 0, Math.PI * 2); g.fill();
    }
    // Red dust kicked up along the bottom rail.
    const dg = g.createLinearGradient(0, h, 0, h * 0.8);
    dg.addColorStop(0, 'rgba(170,90,50,0.55)');
    dg.addColorStop(1, 'rgba(170,90,50,0)');
    g.fillStyle = dg;
    g.fillRect(0, h * 0.8, w, h * 0.2);
    // Brass: a knob worn bright, a keyhole escutcheon, a letter slot and a lion-ish knocker ring.
    g.fillStyle = '#8a6a30';
    g.beginPath(); g.arc(210, 268, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8c870';
    g.beginPath(); g.arc(207, 265, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8a6a30';
    g.fillRect(204, 290, 12, 22);
    g.fillStyle = '#1a1208';
    g.fillRect(208, 296, 4, 10);
    g.fillStyle = '#a8843a';
    g.fillRect(88, 238, 80, 16);
    g.fillStyle = '#1a1208';
    g.fillRect(94, 243, 68, 6);
    g.strokeStyle = '#c8a050';
    g.lineWidth = 5;
    g.beginPath(); g.arc(128, 160, 18, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#c8a050';
    g.beginPath(); g.arc(128, 138, 8, 0, Math.PI * 2); g.fill();
    // A little enamel number plate.
    g.fillStyle = '#e8e4d8';
    g.fillRect(108, 70, 40, 30);
    g.fillStyle = '#2a3a6a';
    g.font = 'bold 24px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('7', 128, 94);
  });
  // A sash window: two sashes of four panes, one pane boarded over.
  const sashTex = (boarded) => canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = '#e8e0cc';
    g.fillRect(0, 0, w, h);
    const panes = [[10, 10], [66, 10], [10, 52], [66, 52], [10, 102], [66, 102], [10, 144], [66, 144]];
    panes.forEach(([x, y], k) => {
      // Old glass: the sky reflected at the top fading into the dark room behind.
      const sky = g.createLinearGradient(x, y, x + 18, y + 38);
      sky.addColorStop(0, '#6a7a88');
      sky.addColorStop(0.45, '#2a3038');
      sky.addColorStop(1, '#16181c');
      g.fillStyle = sky;
      g.fillRect(x, y, 52, 38);
      // Lace curtains drawn back to each side of the window.
      const left = x < 40;
      g.fillStyle = 'rgba(230, 222, 200, 0.34)';
      const cx = left ? x : x + 52 - 15;
      g.fillRect(cx, y, 15, 38);
      g.fillStyle = 'rgba(255, 250, 235, 0.22)';
      for (let d = 0; d < 6; d++) g.fillRect(cx + 1 + d * 2.4, y + ((d * 7) % 5), 1, 38);
      // A diagonal glint across the glass.
      g.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(x + 8, y + 38); g.lineTo(x + 30, y); g.stroke();
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 20, y + 38); g.lineTo(x + 40, y + 6); g.stroke();
      // Dust caught in the corners of each pane.
      const dust = g.createRadialGradient(x + 52, y + 38, 0, x + 52, y + 38, 26);
      dust.addColorStop(0, 'rgba(170, 120, 80, 0.45)');
      dust.addColorStop(1, 'rgba(170, 120, 80, 0)');
      g.fillStyle = dust;
      g.fillRect(x, y, 52, 38);
      if (boarded && k === 5) {
        g.fillStyle = '#8a6a48';
        for (let b = 0; b < 3; b++) g.fillRect(x - 2, y + 2 + b * 12, 56, 10);
      }
    });
    g.fillStyle = '#d0c6b0';
    g.fillRect(0, 92, w, 8);
    // Flaking paint on the frame, and a little rust from the sash weights.
    const r = rng(boarded ? 5 : 6);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = r() < 0.6 ? 'rgba(120, 100, 76, 0.5)' : 'rgba(150, 80, 40, 0.35)';
      const fx = r() < 0.5 ? r() * 10 : w - r() * 10;
      g.fillRect(fx, r() * h, 1 + r() * 3, 1 + r() * 4);
    }
    g.fillStyle = 'rgba(90, 70, 50, 0.4)';
    g.fillRect(0, h - 6, w, 6);
  });
  const sashGlow = canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (const [x, y] of [[10, 10], [66, 10], [10, 52], [66, 52], [10, 102], [66, 102], [10, 144], [66, 144]]) g.fillRect(x, y, 52, 38);
  });

  // ---------------- Materials ----------------
  const stoneMat = new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bump, bumpScale: 1.6, roughness: 0.92 });
  const brickMat = new THREE.MeshStandardMaterial({ map: brick.map, bumpMap: brick.bump, bumpScale: 2, roughness: 0.9 });
  const ironTrim = new THREE.MeshStandardMaterial({ color: '#2e4a40', roughness: 0.55, metalness: 0.5 });
  dress(ironTrim, 'cast-iron', { tint: '#86a898', bumpScale: 1.5 });
  const cream = new THREE.MeshStandardMaterial({ color: '#e6dcc4', roughness: 0.75 });
  const timber = new THREE.MeshStandardMaterial({ map: T.oldWood.map, bumpMap: T.oldWood.bump, bumpScale: 2, color: '#b8a488', roughness: 0.95 });
  const slate = new THREE.MeshStandardMaterial({ color: '#a8988a', roughness: 0.85, map: T.concrete.map });
  // Painted the same Brunswick green as the posts, as the lace on these cottages usually is.
  const laceMat = new THREE.MeshStandardMaterial({ color: '#4e7262', map: lace, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  const bracketMat = new THREE.MeshStandardMaterial({ color: '#4e7262', map: bracketTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide });
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.7 });
  underpaint(doorTex, 'green-door', (c, img, w, h) => weatherOver(c, img, w, h, 0.8));
  const winMat = new THREE.MeshStandardMaterial({ map: sashTex(false), emissiveMap: sashGlow, emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 });
  const winMat2 = new THREE.MeshStandardMaterial({ map: sashTex(true), emissiveMap: sashGlow, emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 });
  // Plain old glass for the fanlight and sidelights: sky at the top, a glint, the dark hall behind.
  const glassTex = canvasTex(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w * 0.4, h);
    gr.addColorStop(0, '#8090a0');
    gr.addColorStop(0.4, '#30363e');
    gr.addColorStop(1, '#181a1e');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(4, h * 0.8); g.lineTo(w - 4, h * 0.2); g.stroke();
  });
  const fanMat = new THREE.MeshStandardMaterial({ map: glassTex, color: '#ffffff', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.1 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.6, metalness: 0.7 });
  const rustSheet = new THREE.MeshStandardMaterial({ map: T.iron.map, color: '#a8583a', roughness: 0.8, metalness: 0.35, side: THREE.DoubleSide });
  const solarTex = canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#1a2436';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a98a8';
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += h / 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#c0c8cc';
    g.lineWidth = 8;
    g.strokeRect(0, 0, w, h);
  });
  const solarMat = new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.2, metalness: 0.6 });

  // ---------------- Dimensions ----------------
  const W = 10.0; // front, along x
  const D = 7.2; // depth, along z
  const FLOOR = 0.38; // a low stone plinth, as these cottages sit
  const WALL_H = 3.5;
  const TOP = FLOOR + WALL_H;
  const T_WALL = 0.42; // thick stone walls
  const VD = 2.3; // verandah depth
  const pitch = 0.62;
  const over = 0.3;
  const FZ = D / 2 + VD;
  contactShadow(house, 0, 0.6, W / 2 + 1.6, D / 2 + VD + 0.8, 0.5);

  // ---------------- Plinth and walls ----------------
  mesh(uvScale(new THREE.BoxGeometry(W + 0.2, FLOOR, D + 0.2), 3, 0.4), stoneMat, house, 0, FLOOR / 2, 0);
  const wall = (w, x, z, ry) => {
    const m = mesh(uvScale(new THREE.BoxGeometry(w, WALL_H, T_WALL), w / 2.6, WALL_H / 2.6), stoneMat, house, x, FLOOR + WALL_H / 2, z);
    m.rotation.y = ry;
    return m;
  };
  wall(W, 0, D / 2 - T_WALL / 2, 0);
  wall(W, 0, -D / 2 + T_WALL / 2, 0);
  wall(D, W / 2 - T_WALL / 2, 0, Math.PI / 2);
  wall(D, -W / 2 + T_WALL / 2, 0, Math.PI / 2);

  // Red-brick quoins: alternating long and short blocks up every corner.
  const QH = 0.24;
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    for (let k = 0; k * QH < WALL_H - 0.05; k++) {
      const long = k % 2 === 0;
      const y = FLOOR + k * QH + QH / 2;
      // Face on the front/back wall.
      mesh(uvScale(new THREE.BoxGeometry(long ? 0.62 : 0.36, QH - 0.03, 0.06), 0.3, 0.12), brickMat, house, sx * (W / 2 - (long ? 0.31 : 0.18)), y, sz * (D / 2 + 0.02), false);
      // Face on the side wall.
      const q = mesh(uvScale(new THREE.BoxGeometry(long ? 0.36 : 0.62, QH - 0.03, 0.06), 0.3, 0.12), brickMat, house, sx * (W / 2 + 0.02), y, sz * (D / 2 - (long ? 0.18 : 0.31)), false);
      q.rotation.y = Math.PI / 2;
    }
  }
  // A brick string course under the eaves.
  for (const [len, x, z, ry] of [[W + 0.06, 0, D / 2 + 0.02, 0], [W + 0.06, 0, -D / 2 - 0.02, 0], [D + 0.06, W / 2 + 0.02, 0, Math.PI / 2], [D + 0.06, -W / 2 - 0.02, 0, Math.PI / 2]]) {
    const sc = mesh(uvScale(new THREE.BoxGeometry(len, 0.18, 0.08), len / 1.5, 0.1), brickMat, house, x, TOP - 0.12, z, false);
    sc.rotation.y = ry;
  }

  // ---------------- Front: central door, a sash window either side ----------------
  const fz = D / 2 + 0.03;
  // Door with sidelights and a fanlight, all in a brick surround.
  const DW = 1.05;
  const DH = 2.1;
  mesh(uvScale(new THREE.BoxGeometry(DW + 1.3, DH + 0.95, 0.08), 0.8, 1.2), brickMat, house, 0, FLOOR + (DH + 0.95) / 2, fz - 0.01, false);
  mesh(new THREE.BoxGeometry(DW + 1.0, DH + 0.7, 0.06), cream, house, 0, FLOOR + (DH + 0.7) / 2, fz + 0.03, false);
  mesh(new THREE.PlaneGeometry(DW, DH), doorMat, house, 0, FLOOR + DH / 2, fz + 0.07, false);
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(0.3, DH - 0.3), fanMat, house, s * (DW / 2 + 0.2), FLOOR + DH / 2 + 0.1, fz + 0.07, false);
  const fan = mesh(new THREE.CircleGeometry(DW / 2 + 0.3, 20, 0, Math.PI), fanMat, house, 0, FLOOR + DH + 0.02, fz + 0.07, false);
  fan.scale.y = 0.55;
  // Fanlight glazing bars, like sun rays.
  for (let k = 1; k < 6; k++) {
    const a = (k / 6) * Math.PI;
    const bar = mesh(new THREE.BoxGeometry(0.025, 0.4, 0.02), cream, house, Math.cos(a) * 0.38, FLOOR + DH + 0.02 + Math.sin(a) * 0.2, fz + 0.09, false);
    bar.rotation.z = a - Math.PI / 2;
  }
  // A worn stone step and a bootscraper.
  mesh(uvScale(new THREE.BoxGeometry(DW + 0.8, 0.16, 0.5), 0.6, 0.1), stoneMat, house, 0, FLOOR - 0.08, fz + 0.25);

  const sash = (x, z, ry, mat) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    house.add(g);
    const ww = 1.25;
    const wh = 1.6;
    const wy = FLOOR + 0.85 + wh / 2;
    // Brick dressings round the opening, with a flat arch of headers above.
    mesh(uvScale(new THREE.BoxGeometry(ww + 0.5, wh + 0.55, 0.06), 0.6, 1), brickMat, g, 0, wy + 0.05, 0, false);
    mesh(new THREE.BoxGeometry(ww + 0.1, wh + 0.1, 0.05), cream, g, 0, wy, 0.03, false);
    mesh(new THREE.PlaneGeometry(ww, wh), mat, g, 0, wy, 0.06, false);
    // A sandstone sill and a window box of geraniums.
    mesh(new THREE.BoxGeometry(ww + 0.35, 0.09, 0.22), stoneMat, g, 0, wy - wh / 2 - 0.08, 0.1);
    mesh(new THREE.BoxGeometry(ww, 0.2, 0.22), timber, g, 0, wy - wh / 2 - 0.25, 0.14);
    for (let k = 0; k < 7; k++) mesh(new THREE.SphereGeometry(0.07 + R() * 0.04, 6, 5), k % 2 ? leafMat : geranium, g, -ww / 2 + 0.1 + k * (ww - 0.2) / 6, wy - wh / 2 - 0.1, 0.16 + R() * 0.04, false);
    // Will's geranium photo, a row of sprigs standing in the box (shown once it has loaded).
    for (let k = 0; k < 4; k++) card(geraniumCard, g, 0.34, 0.34, -ww / 2 + 0.15 + k * (ww - 0.3) / 3, wy - wh / 2 - 0.17, 0.2 + (k % 2) * 0.03, (R() - 0.5) * 0.4);
    return g;
  };
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4a6a30', roughness: 0.85 });
  const geranium = new THREE.MeshStandardMaterial({ color: '#d0403a', roughness: 0.7, emissive: '#400808', emissiveIntensity: 0.2 });
  const geraniumCard = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  cardsFor(geraniumCard, 'geranium', [leafMat, geranium]);
  sash(-2.6, fz, 0, winMat);
  sash(2.6, fz, 0, winMat2);
  // Side windows.
  sash(W / 2 + 0.03, -0.6, Math.PI / 2, winMat);
  sash(-W / 2 - 0.03, 0.6, -Math.PI / 2, winMat);

  // ---------------- The hipped roof ----------------
  const hw = W / 2 + over;
  const hd = D / 2 + over;
  const rise = hd * Math.tan(pitch);
  const ridgeHalf = Math.max(0.01, hw - hd);
  const eaveY = TOP;
  const apexY = eaveY + rise;
  const roofGeo = new THREE.BufferGeometry();
  const rv = [
    -hw, eaveY, hd, hw, eaveY, hd, ridgeHalf, apexY, 0, -hw, eaveY, hd, ridgeHalf, apexY, 0, -ridgeHalf, apexY, 0,
    hw, eaveY, -hd, -hw, eaveY, -hd, -ridgeHalf, apexY, 0, hw, eaveY, -hd, -ridgeHalf, apexY, 0, ridgeHalf, apexY, 0,
    hw, eaveY, hd, hw, eaveY, -hd, ridgeHalf, apexY, 0,
    -hw, eaveY, -hd, -hw, eaveY, hd, -ridgeHalf, apexY, 0,
  ];
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  const ruv = [];
  for (let i = 0; i < rv.length; i += 3) {
    const tri = Math.floor(i / 9);
    ruv.push((tri < 4 ? rv[i] : rv[i + 2]) * 6.6, (rv[i + 1] - eaveY) * 0.6);
  }
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  roofGeo.computeVertexNormals();
  const corr = canvasTex(64, 8, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#202020'); gr.addColorStop(0.5, '#e0e0e0'); gr.addColorStop(1, '#202020');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });
  corr.wrapS = corr.wrapT = THREE.RepeatWrapping;
  // Galvanised iron gone soft grey and streaky with age: sheets of slightly different tone, nail
  // rows along the battens, rust bleeding down from each nail, and lichen low on the slope.
  const roofTex = canvasTex(512, 256, (g, w, h) => {
    const r = rng(404);
    g.fillStyle = '#9a9c98';
    g.fillRect(0, 0, w, h);
    const SHEET = w / 4;
    for (let k = 0; k < 4; k++) {
      const v = 140 + Math.floor(r() * 30);
      g.fillStyle = `rgb(${v}, ${v + 2}, ${v - 2})`;
      g.fillRect(k * SHEET, 0, SHEET, h);
      // A brighter lap line where sheets overlap.
      g.fillStyle = 'rgba(230, 232, 226, 0.35)';
      g.fillRect(k * SHEET, 0, 3, h);
      g.fillStyle = 'rgba(40, 40, 40, 0.3)';
      g.fillRect(k * SHEET + 3, 0, 2, h);
    }
    // Soft mottling from years of sun.
    for (let k = 0; k < 120; k++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255, 255, 250, 0.06)' : 'rgba(60, 50, 40, 0.07)';
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, 0, 0, Math.PI * 2); g.fill();
    }
    // Nail rows on the battens with rust runs going down the slope.
    for (const row of [0.12, 0.42, 0.72]) {
      const y = row * h;
      for (let x = 6; x < w; x += 12 + r() * 6) {
        g.fillStyle = 'rgba(60, 40, 30, 0.8)';
        g.fillRect(x, y, 2, 2);
        if (r() < 0.45) {
          const len = 10 + r() * 60;
          const run = g.createLinearGradient(0, y, 0, y + len);
          run.addColorStop(0, 'rgba(150, 70, 30, 0.55)');
          run.addColorStop(1, 'rgba(150, 70, 30, 0)');
          g.fillStyle = run;
          g.fillRect(x - 1, y, 3 + r() * 3, len);
        }
      }
    }
    // Lichen and red dust settled along the bottom edge (the eaves are at the bottom of the canvas).
    for (let k = 0; k < 90; k++) {
      const y = h - Math.pow(r(), 2) * h * 0.4;
      g.fillStyle = r() < 0.4 ? 'rgba(170, 160, 90, 0.25)' : 'rgba(170, 90, 50, 0.18)';
      g.beginPath(); g.arc(r() * w, y, 2 + r() * 7, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [1 / (6.6 * 3), 1 / 1.25] });
  underpaint(roofTex, 'iron', streakUnder);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: corr, bumpScale: 6, roughness: 0.6, metalness: 0.55, side: THREE.DoubleSide, color: '#c4c6c0' });
  mesh(roofGeo, roofMat, house);
  const capMat = new THREE.MeshStandardMaterial({ color: '#8a908c', roughness: 0.55, metalness: 0.6 });
  const capLine = (a, b, r = 0.07) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), capMat, house);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  capLine(new THREE.Vector3(-ridgeHalf, apexY + 0.03, 0), new THREE.Vector3(ridgeHalf, apexY + 0.03, 0));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) capLine(new THREE.Vector3(sx * ridgeHalf, apexY + 0.03, 0), new THREE.Vector3(sx * hw, eaveY + 0.03, sz * hd));
  // Finials at each end of the ridge.
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.5, 8), ironTrim, house, s * ridgeHalf, apexY + 0.3, 0);
    mesh(new THREE.SphereGeometry(0.07, 10, 8), ironTrim, house, s * ridgeHalf, apexY + 0.58, 0);
  }
  // Ogee gutters and timber fascia on all four sides.
  for (const [len, x, z, ry] of [[W + 2 * over, 0, hd, 0], [W + 2 * over, 0, -hd, 0], [D + 2 * over, hw, 0, Math.PI / 2], [D + 2 * over, -hw, 0, Math.PI / 2]]) {
    const gu = mesh(new THREE.BoxGeometry(len, 0.14, 0.14), ironTrim, house, x, eaveY - 0.05, z);
    gu.rotation.y = ry;
  }
  // Round downpipes at the corners, with a rain head and a bracket every metre or so.
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = sx * (W / 2 + 0.16);
    const z = sz * (D / 2 + 0.16);
    const len = eaveY - 0.1;
    mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 8), ironTrim, house, x, len / 2 + 0.05, z, false);
    mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), ironTrim, house, x, eaveY - 0.18, z, false);
    for (let y = 0.9; y < len; y += 1.1) mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), ironTrim, house, x, y, z, false);
  }
  // Red dust splashed up the bottom of the walls by every storm since.
  const splash = canvasTex(8, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, 'rgba(150,70,36,0.6)');
    gr.addColorStop(0.35, 'rgba(160,80,44,0.28)');
    gr.addColorStop(1, 'rgba(160,80,44,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const splashMat = new THREE.MeshStandardMaterial({ map: splash, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const [len, x, z, ry] of [[W, 0, -D / 2 - 0.012, Math.PI], [D, W / 2 + 0.012, 0, Math.PI / 2], [D, -W / 2 - 0.012, 0, -Math.PI / 2], [W, 0, D / 2 + 0.012, 0]]) {
    const sp = mesh(new THREE.PlaneGeometry(len, 0.9), splashMat, house, x, FLOOR + 0.45, z, false);
    sp.rotation.y = ry;
  }
  // Rusty patch sheets where the old ones blew off.
  for (const [x, f, w, h] of [[-2.4, 0.3, 1.1, 1.3], [3.0, 0.55, 0.9, 1.1]]) {
    const p = mesh(new THREE.PlaneGeometry(w, h), rustSheet, house, x, eaveY + f * rise + 0.03, hd * (1 - f) + 0.02, false);
    p.rotation.x = -(Math.PI / 2 - pitch);
  }
  // Solar panels bolted to the back slope's right end, facing the afternoon.
  for (const dx of [2.2, 3.3]) {
    const p = mesh(new THREE.BoxGeometry(1.0, 0.05, 1.5), solarMat, house, dx, eaveY + 1.1 * Math.tan(pitch) + 0.08, -hd + 1.1);
    p.rotation.x = -pitch;
  }

  // ---------------- Tall brick chimneys with corbelled tops and pots ----------------
  const potMat = new THREE.MeshStandardMaterial({ color: '#b0603e', roughness: 0.8 });
  dress(potMat, 'terracotta', { repeat: [2, 1], bumpScale: 1 });
  for (const [x, z] of [[-W / 2 + 0.6, -0.4], [W / 2 - 0.6, 0.5]]) {
    const h = apexY + 0.9;
    mesh(uvScale(new THREE.BoxGeometry(0.85, h, 0.75), 1.4, h / 1.1), brickMat, house, x, h / 2, z);
    // Corbelled courses stepping out at the top.
    mesh(uvScale(new THREE.BoxGeometry(0.97, 0.12, 0.87), 1.4, 0.15), brickMat, house, x, h - 0.28, z);
    mesh(uvScale(new THREE.BoxGeometry(1.05, 0.12, 0.95), 1.4, 0.15), brickMat, house, x, h - 0.12, z);
    mesh(new THREE.BoxGeometry(1.0, 0.06, 0.9), stoneMat, house, x, h - 0.03, z);
    for (const dz of [-0.17, 0.17]) {
      const pot = mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 12), potMat, house, x, h + 0.21, z + dz);
      void pot;
    }
  }

  // ---------------- The verandah ----------------
  // Flagstone floor edged with a timber kerb.
  // Verandah boards: hardwood, silvered by the sun, running out from the wall, with gaps and nail heads.
  const boardTex = canvasTex(512, 128, (g, w, h) => {
    const r = rng(812);
    const N = 14;
    const bw = w / N;
    for (let k = 0; k < N; k++) {
      const v = 120 + Math.floor(r() * 40);
      g.fillStyle = `rgb(${v + 18}, ${v + 4}, ${v - 14})`;
      g.fillRect(k * bw, 0, bw, h);
      for (let q = 0; q < 14; q++) {
        g.fillStyle = r() < 0.5 ? 'rgba(80, 60, 40, 0.18)' : 'rgba(230, 215, 190, 0.1)';
        g.fillRect(k * bw + r() * bw, 0, 1, h);
      }
      // Butt joints where one board ends and the next begins.
      const j = r() * h;
      g.fillStyle = 'rgba(30, 22, 14, 0.6)';
      g.fillRect(k * bw, j, bw, 1.5);
      g.fillStyle = 'rgba(40, 30, 20, 0.9)';
      g.fillRect(k * bw + bw * 0.3, j - 4, 2, 2);
      g.fillRect(k * bw + bw * 0.7, j + 3, 2, 2);
      g.fillStyle = 'rgba(25, 18, 12, 0.85)';
      g.fillRect(k * bw, 0, 2, h);
    }
    // Red dust blown in along the front edge (the bottom of the picture).
    const dust = g.createLinearGradient(0, h, 0, h * 0.5);
    dust.addColorStop(0, 'rgba(180, 100, 60, 0.4)');
    dust.addColorStop(1, 'rgba(180, 100, 60, 0)');
    g.fillStyle = dust;
    g.fillRect(0, 0, w, h);
  });
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 });
  mesh(uvScale(new THREE.BoxGeometry(W + 0.2, 0.12, VD), 5, 1), boardMat, house, 0, FLOOR - 0.06, D / 2 + VD / 2);
  mesh(new THREE.BoxGeometry(W + 0.3, 0.2, 0.16), timber, house, 0, FLOOR - 0.12, FZ);
  // Slim cast-iron posts with a moulded base and capital, lace brackets either side.
  const postH = 2.8;
  const postXs = [];
  for (let k = 0; k <= 5; k++) postXs.push(-W / 2 + 0.15 + k * ((W - 0.3) / 5));
  for (const x of postXs) {
    mesh(new THREE.CylinderGeometry(0.05, 0.05, postH, 10), ironTrim, house, x, FLOOR + postH / 2, FZ - 0.12);
    mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10), ironTrim, house, x, FLOOR + 0.14, FZ - 0.12);
    mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.14, 10), ironTrim, house, x, FLOOR + postH - 0.07, FZ - 0.12);
  }
  // The lace, as it hangs on a real bullnose verandah: a frieze panel filling each bay between two
  // posts, tucked right up under the beam, and a pair of corner brackets under each frieze, their
  // straight edges against the post and the frieze, so every piece is held up by something.
  const FH = 0.42; // frieze depth
  const friezeTop = FLOOR + postH - 0.04;
  for (let k = 0; k < postXs.length - 1; k++) {
    const x0 = postXs[k] + 0.05, x1 = postXs[k + 1] - 0.05;
    mesh(uvScale(new THREE.PlaneGeometry(x1 - x0, FH), Math.max(1, Math.round((x1 - x0) / 0.8)), 1), laceMat, house, (x0 + x1) / 2, friezeTop - FH / 2, FZ - 0.12, false);
    // A thin iron rail along the frieze's lower edge, which the brackets hang from.
    mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.03), ironTrim, house, (x0 + x1) / 2, friezeTop - FH, FZ - 0.12, false);
    for (const [px, s] of [[x0, 1], [x1, -1]]) {
      const BS = 0.46;
      const b = mesh(new THREE.PlaneGeometry(BS, BS), bracketMat, house, px + s * BS / 2, friezeTop - FH - BS / 2, FZ - 0.12, false);
      b.scale.x = s; // the bracket's straight upright edge sits against the post
    }
  }
  mesh(new THREE.BoxGeometry(W - 0.2, 0.12, 0.12), ironTrim, house, 0, FLOOR + postH + 0.02, FZ - 0.12);
  // The curved, candy-striped roof, springing from just under the main eave.
  const vr = mesh(bullnose(W + 0.2, VD + 0.05, TOP - (FLOOR + postH) - 0.1), stripeMat, house, 0, TOP - 0.15, D / 2);
  void vr;

  // ---------------- Verandah life ----------------
  const cane = new THREE.MeshStandardMaterial({ color: '#c8a870', roughness: 0.9 });
  const cushion = new THREE.MeshStandardMaterial({ color: '#6a8a7e', roughness: 1 });
  const chair = (x, z, ry) => {
    const c = new THREE.Group();
    c.position.set(x, FLOOR, z);
    c.rotation.y = ry;
    house.add(c);
    mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.42, 14), cane, c, 0, 0.21, 0);
    mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.5, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), cane, c, 0, 0.66, 0);
    mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 14), cushion, c, 0, 0.45, 0);
  };
  // A chair faces its local +z. Both front chairs face out, away from the house (Will, Dec 12).
  chair(-3.9, D / 2 + 1.0, 0.3);
  chair(-1.6, D / 2 + 1.1, -0.2);
  mesh(new THREE.BoxGeometry(0.42, 0.4, 0.34), timber, house, -2.75, FLOOR + 0.2, D / 2 + 1.25);
  // A meat safe, a milk can and a hanging kerosene lamp by the door.
  mesh(new THREE.BoxGeometry(0.6, 0.9, 0.45), timber, house, 4.1, FLOOR + 0.45, D / 2 + 0.4);
  mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 12), darkMetal, house, 1.3, FLOOR + 0.28, D / 2 + 0.45);
  const lamp = mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd8a0', emissive: '#ffb860', emissiveIntensity: 0 }), house, 0.9, FLOOR + postH - 0.45, D / 2 + 0.5, false);
  mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 4), darkMetal, house, 0.9, FLOOR + postH - 0.2, D / 2 + 0.5, false);

  // Roses either side of the door and along the front, still flowering out of spite.
  const roseLeaf = new THREE.MeshStandardMaterial({ color: '#3e5a2c', roughness: 0.85 });
  const rose = new THREE.MeshStandardMaterial({ color: '#e07080', roughness: 0.7 });
  const roseLeafCard = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const roseCard = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const wistCard = new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: '#2a1a40', emissiveIntensity: 0.25 });
  const wistLeafCard = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  // The photo leaves replace both the rose and the wisteria blobs, so swap them all together.
  cardsFor(roseLeafCard, 'rose-leaves', [roseLeaf]);
  cardsFor(roseCard, 'rose-flowers', [rose]);
  cardsFor(wistLeafCard, 'wisteria-leaves');
  for (const x of [-1.25, 1.25, -4.4, 4.5]) {
    for (let k = 0; k < 9; k++) {
      const bx = x + (R() - 0.5) * 0.5;
      const by = FLOOR + 0.2 + R() * 0.7;
      const bz = D / 2 + 0.25 + R() * 0.3;
      mesh(new THREE.SphereGeometry(0.12 + R() * 0.08, 7, 6), roseLeaf, house, bx, by, bz, false);
      if (R() < 0.7) mesh(new THREE.SphereGeometry(0.045, 6, 5), rose, house, bx + 0.05, by + 0.08, bz + 0.08, false);
    }
    // The photo version: crossed cards of rose leaves with flowering sprays through them.
    for (let k = 0; k < 3; k++) card(roseLeafCard, house, 0.75, 0.85, x + (k - 1) * 0.2, FLOOR, D / 2 + 0.4, k * 1.1 + R() * 0.3);
    for (let k = 0; k < 2; k++) card(roseCard, house, 0.5, 0.5, x + (k - 0.5) * 0.3, FLOOR + 0.45 + R() * 0.2, D / 2 + 0.5, (R() - 0.5) * 0.8);
  }
  // Wisteria climbing the left end of the verandah and spilling along the frieze.
  const wist = new THREE.MeshStandardMaterial({ color: '#a088d0', roughness: 0.7, emissive: '#2a1a40', emissiveIntensity: 0.25 });
  cardsFor(wistCard, 'wisteria', [wist]);
  const vine = new THREE.MeshStandardMaterial({ color: '#5a4a38', roughness: 0.9 });
  const vineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-W / 2 + 0.15, FLOOR, FZ - 0.05),
    new THREE.Vector3(-W / 2 + 0.2, FLOOR + 1.2, FZ - 0.02),
    new THREE.Vector3(-W / 2 + 0.1, FLOOR + postH - 0.1, FZ),
    new THREE.Vector3(-W / 2 + 1.6, FLOOR + postH + 0.1, FZ + 0.02),
    new THREE.Vector3(-W / 2 + 3.4, FLOOR + postH + 0.05, FZ + 0.02),
  ]);
  mesh(new THREE.TubeGeometry(vineCurve, 24, 0.035, 5), vine, house);
  for (let k = 0; k < 26; k++) {
    const p = vineCurve.getPointAt(0.35 + R() * 0.65);
    mesh(new THREE.SphereGeometry(0.16 + R() * 0.1, 7, 6), roseLeaf, house, p.x + (R() - 0.5) * 0.3, p.y + (R() - 0.5) * 0.2, p.z + 0.05 + R() * 0.15, false);
    if (k % 2 === 0) card(wistLeafCard, house, 0.55, 0.55, p.x + (R() - 0.5) * 0.3, p.y + 0.15, p.z + 0.1, (R() - 0.5) * 0.6, true);
    if (R() < 0.75) {
      // Hanging flower racemes.
      const len = 0.25 + R() * 0.3;
      const fx = p.x + (R() - 0.5) * 0.4, fz2 = p.z + 0.12 + R() * 0.1;
      const fl = mesh(new THREE.ConeGeometry(0.06, len, 6), wist, house, fx, p.y - len / 2 - 0.05, fz2, false);
      fl.rotation.x = Math.PI;
      card(wistCard, house, len * 0.4, len * 1.25, fx, p.y - 0.02, fz2 + 0.02, (R() - 0.5) * 0.6, true);
    }
  }

  // ---------------- A picket fence and a flagstone path to the gate ----------------
  const picket = new THREE.MeshStandardMaterial({ color: '#e4dccb', roughness: 0.8, map: T.oldWood.map });
  dress(picket, 'white-paint', { repeat: [0.5, 1], bumpScale: 1.5 });
  const PF = FZ + 1.8;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 18; k++) {
      const x = side * (0.75 + k * 0.24);
      if (Math.abs(x) > W / 2 + 0.4) break;
      const lean = R() < 0.12 ? (R() - 0.5) * 0.3 : 0;
      const pk = mesh(new THREE.BoxGeometry(0.07, 0.95, 0.025), picket, house, x, 0.47, PF);
      pk.rotation.z = lean;
      mesh(new THREE.ConeGeometry(0.05, 0.1, 4), picket, house, x, 1.0, PF, false).rotation.y = Math.PI / 4;
    }
    mesh(new THREE.BoxGeometry(W / 2 - 0.3, 0.06, 0.04), picket, house, side * (W / 4 + 0.45), 0.75, PF - 0.03);
    mesh(new THREE.BoxGeometry(W / 2 - 0.3, 0.06, 0.04), picket, house, side * (W / 4 + 0.45), 0.3, PF - 0.03);
    mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), picket, house, side * 0.68, 0.57, PF);
  }
  // The gate, left ajar.
  const gate = new THREE.Group();
  gate.position.set(-0.62, 0, PF);
  gate.rotation.y = -0.7;
  house.add(gate);
  for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(0.07, 0.9, 0.025), picket, gate, 0.12 + k * 0.24, 0.47, 0);
  mesh(new THREE.BoxGeometry(1.15, 0.06, 0.04), picket, gate, 0.58, 0.72, -0.03);
  mesh(new THREE.BoxGeometry(1.15, 0.06, 0.04), picket, gate, 0.58, 0.3, -0.03);
  for (let k = 0; k < 6; k++) {
    const f = mesh(new THREE.CylinderGeometry(0.32 + R() * 0.12, 0.34 + R() * 0.1, 0.05, 7), slate, house, (R() - 0.5) * 0.2, 0.02, FZ + 0.4 + k * 0.4, false);
    f.rotation.y = R() * 3;
  }

  // ---------------- The back porch, looking out over the back yard ----------------
  // The same hardwood boards, iron posts and candy-striped bullnose as the front, a back door
  // with a fly screen, a big comfy sofa and a tea crate for a table, and steps down to the lawn.
  const BVD = 2.0;
  const BZ = -(D / 2 + BVD);
  const bz = -D / 2 - 0.03;
  mesh(uvScale(new THREE.BoxGeometry(W + 0.2, 0.12, BVD), 5, 1), boardMat, house, 0, FLOOR - 0.06, -D / 2 - BVD / 2);
  mesh(new THREE.BoxGeometry(W + 0.3, 0.2, 0.16), timber, house, 0, FLOOR - 0.12, BZ);
  for (const x of postXs) {
    mesh(new THREE.CylinderGeometry(0.05, 0.05, postH, 10), ironTrim, house, x, FLOOR + postH / 2, BZ + 0.12);
    mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10), ironTrim, house, x, FLOOR + 0.14, BZ + 0.12);
  }
  for (let k = 0; k < postXs.length - 1; k++) {
    const x0 = postXs[k] + 0.05, x1 = postXs[k + 1] - 0.05;
    mesh(uvScale(new THREE.PlaneGeometry(x1 - x0, FH), Math.max(1, Math.round((x1 - x0) / 0.8)), 1), laceMat, house, (x0 + x1) / 2, friezeTop - FH / 2, BZ + 0.12, false);
    mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.03), ironTrim, house, (x0 + x1) / 2, friezeTop - FH, BZ + 0.12, false);
  }
  mesh(new THREE.BoxGeometry(W - 0.2, 0.12, 0.12), ironTrim, house, 0, FLOOR + postH + 0.02, BZ + 0.12);
  const br = mesh(bullnose(W + 0.2, BVD + 0.05, TOP - (FLOOR + postH) - 0.1), stripeMat, house, 0, TOP - 0.15, -D / 2);
  br.rotation.y = Math.PI;
  // The back door: the same green panels, with a timber fly-screen door half open in front.
  mesh(new THREE.BoxGeometry(DW + 0.3, DH + 0.2, 0.06), cream, house, 0.8, FLOOR + (DH + 0.2) / 2, bz - 0.01, false);
  const bd = mesh(new THREE.PlaneGeometry(DW, DH), doorMat, house, 0.8, FLOOR + DH / 2, bz - 0.05, false);
  bd.rotation.y = Math.PI;
  const screen = new THREE.Group();
  screen.position.set(0.8 + DW / 2, FLOOR, bz - 0.08);
  screen.rotation.y = Math.PI + 0.6;
  house.add(screen);
  for (const [w, h, x, y] of [[0.06, DH, 0.03, DH / 2], [0.06, DH, DW - 0.03, DH / 2], [DW, 0.06, DW / 2, 0.03], [DW, 0.06, DW / 2, DH - 0.03], [DW, 0.06, DW / 2, DH * 0.45]]) {
    mesh(new THREE.BoxGeometry(w, h, 0.04), timber, screen, x, y, 0, false);
  }
  mesh(new THREE.PlaneGeometry(DW - 0.1, DH - 0.1), new THREE.MeshStandardMaterial({ color: '#30302c', transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.9 }), screen, DW / 2, DH / 2, 0, false);
  sash(-2.6, bz, Math.PI, winMat2);
  // Steps down to the back lawn, in front of the door.
  mesh(uvScale(new THREE.BoxGeometry(1.4, 0.16, 0.45), 0.6, 0.1), stoneMat, house, 0.8, FLOOR - 0.24, BZ - 0.22);
  // A big, deep, well-sat-in sofa against the wall, facing out over the yard (Will, Dec 12),
  // with a tea crate in front of it and a teapot.
  {
    const sofa = new THREE.Group();
    sofa.position.set(-2.6, FLOOR, -D / 2 - 0.62);
    sofa.rotation.y = Math.PI; // faces its local +z, so this turns it to face away from the house
    house.add(sofa);
    const fabric = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 1 });
    const plump = new THREE.MeshStandardMaterial({ color: '#a26c48', roughness: 1 });
    const SW = 2.1, SD = 0.9;
    mesh(new THREE.BoxGeometry(SW, 0.3, SD), fabric, sofa, 0, 0.27, 0);
    for (const x of [-SW / 2 + 0.12, SW / 2 - 0.12]) for (const z of [-SD / 2 + 0.1, SD / 2 - 0.1]) mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 6), timber, sofa, x, 0.06, z);
    for (const x of [-0.46, 0.46]) mesh(new THREE.BoxGeometry(0.9, 0.16, SD - 0.22), plump, sofa, x, 0.5, 0.08);
    mesh(new THREE.BoxGeometry(SW, 0.62, 0.22), fabric, sofa, 0, 0.62, -SD / 2 + 0.11);
    for (const x of [-0.46, 0.46]) mesh(new THREE.BoxGeometry(0.86, 0.42, 0.16), plump, sofa, x, 0.78, -SD / 2 + 0.28);
    for (const x of [-SW / 2 + 0.1, SW / 2 - 0.1]) mesh(new THREE.BoxGeometry(0.22, 0.5, SD), fabric, sofa, x, 0.42, 0);
    mesh(new THREE.BoxGeometry(0.34, 0.3, 0.12), cushion, sofa, -0.7, 0.66, -SD / 2 + 0.42);
  }
  mesh(new THREE.BoxGeometry(0.6, 0.38, 0.4), timber, house, -2.6, FLOOR + 0.19, -D / 2 - 1.52);
  mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#c8503a', roughness: 0.4, metalness: 0.2 }), house, -2.5, FLOOR + 0.48, -D / 2 - 1.52);
  // A pot of geraniums on the steps and a hanging basket of ferns.
  mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 12), new THREE.MeshStandardMaterial({ color: '#b8603e', roughness: 0.9 }), house, 1.75, FLOOR + 0.13, -D / 2 - 0.4);
  for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.08, 6, 5), k % 2 ? leafMat : geranium, house, 1.75 + (R() - 0.5) * 0.2, FLOOR + 0.32 + R() * 0.06, -D / 2 - 0.4 + (R() - 0.5) * 0.2, false);
  mesh(new THREE.SphereGeometry(0.28, 10, 8), leafMat, house, 3.6, FLOOR + postH - 0.55, BZ + 0.5, false);

  // Lights for the evening.
  const houseLight = new THREE.PointLight('#ffc070', 0, 10, 1.8);
  houseLight.position.set(0.9, FLOOR + 1.9, D / 2 + 1.2);
  house.add(houseLight);

  // ---------------- Bake ----------------
  // Hundreds of little parts would mean hundreds of draw calls, which phones hate.
  // Bake every part that shares a material into one mesh.
  house.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(house.matrixWorld).invert();
  const buckets = new Map();
  const parts = [];
  house.traverse((o) => { if (o.isMesh && o !== lamp && !o.userData.ao) parts.push(o); });
  for (const o of parts) {
    const key = `${o.material.uuid}|${o.castShadow}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, geos: [] });
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    buckets.get(key).geos.push(g);
    o.parent.remove(o);
  }
  for (const { mat, cast, geos } of buckets.values()) {
    const merged = new THREE.Mesh(mergeGeometries(geos), mat);
    merged.castShadow = cast;
    merged.receiveShadow = true;
    house.add(merged);
  }
  for (const c of [...house.children]) if (c.isGroup && c.children.length === 0) house.remove(c);
  house.updateMatrixWorld(true);
  const wireTo = new THREE.Vector3(W / 2 - 0.2, TOP - 0.2, D / 2 - 0.4).applyMatrix4(house.matrixWorld);

  function update(t, { night }) {
    const n = Math.max(0, night - 0.3);
    winMat.emissiveIntensity = n * 1.3;
    winMat2.emissiveIntensity = n * 0.9;
    fanMat.emissiveIntensity = n * 1.1;
    lamp.material.emissiveIntensity = n * 6;
    houseLight.intensity = n * 5;
  }

  return { group: house, update, wireTo };
}
