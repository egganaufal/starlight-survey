// A small seeded random number generator (mulberry32): the same seed builds
// the same star system, which is what makes the game fair and the screenshot
// scenes repeatable.

export function createRandom(seed) {
  let a = (seed | 0) >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a seeded generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] from a seeded generator. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item from a list, by seeded draw. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A deterministic 32-bit hash of a short string, for per-object seeds. */
export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
