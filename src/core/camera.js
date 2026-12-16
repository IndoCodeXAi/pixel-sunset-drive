// camera.js — OrthographicCamera isometrik klasik + follow halus
import * as THREE from '../../assets/vendor/three.module.js';

export class IsoCamera {
  constructor(viewSize = 26) {
    this.viewSize = viewSize;
    const aspect = innerWidth / innerHeight;
    this.cam = new THREE.OrthographicCamera(
      -viewSize * aspect / 2, viewSize * aspect / 2,
      viewSize / 2, -viewSize / 2, 0.1, 200
    );
    // sudut isometrik: azimut 45°, offset (1, 0.9, 1) ~ tampilan 2:1 ala referensi
    this.offset = new THREE.Vector3(18, 16.2, 18);
    this.cam.position.copy(this.offset);
    this.cam.lookAt(0, 0, 0);
    this.target = new THREE.Vector3();
  }
  follow(pos, dt) {
    this.target.lerp(pos, Math.min(1, dt * 5));
    this.cam.position.copy(this.target).add(this.offset);
    this.cam.lookAt(this.target);
  }
  resize() {
    const aspect = innerWidth / innerHeight;
    this.cam.left = -this.viewSize * aspect / 2;
    this.cam.right = this.viewSize * aspect / 2;
    this.cam.top = this.viewSize / 2;
    this.cam.bottom = -this.viewSize / 2;
    this.cam.updateProjectionMatrix();
  }
}
