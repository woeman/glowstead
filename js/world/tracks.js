// Walking tracks worn into the grass (Will, Dec 12): one from the road to the Galah Roadhouse's
// front door, so anyone passing has a clear way in, and one from the end of the road to the
// homestead's front gate. Bare red dirt trodden pale down the middle, with a scatter of gravel and
// ragged grassy edges, lined with pale stones and little solar lights that glow after dark (Will
// couldn't make them out at first). Two ribbons and three instanced meshes: light on phones.
// Also read by ground.js, so nothing is planted on them and the grass and rocks keep off.
import * as THREE from 'three';
import { canvasTex, rng } from './util.js';
import { heightAt } from './ground.js';

// Each track: its centre line [x, z] and half its width in metres.
export const TRACKS = [
  // From the road's edge across the grass to the roadhouse door, where the yard path ends.
  { pts: [[-7.4, -18.1], [-4.6, -19.3], [-2.4, -20.6], [-1.2, -21.5]], w: 0.85 },
  // From the end of the road, across the yard path, along the front of the garden beds to the gate.
  { pts: [[-4.0, -4.9], [-0.6, -3.6], [2.5, -2.75], [6.6, -2.7], [8.95, -2.7]], w: 0.5 },
  // From the open grass at the front, through where the first patch of crops stood and up the west
  // side of the garden beds to join the track above (Will, Dec 12). Tiles it crossed moved to
  // ground nearby, so saves keep every tile.
  { pts: [[-1.0, 8.4], [-1.5, 5.2], [-2.6, 2.6], [-2.85, -0.6], [-2.2, -3.4]], w: 0.55, fresh: true },
];

// How far a point is from the nearest track's edge (negative inside it). With old = true, only the
// tracks that were there before the front path (the farm's tiles were laid out round those).
export function trackGap(x, z, old = false) {
  let best = Infinity;
  for (const { pts, w, fresh } of TRACKS) {
    if (old && fresh) continue;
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
  // Raised a little clear of the ground and drawn after it, so no bump in the grass can swallow it.
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const lift = (x, z) => Math.max(heightAt(x, z), heightAt(x + 0.3, z), heightAt(x - 0.3, z), heightAt(x, z + 0.3), heightAt(x, z - 0.3)) + 0.06;
  const ACROSS = [-1, -0.5, 0, 0.5, 1];
  const stones = [];
  const lamps = [];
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
    const C = ACROSS.length;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tan);
      // A touch wider where it meets the road, and wobbling a little like a trodden track does.
      const ww = w * (1 + (1 - t) * 0.25 + Math.sin(t * 17 + w) * 0.06);
      for (const s of ACROSS) {
        const x = pt.x - tan.z * ww * s;
        const z = pt.z + tan.x * ww * s;
        p.push(x, lift(x, z), z);
        uv.push((s + 1) / 2, (t * len) / (w * 4));
      }
      if (i < N) {
        const k = i * C;
        for (let c = 0; c < C - 1; c++) ix.push(k + c, k + c + C, k + c + 1, k + c + 1, k + c + C, k + c + C + 1);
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
    // Pale stones lining both edges, so the track reads as a path from the cameras.
    for (let d = 0.2; d < len - 0.1; d += 0.42 + R() * 0.12) {
      const t = d / len;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tan);
      const ww = w * (1 + (1 - t) * 0.25) + 0.08;
      for (const s of [-1, 1]) {
        if (R() < 0.12) continue;
        const x = pt.x - tan.z * ww * s + (R() - 0.5) * 0.06;
        const z = pt.z + tan.x * ww * s + (R() - 0.5) * 0.06;
        stones.push([x, heightAt(x, z) + 0.02, z, R() * 6, 0.7 + R() * 0.6]);
      }
    }
    // Little solar garden lights every few metres, swapping sides, that glow warm after dark.
    let side = 1;
    for (let d = 1.0; d < len - 0.5; d += 2.4) {
      const t = d / len;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tan);
      const ww = w * (1 + (1 - t) * 0.25) + 0.3;
      const x = pt.x - tan.z * ww * side;
      const z = pt.z + tan.x * ww * side;
      lamps.push([x, heightAt(x, z), z]);
      side = -side;
    }
  }
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const stoneGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const stoneMesh = new THREE.InstancedMesh(stoneGeo, new THREE.MeshStandardMaterial({ color: '#cbbfa8', roughness: 0.9 }), stones.length);
  stones.forEach(([x, y, z, r, s], i) => {
    stoneMesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e.set(r, r * 1.7, r * 0.6)), sc.set(s * 1.3, s * 0.55, s)));
  });
  stoneMesh.receiveShadow = true;
  stoneMesh.userData.keep = true;
  scene.add(stoneMesh);
  const postGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6);
  postGeo.translate(0, 0.21, 0);
  const capGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.07, 10);
  capGeo.translate(0, 0.45, 0);
  const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: '#2c2c2a', roughness: 0.6, metalness: 0.5 }), lamps.length);
  const capMat = new THREE.MeshStandardMaterial({ color: '#f0e4c8', emissive: '#ffb45a', emissiveIntensity: 0, roughness: 0.4 });
  const caps = new THREE.InstancedMesh(capGeo, capMat, lamps.length);
  lamps.forEach(([x, y, z], i) => {
    m4.makeTranslation(x, y, z);
    posts.setMatrixAt(i, m4);
    caps.setMatrixAt(i, m4);
  });
  for (const o of [posts, caps]) { o.userData.keep = true; scene.add(o); }
  return {
    meshes: out,
    update({ night = 0 } = {}) {
      capMat.emissiveIntensity = night * 3.2;
    },
  };
}
