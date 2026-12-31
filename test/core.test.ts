import assert from 'node:assert/strict';
import test from 'node:test';
import {
  exportTuningAndMidi,
  formatRational,
  getPrimeHueDeg,
  parseMonzoChords,
  quantizePatentVal,
  renderKatexDetailTables,
  renderKatexFullMonzoStack,
  renderKatexMatrix,
} from '../src/index.js';

test('draft 3 chords: E minor, G harmonic 7th, and AhChyScyFuzi / Chy', () => {
  const src = `!C4

# E minor triad
|1>
|1 -1>
/|0 1>

# G harmonic seventh
|0 0 1>
|1>
|0 1>
/|1>

# 'Ah - Chy fa AhChyScyFuzi
|2>
|-1 0 0 1>
/|>
|1>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords.length, 3);

  const [em, g7, fuzi] = doc.chords;
  assert.equal(em!.metrics.efr, '10:12:15');
  assert.deepEqual(
    em!.rows.map((r) => formatRational(r.tonicFrac)),
    ['15/8', '3/2', '5/4'],
  );

  assert.equal(g7!.metrics.efr, '4:5:6:7');
  assert.deepEqual(
    g7!.rows.map((r) => formatRational(r.tonicFrac)),
    ['21/8', '9/4', '15/8', '3/2'],
  );

  assert.equal(fuzi!.metrics.efr, '9:12:22:27');
  assert.deepEqual(
    fuzi!.rows.map((r) => formatRational(r.tonicFrac)),
    ['9/4', '11/6', '1/1', '3/4'],
  );
});

test('unified [1, 2) upward rule for / and > plus explicit octave modifiers', () => {
  const src = `!C4

# Subdominant /|-1> must go UP to 4/3
|1>
/|-1>

# >|1> goes UP by 3/2 -> 2/1
|1>
>|1>

# >|2 0 0 -1> goes UP by 18/11 -> 36/11
|1>
>|2 0 0 -1>

# Explicit downward shift with -
|1>
/|-1>-`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.deepEqual(
    doc.chords.map((c) => formatRational(c.anchorTonicFrac)),
    ['4/3', '2/1', '36/11', '2/3'],
  );
});

test('tonic reset / modulation preserves exact BigInt ratios', () => {
  const src = `!C4

|1>
/|>

!/|-2 0 0 1>

|1>
/|>

|1>
/|1>

!>|>

|1>
/|>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords.length, 4);
  assert.equal(doc.items.filter((i) => i.kind === 'tonic-event').length, 2);

  // Chord #2 is 1/1 in new tonic, 11/9 globally
  assert.equal(formatRational(doc.chords[1]!.anchorTonicFrac), '1/1');
  assert.equal(formatRational(doc.chords[1]!.anchorGlobalFrac), '11/9');

  // Chord #4 promoted previous dominant (11/6) to new tonic 1/1
  assert.equal(formatRational(doc.chords[3]!.anchorTonicFrac), '1/1');
  assert.equal(formatRational(doc.chords[3]!.anchorGlobalFrac), '11/6');
});

test('!@|m> sets tonic directly relative to absolute origin (e.g. !@|> returns to 1/1)', () => {
  const src = `!C4

|1>
/|>

!/|1>

|1>
/|>

!@|0 1>

|1>
/|>

!@|>

|1>
/|>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords.length, 4);
  assert.equal(formatRational(doc.chords[1]!.anchorGlobalFrac), '3/2');
  // !@|0 1> jumps directly to 5/4 relative to initial C4 (not 3/2 * 5/4)
  assert.equal(formatRational(doc.chords[2]!.anchorTonicFrac), '1/1');
  assert.equal(formatRational(doc.chords[2]!.anchorGlobalFrac), '5/4');
  // !@|> returns directly to initial 1/1 (C4)
  assert.equal(formatRational(doc.chords[3]!.anchorTonicFrac), '1/1');
  assert.equal(formatRational(doc.chords[3]!.anchorGlobalFrac), '1/1');
});

test('virtual anchor (~>) and fixed pedal (@) work cleanly', () => {
  const src = `!C4

|1>
|1 0 0 -1>
~>|1>-
@|>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  const ch = doc.chords[0]!;
  assert.equal(ch.rows.length, 4);
  // Virtual anchor is excluded from soundingAsc
  assert.equal(ch.soundingAsc.length, 3);
  assert.equal(formatRational(ch.rows[2]!.tonicFrac), '3/4');
  assert.equal(ch.rows[2]!.isVirtual, true);
  // Fixed @|> below 3/4 resolves strictly below to 1/2
  assert.equal(formatRational(ch.rows[3]!.tonicFrac), '1/2');
});

test('Patent Val EDO quantization tempers out syntonic comma 81/80 in 12-EDO and 31-EDO', () => {
  // 81/80 = [-4, 4, -1>
  const q12 = quantizePatentVal({ e2: -4, odd: [4, -1] }, 12, 261.625565);
  assert.equal(q12.steps, 0);

  const q31 = quantizePatentVal({ e2: -4, odd: [4, -1] }, 31, 261.625565);
  assert.equal(q31.steps, 0);

  // In 53-EDO, syntonic comma is 1 step (not tempered out)
  const q53 = quantizePatentVal({ e2: -4, odd: [4, -1] }, 53, 261.625565);
  assert.equal(q53.steps, 1);
});

test('13-limit progression & 16-note SUHMML polychord + exports', () => {
  const src = `!C4

|0 0 0 0 1>
|0 0 0 1>
|0 0 1>
|1>
|0 1>
/|>

|2 0 0 0 1>
|2 0 0 1>
|1 0 0 0 1>
|1 0 0 1>
|2 0 1>
|3>
|0 0 0 0 1>
|2 1>
|0 0 0 1>
|1 0 1>
|2>
|1 1>
|0 0 1>
|1>
|0 1>
>|>`;

  const doc = parseMonzoChords(src, { edo: 31 });
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords[0]!.metrics.efr, '4:5:6:7:11:13');
  assert.equal(doc.chords[1]!.soundingAsc.length, 16);
  assert.equal(doc.chords[1]!.soundingAsc[0]!.quantized?.edo, 31);

  const expJI = exportTuningAndMidi(doc, { edo: 0 });
  assert.equal(expJI.mode, 'exact-ji');
  assert.ok(expJI.ascl.includes('@ABL REFERENCE_PITCH'));
  assert.equal(String.fromCharCode(...expJI.midi.slice(0, 4)), 'MThd');

  const exp31 = exportTuningAndMidi(doc, { edo: 31 });
  assert.equal(exp31.mode, 'edo');
  assert.equal(exp31.uniqueCount, 31);

  const katexA = renderKatexMatrix(doc);
  const katexB = renderKatexDetailTables(doc);
  assert.ok(katexA.includes('\\begin{array}'));
  assert.ok(katexB.includes('\\tfrac'));
});

test('prime hue uses octave-equivalent 2π * log2(p) (360° * log2(p))', () => {
  // Octaves (powers of 2) map back to hueBase
  assert.ok(Math.abs(getPrimeHueDeg(2, 120) - 120) < 1e-9);
  assert.ok(Math.abs(getPrimeHueDeg(4, 120) - 120) < 1e-9);
  // Prime 3 (~701.955c / 1200c * 360° = 210.5865°)
  const h3 = getPrimeHueDeg(3, 0);
  assert.ok(Math.abs(h3 - 210.5865) < 0.01);
  // Prime 5 (~386.314c / 1200c * 360° = 115.894°)
  const h5 = getPrimeHueDeg(5, 0);
  assert.ok(Math.abs(h5 - 115.894) < 0.01);
});

test('KaTeX full monzo stack aligns | with \\phantom + \\mathllap and preserves spaces in tonic arrows', () => {
  const src = `!C4

|0 0 0 1>
~/|0 1>
@|>

!/|-2 0 0 1>

|1>
/|>`;

  const doc = parseMonzoChords(src);
  const stack = renderKatexFullMonzoStack(doc);
  assert.ok(stack.includes('\\begin{array}{l}'));
  // Chord #1 reaches 11-limit (odd dim 4) and has negative e2, so non-negative e2 gets \phantom{{-}}
  assert.ok(stack.includes('\\phantom{\\sim\\!/}|{-}5\\ 0\\ 1\\ 0\\ 1\\rangle'));
  assert.ok(stack.includes('\\phantom{\\sim\\!/}\\mathllap{\\sim\\!/}|{-}2\\ 0\\ 1\\ 0\\ 0\\rangle'));
  assert.ok(stack.includes('\\phantom{\\sim\\!/}\\mathllap{@}|\\phantom{{-}}0\\ 0\\ 0\\ 0\\ 0\\rangle'));
  assert.ok(stack.includes('\\xrightarrow{\\,!/\\mid {-}2\\ 0\\ 0\\ 1\\rangle\\,}'));
  // Chord #2 has e2 in {-1, 0}, so /|> gets \phantom{{-}}0 and 0
  assert.ok(stack.includes('\\phantom{/}\\mathllap{/}|\\phantom{{-}}0\\ 0\\rangle'));
  assert.ok(!stack.includes('\\text{\\sim'));
  assert.ok(!stack.includes('\\text{!/\\mid'));

  const mat = renderKatexMatrix(doc);
  assert.ok(!mat.includes('\\text{\\sim'));
  assert.ok(!mat.includes('\\text{!/\\mid'));
});

test('only immediately preceding # comment becomes title; empty title when absent; tonic-event carries title', () => {
  const src = `# File header note (separated by blank line — must NOT become title)

|1>
/|>

# Named chord
|0 1>
/|>

# Modulate to 3/2
!/|1>

|1>
/|>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords[0]!.title, '');
  assert.equal(doc.chords[1]!.title, 'Named chord');
  assert.equal(doc.chords[2]!.title, '');

  const tonicEv = doc.items.find((it) => it.kind === 'tonic-event');
  assert.ok(tonicEv && tonicEv.kind === 'tonic-event');
  assert.equal(tonicEv.title, 'Modulate to 3/2');
});

test('sticky :N/D duration extension overrides chord duration and preserves muted rest timing in MIDI', () => {
  const src = `!C4

|1>
/|>

:1/4
# Quick chord
|0 1>
/|>

# All-muted rest
~/|>

:3/4
# Long resolution
|1>
/|>`;

  const doc = parseMonzoChords(src);
  assert.equal(doc.diagnostics.length, 0);
  assert.equal(doc.chords.length, 4);
  assert.equal(doc.chords[0]!.duration, undefined);
  assert.equal(doc.chords[1]!.duration?.label, '1/4');
  assert.equal(doc.chords[1]!.title, 'Quick chord');
  assert.equal(doc.chords[2]!.duration?.label, '1/4');
  assert.equal(doc.chords[2]!.soundingAsc.length, 0);
  assert.equal(doc.chords[3]!.duration?.label, '3/4');

  const exp = exportTuningAndMidi(doc, { edo: 0, bpm: 120, beatsPerChord: 2 });
  assert.equal(String.fromCharCode(...exp.midi.slice(0, 4)), 'MThd');
  // Rest chord has 0 notes in chordMidiNotes, while subsequent chord still encodes cleanly
  assert.equal(exp.chordMidiNotes[2]!.length, 0);
  assert.equal(exp.chordMidiNotes[3]!.length, 2);
});
