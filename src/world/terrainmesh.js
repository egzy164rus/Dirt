// ============================================================
// terrainmesh.js — builds a colored/normal-lit mesh from the
// HeightField. Called on demand (dirty flag) — NEVER per frame.
// ============================================================

import { makeMesh } from '../core/renderer/mesh.js';
import { MAT, MAT_COLORS, matParams } from './materials.js';
import { fbm2 } from '../engine/rng.js';

export const TERRAIN_MESH_KEY = 0x1000;

export function buildTerrainMesh(hf) {
  const N = hf.grid;
  const V = hf.vertSize;
  const size = hf.size;
  const cell = hf.cell;

  const positions = new Float32Array(V * V * 3);
  const normals = new Float32Array(V * V * 3);
  const colors = new Float32Array(V * V * 4);

  const colorCache = new Map();

  for (let vz = 0; vz < V; vz++) {
    for (let vx = 0; vx < V; vx++) {
      const idx = vz * V + vx;
      const wx = vx * cell, wz = vz * cell;
      const h = hf.heights[hf.idx(vx, vz)];
      positions[idx * 3]     = wx;
      positions[idx * 3 + 1] = h;
      positions[idx * 3 + 2] = wz;

      // normal via central difference
      const hL = vx > 0 ? hf.heights[hf.idx(vx - 1, vz)] : h;
      const hR = vx < N ? hf.heights[hf.idx(vx + 1, vz)] : h;
      const hD = vz > 0 ? hf.heights[hf.idx(vx, vz - 1)] : h;
      const hU = vz < N ? hf.heights[hf.idx(vx, vz + 1)] : h;
      const dx = (hR - hL) / (2 * cell || 1);
      const dz = (hU - hD) / (2 * cell || 1);
      const n = [-dx, 1, -dz];
      const nl = Math.hypot(n[0], n[1], n[2]) || 1;
      normals[idx * 3] = n[0] / nl; normals[idx * 3 + 1] = n[1] / nl; normals[idx * 3 + 2] = n[2] / nl;

      // color
      const slope = Math.hypot(dx, dz);
      const mat = hf.mats[hf.idx(vx, vz)];
      const base = MAT_COLORS[mat];
      // rock blend slope
      const rockBlend = Math.max(0, Math.min(1, (slope - 0.85) * 2.6));
      const rockColor = MAT_COLORS[MAT.ROCK];
      // wet tint near water level
      const wet = h < -2.5 ? Math.max(0, Math.min(1, (-2.5 - h) / 2.5)) : 0;
      // layered colour variation so big flat areas don't read as one slab
      const grain = fbm2(wx * 0.42, wz * 0.42, hf.seed + 555);
      const patch = fbm2(wx * 0.055, wz * 0.055, hf.seed + 911);
      const tint = 1 + (grain - 0.5) * 0.10 + (patch - 0.5) * 0.20;

      let r = lerpNum(base[0], rockColor[0], rockBlend);
      let g = lerpNum(base[1], rockColor[1], rockBlend);
      let b = lerpNum(base[2], rockColor[2], rockBlend);
      // slight wet darkening
      r *= 1 - wet * 0.18; g *= 1 - wet * 0.22; b *= 1 - wet * 0.2;
      // gentle slope shading (sun from the west)
      const shade = 0.94 + Math.max(-1, Math.min(1, dx)) * 0.10 + (h * 0.004);
      r *= tint * shade; g *= tint * shade; b *= tint * shade * 0.995;

      colors[idx * 4]     = r;
      colors[idx * 4 + 1] = g;
      colors[idx * 4 + 2] = b;
      colors[idx * 4 + 3] = 1;
    }
  }

  const indices = new Uint32Array(N * N * 6);
  let k = 0;
  for (let vz = 0; vz < N; vz++) {
    for (let vx = 0; vx < N; vx++) {
      const a = vz * V + vx;
      const b = vz * V + vx + 1;
      const c = (vz + 1) * V + vx;
      const d = (vz + 1) * V + vx + 1;
      indices[k++] = a; indices[k++] = c; indices[k++] = b;
      indices[k++] = b; indices[k++] = c; indices[k++] = d;
    }
  }

  return makeMesh(positions, normals, colors, indices);
}

function lerpNum(a, b, t) { return a + (b - a) * t; }

// Water plane geometry (animated in shader).
export function buildWaterMesh(size, segs = 48) {
  const V = segs + 1;
  const positions = new Float32Array(V * V * 3);
  const normals = new Float32Array(V * V * 3);
  const colors = new Float32Array(V * V * 4);
  for (let vz = 0; vz < V; vz++) {
    for (let vx = 0; vx < V; vx++) {
      const idx = vz * V + vx;
      positions[idx * 3] = vx * (size / segs);
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = vz * (size / segs);
      normals[idx * 3 + 1] = 1;
      colors[idx * 4] = 0.18; colors[idx * 4 + 1] = 0.40; colors[idx * 4 + 2] = 0.52; colors[idx * 4 + 3] = 0.78;
    }
  }
  const indices = new Uint32Array(segs * segs * 6);
  let k = 0;
  for (let vz = 0; vz < segs; vz++) {
    for (let vx = 0; vx < segs; vx++) {
      const a = vz * V + vx;
      const b = vz * V + vx + 1;
      const c = (vz + 1) * V + vx;
      const d = (vz + 1) * V + vx + 1;
      indices[k++] = a; indices[k++] = c; indices[k++] = b;
      indices[k++] = b; indices[k++] = c; indices[k++] = d;
    }
  }
  return makeMesh(positions, normals, colors, indices);
}

// Simple glowing column marker — contract beacon (4 faces, CCW).
export function buildBeaconMesh(height = 5) {
  const hw = 0.5;
  const verts = []; const vNormals = []; const vColors = []; const vIndices = [];
  const sides = [
    [[-hw, 0, -hw], [hw, 0, -hw], [hw, height, -hw], [-hw, height, -hw], [0, 0, -1]],
    [[hw, 0, -hw], [hw, 0, hw], [hw, height, hw], [hw, height, -hw], [1, 0, 0]],
    [[hw, 0, hw], [-hw, 0, hw], [-hw, height, hw], [hw, height, hw], [0, 0, 1]],
    [[-hw, 0, hw], [-hw, 0, -hw], [-hw, height, -hw], [-hw, height, hw], [-1, 0, 0]],
  ];
  for (const [p1, p2, p3, p4, n] of sides) {
    const base = verts.length / 3;
    for (const p of [p1, p2, p3, p4]) {
      verts.push(p[0], p[1], p[2]);
      vNormals.push(n[0], n[1], n[2]);
      vColors.push(1, 0.78, 0.25, 0.85);
    }
    vIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return makeMesh(verts, vNormals, vColors, new Uint16Array(vIndices));
}
