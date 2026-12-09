// Seeded value noise (1D/2D) with fractal Brownian motion.
function hash2(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2246822519) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

const fade = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function noise1(x: number, seed: number): number {
  const i = Math.floor(x)
  const f = x - i
  return lerp(hash2(i, 0, seed), hash2(i + 1, 0, seed), fade(f))
}

export function noise2(x: number, y: number, seed: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = fade(x - ix)
  const fy = fade(y - iy)
  const a = hash2(ix, iy, seed)
  const b = hash2(ix + 1, iy, seed)
  const c = hash2(ix, iy + 1, seed)
  const d = hash2(ix + 1, iy + 1, seed)
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy)
}

export function fbm1(x: number, seed: number, oct = 4): number {
  let amp = 1
  let freq = 1
  let sum = 0
  let norm = 0
  for (let o = 0; o < oct; o++) {
    sum += noise1(x * freq, seed + o * 101) * amp
    norm += amp
    amp *= 0.5
    freq *= 2
  }
  return sum / norm
}

export function fbm2(x: number, y: number, seed: number, oct = 3): number {
  let amp = 1
  let freq = 1
  let sum = 0
  let norm = 0
  for (let o = 0; o < oct; o++) {
    sum += noise2(x * freq, y * freq, seed + o * 131) * amp
    norm += amp
    amp *= 0.5
    freq *= 2
  }
  return sum / norm
}

export const rand2 = hash2
