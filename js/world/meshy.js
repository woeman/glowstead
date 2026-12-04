// Loads a character made in Meshy (or any rigged GLB), when one has been added. art/models/models.json
// says which files exist, so the game never asks the server for a model that isn't there.
// The model is scaled to `height` metres, stood on the ground facing +z, and its idle animation
// (or its first one) plays on a loop.
import * as THREE from 'three';
import { imgSrc } from '../paper-util.js';
import { SCENERY } from './quality.js';

let listing = null;
export function modelList() {
  if (!listing) listing = fetch(imgSrc('art/models/models.json')).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return listing;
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
        if (o.material && o.material.map) o.material.map.anisotropy = 4;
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
    return { root, mixer, animations: gltf.animations };
  } catch (e) {
    console.warn('model load failed', file, e);
    return null;
  }
}
