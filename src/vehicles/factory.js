import { Excavator } from './excavator.js';
import { Bulldozer } from './bulldozer.js';
import {
  boxMesh, cylinderMesh, coneMesh, planeMesh,
  mergeMeshes, transformMesh, axCylinderMesh, chamferBoxMesh,
} from '../core/renderer/mesh.js';
import { mat4Model } from '../engine/math.js';

const YEL = [0.94, 0.72, 0.16, 1];
const YEL_L = [1.0, 0.85, 0.42, 1];
const YEL_D = [0.74, 0.53, 0.11, 1];
const TRACK = [0.16, 0.15, 0.14, 1];
const TRACK_D = [0.10, 0.095, 0.09, 1];
const GRAY = [0.32, 0.30, 0.27, 1];
const STEEL = [0.55, 0.53, 0.49, 1];
const GLASS = [0.24, 0.40, 0.50, 1];
const CABIN = [0.13, 0.15, 0.17, 1];
const BLACK = [0.07, 0.07, 0.075, 1];
const ORANGE = [1.0, 0.44, 0.13, 1];

// ---- shared building blocks -------------------------------------------

// Crawler track: housing + tread ridges + road wheels + sprockets.
function trackUnit(len, width, height, wheelR) {
  const parts = [];
  // main housing
  parts.push(boxMesh(width, height * 0.86, len, TRACK));
  // tread ridges along the bottom and top
  const ridges = 7;
  for (let i = 0; i < ridges; i++) {
    const z = -len / 2 + (len / (ridges - 1)) * i;
    const r = boxMesh(width * 1.03, height * 0.10, len / (ridges * 1.7), TRACK_D);
    parts.push(transformMesh(r, { ty: -height * 0.43, tz: z }));
    if (i % 2 === 0) parts.push(transformMesh(r, { ty: height * 0.43, tz: z }));
  }
  // road wheels (outer face) + inner face
  for (const side of [-1, 1]) {
    const wheels = 4;
    for (let i = 0; i < wheels; i++) {
      const z = -len * 0.32 + (len * 0.64 / (wheels - 1)) * i;
      const w = axCylinderMesh(wheelR, width * 0.16, 'x', 10, GRAY);
      parts.push(transformMesh(w, { tx: side * (width * 0.5), ty: -height * 0.16, tz: z }));
      const hub = axCylinderMesh(wheelR * 0.42, width * 0.2, 'x', 8, STEEL);
      parts.push(transformMesh(hub, { tx: side * (width * 0.52), ty: -height * 0.16, tz: z }));
    }
    // drive sprocket + idler at the ends
    for (const end of [-1, 1]) {
      const sp = axCylinderMesh(wheelR * 0.78, width * 0.18, 'x', 10, TRACK_D);
      parts.push(transformMesh(sp, { tx: side * (width * 0.5), ty: height * 0.12, tz: end * len * 0.40 }));
    }
  }
  // top frame rail
  parts.push(transformMesh(boxMesh(width * 0.8, height * 0.12, len * 0.9, GRAY), { ty: height * 0.46 }));
  return mergeMeshes(parts);
}

// Glass cabin: dark frame, glass panes on 4 sides, roof cap.
function cabin(w, h, d, opts = {}) {
  const parts = [];
  parts.push(boxMesh(w, h, d, CABIN));
  const gh = h * (opts.glassH ?? 0.62);
  const gy = h * (opts.glassY ?? 0.06);
  // front (+Z) and back (-Z)
  parts.push(transformMesh(boxMesh(w * 0.82, gh, 0.04, GLASS), { ty: gy, tz: d * 0.5 }));
  parts.push(transformMesh(boxMesh(w * 0.82, gh, 0.04, GLASS), { ty: gy, tz: -d * 0.5 }));
  // sides
  for (const side of [-1, 1]) {
    parts.push(transformMesh(boxMesh(0.04, gh, d * 0.82, GLASS), { tx: side * w * 0.5, ty: gy }));
  }
  // roof
  parts.push(transformMesh(chamferBoxMesh(w * 1.08, h * 0.11, d * 1.08, YEL_D, 0.28), { ty: h * 0.5 }));
  return mergeMeshes(parts);
}

// Diagonal black/yellow safety stripes across a flat panel.
function hazardStripes(w, h, y, z, count = 5) {
  const parts = [];
  const sw = w / count;
  for (let i = 0; i < count; i++) {
    const dark = i % 2 === 0;
    const bar = transformMesh(
      boxMesh(sw * 0.72, h, 0.05, dark ? BLACK : YEL_L),
      { rz: 0.5, tz: z },
    );
    parts.push(transformMesh(bar, { tx: -w / 2 + sw * (i + 0.5), ty: y }));
  }
  return mergeMeshes(parts);
}

// Skirt / AO band: darker box slightly smaller under a body panel.
function skirt(w, h, d, y, color, z = 0) {
  return transformMesh(mergeMeshes([
    boxMesh(w, h, d, color),
    transformMesh(boxMesh(w * 1.002, h * 0.35, d * 1.002, [0, 0, 0, 1]), { ty: -h * 0.5 + h * 0.18 }),
  ]), { ty: y, tz: z });
}

function beacon(x, y, z) {
  const base = transformMesh(axCylinderMesh(0.11, 0.1, 'y', 8, STEEL), { tx: x, ty: y, tz: z });
  const dome = transformMesh(axCylinderMesh(0.1, 0.16, 'y', 8, ORANGE), { tx: x, ty: y + 0.12, tz: z });
  return mergeMeshes([base, dome]);
}

export function createExcavator(x, z, yaw) {
  const machine = new Excavator(x, z, yaw);
  machine.bodyOffsetY = 1.55;

  const trackSide = trackUnit(3.7, 1.05, 0.92, 0.36);

  // upper house: main deck + counterweight + hood vent
  const house = mergeMeshes([
    chamferBoxMesh(2.55, 1.15, 2.55, YEL, 0.18, YEL_L),
    // bottom skirt (fakes ambient occlusion at the deck line)
    transformMesh(boxMesh(2.57, 0.16, 2.57, YEL_D), { ty: -0.56 }),
    // counterweight at the rear with hazard stripes
    transformMesh(chamferBoxMesh(2.46, 1.02, 0.66, YEL_D, 0.24), { tz: -1.32 }),
    hazardStripes(2.2, 0.16, -0.28, -1.66, 6),
    // deck highlight + vent hatch
    transformMesh(boxMesh(1.1, 0.05, 1.1, YEL_D), { ty: 0.6, tx: 0.5 }),
    // engine grille + exhaust stack
    transformMesh(boxMesh(0.9, 0.34, 0.05, BLACK), { ty: 0.12, tz: 1.3 }),
    transformMesh(axCylinderMesh(0.09, 0.42, 'y', 8, STEEL), { ty: 0.8, tx: 0.75, tz: 0.55 }),
    // side vent slats
    transformMesh(boxMesh(0.03, 0.5, 0.8, YEL_D), { ty: -0.05, tx: 1.281 }),
  ]);

  // boom: tapered main section + hydraulic ram + pins
  const boomGeom = mergeMeshes([
    boxMesh(0.72, 0.72, 3.5, YEL),
    transformMesh(boxMesh(0.5, 0.5, 3.4, YEL_D), { tx: 0.42, ty: -0.05 }),
    transformMesh(axCylinderMesh(0.16, 1.5, 'z', 10, STEEL), { ty: 0.42, tz: 0.55 }),
    transformMesh(axCylinderMesh(0.14, 0.3, 'x', 10, STEEL), { tz: 1.6 }),
  ]);

  const stickGeom = mergeMeshes([
    boxMesh(0.58, 0.58, 2.7, YEL_D),
    transformMesh(axCylinderMesh(0.15, 1.4, 'z', 10, STEEL), { ty: 0.34, tz: -0.2 }),
    transformMesh(axCylinderMesh(0.12, 0.3, 'x', 10, STEEL), { tz: 1.25 }),
  ]);

  // bucket: shell + cutting edge + 5 teeth
  const bucketParts = [
    boxMesh(1.45, 1.0, 1.0, [0.55, 0.42, 0.16, 1]),
    transformMesh(boxMesh(1.5, 0.12, 1.05, STEEL), { ty: -0.5 }),
    transformMesh(boxMesh(1.5, 0.5, 0.10, [0.42, 0.32, 0.12, 1]), { tz: 0.5 }),
  ];
  for (let i = 0; i < 5; i++) {
    const tx = -0.56 + (1.12 / 4) * i;
    bucketParts.push(transformMesh(coneMesh(0.1, 0.34, 6, STEEL), { tx, ty: -0.66, rx: Math.PI }));
  }

  machine.meshes = {
    trackL: trackSide,
    trackR: trackSide,
    trackFrame: mergeMeshes([
      boxMesh(2.3, 0.34, 3.0, GRAY),
      transformMesh(boxMesh(2.35, 0.16, 3.1, TRACK_D), { ty: 0.2 }),
      transformMesh(axCylinderMesh(0.42, 0.5, 'y', 12, GRAY), { ty: 0.34 }),
      beacon(-0.62, 0.72, -0.9),
    ]),
    body: house,
    cab: cabin(1.24, 1.4, 1.32),
    window: mergeMeshes([axCylinderMesh(0.06, 0.7, 'x', 6, STEEL)]), // wiper bar (subtle)
    roof: mergeMeshes([
      chamferBoxMesh(1.34, 0.12, 1.42, YEL_D, 0.3),
      beacon(0.3, 0.14, 0.4),
    ]),
    boom: boomGeom,
    stick: stickGeom,
    bucket: mergeMeshes(bucketParts),
  };
  return machine;
}

export function createBulldozer(x, z, yaw) {
  const machine = new Bulldozer(x, z, yaw);
  machine.bodyOffsetY = 1.35;

  const trackSide = trackUnit(4.1, 1.1, 1.0, 0.4);

  const bodyParts = [
    chamferBoxMesh(2.5, 1.2, 2.9, YEL, 0.18, YEL_L),
    transformMesh(boxMesh(2.52, 0.16, 2.92, YEL_D), { ty: -0.58 }),
    // hazard stripes on the rear counterweight
    hazardStripes(2.0, 0.15, 0.02, -1.78, 6),
    // engine hood up front
    transformMesh(chamferBoxMesh(1.95, 0.66, 1.5, YEL_D, 0.24, YEL), { ty: 0.9, tz: 1.05 }),
    // grille + exhaust
    transformMesh(boxMesh(1.3, 0.32, 0.06, BLACK), { ty: 0.92, tz: 1.82 }),
    transformMesh(axCylinderMesh(0.09, 0.5, 'y', 8, STEEL), { ty: 1.35, tz: 1.5, tx: 0.55 }),
    // fenders
    transformMesh(boxMesh(2.7, 0.1, 1.5, YEL_D), { ty: 0.6, tz: -0.4 }),
    // rear counterweight
    transformMesh(chamferBoxMesh(2.1, 0.8, 0.5, YEL_D, 0.25), { tz: -1.5, ty: 0.1 }),
  ];

  // blade: moldboard + ribs + cutting edge + side plates
  const bladeParts = [
    chamferBoxMesh(7.4, 2.0, 0.34, YEL, 0.12, YEL_L),
    // top rail highlight
    transformMesh(boxMesh(7.4, 0.12, 0.44, YEL_L), { ty: 0.96 }),
    // dark wear band above the cutting edge
    transformMesh(boxMesh(7.4, 0.3, 0.40, YEL_D), { ty: -0.62 }),
    transformMesh(boxMesh(7.4, 0.26, 0.42, STEEL), { ty: -0.92 }),
    transformMesh(boxMesh(7.5, 0.14, 0.5, TRACK_D), { ty: -1.06 }),
  ];
  for (const bx of [-2.4, 0, 2.4]) {
    bladeParts.push(transformMesh(boxMesh(0.16, 2.0, 0.5, YEL_D), { tx: bx, tz: -0.12 }));
  }
  for (const side of [-1, 1]) {
    bladeParts.push(transformMesh(boxMesh(0.16, 2.1, 0.62, YEL_D), { tx: side * 3.66 }));
  }
  bladeParts.push(beacon(-2.2, 1.1, 0));

  // push arms: a box arm plus a hydraulic ram
  const arm = mergeMeshes([
    boxMesh(0.34, 0.46, 2.3, GRAY),
    transformMesh(axCylinderMesh(0.13, 1.5, 'z', 10, STEEL), { ty: 0.34, tx: 0.3 }),
  ]);

  machine.meshes = {
    trackL: trackSide,
    trackR: trackSide,
    body: mergeMeshes(bodyParts),
    hood: mergeMeshes([boxMesh(0.02, 0.02, 0.02, YEL)]), // hood baked into body
    cab: cabin(1.42, 1.44, 1.4),
    window: mergeMeshes([axCylinderMesh(0.06, 0.72, 'x', 6, STEEL)]),
    roof: mergeMeshes([
      chamferBoxMesh(1.5, 0.12, 1.5, YEL_D, 0.3),
      beacon(0, 0.16, 0.35),
    ]),
    blade: mergeMeshes(bladeParts),
    armL: arm,
    armR: arm,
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
  const firstPerson = !!machine.cabHidden;
  const yawAll = machine.yaw + (machine.hullYaw ?? 0);
  const pitchAll = machine.pitch * 0.7;
  const rollAll = machine.roll * 0.7;
  const baseY = machine.groundY + 0.05;

  // blob shadow
  const shadowOuter = planeMesh(5.0, 5.4, [0, 0, 0, 0.13]);
  const shadowInner = planeMesh(3.5, 3.9, [0, 0, 0, 0.16]);
  renderer.setBlend(true);
  renderer.setDepthMask(false);
  const sm = mat4Model(machine.pos[0], machine.groundY + 0.14, machine.pos[2], machine.yaw, 0, 0);
  renderer.drawMesh(shadowOuter, sm, { shader: renderer.unlit });
  renderer.drawMesh(shadowInner, mat4Model(machine.pos[0], machine.groundY + 0.15, machine.pos[2], machine.yaw, 0, 0), { shader: renderer.unlit });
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

    // cab + window + roof (cab-local points)
    if (!firstPerson) {
      const cabW = hullPoint(machine, -1.0, 2.2, -0.75);
      renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], yawAll, pitchAll, rollAll));
      const winW = hullPoint(machine, -1.0, 2.35, -1.28);
      renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], yawAll, pitchAll, rollAll));
      const roofW = hullPoint(machine, -1.0, 2.92, -0.78);
      renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], yawAll, pitchAll, rollAll));
    }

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

    const hoodW = hullPoint(machine, 0, 0.9, -1.55);
    renderer.drawMesh(m.hood, mat4Model(hoodW[0], hoodW[1], hoodW[2], machine.yaw, pitchAll, rollAll));

    if (!firstPerson) {
      const cabW = hullPoint(machine, 0, 2.45, 0.45);
      renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], machine.yaw, pitchAll, rollAll));
      const winW = hullPoint(machine, 0, 2.65, -0.12);
      renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], machine.yaw, pitchAll, rollAll));
      const roofW = hullPoint(machine, 0, 3.25, 0.45);
      renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], machine.yaw, pitchAll, rollAll));
    }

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
