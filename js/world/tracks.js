// The farm lanes (world/lanes.js), drawn (Will, Dec 17: one kind of path, one width, going
// somewhere): packed red gravel, one metre wide, straight and square to the paddocks, with clean
// edges and nothing growing through. A farm gate stands across each lane where it meets the edge of
// the green. Little solar lights stand along the lanes where they pass lawn (not crops), and glow
// warm after dark. A ribbon per lane and a few instanced meshes: light on phones.
import * as THREE from 'three';
import { canvasTex, rng, contactShadow } from './util.js';
import { heightAt } from './ground.js';
import { LANES, LANE_W, laneGap } from './lanes.js';
import { tileAtPoint } from '../farmland.js';

// Kept for ground.js and anything else that asks how far a point is from a path.
export const TRACKS = LANES;
export const trackGap = (x, z) => laneGap(x, z);

export function createTracks(scene) {
  const R = rng(909);
  // Packed red gravel, the same all the way along: a paler, worn middle, two faint wheel lines,
  // and a narrow soft edge so it sits in the grass without a hard cut.
  const tex = canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const across = g.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, 'rgba(150,84,52,0)');
    across.addColorStop(0.07, 'rgba(158,90,56,1)');
    across.addColorStop(0.28, 'rgba(176,106,68,1)');
    across.addColorStop(0.5, 'rgba(186,118,78,1)');
    across.addColorStop(0.72, 'rgba(176,106,68,1)');
    across.addColorStop(0.93, 'rgba(158,90,56,1)');
    across.addColorStop(1, 'rgba(150,84,52,0)');
    g.fillStyle = across;
    g.fillRect(0, 0, w, h);
    // Two faint wheel lines.
    for (const x of [0.3, 0.7]) {
      g.fillStyle = 'rgba(120,66,42,0.22)';
      g.fillRect(w * x - 6, 0, 12, h);
    }
    // Fine gravel, evenly spread.
    for (let i = 0; i < 2200; i++) {
      const x = w * (0.08 + R() * 0.84);
      const y = R() * h;
      const s = 1 + R() * 2.2;
      const l = R();
      g.fillStyle = l < 0.5 ? `rgba(${120 + R() * 40},${64 + R() * 24},${40 + R() * 16},0.55)` : `rgba(${210 + R() * 30},${160 + R() * 40},${120 + R() * 40},0.5)`;
      g.fillRect(x, y, s, s * (0.6 + R() * 0.6));
    }
  });
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  // Raised a little clear of the ground and drawn after it, so no bump in the grass can swallow it.
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const lift = (x, z) => Math.max(heightAt(x, z), heightAt(x + 0.3, z), heightAt(x - 0.3, z), heightAt(x, z + 0.3), heightAt(x, z - 0.3)) + 0.06;
  const ACROSS = [-1, -0.5, 0, 0.5, 1];
  const lamps = [];
  const gates = [];
  const out = [];
  for (const { pts, ends } of LANES) {
    // Each lane is a run of straight legs; a little past each end so it tucks under whatever it meets.
    const legs = [];
    for (let i = 0; i < pts.length - 1; i++) legs.push([pts[i], pts[i + 1]]);
    const p = [];
    const uv = [];
    const ix = [];
    let run = 0;
    for (const [[ax, az], [bx, bz]] of legs) {
      const len = Math.hypot(bx - ax, bz - az);
      const dx = (bx - ax) / len;
      const dz = (bz - az) / len;
      const ext0 = LANE_W;
      const ext1 = LANE_W;
      const total = len + ext0 + ext1;
      const N = Math.max(2, Math.round(total * 1.2));
      const base = p.length / 3;
      for (let i = 0; i <= N; i++) {
        const d = -ext0 + (total * i) / N;
        const cx = ax + dx * d;
        const cz = az + dz * d;
        for (const s of ACROSS) {
          const x = cx - dz * LANE_W * s;
          const z = cz + dx * LANE_W * s;
          p.push(x, lift(x, z), z);
          uv.push((s + 1) / 2, (run + d) / 4);
        }
        if (i < N) {
          const k = base + i * ACROSS.length;
          const C = ACROSS.length;
          for (let c = 0; c < C - 1; c++) ix.push(k + c, k + c + C, k + c + 1, k + c + 1, k + c + C, k + c + C + 1);
        }
      }
      // Solar lights every 6 m or so, swapping sides, only where the side is lawn, not a paddock.
      let side = 1;
      for (let d = 2.5; d < len - 1.5; d += 6) {
        for (const sd of [side, -side]) {
          const x = ax + dx * d - dz * (LANE_W + 0.3) * sd;
          const z = az + dz * d + dx * (LANE_W + 0.3) * sd;
          if (tileAtPoint(x, z) >= 0 || tileAtPoint(x - dz * 0.6 * sd, z + dx * 0.6 * sd) >= 0) continue;
          if (laneGap(x, z) < 0.2) continue;
          lamps.push([x, heightAt(x, z), z]);
          break;
        }
        side = -side;
      }
      run += len;
    }
    // A farm gate across the lane where it meets the edge of the green.
    ends.forEach((e, k) => {
      if (e !== 'gate') return;
      const [ex, ez] = k === 0 ? pts[0] : pts[pts.length - 1];
      const [ox, oz] = k === 0 ? pts[1] : pts[pts.length - 2];
      gates.push({ x: ex, z: ez, ry: Math.atan2(ex - ox, ez - oz) });
    });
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

  // ---- Farm gates: two strainer posts and a galvanised tube gate, with a run of post-and-wire
  // fence either side along the edge of the green ----
  const timber = new THREE.MeshStandardMaterial({ color: '#7a6450', roughness: 0.95 });
  const galv = new THREE.MeshStandardMaterial({ color: '#b8bcbc', roughness: 0.45, metalness: 0.7 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#6a6a66', roughness: 0.6, metalness: 0.5 });
  const gateGroup = new THREE.Group();
  scene.add(gateGroup);
  const postGeo = new THREE.CylinderGeometry(0.07, 0.08, 1.4, 7);
  postGeo.translate(0, 0.6, 0);
  const smallPost = new THREE.CylinderGeometry(0.04, 0.05, 1.05, 6);
  smallPost.translate(0, 0.45, 0);
  const tube = (len) => new THREE.CylinderGeometry(0.025, 0.025, len, 6);
  for (const G of gates) {
    const g = new THREE.Group();
    g.position.set(G.x, heightAt(G.x, G.z), G.z);
    g.rotation.y = G.ry;
    gateGroup.add(g);
    const W = LANE_W * 2 + 0.5;
    for (const sx of [-W / 2, W / 2]) {
      const m = new THREE.Mesh(postGeo, timber);
      m.position.set(sx, 0, 0);
      m.castShadow = true;
      g.add(m);
    }
    // The gate: five rails, two stiles and a brace.
    const gw = W - 0.16;
    for (let k = 0; k < 5; k++) {
      const r = new THREE.Mesh(tube(gw), galv);
      r.rotation.z = Math.PI / 2;
      r.position.set(0, 0.22 + k * 0.2, 0);
      g.add(r);
    }
    for (const sx of [-gw / 2, gw / 2]) {
      const st = new THREE.Mesh(tube(0.86), galv);
      st.position.set(sx, 0.63, 0);
      g.add(st);
    }
    const brace = new THREE.Mesh(tube(Math.hypot(gw, 0.8)), galv);
    brace.rotation.z = Math.atan2(gw, 0.8);
    brace.position.set(0, 0.62, 0);
    g.add(brace);
    // Fence either side: three posts and two wires.
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 3; k++) {
        const m = new THREE.Mesh(smallPost, timber);
        m.position.set(side * (W / 2 + k * 1.6), 0, 0);
        m.castShadow = true;
        g.add(m);
      }
      for (const y of [0.5, 0.85]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 4.8, 3), wireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * (W / 2 + 2.4), y, 0);
        g.add(w);
      }
    }
    contactShadow(g, 0, 0, W * 0.6, 0.35, 0.35);
  }

  // ---- Solar lights ----
  const m4 = new THREE.Matrix4();
  const postGeo2 = new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6);
  postGeo2.translate(0, 0.21, 0);
  const capGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.07, 10);
  capGeo.translate(0, 0.45, 0);
  const posts = new THREE.InstancedMesh(postGeo2, new THREE.MeshStandardMaterial({ color: '#2c2c2a', roughness: 0.6, metalness: 0.5 }), Math.max(1, lamps.length));
  const capMat = new THREE.MeshStandardMaterial({ color: '#f0e4c8', emissive: '#ffb45a', emissiveIntensity: 0, roughness: 0.4 });
  const caps = new THREE.InstancedMesh(capGeo, capMat, Math.max(1, lamps.length));
  lamps.forEach(([x, y, z], i) => {
    m4.makeTranslation(x, y, z);
    posts.setMatrixAt(i, m4);
    caps.setMatrixAt(i, m4);
  });
  posts.count = lamps.length;
  caps.count = lamps.length;
  for (const o of [posts, caps]) { o.userData.keep = true; scene.add(o); }
  return {
    meshes: out,
    gates: gates.length,
    update({ night = 0 } = {}) {
      capMat.emissiveIntensity = night * 3.2;
    },
  };
}
