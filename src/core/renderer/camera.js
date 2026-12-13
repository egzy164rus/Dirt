// ============================================================
// camera.js — orbit / cab / cinematic camera.
// Orbit: follows machine, rotates by user drag (or auto-center).
// Cab:   first-person from the cab position.
// Cinematic: slow auto-orbit, used for transitions and offers.
// ============================================================

import { mat4Model, mat4LookAt, mat4Perspective, mat4RotY } from '../../engine/math.js';

export class Camera {
  constructor() {
    this.yaw = 0;          // orbit yaw (machine + user offset)
    this.pitch = 0.44;      // elevation angle (radians)
    this.dist = 16.5;
    this.mode = 'orbit';   // 'orbit' | 'cab' | 'cinematic'
    this._smooth = { eye: [0, 4, 12], target: [0, 0, 0] };
    this._orbitYaw = 0;
    this._cinematicT = 0;
    this.eye = [0, 4, 12];
    this.target = [0, 0, 0];
  }

  set focus(pos) { this._focus = pos; }
  resetTo(yaw = 0) {
    // A mild three-quarter angle makes the boom and blade readable on first spawn.
    this._orbitYaw = 0.90;
    this.yaw = yaw + this._orbitYaw;
  }

  get focus() { return this._focus || [0, 0, 0]; }

  // Drag handling (user drags on canvas upper area)
  orbitDelta(dx, dy) {
    if (this.mode === 'cab') return;
    if (this.mode === 'cinematic') this.mode = 'orbit';
    this._orbitYaw -= dx * 0.005;
  }

  zoom(delta) {
    if (this.mode === 'cab') return;
    this.dist = Math.max(9, Math.min(46, this.dist + delta));
  }

  apply(dt, machine) {
    if (!machine) {
      // slow cinematic orbit around the world center (title screen backdrop)
      this._cinematicT += dt * 0.22;
      const y = this._cinematicT;
      this.eye = [Math.sin(y) * 32, 13, Math.cos(y) * 32];
      this.target = [WORLD_CENTER_X, 0, WORLD_CENTER_X];
      return;
    }
    const fo = [machine.pos[0], (machine.groundY || 0) + 1.6, machine.pos[2]];
    if (this.mode === 'cinematic') {
      this._cinematicT += dt * 0.5;
      this.yaw = machine.yaw + Math.sin(this._cinematicT) * 0.9;
      this.dist = 16.5;
      this.pitch = 0.42;
    } else if (this.mode === 'cab') {
      const local = machine.cabEyeLocal ?? [0, 3.0, 0.5];
      const hullYaw = machine.hullYaw ?? 0;
      const eye = machine.localToWorld(local, hullYaw);
      const yawHull = machine.yaw + hullYaw;
      this._smooth.eye = eye;
      this.eye = eye;
      this.target = [
        eye[0] + Math.sin(yawHull) * 16,
        eye[1] + 0.9,
        eye[2] - Math.cos(yawHull) * 16,
      ];
      return;
    } else {
      // orbit
      this.yaw = machine.yaw + this._orbitYaw;
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const eye = [
        fo[0] - Math.sin(this.yaw) * cp * this.dist,
        fo[1] + sp * this.dist + 1.5,
        fo[2] + Math.cos(this.yaw) * cp * this.dist,
      ];
      // smooth follow — critically damped lerp toward ideal
      const k = 1 - Math.exp(-6 * dt);
      this._smooth.eye[0] += (eye[0] - this._smooth.eye[0]) * k;
      this._smooth.eye[1] += (eye[1] - this._smooth.eye[1]) * k;
      this._smooth.eye[2] += (eye[2] - this._smooth.eye[2]) * k;
      const target = [fo[0], fo[1] + 1.2, fo[2]];
      this._smooth.target[0] += (target[0] - this._smooth.target[0]) * k;
      this._smooth.target[1] += (target[1] - this._smooth.target[1]) * k;
      this._smooth.target[2] += (target[2] - this._smooth.target[2]) * k;
      this.eye = this._smooth.eye;
      this.target = this._smooth.target;
    }
  }

  setCabLocal(local) { this._cabLocal = local; }
  setCabYaw(yaw) { this._cabYaw = yaw; }

  view() { return mat4LookAt(this.eye, this.target, [0, 1, 0]); }
  projection(aspect, near = 0.22, far = 400) {
    return mat4Perspective(Math.PI / 3.6, aspect, near, far);
  }
}

const WORLD_CENTER_X = 120;
