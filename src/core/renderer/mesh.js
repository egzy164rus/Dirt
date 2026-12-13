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
    for (let k = 0; k < 4; k++) { normals.push(nx / nn, k === 0 || k === 1 ? 0.35 : 0.35, nz / nn); }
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

// ---------- transforms & merging (used to build detailed vehicles) ----------

// Rotate/scale/translate a mesh in place (returns a new mesh).
export function transformMesh(mesh, { rx = 0, ry = 0, rz = 0, tx = 0, ty = 0, tz = 0, s = 1 } = {}) {
  const p = mesh.positions, n = mesh.normals, c = mesh.colors;
  const count = p.length / 3;
  const outP = new Array(p.length);
  const outN = new Array(n.length);
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  for (let i = 0; i < count; i++) {
    let x = p[i * 3] * s, y = p[i * 3 + 1] * s, z = p[i * 3 + 2] * s;
    // X
    let y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1;
    // Y
    let x1 = x * cy + z * sy; z1 = -x * sy + z * cy; x = x1; z = z1;
    // Z
    x1 = x * cz - y * sz; y1 = x * sz + y * cz; x = x1; y = y1;
    outP[i * 3] = x + tx; outP[i * 3 + 1] = y + ty; outP[i * 3 + 2] = z + tz;

    let nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2];
    let ny1 = ny * cx - nz * sx, nz1 = ny * sx + nz * cx; ny = ny1; nz = nz1;
    let nx1 = nx * cy + nz * sy; nz1 = -nx * sy + nz * cy; nx = nx1; nz = nz1;
    nx1 = nx * cz - ny * sz; ny1 = nx * sz + ny * cz; nx = nx1; ny = ny1;
    outN[i * 3] = nx; outN[i * 3 + 1] = ny; outN[i * 3 + 2] = nz;
  }
  return makeMesh(outP, outN, mesh.colors.slice(), mesh.indices.slice());
}

// Concatenate meshes into one draw call.
export function mergeMeshes(meshes) {
  let vCount = 0, iCount = 0;
  for (const m of meshes) { vCount += m.positions.length / 3; iCount += m.indices.length; }
  const positions = new Float32Array(vCount * 3);
  const normals = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 4);
  const indices = new Uint16Array(iCount);
  let vo = 0, io = 0;
  for (const m of meshes) {
    const vn = m.positions.length / 3;
    positions.set(m.positions, vo * 3);
    normals.set(m.normals, vo * 3);
    colors.set(m.colors, vo * 4);
    for (let i = 0; i < m.indices.length; i++) indices[io + i] = m.indices[i] + vo;
    vo += vn; io += m.indices.length;
  }
  return makeMesh(positions, normals, colors, indices);
}

// Cylinder whose axis is X, Y or Z ('y' default).
export function axCylinderMesh(radius, length, axis = 'y', seg = 12, color = [0.5, 0.5, 0.5, 1], taper = 1) {
  const base = cylinderMesh(radius * taper, radius, length, seg, color);
  if (axis === 'x') return transformMesh(base, { rz: Math.PI / 2 });
  if (axis === 'z') return transformMesh(base, { rx: Math.PI / 2 });
  return base;
}

// Rounded-ish box: a box with chamfered top edges faked by two stacked boxes.
export function chamferBoxMesh(w, h, d, color, chamfer = 0.12, colorTop = null) {
  const lower = boxMesh(w, h * (1 - chamfer), d, color);
  const upper = boxMesh(w * (1 - chamfer * 1.6), h * chamfer, d * (1 - chamfer * 1.6), colorTop || color);
  return mergeMeshes([
    transformMesh(lower, { ty: -h * chamfer * 0.5 }),
    transformMesh(upper, { ty: h * (1 - chamfer) * 0.5 }),
  ]);
}
