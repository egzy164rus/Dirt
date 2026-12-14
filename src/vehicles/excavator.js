// ============================================================
// excavator.js — EX 22 excavator (single-track, cab, boom, stick, bucket).
// Built as pure math FK over a rigid upper body. Dig / dump are
// the two principal interactions with the terrain.
// ============================================================

import { VehicleBase } from './vehiclebase.js';
import { MAT } from '../world/materials.js';
import { clamp, mat4Model } from '../engine/math.js';

export const EX_BOOM_LEN = 3.6;
export const EX_STICK_LEN = 2.85;
export const EX_BUCKET_LEN = 1.05;

export class Excavator extends VehicleBase {
  constructor(x = 18, z = 18, yaw = 0) {
    super('excavator', x, z, yaw);
    this.hullYaw = 0;
    this.boomAngle = 0.45;
    this.stickAngle = 1.5;
    this.bucketAngle = 0.5;
    this.bucketFill = 0;
    this.bucketMaterial = MAT.DIRT;
    this._digCooldown = 0;
    this.clearance = 0.05;
    this.halfWidth = 2.15;
    this.halfLength = 2.9;
    this.maxSpeed = 4.0;
    this.accel = 2.3;
    this.turnRate = 1.05;
    this.maxHullYaw = 2.4;
    this.upperYawSpeed = 0.7;
    this.boomSpeed = 1.15;
    this.stickSpeed = 1.4;
    this.bucketSpeed = 2.2;
    this.bucketCapacity = 2.4;          // 0..1 normalized fill
    this.digDepthPerSec = 1.45;         // m/s at full capacity
  this.digRadius = 3.6;               // lateral scoop radius (covers ~2 grid cells)
    this.cabEyeLocal = [-0.98, 2.48, -0.12];
    // bucket world tip cache (set during FK)
    this.bucketTip = [0, 0, 0];
    this.boomPivotLocal = [0.85, 2.05, 0.75];
  }

  // ----- local kinematics (in cab space) ----------------------
  localTip() {
    const p = this.boomPivotLocal;
    const boomTip = [
      p[0],
      p[1] + Math.sin(this.boomAngle) * EX_BOOM_LEN,
      p[2] + Math.cos(this.boomAngle) * EX_BOOM_LEN,
    ];
    const stickTip = [
      boomTip[0],
      boomTip[1] - Math.sin(this.stickAngle) * EX_STICK_LEN,
      boomTip[2] + Math.cos(this.stickAngle) * EX_STICK_LEN,
    ];
    const bucketTip = [
      stickTip[0],
      stickTip[1] - Math.sin(this.bucketAngle) * EX_BUCKET_LEN,
      stickTip[2] + Math.cos(this.bucketAngle) * EX_BUCKET_LEN,
    ];
    return bucketTip;
  }

  localBoomTip() {
    const p = this.boomPivotLocal;
    return [
      p[0],
      p[1] + Math.sin(this.boomAngle) * EX_BOOM_LEN,
      p[2] + Math.cos(this.boomAngle) * EX_BOOM_LEN,
    ];
  }

  localStickTip() {
    const boomTip = this.localBoomTip();
    return [
      boomTip[0],
      boomTip[1] - Math.sin(this.stickAngle) * EX_STICK_LEN,
      boomTip[2] + Math.cos(this.stickAngle) * EX_STICK_LEN,
    ];
  }

  updateBucketTip() {
    const tip = this.localTip();
    this.bucketTip = this.localToWorld(tip, this.hullYaw);
  }

  // ----- reset pose to neutral -----
  resetPose() {
    this.hullYaw = 0;
    this.boomAngle = 0.45;
    this.stickAngle = 1.5;
    this.bucketAngle = 0.5;
    this.speed = 0;
    this._digCooldown = 0;
    this.justDug = false;
  }

  // ----- main per-frame step -----------------------------------
  step(dt, input, hf) {
    super.step(dt, input, hf);

    if (this._pendingDump) {
      this._pendingDump = false;
      this._dump(hf);
    }

    // upper body rotation
    const hullIn = clamp(input.hull ?? 0, -1, 1);
    this.hullYaw = clamp(this.hullYaw + hullIn * this.upperYawSpeed * dt, -this.maxHullYaw, this.maxHullYaw);

    // boom (y input, + = raise)
    const boomIn = clamp(input.boom ?? 0, -1, 1);
    this.boomAngle = clamp(this.boomAngle + boomIn * this.boomSpeed * dt, -0.1, 1.1);

    // stick (x input, + = extend away from cab)
    const stickIn = clamp(input.stick ?? 0, -1, 1);
    this.stickAngle = clamp(this.stickAngle - stickIn * this.stickSpeed * dt, -0.25, 1.6);

    // bucket (x input, + = curl in)
    const bucketIn = clamp(input.bucket ?? 0, -1, 1);
    this.bucketAngle = clamp(this.bucketAngle - bucketIn * this.bucketSpeed * dt, -1.1, 1.45);

    // auto-curl: once the bucket tip is in the ground, the bucket curls forward on its own
    // (like a real scoop) unless the player is holding a bucket input
    if (Math.abs(input.bucket ?? 0) < 0.05 && this.bucketFill < 1 && this._digCooldown <= 0) {
      const tip = this.bucketTip;
      const terrainH = hf.getHeight(tip[0], tip[2]);
      if (terrainH - tip[1] >= 0.05) {
        this.bucketAngle = clamp(this.bucketAngle + 1.9 * dt, -1.1, 1.45);
      }
    }

    this.updateBucketTip();
    this._digCooldown = Math.max(0, this._digCooldown - dt);

    if (input.dump) this._dump(hf);
    this._dig(dt, hf);

    return this;
  }

  _dig(dt, hf) {
    this.justDug = false;
    if (this._digCooldown > 0) return;
    if (this.bucketFill >= 1) return;
    const tip = this.bucketTip;
    const terrainH = hf.getHeight(tip[0], tip[2]);
    // only dig when the bucket tip is at/below the ground — scooping by lowering the bucket
    const tipDepth = terrainH - tip[1];
    if (tipDepth < 0.05) return;
    this.justDug = true;
    // material at the tip
    const mat = hf.getMaterial(tip[0], tip[2]);
    const diggability = 1 - 0.62 * (mat === MAT.ROCK ? 1 : mat === MAT.GRAVEL ? 0.45 : mat === MAT.CLAY ? 0.35 : 0.1);
    const depth = this.digDepthPerSec * dt * diggability * (1 - this.bucketFill * 0.55);
    const removed = hf.digRadius(tip[0], tip[2], this.digRadius, depth, mat);
    this.bucketFill = Math.min(1, this.bucketFill + removed * 0.35);
    if (removed > 0) this._digCooldown = 0.03; // light throttle on terrain updates
  }

  _dump(hf) {
    if (this.bucketFill <= 0.04) return;
    const tip = this.bucketTip;
    const amount = this.bucketFill * 1.45;
    hf.fillRadius(tip[0], tip[2], 4.0, amount);
    this.bucketFill = 0;
  }

  // ----- FK matrices for the renderer ---------------------------
  partMatrices() {
    const base = this.baseTransform();
    const yawAll = this.yaw + this.hullYaw;
    const yawForBase = this.yaw + this.hullYaw;
    const upper = mat4Model(this.pos[0], this.groundY + this.clearance, this.pos[2], yawAll, this.pitch * 0.7, this.roll * 0.7);

    const pivot = this.boomPivotLocal;
    const boomLocal = this.localBoomTip();
    const stickLocal = this.localStickTip();
    const bucketTip = this.localTip();

    // boom center = midpoint of pivot & boomTip (cab space)
    const boomMid = [pivot[0], (pivot[1] + boomLocal[1]) * 0.5, (pivot[2] + boomLocal[2]) * 0.5];
    const boomWorld = this.localToWorld(boomMid, this.hullYaw);
    const boomMat = mat4Model(boomWorld[0], boomWorld[1], boomWorld[2], yawAll, this.boomAngle, 0);

    // stick center = midpoint of boomTip & stickTip (cab space)
    const stickMid = [pivot[0], (boomLocal[1] + stickLocal[1]) * 0.5, (boomLocal[2] + stickLocal[2]) * 0.5];
    const stickWorld = this.localToWorld(stickMid, this.hullYaw);
    const stickMat = mat4Model(stickWorld[0], stickWorld[1], stickWorld[2], yawAll, -this.stickAngle, 0);

    // bucket center = midpoint of stickTip & bucketTip (cab space)
    const bucketMid = [pivot[0], (stickLocal[1] + bucketTip[1]) * 0.5, (stickLocal[2] + bucketTip[2]) * 0.5];
    const bucketWorld = this.localToWorld(bucketMid, this.hullYaw);
    const bucketMat = mat4Model(bucketWorld[0], bucketWorld[1], bucketWorld[2], yawAll, -this.bucketAngle, 0);

    return { base, upper, boom: boomMat, stick: stickMat, bucket: bucketMat };
  }
}
