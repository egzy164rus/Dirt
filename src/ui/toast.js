// ============================================================
// toast.js — short floating notification in the HUD.
// ============================================================

export class Toast {
  constructor(container) {
    this.container = container;
    this._queue = [];
  }

  show(text, { duration = 2600, type = 'info' } = {}) {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = text;
    this.container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  success(text) { this.show(text, { type: 'success', duration: 3200 }); }
  info(text) { this.show(text, { type: 'info' }); }
  warn(text) { this.show(text, { type: 'warn', duration: 3200 }); }
}
