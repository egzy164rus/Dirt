// ============================================================
// scene.js — environment construction: terrain mesh, water,
// obstacles (rocks, trees, cones), clouds, contract beacons.
// Built once at boot; rebuilt only on demand (terrain dig).
// ============================================================

import { HeightField, WORLD_SIZE } from '../world/heightfield.js';
import { buildTerrainMesh, buildWaterMesh, buildBeaconMesh } from '../world/terrainmesh.js';
import { mulberry32 } from '../engine/rng.js';
import { cylinderMesh, ellipsoidMesh } from '../core/renderer/mesh.js';
import { mat4Model } from '../engine/math.js';

export class Scene {
  constructor(seed = 1337) {
    this.ground = new HeightField({ seed });
    this.seed = seed;
    this.terrainVersion = 0;
    this.terrainMesh = null;
    this._waterMesh = null;
    this._beaconMesh = null;
    this.obstacles = [];
    this.clouds = [];
    this.beaconMats = []; // 2 available beacons (active + next)
  }

  // Build / rebuild the terrain mesh — called after terrain changes.
  rebuildTerrain() {
    this.terrainVersion++;
    this.terrainMesh = buildTerrainMesh(this.ground);
    this.terrainMesh.key = 0x1000 + this.terrainVersion;
  }

  ensureMeshes() {
    if (!this.terrainMesh) this.rebuildTerrain();
    if (!this._waterMesh) this._waterMesh = buildWaterMesh(WORLD_SIZE, 64);
    if (!this._beaconMesh) this._beaconMesh = buildBeaconMesh(5);
    if (this.obstacles.length === 0) this._buildObstacles();
    if (this.clouds.length === 0) this._buildClouds();
  }

  _buildObstacles() {
    const rnd = mulberry32(this.seed + 99);
    const N = 18;
    const zones = [
      { x: 18, z: 18, half: 30 },    // spawn bench
      { x: 150, z: 55, half: 18 },
      { x: 60, z: 150, half: 18 },
      { x: 130, z: 125, half: 18 },
    ];
    const leafA = ellipsoidMesh(1.02, 1.24, 0.94, [0.14, 0.34, 0.15, 1], 7, 10, 0.08);
    const leafB = ellipsoidMesh(0.73, 0.91, 0.76, [0.18, 0.40, 0.17, 1], 7, 9, 0.09);
    const leafC = ellipsoidMesh(0.66, 0.80, 0.68, [0.11, 0.29, 0.14, 1], 7, 9, 0.07);
    const pileMesh = ellipsoidMesh(1.4, 0.76, 1.2, [0.49, 0.46, 0.41, 1], 6, 9, 0.10);
    for (let i = 0; i < N; i++) {
      let tries = 0;
      let x = 0, z = 0, ok = false;
      while (tries++ < 40 && !ok) {
        x = 28 + rnd() * (WORLD_SIZE - 56);
        z = 28 + rnd() * (WORLD_SIZE - 56);
        ok = !zones.some(wz => Math.abs(x - wz.x) < wz.half && Math.abs(z - wz.z) < wz.half);
      }
      if (!ok) continue;
      const h = this.ground.getHeight(x, z);
      const kind = rnd();
      if (kind < 0.38) {
        // Irregular, faceted boulders instead of low-sided cylinders.
        const scale = 0.75 + rnd() * 1.45;
        const color = rnd() > 0.5 ? [0.34, 0.35, 0.37, 1] : [0.39, 0.37, 0.34, 1];
        const rock = ellipsoidMesh(0.80 * scale, 0.66 * scale, 0.94 * scale, color, 5, 8, 0.18);
        this.obstacles.push({ mesh: rock, x, y: h + 0.38 * scale, z, yaw: rnd() * Math.PI * 2, rot: 0 });
      } else if (kind < 0.72) {
        // Three overlapping leafy crowns make a rounded, organic tree silhouette.
        const trunk = cylinderMesh(0.14, 0.22, 1.85, 10, [0.30, 0.19, 0.11, 1]);
        const crownYaw = rnd() * Math.PI * 2;
        this.obstacles.push({ mesh: trunk, x, y: h + 0.82, z, yaw: crownYaw, rot: 0 });
        this.obstacles.push({ mesh: leafA, x, y: h + 2.37, z, yaw: crownYaw, rot: 0 });
        this.obstacles.push({ mesh: leafB, x: x - 0.58, y: h + 2.06, z: z + 0.12, yaw: crownYaw + 0.7, rot: 0 });
        this.obstacles.push({ mesh: leafC, x: x + 0.57, y: h + 2.03, z: z - 0.10, yaw: crownYaw - 0.5, rot: 0 });
      } else {
        // Softly irregular gravel mound.
        this.obstacles.push({ mesh: pileMesh, x, y: h + 0.54, z, yaw: rnd() * Math.PI * 2, rot: 0 });
      }
    }
  }

  _buildClouds() {
    // Layered low-poly puffs replace the flat white rectangles in the sky.
    const core = ellipsoidMesh(10.5, 1.45, 4.2, [0.91, 0.96, 1.0, 0.18], 8, 14, 0.02);
    const puff = ellipsoidMesh(5.4, 1.8, 3.7, [0.98, 0.99, 1.0, 0.21], 8, 13, 0.02);
    const positions = [[60, 52, 60], [180, 56, 120], [80, 50, 180], [150, 58, 30], [40, 53, 150]];
    for (const [x, y, z] of positions) {
      const yaw = (x + z) * 0.01;
      this.clouds.push({ mesh: core, x, y, z, yaw });
      this.clouds.push({ mesh: puff, x: x - 5.4, y: y + 0.52, z: z + 0.4, yaw });
      this.clouds.push({ mesh: puff, x: x + 5.1, y: y + 0.48, z: z - 0.35, yaw });
    }
  }

  beaconMesh() { return this._beaconMesh; }
  waterMesh() { return this._waterMesh; }
  beaconFor(zone) { return zone; }
}

// light uniforms shared across shaders (kept centralized so the
// renderer can apply them without touching the world config)
export const LIGHT = {
  dir: [0.4, 0.85, 0.32],     // direction TO the sun
  ambient: 0.5,
  sky: [0.56, 0.72, 0.86],    // fog/sky color (overcast dirt-town sky)
  fogNear: 85,
  fogFar: 260,
};

export function transformFor(x, y, z, yaw = 0, pitch = 0, roll = 0) {
  return mat4Model(x, y, z, yaw, pitch, roll);
}
