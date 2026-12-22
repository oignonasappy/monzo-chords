import type { Rational } from './types.js';

export const ONE: Rational = Object.freeze({ n: 1n, d: 1n });
export const TWO: Rational = Object.freeze({ n: 2n, d: 1n });

export function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

export function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function bigLcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (bigAbs(a) / bigGcd(a, b)) * bigAbs(b);
}

export function reduceRational(n: bigint, d: bigint): Rational {
  if (d === 0n) {
    throw new RangeError('Rational denominator cannot be zero');
  }
  const sign = d < 0n ? -1n : 1n;
  const sn = n * sign;
  const sd = d * sign;
  const g = bigGcd(sn, sd);
  return { n: sn / g, d: sd / g };
}

export function mulRational(a: Rational, b: Rational): Rational {
  return reduceRational(a.n * b.n, a.d * b.d);
}

export function divRational(a: Rational, b: Rational): Rational {
  return reduceRational(a.n * b.d, a.d * b.n);
}

export function cmpRational(a: Rational, b: Rational): -1 | 0 | 1 {
  const lhs = a.n * b.d;
  const rhs = b.n * a.d;
  if (lhs < rhs) return -1;
  if (lhs > rhs) return 1;
  return 0;
}

export function pow2Rational(frac: Rational, e2: number): Rational {
  if (e2 === 0) return frac;
  if (e2 > 0) return reduceRational(frac.n * (1n << BigInt(e2)), frac.d);
  return reduceRational(frac.n, frac.d * (1n << BigInt(-e2)));
}

export function formatRational(frac: Rational): string {
  return `${frac.n}/${frac.d}`;
}

export function formatSignedCents(cents: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round(cents * factor) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  const sign = safe > 0 ? '+' : '';
  return `${sign}${safe.toFixed(digits)}¢`;
}
