/**
 * Exact positive rational number represented with arbitrary-precision BigInt.
 * Invariant: d > 0n and gcd(|n|, d) === 1n.
 */
export interface Rational {
    readonly n: bigint;
    readonly d: bigint;
}
/** 2-free monzo vector: exponents for odd primes [3, 5, 7, 11, 13, ...]. */
export type OddMonzo = readonly number[];
/** Full monzo including the prime-2 (octave) exponent. */
export interface FullMonzo {
    readonly e2: number;
    readonly odd: OddMonzo;
}
export type RowPrefix = '' | '/' | '>' | '~/' | '~>' | '@';
export type NoteRole = 'anchor' | 'virtual-anchor' | 'upper' | 'lower' | 'bass' | 'fixed-upper' | 'fixed-bass';
export interface OriginSpec {
    readonly hz: number;
    readonly label: string;
    readonly raw: string;
}
export interface QuantizedPitch {
    readonly edo: number;
    readonly steps: number;
    readonly quantizedLog2: number;
    readonly errorCents: number;
    readonly hz: number;
}
export interface ExpandedNote {
    readonly lineNo: number;
    readonly raw: string;
    readonly prefix: RowPrefix;
    readonly vec: OddMonzo;
    readonly octStr: string;
    readonly octMod: number;
    readonly role: NoteRole;
    readonly isAnchor: boolean;
    readonly isVirtual: boolean;
    readonly isRelativeMove: boolean;
    readonly isAbsoluteFixed: boolean;
    readonly baseHz: number;
    /** Full monzo relative to the current absolute baseHz. */
    readonly global: FullMonzo;
    readonly globalFrac: Rational;
    readonly globalLog2: number;
    readonly globalCents: number;
    /** Full monzo relative to the current active tonic (1/1). */
    readonly tonic: FullMonzo;
    readonly tonicFrac: Rational;
    readonly tonicLog2: number;
    readonly tonicCents: number;
    /** Ratio relative to this chord's local anchor. */
    readonly relFrac: Rational;
    readonly relLog2: number;
    readonly relCents: number;
    /** Exact Just Intonation frequency in Hz. */
    readonly hz: number;
    /** Optional Patent Val EDO quantization when `options.edo` > 0. */
    readonly quantized?: QuantizedPitch;
}
export interface ChordMetrics {
    readonly efr: string;
    readonly oddLimit: bigint;
}
export interface DurationSpec {
    readonly numerator: number;
    readonly denominator: number;
    /** Fraction of a whole note (4 quarter-note beats), e.g. 1/2 = 0.5, 1/4 = 0.25. */
    readonly value: number;
    readonly label: string;
}
export interface ChordBlock {
    readonly kind: 'chord';
    readonly index: number;
    /** Title from the immediately preceding `#` comment line, or `""` if none. */
    readonly title: string;
    /** Optional sticky duration override from a `:N/D` extension directive (whole-note fraction). */
    readonly duration?: DurationSpec;
    readonly anchorIdx: number;
    readonly maxDim: number;
    /** Rows in visual text order (top = highest, bottom = lowest). */
    readonly rows: readonly ExpandedNote[];
    /** Sounding (non-virtual) notes sorted ascending by pitch. */
    readonly soundingAsc: readonly ExpandedNote[];
    readonly metrics: ChordMetrics;
    readonly anchorTonicFrac: Rational;
    readonly anchorGlobalFrac: Rational;
    readonly tonicFracFromInit: Rational;
    readonly tonicHz: number;
    readonly baseHz: number;
}
export interface TonicEvent {
    readonly kind: 'tonic-event';
    readonly lineNo: number;
    readonly raw: string;
    /** Title from the immediately preceding `#` comment line, or `""` if none. */
    readonly title: string;
    readonly mode: 'absolute' | 'origin' | 'tonic' | 'prev';
    readonly description: string;
    readonly hz: number;
    readonly globalFrac: Rational;
    readonly globalMonzo?: FullMonzo;
}
export type TimelineItem = ChordBlock | TonicEvent;
export interface ParseDiagnostic {
    readonly lineNo: number;
    readonly severity: 'error' | 'warning';
    readonly message: string;
}
export interface ParseOptions {
    /** Override default initial origin when source does not start with `!` (e.g. "C4", "A4", 261.626). */
    readonly defaultOrigin?: string | number;
    /** If positive integer, attach Patent Val EDO quantization to every note. */
    readonly edo?: number;
}
export interface MonzoDocument {
    readonly origin: OriginSpec;
    readonly items: readonly TimelineItem[];
    readonly chords: readonly ChordBlock[];
    readonly diagnostics: readonly ParseDiagnostic[];
    readonly edo?: number;
}
export interface KatexOptions {
    readonly includeTitleComments?: boolean;
}
export interface ExportOptions {
    /** 0 or omitted = Exact JI dynamic scale; > 0 = N-EDO Patent Val quantization. */
    readonly edo?: number;
    /** Tempo for generated Standard MIDI File (default: 120). */
    readonly bpm?: number;
    /** Default quarter notes per chord in SMF when chord has no `:N/D` duration (default: 2 = 1/2 note). */
    readonly beatsPerChord?: number;
    /** Optional per-chord quarter-note durations overriding `beatsPerChord`. */
    readonly chordBeats?: readonly number[];
    /** MIDI velocity 1..127 (default: 92). */
    readonly velocity?: number;
}
export interface ExportBundle {
    readonly mode: 'exact-ji' | 'edo';
    readonly modeLabel: string;
    readonly uniqueCount: number;
    readonly scl: string;
    readonly ascl: string;
    readonly midi: Uint8Array;
    readonly mappingSummary: string;
    readonly chordMidiNotes: readonly (readonly number[])[];
}
//# sourceMappingURL=types.d.ts.map