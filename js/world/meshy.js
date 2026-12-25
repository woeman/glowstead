// Loads a character made in Meshy (or any rigged GLB), when one has been added. art/models/models.json
// says which files exist, so the game never asks the server for a model that isn't there.
// The model is scaled to `height` metres, stood on the ground facing +z, and its idle animation
// (or its first one) plays on a loop.
import * as THREE from 'three';
import { imgSrc } from '../paper-util.js';
import { SCENERY, PHONE } from './quality.js';

let listing = null;
export function modelList() {
  if (!listing) listing = fetch(imgSrc('art/models/models.json')).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return listing;
}

// For a rigged model that comes without animations: moves its bones from the pose it was made in
// (arms held out) to an easy stand, breathing, shifting weight and looking about. Turns are given
// about the model's own axes: x across, y up, z towards the viewer.
export function easyStand(model) {
  model.updateMatrixWorld(true);
  const home = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const bones = {};
  model.traverse((o) => {
    if (!o.isBone) return;
    const up = home.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion()));
    bones[o.name] = { o, rest: o.quaternion.clone(), at: o.position.clone(), up, down: up.clone().invert() };
  });
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const turn = (name, x, y, z) => {
    const b = bones[name];
    if (b) b.o.quaternion.copy(b.down).multiply(q.setFromEuler(e.set(x, y, z))).multiply(b.up).multiply(b.rest);
  };
  return (t) => {
    const breath = Math.sin(t * 1.5);
    const sway = Math.sin(t * 0.32);
    // Looks one way, waits, looks the other, rather than swinging to and fro.
    const look = Math.tanh(Math.sin(t * 0.23) * 2.2) * 0.42 + Math.sin(t * 0.11) * 0.12;
    turn('Hips', 0, sway * 0.05, sway * 0.018);
    turn('LeftUpLeg', 0, 0, -0.035 - sway * 0.018);
    turn('RightUpLeg', 0, 0, 0.035 - sway * 0.018);
    turn('Spine', 0.01, sway * 0.03, -sway * 0.03);
    turn('Spine01', breath * 0.012, 0, 0);
    turn('Spine02', breath * 0.012, look * 0.12, 0);
    turn('neck', 0, look * 0.35, 0);
    turn('Head', 0.03 + Math.sin(t * 0.19) * 0.06, look * 0.55, sway * 0.03);
    turn('LeftArm', 0.06 + breath * 0.012, 0, -0.2 - breath * 0.012);
    turn('RightArm', 0.02 + breath * 0.012, 0, 0.2 + breath * 0.012);
    turn('LeftForeArm', -0.22, 0, -0.04);
    turn('RightForeArm', -0.3 - Math.sin(t * 0.27) * 0.05, 0, 0.04);
  };
}

export async function loadMeshy(file, { height = 1.68, turn = 0 } = {}) {
  const list = await modelList();
  if (!list.glb || !list.glb.includes(file.split('/').pop())) return null;
  try {
    // The loader is only fetched when there is a model to load.
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(imgSrc(file));
    const model = gltf.scene;
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = SCENERY.smallShadows;
        o.receiveShadow = true;
        o.frustumCulled = false;
        o.userData.keep = true;
        const map = o.material && o.material.map;
        if (map) map.anisotropy = 4;
        if (map && PHONE && map.image && map.image.width > 1024) {
          // Phones keep a half-size copy, a quarter of the picture memory.
          const c = document.createElement('canvas');
          c.width = c.height = 1024;
          c.getContext('2d').drawImage(map.image, 0, 0, 1024, 1024);
          map.image = c;
          map.source = new THREE.Source(c);
          map.needsUpdate = true;
        }
      }
    });
    // Size and stand her up: feet on the ground, centred on her spot.
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const k = height / (size.y || 1);
    model.scale.setScalar(k);
    model.position.set(-(box.min.x + size.x / 2) * k, -box.min.y * k, -(box.min.z + size.z / 2) * k);
    model.rotation.y = turn;
    const root = new THREE.Group();
    root.add(model);
    let mixer = null;
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      const idle = gltf.animations.find((a) => /idle|breath|stand/i.test(a.name)) || gltf.animations[0];
      mixer.clipAction(idle).play();
    }
    return { root, mixer, stand: mixer ? null : easyStand(model), animations: gltf.animations };
  } catch (e) {
    console.warn('model load failed', file, e);
    return null;
  }
}
