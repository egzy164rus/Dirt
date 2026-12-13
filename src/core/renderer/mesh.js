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
