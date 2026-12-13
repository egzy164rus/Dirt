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

// ============================================================
// Richer parametric primitives (used by the machine/environment builder).
// All share the sameinterleaved layout: pos(x3) normal(x3) rgba(x4).
// ============================================================

// Truncated pyramid (frustum) box centred on Y, axis along Y.
// hwBot/hdBot = half-extents at the bottom, hwTop/hdTop at the top.
// colorSide and colorTop are independent so the top reads as
// lighter/brighter like a painted panel edge.
export function frustumBoxMesh(hwBot, hdBot, hwTop, hdTop, h, color, colorTop = null) {
  const yB = -h / 2, yT = h / 2;
  const positions = [], normals = [], colors = [], indices = [];
  const c = color, ct = colorTop || color;
  let base = 0;
  const push = (x, y, z, nx, ny, nz, col) => {
    positions.push(x, y, z); normals.push(nx, ny, nz);
    colors.push(col[0], col[1], col[2], col[3] ?? 1);
  };
  const quad = (a, b, c2, d, col) => {
    // normal from the bottom edge (b-a) x top edge (c-a), oriented outward
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
    const bx = c2[0] - a[0], by = c2[1] - a[1], bz = c2[2] - a[2];
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const mx = (a[0] + b[0] + c2[0] + d[0]) / 4;
    const my = (a[1] + b[1] + c2[1] + d[1]) / 4;
    const mz = (a[2] + b[2] + c2[2] + d[2]) / 4;
    // horizontal outward reference (away from the Y axis)
    const outDot = nx * mx + nz * mz;
    if (outDot < 0) { nx = -nx; ny = -ny; nz = -nz; }
    // re-flip vertex order so CCW matches the chosen normal
    const flip = outDot < 0;
    const start = base;
    push(a[0], a[1], a[2], nx, ny, nz, col);
    push(b[0], b[1], b[2], nx, ny, nz, col);
    push(c2[0], c2[1], c2[2], nx, ny, nz, col);
    push(d[0], d[1], d[2], nx, ny, nz, col);
    if (flip) indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
    else indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    base += 4;
  };
  // +Z side (outward +Z)
  quad([-hwBot, yB, hdBot], [hwBot, yB, hdBot], [hwTop, yT, hdTop], [-hwTop, yT, hdTop], c);
  // -Z side
  quad([hwBot, yB, -hdBot], [-hwBot, yB, -hdBot], [-hwTop, yT, -hdTop], [hwTop, yT, -hdTop], c);
  // +X side
  quad([hwBot, yB, hdBot], [hwBot, yB, -hdBot], [hwTop, yT, -hdTop], [hwTop, yT, hdTop], c);
  // -X side
  quad([-hwBot, yB, -hdBot], [-hwBot, yB, hdBot], [-hwTop, yT, hdTop], [-hwTop, yT, -hdTop], c);
  // top cap (normal +Y, slightly lighter)
  const tStart = base;
  push(-hwTop, yT, -hdTop, 0, 1, 0, ct);
  push(-hwTop, yT, hdTop, 0, 1, 0, ct);
  push(hwTop, yT, hdTop, 0, 1, 0, ct);
  push(hwTop, yT, -hdTop, 0, 1, 0, ct);
  indices.push(tStart, tStart + 1, tStart + 2, tStart, tStart + 2, tStart + 3);
  base += 4;
  // bottom cap
  const bStart = base;
  push(-hwBot, yB, hdBot, 0, -1, 0, c);
  push(-hwBot, yB, -hdBot, 0, -1, 0, c);
  push(hwBot, yB, -hdBot, 0, -1, 0, c);
  push(hwBot, yB, hdBot, 0, -1, 0, c);
  indices.push(bStart, bStart + 1, bStart + 2, bStart, bStart + 2, bStart + 3);
  base += 4;
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}

// Sphere (parametric). squashY compresses vertically (clouds).
export function sphereMesh(r, seg = 10, color = [0.5, 0.5, 0.5, 1], squashY = 1) {
  const rows = Math.max(4, Math.round(seg * 0.8));
  const cols = Math.max(8, seg * 2);
  const positions = [], normals = [], colors = [], indices = [];
  const c = color;
  for (let j = 0; j <= rows; j++) {
    const phi = (j / rows) * Math.PI;
    const y = Math.cos(phi) * r * squashY;
    const ring = Math.sin(phi) * r;
    for (let i = 0; i <= cols; i++) {
      const theta = (i / cols) * Math.PI * 2;
      const x = Math.cos(theta) * ring;
      const z = Math.sin(theta) * ring;
      positions.push(x, y, z);
      const nv = [Math.cos(theta) * Math.sin(phi), Math.cos(phi) / squashY, Math.sin(theta) * Math.sin(phi)];
      const nl = Math.hypot(nv[0], nv[1], nv[2]) || 1;
      normals.push(nv[0] / nl, nv[1] / nl, nv[2] / nl);
      colors.push(c[0], c[1], c[2], c[3] ?? 1);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const cc = a + cols + 1;
      const d = cc + 1;
      indices.push(a, b, d, a, d, cc);
    }
  }
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}

// Capsule along Y (cylinder + 2 hemispherical caps with rounded dome profile).
export function capsuleMesh(radius, length, seg = 10, color = [0.5, 0.5, 0.5, 1]) {
  const halfLen = length / 2;
  const cols = Math.max(8, seg * 2);
  const capRings = 4;
  const positions = [], normals = [], colors = [], indices = [];
  const c = color;
  const PUSH = (x, y, z, nx, ny, nz) => {
    positions.push(x, y, z); normals.push(nx, ny, nz);
    colors.push(c[0], c[1], c[2], c[3] ?? 1);
  };
  // SIDE: quad strips from -halfLen to +halfLen
  for (let i = 0; i < cols; i++) {
    const t0 = (i / cols) * Math.PI * 2, t1 = ((i + 1) / cols) * Math.PI * 2;
    PUSH(Math.cos(t0) * radius, -halfLen, Math.sin(t0) * radius, Math.cos(t0), 0, Math.sin(t0));
    PUSH(Math.cos(t1) * radius, -halfLen, Math.sin(t1) * radius, Math.cos(t1), 0, Math.sin(t1));
    PUSH(Math.cos(t1) * radius, halfLen, Math.sin(t1) * radius, Math.cos(t1), 0, Math.sin(t1));
    PUSH(Math.cos(t0) * radius, halfLen, Math.sin(t0) * radius, Math.cos(t0), 0, Math.sin(t0));
    const b = positions.length / 3 - 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // CAPS: pole vertex + rings from equator up (dome). Sign>0 = top, sign<0 = bottom.
  const buildCap = (sign) => {
    const baseY = sign * halfLen;
    const poleY = baseY + sign * radius;
    const poleIdx = positions.length / 3;
    PUSH(0, poleY, 0, 0, sign, 0);
    const eqStart = positions.length / 3;
    const ringCount = capRings; // rings m=0..ringCount-1, m=0 = equator (full radius)
    const ringStarts = [];
    for (let m = 0; m < ringCount; m++) {
      const phi = (m / ringCount) * (Math.PI / 2);
      const ringR = Math.cos(phi) * radius;
      const y = baseY + sign * Math.sin(phi) * radius;
      const start = positions.length / 3;
      for (let i = 0; i <= cols; i++) {
        const t = (i / cols) * Math.PI * 2;
        PUSH(Math.cos(t) * ringR, y, Math.sin(t) * ringR,
             Math.cos(t) * Math.cos(phi), sign * Math.sin(phi), Math.sin(t) * Math.cos(phi));
      }
      ringStarts.push(start);
    }
    // strip quads between consecutive rings
    for (let m = 0; m < ringCount - 1; m++) {
      const rA = ringStarts[m], rB = ringStarts[m + 1];
      for (let i = 0; i < cols; i++) {
        const a = rA + i, b = rA + i + 1, c2 = rB + i, d = rB + i + 1;
        if (sign > 0) indices.push(a, b, c2, b, d, c2);
        else indices.push(a, b, c2, c2, b, d);
      }
    }
    // pole fan connecting last ring to pole vertex
    const lastRing = ringStarts[ringCount - 1];
    if (sign > 0) {
      for (let i = 0; i < cols; i++) indices.push(poleIdx, lastRing + i + 1, lastRing + i);
    } else {
      for (let i = 0; i < cols; i++) indices.push(poleIdx, lastRing + i, lastRing + i + 1);
    }
  };
  buildCap(1);
  buildCap(-1);
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}

// Torus arc lying flat in XZ plane (axis Y). Arc from arcStart, length arcLen.
export function torusMesh(radius, tube, segArc = 16, segTube = 8, color = [0.5, 0.5, 0.5, 1], arcStart = 0, arcLen = Math.PI * 2) {
  const arcSteps = Math.max(3, Math.ceil(segArc * (arcLen / (Math.PI * 2))));
  const pos = [], nrm = [], col = [], idx = [];
  const steps = arcSteps + 1;
  for (let i = 0; i < steps; i++) {
    const a = arcStart + (i / arcSteps) * arcLen;
    const cx = Math.cos(a), cz = Math.sin(a);
    for (let j = 0; j <= segTube; j++) {
      const v = (j / segTube) * Math.PI * 2;
      const vv = Math.cos(v), vv2 = Math.sin(v);
      const rad = radius + tube * vv;
      pos.push(cx * rad, tube * vv2, cz * rad);
      nrm.push(cx * vv, vv2, cz * vv);
      col.push(color[0], color[1], color[2], color[3] ?? 1);
    }
  }
  const colsPerRing = segTube + 1;
  for (let i = 0; i < arcSteps; i++) {
    for (let j = 0; j < segTube; j++) {
      const a = i * colsPerRing + j;
      const b = a + 1;
      const c = a + colsPerRing;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  return makeMesh(pos, nrm, col, new Uint16Array(idx));
}

// Soft-edged elliptical disc for blob shadows: a radial grid
// whose alpha fades from the center outward.
export function softDiscMesh(radiusX, radiusZ, color = [0, 0, 0, 1], alphaCenter = 0.4, softness = 0.75, seg = 6) {
  const positions = [], normals = [], colors = [], indices = [];
  for (let j = 0; j <= seg; j++) {
    for (let i = 0; i <= seg; i++) {
      const u = (i / seg) * 2 - 1;
      const v = (j / seg) * 2 - 1;
      const r = Math.hypot(u, v);   // 0 center .. ~1.41 corners
      const fall = Math.max(0, 1 - Math.pow(r / 1.15, softness * 2.2));
      const mask = Math.max(0, 1 - Math.max(0, r - 1) * 1.4);
      const a = alphaCenter * fall * mask;
      positions.push(u * radiusX, 0, v * radiusZ);
      normals.push(0, 1, 0);
      colors.push(color[0], color[1], color[2], color[3] * a);
    }
  }
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i;
      const b = a + 1;
      const c = a + seg + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return makeMesh(positions, normals, colors, new Uint16Array(indices));
}
