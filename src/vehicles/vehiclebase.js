// ============================================================
// vehiclebase.js — shared vehicle motion & terrain alignment.
// Position: 2D on the terrain plane. Pitch/roll computed from
// center + 4 sample points. No rigid-body solver — a deliberate
// simplification vs. Unity/Unreal kinematics; documented.
// ============================================================

import { WORLD_SIZE } from '../world/heightfield.js';
import { matParams } from '../world/materials.js';
import { mat4Model, mat4Mul, mat4RotY, mat4MultiplyVec3 } from '../engine/math.js';

export class VehicleBase {
  constructor(id, x = 18, z = 18, yaw = 0) {
    this.id = id;
    this.pos = [x, 0, z];         // world x, z
    this.yaw = yaw;                // machine heading
    this.speed = 0;                // signed speed along forward
    this.maxSpeed = 6.5;
    this.accel = 2.6;
    this.stopAccel = 4.5;
    this.turnRate = 1.15;
    this.groundY = 0;
    this.pitch = 0;
    this.roll = 0;
    this.halfWidth = 1.9;
    this.halfLength = 2.9;
    this.clearance = 0.05;          // machine origin above terrain
    this.grip = 0.8;
    this.resetTimer = 0;
  }

  baseTransform() {
    return mat4Model(this.pos[0], this.groundY + this.clearance, this.pos[2], this.yaw, this.pitch, this.roll);
  }

  // Compute pitch/roll by sampling terrain under the machine.
  _alignToTerrain(hf) {
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = Math.sin(this.yaw);
    const L = this.halfLength * 0.9, W = this.halfWidth * 0.9;
    const hF = hf.getHeight(this.pos[0] + fx * L, this.pos[2] + fz * L);
    const hB = hf.getHeight(this.pos[0] - fx * L, this.pos[2] - fz * L);
    const hR = hf.getHeight(this.pos[0] + rx * W, this.pos[2] + rz * W);
    const hL = hf.getHeight(this.pos[0] - rx * W, this.pos[2] - rz * W);
    const targetPitch = Math.atan2(hF - hB, 2 * L);
    const targetRoll = Math.atan2(hR - hL, 2 * W);
    const k = 1 - Math.exp(-4 * (1 / 60));
    this.pitch += (targetPitch - this.pitch) * k;
    this.roll += (targetRoll - this.roll) * k;
    this.groundY = hf.getHeight(this.pos[0], this.pos[2]);
  }

  step(dt, input, hf, mats) {
    // ---------------- grip factor (tracks/wheels on surface) ----
    const rollMat = matParams(hf.getMaterial(this.pos[0] + Math.cos(this.yaw) * this.halfWidth, this.pos[2] + Math.sin(this.yaw) * this.halfWidth));
    const fwdMat = matParams(hf.getMaterial(this.pos[0] + Math.sin(this.yaw), this.pos[2] - Math.cos(this.yaw)));
    const gripNow = (rollMat.friction + fwdMat.friction) / 2;
    this.grip += (gripNow - this.grip) * 0.08;

    // ---------------- speed ------------------------------------
    const targetSpeed = input.drive * this.maxSpeed * (0.55 + 0.45 * this.grip);
    const delta = targetSpeed - this.speed;
    const accel = Math.abs(targetSpeed - this.speed) > 0.1 ? this.accel : this.stopAccel;
    this.speed += Math.max(-accel * dt, Math.min(accel * dt, delta));
    if (Math.abs(this.speed) < 0.02 && Math.abs(input.drive) < 0.05) this.speed = 0;

    // ---------------- heading -----------------------------------
    const dir = this.speed >= 0 ? 1 : -1;
    const turnFactor = Math.min(1, Math.abs(this.speed) / Math.max(this.maxSpeed * 0.35, 0.001) + 0.25);
    this.yaw += input.turn * this.turnRate * dir * turnFactor * dt;
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));

    // ---------------- position ----------------------------------
    this.pos[0] += Math.sin(this.yaw) * this.speed * dt;
    this.pos[2] += -Math.cos(this.yaw) * this.speed * dt;

    const margin = this.halfWidth + 2;
    this.pos[0] = Math.max(margin, Math.min(WORLD_SIZE - margin, this.pos[0]));
    this.pos[2] = Math.max(margin, Math.min(WORLD_SIZE - margin, this.pos[2]));

    this._alignToTerrain(hf);

    // track roll animation — wheels roll only forward/backward as the machine drives
    this.trackRoll = (this.trackRoll ?? 0) - this.speed * 1.9 * dt;
  }

  // world position of a cab-local point (cab space). Used for FK.
  localToWorld(local, cabYaw) {
    const base = mat4Model(this.pos[0], this.groundY + this.clearance, this.pos[2], this.yaw, this.pitch, this.roll);
    const m = mat4Mul(base, mat4RotY(cabYaw));
    return mat4MultiplyVec3(m, local);
  }
}
