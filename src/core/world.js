// world.js — pembangun lingkungan suburb isometrik: grid jalan, trotoar, blok rumah, dekorasi
import * as THREE from '../../assets/vendor/three.module.js';
import { mergeGeometries } from '../../assets/vendor/BufferGeometryUtils.js';

export const CELL = 4;
export const GRID = 25;            // 25x25 sel = 100m
export const WORLD_SIZE = CELL * GRID;
const ROAD_LINES = [0, 8, 16, 24]; // indeks sel baris/kolom jalan

// PRNG ber-seed supaya layout konsisten antar-build
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function buildWorld(scene, models) {
  const rand = mulberry32(20261216);
  const isRoad = (i, j) => ROAD_LINES.includes(i) || ROAD_LINES.includes(j);
  const isSidewalk = (i, j) => {
    if (isRoad(i, j)) return false;
    return ROAD_LINES.includes(i - 1) || ROAD_LINES.includes(i + 1) ||
           ROAD_LINES.includes(j - 1) || ROAD_LINES.includes(j + 1);
  };

  const world = {
    size: WORLD_SIZE,
    roads: [], houses: [], lots: [], obstacles: [], palms: [],
  };

  // 1) tanah rumput
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshLambertMaterial({ color: 0x6fae4a })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.visible = false;
  scene.add(ground);

  const CAR_TINTS = [
    null,                                   // pink standar
    new THREE.Color(0.12, 1.45, 1.35),      // cyan
    new THREE.Color(1.45, 1.25, 0.10),      // oranye
    new THREE.Color(0.25, 1.35, 0.75),      // mint
    new THREE.Color(1.5, 1.5, 1.5),         // putih pink pucat
    new THREE.Color(1.35, 0.9, 0.15),       // kuning
  ];
  const place = (name, x, z, ry = 0, tint = null) => {
    const o = models[name].clone();
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    if (tint) {
      o.traverse(m => {
        if (m.isMesh && m.material && m.material.color) {
          m.material = m.material.clone();
          m.material.color.multiply(tint);
        }
      });
    }
    scene.add(o);
    return o;
  };

  // 2) grid jalan + trotoar
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const cx = i * CELL + CELL / 2, cz = j * CELL + CELL / 2;
      if (isRoad(i, j)) {
        const horizontal = ROAD_LINES.includes(j);
        place('road_tile', cx, cz, horizontal ? 0 : Math.PI / 2);
        world.roads.push({ x: i * CELL, z: j * CELL, w: CELL, h: CELL });
      } else if (isSidewalk(i, j)) {
        place('sidewalk_tile', cx, cz, 0);
      }
    }
  }

  // 2b) marka jalan digambar langsung (hindari bug translasi add() pada GLB)
  const dashBase = new THREE.BoxGeometry(0.6, 0.02, 0.14);
  const dashGeos = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (!isRoad(i, j)) continue;
      const cx = i * CELL + CELL / 2, cz = j * CELL + CELL / 2;
      const horizontal = ROAD_LINES.includes(j);
      for (const off of [-1.5, 0, 1.5]) {
        const g = dashBase.clone();
        if (horizontal) g.translate(cx + off, 0.09, cz);
        else { g.rotateY(Math.PI / 2); g.translate(cx, 0.09, cz + off); }
        dashGeos.push(g);
      }
    }
  }
  const dashMat = new THREE.MeshLambertMaterial({ color: 0xfae08c });
  for (const g of dashGeos) { const m = new THREE.Mesh(g, dashMat); m.castShadow = false; scene.add(m); }

  // 2c) rumput per-blok: tutup interior blok agar selalu hijau subur
  const grassGeos = [];
  const grassBase = new THREE.BoxGeometry(CELL, 0.06, CELL);
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isRoad(i, j) || isSidewalk(i, j)) continue;
      const gx = i * CELL + CELL / 2, gz = j * CELL + CELL / 2;
      grassGeos.push(grassBase.clone().translate(gx, 0.03, gz));
    }
  }
  const grass = new THREE.Mesh(mergeGeometries(grassGeos), new THREE.MeshLambertMaterial({ color: 0x5fae45 }));
  grass.receiveShadow = true;
  scene.add(grass);

  // 3) blok perumahan: antar garis jalan
  const variants = [
    { name: 'house_a', color: '#c26b8a', w: 4.2, d: 3.2 },
    { name: 'house_b', color: '#3f8f8a', w: 4.8, d: 3.4 },
    { name: 'house_c', color: '#8a5578', w: 3.8, d: 3.6 },
  ];
  const blocks = [];
  for (let b = 0; b < ROAD_LINES.length - 1; b++) {
    for (let a = 0; a < ROAD_LINES.length - 1; a++) {
      const i0 = ROAD_LINES[b] + 1, i1 = ROAD_LINES[b + 1] - 1; // sel trotoar di tepi
      const j0 = ROAD_LINES[a] + 1, j1 = ROAD_LINES[a + 1] - 1;
      const lot = {
        x0: i0 * CELL + CELL, x1: i1 * CELL,
        z0: j0 * CELL + CELL, z1: j1 * CELL,
      };
      blocks.push({ lot, i0, i1, j0, j1 });
      world.lots.push(lot);
    }
  }

  const addHouse = (v, x, z, ry) => {
    place(v.name, x, z, ry);
    world.houses.push({ x, z, w: v.w, d: v.d, color: v.color });
    world.obstacles.push({ x, z, hw: v.w / 2 + 0.15, hd: v.d / 2 + 0.15, type: 'aabb' });
  };
  const addTree = (x, z) => {
    const s = 0.8 + rand() * 0.5;
    const o = place('tree', x, z);
    o.scale.setScalar(s);
    world.obstacles.push({ x, z, r: 0.45 * s, type: 'circle' });
  };
  const addPalm = (x, z) => {
    const s = 0.85 + rand() * 0.4;
    const o = place('palm', x, z);
    o.scale.setScalar(s);
    world.obstacles.push({ x, z, r: 0.25 * s, type: 'circle' });
  };

  for (const { lot } of blocks) {
    const mx = (lot.x0 + lot.x1) / 2, mz = (lot.z0 + lot.z1) / 2;
    // rumah menghadap jalan di tepi utara & selatan blok
    const spotsN = [lot.x0 + 5, (lot.x0 + lot.x1) / 2, lot.x1 - 5];
    const spots = [spotsN[0], spotsN[2]];
    if (rand() < 0.7) spots.push(spotsN[1]);
    for (const x of spots) {
      const v = variants[Math.floor(rand() * variants.length)];
      addHouse(v, x, lot.z0 + 2.2, 0); // menghadap utara (depan model = -z)
    }
    const spotsS = rand() < 0.5 ? [lot.x0 + 5, lot.x1 - 5] : [(lot.x0 + lot.x1) / 2];
    for (const x of spotsS) {
      const v = variants[Math.floor(rand() * variants.length)];
      addHouse(v, x, lot.z1 - 2.2, Math.PI); // menghadap selatan
    }
    // pohon halaman (hindari rumah)
    const nTrees = 4 + Math.floor(rand() * 4);
    for (let t = 0; t < nTrees; t++) {
      const x = lot.x0 + 1 + rand() * (lot.x1 - lot.x0 - 2);
      const z = lot.z0 + 4 + rand() * (lot.z1 - lot.z0 - 8);
      let ok = true;
      for (const o of world.obstacles) {
        if (o.type !== 'aabb') continue;
        if (Math.abs(x - o.x) < o.hw + 1.4 && Math.abs(z - o.z) < o.hd + 1.4) { ok = false; break; }
      }
      if (ok) addTree(x, z);
    }
  }

  // 4) palem pinggir trotoar
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isSidewalk(i, j) && rand() < 0.18) {
        // geser ke tepi trotoar yang bertetangga dengan jalan
        let dx = 0, dz = 0;
        if (ROAD_LINES.includes(i - 1)) dx = -1.5;
        else if (ROAD_LINES.includes(i + 1)) dx = 1.5;
        else if (ROAD_LINES.includes(j - 1)) dz = -1.5;
        else dz = 1.5;
        addPalm(i * CELL + CELL / 2 + dx, j * CELL + CELL / 2 + dz);
      }
    }
  }

  // 5) tiang lampu di sudut persimpangan
  for (const r of ROAD_LINES) {
    for (const c of ROAD_LINES) {
      if (r === 24 && c === 24) continue;
      place('streetlight', c * CELL - CELL / 2 + 2.2, r * CELL - CELL / 2 + 2.2, Math.PI * 0.25);
      world.obstacles.push({ x: c * CELL - CELL / 2 + 2.2, z: r * CELL - CELL / 2 + 2.2, r: 0.22, type: 'circle' });
    }
  }

  // 6) mobil retro terparkir di tepi jalan
  for (const r of ROAD_LINES) {
    for (let i = 0; i < GRID; i++) {
      if (ROAD_LINES.includes(i) || rand() > 0.22) continue;
      const dir = rand() < 0.5 ? 1 : -1;
      const x = i * CELL + CELL / 2;
      const z = r * CELL + CELL / 2 + dir * 1.2;   // lajur pinggir, sejajar arah jalan
      place('car', x, z, rand() < 0.5 ? 0 : Math.PI, CAR_TINTS[Math.floor(rand() * CAR_TINTS.length)]);
      world.obstacles.push({ x, z, hw: 0.6, hd: 1.15, type: 'aabb' });
    }
  }
  for (const c of ROAD_LINES) {
    for (let j = 0; j < GRID; j++) {
      if (ROAD_LINES.includes(j) || rand() > 0.22) continue;
      const dir = rand() < 0.5 ? 1 : -1;
      const x = c * CELL + CELL / 2 + dir * 1.2;
      const z = j * CELL + CELL / 2;
      place('car', x, z, rand() < 0.5 ? Math.PI / 2 : -Math.PI / 2, CAR_TINTS[Math.floor(rand() * CAR_TINTS.length)]);
      world.obstacles.push({ x, z, hw: 1.15, hd: 0.6, type: 'aabb' });
    }
  }

  return world;
}
