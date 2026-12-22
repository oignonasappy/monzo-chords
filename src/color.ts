import { ODD_PRIMES } from './monzo.js';

export const TAU = 2 * Math.PI;

/**
 * Octave-equivalent pitch-class hue angle (in radians) for a prime harmonic `p`.
 * Formula: `2π * log2(p)` (i.e. `τ * log2(p)`), mapping 1 octave to 1 full hue revolution.
 */
export function getPrimeHueRad(prime: number, hueBaseDeg = 0): number {
  if (prime <= 0) {
    throw new RangeError(`Prime harmonic must be positive, got ${prime}`);
  }
  const baseRad = (hueBaseDeg * Math.PI) / 180;
  const raw = baseRad + TAU * Math.log2(prime);
  return ((raw % TAU) + TAU) % TAU;
}

/**
 * Octave-equivalent pitch-class hue angle (in degrees, `[0, 360)`) for a prime harmonic `p`.
 * Formula: `(hueBaseDeg + 360 * log2(p)) mod 360`.
 */
export function getPrimeHueDeg(prime: number, hueBaseDeg = 0): number {
  if (prime <= 0) {
    throw new RangeError(`Prime harmonic must be positive, got ${prime}`);
  }
  const deg = hueBaseDeg + 360 * Math.log2(prime);
  return ((deg % 360) + 360) % 360;
}

/** Convenience helper using the 0-based odd-prime column index (0 => 3, 1 => 5, 2 => 7, ...). */
export function getOddPrimeColHueDeg(primeColIdx: number, hueBaseDeg = 0): number {
  const prime = ODD_PRIMES[primeColIdx];
  if (prime === undefined) {
    throw new RangeError(`Unsupported odd-prime column index: ${primeColIdx}`);
  }
  return getPrimeHueDeg(prime, hueBaseDeg);
}

export interface PrimeHueEntry {
  readonly prime: number;
  readonly hueDeg: number;
  readonly hueRad: number;
}

/** Generate a palette of octave-equivalent prime hues for the first `count` odd primes. */
export function getPrimeHuePalette(count = 6, hueBaseDeg = 0): readonly PrimeHueEntry[] {
  const n = Math.max(0, Math.min(count, ODD_PRIMES.length));
  const entries: PrimeHueEntry[] = [];
  for (let i = 0; i < n; i++) {
    const prime = ODD_PRIMES[i]!;
    entries.push({
      prime,
      hueDeg: getPrimeHueDeg(prime, hueBaseDeg),
      hueRad: getPrimeHueRad(prime, hueBaseDeg),
    });
  }
  return entries;
}
