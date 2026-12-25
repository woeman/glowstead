// Gum trees, for the farm (ground.js) and the places further out (js/world/areas/).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, contactShadow, canvasTex } from './util.js';
import { dress, loadPhoto } from './phototex.js';

// A seamless photo as a repeating texture (null if it can't load).
export function photoTex(name) {
  return loadPhoto(name).then((img) => {
    if (!img) return null;
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
}
// A soft round fade, white in the middle to black at the rim, as an alpha map for ground decals.
function radialFade() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#ddd'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Returns gum(parent, x, y, z, size, seed, alive), which plants one. Every tree shares the same materials.
export function createGums(T) {
  // ---- Gum trees: smooth, continuous limbs that taper from a flared, buttressed base ----
  // Each limb is one bent tube (no joins to show), thinner and with fewer sides the further out it
  // goes. Most of the gums are long dead and bleached; the one beside the cottage is hanging on,
  // with a thin crown of drooping grey-green leaves.
  const barkMat = new THREE.MeshStandardMaterial({ map: T.bark.map, bumpMap: T.bark.bump, bumpScale: 1.5, color: '#efe6da', roughness: 0.85 });
  // Living gums get Will's ghost gum bark photo, the dead ones his bleached dead-wood photo.
  const liveBarkMat = barkMat.clone();
  dress(liveBarkMat, 'ghost-bark', { repeat: [2, 2], bumpScale: 1.5, roughness: 0.7 });
  dress(barkMat, 'dead-wood', { repeat: [2, 2], bumpScale: 2 });
  // Gum leaves: long, sickle-shaped, hanging in loose sprays, drawn on a see-through sheet.
  const gumLeafTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const LR = rng(77);
    for (let i = 0; i < 70; i++) {
      const x = 20 + LR() * (w - 40), y = 10 + LR() * (h - 60);
      const ln = 26 + LR() * 30, wd = 4 + LR() * 3.5, bend = (LR() - 0.5) * 0.6;
      const tone = LR();
      g.save();
      g.translate(x, y);
      g.rotate((LR() - 0.5) * 0.9);
      g.fillStyle = `rgb(${92 + tone * 40},${112 + tone * 36},${86 + tone * 30})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(wd + bend * ln, ln * 0.45, bend * ln * 1.4, ln);
      g.quadraticCurveTo(-wd + bend * ln, ln * 0.45, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(210,200,160,0.5)';
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend * ln, ln * 0.45, bend * ln * 1.4, ln); g.stroke();
      g.restore();
    }
    // Thin twigs holding the sprays.
    g.strokeStyle = '#6a4a38';
    g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(LR() * w, h * 0.3, LR() * w, h * 0.6); g.stroke(); }
  });
  const leafMat = new THREE.MeshStandardMaterial({ map: gumLeafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: '#dfe4d0' });
  dress(leafMat, 'gum-spray', { png: true, tint: '#f2f4ea' });
  // Fallen leaves, twigs and bark under each gum: a disc of Will's leaf-litter photo that fades out.
  const litterMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, alphaMap: radialFade(), roughness: 1, color: '#ffffff', opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  photoTex('leaf-litter').then((t) => { if (t) { t.repeat.set(2, 2); litterMat.map = t; litterMat.opacity = 0.95; litterMat.needsUpdate = true; } });

  function limb(parts, pts, r0, r1, radial, flare) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.max(3, pts.length * 2);
    const tg = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = tg.attributes.position;
    const uv = tg.attributes.uv;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    const lenTot = curve.getLength();
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / (radial + 1)), f = ring / segs;
      curve.getPointAt(f, c);
      v.fromBufferAttribute(pos, i).sub(c);
      const a = (i % (radial + 1)) / radial * Math.PI * 2;
      let r = r0 + (r1 - r0) * Math.pow(f, 0.8);
      // Buttress roots at the base of the trunk; knobbly bumps elsewhere.
      if (flare) r *= 1 + 1.1 * Math.exp(-f * lenTot * 3.2) * (0.75 + 0.25 * Math.sin(a * 5 + 1));
      r *= 1 + 0.06 * Math.sin(a * 3 + f * 17) + 0.04 * Math.sin(f * 41);
      v.multiplyScalar(r).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
      // Bark streaks run along the limb: around the limb is across the texture, along it is down it.
      uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 9)), uv.getX(i) * lenTot * 0.45);
    }
    // Cap the far end so it doesn't show a hole.
    tg.computeVertexNormals();
    parts.push(tg);
    return curve;
  }

  function gum(parent, x, y, z, s, seed, alive = false) {
    const Rt = rng(seed);
    const parts = [];
    const leaves = [];
    const tips = [];
    function branch(start, dir, len, rad, depth) {
      const n = depth === 0 ? 5 : 3;
      const pts = [start.clone()];
      const d = dir.clone();
      let p = start.clone();
      for (let k = 0; k < n; k++) {
        d.add(new THREE.Vector3((Rt() - 0.5) * 0.5, depth === 0 ? 0.05 : 0.12, (Rt() - 0.5) * 0.5)).normalize();
        p = p.clone().addScaledVector(d, len / n);
        pts.push(p);
      }
      const radial = [12, 9, 7, 5, 4][depth];
      const end = rad * 0.55;
      limb(parts, pts, rad, end, radial, depth === 0);
      if (depth >= 4 || rad < 0.02) { tips.push([p, d.clone()]); return; }
      const kids = depth === 0 ? 3 : 2 + (Rt() < 0.3 ? 1 : 0);
      for (let i = 0; i < kids; i++) {
        // Branch from partway up the parent too, not only its tip.
        const at = pts[Math.max(1, pts.length - 1 - (i === 0 ? 0 : Math.floor(Rt() * 2)))];
        const nd = d.clone().add(new THREE.Vector3((Rt() - 0.5) * 1.7, Rt() * 0.5, (Rt() - 0.5) * 1.7)).normalize();
        branch(at.clone().addScaledVector(nd, -rad * 0.3), nd, len * (0.55 + Rt() * 0.22), end * (0.75 + Rt() * 0.15), depth + 1);
      }
    }
    branch(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3((Rt() - 0.5) * 0.25, 1, (Rt() - 0.5) * 0.25).normalize(), 2.9, 0.26, 0);
    const tree = new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), alive ? liveBarkMat : barkMat);
    tree.position.set(x, y, z);
    tree.scale.setScalar(s);
    tree.rotation.y = Rt() * 6;
    tree.castShadow = true;
    tree.receiveShadow = true;
    parent.add(tree);
    if (alive) {
      // Loose sprays of leaves hanging from the outer twigs: two crossed cards each.
      for (const [p, d] of tips) {
        if (Rt() < 0.15) continue;
        const sz = 0.7 + Rt() * 0.5;
        for (let k = 0; k < 2; k++) {
          const q = new THREE.PlaneGeometry(sz, sz * 1.1);
          q.translate(0, -sz * 0.45, 0);
          q.rotateY(k * Math.PI / 2 + Rt() * 0.6);
          q.rotateX((Rt() - 0.5) * 0.5);
          q.translate(p.x, p.y + 0.05, p.z);
          leaves.push(q);
        }
      }
      const crown = new THREE.Mesh(mergeGeometries(leaves), leafMat);
      crown.position.copy(tree.position);
      crown.scale.copy(tree.scale);
      crown.rotation.copy(tree.rotation);
      crown.castShadow = true;
      crown.receiveShadow = true;
      parent.add(crown);
    }
    const shade = contactShadow(parent, x, z, 1.3 * s, 1.3 * s, 0.5);
    if (!parent.isScene) shade.position.y = y + 0.03;
    const lit = new THREE.Mesh(new THREE.CircleGeometry(2.4 * s, 20).rotateX(-Math.PI / 2), litterMat);
    lit.position.set(x, y + 0.02, z);
    lit.receiveShadow = true;
    lit.userData.keep = true;
    parent.add(lit);
  }
  return { gum };
}
