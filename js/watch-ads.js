// The advertising mile, for watch mode only: all ten of Will's satirical ads on hoardings of their own up
// the road past the town, in the evening light. Built the first time the camera goes up there.
import * as THREE from 'three';
import { ADS, paper } from './world/posters.js';
import { heightAt } from './world/ground.js';
import { ROAD } from './world/distance.js';

// The road as a smooth line, by how far north it has got.
const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
export const roadX = (() => {
  const pts = curve.getPoints(400);
  return (z) => { let best = pts[0]; for (const p of pts) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p; return best.x; };
})();

// Left and right of the road by turns, each turned a little towards whoever is coming.
export const HOARDINGS = ADS.map((ad, i) => {
  const z = -92 - i * 7.2;
  const side = i % 2 ? 1 : -1;
  return { ad, side, x: roadX(z) + side * 5.6, z, ry: -side * 0.42, tall: 5.4 + (i * 37 % 10) / 14, lean: ((i * 53 % 9) - 4) * 0.006 };
});

export function createHoardings(scene) {
  const root = new THREE.Group();
  root.userData.keep = true;
  const timber = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.95 });
  const ply = new THREE.MeshStandardMaterial({ color: '#7a6a54', roughness: 0.95 });
  const tin = new THREE.MeshStandardMaterial({ color: '#5a5a54', roughness: 0.6, metalness: 0.5 });
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffd890', emissiveIntensity: 0.4 });
  const sheets = [];
  HOARDINGS.forEach((H, i) => {
    const g = new THREE.Group();
    g.position.set(H.x, heightAt(H.x, H.z) - 0.1, H.z);
    g.rotation.set(0, H.ry, H.lean);
    const box = (w, h, d, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const mid = H.tall - 2.35;
    for (const x of [-1.35, 1.35]) { box(0.16, H.tall, 0.16, timber, x, H.tall / 2, -0.14); box(0.1, H.tall * 0.9, 0.1, timber, x, H.tall * 0.42, -0.95, 0.34); }
    box(3.2, 4.5, 0.07, ply, 0, mid, -0.05);
    for (const y of [-2.27, 2.27]) box(3.4, 0.12, 0.2, timber, 0, mid + y, 0);
    for (const x of [-1.62, 1.62]) box(0.12, 4.6, 0.2, timber, x, mid, 0);
    // Two tin-shaded lamps on brackets, so the ads can be read after dark.
    for (const x of [-0.8, 0.8]) {
      box(0.04, 0.04, 0.7, tin, x, mid + 2.42, 0.36);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 14, 1, true), tin); shade.position.set(x, mid + 2.36, 0.72); g.add(shade);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bulb); b.position.set(x, mid + 2.29, 0.72); g.add(b);
    }
    const m = paper(g, 2.94, 4.3, 0, mid, 0.0, 0, H.ad, 11 + i * 3);
    m.material.emissive = new THREE.Color('#ffeedd');
    m.material.emissiveIntensity = 0;
    sheets.push(m.material);
    root.add(g);
  });
  scene.add(root);
  return {
    root,
    night(k) {
      bulb.emissiveIntensity = 0.3 + k * 4;
      for (const m of sheets) { if (m.map && m.emissiveMap !== m.map) { m.emissiveMap = m.map; m.needsUpdate = true; } m.emissiveIntensity = m.map ? 0.2 + k * 0.4 : 0; }
    },
  };
}
