import { Excavator } from './excavator.js';
import { Bulldozer } from './bulldozer.js';
import {
  boxMesh, cylinderMesh, coneMesh, mergeMeshes, transformMesh,
  axCylinderMesh, chamferBoxMesh, frustumBoxMesh, sphereMesh, capsuleMesh, torusMesh, softDiscMesh,
} from '../core/renderer/mesh.js';
import { mat4Model } from '../engine/math.js';

const YEL = [0.80, 0.60, 0.12, 1];
const YEL_L = [0.95, 0.78, 0.26, 1];
const YEL_D = [0.52, 0.38, 0.09, 1];
const TRACK_C = [0.17, 0.16, 0.15, 1];
const TRACK_D = [0.10, 0.095, 0.09, 1];
const GRAY = [0.32, 0.30, 0.27, 1];
const GRAY_L = [0.48, 0.46, 0.42, 1];
const STEEL = [0.56, 0.54, 0.50, 1];
const CHROME = [0.78, 0.80, 0.82, 1];
const GLASS = [0.18, 0.35, 0.46, 0.92];
const CABIN = [0.14, 0.16, 0.18, 1];
const BLACK = [0.07, 0.07, 0.075, 1];
const ORANGE = [1.0, 0.44, 0.13, 1];
const ORANGE_L = [1.0, 0.62, 0.26, 1];

// ---- shared building blocks -------------------------------------------

// Crawler track — split into a static core (housing + skirts + treads)
// and separately-rolled wheels / sprockets.
function tireWheelMesh(radius, width) {
  const parts = [];
  // tire carcass — fat cylinder, dark rubber
  parts.push(transformMesh(axCylinderMesh(radius, width, 'x', 20, [0.09, 0.09, 0.095, 1])));
  // tread blocks around the outer band
  const blocks = 15;
  for (let i = 0; i < blocks; i++) {
    const a = (i / blocks) * Math.PI * 2;
    const tread = boxMesh(width * 0.92, 0.11, 0.2, [0.15, 0.145, 0.14, 1]);
    parts.push(transformMesh(tread, {
      ty: Math.sin(a) * (radius - 0.01),
      tz: Math.cos(a) * (radius - 0.01),
      rx: Math.PI / 2 - a,
    }));
  }
  // rim — chunky disc + hub + bolt ring
  const rimOuter = transformMesh(axCylinderMesh(radius * 0.52, width * 0.5, 'x', 14, [0.80, 0.58, 0.16, 1]));
  parts.push(rimOuter);
  parts.push(transformMesh(axCylinderMesh(radius * 0.22, width * 0.56, 'x', 10, [0.32, 0.30, 0.28, 1])));
  parts.push(transformMesh(axCylinderMesh(radius * 0.10, width * 0.7, 'x', 8, GRAY)));
  for (const side of [-1, 1]) {
    parts.push(transformMesh(axCylinderMesh(radius * 0.30, 0.06, 'x', 12, YEL), { tx: side * (width * 0.28) }));
  }
  return mergeMeshes(parts);
}

// ---- loader arm (front scoop, two arms + scoop) ----
function loaderArmMesh() {
  const parts = [];
  // long tapered arm — root at +Z-ish, tip extends toward -Z (front)
  const arm = frustumBoxMesh(0.24, 0.3, 0.18, 0.24, 2.5, YEL);
  parts.push(transformMesh(arm, { rx: -Math.PI / 2, ty: 0, tz: -1.15 }));
  // pivot gusset + pin
  parts.push(transformMesh(boxMesh(0.46, 0.44, 0.42, YEL_D), { tz: 0.2 }));
  parts.push(transformMesh(axCylinderMesh(0.13, 0.52, 'x', 10, STEEL), { tz: 0.2 }));
  // hydraulic ram on top of the arm
  parts.push(transformMesh(axCylinderMesh(0.09, 1.7, 'z', 8, STEEL), { ty: 0.36, tz: -1.35 }));
  parts.push(transformMesh(axCylinderMesh(0.05, 0.85, 'z', 8, CHROME), { ty: 0.36, tz: -2.0 }));
  return mergeMeshes(parts);
}

function loaderScoopMesh() {
  const parts = [];
  // curved back wall — two segments (lower + upper) for a scoop feel
  parts.push(transformMesh(chamferBoxMesh(2.6, 0.8, 0.12, YEL_D, 0.12, YEL), { rx: -0.32, ty: 0.26, tz: 0.4 }));
  parts.push(transformMesh(chamferBoxMesh(2.6, 0.5, 0.12, YEL_D, 0.1, YEL), { rx: -0.9, ty: 0.52, tz: 0.62 }));
  // floor plate
  parts.push(transformMesh(chamferBoxMesh(2.6, 0.12, 1.05, GRAY, 0.1, GRAY_L), { rx: 0.24, ty: -0.22, tz: -0.18 }));
  // side plates — taller + angled
  for (const side of [-1, 1]) {
    parts.push(transformMesh(frustumBoxMesh(0.22, 0.95, 0.2, 0.9, 1.0, YEL_D), { tx: side * 1.26, ty: -0.1, tz: 0.05, rx: 0.22 }));
  }
  // top lip highlight
  parts.push(transformMesh(boxMesh(2.64, 0.1, 0.14, YEL_L), { ty: 0.62, tz: 0.68, rx: -0.35 }));
  // cutting edge + rub rail
  parts.push(transformMesh(boxMesh(2.66, 0.14, 0.12, STEEL), { ty: -0.44, tz: -0.62 }));
  return mergeMeshes(parts);
}

function trackCoreMesh(len, width, height) {
  const parts = [];
  parts.push(chamferBoxMesh(width, height * 0.92, len, TRACK_C, 0.14));
  for (const side of [-1, 1]) {
    parts.push(transformMesh(chamferBoxMesh(0.18, height * 0.86, len * 0.92, GRAY, 0.4), { tx: side * (width * 0.5 + 0.04), ty: height * 0.04 }));
    parts.push(transformMesh(boxMesh(0.2, 0.1, len * 0.92, STEEL), { tx: side * (width * 0.5 + 0.05), ty: height * 0.47 }));
  }
  const ridges = 16;
  for (let i = 0; i < ridges; i++) {
    const z = -len / 2 + (len / (ridges - 1)) * i;
    const pad = chamferBoxMesh(width * 1.06, height * 0.14, len / (ridges * 1.5), TRACK_D, 0.42);
    parts.push(transformMesh(pad, { ty: -height * 0.46, tz: z }));
    if (i % 2 === 0) parts.push(transformMesh(pad, { ty: height * 0.46, tz: z }));
  }
  parts.push(transformMesh(chamferBoxMesh(width * 0.88, height * 0.11, len * 0.92, GRAY, 0.3), { ty: height * 0.5 }));
  return mergeMeshes(parts);
}

function wheelMesh(wheelR, width) {
  const w = axCylinderMesh(wheelR, width * 0.2, 'x', 16, GRAY);
  const ring = transformMesh(torusMesh(wheelR * 0.4, 0.05, 12, 6, CHROME), { rz: Math.PI / 2 });
  return mergeMeshes([w, ring]);
}

function sprocketMesh(wheelR, width) {
  const w = axCylinderMesh(wheelR, width * 0.24, 'x', 16, TRACK_D);
  const ring = transformMesh(torusMesh(wheelR * 0.55, 0.055, 12, 6, STEEL), { rz: Math.PI / 2 });
  return mergeMeshes([w, ring]);
}

// Build the wheels/sprockets list for one track + its core mesh.
// `y` = machine-local height of the track center.
function buildTrack(len, width, height, wheelR, trackX, trackY) {
  const core = trackCoreMesh(len, width, height);
  const wheel = wheelMesh(wheelR, width);
  const sprocket = sprocketMesh(wheelR * 0.88, width);
  const side = width * 0.5 + 0.03;
  const wheels = [];
  const wheelsCount = 5;
  for (let i = 0; i < wheelsCount; i++) {
    const z = -len * 0.34 + (len * 0.68 / (wheelsCount - 1)) * i;
    for (const s of [-1, 1]) {
      wheels.push({ mesh: wheel, lx: trackX + s * side, ly: trackY - height * 0.16, lz: z });
    }
  }
  for (const end of [-1, 1]) {
    for (const s of [-1, 1]) {
      wheels.push({ mesh: sprocket, lx: trackX + s * side, ly: trackY + height * 0.1, lz: end * len * 0.4 });
    }
  }
  return { core, wheels };
}

// Corner-pillar glass cab: sloped housing, glass panes, pillars, yellow belt.
function cabMesh(w, h, d, opts = {}) {
  const parts = [];
  // base belt (low dark frame) — cab is mostly glass
  parts.push(transformMesh(chamferBoxMesh(w * 0.96, 0.26, d * 0.96, CABIN, 0.32), { ty: -h * 0.42 }));
  // yellow belt at the base
  parts.push(transformMesh(chamferBoxMesh(w * 0.98, 0.16, d * 0.98, YEL, 0.3), { ty: -h * 0.34 }));
  // glass band — front + back + both sides (tall, mostly glass)
  const gh = h * 0.66;
  const gy = h * 0.06;
  parts.push(transformMesh(boxMesh(w * 0.8, gh, 0.06, GLASS), { ty: gy, tz: d * 0.5 - 0.03 }));
  parts.push(transformMesh(boxMesh(w * 0.72, gh * 0.6, 0.06, GLASS), { ty: gy - 0.06, tz: -d * 0.5 + 0.03 }));
  for (const side of [-1, 1]) {
    parts.push(transformMesh(boxMesh(0.06, gh, d * 0.78, GLASS), { tx: side * (w * 0.5 - 0.03), ty: gy }));
  }
  // corner pillars
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(transformMesh(boxMesh(0.15, h * 0.78, 0.15, BLACK), { tx: sx * (w * 0.5 - 0.08), ty: -h * 0.02, tz: sz * (d * 0.5 - 0.08) }));
  }
  // interior frame hint
  parts.push(transformMesh(boxMesh(0.5, 0.62, 0.5, BLACK), { ty: -h * 0.1, tz: 0 }));
  return mergeMeshes(parts);
}

// Canopy roof with beacon.
function roofMesh(w, d) {
  const parts = [];
  parts.push(chamferBoxMesh(w, 0.14, d, YEL_D, 0.3));
  parts.push(transformMesh(sphereMesh(0.09, 8, ORANGE_L), { ty: 0.12, tz: d * 0.28 }));
  return mergeMeshes(parts);
}

// Rear counterweight frustum + hazard stripes.
function beaconMesh(x = 0, y = 0, z = 0) {
  const base = transformMesh(axCylinderMesh(0.11, 0.1, 'y', 8, STEEL), { tx: x, ty: y, tz: z });
  const dome = transformMesh(sphereMesh(0.1, 8, ORANGE_L), { tx: x, ty: y + 0.13, tz: z });
  return mergeMeshes([base, dome]);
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

// ---- excavator ----------------------------------------------------------

function houseMesh() {
  const parts = [];
  // main deck (tapered slightly toward top)
  parts.push(frustumBoxMesh(1.3, 1.3, 1.14, 1.14, 1.15, YEL, YEL_L));
  // bottom skirt band
  parts.push(transformMesh(chamferBoxMesh(2.6, 0.22, 2.6, YEL_D, 0.32), { ty: -0.62 }));
  // counterweight at the rear (narrower at top)
  parts.push(transformMesh(frustumBoxMesh(1.24, 0.36, 1.16, 0.3, 1.0, YEL_D, YEL), { ty: 0.05, tz: 1.42 }));
  parts.push(hazardStripes(2.0, 0.16, 0.42, 1.78, 6));
  // deck plate highlight + vent slats on top
  parts.push(transformMesh(boxMesh(1.05, 0.05, 1.05, YEL_L), { ty: 0.6, tx: 0.5 }));
  for (let i = 0; i < 3; i++) {
    parts.push(transformMesh(boxMesh(0.9, 0.05, 0.12, [0.45, 0.34, 0.08, 1]), { ty: 0.63, tx: 0.5, tz: -0.28 + i * 0.3 }));
  }
  // engine grille at the rear-left side (away from boom)
  parts.push(transformMesh(boxMesh(0.78, 0.4, 0.06, BLACK), { ty: 0.12, tx: -0.62, tz: 1.34 }));
  for (let i = 0; i < 4; i++) {
    parts.push(transformMesh(boxMesh(0.68, 0.05, 0.03, STEEL), { ty: 0.02 + i * 0.1, tx: -0.62, tz: 1.37 }));
  }
  // accent stripe on the deck front
  parts.push(transformMesh(boxMesh(1.28, 0.1, 0.06, [0.16, 0.35, 0.55, 1]), { ty: 0.5, tz: 1.28 }));
  // exhaust muffler + capsule stack (left side, away from boom)
  parts.push(transformMesh(boxMesh(0.2, 0.3, 0.2, BLACK), { ty: 0.7, tx: -0.82, tz: 0.42 }));
  parts.push(transformMesh(capsuleMesh(0.11, 0.42, 8, STEEL), { ty: 0.98, tx: -0.82, tz: 0.42 }));
  // side vent slats
  parts.push(transformMesh(boxMesh(0.03, 0.44, 0.9, YEL_D), { ty: -0.05, tx: 1.28 }));
  return mergeMeshes(parts);
}

function boomMesh() {
  const parts = [];
  // main tapered spine (wide at root, narrow at tip; tip = -Z)
  const main = frustumBoxMesh(0.42, 0.44, 0.24, 0.3, 3.5, YEL, YEL_L);
  parts.push(transformMesh(main, { rx: -Math.PI / 2 }));
  // raised top rail
  parts.push(transformMesh(frustumBoxMesh(0.15, 0.15, 0.1, 0.14, 3.2, YEL_D), { rx: -Math.PI / 2, ty: 0.42 }));
  // hydraulic ram on top (dark steel + chrome rod) + outer tube
  parts.push(transformMesh(capsuleMesh(0.07, 1.9, 8, STEEL), { rx: -Math.PI / 2, ty: 0.58, tz: -0.62 }));
  parts.push(transformMesh(capsuleMesh(0.05, 1.0, 6, CHROME), { rx: -Math.PI / 2, ty: 0.58, tz: -1.0 }));
  parts.push(transformMesh(axCylinderMesh(0.13, 0.6, 'z', 10, GRAY), { ty: 0.58, tz: 1.18 }));
  // hinge pins (root + tip)
  parts.push(transformMesh(axCylinderMesh(0.15, 1.0, 'x', 10, STEEL), { tz: 1.62 }));
  parts.push(transformMesh(axCylinderMesh(0.14, 0.9, 'x', 10, STEEL), { tz: -1.58 }));
  return mergeMeshes(parts);
}

function stickMesh() {
  const parts = [];
  // frustum tapering toward the tip
  parts.push(transformMesh(frustumBoxMesh(0.3, 0.3, 0.17, 0.22, 2.7, YEL), { rx: -Math.PI / 2 }));
  // ram tube along the back face
  parts.push(transformMesh(axCylinderMesh(0.13, 1.3, 'z', 10, CHROME), { ty: 0.36, tz: 0.15 }));
  // hinge pins
  parts.push(transformMesh(axCylinderMesh(0.13, 0.7, 'x', 10, STEEL), { tz: 1.3 }));
  parts.push(transformMesh(axCylinderMesh(0.12, 0.7, 'x', 10, STEEL), { tz: -1.3 }));
  return mergeMeshes(parts);
}

function bucketMesh() {
  const parts = [];
  const SHELL = [0.74, 0.55, 0.12, 1];
  const SHELL_D = [0.56, 0.41, 0.10, 1];
  const cy = -0.02, cz = -0.02, r = 0.5;
  // curved scoop back — arc of 7 thin segments from the lip (front-bottom) up to the hook (back-top)
  const th0 = 0, th1 = 2.4;
  const segs = 7;
  const onArc = (th) => [cy + Math.sin(th) * r, cz - Math.cos(th) * r];
  for (let i = 0; i < segs; i++) {
    const a0 = th0 + (th1 - th0) * (i / segs);
    const a1 = th0 + (th1 - th0) * ((i + 1) / segs);
    const [py0, pz0] = onArc(a0);
    const [py1, pz1] = onArc(a1);
    const dy = py1 - py0, dz = pz1 - pz0;
    const len = Math.hypot(dy, dz);
    const segMesh = boxMesh(1.42, 0.1, len + 0.06, i % 2 ? SHELL : SHELL_D);
    parts.push(transformMesh(segMesh, { ty: (py0 + py1) / 2, tz: (pz0 + pz1) / 2, rx: Math.atan2(dy, dz) }));
  }
  // hook plate (top of the back — where the stick attaches)
  parts.push(transformMesh(boxMesh(0.72, 0.34, 0.14, SHELL_D), { ty: 0.38, tz: 0.4 }));
  // side cheek plates — angled, cup-shaped
  for (const side of [-1, 1]) {
    parts.push(transformMesh(boxMesh(0.09, 0.8, 1.06, SHELL_D), { tx: side * 0.76, ty: 0.02, tz: 0.16, rx: -0.18 }));
  }
  // cutting edge at the lip
  parts.push(transformMesh(boxMesh(1.5, 0.1, 0.16, STEEL), { ty: -0.52, tz: -0.47, rx: 0.3 }));
  // teeth
  for (let i = 0; i < 5; i++) {
    const tx = -0.58 + (1.16 / 4) * i;
    parts.push(transformMesh(coneMesh(0.1, 0.36, 6, STEEL), { tx, ty: -0.6, tz: -0.46, rx: Math.PI + 0.3 }));
  }
  // back rib
  parts.push(transformMesh(boxMesh(1.28, 0.1, 0.1, SHELL_D), { ty: -0.3, tz: 0.28, rx: 0.35 }));
  return mergeMeshes(parts);
}

function trackFrameMesh() {
  const parts = [];
  parts.push(chamferBoxMesh(2.3, 0.36, 3.0, GRAY, 0.34));
  parts.push(transformMesh(chamferBoxMesh(2.44, 0.2, 3.12, TRACK_D, 0.42), { ty: 0.18 }));
  // rounded swivel dome
  parts.push(transformMesh(sphereMesh(0.46, 12, GRAY, 0.72), { ty: 0.34 }));
  parts.push(beaconMesh(-0.62, 0.72, -0.9));
  return mergeMeshes(parts);
}

function windowMesh() {
  return mergeMeshes([transformMesh(capsuleMesh(0.045, 0.72, 6, STEEL), { rz: Math.PI / 2 })]);
}

export function createExcavator(x, z, yaw) {
  const machine = new Excavator(x, z, yaw);
  machine.bodyOffsetY = 1.55;

  // big tractor wheels — two axles (front = -Z, rear = +Z)
  const tire = tireWheelMesh(0.78, 0.58);
  const frontZ = -1.8, rearZ = 1.72, wx = 1.42;
  const wheels = [];
  for (const wz of [frontZ, rearZ]) {
    for (const side of [-1, 1]) {
      wheels.push({ mesh: tire, lx: side * wx, ly: 0.78, lz: wz });
    }
  }

  machine.meshes = {
    wheels,
    undercarriage: trackFrameMesh(),
    loaderArm: loaderArmMesh(),
    loaderScoop: loaderScoopMesh(),
    body: houseMesh(),
    cab: cabMesh(1.36, 1.55, 1.42),
    window: windowMesh(),
    roof: roofMesh(1.5, 1.58),
    boom: transformMesh(boomMesh(), { ry: Math.PI }),
    stick: transformMesh(stickMesh(), { ry: Math.PI }),
    bucket: transformMesh(bucketMesh(), { ry: Math.PI }),
  };
  return machine;
}

// ---- bulldozer ----------------------------------------------------------

function bullBodyMesh() {
  const parts = [];
  // main body (tapered slightly toward top)
  parts.push(frustumBoxMesh(1.28, 1.45, 1.18, 1.34, 1.2, YEL, YEL_L));
  // skirt band
  parts.push(transformMesh(chamferBoxMesh(2.56, 0.2, 2.92, YEL_D, 0.32), { ty: -0.64 }));
  // fenders over the tracks
  for (const side of [-1, 1]) {
    parts.push(transformMesh(chamferBoxMesh(0.52, 0.14, 2.9, YEL_D, 0.36), { ty: 0.6, tx: side * 1.12 }));
  }
  // counterweight (rear, narrower at top)
  parts.push(transformMesh(frustumBoxMesh(1.05, 0.26, 0.98, 0.24, 0.85, YEL_D, YEL), { ty: 0.18, tz: 1.5 }));
  parts.push(hazardStripes(1.9, 0.13, 0.36, 1.76, 6));
  // grille at the rear
  parts.push(transformMesh(boxMesh(1.4, 0.34, 0.06, BLACK), { ty: 0.1, tz: 1.74 }));
  // rear bumper
  parts.push(transformMesh(boxMesh(2.2, 0.18, 0.12, BLACK), { ty: -0.52, tz: 1.78 }));
  return mergeMeshes(parts);
}

function hoodMesh() {
  const parts = [];
  // sloped nose (narrows toward front = -Z)
  parts.push(transformMesh(frustumBoxMesh(0.62, 0.5, 0.5, 0.36, 1.0, YEL_D, YEL), { rx: -Math.PI / 2, ty: 0.1 }));
  // grille slats
  for (let i = 0; i < 5; i++) {
    parts.push(transformMesh(boxMesh(0.1, 0.34, 0.05, BLACK), { tx: -0.36 + i * 0.18, ty: 0.06, tz: -0.44 }));
  }
  // exhaust stack + rain cap
  parts.push(transformMesh(axCylinderMesh(0.08, 0.55, 'y', 8, STEEL), { tx: 0.38, ty: 0.55 }));
  parts.push(transformMesh(sphereMesh(0.1, 8, BLACK), { tx: 0.38, ty: 0.86 }));
  return mergeMeshes(parts);
}

function bladeMesh() {
  const parts = [];
  // curved moldboard — 3 segments forming a scoop
  parts.push(transformMesh(chamferBoxMesh(7.4, 0.78, 0.3, TRACK_C, 0.1, GRAY), { ty: -0.62, tz: 0.04, rx: -0.18 }));
  parts.push(transformMesh(chamferBoxMesh(7.4, 0.86, 0.32, TRACK_C, 0.1, GRAY), { ty: 0.12, rx: 0.05 }));
  parts.push(transformMesh(chamferBoxMesh(7.4, 0.82, 0.3, TRACK_C, 0.1, GRAY), { ty: 0.78, tz: 0.13, rx: 0.42 }));
  // top rail (bright steel edge)
  parts.push(transformMesh(chamferBoxMesh(7.5, 0.16, 0.46, STEEL, 0.3), { ty: 1.1, tz: 0.14, rx: 0.35 }));
  // 3 vertical ribs (dark)
  for (const bx of [-2.45, 0, 2.45]) {
    parts.push(transformMesh(chamferBoxMesh(0.24, 2.0, 0.5, GRAY, 0.3), { tx: bx, tz: -0.1 }));
  }
  // yellow tab at the top center (brand accent)
  parts.push(transformMesh(boxMesh(1.15, 0.5, 0.12, YEL), { ty: 0.5, tz: 0.15 }));
  // side guards
  for (const side of [-1, 1]) {
    parts.push(transformMesh(frustumBoxMesh(0.14, 0.6, 0.1, 0.46, 1.85, TRACK_C), { tx: side * 3.66, tz: -0.1 }));
  }
  // hazard stripes on the +Z face (visible from the machine)
  parts.push(hazardStripes(2.0, 0.13, -0.2, 0.18, 6));
  // cutting edge + rub rail
  parts.push(transformMesh(boxMesh(7.5, 0.28, 0.46, STEEL), { ty: -0.96, tz: -0.02 }));
  parts.push(transformMesh(boxMesh(7.55, 0.12, 0.22, BLACK), { ty: -1.12, tz: 0.1 }));
  // beacon
  parts.push(transformMesh(sphereMesh(0.11, 8, ORANGE_L), { ty: 1.12, tz: 0.1 }));
  return mergeMeshes(parts);
}

function armMesh() {
  const parts = [];
  // tapered arm (tip = -Z toward blade)
  parts.push(transformMesh(frustumBoxMesh(0.2, 0.38, 0.15, 0.3, 2.3, GRAY), { rx: -Math.PI / 2 }));
  // hydraulic ram on top
  parts.push(transformMesh(capsuleMesh(0.11, 1.5, 8, CHROME), { rx: -Math.PI / 2, ty: 0.42, tz: -0.35 }));
  // mount gusset
  parts.push(transformMesh(boxMesh(0.34, 0.3, 0.5, GRAY), { tz: 0.95 }));
  return mergeMeshes(parts);
}

export function createBulldozer(x, z, yaw) {
  const machine = new Bulldozer(x, z, yaw);
  machine.bodyOffsetY = 1.35;

  const trackL = buildTrack(4.1, 1.1, 1.0, 0.47, -1.35, 0.55);
  const trackR = buildTrack(4.1, 1.1, 1.0, 0.47, 1.35, 0.55);

  machine.meshes = {
    trackL: trackL.core,
    trackR: trackR.core,
    trackWheels: [...trackL.wheels, ...trackR.wheels],
    body: bullBodyMesh(),
    hood: hoodMesh(),
    cab: cabMesh(1.62, 1.72, 1.52),
    window: windowMesh(),
    roof: roofMesh(1.78, 1.74),
    blade: bladeMesh(),
    armL: armMesh(),
    armR: armMesh(),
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

// Static (chassis-space) point — tracks are rigid with the machine, never with the upper body.
function basePoint(machine, lx, ly, lz) {
  return machine.localToWorld([lx, ly, lz], 0);
}

function worldBase(machine, lx, ly, lz, yaw) {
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

  // blob shadow — soft radial discs
  const shadowOuter = softDiscMesh(3.2, 3.2, [0, 0, 0, 0.32], 1, 0.8, 6);
  const shadowInner = softDiscMesh(2.2, 2.2, [0, 0, 0, 0.42], 1, 0.8, 6);
  renderer.setBlend(true);
  renderer.setDepthMask(false);
  const sm = mat4Model(machine.pos[0], machine.groundY + 0.13, machine.pos[2], machine.yaw, 0, 0);
  renderer.drawMesh(shadowOuter, sm, { shader: renderer.unlit });
  renderer.drawMesh(shadowInner, mat4Model(machine.pos[0], machine.groundY + 0.14, machine.pos[2], machine.yaw, 0, 0), { shader: renderer.unlit });
  renderer.setDepthMask(true);
  renderer.setBlend(false);

  if (machine.hullYaw !== undefined) {
    // ---------------- EXCAVATOR (wheel / backhoe loader) ----------------
    // undercarriage chassis skid
    renderer.drawMesh(m.undercarriage, mat4Model(machine.pos[0], machine.groundY + 0.55, machine.pos[2], machine.yaw, machine.pitch, machine.roll));
    // four tractor wheels — rolling (forward/backward only)
    for (const w of m.wheels) {
      const wp = basePoint(machine, w.lx, w.ly, w.lz);
      renderer.drawMesh(w.mesh, mat4Model(wp[0], wp[1], wp[2], machine.yaw, machine.pitch + machine.trackRoll, machine.roll));
    }
    // front loader arms + scoop (chassis-fixed, no hull rotation)
    const armL = basePoint(machine, -1.18, 1.02, -0.85);
    const armR = basePoint(machine, 1.18, 1.02, -0.85);
    renderer.drawMesh(m.loaderArm, mat4Model(armL[0], armL[1], armL[2], machine.yaw, machine.pitch, machine.roll));
    renderer.drawMesh(m.loaderArm, mat4Model(armR[0], armR[1], armR[2], machine.yaw, machine.pitch, machine.roll));
    const scoopW = basePoint(machine, 0, 0.42, -3.12);
    renderer.drawMesh(m.loaderScoop, mat4Model(scoopW[0], scoopW[1], scoopW[2], machine.yaw, machine.pitch, machine.roll));

    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], yawAll, pitchAll, rollAll);
    renderer.drawMesh(m.body, bodyMat);

    if (!firstPerson) {
      const cabW = hullPoint(machine, -0.98, 2.2, -0.05);
      renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], yawAll, pitchAll, rollAll));
      const winW = hullPoint(machine, -0.98, 2.42, -0.68);
      renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], yawAll, pitchAll, rollAll));
      const roofW = hullPoint(machine, -0.98, 2.92, -0.08);
      renderer.drawMesh(m.roof, mat4Model(roofW[0], roofW[1], roofW[2], yawAll, pitchAll, rollAll));
    }

    const parts = machine.partMatrices();
    renderer.drawMesh(m.boom, parts.boom);
    renderer.drawMesh(m.stick, parts.stick);
    renderer.drawMesh(m.bucket, parts.bucket);
  } else {
    // ---------------- BULLDOZER ----------------
    const sideL = basePoint(machine, -1.35, 0.55, 0);
    const sideR = basePoint(machine, 1.35, 0.55, 0);
    renderer.drawMesh(m.trackL, mat4Model(sideL[0], sideL[1], sideL[2], machine.yaw, machine.pitch, machine.roll));
    renderer.drawMesh(m.trackR, mat4Model(sideR[0], sideR[1], sideR[2], machine.yaw, machine.pitch, machine.roll));
    for (const w of m.trackWheels) {
      const wp = basePoint(machine, w.lx, w.ly, w.lz);
      renderer.drawMesh(w.mesh, mat4Model(wp[0], wp[1], wp[2], machine.yaw, machine.pitch + machine.trackRoll, machine.roll));
    }

    const bodyMat = mat4Model(machine.pos[0], machine.groundY + machine.bodyOffsetY, machine.pos[2], machine.yaw, pitchAll, rollAll);
    renderer.drawMesh(m.body, bodyMat);

    const hoodW = hullPoint(machine, 0, 0.9, -1.55);
    renderer.drawMesh(m.hood, mat4Model(hoodW[0], hoodW[1], hoodW[2], machine.yaw, pitchAll, rollAll));

    if (!firstPerson) {
      const cabW = hullPoint(machine, 0, 2.45, 0.45);
      renderer.drawMesh(m.cab, mat4Model(cabW[0], cabW[1], cabW[2], machine.yaw, pitchAll, rollAll));
      const winW = hullPoint(machine, 0, 2.68, -0.28);
      renderer.drawMesh(m.window, mat4Model(winW[0], winW[1], winW[2], machine.yaw, pitchAll, rollAll));
      const roofW = hullPoint(machine, 0, 3.28, 0.45);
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
