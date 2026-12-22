import {
  ONE,
  TWO,
  bigGcd,
  bigLcm,
  cmpRational,
  pow2Rational,
  reduceRational,
} from './rational.js';
import type {
  ChordMetrics,
  ExpandedNote,
  FullMonzo,
  OddMonzo,
  QuantizedPitch,
  Rational,
} from './types.js';

/** Odd prime basis for 2-free monzos: index 0 = prime 3. */
export const ODD_PRIMES: readonly number[] = Object.freeze([
  3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73,
]);

export const LOG2_ODD_PRIMES: readonly number[] = Object.freeze(
  ODD_PRIMES.map((p) => Math.log2(p)),
);

export function trimMonzo(vec: OddMonzo): OddMonzo {
  let end = vec.length;
  while (end > 0 && (vec[end - 1] ?? 0) === 0) {
    end -= 1;
  }
  return vec.slice(0, end);
}

export function addMonzo(a: OddMonzo, b: OddMonzo): OddMonzo {
  const len = Math.max(a.length, b.length);
  const out: number[] = new Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  }
  return trimMonzo(out);
}

export function subMonzo(a: OddMonzo, b: OddMonzo): OddMonzo {
  const len = Math.max(a.length, b.length);
  const out: number[] = new Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  }
  return trimMonzo(out);
}

/** Exact odd product P(m) = prod p_i^{e_i} (already coprime and free of prime 2). */
export function monzoOddProduct(vec: OddMonzo): Rational {
  let n = 1n;
  let d = 1n;
  for (let i = 0; i < vec.length; i++) {
    const e = vec[i] ?? 0;
    if (e === 0) continue;
    const prime = ODD_PRIMES[i];
    if (prime === undefined) {
      throw new RangeError(`Monzo dimension ${i + 1} exceeds supported odd primes (${ODD_PRIMES.length})`);
    }
    const p = BigInt(prime);
    if (e > 0) n *= p ** BigInt(e);
    else d *= p ** BigInt(-e);
  }
  return { n, d };
}

export function monzoLog2Odd(vec: OddMonzo): number {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) {
    const e = vec[i] ?? 0;
    if (e === 0) continue;
    const lp = LOG2_ODD_PRIMES[i];
    if (lp === undefined) {
      throw new RangeError(`Monzo dimension ${i + 1} exceeds supported odd primes (${ODD_PRIMES.length})`);
    }
    sum += e * lp;
  }
  return sum;
}

export function fullMonzoToRational(monzo: FullMonzo): Rational {
  return pow2Rational(monzoOddProduct(monzo.odd), monzo.e2);
}

export function fullMonzoToLog2(monzo: FullMonzo): number {
  return monzo.e2 + monzoLog2Odd(monzo.odd);
}

/**
 * Exact integer e2 such that oddFrac * 2^e2 lies in [1, 2).
 * Uses BigInt comparisons to eliminate floating-point boundary drift.
 */
export function normalizeOctaveE2(oddFrac: Rational, log2Odd: number): number {
  let e2 = -Math.floor(log2Odd);
  let r = pow2Rational(oddFrac, e2);
  while (cmpRational(r, ONE) < 0) {
    e2 += 1;
    r = pow2Rational(oddFrac, e2);
  }
  while (cmpRational(r, TWO) >= 0) {
    e2 -= 1;
    r = pow2Rational(oddFrac, e2);
  }
  return e2;
}

/** Minimal integer e2 such that oddFrac * 2^e2 > prevFrac. */
export function minE2StrictlyAbove(
  oddFrac: Rational,
  log2Odd: number,
  prevFrac: Rational,
  prevLog2: number,
): number {
  let e2 = Math.floor(prevLog2 - log2Odd) + 1;
  while (cmpRational(pow2Rational(oddFrac, e2), prevFrac) <= 0) {
    e2 += 1;
  }
  while (cmpRational(pow2Rational(oddFrac, e2 - 1), prevFrac) > 0) {
    e2 -= 1;
  }
  return e2;
}

/** Maximal integer e2 such that oddFrac * 2^e2 < prevFrac. */
export function maxE2StrictlyBelow(
  oddFrac: Rational,
  log2Odd: number,
  prevFrac: Rational,
  prevLog2: number,
): number {
  let e2 = Math.ceil(prevLog2 - log2Odd) - 1;
  while (cmpRational(pow2Rational(oddFrac, e2), prevFrac) >= 0) {
    e2 -= 1;
  }
  while (cmpRational(pow2Rational(oddFrac, e2 + 1), prevFrac) < 0) {
    e2 += 1;
  }
  return e2;
}

/**
 * Patent Val quantization of a full monzo into N-EDO steps.
 * Linear dot product <val | monzo> accumulates each prime's step count,
 * naturally tempering out commas supported by the EDO's patent val.
 */
export function quantizePatentVal(
  monzo: FullMonzo,
  edo: number,
  baseHz: number,
): QuantizedPitch {
  if (!Number.isInteger(edo) || edo <= 0) {
    throw new RangeError(`EDO must be a positive integer, got ${edo}`);
  }
  const exactLog2 = fullMonzoToLog2(monzo);
  let steps = monzo.e2 * edo;
  for (let i = 0; i < monzo.odd.length; i++) {
    const e = monzo.odd[i] ?? 0;
    if (e === 0) continue;
    const lp = LOG2_ODD_PRIMES[i];
    if (lp === undefined) {
      throw new RangeError(`Monzo dimension ${i + 1} exceeds supported odd primes`);
    }
    const primeStep = Math.round(edo * lp);
    steps += e * primeStep;
  }
  const quantizedLog2 = steps / edo;
  return {
    edo,
    steps,
    quantizedLog2,
    errorCents: (quantizedLog2 - exactLog2) * 1200,
    hz: baseHz * 2 ** quantizedLog2,
  };
}

/** Compute Extended Frequency Ratio (EFR) and pairwise odd-limit of ascending sounding notes. */
export function computeChordMetrics(soundingAsc: readonly ExpandedNote[]): ChordMetrics {
  if (soundingAsc.length === 0) {
    return { efr: '—', oddLimit: 1n };
  }
  const fracs = soundingAsc.map((n) => n.tonicFrac);
  let lcmD = 1n;
  for (const f of fracs) {
    lcmD = bigLcm(lcmD, f.d);
  }
  let ints = fracs.map((f) => f.n * (lcmD / f.d));
  let g = ints[0] ?? 1n;
  for (let i = 1; i < ints.length; i++) {
    g = bigGcd(g, ints[i] ?? 1n);
  }
  ints = ints.map((x) => x / g);

  let maxOdd = 1n;
  for (let i = 0; i < ints.length; i++) {
    const aInt = ints[i] ?? 1n;
    for (let j = i + 1; j < ints.length; j++) {
      const bInt = ints[j] ?? 1n;
      const rf = reduceRational(bInt, aInt);
      let a = rf.n;
      let b = rf.d;
      while (a % 2n === 0n) a /= 2n;
      while (b % 2n === 0n) b /= 2n;
      if (a > maxOdd) maxOdd = a;
      if (b > maxOdd) maxOdd = b;
    }
  }

  return {
    efr: ints.map((x) => x.toString()).join(':'),
    oddLimit: maxOdd,
  };
}
