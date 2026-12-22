# monzo-chords

Declarative vertical 2-free Monzo chord notation (`|...>`) — exact `BigInt` Just Intonation parser & expander, Patent Val EDO quantizer, octave-equivalent `2π·log2(p)` prime hue mapper, KaTeX renderer, and Ableton Live 12 (`.ascl`) / Scala (`.scl`) / Standard MIDI (`.mid`) exporter.

Zero runtime dependencies. Works in browsers, Node.js, Quartz widgets (`gos:monzo-chords`), and CLI.

> 詳細な言語仕様は [SPEC.md](./SPEC.md) を参照してください。

---

## Example

```text
!C4

# E minor triad
|1>
|1 -1>
/|0 1>

# G harmonic seventh (4:5:6:7)
|0 0 1>
|1>
|0 1>
/|1>

# 'Ah - Chy fa AhChyScyFuzi (anchor /|> above bass |1>)
|2>
|-1 0 0 1>
/|>
|1>
```

---

## Install (GitHub Direct Reference)

`package.json`:

```json
{
  "dependencies": {
    "monzo-chords": "github:oignonasappy/monzo-chords#v0.1.0"
  }
}
```

Built ESM + `.d.ts` artifacts live under `dist/` (and `files: ["dist"]`), so downstream builds (including Cloudflare Workers / Quartz 5) do not need to run TypeScript compilation during `npm install`.

---

## Programmatic API

```ts
import {
  parseMonzoChords,
  getPrimeHueDeg,
  renderKatexMatrix,
  renderKatexDetailTables,
  exportTuningAndMidi,
} from 'monzo-chords';

const doc = parseMonzoChords(source, {
  defaultOrigin: 'C4', // optional override (e.g. from Quartz frontmatter)
  edo: 31,             // optional Patent Val quantization
});

const katex = renderKatexMatrix(doc);
const hue5 = getPrimeHueDeg(5, 210); // 210° + 360° * log2(5) mod 360°
const bundle = exportTuningAndMidi(doc, { edo: 0, bpm: 84 });
// => bundle.ascl, bundle.scl, bundle.midi (Uint8Array)
```

---

## CLI

```bash
node dist/cli/monzo-chords.js progression.txt --ascl out.ascl --mid out.mid
node dist/cli/monzo-chords.js progression.txt --edo 31 --katex
```

---

## Playground

Open `playground/index.html` locally in a browser for interactive editing, View A / B / C comparison, Web Audio playback, and `.ascl` / `.scl` / `.mid` downloads. (`playground/` is excluded from distributed package files.)

---

## Development

```bash
npm install
npm run build
npm test
```
