/** Small deterministic PRNG. Domain code must receive a seed; never use Math.random(). */
export interface RandomSource {
  next(): number;
}

export function createRandomSource(seed: number): RandomSource {
  let state = seed >>> 0;

  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    },
  };
}

/** Stable seed derivation keeps one franchise/player stream isolated from others. */
export function deriveSeed(rootSeed: number, ...parts: string[]): number {
  let hash = rootSeed >>> 0;
  for (const part of parts) {
    for (let index = 0; index < part.length; index += 1) {
      hash ^= part.charCodeAt(index);
      hash = Math.imul(hash, 16_777_619) >>> 0;
    }
    hash ^= 0xff;
    hash = Math.imul(hash, 16_777_619) >>> 0;
  }
  return hash >>> 0;
}
