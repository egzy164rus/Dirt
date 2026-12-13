// ============================================================
// bulldozer.js — CD 17 bulldozer.
// Blade scrape + Auto-Leveling. The blade moves in/out and its
// pitch tracks a target slope plane when auto-level is on.
// ============================================================

import { VehicleBase } from './vehiclebase.js';
import { clamp, mat4Model } from '../engine/math.js';

export class Bulldozer extends VehicleBase {
  constructor(x = 18, z = 18, yaw = 0) {
    super('bulldozer', x, z, yaw);
    this.clearance = 0.05;
    this.halfWidth = 2.5;
    this.halfLength = 3.1;
    this.maxSpeed = 5.2;
    this.accel = 2.8;
    this.turnRate = 1.05;
    this.bladeEngaged = false;
    this.autoLevel = false;
    this.targetSlope = 0;          // 0 = flat, rad of blade pitch
    this.bladeHeight = 0.55;        // meters above ground (local)
    this.bladePitch = 0;           // extra pitch (auto-level overrides)
    this.carry = 2.5;              // limited dirt carried by the blade
    this.bladeWidth = 7.4;
    this.bladeDepth = 2.4;
    this.dirtMoved = 0;
    this._autoTarget = null;
    this.cabEyeLocal = [0, 2.92, 0.55];
  }

  step(dt, input, hf) {
    super.step(dt, input, hf);

    // blade raise/lower via right input y (+ = raise)
    const bladeIn = clamp(input.blade ?? 0, -1, 1);
    this.bladeHeight = clamp(this.bladeHeight + bladeIn * 1.4 * dt, 0.05, 1.6);

    // auto-leveling: blade pitch locks to target slope.
    // Height is servo-driven toward `_autoTarget` (captured at enable).
    if (this.autoLevel) {
      this.bladePitch = this.targetSlope;
      const bladePos = this.bladeCenterLocal();
      const worldBlade = this.localToWorld(bladePos, 0);
      const mean = hf.zoneMean({ x: worldBlade[0], z: worldBlade[2], halfW: this.bladeWidth * 0.35, halfD: this.bladeDepth * 0.9 });
      if (this._autoTarget == null) this._autoTarget = mean;  // capture target on first frame
      const delta = this._autoTarget - mean;
      this.bladeHeight = clamp(this.bladeHeight + clamp(delta * 2.2, -0.9, 0.9) * dt, 0.05, 1.6);
    } else {
      this.bladePitch = 0;
      this._autoTarget = null;
    }

    // blade height raise/lower & slope handled via held inputs
    if (input.slopeUp) this.targetSlope = clamp(this.targetSlope + 0.05, -0.45, 0.45);
    if (input.slopeDown) this.targetSlope = clamp(this.targetSlope - 0.05, -0.45, 0.45);

    // scrape
    if (this.bladeEngaged) {
      const bladePos = this.bladeCenterLocal();
      const worldBlade = this.localToWorld(bladePos, 0);
      const targetMean = this._autoTarget ?? hf.zoneMean({ x: worldBlade[0], z: worldBlade[2], halfW: this.bladeWidth * 0.35, halfD: this.bladeDepth * 0.5 });
      const result = hf.scrapeStrip(
        worldBlade[0], worldBlade[2],
        this.yaw,
        this.bladeWidth, this.bladeDepth,
        targetMean,
        Math.tan(this.targetSlope),
        this.carry
      );
      this.carry = Math.max(0, result.leftCarry);
      this.dirtMoved += result.removed + result.filled;
    }

    return this;
  }

  bladeCenterLocal() {
    return [0, 1.05 + this.bladeHeight, -2.9];
  }

  bladeWorld() {
    return this.localToWorld(this.bladeCenterLocal(), 0);
  }

  partMatrices() {
    const base = this.baseTransform();
    const blades = this.bladeWorld();
    const bladeMat = mat4Model(blades[0], blades[1], blades[2], this.yaw, this.pitch + this.bladePitch, 0);
    return { base, blade: bladeMat };
  }

  // user command: re-capture the auto-level target at current mean
  recaptureTarget() { this._autoTarget = null; }
}
