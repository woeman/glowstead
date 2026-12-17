// The farm lanes (world/lanes.js), drawn (Will, Dec 17: one kind of path, one width, going
// somewhere): packed red gravel, one metre wide, straight and square to the paddocks, with clean
// edges and nothing growing through. A farm gate stands across each lane where it meets the edge of
// the green. Festoon lights on timber poles zig-zag along every lane, the same strings that once
// lit only the yard by the Galah (Will, Dec 17: "a consistent lighting style around the whole thing"),
// and glow warm after dark. A ribbon per lane, merged poles and wires and one instanced mesh of
// bulbs: light on phones.
import * as THREE from 'three';
import { canvasTex, rng, contactShadow } from './util.js';
import { heightAt } from './ground.js';
import { LANES, LANE_W, laneGap } from './lanes.js';
import { tileAtPoint } from '../farmland.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Kept for ground.js and anything else that asks how far a point is from a path.
export const TRACKS = LANES;
export const trackGap = (x, z) => laneGap(x, z);

export function createTracks(scene, T, avoid = () => false) {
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

  // ---- Festoon lights along every lane ----
  // Grey timber poles, 2.75 m tall, stand just off the gravel and swap sides every few metres, so
  // the strings zig-zag over the lane like the ones in the yard by the Galah always did. Poles keep
  // off other lanes, the house, Mabel and anything else `avoid` names, and off the paddock tiles.
  const SPACING = 5.4;
  const OFF = LANE_W + 0.12;
  const POLE_H = 2.75;
  const chains = [];
  for (const { name, pts } of LANES) {
    if (name === 'galah') continue; // two metres long: the top lane's strings already light the step
    const chain = [];
    let side = 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const dx = (bx - ax) / len;
      const dz = (bz - az) / len;
      const n = Math.max(1, Math.round((len - 1.2) / SPACING));
      for (let k = 0; k <= n; k++) {
        const d0 = 0.6 + ((len - 1.2) * k) / n;
        // Nudge along the lane (never more than a couple of metres) until the pole has a clear spot.
        let spot = null;
        for (const nudge of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
          const d = Math.min(len - 0.3, Math.max(0.3, d0 + nudge));
          const x = ax + dx * d - dz * OFF * side;
          const z = az + dz * d + dx * OFF * side;
          if (laneGap(x, z) < 0.06 || tileAtPoint(x, z) >= 0 || avoid(x, z)) continue;
          spot = [x, z];
          break;
        }
        if (spot) chain.push(spot);
        side = -side;
      }
    }
    if (chain.length > 1) chains.push(chain);
  }
  const greyTimber = new THREE.MeshStandardMaterial({ map: T && T.oldWood ? T.oldWood.map : null, color: '#9a948a', roughness: 0.95 });
  const strWire = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.5 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#e8d8b0', emissive: '#ffb45a', emissiveIntensity: 0.05, roughness: 0.2, metalness: 0.1 });
  const poolMat = new THREE.MeshBasicMaterial({ map: T ? T.glow : null, color: '#ffb060', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const poleGeos = [];
  const wireGeos = [];
  const poolGeos = [];
  const bulbs = [];
  const up = new THREE.Vector3(0, 1, 0);
  let nPoles = 0;
  for (const chain of chains) {
    const tops = chain.map(([x, z]) => {
      const y = heightAt(x, z);
      const pg = new THREE.CylinderGeometry(0.05, 0.058, POLE_H + 0.2, 6);
      pg.translate(x, y + (POLE_H + 0.2) / 2 - 0.1, z);
      poleGeos.push(pg);
      // A little crossbar at the top, with the wire hung off it.
      const cb = new THREE.CylinderGeometry(0.018, 0.018, 0.26, 4);
      cb.rotateZ(Math.PI / 2);
      cb.translate(x, y + POLE_H - 0.02, z);
      wireGeos.push(cb);
      contactShadow(scene, x, z, 0.25, 0.25, 0.32);
      nPoles++;
      return new THREE.Vector3(x, y + POLE_H, z);
    });
    for (let k = 0; k < tops.length - 1; k++) {
      const a = tops[k];
      const b = tops[k + 1];
      const span = a.distanceTo(b);
      const mid = a.clone().lerp(b, 0.5);
      // A gap round the house or a lane crossing, or a string that would hang in front of Mabel: no wire.
      if (span > 12 || avoid(mid.x, mid.z)) continue;
      mid.y -= 0.35 + span * 0.04;
      const c = new THREE.QuadraticBezierCurve3(a, mid, b);
      wireGeos.push(new THREE.TubeGeometry(c, 12, 0.007, 3));
      const nb = Math.round(span / 0.5);
      for (let i = 1; i < nb; i++) {
        const p = c.getPoint(i / nb);
        bulbs.push([p.x, p.y - 0.07, p.z]);
      }
      const pm = c.getPoint(0.5);
      const pl = new THREE.PlaneGeometry(3.4, 3.4);
      pl.rotateX(-Math.PI / 2);
      pl.translate(pm.x, heightAt(pm.x, pm.z) + 0.06, pm.z);
      poolGeos.push(pl);
    }
  }
  const strip = (geos) => geos.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    return n;
  });
  const lightMeshes = [];
  if (poleGeos.length) {
    const poles = new THREE.Mesh(mergeGeometries(strip(poleGeos)), greyTimber);
    poles.castShadow = true;
    poles.receiveShadow = true;
    lightMeshes.push(poles);
    lightMeshes.push(new THREE.Mesh(mergeGeometries(strip(wireGeos)), strWire));
  }
  const bulbGeo = new THREE.SphereGeometry(0.032, 6, 4);
  bulbGeo.scale(1, 1.3, 1);
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, Math.max(1, bulbs.length));
  const m4 = new THREE.Matrix4();
  bulbs.forEach(([x, y, z], i) => bulbMesh.setMatrixAt(i, m4.makeTranslation(x, y, z)));
  bulbMesh.count = bulbs.length;
  lightMeshes.push(bulbMesh);
  if (poolGeos.length) {
    const pools = new THREE.Mesh(mergeGeometries(strip(poolGeos)), poolMat);
    pools.renderOrder = 2;
    lightMeshes.push(pools);
  }
  for (const o of lightMeshes) { o.userData.keep = true; scene.add(o); }
  return {
    meshes: out,
    gates: gates.length,
    poles: nPoles,
    bulbs: bulbs.length,
    update({ night = 0 } = {}) {
      const n = Math.max(0, night - 0.15);
      bulbMat.emissiveIntensity = 0.05 + n * 3.4;
      poolMat.opacity = n * 0.32;
    },
  };
}
