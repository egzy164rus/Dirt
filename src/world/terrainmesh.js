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
      const rockBlend = Math.max(0, Math.min(1, (slope - 0.5) * 2.2));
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

// Slim tapered contract beacon with a luminous orb and a ground-level ring.
export function buildBeaconMesh(height = 5) {
  const verts = [], vNormals = [], vColors = [], vIndices = [];
  const seg = 14, shaftTop = height - 0.30;
  const rb = 0.105, rt = 0.045;
  for (let i = 0; i < seg; i++) {
    const a0 = Math.PI * 2 * i / seg, a1 = Math.PI * 2 * (i + 1) / seg;
    const p = [
      [rb * Math.cos(a0), 0.08, rb * Math.sin(a0)],
      [rb * Math.cos(a1), 0.08, rb * Math.sin(a1)],
      [rt * Math.cos(a1), shaftTop, rt * Math.sin(a1)],
      [rt * Math.cos(a0), shaftTop, rt * Math.sin(a0)],
    ];
    const nx = Math.cos((a0 + a1) * 0.5), nz = Math.sin((a0 + a1) * 0.5);
    const base = verts.length / 3;
    for (const v of p) { verts.push(...v); vNormals.push(nx, 0.025, nz); vColors.push(1, 0.70, 0.16, 0.78); }
    vIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // Flat annular pad makes the marker sit in the terrain, not float as a cube.
  const outer = 0.48, inner = 0.38;
  for (let i = 0; i < seg; i++) {
    const a0 = Math.PI * 2 * i / seg, a1 = Math.PI * 2 * (i + 1) / seg;
    const p = [
      [outer * Math.cos(a0), 0.035, outer * Math.sin(a0)],
      [outer * Math.cos(a1), 0.035, outer * Math.sin(a1)],
      [inner * Math.cos(a1), 0.035, inner * Math.sin(a1)],
      [inner * Math.cos(a0), 0.035, inner * Math.sin(a0)],
    ];
    const base = verts.length / 3;
    for (const v of p) { verts.push(...v); vNormals.push(0, 1, 0); vColors.push(1, 0.62, 0.10, 0.42); }
    vIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // Low-poly spherical cap at the top of the mast.
  const orbBase = verts.length / 3, lat = 5, lon = 10, radius = 0.22;
  for (let iy = 0; iy <= lat; iy++) {
    const theta = Math.PI * iy / lat;
    for (let ix = 0; ix <= lon; ix++) {
      const phi = Math.PI * 2 * ix / lon;
      const nx = Math.sin(theta) * Math.cos(phi), ny = Math.cos(theta), nz = Math.sin(theta) * Math.sin(phi);
      verts.push(nx * radius, shaftTop + ny * radius, nz * radius);
      vNormals.push(nx, ny, nz); vColors.push(1, 0.84, 0.34, 0.92);
    }
  }
  for (let iy = 0; iy < lat; iy++) {
    for (let ix = 0; ix < lon; ix++) {
      const a = orbBase + iy * (lon + 1) + ix, b = a + lon + 1, c = b + 1, d = a + 1;
      vIndices.push(a, b, d, d, b, c);
    }
  }
  return makeMesh(verts, vNormals, vColors, new Uint32Array(vIndices));
}
