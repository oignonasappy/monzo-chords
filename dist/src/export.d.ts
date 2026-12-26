import type { ExportBundle, ExportOptions, MonzoDocument } from './types.js';
/**
 * Encode a list of chord MIDI note arrays into a raw Standard MIDI File (Format 0, 1 track, 480 TPQN).
 * Zero external dependencies — direct Uint8Array binary serialization.
 */
export declare function encodeStandardMidi(chordMidiNotes: readonly (readonly number[])[], options?: Pick<ExportOptions, 'bpm' | 'beatsPerChord' | 'chordBeats' | 'velocity'>): Uint8Array;
/**
 * Export a parsed MonzoDocument to Ableton Live 12 (.ascl), Scala (.scl), and Standard MIDI (.mid).
 * - When `edo` is omitted or 0: collects all unique sounding pitches and builds an Exact JI dynamic scale (up to 128 notes).
 * - When `edo > 0`: builds a standard N-EDO scale and maps notes using Patent Val quantization.
 */
export declare function exportTuningAndMidi(doc: MonzoDocument, options?: ExportOptions): ExportBundle;
//# sourceMappingURL=export.d.ts.map