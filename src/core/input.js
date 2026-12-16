// input.js — keyboard + joystick virtual sentuh, output vektor layar (jx: kanan+, jy: atas+)
export class Input {
  constructor() {
    this.jx = 0; this.jy = 0;
    this._keys = {};
    addEventListener('keydown', e => { this._keys[e.key.toLowerCase()] = true; });
    addEventListener('keyup', e => { this._keys[e.key.toLowerCase()] = false; });
    this._setupJoystick();
  }
  _setupJoystick() {
    const zone = document.getElementById('touchZone');
    const base = document.getElementById('stickBase');
    const knob = document.getElementById('stickKnob');
    this._stickActive = false;
    const setKnob = (dx, dy) => {
      knob.style.transform = `translate(${29 + dx}px, ${29 + dy}px)`;
    };
    const onMove = e => {
      if (!this._stickActive) return;
      e.preventDefault();
      const b = base.getBoundingClientRect();
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const max = b.width / 2 - 10;
      const d = Math.hypot(dx, dy);
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      this.jx = dx / max; this.jy = -dy / max;
      setKnob(dx, dy);
    };
    const onDown = e => { this._stickActive = true; onMove(e); };
    const onUp = () => {
      this._stickActive = false; this.jx = 0; this.jy = 0; setKnob(0, 0);
    };
    zone.addEventListener('pointerdown', onDown);
    zone.addEventListener('pointermove', onMove);
    zone.addEventListener('pointerup', onUp);
    zone.addEventListener('pointercancel', onUp);
  }
  // vektor gerak layar ternormalisasi (magnitudo <= 1)
  getMove() {
    let x = this.jx, y = this.jy;
    const k = this._keys;
    if (k['w'] || k['arrowup']) y += 1;
    if (k['s'] || k['arrowdown']) y -= 1;
    if (k['a'] || k['arrowleft']) x -= 1;
    if (k['d'] || k['arrowright']) x += 1;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y, mag: Math.min(1, m) };
  }
}
