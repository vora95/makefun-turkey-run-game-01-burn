// Seeded randomness (mulberry32) so every run and every screenshot is reproducible
// from its seed: no Math.random anywhere in the simulation.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(r, a, b) {
  return a + r() * (b - a);
}

export function pick(r, arr) {
  return arr[Math.floor(r() * arr.length)];
}

export function chance(r, p) {
  return r() < p;
}

// Deterministic 0..1 value from an integer (scenery placement by segment index).
export function hash1(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
