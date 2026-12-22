import type { Rational } from './types.js';
export declare const ONE: Rational;
export declare const TWO: Rational;
export declare function bigAbs(x: bigint): bigint;
export declare function bigGcd(a: bigint, b: bigint): bigint;
export declare function bigLcm(a: bigint, b: bigint): bigint;
export declare function reduceRational(n: bigint, d: bigint): Rational;
export declare function mulRational(a: Rational, b: Rational): Rational;
export declare function divRational(a: Rational, b: Rational): Rational;
export declare function cmpRational(a: Rational, b: Rational): -1 | 0 | 1;
export declare function pow2Rational(frac: Rational, e2: number): Rational;
export declare function formatRational(frac: Rational): string;
export declare function formatSignedCents(cents: number, digits?: number): string;
//# sourceMappingURL=rational.d.ts.map