// minimap.js — canvas 2D di pojok kiri bawah, menggambar layout suburb + posisi player live
import * as THREE from '../../assets/vendor/three.module.js';

export class Minimap {
  constructor(world, player) {
    this.world = world;      // menyediakan roads[], houses[] (footprint), size
    this.player = player;
    this.canvas = document.getElementById('minimap');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.size = this.canvas.width;
    this.scale = this.size / world.size;
  }
  draw() {
    const c = this.ctx, S = this.size, sc = this.scale;
    c.clearRect(0, 0, S, S);
    // rumput
    c.fillStyle = '#173a1e';
    c.fillRect(0, 0, S, S);
    // blok halaman
    c.fillStyle = '#1e4a26';
    for (const lot of this.world.lots) {
      c.fillRect(lot.x0 * sc, lot.z0 * sc, (lot.x1 - lot.x0) * sc, (lot.z1 - lot.z0) * sc);
    }
    // jalan
    c.fillStyle = '#8a8d94';
    for (const r of this.world.roads) {
      c.fillRect(r.x * sc, r.z * sc, r.w * sc, r.h * sc);
    }
    // rumah
    for (const h of this.world.houses) {
      c.fillStyle = h.color;
      c.fillRect((h.x - h.w / 2) * sc, (h.z - h.d / 2) * sc, h.w * sc, h.d * sc);
    }
    // player
    const p = this.player.position;
    c.fillStyle = '#ffd166';
    c.fillRect(p.x * sc - 2, p.z * sc - 2, 4, 4);
    c.strokeStyle = '#2b2344'; c.lineWidth = 1;
    c.strokeRect(p.x * sc - 2, p.z * sc - 2, 4, 4);
    // arah utara (kanan-atas peta = utara isometrik) label kecil
    c.fillStyle = '#ffd166';
    c.font = '8px monospace';
    c.fillText('U', S - 12, 11);
  }
}
