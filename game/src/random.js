// A small seeded random number generator (mulberry32): the same seed gives the same world,
// which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a random function. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from a random function. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of an array, picked by a random function. */
export function pick(random, array) {
  return array[Math.floor(random() * array.length)];
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distanceSquared(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
