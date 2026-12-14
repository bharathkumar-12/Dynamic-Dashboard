/** Small seeded PRNG so the demo dataset is identical on every load. */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

/** Binomial draw by summing Bernoulli trials (n is at most a few dozen here). */
export function binomial(rng, n, p) {
  if (n <= 0 || p <= 0) return 0
  if (p >= 1) return n
  let k = 0
  for (let i = 0; i < n; i++) if (rng() < p) k++
  return k
}

export function pick(rng, items, weights) {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]
    if (r < 0) return items[i]
  }
  return items[items.length - 1]
}
