// ============================================================
// factory.js — stylized low-poly construction machines.
// Art is procedural and built from the game's own mesh primitives:
// bevelled panels, curved plates, track belts and hydraulic details.
// ============================================================

import { Excavator } from './excavator.js';
import { Bulldozer } from './bulldozer.js';
import {
  cylinderMesh, beveledBoxMesh, ellipsoidMesh, trackedBeltMesh, softDiskMesh,
  taperedBeamMesh, scoopBucketMesh, curvedBladeMesh,
} from '../core/renderer/mesh.js';
import { mat4Model, mat4Mul, mat4Translate } from '../engine/math.js';

const YEL = [0.91, 0.65, 0.12, 1];
const YEL_LIGHT = [1.00, 0.77, 0.24, 1];
const YEL_DARK = [0.62, 0.42, 0.10, 1];
const DARK = [0.075, 0.085, 0.09, 1];
const RUBBER = [0.11, 0.12, 0.125, 1];
const GRAY = [0.25, 0.26, 0.26, 1];
const STEEL = [0.42, 0.45, 0.46, 1];
const SILVER = [0.64, 0.68, 0.67, 1];
const GLASS = [0.045, 0.14, 0.19, 1];
const GLASS_GLEAM = [0.12, 0.29, 0.34, 1];
const LAMP = [1.0, 0.82, 0.42, 1];
const SHADOW = softDiskMesh(3.6, 2.8, [0.025, 0.016, 0.008, 0.28], 7, 48);

function detailMeshes() {
  return {
    roller: cylinderMesh(0.31, 0.31, 0.15, 16, GRAY),
    hub: cylinderMesh(0.145, 0.145, 0.19, 16, YEL_DARK),
    hubBolt: cylinderMesh(0.055, 0.055, 0.205, 12, SILVER),
    joint: cylinderMesh(0.29, 0.29, 0.23, 16, YEL_DARK),
    jointCore: cylinderMesh(0.14, 0.14, 0.25, 16, STEEL),
    hydraulic: cylinderMesh(0.145, 0.145, 1, 12, DARK),
    piston: cylinderMesh(0.072, 0.072, 1, 12, SILVER),
    headlight: ellipsoidMesh(0.13, 0.13, 0.075, LAMP, 7, 10),
    exhaust: cylinderMesh(0.105, 0.105, 0.72, 12, GRAY),
    vent: beveledBoxMesh(0.075, 0.035, 0.54, DARK, 0.015, 1),
    cabPillar: beveledBoxMesh(0.105, 1.22, 0.105, YEL, 0.04, 2),
    cabRailX: beveledBoxMesh(1.0, 0.075, 0.08, YEL_DARK, 0.025, 2),
    cabRailZ: beveledBoxMesh(0.08, 0.075, 1.0, YEL_DARK, 0.025, 2),
  };
}

export function createExcavator(x, z, yaw) {
  const machine = new Excavator(x, z, yaw);
  machine.bodyOffsetY = 1.55;
  machine.meshes = {
    ...detailMeshes(),
    trackL: trackedBeltMesh(1.06, 0.90, 3.75, RUBBER, 12),
    trackR: trackedBeltMesh(1.06, 0.90, 3.75, RUBBER, 12),
    trackFrame: beveledBoxMesh(2.24, 0.30, 2.86, GRAY, 0.09, 3),
    body: beveledBoxMesh(2.50, 1.12, 2.52, YEL, 0.17, 4),
    engineCover: beveledBoxMesh(1.86, 0.43, 1.44, YEL_DARK, 0.13, 3),
    cab: beveledBoxMesh(1.12, 1.15, 1.16, GLASS, 0.065, 4),
    windowFront: beveledBoxMesh(0.99, 0.70, 0.07, GLASS_GLEAM, 0.025, 2),
    windowRear: beveledBoxMesh(0.99, 0.70, 0.07, GLASS_GLEAM, 0.025, 2),
    roof: beveledBoxMesh(1.38, 0.15, 1.38, YEL_LIGHT, 0.055, 3),
    boom: taperedBeamMesh(3.60, 0.90, 0.78, 0.62, 0.58, YEL, 0.13),
    stick: taperedBeamMesh(2.85, 0.62, 0.58, 0.43, 0.40, YEL_DARK, 0.09),
    bucket: scoopBucketMesh(1.52),
    bucketTooth: taperedBeamMesh(0.28, 0.19, 0.15, 0.035, 0.05, STEEL, 0.025),
  };
  return machine;
}

export function createBulldozer(x, z, yaw) {
  const machine = new Bulldozer(x, z, yaw);
  machine.bodyOffsetY = 1.35;
  machine.meshes = {
    ...detailMeshes(),
    trackL: trackedBeltMesh(1.10, 1.00, 4.10, RUBBER, 12),
    trackR: trackedBeltMesh(1.10, 1.00, 4.10, RUBBER, 12),
    trackFrame: beveledBoxMesh(2.50, 0.34, 3.10, GRAY, 0.09, 3),
    body: beveledBoxMesh(2.56, 1.28, 2.58, YEL, 0.17, 4),
    hood: beveledBoxMesh(1.94, 0.66, 1.46, YEL_DARK, 0.14, 3),
    cab: beveledBoxMesh(1.32, 1.30, 1.24, GLASS, 0.07, 4),
    windowFront: beveledBoxMesh(1.17, 0.76, 0.08, GLASS_GLEAM, 0.03, 2),
    windowRear: beveledBoxMesh(1.17, 0.76, 0.08, GLASS_GLEAM, 0.03, 2),
    roof: beveledBoxMesh(1.52, 0.16, 1.44, YEL_LIGHT, 0.06, 3),
    blade: curvedBladeMesh(7.60, 2.05, 0.42, YEL_DARK),
    armL: taperedBeamMesh(2.30, 0.50, 0.50, 0.34, 0.38, GRAY, 0.09),
    armR: taperedBeamMesh(2.30, 0.50, 0.50, 0.34, 0.38, GRAY, 0.09),
  };
  return machine;
}

export function createMachine(id, x, z, yaw) {
  if (id === 'excavator') return createExcavator(x, z, yaw);
  if (id === 'bulldozer') return createBulldozer(x, z, yaw);
  throw new Error('unknown machine ' + id);
}

function hullPoint(machine, lx, ly, lz) {
  return machine.localToWorld([lx, ly, lz], machine.hullYaw ?? 0);
}

function drawHullPart(renderer, machine, mesh, local) {
  const p = hullPoint(machine, local[0], local[1], local[2]);
  const yaw = machine.yaw + (machine.hullYaw ?? 0);
  renderer.drawMesh(mesh, mat4Model(p[0], p[1], p[2], yaw, machine.pitch * 0.7, machine.roll * 0.7));
}

function drawTracks(renderer, machine, centerX, trackWidth, rollerZs) {
  const yaw = machine.yaw, pitch = machine.pitch, roll = machine.roll;
  for (const side of [-1, 1]) {
    const track = side < 0 ? machine.meshes.trackL : machine.meshes.trackR;
    const p = hullPoint(machine, side * centerX, 0.50, 0);
    renderer.drawMesh(track, mat4Model(p[0], p[1], p[2], yaw, pitch, roll));

    // Road wheels and small hubs break up the formerly solid rectangular track blocks.
    for (const z of rollerZs) {
      const outerX = side * (centerX + trackWidth * 0.47);
      const wheel = hullPoint(machine, outerX, 0.50, z);
      const wheelMat = mat4Model(wheel[0], wheel[1], wheel[2], yaw, pitch, roll + Math.PI / 2);
      renderer.drawMesh(machine.meshes.roller, wheelMat);
      const hub = hullPoint(machine, side * (centerX + trackWidth * 0.55), 0.50, z);
      const hubMat = mat4Model(hub[0], hub[1], hub[2], yaw, pitch, roll + Math.PI / 2);
      renderer.drawMesh(machine.meshes.hub, hubMat);
      renderer.drawMesh(machine.meshes.hubBolt, hubMat);
    }
  }
}

function drawCab(renderer, machine, center, dims, roofCenter) {
  const [x, y, z] = center, [w, h, d] = dims;
  drawHullPart(renderer, machine, machine.meshes.cab, center);
  drawHullPart(renderer, machine, machine.meshes.windowFront, [x, y + 0.02, z - d / 2 - 0.015]);
  drawHullPart(renderer, machine, machine.meshes.windowRear, [x, y + 0.02, z + d / 2 + 0.015]);

  // Thin pillars and rails frame the tinted glass instead of a solid yellow cabin block.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      drawHullPart(renderer, machine, machine.meshes.cabPillar, [x + sx * (w / 2 - 0.045), y, z + sz * (d / 2 - 0.045)]);
    }
    drawHullPart(renderer, machine, machine.meshes.cabRailZ, [x + sx * (w / 2 - 0.04), y + h * 0.23, z]);
  }
  for (const sz of [-1, 1]) {
    drawHullPart(renderer, machine, machine.meshes.cabRailX, [x, y + h * 0.23, z + sz * (d / 2 - 0.04)]);
  }
  drawHullPart(renderer, machine, machine.meshes.roof, roofCenter);
}

function lerpPoint(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function offsetX(p, x) { return [p[0] + x, p[1], p[2]]; }

function cylinderBetweenMatrix(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const Y = [dx / len, dy / len, dz / len];
  const ref = Math.abs(Y[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const normalize = v => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
  const X = normalize(cross(ref, Y));
  const Z = cross(X, Y);
  return [
    X[0], X[1], X[2], 0,
    Y[0] * len, Y[1] * len, Y[2] * len, 0,
    Z[0], Z[1], Z[2], 0,
    (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5, 1,
  ];
}

function drawCylinderBetween(renderer, mesh, a, b) {
  renderer.drawMesh(mesh, cylinderBetweenMatrix(a, b));
}

function drawHydraulic(renderer, machine, aLocal, bLocal, sideOffset = 0.38) {
  const a = hullPoint(machine, ...offsetX(aLocal, sideOffset));
  const b = hullPoint(machine, ...offsetX(bLocal, sideOffset));
  const mid = lerpPoint(a, b, 0.59);
  drawCylinderBetween(renderer, machine.meshes.hydraulic, a, mid);
  drawCylinderBetween(renderer, machine.meshes.piston, mid, b);
}

function drawXJoint(renderer, machine, local) {
  const p = hullPoint(machine, ...local);
  const mat = mat4Model(p[0], p[1], p[2], machine.yaw + (machine.hullYaw ?? 0), machine.pitch * 0.7, machine.roll * 0.7 + Math.PI / 2);
  renderer.drawMesh(machine.meshes.joint, mat);
  renderer.drawMesh(machine.meshes.jointCore, mat);
  renderer.drawMesh(machine.meshes.hubBolt, mat);
}

export function drawMachine(renderer, machine) {
  const m = machine.meshes;
  renderer.setBlend(true);
  renderer.setDepthMask(false);
  renderer.drawMesh(SHADOW, mat4Model(machine.pos[0], machine.groundY + 0.12, machine.pos[2]), { shader: renderer.unlit });
  renderer.setDepthMask(true);
  renderer.setBlend(false);

  if (machine.hullYaw !== undefined) {
    // ---------------- EXCAVATOR ----------------
    drawTracks(renderer, machine, 1.10, 1.06, [-1.20, 0, 1.20]);
    const frame = hullPoint(machine, 0, 0.91, 0);
    renderer.drawMesh(m.trackFrame, mat4Model(frame[0], frame[1], frame[2], machine.yaw, machine.pitch, machine.roll));

    const yawAll = machine.yaw + machine.hullYaw;
    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], yawAll, machine.pitch * 0.7, machine.roll * 0.7);
    renderer.drawMesh(m.body, bodyMat);
    drawHullPart(renderer, machine, m.engineCover, [0, 2.10, 0.65]);

    // Engine vents and an exhaust stack give the rear deck a readable silhouette.
    for (const x of [-0.50, -0.28, -0.06]) drawHullPart(renderer, machine, m.vent, [x, 2.34, 0.66]);
    const exhaust = hullPoint(machine, 0.79, 2.34, 0.83);
    renderer.drawMesh(m.exhaust, mat4Model(exhaust[0], exhaust[1], exhaust[2], yawAll, machine.pitch * 0.7, machine.roll * 0.7));

    drawCab(renderer, machine, [-1.0, 2.18, -0.78], [1.12, 1.15, 1.16], [-1.0, 2.86, -0.78]);
    for (const sx of [-1, 1]) {
      drawHullPart(renderer, machine, m.headlight, [sx * 0.82, 1.54, -1.28]);
    }

    // Tapered boom/stick, chrome piston rods, and exposed hinge pins.
    const parts = machine.partMatrices();
    renderer.drawMesh(m.boom, parts.boom);
    renderer.drawMesh(m.stick, parts.stick);
    const pivot = machine.boomPivotLocal;
    const boomTip = machine.localBoomTip();
    const stickTip = machine.localStickTip();
    const boomAnchor = [0.34, 1.32, 0.18];
    const boomMount = offsetX(lerpPoint(pivot, boomTip, 0.76), 0.10);
    drawHydraulic(renderer, machine, boomAnchor, boomMount, 0.34);
    const stickAnchor = lerpPoint(pivot, boomTip, 0.68);
    const stickMount = lerpPoint(boomTip, stickTip, 0.82);
    drawHydraulic(renderer, machine, stickAnchor, stickMount, 0.36);

    renderer.drawMesh(m.bucket, parts.bucket);
    for (const x of [-0.56, -0.28, 0, 0.28, 0.56]) {
      renderer.drawMesh(m.bucketTooth, mat4Mul(parts.bucket, mat4Translate(x, -0.53, -0.48)));
    }
    drawXJoint(renderer, machine, pivot);
    drawXJoint(renderer, machine, boomTip);
    drawXJoint(renderer, machine, stickTip);
  } else {
    // ---------------- BULLDOZER ----------------
    drawTracks(renderer, machine, 1.35, 1.10, [-1.35, 0, 1.35]);
    const frame = hullPoint(machine, 0, 0.94, 0);
    renderer.drawMesh(m.trackFrame, mat4Model(frame[0], frame[1], frame[2], machine.yaw, machine.pitch, machine.roll));

    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], machine.yaw, machine.pitch * 0.7, machine.roll * 0.7);
    renderer.drawMesh(m.body, bodyMat);
    drawHullPart(renderer, machine, m.hood, [0, 0.98, -1.48]);
    for (const x of [-0.48, -0.24, 0, 0.24, 0.48]) drawHullPart(renderer, machine, m.vent, [x, 1.34, -1.47]);
    const exhaust = hullPoint(machine, 0.77, 1.55, -0.88);
    renderer.drawMesh(m.exhaust, mat4Model(exhaust[0], exhaust[1], exhaust[2], machine.yaw, machine.pitch * 0.7, machine.roll * 0.7));

    drawCab(renderer, machine, [0, 2.38, 0.42], [1.32, 1.30, 1.24], [0, 3.13, 0.42]);
    for (const sx of [-1, 1]) drawHullPart(renderer, machine, m.headlight, [sx * 0.78, 1.20, -2.22]);

    const parts = machine.partMatrices();
    renderer.drawMesh(m.blade, parts.blade);
    const armL = hullPoint(machine, -1.83, 1.0, -2.20);
    const armR = hullPoint(machine, 1.83, 1.0, -2.20);
    renderer.drawMesh(m.armL, mat4Model(armL[0], armL[1], armL[2], machine.yaw, machine.pitch * 0.7, machine.roll * 0.7));
    renderer.drawMesh(m.armR, mat4Model(armR[0], armR[1], armR[2], machine.yaw, machine.pitch * 0.7, machine.roll * 0.7));

    // Blade lift cylinders move with the cutting edge instead of appearing as loose boxes.
    const bladeY = machine.bladeHeight;
    for (const side of [-1, 1]) {
      const a = hullPoint(machine, side * 0.92, 1.05, -1.10);
      const b = hullPoint(machine, side * 2.45, 0.58 + bladeY, -2.72);
      const mid = lerpPoint(a, b, 0.56);
      drawCylinderBetween(renderer, m.hydraulic, a, mid);
      drawCylinderBetween(renderer, m.piston, mid, b);
    }
  }
}
