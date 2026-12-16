// main.js — bootstrap + game loop Pixel Sunset Drive
import * as THREE from '../assets/vendor/three.module.js';
import { loadAssets } from './core/assets.js';
import { IsoCamera } from './core/camera.js';
import { Input } from './core/input.js';
import { buildWorld, WORLD_SIZE } from './core/world.js';
import { Minimap } from './ui/minimap.js';

const qs = new URLSearchParams(location.search);
const PIX = parseInt(qs.get('pix') || '3', 10);   // skala piksel low-fi (internal res = layar / PIX)

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9e2d2);            // langit sore lembut
scene.fog = new THREE.Fog(0xc8e6cf, 90, 165);

// pencahayaan: matahari sore hangat + hemisphere subur
const hemi = new THREE.HemisphereLight(0xfff2d8, 0x5a8a4a, 0.68);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe3b0, 1.3);
sun.position.set(30, 42, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.far = 120;
scene.add(sun);
scene.add(sun.target);

function resize() {
  renderer.setSize(Math.floor(innerWidth / PIX), Math.floor(innerHeight / PIX), false);
}
resize();
addEventListener('resize', () => { resize(); game.camera.resize(); });

const game = {};
const player = new THREE.Object3D();

async function start() {
  const models = await loadAssets();
  game.world = buildWorld(scene, models);
  game.camera = new IsoCamera();
  game.input = new Input();

  // player
  const p = models.player.clone();
  p.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  player.add(p);
  const spawnX = WORLD_SIZE / 2, spawnZ = 30; // spawn di trotoar, bebas mobil parkir
  player.position.set(spawnX, 0, spawnZ);
  scene.add(player);
  game.player = player;

  game.minimap = new Minimap(game.world, player);
  game.camera.cam.position.set(spawnX + 18, 16.2, spawnZ + 18);
  game.camera.target.set(spawnX, 0, spawnZ);

  // parameter ?cam untuk verifikasi visual dari sudut berbeda
  const camPreset = qs.get('cam');
  if (camPreset === 'high') game.camera.offset.set(14, 30, 14);
  if (camPreset === 'low') game.camera.offset.set(24, 9, 24);
  const zoom = qs.get('zoom');
  if (zoom) { game.camera.viewSize = parseFloat(zoom); game.camera.resize(); }
  if (qs.get('nofog') === '1') { scene.fog = null; scene.background = new THREE.Color(0x777777); }
  if (qs.get('cam') === 'top') { game.camera.offset.set(0.01, 70, 0.01); }

  document.getElementById('loading').style.display = 'none';
  setTimeout(() => { document.getElementById('hint').style.opacity = '0'; }, 6000);

  game.ready = true;
  requestAnimationFrame(loop);
}

// tabrakan sederhana: lingkaran player vs AABB / lingkaran
function collide(pos) {
  const R = 0.35;
  for (const o of game.world.obstacles) {
    if (o.type === 'aabb') {
      const dx = pos.x - Math.max(o.x - o.hw, Math.min(pos.x, o.x + o.hw));
      const dz = pos.z - Math.max(o.z - o.hd, Math.min(pos.z, o.z + o.hd));
      const d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 0.0001;
        pos.x += dx / d * (R - d);
        pos.z += dz / d * (R - d);
      }
    } else {
      const dx = pos.x - o.x, dz = pos.z - o.z;
      const d = Math.hypot(dx, dz), min = R + o.r;
      if (d < min && d > 0.0001) {
        pos.x += dx / d * (min - d);
        pos.z += dz / d * (min - d);
      }
    }
  }
  const lim = WORLD_SIZE - 1;
  pos.x = Math.max(0.6, Math.min(lim - 0.6, pos.x));
  pos.z = Math.max(0.6, Math.min(lim - 0.6, pos.z));
}

const SPEED = 3.4;
let last = performance.now(), walkT = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const mv = game.input.getMove();
  // layar -> dunia isometrik: kanan=(1,0,-1)/√2, atas=-(1,0,1)/√2
  const wx = (mv.x - mv.y) / Math.SQRT2;
  const wz = (-mv.x - mv.y) / Math.SQRT2;
  const mag = mv.mag;
  if (mag > 0.05) {
    player.position.x += wx * SPEED * dt * mag;
    player.position.z += wz * SPEED * dt * mag;
    collide(player.position);
    const targetRot = Math.atan2(wx, wz);
    let dr = targetRot - player.rotation.y;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    player.rotation.y += dr * Math.min(1, dt * 10);
    walkT += dt * 11 * mag;
    player.position.y = Math.abs(Math.sin(walkT)) * 0.07;      // langkah kecil
    player.rotation.z = Math.sin(walkT) * 0.05;                 // goyang bahu
  } else {
    player.position.y = 0;
    player.rotation.z *= 0.8;
  }

  game.camera.follow(player.position, dt);
  sun.position.set(player.position.x + 30, 42, player.position.z + 18);
  sun.target.position.copy(player.position);

  renderer.render(scene, game.camera.cam);
  game.minimap.draw();
  requestAnimationFrame(loop);
}

start().catch(err => {
  const el = document.getElementById('loading');
  el.textContent = 'GAGAL MEMUAT: ' + err.message;
  el.style.color = '#ff6b6b';
  console.error(err);
});

// hook verifikasi/tes
window.__game = game;
window.__scene = scene;
