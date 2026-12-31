import { ODD_PRIMES, addMonzo, computeChordMetrics, fullMonzoToLog2, fullMonzoToRational, maxE2StrictlyBelow, minE2StrictlyAbove, monzoLog2Odd, monzoOddProduct, normalizeOctaveE2, quantizePatentVal, subMonzo, trimMonzo, } from './monzo.js';
import { ONE, divRational, formatRational, formatSignedCents } from './rational.js';
const NOTE_SEMITONES = Object.freeze({
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
});
export const DEFAULT_ORIGIN = Object.freeze({
    hz: 440 * 2 ** (-9 / 12),
    label: 'C4 (261.63Hz)',
    raw: '!C4',
});
/**
 * Parse an absolute origin token such as `C4`, `A4`, `F#3`, `Bb4`, `261.626`, or `440Hz`.
 * Leading `!` is optional.
 */
export function parseAbsoluteOrigin(token) {
    if (typeof token === 'number') {
        if (!Number.isFinite(token) || token <= 0)
            return null;
        return {
            hz: token,
            label: `${token.toFixed(2)}Hz`,
            raw: `!${token}`,
        };
    }
    const clean = token.trim().replace(/^!/, '').trim();
    const hzMatch = clean.match(/^(\d+(?:\.\d+)?)\s*(?:hz)?$/i);
    if (hzMatch) {
        const hz = Number.parseFloat(hzMatch[1]);
        if (Number.isFinite(hz) && hz > 0) {
            return {
                hz,
                label: `${hz.toFixed(2)}Hz`,
                raw: `!${clean}`,
            };
        }
        return null;
    }
    const noteMatch = clean.match(/^([A-Ga-g])([#♯b♭]?)(-?\d+)$/);
    if (noteMatch) {
        const letter = noteMatch[1].toUpperCase();
        const acc = noteMatch[2] ?? '';
        const oct = Number.parseInt(noteMatch[3], 10);
        const baseSemi = NOTE_SEMITONES[letter];
        if (baseSemi === undefined)
            return null;
        let semi = baseSemi;
        if (acc === '#' || acc === '♯')
            semi += 1;
        else if (acc === 'b' || acc === '♭')
            semi -= 1;
        const midi = (oct + 1) * 12 + semi;
        const hz = 440 * 2 ** ((midi - 69) / 12);
        return {
            hz,
            label: `${letter}${acc}${oct} (${hz.toFixed(2)}Hz)`,
            raw: `!${clean}`,
        };
    }
    return null;
}
/**
 * Parse a whole-note duration ratio for the optional `:N/D` timing extension
 * (e.g. `1`, `1/2`, `1/4`, `3/8`, `3/4`, `1/3`, `0.5`).
 */
export function parseDurationRatio(val) {
    const cleaned = val.trim();
    if (!cleaned)
        return null;
    const fracMatch = /^(\d+)\s*\/\s*(\d+)$/.exec(cleaned);
    if (fracMatch) {
        const numerator = Number.parseInt(fracMatch[1] ?? '1', 10);
        const denominator = Number.parseInt(fracMatch[2] ?? '2', 10);
        if (numerator <= 0 || numerator > 64 || denominator <= 0 || denominator > 128) {
            return null;
        }
        const value = numerator / denominator;
        const label = denominator === 1 ? `${numerator}` : `${numerator}/${denominator}`;
        return { numerator, denominator, value, label };
    }
    const num = Number.parseFloat(cleaned);
    if (!Number.isFinite(num) || num <= 0 || num > 16) {
        return null;
    }
    for (const denom of [1, 2, 3, 4, 6, 8, 12, 16, 32]) {
        const approxNum = Math.round(num * denom);
        if (approxNum > 0 && Math.abs(approxNum / denom - num) < 1e-6) {
            const label = denom === 1 ? `${approxNum}` : `${approxNum}/${denom}`;
            return {
                numerator: approxNum,
                denominator: denom,
                value: approxNum / denom,
                label,
            };
        }
    }
    return {
        numerator: num,
        denominator: 1,
        value: num,
        label: `${num}`,
    };
}
function parseKetBody(body, lineNo, diagnostics) {
    const trimmed = body.trim();
    if (trimmed.length === 0)
        return [];
    const tokens = trimmed.split(/\s+/);
    const vec = [];
    for (const tok of tokens) {
        if (!/^-?\d+$/.test(tok)) {
            diagnostics.push({
                lineNo,
                severity: 'error',
                message: `整数以外の指数 "${tok}"`,
            });
            return null;
        }
        vec.push(Number.parseInt(tok, 10));
    }
    if (vec.length > ODD_PRIMES.length) {
        diagnostics.push({
            lineNo,
            severity: 'error',
            message: `対応素数次元（最大 ${ODD_PRIMES.length} 次元）を超えています`,
        });
        return null;
    }
    return trimMonzo(vec);
}
function parseOctaveMod(octStr) {
    let mod = 0;
    for (const ch of octStr) {
        mod += ch === '+' ? 1 : -1;
    }
    return mod;
}
/**
 * Parse a `monzo-chords` plaintext document into an exact, deterministic AST
 * with BigInt ratios, monotonic octave expansion, tonic resets, and optional Patent Val EDO quantization.
 */
export function parseMonzoChords(source, options = {}) {
    const diagnostics = [];
    const edo = options.edo !== undefined && options.edo > 0 ? options.edo : undefined;
    let baseOrigin = DEFAULT_ORIGIN;
    if (options.defaultOrigin !== undefined) {
        const parsedDefault = parseAbsoluteOrigin(options.defaultOrigin);
        if (parsedDefault) {
            baseOrigin = parsedDefault;
        }
        else {
            diagnostics.push({
                lineNo: 0,
                severity: 'warning',
                message: `defaultOrigin "${options.defaultOrigin}" を解釈できないため C4 を使用します`,
            });
        }
    }
    const lines = source.split(/\r?\n/);
    const rawTimeline = [];
    let hasExplicitInitialOrigin = false;
    let currentBlock = null;
    let pendingTitle = null;
    let currentDuration = undefined;
    const flushBlock = () => {
        if (currentBlock && currentBlock.rows.length > 0) {
            rawTimeline.push({ kind: 'chord', block: currentBlock });
            currentBlock = null;
        }
    };
    for (let i = 0; i < lines.length; i++) {
        const lineNo = i + 1;
        const trimmed = (lines[i] ?? '').trim();
        if (trimmed === '') {
            flushBlock();
            // Blank line resets any pending title so only an immediately preceding comment becomes a title
            pendingTitle = null;
            continue;
        }
        if (trimmed.startsWith('#')) {
            const text = trimmed.replace(/^#+\s*/, '').trim();
            if (!currentBlock) {
                pendingTitle = text.length > 0 ? text : null;
            }
            continue;
        }
        const codePart = (trimmed.split('#')[0] ?? '').trim();
        if (codePart.length === 0)
            continue;
        // Optional timing extension directive: `:N/D` (sticky grid override)
        if (codePart.startsWith(':')) {
            flushBlock();
            const rest = codePart.slice(1).trim();
            const parsedDur = parseDurationRatio(rest);
            if (!parsedDur) {
                diagnostics.push({
                    lineNo,
                    severity: 'error',
                    message: `長さ指定 "${codePart}" を解釈できません（例: :1, :1/2, :1/4, :3/8）`,
                });
            }
            else {
                currentDuration = parsedDur;
            }
            // Keep pendingTitle if directly adjacent before a chord, or clear if followed by blank line
            continue;
        }
        // Tonic directive: !...
        if (codePart.startsWith('!')) {
            flushBlock();
            const tonicTitle = pendingTitle ?? '';
            pendingTitle = null;
            const rest = codePart.slice(1).trim();
            const relMatch = rest.match(/^(\/|>|@)?\|([^>]*)>([+-]*)$/);
            if (relMatch) {
                const mode = relMatch[1] === '@' ? 'origin' : relMatch[1] === '>' ? 'prev' : 'tonic';
                const vec = parseKetBody(relMatch[2] ?? '', lineNo, diagnostics);
                if (vec !== null) {
                    const octStr = relMatch[3] ?? '';
                    rawTimeline.push({
                        kind: 'tonic-rel',
                        lineNo,
                        raw: codePart,
                        title: tonicTitle,
                        mode,
                        vec,
                        octStr,
                        octMod: parseOctaveMod(octStr),
                    });
                }
                continue;
            }
            const absOrigin = parseAbsoluteOrigin(rest);
            if (!absOrigin) {
                diagnostics.push({
                    lineNo,
                    severity: 'error',
                    message: `主音指定 "${codePart}" を解釈できません（例: !C4, !261.626, !@|>, !/|1>, !>|>）`,
                });
            }
            else if (rawTimeline.length === 0 && !hasExplicitInitialOrigin) {
                baseOrigin = absOrigin;
                hasExplicitInitialOrigin = true;
            }
            else {
                rawTimeline.push({
                    kind: 'tonic-abs',
                    lineNo,
                    raw: codePart,
                    title: tonicTitle,
                    origin: absOrigin,
                });
            }
            continue;
        }
        // Ket row: [prefix] | [exponents] > [+-]*
        const rowMatch = codePart.match(/^(~\/|~>|\/|>|@)?\|([^>]*)>([+-]*)$/);
        if (!rowMatch) {
            diagnostics.push({
                lineNo,
                severity: 'error',
                message: `構文エラー "${codePart}"（例: /|0 1>, |1 -1>, |>, |1>+）`,
            });
            pendingTitle = null;
            continue;
        }
        const prefix = (rowMatch[1] ?? '');
        const vec = parseKetBody(rowMatch[2] ?? '', lineNo, diagnostics);
        if (vec === null) {
            pendingTitle = null;
            continue;
        }
        const octStr = rowMatch[3] ?? '';
        const octMod = parseOctaveMod(octStr);
        if (!currentBlock) {
            currentBlock = {
                title: pendingTitle ?? '',
                ...(currentDuration ? { duration: currentDuration } : {}),
                rows: [],
            };
            pendingTitle = null;
        }
        currentBlock.rows.push({
            lineNo,
            raw: codePart,
            prefix,
            vec,
            octStr,
            octMod,
            isAnchor: prefix === '/' || prefix === '>' || prefix === '~/' || prefix === '~>',
            isVirtual: prefix === '~/' || prefix === '~>',
            isRelativeMove: prefix === '>' || prefix === '~>',
            isAbsoluteFixed: prefix === '@',
        });
    }
    flushBlock();
    // Sequential exact expansion
    let currentBaseHz = baseOrigin.hz;
    let tonicOdd = [];
    let tonicE2 = 0;
    let prevAnchorOdd = [];
    let prevAnchorE2 = 0;
    const items = [];
    const chords = [];
    for (const entry of rawTimeline) {
        if (entry.kind === 'tonic-abs') {
            currentBaseHz = entry.origin.hz;
            tonicOdd = [];
            tonicE2 = 0;
            prevAnchorOdd = [];
            prevAnchorE2 = 0;
            items.push({
                kind: 'tonic-event',
                lineNo: entry.lineNo,
                raw: entry.raw,
                title: entry.title,
                mode: 'absolute',
                description: `絶対主音を再設定 → ${entry.origin.label}`,
                hz: currentBaseHz,
                globalFrac: ONE,
            });
            continue;
        }
        if (entry.kind === 'tonic-rel') {
            const oddP = monzoOddProduct(entry.vec);
            const log2P = monzoLog2Odd(entry.vec);
            const deltaE2 = normalizeOctaveE2(oddP, log2P) + entry.octMod;
            if (entry.mode === 'origin') {
                tonicOdd = entry.vec;
                tonicE2 = deltaE2;
            }
            else if (entry.mode === 'prev') {
                tonicOdd = addMonzo(prevAnchorOdd, entry.vec);
                tonicE2 = prevAnchorE2 + deltaE2;
            }
            else {
                tonicOdd = addMonzo(tonicOdd, entry.vec);
                tonicE2 = tonicE2 + deltaE2;
            }
            const tonicMonzo = { e2: tonicE2, odd: tonicOdd };
            const tonicFrac = fullMonzoToRational(tonicMonzo);
            const tonicLog2 = fullMonzoToLog2(tonicMonzo);
            const tonicHz = currentBaseHz * 2 ** tonicLog2;
            const srcLabel = entry.mode === 'origin'
                ? '絶対原点基準'
                : entry.mode === 'prev'
                    ? '直前ローカル原点基準'
                    : '現主音基準';
            items.push({
                kind: 'tonic-event',
                lineNo: entry.lineNo,
                raw: entry.raw,
                title: entry.title,
                mode: entry.mode,
                description: `主音再設定（${srcLabel}）→ 初期基準比 ${formatRational(tonicFrac)} (${formatSignedCents(tonicLog2 * 1200)}, ${tonicHz.toFixed(2)} Hz)`,
                hz: tonicHz,
                globalFrac: tonicFrac,
                globalMonzo: tonicMonzo,
            });
            continue;
        }
        // Chord block expansion
        const block = entry.block;
        const chordIdx = chords.length;
        const title = block.title;
        const diagLabel = title || `#${chordIdx + 1}`;
        const anchorIndices = [];
        block.rows.forEach((r, idx) => {
            if (r.isAnchor)
                anchorIndices.push(idx);
        });
        let anchorIdx;
        if (anchorIndices.length === 0) {
            anchorIdx = block.rows.length - 1;
            diagnostics.push({
                lineNo: block.rows[0]?.lineNo ?? 0,
                severity: 'warning',
                message: `${diagLabel}: アンカー行（/ や >）が未指定のため最下行を仮アンカーとして処理しました`,
            });
        }
        else {
            if (anchorIndices.length > 1) {
                diagnostics.push({
                    lineNo: block.rows[anchorIndices[1]]?.lineNo ?? 0,
                    severity: 'warning',
                    message: `${diagLabel}: 1ブロック内に複数のアンカー行があります（最初のアンカーを使用）`,
                });
            }
            anchorIdx = anchorIndices[0];
        }
        const anchorRow = block.rows[anchorIdx];
        const oddP = monzoOddProduct(anchorRow.vec);
        const log2P = monzoLog2Odd(anchorRow.vec);
        // Unified [1, 2) upward rule for both `/` and `>`
        const stepE2 = normalizeOctaveE2(oddP, log2P) + anchorRow.octMod;
        const anchorGlobalOdd = anchorRow.isRelativeMove
            ? addMonzo(prevAnchorOdd, anchorRow.vec)
            : addMonzo(tonicOdd, anchorRow.vec);
        const anchorGlobalE2 = anchorRow.isRelativeMove
            ? prevAnchorE2 + stepE2
            : tonicE2 + stepE2;
        const anchorGlobalMonzo = { e2: anchorGlobalE2, odd: anchorGlobalOdd };
        const anchorGlobalFrac = fullMonzoToRational(anchorGlobalMonzo);
        const anchorGlobalLog2 = fullMonzoToLog2(anchorGlobalMonzo);
        const tonicGlobalMonzo = { e2: tonicE2, odd: tonicOdd };
        const tonicGlobalFrac = fullMonzoToRational(tonicGlobalMonzo);
        const tonicGlobalLog2 = fullMonzoToLog2(tonicGlobalMonzo);
        const expanded = new Array(block.rows.length);
        const makeNote = (row, gE2, gOdd, role) => {
            const global = { e2: gE2, odd: gOdd };
            const globalFrac = fullMonzoToRational(global);
            const globalLog2 = fullMonzoToLog2(global);
            const tonic = { e2: gE2 - tonicE2, odd: subMonzo(gOdd, tonicOdd) };
            const tonicFrac = divRational(globalFrac, tonicGlobalFrac);
            const tonicLog2 = globalLog2 - tonicGlobalLog2;
            const relFrac = divRational(globalFrac, anchorGlobalFrac);
            const relLog2 = globalLog2 - anchorGlobalLog2;
            const quantized = edo !== undefined ? quantizePatentVal(global, edo, currentBaseHz) : undefined;
            return {
                lineNo: row.lineNo,
                raw: row.raw,
                prefix: row.prefix,
                vec: row.vec,
                octStr: row.octStr,
                octMod: row.octMod,
                role,
                isAnchor: row.isAnchor,
                isVirtual: row.isVirtual,
                isRelativeMove: row.isRelativeMove,
                isAbsoluteFixed: row.isAbsoluteFixed,
                baseHz: currentBaseHz,
                global,
                globalFrac,
                globalLog2,
                globalCents: globalLog2 * 1200,
                tonic,
                tonicFrac,
                tonicLog2,
                tonicCents: tonicLog2 * 1200,
                relFrac,
                relLog2,
                relCents: relLog2 * 1200,
                hz: currentBaseHz * 2 ** globalLog2,
                ...(quantized ? { quantized } : {}),
            };
        };
        expanded[anchorIdx] = makeNote(anchorRow, anchorGlobalE2, anchorGlobalOdd, anchorRow.isVirtual ? 'virtual-anchor' : 'anchor');
        // Expand UPWARDS (anchorIdx - 1 down to 0)
        let curFrac = anchorGlobalFrac;
        let curLog2 = anchorGlobalLog2;
        for (let idx = anchorIdx - 1; idx >= 0; idx--) {
            const row = block.rows[idx];
            const gOdd = row.isAbsoluteFixed
                ? addMonzo(tonicOdd, row.vec)
                : addMonzo(anchorGlobalOdd, row.vec);
            const pFrac = monzoOddProduct(gOdd);
            const pLog2 = monzoLog2Odd(gOdd);
            const e2 = minE2StrictlyAbove(pFrac, pLog2, curFrac, curLog2) + row.octMod;
            const note = makeNote(row, e2, gOdd, row.isAbsoluteFixed ? 'fixed-upper' : 'upper');
            expanded[idx] = note;
            curFrac = note.globalFrac;
            curLog2 = note.globalLog2;
        }
        // Expand DOWNWARDS (anchorIdx + 1 to length - 1)
        curFrac = anchorGlobalFrac;
        curLog2 = anchorGlobalLog2;
        for (let idx = anchorIdx + 1; idx < block.rows.length; idx++) {
            const row = block.rows[idx];
            const gOdd = row.isAbsoluteFixed
                ? addMonzo(tonicOdd, row.vec)
                : addMonzo(anchorGlobalOdd, row.vec);
            const pFrac = monzoOddProduct(gOdd);
            const pLog2 = monzoLog2Odd(gOdd);
            const e2 = maxE2StrictlyBelow(pFrac, pLog2, curFrac, curLog2) + row.octMod;
            const role = row.isAbsoluteFixed
                ? 'fixed-bass'
                : idx === block.rows.length - 1
                    ? 'bass'
                    : 'lower';
            const note = makeNote(row, e2, gOdd, role);
            expanded[idx] = note;
            curFrac = note.globalFrac;
            curLog2 = note.globalLog2;
        }
        let maxDim = 1;
        for (const r of block.rows) {
            if (r.vec.length > maxDim)
                maxDim = r.vec.length;
        }
        const soundingAsc = expanded
            .filter((n) => !n.isVirtual)
            .slice()
            .sort((a, b) => a.globalLog2 - b.globalLog2);
        const chordObj = {
            kind: 'chord',
            index: chordIdx,
            title,
            ...(block.duration ? { duration: block.duration } : {}),
            anchorIdx,
            maxDim,
            rows: expanded,
            soundingAsc,
            metrics: computeChordMetrics(soundingAsc),
            anchorTonicFrac: divRational(anchorGlobalFrac, tonicGlobalFrac),
            anchorGlobalFrac,
            tonicFracFromInit: tonicGlobalFrac,
            tonicHz: currentBaseHz * 2 ** tonicGlobalLog2,
            baseHz: currentBaseHz,
        };
        chords.push(chordObj);
        items.push(chordObj);
        prevAnchorOdd = anchorGlobalOdd;
        prevAnchorE2 = anchorGlobalE2;
    }
    return {
        origin: baseOrigin,
        items,
        chords,
        diagnostics,
        ...(edo !== undefined ? { edo } : {}),
    };
}
//# sourceMappingURL=parser.js.map