// The wider homestead: old tech that still works (a satellite dish, a radio mast with blinking lights,
// a solar array, a watering drone), and the junk the old world left lying about (a rusted ute,
// shipping containers, a caravan, a fuel bowser, a toppled wind turbine, a half-buried bus).
import * as THREE from 'three';
import { rng, fbm, canvasTex, corrugatedSheet, contactShadow, bakeGroup } from './util.js';
import { heightAt } from './ground.js';
import { underpaint, weatherOver, dress } from './phototex.js';

// Paint gone to rust: a base colour worn through in patches, with streaks running down.
function rustPaint(R, base, { size = 512, wear = 0.5, label = null } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    const seed = R() * 50;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const n = fbm(x / 70 + seed, y / 70, 4) * 0.5 + 0.5;
        const fine = fbm(x / 9 + seed, y / 9, 2) * 0.5 + 0.5;
        const k = (y * w + x) * 4;
        const rust = Math.max(0, Math.min(1, (n + fine * 0.25 - (1 - wear * 0.6)) * 4));
        const fade = 0.85 + fine * 0.2;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
          const kk = k + (dy * w + dx) * 4;
          const r = img.data[kk] * fade;
          const gg = img.data[kk + 1] * fade;
          const b = img.data[kk + 2] * fade;
          const rr = 120 + fine * 50;
          img.data[kk] = r + (rr - r) * rust;
          img.data[kk + 1] = gg + (rr * 0.48 - gg) * rust;
          img.data[kk + 2] = b + (rr * 0.25 - b) * rust;
        }
      }
    }
    g.putImageData(img, 0, 0);
    g.save();
    g.filter = 'blur(1.5px)';
    for (let i = 0; i < 60; i++) {
      const x = R() * w;
      const y = R() * h * 0.6;
      const len = 30 + R() * h * 0.4;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, `rgba(110,52,24,${0.25 + R() * 0.4})`);
      gr.addColorStop(1, 'rgba(110,52,24,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 1 + R() * 5, len);
    }
    g.restore();
    if (label) {
      g.globalAlpha = 0.55;
      g.fillStyle = '#f0e8d8';
      g.font = `bold ${Math.round(w * 0.11)}px Arial, sans-serif`;
      g.textAlign = 'center';
      g.fillText(label, w / 2, h * 0.42);
      g.globalAlpha = 1;
    }
  });
}

// Where the big pieces stand. Will (Dec 12) had the caravan, the containers and the solar array
// moved just off the green, still beside the farm, so the plantable ground is clear, and the dish
// put up on the homestead's roof (scene3d.js passes where that is).
export const JUNK_AT = {
  caravan: { x: -34.5, z: 2.5, ry: 1.75 },
  containers: [{ x: -33.5, z: -22.5, ry: 1.45 }, { x: -34.2, z: -19.2, ry: 1.52 }, { x: 37.5, z: -15, ry: -1.6 }],
  solar: { x: -35.5, z: -9.5, ry: 1.57 },
};

export function createJunk(scene, T, { dish: dishAt = null } = {}) {
  const R = rng(5150);
  const animated = [];
  const ground = (x, z) => heightAt(x, z);
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.35, ...o });
  const add = (geo, mat, parent, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const group = (x, z, ry = 0, sink = 0) => {
    const gp = new THREE.Group();
    gp.position.set(x, ground(x, z) - sink, z);
    gp.rotation.y = ry;
    gp.userData.junk = true;
    scene.add(gp);
    return gp;
  };

  const darkMetal = M({ color: '#3a3836', roughness: 0.6, metalness: 0.7 });
  const rubber = M({ color: '#1c1b1a', roughness: 0.95, metalness: 0 });
  const glassDark = M({ color: '#1a1c1e', roughness: 0.1, metalness: 0.4, envMapIntensity: 1.5 });
  const chrome = M({ color: '#c8c8c0', roughness: 0.3, metalness: 0.9 });
  // The photos' real stains and wear, laid over the painted layouts (which keep their lettering).
  const weather = (tex, name, amount = 0.7) => underpaint(tex, name, (c, img, w, h) => weatherOver(c, img, w, h, amount));
  dress(rubber, 'tyre', { repeat: [4, 1], tint: '#5a5856', bumpScale: 1.5 });
  const rustMat = M({ map: T.iron.map, color: '#a06a50', roughness: 0.9, metalness: 0.4 });

  // ---------------- A rusted old ute, nose down in the dirt, one wheel gone ----------------
  {
    const paint = M({ map: rustPaint(R, '#7f98a6', { wear: 0.7 }), roughness: 0.8, metalness: 0.3 });
    weather(paint.map, 'rusty-paint');
    const ute = group(-9.5, -7.5, 0.9, 0.12);
    ute.rotation.z = 0.06;
    ute.rotation.x = -0.04;
    contactShadow(ute, 0, 0, 2.8, 1.5, 0.6);
    const body = new THREE.Group();
    body.position.y = 0.55;
    ute.add(body);
    add(new THREE.BoxGeometry(4.6, 0.5, 1.75), paint, body, 0, 0.1, 0);
    // Bonnet slopes down to the grille.
    const bonnet = add(new THREE.BoxGeometry(1.4, 0.25, 1.7), paint, body, 1.6, 0.42, 0);
    bonnet.rotation.z = -0.08;
    // Cab with dark broken windows.
    add(new THREE.BoxGeometry(1.3, 0.75, 1.65), paint, body, 0.4, 0.72, 0);
    add(new THREE.BoxGeometry(0.06, 0.48, 1.4), glassDark, body, 1.06, 0.78, 0).rotation.z = 0.35;
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.9, 0.42, 0.04), glassDark, body, 0.45, 0.82, s * 0.83);
    // The tray, with low sides.
    for (const [w, d, x, z] of [[2.2, 0.06, -1.2, 0.84], [2.2, 0.06, -1.2, -0.84], [0.06, 1.7, -2.28, 0]]) add(new THREE.BoxGeometry(w, 0.38, d), paint, body, x, 0.52, z);
    add(new THREE.BoxGeometry(0.15, 0.18, 1.8), chrome, body, 2.32, 0.08, 0);
    // Headlights, one smashed.
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), chrome, body, 2.32, 0.3, 0.6).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), darkMetal, body, 2.32, 0.3, -0.6).rotation.z = Math.PI / 2;
    // Wheels: three flat tyres and a bare hub.
    for (const [x, z, flat] of [[1.45, 0.86, true], [-1.45, 0.86, true], [-1.45, -0.86, true], [1.45, -0.86, false]]) {
      if (flat) {
        const wheel = add(new THREE.TorusGeometry(0.3, 0.13, 10, 20), rubber, ute, x, 0.32, z);
        wheel.scale.set(1, 0.86, 1);
        add(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 14), darkMetal, ute, x, 0.32, z).rotation.x = Math.PI / 2;
      } else {
        add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), rustMat, ute, x, 0.12, z).rotation.x = Math.PI / 2;
      }
    }
    // A spare tyre and a jerry can in the tray, because of course.
    add(new THREE.TorusGeometry(0.28, 0.12, 8, 18), rubber, body, -1.4, 0.4, 0.2).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.34, 0.45, 0.16), M({ color: '#6a7a3a', roughness: 0.7 }), body, -1.9, 0.55, -0.45);
  }

  // ---------------- Shipping containers, sun-faded, one half sunk in a dune ----------------
  const container = (x, z, ry, colour, label, sink = 0, tilt = 0) => {
    const gp = group(x, z, ry, sink);
    gp.rotation.z = tilt;
    const paint = M({ map: rustPaint(R, colour, { wear: 0.45, label }), roughness: 0.75, metalness: 0.4, side: THREE.DoubleSide });
    weather(paint.map, 'container', 0.6);
    const L = 6.06;
    const H = 2.6;
    const W = 2.44;
    for (const s of [-1, 1]) {
      const side = add(corrugatedSheet(L, H, { pitch: 0.28, depth: 0.04 }), paint, gp, 0, H / 2, s * W / 2);
      if (s < 0) side.rotation.y = Math.PI;
    }
    for (const s of [-1, 1]) {
      const end = add(corrugatedSheet(W, H, { pitch: 0.28, depth: 0.03 }), paint, gp, s * L / 2, H / 2, 0);
      end.rotation.y = s * Math.PI / 2;
    }
    add(new THREE.BoxGeometry(L, 0.06, W), paint, gp, 0, H, 0);
    // Corner posts and the door rods at one end.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.16, H + 0.04, 0.16), paint, gp, sx * (L / 2 - 0.05), H / 2, sz * (W / 2 - 0.05));
    for (const zz of [-0.8, -0.3, 0.3, 0.8]) add(new THREE.CylinderGeometry(0.025, 0.025, H - 0.2, 6), darkMetal, gp, L / 2 + 0.06, H / 2, zz, false);
    contactShadow(gp, 0, 0, L * 0.6, W * 0.75, 0.6);
    return gp;
  };
  const [c1, c2, c3] = JUNK_AT.containers;
  container(c1.x, c1.z, c1.ry, '#4f7f7a', 'GLOBAL FREIGHT', 0.5, 0.03);
  container(c2.x, c2.z, c2.ry, '#a84a32', '', 0.2, 0);
  container(c3.x, c3.z, c3.ry, '#c8a050', 'SEASIDE LOGISTICS', 1.1, -0.08);

  // ---------------- An old caravan on blocks, where the drone lives ----------------
  {
    const cv = group(JUNK_AT.caravan.x, JUNK_AT.caravan.z, JUNK_AT.caravan.ry, 0);
    // Ribbed aluminium sides: fine vertical ribs in the bump map, rust weeping from the rivet lines.
    const ribs = canvasTex(512, 64, (g, w, h) => {
      for (let x = 0; x < w; x++) { const v = 128 + Math.sin((x / 6.4) * Math.PI * 2) * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); }
    });
    const shellTex = rustPaint(R, '#e8e0cc', { wear: 0.25 });
    {
      const g = shellTex.image.getContext('2d'), w = shellTex.image.width, h = shellTex.image.height;
      // Rust streaks running down from rivet rows, and red dust splashed up from the ground.
      for (let i = 0; i < 70; i++) {
        const x = Math.random() * w, y0 = (Math.random() < 0.5 ? 0.3 : 0.62) * h;
        const gr = g.createLinearGradient(0, y0, 0, y0 + 30 + Math.random() * 70);
        gr.addColorStop(0, 'rgba(130,70,30,0.55)');
        gr.addColorStop(1, 'rgba(130,70,30,0)');
        g.fillStyle = gr;
        g.fillRect(x, y0, 1.5 + Math.random() * 3, 100);
        g.fillStyle = 'rgba(80,60,50,0.8)';
        g.beginPath(); g.arc(x + 1, y0, 1.6, 0, Math.PI * 2); g.fill();
      }
      const dust = g.createLinearGradient(0, h * 0.75, 0, h);
      dust.addColorStop(0, 'rgba(170,90,50,0)');
      dust.addColorStop(1, 'rgba(170,90,50,0.6)');
      g.fillStyle = dust;
      g.fillRect(0, 0, w, h);
      shellTex.needsUpdate = true;
    }
    ribs.wrapS = ribs.wrapT = THREE.RepeatWrapping;
    const shell = M({ map: shellTex, bumpMap: ribs, bumpScale: 1.0, roughness: 0.55, metalness: 0.35 });
    weather(shellTex, 'caravan', 0.6);
    const stripe = M({ color: '#3f7468', roughness: 0.6 });
    const body = new THREE.Group();
    body.position.y = 0.55;
    cv.add(body);
    // A rounded-end box: a capsule squashed into a box shape.
    const shape = new THREE.Shape();
    const L = 4.4;
    const H = 2.1;
    const r = 0.6;
    shape.moveTo(-L / 2 + r, 0);
    shape.lineTo(L / 2 - r, 0);
    shape.quadraticCurveTo(L / 2, 0, L / 2, r);
    shape.lineTo(L / 2, H - r);
    shape.quadraticCurveTo(L / 2, H, L / 2 - r, H);
    shape.lineTo(-L / 2 + r, H);
    shape.quadraticCurveTo(-L / 2, H, -L / 2, H - r);
    shape.lineTo(-L / 2, r);
    shape.quadraticCurveTo(-L / 2, 0, -L / 2 + r, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 });
    geo.translate(0, 0, -1.05);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
    add(geo, shell, body);
    add(new THREE.BoxGeometry(L + 0.02, 0.18, 2.24), stripe, body, 0, 0.75, 0);
    for (const x of [-1.2, 0.9]) add(new THREE.BoxGeometry(0.9, 0.55, 2.26), glassDark, body, x, 1.35, 0);
    add(new THREE.BoxGeometry(0.7, 1.6, 0.05), M({ color: '#b8a888', roughness: 0.8 }), body, 1.6, 0.95, 1.12);
    add(new THREE.TorusGeometry(0.3, 0.11, 8, 16), rubber, cv, 0, 0.35, 1.1);
    add(new THREE.TorusGeometry(0.3, 0.11, 8, 16), rubber, cv, 0, 0.35, -1.1);
    for (const x of [-1.6, 1.6]) add(new THREE.BoxGeometry(0.4, 0.5, 0.4), M({ map: T.concrete.map, color: '#8a8074' }), cv, x, 0.25, 0);
    // A drawbar and a little awning.
    add(new THREE.BoxGeometry(1.3, 0.08, 0.08), darkMetal, cv, -L / 2 - 0.6, 0.45, 0);
    const awning = add(corrugatedSheet(2.2, 1.4, { pitch: 0.12, depth: 0.015 }), M({ color: '#d8c8a0', side: THREE.DoubleSide, roughness: 0.8 }), cv, 0.5, 2.55, 1.8);
    awning.rotation.x = -Math.PI / 2 + 0.25;
    for (const x of [-0.5, 1.5]) add(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), chrome, cv, x, 1.15, 2.45);
    // The details that make it a real caravan: window frames with wind-out awning windows, a door
    // with its own little window and handle, an A-frame drawbar with a jockey wheel and two gas
    // bottles, tail lights, a number plate, a roof hatch and an aerial, and a milk crate for a step.
    const frameMat = chrome;
    for (const x of [-1.2, 0.9]) {
      for (const zz of [-1.135, 1.135]) {
        add(new THREE.BoxGeometry(0.98, 0.05, 0.04), frameMat, body, x, 1.65, zz);
        add(new THREE.BoxGeometry(0.98, 0.05, 0.04), frameMat, body, x, 1.05, zz);
        for (const dx of [-0.47, 0.47]) add(new THREE.BoxGeometry(0.05, 0.6, 0.04), frameMat, body, x + dx, 1.35, zz);
      }
      // One window wound out on its stays.
      const pane = add(new THREE.BoxGeometry(0.9, 0.42, 0.02), M({ color: '#2a3a3e', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.85 }), body, x, 1.47, 1.22);
      pane.rotation.x = -0.45;
      for (const dx of [-0.4, 0.4]) { const st = add(new THREE.BoxGeometry(0.015, 0.015, 0.22), chrome, body, x + dx, 1.42, 1.2, false); st.rotation.x = 0.4; }
    }
    // Door: frame, a small window, a handle.
    for (const dx of [-0.37, 0.37]) add(new THREE.BoxGeometry(0.04, 1.66, 0.05), frameMat, body, 1.6 + dx, 0.95, 1.13);
    add(new THREE.BoxGeometry(0.78, 0.04, 0.05), frameMat, body, 1.6, 1.78, 1.13);
    add(new THREE.BoxGeometry(0.36, 0.3, 0.06), glassDark, body, 1.6, 1.4, 1.14);
    add(new THREE.BoxGeometry(0.1, 0.03, 0.05), chrome, body, 1.33, 0.95, 1.17);
    const crate = add(new THREE.BoxGeometry(0.36, 0.3, 0.36), M({ color: '#2f6a9a', roughness: 0.7 }), cv, 1.6, 0.15, 1.45);
    crate.rotation.y = 0.2;
    // A-frame drawbar, jockey wheel, gas bottles on the drawbar.
    for (const sz of [-1, 1]) {
      const bar = add(new THREE.BoxGeometry(1.55, 0.08, 0.08), darkMetal, cv, -L / 2 - 0.55, 0.45, sz * 0.38);
      bar.rotation.y = sz * 0.42;
    }
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), darkMetal, cv, -L / 2 - 0.9, 0.3, 0);
    const jw = add(new THREE.TorusGeometry(0.08, 0.035, 6, 12), rubber, cv, -L / 2 - 0.9, 0.1, 0);
    jw.rotation.y = Math.PI / 2;
    const gasMat = M({ map: rustPaint(R, '#d8d0c0', { size: 128, wear: 0.5 }), roughness: 0.5, metalness: 0.4 });
    for (const sz of [-0.2, 0.2]) {
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 14), gasMat, cv, -L / 2 - 0.35, 0.78, sz);
      add(new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), gasMat, cv, -L / 2 - 0.35, 1.05, sz);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), chrome, cv, -L / 2 - 0.35, 1.18, sz);
    }
    // Tail lights and a sun-faded plate on the back.
    const tail = M({ color: '#8a1a14', roughness: 0.3, emissive: '#3a0402', emissiveIntensity: 0.3 });
    for (const sz of [-0.8, 0.8]) add(new THREE.BoxGeometry(0.06, 0.14, 0.24), tail, body, L / 2 + 0.07, 0.35, sz);
    const plate = canvasTex(128, 48, (g, w, h) => {
      g.fillStyle = '#e8e2c8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a3a5a'; g.font = 'bold 24px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('CVN·014', w / 2, 30);
      g.font = '9px Arial'; g.fillText('THE OUTBACK STATE', w / 2, 43);
    });
    const pl = add(new THREE.PlaneGeometry(0.34, 0.13), M({ map: plate, roughness: 0.6 }), body, L / 2 + 0.075, 0.25, 0, false);
    pl.rotation.y = Math.PI / 2;
    // Roof hatch and a bent TV aerial.
    add(new THREE.BoxGeometry(0.55, 0.12, 0.55), M({ color: '#d0c8b4', roughness: 0.6 }), body, -0.3, H + 0.1, 0);
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), chrome, body, 1.2, H + 0.5, -0.5);
    const aer = add(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 5), chrome, body, 1.2, H + 0.9, -0.5);
    aer.rotation.set(0.3, 0, 1.35);
    contactShadow(cv, 0, 0.3, 3.2, 2, 0.55);
  }

  // ---------------- A fuel bowser from the old servo, glass dial still intact ----------------
  {
    const bw = group(-12.3, -1.4, 1.2, 0);
    const red = M({ map: rustPaint(R, '#b8382a', { size: 256, wear: 0.4 }), roughness: 0.6, metalness: 0.4 });
    weather(red.map, 'red-drum', 0.6);
    add(new THREE.BoxGeometry(0.7, 1.6, 0.5), red, bw, 0, 0.8, 0);
    const top = add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20, 1, false, 0, Math.PI), red, bw, 0, 1.6, 0);
    top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const face = canvasTex(256, 256, (g, w) => {
      g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, w);
      g.strokeStyle = '#2a2018'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#2a2018'; g.font = 'bold 30px Arial'; g.textAlign = 'center';
      g.fillText('LITRES', w / 2, w * 0.4); g.font = 'bold 44px monospace'; g.fillText('000.0', w / 2, w * 0.62);
      g.fillStyle = '#b8382a'; g.font = 'bold 22px Arial'; g.fillText('SUPER', w / 2, w * 0.82);
    });
    add(new THREE.CircleGeometry(0.24, 24), M({ map: face, roughness: 0.4, emissive: '#ffe8c0', emissiveMap: face, emissiveIntensity: 0.05 }), bw, 0, 1.15, 0.26, false);
    add(new THREE.TorusGeometry(0.25, 0.025, 8, 24), chrome, bw, 0, 1.15, 0.26, false);
    const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(0.36, 1.1, 0), new THREE.Vector3(0.55, 0.6, 0.1), new THREE.Vector3(0.5, 0.15, 0.3), new THREE.Vector3(0.3, 0.05, 0.5)]);
    add(new THREE.TubeGeometry(hose, 20, 0.03, 6), rubber, bw);
    add(new THREE.BoxGeometry(0.9, 0.12, 0.7), M({ map: T.concrete.map, color: '#8a8074' }), bw, 0, 0.06, 0, false);
    contactShadow(bw, 0, 0, 0.8, 0.7, 0.5);
  }

  // ---------------- An old bus, roof-deep in sand out on the plain ----------------
  {
    const bus = group(-44, -52, 0.9, 1.3);
    bus.rotation.z = 0.12;
    const paint = M({ map: rustPaint(R, '#d8a838', { wear: 0.65 }), roughness: 0.8 });
    weather(paint.map, 'rusty-paint');
    add(new THREE.BoxGeometry(11, 3, 2.6), paint, bus, 0, 1.5, 0);
    for (let k = 0; k < 7; k++) add(new THREE.BoxGeometry(1.2, 0.9, 2.64), glassDark, bus, -4.5 + k * 1.45, 2.2, 0);
  }

  // ---------------- Solar array: two rows of panels on steel frames, tilted to the sun ----------------
  {
    const sol = canvasTex(256, 384, (g, w, h) => {
      g.fillStyle = '#16203a'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += h / 10) for (let x = 0; x < w; x += w / 6) {
        const gr = g.createLinearGradient(x, y, x + w / 6, y + h / 10);
        gr.addColorStop(0, '#1e2c4c'); gr.addColorStop(1, '#121a2e');
        g.fillStyle = gr; g.fillRect(x + 1.5, y + 1.5, w / 6 - 3, h / 10 - 3);
      }
      g.strokeStyle = '#c0c8cc'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    });
    const panelMat = M({ map: sol, roughness: 0.18, metalness: 0.6, envMapIntensity: 1.6 });
    weather(sol, 'solar', 0.5);
    const arr = group(JUNK_AT.solar.x, JUNK_AT.solar.z, JUNK_AT.solar.ry, 0);
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 4; k++) {
        const x = -3.3 + k * 2.2;
        const z = row * 2.8;
        const p = add(new THREE.BoxGeometry(2.0, 0.05, 1.3), panelMat, arr, x, 1.05, z);
        p.rotation.x = 0.5;
        for (const dz of [-0.45, 0.45]) add(new THREE.CylinderGeometry(0.04, 0.04, 1.1 + dz * -0.9, 6), darkMetal, arr, x, (1.1 + dz * -0.9) / 2, z + dz, false);
      }
      add(new THREE.BoxGeometry(8.8, 0.06, 0.06), darkMetal, arr, 0, 0.75, row * 2.8);
    }
    contactShadow(arr, 0, 1.4, 5, 2.6, 0.45);
  }

  // ---------------- Radio mast: a tall lattice tower with red lights that blink at night ----------------
  const blinkers = [];
  {
    const mast = group(-30, -36, 0.3, 0);
    const steel = M({ color: '#b8b4ac', roughness: 0.5, metalness: 0.7 });
    const HGT = 22;
    const segs = 11;
    const w0 = 1.6;
    const w1 = 0.35;
    const leg = (a, b) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = add(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 5), steel, mast, 0, 0, 0, true);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    };
    const corner = (k, i) => {
      const y = (i / segs) * HGT;
      const w = w0 + (w1 - w0) * (i / segs);
      const a = (k / 3) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
    };
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < segs; i++) {
        leg(corner(k, i), corner(k, i + 1));
        leg(corner(k, i), corner((k + 1) % 3, i + 1));
      }
    }
    // A dish and a couple of panel aerials near the top.
    const dish = add(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, 0.7), M({ color: '#e0dcd4', side: THREE.DoubleSide, roughness: 0.5 }), mast, 0.5, HGT * 0.72, 0.3);
    dish.rotation.z = -Math.PI / 2 + 0.2;
    for (const a of [0.5, 2.6]) add(new THREE.BoxGeometry(0.15, 1.2, 0.4), M({ color: '#d0ccc4' }), mast, Math.cos(a) * 0.5, HGT * 0.86, Math.sin(a) * 0.5);
    add(new THREE.CylinderGeometry(0.03, 0.03, 4, 5), steel, mast, 0, HGT + 2, 0);
    for (const y of [HGT + 3.9, HGT * 0.55]) {
      const bulb = add(new THREE.SphereGeometry(0.12, 10, 8), M({ color: '#ff3020', emissive: '#ff2010', emissiveIntensity: 0 }), mast, 0, y, 0, false);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ff4030', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.set(1.1, 1.1, 1);
      halo.position.copy(bulb.position);
      mast.add(halo);
      blinkers.push({ bulb, halo, phase: y * 0.1 });
    }
    // Guy wires out to the dirt.
    const wirePts = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      wirePts.push(new THREE.Vector3(0, HGT * 0.8, 0), new THREE.Vector3(Math.cos(a) * 11, 0, Math.sin(a) * 11));
    }
    mast.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#5a5650' })));
    const shed = add(new THREE.BoxGeometry(2, 2.1, 1.6), M({ map: rustPaint(R, '#c8c0b0', { size: 256, wear: 0.3 }) }), mast, 3, 1.05, 1.5);
    shed.rotation.y = 0.2;
  }

  // ---------------- Satellite dish by the homestead, slowly tracking something ----------------
  const dishPivot = new THREE.Group();
  {
    // Up on the homestead's roof, on a short mast bolted to the ridge (Will, Dec 12).
    const sd = dishAt ? new THREE.Group() : group(19.5, -1.5, -0.6, 0);
    if (dishAt) {
      sd.position.set(dishAt.x, dishAt.y, dishAt.z);
      sd.rotation.y = dishAt.ry;
      sd.scale.setScalar(0.7);
      sd.userData.junk = true;
      scene.add(sd);
    }
    const mastH = dishAt ? 1.3 : 2.2;
    const white = M({ color: '#e8e4dc', roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(0.12, 0.16, mastH, 10), darkMetal, sd, 0, mastH / 2, 0);
    if (dishAt) for (const a of [0.4, 2.5, 4.6]) {
      const stay = add(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 5), darkMetal, sd, Math.cos(a) * 0.35, 0.4, Math.sin(a) * 0.35, false);
      stay.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
    }
    else add(new THREE.BoxGeometry(0.9, 0.2, 0.9), M({ map: T.concrete.map, color: '#8a8074' }), sd, 0, 0.1, 0, false);
    dishPivot.position.y = mastH;
    dishPivot.userData.keep = true;
    sd.add(dishPivot);
    const bowl = add(new THREE.SphereGeometry(1.5, 28, 10, 0, Math.PI * 2, 0, 0.62), white, dishPivot, 0, 0.6, 0);
    bowl.rotation.x = Math.PI;
    bowl.position.y = 1.5 * Math.cos(0.62) + 0.6 - 1.5;
    const feedArm = add(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), darkMetal, dishPivot, 0, 0.95, 0);
    void feedArm;
    add(new THREE.CylinderGeometry(0.08, 0.06, 0.2, 10), darkMetal, dishPivot, 0, 1.55, 0);
    dishPivot.rotation.x = -0.9;
    if (!dishAt) contactShadow(sd, 0, 0, 1.6, 1.6, 0.45);
    animated.push((t) => { dishPivot.rotation.y = Math.sin(t * 0.05) * 0.6; dishPivot.rotation.x = -0.9 + Math.sin(t * 0.031) * 0.12; });
  }

  // ---------------- The watering drone: a little quadcopter that does the rounds of the beds ----------------
  const drone = new THREE.Group();
  {
    const body = M({ color: '#e8e4da', roughness: 0.4, metalness: 0.3 });
    add(new THREE.BoxGeometry(0.42, 0.12, 0.42), body, drone, 0, 0, 0);
    add(new THREE.SphereGeometry(0.13, 12, 8), glassDark, drone, 0, -0.05, 0.2);
    const tank = add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12), M({ color: '#6ab0d0', roughness: 0.2, transparent: true, opacity: 0.8 }), drone, 0, -0.14, 0);
    void tank;
    const props = [];
    const propMat = M({ color: '#222', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const arm = add(new THREE.BoxGeometry(0.45, 0.03, 0.05), darkMetal, drone, x * 0.2, 0.02, z * 0.2, false);
      arm.rotation.y = Math.atan2(z, x) * -1 + 0;
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), darkMetal, drone, x * 0.33, 0.05, z * 0.33, false);
      const prop = add(new THREE.CircleGeometry(0.17, 18), propMat, drone, x * 0.33, 0.09, z * 0.33, false);
      prop.rotation.x = -Math.PI / 2;
      props.push(prop);
    }
    const led = add(new THREE.SphereGeometry(0.03, 8, 6), M({ color: '#80ffb0', emissive: '#50ff90', emissiveIntensity: 3 }), drone, 0, -0.02, -0.22, false);
    const ledR = add(new THREE.SphereGeometry(0.03, 8, 6), M({ color: '#ff8080', emissive: '#ff4040', emissiveIntensity: 3 }), drone, 0, -0.02, 0.22, false);
    void ledR;
    drone.userData.led = led;
    led.userData.keep = true;
    scene.add(drone);
    bakeGroup(drone);
  }
  // Its route: a loop over the six beds, with a pause to hover over each.
  const route = [[-0.5, -1], [2, -1], [4.5, -1], [4.5, 1], [2, 1], [-0.5, 1]];
  let sprayUntil = 0;
  const spray = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: T.glow, color: '#a8dcff', size: 0.08, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  const SPN = 60;
  const spPos = new Float32Array(SPN * 3);
  spray.geometry.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spray.frustumCulled = false;
  scene.add(spray);

  // Bake every static prop down to a few meshes each.
  const statics = [];
  scene.children.forEach((c) => { if (c.isGroup && c.userData.junk) statics.push(c); });
  statics.forEach(bakeGroup);

  function update(t, { night, wind, dormant, cam }) {
    for (const f of animated) f(t);
    // Blink: a slow double flash, like the real thing.
    for (const b of blinkers) {
      const ph = (t * 0.7 + b.phase) % 1;
      const on = (ph < 0.08 || (ph > 0.18 && ph < 0.26)) ? 1 : 0;
      const k = on * (0.25 + night * 0.75);
      b.bulb.material.emissiveIntensity = k * 6;
      b.halo.material.opacity = k * (0.15 + night * 0.45);
    }
    // The drone: hops bed to bed, bobbing, faster in a stiff wind. Parks on the caravan roof while the farm sleeps.
    // It also goes home while you're down close to the beds, so it never buzzes across the lens.
    const close = cam && cam.y < 6 && Math.hypot(cam.x - 2, cam.z) < 11;
    if (dormant || close) {
      drone.position.lerp(new THREE.Vector3(JUNK_AT.caravan.x, heightAt(JUNK_AT.caravan.x, JUNK_AT.caravan.z) + 3.2, JUNK_AT.caravan.z), close ? 0.04 : 0.02);
      spray.visible = false;
      return;
    }
    const legT = 5;
    const seg = Math.floor(t / legT) % route.length;
    const k = (t % legT) / legT;
    const a = route[seg];
    const b = route[(seg + 1) % route.length];
    const move = Math.min(1, Math.max(0, (k - 0.55) / 0.45));
    const e = move * move * (3 - 2 * move);
    const x = a[0] + (b[0] - a[0]) * e;
    const z = a[1] + (b[1] - a[1]) * e;
    const y = 2.1 + Math.sin(t * 2.3) * 0.06 + Math.sin(e * Math.PI) * 0.4;
    drone.position.set(x + Math.sin(t * 1.3) * 0.05 * wind, y, z);
    // Keep clear of the camera: when you come in close to the beds, the drone climbs up out of
    // the picture instead of buzzing across the lens.
    drone.rotation.z = (b[0] - a[0]) * -0.05 * Math.sin(e * Math.PI);
    drone.rotation.x = (b[1] - a[1]) * 0.05 * Math.sin(e * Math.PI);
    drone.rotation.y = t * 0.2;
    drone.userData.led.material.emissiveIntensity = (Math.sin(t * 6) > 0 ? 3 : 0.5) * (0.4 + night);
    // A fine mist while it hovers over a bed.
    const hovering = k < 0.5;
    spray.visible = hovering;
    if (hovering) {
      for (let i = 0; i < SPN; i++) {
        const life = ((t * 1.6 + i / SPN) % 1);
        spPos[i * 3] = x + Math.sin(i * 12.9) * life * 0.5;
        spPos[i * 3 + 1] = y - 0.25 - life * 1.4;
        spPos[i * 3 + 2] = z + Math.cos(i * 7.3) * life * 0.5;
      }
      spray.geometry.attributes.position.needsUpdate = true;
      spray.material.opacity = 0.5 * (1 - night * 0.5);
    }
    void sprayUntil;
  }

  return { update, drone };
}
