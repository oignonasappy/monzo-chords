import type { MonzoDocument, OriginSpec, ParseOptions } from './types.js';
export declare const DEFAULT_ORIGIN: OriginSpec;
/**
 * Parse an absolute origin token such as `C4`, `A4`, `F#3`, `Bb4`, `261.626`, or `440Hz`.
 * Leading `!` is optional.
 */
export declare function parseAbsoluteOrigin(token: string | number): OriginSpec | null;
/**
 * Parse a `monzo-chords` plaintext document into an exact, deterministic AST
 * with BigInt ratios, monotonic octave expansion, tonic resets, and optional Patent Val EDO quantization.
 */
export declare function parseMonzoChords(source: string, options?: ParseOptions): MonzoDocument;
//# sourceMappingURL=parser.d.ts.map