import { SymbolType } from '../types/game';

export const DIE_FACES: readonly SymbolType[] = [
  'HEALTH',
  'KNOWLEDGE',
  'RELATIONSHIP',
  'MONEY',
  'GOOD_LUCK',
  'BAD_LUCK',
];

/**
 * Deterministic Mulberry32 PRNG step returning [nextState, floatIn01].
 */
export function nextRand(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const val = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [nextState, val];
}

export function shuffleDeterministic<T>(items: readonly T[], rngState: number): [T[], number] {
  const arr = [...items];
  let s = rngState;
  for (let i = arr.length - 1; i > 0; i--) {
    let r: number;
    [s, r] = nextRand(s);
    const j = Math.floor(r * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [arr, s];
}

export function rollDieFace(rngState: number): [SymbolType, number, number] {
  const [s1, r1] = nextRand(rngState);
  const [s2, r2] = nextRand(s1);
  const face = DIE_FACES[Math.floor(r1 * DIE_FACES.length)];
  const tilt = Math.round((r2 * 12 - 6) * 10) / 10;
  return [face, tilt, s2];
}
