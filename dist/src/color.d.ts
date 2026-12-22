export declare const TAU: number;
/**
 * Octave-equivalent pitch-class hue angle (in radians) for a prime harmonic `p`.
 * Formula: `2π * log2(p)` (i.e. `τ * log2(p)`), mapping 1 octave to 1 full hue revolution.
 */
export declare function getPrimeHueRad(prime: number, hueBaseDeg?: number): number;
/**
 * Octave-equivalent pitch-class hue angle (in degrees, `[0, 360)`) for a prime harmonic `p`.
 * Formula: `(hueBaseDeg + 360 * log2(p)) mod 360`.
 */
export declare function getPrimeHueDeg(prime: number, hueBaseDeg?: number): number;
/** Convenience helper using the 0-based odd-prime column index (0 => 3, 1 => 5, 2 => 7, ...). */
export declare function getOddPrimeColHueDeg(primeColIdx: number, hueBaseDeg?: number): number;
export interface PrimeHueEntry {
    readonly prime: number;
    readonly hueDeg: number;
    readonly hueRad: number;
}
/** Generate a palette of octave-equivalent prime hues for the first `count` odd primes. */
export declare function getPrimeHuePalette(count?: number, hueBaseDeg?: number): readonly PrimeHueEntry[];
//# sourceMappingURL=color.d.ts.map