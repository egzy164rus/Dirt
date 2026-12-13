// ============================================================
// joystick.js — virtual joystick (touch + mouse).
// Pointer events only; no custom multi-touch math beyond
// single active pointer per stick.
// ============================================================

export class Joystick {
  constructor({ el, onInput, label = '', maxRadius = 56 }) {
    this.el = el;
    this.onInput = onInput;     // (dx, dy, active) => controls.setJoy*
    this.label = label;
    this.maxRadius = maxRadius;
    this._active = false;
    this._id = null;
    this._center = { x: 0, y: 0 };
    this._stick = document.createElement('div');
    this._stick.className = 'joystick-stick';
    this.el.appendChild(this._stick);

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      this._active = true;
      this._id = e.pointerId;
      const rect = el.getBoundingClientRect();
      this._center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this._move(e);
    });
    el.addEventListener('pointermove', (e) => { if (this._active && e.pointerId === this._id) this._move(e); });
    const end = (e) => {
      if (e.pointerId !== this._id) return;
      this._active = false; this._id = null;
      this._stick.style.transform = 'translate(-50%, -50%)';
      this.onInput(0, 0, false);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  _move(e) {
    const rect = this.el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    const maxR = this.maxRadius;
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    this._stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    this.onInput(dx / maxR, dy / maxR, true);
  }
}
