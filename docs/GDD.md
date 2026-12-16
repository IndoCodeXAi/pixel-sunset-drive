# GDD — Pixel Sunset Drive

> Vertical slice: game isometrik pixel art suburb retro-Miami. Eksplorasi santai, offline, Android.

## 1. Konsep

Player bebas jalan-jalan keliling sebuah suburb bergaya retro-Miami sore hari:
rumah-rumah warna pastel dengan atap pink/teal, rumput hijau subur, pohon dan palem,
tiang lampu neon hangat, dan mobil-mobil retro terparkir. Suasananya santai —
tidak ada musuh, tidak ada skor, fokusnya **eksplorasi + atmosfer**.

- **Genre**: sandbox eksplorasi santai (walking sandbox)
- **Referensi gaya**: demo isometrik pixel suburb ala retro-Miami dari clip GameFeelings (miner_m) — dipakai **sebagai acuan gaya saja**; semua aset, nama, dan branding dibuat orisinal, tidak menjiplak.
- **Platform**: HTML5 (Three.js) → APK Android (Capacitor). **Offline penuh**, semua asset dibundel lokal.
- **Bahasa UI**: Indonesia.

## 2. Gameplay vertical slice (dipakai sebagai standar "selesai")

1. **Gerak player**: karakter jalan bebas, 8 arah, via keyboard (WASD/panah) dan joystick sentuh di HP.
2. **Eksplorasi lingkungan**: suburb berisi grid jalan + trotoar, 3 varian rumah, pohon, palem, tiang lampu, mobil parkir. Kamera isometrik mengikuti player.
3. **Minimap live**: kanvas 2D di pojok kiri bawah, menggambar layout jalan/blok secara real-time + titik posisi player.

Fitur sengaja TIDAK masuk vertical slice (tercatat agar tidak jadi fitur palsu): misi, NPC, mengemudi mobil (mobil baru dekorasi), siklus waktu, audio.

## 3. Art direction

- Kamera **OrthographicCamera** sudut isometrik klasik (azimut 45°, elevasi ≈35.264°), mengikuti player dengan lerp halus.
- Render internal resolusi rendah + `image-rendering: pixelated` → tampak pixel-art low-fi; semua tekstur/mesh flat-colored.
- **Palet retro-Miami**: rumput hijau subur `#4f9e3c`, jalan aspal `#7c8088`, marka kuning hangat, dinding krem/mint/peach, atap pink `#ec6f98`/teal `#4caead`, aksen neon pink/cyan/oranye, langit sore pucat.
- Matahari arah hangat + hemisphere; bayangan lembut aktif.
- Minimap: overlay canvas 2D terpisah dari scene utama, gaya pixel, border tebal.

## 4. Struktur proyek

```
index.html
src/
  main.js        bootstrap + game loop
  game.js        wiring semua sistem
  core/camera.js kamera isometrik + follow
  core/input.js  keyboard + joystick virtual
  core/assets.js loader GLB (GLTFLoader, nearest filtering)
  core/world.js  pembangun suburb (grid jalan, lots, properti)
  ui/minimap.js  minimap canvas 2D
assets/models/   GLB hasil Sculta (orisinal)
assets/previews/ PNG preview tiap aset
docs/GDD.md
```

## 5. Aset 3D (Sculta, orisinal)

| Aset | File | Fungsi |
|---|---|---|
| Rumah A (atap pink gable) | `house_a.glb` | hunian pinggir jalan |
| Rumah B (datar teal + carport) | `house_b.glb` | hunian pinggir jalan |
| Rumah C (piramid berry) | `house_c.glb` | hunian pinggir jalan |
| Pohon rimbun | `tree.glb` | dekor halaman |
| Palem Miami | `palm.glb` | dekor pinggir jalan |
| Tiang lampu neon | `streetlight.glb` | dekor + suasana |
| Mobil retro | `car.glb` | dekor parkir |
| Tile jalan | `road_tile.glb` | grid jalan |
| Tile trotoar | `sidewalk_tile.glb` | tepi jalan |
| Player | `player.glb` | karakter dimainkan |

## 6. Definition of done (vertical slice)

- Game jalan tanpa error di browser desktop & termasuk offline (tanpa CDN).
- Player bisa digerakkan keyboard + joystick sentuh.
- Minimap menggambar layout + posisi player secara live.
- Verifikasi visual: screenshot render dari beberapa sudut dibandingkan dengan referensi gaya.
- APK terbentuk via GitHub Actions dan dilampirkan di release.
