// A little timber dinghy on the big back pond: faded teal paint over grey boards, a white
// gunwale, one seat and a pair of oars shipped inside, tied by a slack rope to a stake on the bank.
// It bobs and swings gently on its rope. Eleven meshes, no textures to load.
import * as THREE from 'three';

export function createDinghy(parent, P, waterY, R) {
  const g = new THREE.Group();
  parent.add(g);
  const paint = new THREE.MeshStandardMaterial({ color: '#4f8a84', roughness: 0.85 });
  const inside = new THREE.MeshStandardMaterial({ color: '#8a7a66', roughness: 0.95 });
  const trim = new THREE.MeshStandardMaterial({ color: '#d8d2c2', roughness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9 });
  const rope = new THREE.MeshStandardMaterial({ color: '#b8a27a', roughness: 1 });

  // The hull's outline from above: square stern, pointed bow. 2.6 m long, 1.1 m wide.
  const plan = (s) => {
    const sh = new THREE.Shape();
    sh.moveTo(-1.3 * s, -0.5 * s);
    sh.lineTo(0.4 * s, -0.55 * s);
    sh.quadraticCurveTo(1.15 * s, -0.45 * s, 1.3 * s, 0);
    sh.quadraticCurveTo(1.15 * s, 0.45 * s, 0.4 * s, 0.55 * s);
    sh.lineTo(-1.3 * s, 0.5 * s);
    sh.closePath();
    return sh;
  };
  const hull = new THREE.ExtrudeGeometry(plan(1), { depth: 0.42, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 10 });
  hull.rotateX(-Math.PI / 2);
  // Narrow the bottom so it sits in the water like a boat, not a box.
  {
    const p = hull.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = 0.72 + 0.28 * Math.min(1, Math.max(0, (y + 0.05) / 0.5));
      p.setZ(i, p.getZ(i) * k);
      // The bow rises a little.
      p.setY(i, y + Math.max(0, p.getX(i) - 0.6) * 0.12 * (y > 0.2 ? 1 : 0.4));
    }
    hull.computeVertexNormals();
  }
  const body = new THREE.Mesh(hull, paint);
  body.castShadow = true;
  g.add(body);
  // The inside: a darker floor and the inner face of the planks, set just under the rim.
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(plan(0.86), 10), inside);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.44;
  floor.scale.set(1, 0.9, 1);
  g.add(floor);
  // A white gunwale round the top edge.
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(plan(1.02).getSpacedPoints(40).map((v) => new THREE.Vector3(v.x, 0.5, -v.y * 0.98)), true), 60, 0.035, 5, true), trim);
  g.add(rim);
  // One seat across the middle and a little one at the stern.
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.0), wood);
  seat.position.set(-0.1, 0.4, 0);
  g.add(seat);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.86), wood);
  stern.position.set(-1.05, 0.38, 0);
  g.add(stern);
  // Two oars resting along the seats.
  for (const s of [-1, 1]) {
    const oar = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.0, 6), wood);
    shaft.rotation.z = Math.PI / 2;
    oar.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.13), wood);
    blade.position.x = 1.1;
    oar.add(blade);
    oar.position.set(-0.2, 0.47, s * 0.28);
    oar.rotation.y = s * 0.08;
    g.add(oar);
  }

  // Where it floats: off the near bank, bow out towards the middle.
  const home = new THREE.Vector3(P.x - P.rx * 0.38, waterY - 0.16, P.z + P.rz * 0.35);
  g.position.copy(home);
  g.rotation.y = 0.5;
  // A stake on the bank and a slack rope out to the bow.
  const bank = new THREE.Vector3(P.x - P.rx * 0.98, waterY + 0.05, P.z + P.rz * 0.62);
  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), wood);
  stake.position.copy(bank).add(new THREE.Vector3(0, 0.3, 0));
  stake.rotation.z = 0.12;
  parent.add(stake);
  const ropeGeo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()), 12, 0.012, 4);
  const line = new THREE.Mesh(ropeGeo, rope);
  parent.add(line);
  const bow = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const top = new THREE.Vector3();
  let last = -1;
  const phase = R() * 6;

  function update(t, wind = 1) {
    const w = Math.min(2, wind);
    g.position.set(home.x + Math.sin(t * 0.11 + phase) * 0.15 * w, home.y + Math.sin(t * 1.3 + phase) * 0.02, home.z + Math.cos(t * 0.09) * 0.12 * w);
    g.rotation.y = 0.5 + Math.sin(t * 0.07 + phase) * 0.12 * w;
    g.rotation.z = Math.sin(t * 1.1) * 0.025;
    g.rotation.x = Math.sin(t * 0.9 + 1) * 0.02;
    // Redraw the rope a few times a second, not every frame.
    if (t - last < 0.25) return;
    last = t;
    g.updateMatrixWorld();
    bow.set(1.3, 0.48, 0).applyMatrix4(g.matrix);
    top.copy(bank).add(new THREE.Vector3(0, 0.55, 0));
    mid.copy(bow).add(top).multiplyScalar(0.5);
    mid.y = waterY - 0.04;
    line.geometry.dispose();
    line.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(top, mid, bow), 12, 0.012, 4);
  }
  return { group: g, update };
}
