// ============================================================
// math.js — minimal, self-contained math toolkit.
// Column-major mat4 (matches WebGL uniform layout).
// All functions are pure — no allocations beyond plain arrays.
// ============================================================

export const vec3 = {
  make(x = 0, y = 0, z = 0) { return [x, y, z]; },
  add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
  scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
  dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
  cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  },
  len(a) { return Math.hypot(a[0], a[1], a[2]); },
  normalize(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  // deg -> rad
  rad(d) { return d * Math.PI / 180; },
  deg(r) { return r * 180 / Math.PI; },
};

export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

// --- mat4 (column-major, length-16 plain arrays) ----

export function mat4Identity() {
  return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
}

// C[c*4+r] = element (row r, col c) of A·B
export function mat4Mul(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

export function mat4Translate(x, y, z) {
  const m = mat4Identity();
  m[12] = x; m[13] = y; m[14] = z;
  return m;
}

export function mat4Scale(sx, sy, sz) {
  const m = mat4Identity();
  m[0] = sx; m[5] = sy; m[10] = sz;
  return m;
}

export function mat4RotX(t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1];
}

export function mat4RotY(t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [c,0,s,0, 0,1,0,0, -s,0,c,0, 0,0,0,1];
}

export function mat4RotZ(t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];
}

// R = RotY(yaw) * RotX(pitch) * RotZ(roll)
export function mat4RotXYZ(yaw = 0, pitch = 0, roll = 0) {
  return mat4Mul(mat4RotY(yaw), mat4Mul(mat4RotX(pitch), mat4RotZ(roll)));
}

export function mat4Model(x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = 1, sz = 1) {
  return mat4Mul(
    mat4Translate(x, y, z),
    mat4Mul(
      mat4RotXYZ(yaw, pitch, roll),
      mat4Scale(sx, sy, sz)
    )
  );
}

export function mat4Perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Array(16).fill(0);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = 2 * far * near / (near - far);
  return m;
}

export function mat4LookAt(eye, center, up) {
  const f = vec3.normalize(vec3.sub(center, eye));
  const right = vec3.normalize(vec3.cross(f, up));
  const trueUp = vec3.cross(right, f);
  // column-major: m[c*4+r] = element (row r, col c)
  const m = new Array(16).fill(0);
  m[0] = right[0];   m[1] = trueUp[0]; m[2] = -f[0]; m[3] = 0;
  m[4] = right[1];   m[5] = trueUp[1]; m[6] = -f[1]; m[7] = 0;
  m[8] = right[2];   m[9] = trueUp[2]; m[10] = -f[2]; m[11] = 0;
  m[12] = -(right[0] * eye[0] + right[1] * eye[1] + right[2] * eye[2]);
  m[13] = -(trueUp[0] * eye[0] + trueUp[1] * eye[1] + trueUp[2] * eye[2]);
  m[14] = f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2];
  m[15] = 1;
  return m;
}

export function mat4MultiplyVec3(m, v) {
  return [
    m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
    m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
    m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
  ];
}

export function vec3Forward(yaw, pitch = 0) {
  // forward = RotY(yaw) * (0, sin(pitch), -cos(pitch))
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [sy * cp, sp, -cy * cp];
}
