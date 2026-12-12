// Walking tracks worn into the grass (Will, Dec 12): one from the road to the Galah Roadhouse's
// front door, so anyone passing has a clear way in, and one from the end of the road to the
// homestead's front gate. Bare red dirt trodden pale down the middle, with a scatter of gravel and
// ragged grassy edges. Two flat ribbons, one shared texture: light on phones.
// Also read by ground.js, so nothing is planted on them and the grass and rocks keep off.
import * as THREE from 'three';
import { canvasTex, rng } from './util.js';
import { heightAt } from './ground.js';
import { underpaint, weatherOver } from './phototex.js';

// Each track: its centre line [x, z] and half its width in metres.
export const TRACKS = [
  // From the road's edge across the grass to the roadhouse door, where the yard path ends.
  { pts: [[-7.4, -18.1], [-4.6, -19.3], [-2.4, -20.6], [-1.2, -21.5]], w: 0.85 },
  // From the end of the road, across the yard path, along the front of the garden beds to the gate.
  { pts: [[-4.0, -4.9], [-0.6, -3.6], [2.5, -2.75], [6.6, -2.7], [8.95, -2.7]], w: 0.5 },
];

// How far a point is from the nearest track's edge (negative inside it).
export function trackGap(x, z) {
  let best = Infinity;
  for (const { pts, w } of TRACKS) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const bx = pts[i + 1][0] - ax;
      const bz = pts[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t) - w);
    }
  }
  return best;
}

export function createTracks(scene) {
  const R = rng(909);
  const tex = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // Packed dirt, fading out raggedly into the grass at both edges.
    for (let y = 0; y < h; y += 4) {
      const l = 0.1 + R() * 0.1;
      const r = 0.9 - R() * 0.1;
      const edge = g.createLinearGradient(0, 0, w, 0);
      edge.addColorStop(0, 'rgba(150,96,62,0)');
      edge.addColorStop(l, 'rgba(160,104,68,0.75)');
      edge.addColorStop(0.5, 'rgba(196,146,108,0.95)');
      edge.addColorStop(r, 'rgba(160,104,68,0.75)');
      edge.addColorStop(1, 'rgba(150,96,62,0)');
      g.fillStyle = edge;
      g.fillRect(0, y, w, 4);
    }
    // Gravel and small stones.
    for (let i = 0; i < 900; i++) {
      const x = w * (0.15 + R() * 0.7);
      const y = R() * h;
      const s = 1 + R() * 3;
      g.fillStyle = `rgba(${150 + R() * 80},${120 + R() * 60},${90 + R() * 50},${0.35 + R() * 0.45})`;
      g.fillRect(x, y, s, s * (0.6 + R() * 0.6));
    }
    // A few tufts of grass pushing through, mostly towards the edges.
    for (let i = 0; i < 60; i++) {
      const x = w * (R() < 0.5 ? 0.12 + R() * 0.18 : 0.7 + R() * 0.18);
      const y = R() * h;
      g.strokeStyle = `rgba(${70 + R() * 40},${100 + R() * 40},${40 + R() * 20},0.7)`;
      g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (R() - 0.5) * 8, y - 4 - R() * 6);
        g.stroke();
      }
    }
  });
  tex.wrapT = THREE.RepeatWrapping;
  // Will's dirt photo under the painted fade, so it reads as real ground.
  underpaint(tex, 'dirt', (c, img, w, h) => {
    const t = document.createElement('canvas');
    t.width = w; t.height = h;
    const g = t.getContext('2d');
    g.drawImage(c.canvas, 0, 0);
    weatherOver(g, img, w, h, 0.7);
    c.save();
    c.globalCompositeOperation = 'source-in';
    c.drawImage(t, 0, 0);
    c.restore();
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const out = [];
  for (const { pts, w } of TRACKS) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const len = curve.getLength();
    const N = Math.max(8, Math.round(len * 2.5));
    const p = [];
    const uv = [];
    const ix = [];
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tan);
      // A touch wider where it meets the road, and wobbling a little like a trodden track does.
      const ww = w * (1 + (1 - t) * 0.25 + Math.sin(t * 17 + w) * 0.06);
      for (const s of [-1, 1]) {
        const x = pt.x - tan.z * ww * s;
        const z = pt.z + tan.x * ww * s;
        p.push(x, heightAt(x, z) + 0.035, z);
        uv.push(s < 0 ? 0 : 1, (t * len) / (w * 4));
      }
      if (i < N) {
        const k = i * 2;
        ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    m.renderOrder = 1;
    m.userData.keep = true;
    scene.add(m);
    out.push(m);
  }
  return out;
}
