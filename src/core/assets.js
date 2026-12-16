// assets.js — loader GLB orisinal (Sculta) dengan filtering nearest, semua lokal/offline
import * as THREE from '../../assets/vendor/three.module.js';
import { GLTFLoader } from '../../assets/vendor/GLTFLoader.js';

const MODELS = [
  'house_a', 'house_b', 'house_c', 'tree', 'palm',
  'streetlight', 'car', 'road_tile', 'sidewalk_tile', 'player'
];

export function loadAssets() {
  const manager = new THREE.LoadingManager();
  const loader = new GLTFLoader(manager);
  const out = {};
  return Promise.all(MODELS.map(name => new Promise((resolve, reject) => {
    loader.load(`assets/models/${name}.glb`, gltf => {
      const scene = gltf.scene;
      scene.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          // low-fi: tanpa filtering mahal
          if (o.material) {
            o.material.metalness = 0;
            o.material.roughness = 0.95;
          }
        }
      });
      out[name] = scene;
      resolve();
    }, undefined, err => reject(new Error(`gagal memuat ${name}: ${err}`)));
  }))).then(() => out);
}
