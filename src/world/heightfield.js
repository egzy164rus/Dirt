// ============================================================
// heightfield.js — the central terrain simulation.
// Invariant: heights[N+1][N+1] vertices; every cell-cell lookup
// uses bilinear interpolation; ops modify ONLY via targeted
// methods (dig / fill / scrape) — object permanence contract.
// ============================================================

import { fbm2 } from '../engine/rng.js';
import { MAT } from './materials.js';
import { clamp, lerp } from '../engine/math.js';

export const WORLD_SIZE = 240;
export const GRID = 64;                 // number of cells per axis (N cells, N+1 verts)
export const CELL = WORLD_SIZE / GRID;  // ~3.75m

export class HeightField {
  constructor({ size = WORLD_SIZE, grid = GRID, seed = 1337 } = {}) {
    this.size = size;
    this.grid = grid;
    this.vertSize = grid + 1;
    this.cell = size / grid;
    this.seed = seed;
    this.heights = new Float32Array(this.vertSize * this.vertSize);
    this.mats = new Uint8Array(this.vertSize * this.vertSize);
    this._buildBase();
    this.dirty = true;
  }

  idx(vx, vz) { return vz * this.vertSize + vx; }
  inBounds(vx, vz) { return vx >= 0 && vz >= 0 && vx < this.vertSize && vz < this.vertSize; }

  _baseHeight(vx, vz) {
    const x = vx * this.cell, z = vz * this.cell;
    let h = 5.2 * fbm2(x * 0.013, z * 0.013, this.seed)
          + 2.1 * fbm2(x * 0.045, z * 0.045, this.seed + 900);
    // two large basins so it reads as a real landscape
    h -= 8.5 * Math.exp(-(((x - 60) ** 2) + ((z - 55) ** 2)) / (2 * 26 * 26));
    h -= 7.5 * Math.exp(-(((x - 175) ** 2) + ((z - 170) ** 2)) / (2 * 22 * 22));
    // keep a gentle flat bench around spawn (0,0) so the start area reads clean
    const flat = Math.exp(-(((x - 20) ** 2) + ((z - 20) ** 2)) / (2 * 28 * 28));
    h = lerp(h, 2.4, flat * 0.85);
    return h;
  }

  _classify(vx, vz, h, slope) {
    const x = vx * this.cell, z = vz * this.cell;
    const nSand = fbm2(x * 0.030, z * 0.030, this.seed + 42);
    const nClay = fbm2(x * 0.022, z * 0.022, this.seed + 777);
    if (h <= -3.4) return MAT.WETGRAVEL;
    if (slope > 0.62) return MAT.ROCK;
    if (h < -1.2 && nSand > 0.2) return MAT.SAND;
    if (nClay > 0.35) return MAT.CLAY;
    if (slope < 0.18 && nSand > 0.45) return MAT.GRAVEL;
    return MAT.DIRT;
  }

  _buildBase() {
    for (let vz = 0; vz < this.vertSize; vz++) {
      for (let vx = 0; vx < this.vertSize; vx++) {
        const h = this._baseHeight(vx, vz);
        this.heights[this.idx(vx, vz)] = h;
      }
    }
    // slope-dependent material assignment
    for (let vz = 0; vz < this.vertSize; vz++) {
      for (let vx = 0; vx < this.vertSize; vx++) {
        const s = this.slopeAt(vx, vz);
        this.mats[this.idx(vx, vz)] = this._classify(vx, vz, this.heights[this.idx(vx, vz)], s.mag);
      }
    }
  }

  _getH(vx, vz) {
    if (vx < 0 || vz < 0 || vx >= this.vertSize || vz >= this.vertSize) return 0;
    return this.heights[this.idx(vx, vz)];
  }

  // --- sampling ------------------------------------------------
  getHeight(x, z) {
    const gx = clamp(x / this.cell, 0, this.grid - 0.001);
    const gz = clamp(z / this.cell, 0, this.grid - 0.001);
    const ix = Math.floor(gx), iz = Math.floor(gz);
    const fx = gx - ix, fz = gz - iz;
    const h00 = this.heights[this.idx(ix, iz)];
    const h10 = this.heights[this.idx(Math.min(ix + 1, this.grid), iz)];
    const h01 = this.heights[this.idx(ix, Math.min(iz + 1, this.grid))];
    const h11 = this.heights[this.idx(Math.min(ix + 1, this.grid), Math.min(iz + 1, this.grid))];
    const a = lerp(h00, h10, fx), b = lerp(h01, h11, fx);
    return lerp(a, b, fz);
  }

  getMaterial(x, z) {
    const gx = clamp(x / this.cell, 0, this.grid - 0.001);
    const gz = clamp(z / this.cell, 0, this.grid - 0.001);
    const ix = Math.floor(gx), iz = Math.floor(gz);
    return this.mats[this.idx(ix, iz)];
  }

  slopeAt(vx, vz) {
    const hL = this._getH(vx - 1, vz), hR = this._getH(vx + 1, vz);
    const hD = this._getH(vx, vz - 1), hU = this._getH(vx, vz + 1);
    const dx = (hR - hL) / (2 * this.cell);
    const dz = (hU - hD) / (2 * this.cell);
    return { dx, dz, mag: Math.hypot(dx, dz) };
  }

  // --- modifications -------------------------------------------
  // Dig a circular region. Returns the number of 'buckets' removed
  // (approx volume in cell-columns; used for bucket fill level).
  digRadius(cx, cz, radius, depth, material) {
    if (depth <= 0 || radius <= 0) return 0;
    let removed = 0;
    const minVx = Math.max(0, Math.floor((cx - radius) / this.cell));
    const maxVx = Math.min(this.grid, Math.ceil((cx + radius) / this.cell));
    const minVz = Math.max(0, Math.floor((cz - radius) / this.cell));
    const maxVz = Math.min(this.grid, Math.ceil((cz + radius) / this.cell));
    for (let vz = minVz; vz <= maxVz; vz++) {
      for (let vx = minVx; vx <= maxVx; vx++) {
        const wx = vx * this.cell, wz = vz * this.cell;
        const d = Math.hypot(wx - cx, wz - cz);
        if (d > radius) continue;
        const fall = 1 - (d / radius) ** 2;
        const i = this.idx(vx, vz);
        const old = this.heights[i];
        const newH = Math.max(old - depth * fall, -5.5);
        this.heights[i] = newH;
        removed += Math.max(0, old - newH) * fall;
      }
    }
    if (material !== undefined) {
      // re-label material in the cut region softer (bucket mixes)
      for (let vz = minVz; vz <= maxVz; vz++) {
        for (let vx = minVx; vx <= maxVx; vx++) {
          const i = this.idx(vx, vz);
          if (this.mats[i] === MAT.DIRT) continue; // keep soil colors distinct
          if (this.heights[i] < 3.5 && this.heights[i] > -5) this.mats[i] = material;
        }
      }
    }
    this.dirty = true;
    return removed;
  }

  // Fill a circular region up by `amount` (mound) — used when dumping.
  fillRadius(cx, cz, radius, amount) {
    if (amount <= 0) return;
    const minVx = Math.max(0, Math.floor((cx - radius) / this.cell));
    const maxVx = Math.min(this.grid, Math.ceil((cx + radius) / this.cell));
    const minVz = Math.max(0, Math.floor((cz - radius) / this.cell));
    const maxVz = Math.min(this.grid, Math.ceil((cz + radius) / this.cell));
    for (let vz = minVz; vz <= maxVz; vz++) {
      for (let vx = minVx; vx <= maxVx; vx++) {
        const wx = vx * this.cell, wz = vz * this.cell;
        const d = Math.hypot(wx - cx, wz - cz);
        if (d > radius) continue;
        const fall = 1 - (d / radius) ** 2;
        const i = this.idx(vx, vz);
        this.heights[i] = Math.min(this.heights[i] + amount * fall, 12);
      }
    }
    this.dirty = true;
  }

  // Bulldozer blade strip: given machine transform, pick vertices whose
  // world position lies in the blade strip (facing forward) and shave
  // or fill toward the target slope plane.
  scrapeStrip(bladeX, bladeZ, bladeYaw, width, depth, targetPlaneH, targetSlope, carry) {
    // forward direction of the blade
    const fx = Math.sin(bladeYaw), fz = -Math.cos(bladeYaw);
    const rx = Math.cos(bladeYaw), rz = Math.sin(bladeYaw);
    let removed = 0, filled = 0;
    const reach = width / 2 + depth;
    const minVx = Math.max(0, Math.floor((bladeX - reach) / this.cell));
    const maxVx = Math.min(this.grid, Math.ceil((bladeX + reach) / this.cell));
    const minVz = Math.max(0, Math.floor((bladeZ - reach) / this.cell));
    const maxVz = Math.min(this.grid, Math.ceil((bladeZ + reach) / this.cell));
    for (let vz = minVz; vz <= maxVz; vz++) {
      for (let vx = minVx; vx <= maxVx; vx++) {
        const wx = vx * this.cell, wz = vz * this.cell;
        const dx = wx - bladeX, dz = wz - bladeZ;
        const lateral = dx * rx + dz * rz;
        const fwd = dx * fx + dz * fz;
        if (Math.abs(lateral) > width / 2) continue;
        if (fwd < -depth * 0.5 || fwd > depth * 1.6) continue;
        const target = targetPlaneH + fwd * targetSlope;
        const i = this.idx(vx, vz);
        const h = this.heights[i];
        if (h > target) {
          const drop = h - target;
          this.heights[i] = target;
          removed += drop;
        } else if (h < target && carry > 0) {
          const rise = Math.min(target - h, carry, 0.4);
          if (rise > 0) {
            this.heights[i] = h + rise;
            filled += rise;
          }
        }
      }
    }
    this.dirty = true;
    return { removed, filled, leftCarry: carry - filled };
  }

  // --- queries ---------------------------------------------------
  zoneStats(zone) {
    // zone = { x, z, halfW, halfD }
    let sum = 0, sum2 = 0, n = 0;
    const minVx = Math.max(0, Math.floor((zone.x - zone.halfW) / this.cell));
    const maxVx = Math.min(this.grid, Math.ceil((zone.x + zone.halfW) / this.cell));
    const minVz = Math.max(0, Math.floor((zone.z - zone.halfD) / this.cell));
    const maxVz = Math.min(this.grid, Math.ceil((zone.z + zone.halfD) / this.cell));
    for (let vz = minVz; vz <= maxVz; vz++) {
      for (let vx = minVx; vx <= maxVx; vx++) {
        const h = this.heights[this.idx(vx, vz)];
        sum += h; sum2 += h * h; n++;
      }
    }
    if (!n) return { mean: 0, stddev: 0, n: 0 };
    const mean = sum / n;
    const variance = Math.max(0, sum2 / n - mean * mean);
    return { mean, stddev: Math.sqrt(variance), n };
  }

  zoneMean(zone) { return this.zoneStats(zone).mean; }

  // Sparse save: return heights as a plain array (rounded).
  // Sparse save is a roadmap item — see docs/ROADMAP.md.
  toJSON() {
    const heights = Array.from(this.heights).map(h => Math.round(h * 100) / 100);
    const mats = Array.from(this.mats);
    return { grid: this.grid, seed: this.seed, heights, mats };
  }

  fromJSON(data) {
    if (!data || data.grid !== this.grid) return false;
    for (let i = 0; i < this.heights.length; i++) {
      this.heights[i] = data.heights[i];
      this.mats[i] = data.mats[i];
    }
    this.dirty = true;
    return true;
  }
}
