// ============================================================
// minimap.js — 2D top-down minimap: terrain colors + zones +
// machine dot. Redrawn at ~5 Hz (cheap).
// ============================================================

export class Minimap {
  constructor(canvas, size = 110) {
    this.canvas = canvas;
    this.size = size;
    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx = canvas.getContext('2d');
    this._base = document.createElement('canvas');
    this._base.width = size; this._base.height = size;
    this._baseCtx = this._base.getContext('2d');
    this._baseDirty = true;
  }

  redrawBase(hf) {
    // rebuild cached terrain image on demand
    this._baseDirty = true;
  }

  _blitBase(hf) {
    const ctx = this._baseCtx;
    const N = hf.grid;
    const size = this.size;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const cellWorld = hf.size / N;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const wx = (x / size) * hf.size;
        const wz = (y / size) * hf.size;
        const mat = hf.getMaterial(wx, wz);
        const h = hf.getHeight(wx, wz);
        const idx = (y * size + x) * 4;
        const color = MAT_MIN_COLOR[mat] || [0.47, 0.32, 0.18, 1];
        // darken with depth, tint with water level
        const shade = 0.75 + 0.25 * Math.min(1, Math.max(0, (h + 4) / 10));
        data[idx] = color[0] * 255 * shade;
        data[idx + 1] = color[1] * 255 * shade;
        data[idx + 2] = color[2] * 255 * shade;
        data[idx + 3] = 255;
        void cellWorld;
      }
    }
    ctx.putImageData(img, 0, 0);
    this._baseDirty = false;
  }

  draw({ hf, machines, beacons, cameraYaw }) {
    const ctx = this.ctx;
    const size = this.size;
    if (this._baseDirty) this._blitBase(hf);
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this._base, 0, 0, size, size);

    // contract zones
    for (const z of beacons || []) {
      const x = (z.x / hf.size) * size;
      const y = (z.z / hf.size) * size;
      const hw = (z.halfW / hf.size) * size;
      const hd = (z.halfD / hf.size) * size;
      ctx.strokeStyle = '#ffc94d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - hw, y - hd, hw * 2, hd * 2);
      ctx.fillStyle = 'rgba(255, 201, 77, 0.18)';
      ctx.fillRect(x - hw, y - hd, hw * 2, hd * 2);
    }

    // machines
    for (const m of machines || []) {
      const x = (m.pos[0] / hf.size) * size;
      const y = (m.pos[2] / hf.size) * size;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(((m.yaw ?? 0) * 180 / Math.PI) * Math.PI / 180);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(3.5, 3.5);
      ctx.lineTo(-3.5, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // border
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  }
}

const MAT_MIN_COLOR = {
  0: [0.47, 0.32, 0.18, 1],
  1: [0.78, 0.71, 0.48, 1],
  2: [0.61, 0.43, 0.24, 1],
  3: [0.53, 0.50, 0.47, 1],
  4: [0.43, 0.43, 0.45, 1],
  5: [0.37, 0.34, 0.35, 1],
};
