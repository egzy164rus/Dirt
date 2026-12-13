// ============================================================
// factory.js — builds the machine meshes. Draw routine uses
// fresh FK matrices each frame — machine visuals always track
// physics state.
// ============================================================

import { Excavator } from './excavator.js';
import { Bulldozer } from './bulldozer.js';
import { boxMesh, cylinderMesh, coneMesh, planeMesh } from '../core/renderer/mesh.js';
import { mat4Model } from '../engine/math.js';

const YEL = [0.91, 0.69, 0.16, 1];
const YEL_DARK = [0.74, 0.53, 0.12, 1];
const DARK = [0.13, 0.13, 0.14, 1];
const GRAY = [0.24, 0.23, 0.22, 1];
const GLASS = [0.16, 0.24, 0.32, 1];

export function createExcavator(x, z, yaw) {
  const machine = new Excavator(x, z, yaw);
  machine.bodyOffsetY = 1.55;
  machine.meshes = {
    trackL: boxMesh(1.05, 0.9, 3.7, DARK),
    trackR: boxMesh(1.05, 0.9, 3.7, DARK),
    trackFrame: boxMesh(2.35, 0.3, 3.0, GRAY),
    body: boxMesh(2.55, 1.15, 2.55, YEL),
    cab: boxMesh(1.2, 1.35, 1.3, YEL),
    window: boxMesh(1.05, 0.65, 0.2, GLASS),
    roof: boxMesh(1.35, 0.12, 1.4, YEL_DARK),
    boom: boxMesh(0.78, 0.78, 3.6, YEL),
    stick: boxMesh(0.62, 0.62, 2.85, YEL_DARK),
    bucket: boxMesh(1.5, 1.05, 1.05, [0.42, 0.33, 0.12, 1]),
  };
  return machine;
}

export function createBulldozer(x, z, yaw) {
  const machine = new Bulldozer(x, z, yaw);
  machine.bodyOffsetY = 1.35;
  machine.meshes = {
    trackL: boxMesh(1.1, 1.0, 4.1, DARK),
    trackR: boxMesh(1.1, 1.0, 4.1, DARK),
    body: boxMesh(2.55, 1.4, 2.55, YEL),
    hood: boxMesh(1.9, 0.7, 1.4, YEL_DARK),
    cab: boxMesh(1.4, 1.4, 1.35, YEL),
    window: boxMesh(1.25, 0.7, 0.15, GLASS),
    roof: boxMesh(1.5, 0.12, 1.4, YEL_DARK),
    blade: boxMesh(7.6, 2.05, 0.35, [0.86, 0.62, 0.16, 1]),
    armL: boxMesh(0.38, 0.5, 2.3, GRAY),
    armR: boxMesh(0.38, 0.5, 2.3, GRAY),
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

function worldBase(machine, lx, ly, lz, yaw) {
  // world position of a cab-local point.
  const w = hullPoint(machine, lx, ly, lz);
  return [w[0], w[1], w[2]];
}

export function drawMachine(renderer, machine) {
  const m = machine.meshes;
  const yawAll = machine.yaw + (machine.hullYaw ?? 0);
  const pitchAll = machine.pitch * 0.7;
  const rollAll = machine.roll * 0.7;
  const baseY = machine.groundY + 0.05;

  // blob shadow
  const shadow = planeMesh(4.6, 4.6, [0, 0, 0, 0.35]);
  renderer.setBlend(true);
  renderer.setDepthMask(false);
  renderer.drawMesh(shadow, mat4Model(machine.pos[0], machine.groundY + 0.15, machine.pos[2], machine.yaw, 0, 0), { shader: renderer.unlit });
  renderer.setDepthMask(true);
  renderer.setBlend(false);

  if (machine.hullYaw !== undefined) {
    // ---------------- EXCAVATOR ----------------
    // tracks
    const pL = hullPoint(machine, -1.1, 0.5, 0);
    const pR = hullPoint(machine, 1.1, 0.5, 0);
    renderer.drawMesh(m.trackL, mat4Model(pL[0], pL[1], pL[2], machine.yaw, machine.pitch, machine.roll));
    renderer.drawMesh(m.trackR, mat4Model(pR[0], pR[1], pR[2], machine.yaw, machine.pitch, machine.roll));
    renderer.drawMesh(m.trackFrame, mat4Model(machine.pos[0], machine.groundY + 0.95, machine.pos[2], machine.yaw, machine.pitch, machine.roll));

    // upper body at mid-height (absolute)
    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], yawAll, pitchAll, rollAll);
    renderer.drawMesh(m.body, bodyMat);

    // cab + window + roof (cab-local points)
    const cabW = hullPoint(machine, -1.0, 2.2, -0.75);
    renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], yawAll, pitchAll, rollAll));
    const winW = hullPoint(machine, -1.0, 2.35, -1.28);
    renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], yawAll, pitchAll, rollAll));
    const roofW = hullPoint(machine, -1.0, 2.92, -0.78);
    renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], yawAll, pitchAll, rollAll));

    // arm FK
    const parts = machine.partMatrices();
    renderer.drawMesh(m.boom, parts.boom);
    renderer.drawMesh(m.stick, parts.stick);
    renderer.drawMesh(m.bucket, parts.bucket);
  } else {
    // ---------------- BULLDOZER ----------------
    const sideL = hullPoint(machine, -1.35, 0.55, 0);
    const sideR = hullPoint(machine, 1.35, 0.55, 0);
    renderer.drawMesh(m.trackL, mat4Model(sideL[0], sideL[1], sideL[2], machine.yaw, machine.pitch, machine.roll));
    renderer.drawMesh(m.trackR, mat4Model(sideR[0], sideR[1], sideR[2], machine.yaw, machine.pitch, machine.roll));

    // body absolute
    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], machine.yaw, pitchAll, rollAll);
    renderer.drawMesh(m.body, bodyMat);

    const hoodW = hullPoint(machine, 0, 0.9, -1.55);
    renderer.drawMesh(m.hood, mat4Model(hoodW[0], hoodW[1], hoodW[2], machine.yaw, pitchAll, rollAll));

    const cabW = hullPoint(machine, 0, 2.45, 0.45);
    renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], machine.yaw, pitchAll, rollAll));
    const winW = hullPoint(machine, 0, 2.65, -0.12);
    renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], machine.yaw, pitchAll, rollAll));
    const roofW = hullPoint(machine, 0, 3.25, 0.45);
    renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], machine.yaw, pitchAll, rollAll));

    const parts = machine.partMatrices();
    renderer.drawMesh(m.blade, parts.blade);

    const armL = hullPoint(machine, -2.3, 0.95, -2.4);
    const armR = hullPoint(machine, 2.3, 0.95, -2.4);
    renderer.drawMesh(m.armL, mat4Model(armL[0], armL[1], armL[2], machine.yaw, 0, 0));
    renderer.drawMesh(m.armR, mat4Model(armR[0], armR[1], armR[2], machine.yaw, 0, 0));
  }
}
