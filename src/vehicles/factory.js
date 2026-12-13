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

function worldBase(machine, lx, ly, lz, yaw) {
  // world position of a cab-local point.
  const w = hullPoint(machine, lx, ly, lz);
  return [w[0], w[1], w[2]];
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
    if (!firstPerson) {
      const cabW = hullPoint(machine, -1.0, 2.2, -0.75);
      renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], yawAll, pitchAll, rollAll));
      const winW = hullPoint(machine, -1.0, 2.35, -1.28);
      renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], yawAll, pitchAll, rollAll));
      const roofW = hullPoint(machine, -1.0, 2.92, -0.78);
      renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], yawAll, pitchAll, rollAll));
    }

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

    const armL = hullPoint(machine, -2.3, 0.95, -2.4);
    const armR = hullPoint(machine, 2.3, 0.95, -2.4);
    renderer.drawMesh(m.armL, mat4Model(armL[0], armL[1], armL[2], machine.yaw, 0, 0));
    renderer.drawMesh(m.armR, mat4Model(armR[0], armR[1], armR[2], machine.yaw, 0, 0));
  }
}
