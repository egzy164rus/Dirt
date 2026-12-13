// ============================================================
// mesh.js — primitive mesh builders + interleaved buffer setup.
// All primitives use the same layout used by RenderDevice:
//   interleaved Float32: [pos(x3) normal(x3) color(rgba)] x N
// ============================================================

let _meshKey = 1;

export function makeMesh(positions, normals, colors, indices) {
  const n = positions.length / 3;
  const interleaved = new Float32Array(n * 10);
  for (let i = 0; i < n; i++) {
    const o = i * 10;
    interleaved[o]     = positions[i * 3];
    interleaved[o + 1] = positions[i * 3 + 1];
    interleaved[o + 2] = positions[i * 3 + 2];
    interleaved[o + 3] = normals[i * 3];
    interleaved[o + 4] = normals[i * 3 + 1];
    interleaved[o + 5] = normals[i * 3 + 2];
    interleaved[o + 6] = colors[i * 4];
    interleaved[o + 7] = colors[i * 4 + 1];
    interleaved[o + 8] = colors[i * 4 + 2];
    interleaved[o + 9] = colors[i * 4 + 3];
  }
  return {
    positions, normals, colors, indices,
    interleaved,
    key: _meshKey++,
    vertexCount: n,
  };
}

function segBox(w, h, d, color) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  // 6 faces, 4 verts each, CCW outward
  const faces = [
    // +X
    { n: [1, 0, 0], v: [[hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [hw, -hh, hd]] },
    // -X
    { n: [-1, 0, 0], v: [[-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-hw, -hh, -hd]] },
    // +Y
    { n: [0, 1, 0], v: [[-hw, hh, -hd], [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd]] },
    // -Y
    { n: [0, -1, 0], v: [[-hw, -hh, hd], [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd]] },
    // +Z
    { n: [0, 0, 1], v: [[-hw, -hh, hd], [-hw, hh, hd], [hw, hh, hd], [hw, -hh, hd]] },
    // -Z
    { n: [0, 0, -1], v: [[hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd], [-hw, -hh, -hd]] },
  ];
  for (const f of faces) {
    const base = positions.length / 3;
    for (const p of f.v) {
      positions.push(p[0], p[1], p[2]);
      normals.push(f.n[0], f.n[1], f.n[2]);
      colors.push(color[0], color[1], color[2], color[3] ?? 1);
    }
    const [a, b, c, d] = [0, 1, 2, 3];
    indices.push(base + a, base + b, base + c, base + a, base + c, base + d);
  }
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}

export function boxMesh(w, h, d, color = [0.5, 0.5, 0.5, 1]) {
  return segBox(w, h, d, color);
}

export function cylinderMesh(rTop, rBottom, h, seg = 10, color = [0.5, 0.5, 0.5, 1], flatTop = true) {
  const positions = []; const normals = []; const colors = []; const indices = [];
  const segHalf = Math.PI * 2 / seg;
  // side
  for (let i = 0; i < seg; i++) {
    const a0 = i * segHalf, a1 = (i + 1) * segHalf;
    const cx0 = Math.sin(a0), cz0 = Math.cos(a0);
    const cx1 = Math.sin(a1), cz1 = Math.cos(a1);
    const nx = Math.sin((a0 + a1) / 2), nz = Math.cos((a0 + a1) / 2);
    const nn = Math.hypot(nx, nz) || 1;
    // bottom + top vertices
    const y0 = -h / 2, y1 = h / 2;
    positions.push(rBottom * cx0, y0, rBottom * cz0);
    positions.push(rBottom * cx1, y0, rBottom * cz1);
    positions.push(rTop * cx1, y1, rTop * cz1);
    positions.push(rTop * cx0, y1, rTop * cz0);
    for (let k = 0; k < 4; k++) { normals.push(nx / nn, 0, nz / nn); }
    const rr = color[3] ?? 1;
    for (let k = 0; k < 4; k++) colors.push(color[0], color[1], color[2], rr);
    const b = (positions.length / 3) - 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // caps
  if (flatTop) {
    // top cap fan
    const base = positions.length / 3;
    positions.push(0, h / 2, 0); normals.push(0, 1, 0);
    colors.push(color[0], color[1], color[2], color[3] ?? 1);
    for (let i = 0; i < seg; i++) {
      const a0 = i * segHalf;
      positions.push(rTop * Math.sin(a0), h / 2, rTop * Math.cos(a0));
      normals.push(0, 1, 0);
      colors.push(color[0], color[1], color[2], color[3] ?? 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = base + 1 + i;
      const b2 = base + 1 + (i + 1) % seg;
      indices.push(base, b2, a);
    }
    // bottom cap fan
    const base2 = positions.length / 3;
    positions.push(0, -h / 2, 0); normals.push(0, -1, 0);
    colors.push(color[0], color[1], color[2], color[3] ?? 1);
    for (let i = 0; i < seg; i++) {
      const a0 = i * segHalf;
      positions.push(rBottom * Math.sin(a0), -h / 2, rBottom * Math.cos(a0));
      normals.push(0, -1, 0);
      colors.push(color[0], color[1], color[2], color[3] ?? 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = base2 + 1 + i;
      const b2 = base2 + 1 + (i + 1) % seg;
      indices.push(base2, a, b2);
    }
  }
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}

export function coneMesh(r, h, seg = 10, color = [0.5, 0.5, 0.5, 1]) {
  return cylinderMesh(0.01, r, h, seg, color);
}

// Flat slab — thin wide box used for floors/plates.
export function slabMesh(w, h, d, color = [0.5, 0.5, 0.5, 1]) {
  return boxMesh(w, h, d, color);
}

// Flat horizontal plane (for blob shadows, pads, clouds).
export function planeMesh(w, d, color = [0, 0, 0, 1]) {
  const hw = w / 2, hd = d / 2;
  const positions = [-hw, 0, -hd, hw, 0, -hd, hw, 0, hd, -hw, 0, hd];
  const normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  const rr = color[3] ?? 1;
  const colors = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) { colors[i*4] = color[0]; colors[i*4+1] = color[1]; colors[i*4+2] = color[2]; colors[i*4+3] = rr; }
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  return makeMesh(positions, normals, colors, indices);
}

// Rounded, chamfered machinery panels. Each cube face is tessellated so the
// small radius catches the light instead of reading as a perfect box.
export function beveledBoxMesh(w, h, d, color = [0.5, 0.5, 0.5, 1], bevel = 0.1, segments = 3) {
  const half = [w / 2, h / 2, d / 2];
  const r = Math.max(0.001, Math.min(bevel, Math.min(...half) * 0.48));
  const positions = [], normals = [], colors = [], indices = [];
  const faces = [
    (u, v) => [1, u, v], (u, v) => [-1, u, v],
    (u, v) => [u, 1, v], (u, v) => [u, -1, v],
    (u, v) => [u, v, 1], (u, v) => [u, v, -1],
  ];
  function vertex(q) {
    const raw = [q[0] * half[0], q[1] * half[1], q[2] * half[2]];
    const core = raw.map((v, i) => Math.max(-half[i] + r, Math.min(half[i] - r, v)));
    const delta = raw.map((v, i) => v - core[i]);
    const len = Math.hypot(delta[0], delta[1], delta[2]) || 1;
    const n = delta.map(v => v / len);
    return { p: core.map((v, i) => v + n[i] * r), n };
  }
  const steps = Math.max(1, Math.floor(segments));
  for (const face of faces) {
    const base = positions.length / 3;
    for (let j = 0; j <= steps; j++) {
      for (let i = 0; i <= steps; i++) {
        const u = -1 + 2 * i / steps, v = -1 + 2 * j / steps;
        const { p, n } = vertex(face(u, v));
        positions.push(...p); normals.push(...n);
        colors.push(color[0], color[1], color[2], color[3] ?? 1);
      }
    }
    const row = steps + 1;
    for (let j = 0; j < steps; j++) {
      for (let i = 0; i < steps; i++) {
        const a = base + j * row + i, b = a + 1, c = a + row + 1, e = a + row;
        indices.push(a, b, c, a, c, e);
      }
    }
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Ellipsoid / low-poly sphere used for lamps, wheels and foliage.
export function ellipsoidMesh(rx, ry, rz, color = [0.5, 0.5, 0.5, 1], latSegments = 8, lonSegments = 12, roughness = 0) {
  const positions = [], normals = [], colors = [], indices = [];
  const rows = Math.max(3, latSegments), cols = Math.max(6, lonSegments);
  const perturb = (x, y, z) => roughness * (Math.sin(x * 17.31 + y * 9.73 + z * 5.13) * 0.56 + Math.sin(x * 7.17 - y * 19.11 + z * 11.31) * 0.44);
  for (let lat = 0; lat <= rows; lat++) {
    const theta = Math.PI * lat / rows;
    for (let lon = 0; lon <= cols; lon++) {
      const phi = Math.PI * 2 * lon / cols;
      const u = Math.sin(theta) * Math.cos(phi), v = Math.cos(theta), q = Math.sin(theta) * Math.sin(phi);
      const scale = 1 + perturb(u, v, q);
      const x = u * rx * scale, y = v * ry * scale, z = q * rz * scale;
      positions.push(x, y, z);
      const nx = u / Math.max(rx, 1e-4), ny = v / Math.max(ry, 1e-4), nz = q / Math.max(rz, 1e-4);
      const nl = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nl, ny / nl, nz / nl);
      const shade = 0.94 + 0.07 * (0.5 + 0.5 * Math.sin(lat * 2.3 + lon * 1.7));
      colors.push(color[0] * shade, color[1] * shade, color[2] * shade, color[3] ?? 1);
    }
  }
  for (let lat = 0; lat < rows; lat++) {
    for (let lon = 0; lon < cols; lon++) {
      const a = lat * (cols + 1) + lon, b = a + cols + 1, c = b + 1, d = a + 1;
      indices.push(a, b, d, d, b, c);
    }
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Soft radial ground shadow, built as a feathered circular fan (no square plane).
export function softDiskMesh(rx, rz, color = [0, 0, 0, 0.25], rings = 6, segments = 40) {
  const positions = [0, 0, 0], normals = [0, 1, 0], colors = [color[0], color[1], color[2], color[3] ?? 0.25], indices = [];
  const ringCount = Math.max(2, rings), segCount = Math.max(12, segments);
  for (let ring = 1; ring <= ringCount; ring++) {
    const t = ring / ringCount;
    const alpha = (color[3] ?? 0.25) * (1 - t) * (1 - t);
    for (let i = 0; i < segCount; i++) {
      const a = Math.PI * 2 * i / segCount;
      positions.push(Math.cos(a) * rx * t, 0, Math.sin(a) * rz * t);
      normals.push(0, 1, 0);
      colors.push(color[0], color[1], color[2], alpha);
    }
  }
  const first = 1;
  for (let i = 0; i < segCount; i++) {
    const a = first + i, b = first + (i + 1) % segCount;
    indices.push(0, a, b);
  }
  for (let ring = 0; ring < ringCount - 1; ring++) {
    const inner = 1 + ring * segCount, outer = inner + segCount;
    for (let i = 0; i < segCount; i++) {
      const j = (i + 1) % segCount;
      const a = inner + i, b = inner + j, c = outer + j, d = outer + i;
      indices.push(a, d, b, b, d, c);
    }
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Capsule profile extruded through the width — a soft-edged tracked belt.
export function capsuleMesh(width, height, length, color = [0.16, 0.16, 0.17, 1], arcSegments = 10) {
  const positions = [], normals = [], colors = [], indices = [];
  const r = height / 2, straight = Math.max(0, length / 2 - r);
  const profile = [];
  const steps = Math.max(4, arcSegments);
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI / 2 - Math.PI * i / steps;
    profile.push([r * Math.sin(a), straight + r * Math.cos(a)]);
  }
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 - Math.PI * i / steps;
    profile.push([r * Math.sin(a), -straight + r * Math.cos(a)]);
  }
  const halfW = width / 2;
  const pushVertex = (x, y, z, n) => {
    positions.push(x, y, z); normals.push(...n);
    colors.push(color[0], color[1], color[2], color[3] ?? 1);
  };
  // Rounded outer belt skin.
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i], b = profile[(i + 1) % profile.length];
    const dy = b[0] - a[0], dz = b[1] - a[1];
    const nl = Math.hypot(dy, dz) || 1;
    const n = [0, dz / nl, -dy / nl];
    const base = positions.length / 3;
    pushVertex(-halfW, a[0], a[1], n); pushVertex(halfW, a[0], a[1], n);
    pushVertex(halfW, b[0], b[1], n); pushVertex(-halfW, b[0], b[1], n);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // Side faces, triangulated from the capsule center.
  for (const side of [-1, 1]) {
    const x = side * halfW, base = positions.length / 3;
    pushVertex(x, 0, 0, [side, 0, 0]);
    for (const [y, z] of profile) pushVertex(x, y, z, [side, 0, 0]);
    const count = profile.length;
    for (let i = 0; i < count; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % count;
      if (side < 0) indices.push(base, b, a);
      else indices.push(base, a, b);
    }
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Raised tread shoes merged into the capsule belt, so each track reads as linked steel pads.
export function trackedBeltMesh(width, height, length, color = [0.11, 0.12, 0.125, 1], arcSegments = 12) {
  const baseMesh = capsuleMesh(width, height, length, color, arcSegments);
  const positions = Array.from(baseMesh.positions), normals = Array.from(baseMesh.normals);
  const colors = Array.from(baseMesh.colors), indices = Array.from(baseMesh.indices);
  const r = height / 2, straight = Math.max(0, length / 2 - r);
  const padColor = [Math.min(1, color[0] * 1.55), Math.min(1, color[1] * 1.55), Math.min(1, color[2] * 1.55), 1];
  const halfX = width * 0.52, halfT = 0.09, halfN = 0.045;
  const faceSpecs = [
    { n: [1, 0, 0], pts: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], shade: 0.72 },
    { n: [-1, 0, 0], pts: [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]], shade: 0.72 },
    { n: [0, 1, 0], pts: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], shade: 0.82 },
    { n: [0, -1, 0], pts: [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], shade: 0.68 },
    { n: [0, 0, 1], pts: [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]], shade: 1.18 },
    { n: [0, 0, -1], pts: [[1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1]], shade: 0.78 },
  ];
  function addPad(cy, cz, ty, tz, ny, nz, depth, alternating) {
    const tLen = Math.hypot(ty, tz) || 1, nLen = Math.hypot(ny, nz) || 1;
    ty /= tLen; tz /= tLen; ny /= nLen; nz /= nLen;
    const centerY = cy + ny * halfN, centerZ = cz + nz * halfN;
    for (const face of faceSpecs) {
      const base = positions.length / 3;
      for (const [sx, st, sn] of face.pts) {
        positions.push(sx * halfX, centerY + st * halfT * ty + sn * halfN * ny, centerZ + st * halfT * tz + sn * halfN * nz);
        if (face.n[0]) normals.push(face.n[0], 0, 0);
        else if (face.n[1]) normals.push(0, face.n[1] * ty, face.n[1] * tz);
        else normals.push(0, face.n[2] * ny, face.n[2] * nz);
        const shade = face.shade * alternating;
        colors.push(padColor[0] * shade, padColor[1] * shade, padColor[2] * shade, 1);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const straightCount = Math.max(5, Math.ceil(straight / 0.34));
  const straightStep = (2 * straight) / straightCount;
  for (let i = 0; i < straightCount; i++) {
    const z = -straight + (i + 0.5) * straightStep;
    const shade = i % 2 ? 1.04 : 0.92;
    addPad(r, z, 0, 1, 1, 0, Math.min(0.27, straightStep * 0.72), shade);
    addPad(-r, z, 0, 1, -1, 0, Math.min(0.27, straightStep * 0.72), shade);
  }
  const arcCount = Math.max(8, Math.ceil(Math.PI * r / 0.23));
  const arcDepth = Math.min(0.27, Math.PI * r / arcCount * 0.72);
  for (let i = 0; i < arcCount; i++) {
    const a = Math.PI / 2 - (i + 0.5) * Math.PI / arcCount;
    const shade = i % 2 ? 1.03 : 0.90;
    addPad(r * Math.sin(a), straight + r * Math.cos(a), Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a), arcDepth, shade);
    const b = -Math.PI / 2 - (i + 0.5) * Math.PI / arcCount;
    addPad(r * Math.sin(b), -straight + r * Math.cos(b), Math.cos(b), -Math.sin(b), Math.sin(b), Math.cos(b), arcDepth, shade);
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Tapered, chamfered boom / linkage beam, centered on its lengthwise axis.
// The wider root sits at +Z, the narrow tip at -Z.
export function taperedBeamMesh(length, rootW, rootH, tipW, tipH, color = [0.7, 0.5, 0.15, 1], bevel = 0.1) {
  const positions = [], normals = [], colors = [], indices = [];
  function ring(w, h, z) {
    const c = Math.min(bevel, w * 0.22, h * 0.22);
    const pts = [
      [-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c],
      [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c],
    ];
    return pts.map(([x, y]) => [x, y, z]);
  }
  const far = ring(tipW, tipH, -length / 2), near = ring(rootW, rootH, length / 2);
  function addQuad(a, b, c, d, n) {
    const base = positions.length / 3;
    for (const p of [a, b, c, d]) {
      positions.push(...p); normals.push(...n);
      colors.push(color[0], color[1], color[2], color[3] ?? 1);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const a = far[i], b = far[j], c = near[j], d = near[i];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const nl = Math.hypot(...n) || 1;
    addQuad(a, b, c, d, n.map(x => x / nl));
  }
  const cap = (ringPts, zSign) => {
    const base = positions.length / 3;
    positions.push(0, 0, ringPts[0][2]); normals.push(0, 0, zSign);
    colors.push(color[0] * 0.88, color[1] * 0.88, color[2] * 0.88, color[3] ?? 1);
    for (const p of ringPts) {
      positions.push(...p); normals.push(0, 0, zSign);
      colors.push(color[0], color[1], color[2], color[3] ?? 1);
    }
    for (let i = 0; i < 8; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % 8;
      if (zSign < 0) indices.push(base, b, a); else indices.push(base, a, b);
    }
  };
  cap(far, -1); cap(near, 1);
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

function triangulate2D(points) {
  const ids = points.map((_, i) => i);
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sign = area >= 0 ? 1 : -1;
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => {
    const ab = cross(a, b, p) * sign, bc = cross(b, c, p) * sign, ca = cross(c, a, p) * sign;
    return ab >= -1e-7 && bc >= -1e-7 && ca >= -1e-7;
  };
  const tris = [];
  let guard = points.length * points.length;
  while (ids.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < ids.length; i++) {
      const ia = ids[(i + ids.length - 1) % ids.length], ib = ids[i], ic = ids[(i + 1) % ids.length];
      if (cross(points[ia], points[ib], points[ic]) * sign <= 1e-8) continue;
      if (ids.some(id => id !== ia && id !== ib && id !== ic && inside(points[id], points[ia], points[ib], points[ic]))) continue;
      tris.push(ia, ib, ic); ids.splice(i, 1); clipped = true; break;
    }
    if (!clipped) break;
  }
  if (ids.length === 3) tris.push(ids[0], ids[1], ids[2]);
  return tris;
}

// A sculpted open scoop: curved shell strips, dark inner bowl, cut-out side plates.
export function scoopBucketMesh(width = 1.5) {
  const positions = [], normals = [], colors = [], indices = [];
  const outline = [
    [0.43, 0.43], [0.35, 0.55], [0.06, 0.50], [-0.22, 0.31],
    [-0.40, 0.02], [-0.47, -0.28], [-0.61, -0.48], [-0.45, -0.47],
    [-0.34, -0.21], [-0.25, 0.02], [-0.08, 0.22], [0.18, 0.31],
  ]; // [y,z], a C-shaped side profile around the open mouth
  const tris = triangulate2D(outline);
  const half = width / 2;
  const addColor = (c) => colors.push(c[0], c[1], c[2], c[3] ?? 1);
  const sideColor = [0.42, 0.32, 0.15, 1];
  // Side plates are the main silhouette; the triangulated profile is concave.
  for (const side of [-1, 1]) {
    const base = positions.length / 3, x = side * half;
    for (const [y, z] of outline) {
      positions.push(x, y, z); normals.push(side, 0, 0); addColor(sideColor);
    }
    for (let i = 0; i < tris.length; i += 3) {
      const a = base + tris[i], b = base + tris[i + 1], c = base + tris[i + 2];
      if (side < 0) indices.push(a, c, b); else indices.push(a, b, c);
    }
  }
  // Curved metal skin across the full bucket width. Dark inner faces make the mouth read as hollow.
  const shell = [outline[0], outline[1], outline[2], outline[3], outline[4], outline[5], outline[6]];
  for (let i = 0; i < shell.length - 1; i++) {
    const a = shell[i], b = shell[i + 1];
    const dy = b[0] - a[0], dz = b[1] - a[1];
    const nLen = Math.hypot(dy, dz) || 1;
    const outerN = [0, dz / nLen, -dy / nLen];
    const innerN = outerN.map(v => -v);
    const base = positions.length / 3;
    const panelColor = i < 2 ? [0.58, 0.43, 0.18, 1] : [0.37, 0.30, 0.19, 1];
    for (const p of [[-half, a[0], a[1]], [half, a[0], a[1]], [half, b[0], b[1]], [-half, b[0], b[1]]]) {
      positions.push(...p); normals.push(...outerN); addColor(panelColor);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    // inner face with slightly recessed color
    const inner = positions.length / 3;
    for (const p of [[-half + 0.04, a[0] - 0.015, a[1] - 0.015], [-half + 0.04, b[0] - 0.015, b[1] - 0.015], [half - 0.04, b[0] - 0.015, b[1] - 0.015], [half - 0.04, a[0] - 0.015, a[1] - 0.015]]) {
      positions.push(...p); normals.push(...innerN); addColor([0.17, 0.15, 0.12, 1]);
    }
    indices.push(inner, inner + 1, inner + 2, inner, inner + 2, inner + 3);
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}

// Wide curved dozer blade with a rolled profile and a contrasting steel cutting edge.
export function curvedBladeMesh(width, height, depth, color = [0.84, 0.61, 0.16, 1]) {
  const positions = [], normals = [], colors = [], indices = [];
  const cols = 16, rows = 4;
  const zAt = (u, y, back = false) => 0.58 * u * u - 0.24 + (y / height) * 0.16 + (back ? depth : 0);
  function point(u, y, back = false) {
    const edge = Math.max(0, Math.min(1, (Math.abs(u) - 0.80) / 0.20));
    const softenedY = y * (1 - edge * 0.12) + Math.sign(y || 1) * 0.10 * (1 - u * u);
    return [u * width / 2, softenedY, zAt(u, y, back)];
  }
  function addFace(p, n, c) {
    const base = positions.length / 3;
    for (const v of p) { positions.push(...v); normals.push(...n); colors.push(c[0], c[1], c[2], c[3] ?? 1); }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const rowsY = Array.from({ length: rows + 1 }, (_, i) => -height / 2 + height * i / rows);
  for (const back of [false, true]) {
    for (let ix = 0; ix < cols; ix++) {
      const u0 = -1 + 2 * ix / cols, u1 = -1 + 2 * (ix + 1) / cols;
      for (let iy = 0; iy < rows; iy++) {
        const y0 = rowsY[iy], y1 = rowsY[iy + 1];
        const p00 = point(u0, y0, back), p10 = point(u1, y0, back), p11 = point(u1, y1, back), p01 = point(u0, y1, back);
        const e1 = [p10[0] - p00[0], p10[1] - p00[1], p10[2] - p00[2]];
        const e2 = [p01[0] - p00[0], p01[1] - p00[1], p01[2] - p00[2]];
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const nl = Math.hypot(...n) || 1; n = n.map(v => v / nl);
        if ((!back && n[2] > 0) || (back && n[2] < 0)) n = n.map(v => -v);
        const centerY = (y0 + y1) * 0.5;
        const c = centerY < -height * 0.34 ? [0.46, 0.49, 0.50, 1] : color;
        if (!back) addFace([p00, p01, p11, p10], n, c);
        else addFace([p00, p10, p11, p01], n, c);
      }
    }
  }
  // Close the thin top, bottom, and side edges.
  for (let ix = 0; ix < cols; ix++) {
    const u0 = -1 + 2 * ix / cols, u1 = -1 + 2 * (ix + 1) / cols;
    for (const y of [-height / 2, height / 2]) {
      const a = point(u0, y, false), b = point(u1, y, false), c = point(u1, y, true), d = point(u0, y, true);
      const n = [0, y < 0 ? -1 : 1, 0]; addFace([a, b, c, d], n, y < 0 ? [0.46, 0.49, 0.50, 1] : color);
    }
  }
  for (const u of [-1, 1]) {
    const a = point(u, -height / 2, false), b = point(u, height / 2, false), c = point(u, height / 2, true), d = point(u, -height / 2, true);
    addFace([a, b, c, d], [u, 0, 0], color);
  }
  return makeMesh(positions, normals, colors, new Uint32Array(indices));
}
