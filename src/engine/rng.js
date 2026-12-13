// ============================================================
// rng.js — seeded deterministic RNG + value noise.
// Object permanence: the world is reproducible from a seed.
// ============================================================

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Coarse hash for a lattice point — used by value noise.
function hash2(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 974634961) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Smooth value noise in [-1, 1] via bilinear interpolation.
function smoothInterp(a, b, t) {
  const s = t * t * (3 - 2 * t);
  return a + (b - a) * s;
}

export function valueNoise2(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  const ab = smoothInterp(a, b, fx);
  const cd = smoothInterp(c, d, fx);
  return (smoothInterp(ab, cd, fz) * 2 - 1);
}

// fBm — a few octaves of value noise, scaled to roughly [-1, 1].
export function fbm2(x, z, seed, octaves = 3) {
  let sum = 0, amp = 0.55, freq = 1, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2(x * freq, z * freq, seed + i * 101) * amp;
    total += amp;
    amp *= 0.5; freq *= 2.03;
  }
  return sum / total;
}
