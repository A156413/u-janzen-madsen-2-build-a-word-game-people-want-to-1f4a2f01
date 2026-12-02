// A tiny seeded random source (mulberry32): the same seed always deals the same
// board, so a screenshot staged with ?seed=1 renders the same frame every time.

/** @param {number} seed any integer; returns a function giving [0, 1) values. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from the given random source. */
export function randInt(random, n) {
  return Math.floor(random() * n);
}

/** One element of `items`, picked by the given random source. */
export function pick(random, items) {
  return items[randInt(random, items.length)];
}
