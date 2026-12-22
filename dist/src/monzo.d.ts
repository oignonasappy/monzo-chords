import type { ChordMetrics, ExpandedNote, FullMonzo, OddMonzo, QuantizedPitch, Rational } from './types.js';
/** Odd prime basis for 2-free monzos: index 0 = prime 3. */
export declare const ODD_PRIMES: readonly number[];
export declare const LOG2_ODD_PRIMES: readonly number[];
export declare function trimMonzo(vec: OddMonzo): OddMonzo;
export declare function addMonzo(a: OddMonzo, b: OddMonzo): OddMonzo;
export declare function subMonzo(a: OddMonzo, b: OddMonzo): OddMonzo;
/** Exact odd product P(m) = prod p_i^{e_i} (already coprime and free of prime 2). */
export declare function monzoOddProduct(vec: OddMonzo): Rational;
export declare function monzoLog2Odd(vec: OddMonzo): number;
export declare function fullMonzoToRational(monzo: FullMonzo): Rational;
export declare function fullMonzoToLog2(monzo: FullMonzo): number;
/**
 * Exact integer e2 such that oddFrac * 2^e2 lies in [1, 2).
 * Uses BigInt comparisons to eliminate floating-point boundary drift.
 */
export declare function normalizeOctaveE2(oddFrac: Rational, log2Odd: number): number;
/** Minimal integer e2 such that oddFrac * 2^e2 > prevFrac. */
export declare function minE2StrictlyAbove(oddFrac: Rational, log2Odd: number, prevFrac: Rational, prevLog2: number): number;
/** Maximal integer e2 such that oddFrac * 2^e2 < prevFrac. */
export declare function maxE2StrictlyBelow(oddFrac: Rational, log2Odd: number, prevFrac: Rational, prevLog2: number): number;
/**
 * Patent Val quantization of a full monzo into N-EDO steps.
 * Linear dot product <val | monzo> accumulates each prime's step count,
 * naturally tempering out commas supported by the EDO's patent val.
 */
export declare function quantizePatentVal(monzo: FullMonzo, edo: number, baseHz: number): QuantizedPitch;
/** Compute Extended Frequency Ratio (EFR) and pairwise odd-limit of ascending sounding notes. */
export declare function computeChordMetrics(soundingAsc: readonly ExpandedNote[]): ChordMetrics;
//# sourceMappingURL=monzo.d.ts.map