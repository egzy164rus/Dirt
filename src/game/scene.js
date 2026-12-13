// ============================================================
// scene.js — environment construction: terrain mesh, water,
// obstacles (rocks, trees, cones), clouds, contract beacons.
// Built once at boot; rebuilt only on demand (terrain dig).
// ============================================================

import { HeightField, WORLD_SIZE, GRID, CELL } from '../world/heightfield.js';
import { MAT, MAT_COLORS } from '../world/materials.js';
import { buildTerrainMesh, buildWaterMesh, buildBeaconMesh } from '../world/terrainmesh.js';
import { mulberry32 } from '../engine/rng.js';
import { cylinderMesh, coneMesh, sphereMesh, mergeMeshes, transformMesh } from '../core/renderer/mesh.js';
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
        // rock — flattened cylinder
        const scale = 0.9 + rnd() * 1.5;
        const mesh = cylinderMesh(0.75 * scale, 1.05 * scale, 1.15 * scale, 6, [0.34, 0.34, 0.36, 1]);
        this.obstacles.push({ mesh, x, y: h + 0.4 * scale, z, yaw: rnd() * Math.PI * 2, rot: 0 });
      } else if (kind < 0.72) {
        // tree — cone + cylinder
        const trunk = cylinderMesh(0.18, 0.26, 1.7, 6, [0.36, 0.24, 0.13, 1]);
        const leaves = coneMesh(1.5, 2.7, 7, [0.13, 0.35, 0.14, 1]);
        this.obstacles.push({ mesh: trunk, x, y: h + 0.75, z, yaw: 0, rot: 0 });
        this.obstacles.push({ mesh: leaves, x, y: h + 2.9, z, yaw: 0, rot: 0 });
      } else {
        // gravel pile — flattened cone
        const pile = coneMesh(1.4, 1.3, 8, [0.51, 0.49, 0.46, 1]);
        this.obstacles.push({ mesh: pile, x, y: h + 0.6, z, yaw: 0, rot: 0 });
      }
    }
  }

  _buildClouds() {
    // puffy clouds — clusters of squashed spheres
    const positions = [[120, 27, -80], [220, 29, -40], [230, 28, 120], [175, 30, 190], [120, 29, 230], [45, 28, 200], [-60, 27, 150], [-70, 28, 60], [-50, 29, -40]];
    for (const [x, y, z] of positions) {
      const puffs = [
        { dx: 0, dy: 0, dz: 0, r: 4.6, s: 0.66 },
        { dx: 3.4, dy: -0.45, dz: 1.1, r: 3.3, s: 0.6 },
        { dx: -3.2, dy: -0.55, dz: 0.7, r: 3.1, s: 0.58 },
        { dx: 1.0, dy: 1.15, dz: -0.9, r: 2.8, s: 0.7 },
      ];
      const parts = puffs.map(p => transformMesh(sphereMesh(p.r, 10, [0.965, 0.97, 1.0, 0.55], p.s), { tx: p.dx, ty: p.dy, tz: p.dz }));
      const mesh = mergeMeshes(parts);
      this.clouds.push({ mesh, x, y, z, yaw: (x + z) * 0.01 });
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
  ambient: 0.42,
  sky: [0.56, 0.72, 0.86],    // fog/sky color (overcast dirt-town sky)
  fogNear: 120,
  fogFar: 380,
};

export function transformFor(x, y, z, yaw = 0, pitch = 0, roll = 0) {
  return mat4Model(x, y, z, yaw, pitch, roll);
}
