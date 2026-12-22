#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { exportTuningAndMidi, formatRational, formatSignedCents, parseMonzoChords, renderKatexDetailTables, renderKatexMatrix, } from '../src/index.js';
function printUsage() {
    console.log(`Usage: monzo-chords <input-file> [options]

Options:
  --edo <N>          Quantize with N-EDO Patent Val (0 = Exact JI)
  --origin <token>   Override default origin (e.g. C4, A4, 261.626)
  --bpm <N>          MIDI export BPM (default: 84)
  --katex            Print KaTeX pure matrix (View A)
  --katex-detail     Print KaTeX detail tables (View B)
  --ascl <path>      Write Ableton Live 12 .ascl tuning file
  --scl <path>       Write Scala .scl tuning file
  --mid <path>       Write Standard MIDI File (.mid)
  --json             Print parsed summary as JSON
  -h, --help         Show this help
`);
}
function main() {
    const args = process.argv.slice(2);
    if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
        printUsage();
        process.exit(0);
    }
    let inputPath = null;
    let edo = 0;
    let defaultOrigin;
    let bpm = 84;
    let showKatex = false;
    let showKatexDetail = false;
    let showJson = false;
    let asclOut = null;
    let sclOut = null;
    let midOut = null;
    for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '--edo') {
            edo = Number.parseInt(args[++i] ?? '0', 10);
        }
        else if (a === '--origin') {
            defaultOrigin = args[++i];
        }
        else if (a === '--bpm') {
            bpm = Number.parseInt(args[++i] ?? '84', 10);
        }
        else if (a === '--katex') {
            showKatex = true;
        }
        else if (a === '--katex-detail') {
            showKatexDetail = true;
        }
        else if (a === '--json') {
            showJson = true;
        }
        else if (a === '--ascl') {
            asclOut = args[++i] ?? null;
        }
        else if (a === '--scl') {
            sclOut = args[++i] ?? null;
        }
        else if (a === '--mid') {
            midOut = args[++i] ?? null;
        }
        else if (!a.startsWith('-') && inputPath === null) {
            inputPath = a;
        }
        else {
            console.error(`Unknown argument: ${a}`);
            process.exit(1);
        }
    }
    if (!inputPath) {
        console.error('Error: input file path is required.');
        process.exit(1);
    }
    const source = readFileSync(inputPath, 'utf8');
    const doc = parseMonzoChords(source, {
        ...(defaultOrigin !== undefined ? { defaultOrigin } : {}),
        ...(edo > 0 ? { edo } : {}),
    });
    for (const d of doc.diagnostics) {
        console.error(`[${d.severity.toUpperCase()}] Line ${d.lineNo}: ${d.message}`);
    }
    if (showKatex) {
        console.log(renderKatexMatrix(doc));
    }
    if (showKatexDetail) {
        console.log(renderKatexDetailTables(doc));
    }
    if (showJson) {
        const serializable = {
            origin: doc.origin,
            edo: doc.edo ?? 0,
            chords: doc.chords.map((c) => ({
                index: c.index,
                title: c.title,
                rootTonicFrac: formatRational(c.anchorTonicFrac),
                efr: c.metrics.efr,
                oddLimit: c.metrics.oddLimit.toString(),
                notes: c.soundingAsc.map((n) => ({
                    raw: n.raw,
                    relFrac: formatRational(n.relFrac),
                    tonicFrac: formatRational(n.tonicFrac),
                    tonicCents: Number(n.tonicCents.toFixed(2)),
                    hz: Number(n.hz.toFixed(4)),
                    ...(n.quantized ? { quantized: n.quantized } : {}),
                })),
            })),
        };
        console.log(JSON.stringify(serializable, null, 2));
    }
    if (asclOut || sclOut || midOut) {
        const bundle = exportTuningAndMidi(doc, { edo, bpm });
        if (asclOut) {
            writeFileSync(asclOut, bundle.ascl, 'utf8');
            console.error(`Wrote ${asclOut}`);
        }
        if (sclOut) {
            writeFileSync(sclOut, bundle.scl, 'utf8');
            console.error(`Wrote ${sclOut}`);
        }
        if (midOut) {
            writeFileSync(midOut, bundle.midi);
            console.error(`Wrote ${midOut} (${bundle.midi.length} bytes)`);
        }
    }
    if (!showKatex && !showKatexDetail && !showJson && !asclOut && !sclOut && !midOut) {
        console.log(`Origin: 1/1 = ${doc.origin.label}`);
        for (const item of doc.items) {
            if (item.kind === 'tonic-event') {
                console.log(`\n[TONIC] ${item.raw} -> ${item.description}`);
                continue;
            }
            console.log(`\n#${item.index + 1} ${item.title}  |  root=${formatRational(item.anchorTonicFrac)}  |  EFR=${item.metrics.efr}`);
            for (const n of item.rows) {
                const tag = n.isVirtual ? ' [virtual]' : '';
                console.log(`  ${n.raw.padEnd(16)} rel=${formatRational(n.relFrac).padEnd(9)} tonic=${formatRational(n.tonicFrac).padEnd(9)} ${formatSignedCents(n.tonicCents).padStart(9)}  ${n.hz.toFixed(2)}Hz${tag}`);
            }
        }
    }
}
main();
//# sourceMappingURL=monzo-chords.js.map