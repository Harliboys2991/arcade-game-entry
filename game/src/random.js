// A tiny seeded random generator (mulberry32) so a screenshot staged
// with ?seed=7 always stages the same reef, and the game itself can
// run unseeded from the clock.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRandom(seed) {
  if (seed === undefined || seed === null) {
    return { next: Math.random, range: (lo, hi) => lo + Math.random() * (hi - lo), pick: (arr) => arr[Math.floor(Math.random() * arr.length)] };
  }
  const next = mulberry32(seed);
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}
