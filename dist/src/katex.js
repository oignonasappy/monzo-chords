import { ODD_PRIMES } from './monzo.js';
import { formatSignedCents } from './rational.js';
function formatPrefixLatex(prefix) {
    if (!prefix)
        return '';
    if (prefix === '~/')
        return '\\sim\\!/';
    if (prefix === '~>')
        return '\\sim\\!>';
    if (prefix === '@')
        return '@';
    return prefix;
}
function formatTonicArrowLatex(raw) {
    const trimmed = raw.trim();
    const relMatch = /^!(\/|>|@)?\|([^>]*)>([+-]*)$/.exec(trimmed);
    if (relMatch) {
        const dir = relMatch[1] ?? '';
        const body = (relMatch[2] ?? '').trim();
        const oct = relMatch[3] ?? '';
        const entries = body
            ? body
                .split(/\s+/)
                .map((tok) => (/^-\d+$/.test(tok) ? `{-}${tok.slice(1)}` : tok))
                .join('\\ ')
            : '';
        return `\\xrightarrow{\\,!${dir}\\mid ${entries}\\rangle${oct}\\,}`;
    }
    const safe = trimmed
        .replace(/~/g, '\\sim ')
        .replace(/\|/g, '\\mid ')
        .replace(/>/g, '\\rangle ')
        .replace(/#/g, '\\#')
        .replace(/\s+/g, '\\ ');
    return `\\xrightarrow{\\,${safe}\\,}`;
}
function formatAlignedMonzoEntryLatex(n, hasNegInCol, maxDigitsInCol) {
    const signPart = n < 0 ? '{-}' : hasNegInCol ? '\\phantom{{-}}' : '';
    const absStr = `${Math.abs(n)}`;
    const digitPad = '\\phantom{0}'.repeat(Math.max(0, maxDigitsInCol - absStr.length));
    return `${signPart}${digitPad}${absStr}`;
}
function prefixVisualWeight(p) {
    if (p === '~/' || p === '~>')
        return 3;
    if (p === '@')
        return 2;
    if (p === '/' || p === '>')
        return 1;
    return 0;
}
/**
 * Render the document as a rugged vertical stack of full monzos (including prime-2 `e2`),
 * using `\phantom{widestPrefix}\mathllap{prefix}` inside `\begin{array}{l}` so every row's
 * opening `|` aligns strictly vertically in KaTeX without relying on unsupported `@{}` specs.
 */
export function renderKatexFullMonzoStack(doc, options = {}) {
    if (doc.chords.length === 0)
        return '';
    const includeComments = options.includeTitleComments ?? false;
    const blocks = doc.items.map((item) => {
        if (item.kind === 'tonic-event') {
            return formatTonicArrowLatex(item.raw);
        }
        let widestRaw = '';
        let maxOddDim = 0;
        for (const r of item.rows) {
            if (prefixVisualWeight(r.prefix) > prefixVisualWeight(widestRaw)) {
                widestRaw = r.prefix;
            }
            for (let i = r.tonic.odd.length - 1; i >= 0; i--) {
                if ((r.tonic.odd[i] ?? 0) !== 0) {
                    if (i + 1 > maxOddDim)
                        maxOddDim = i + 1;
                    break;
                }
            }
        }
        const widestLatex = formatPrefixLatex(widestRaw);
        const pad = widestLatex ? `\\phantom{${widestLatex}}` : '';
        const totalCols = 1 + maxOddDim;
        const colHasNeg = Array.from({ length: totalCols }, () => false);
        const colMaxDigits = Array.from({ length: totalCols }, () => 1);
        const rowVectors = item.rows.map((r) => [
            r.tonic.e2,
            ...Array.from({ length: maxOddDim }, (_, c) => r.tonic.odd[c] ?? 0),
        ]);
        for (const vec of rowVectors) {
            for (let c = 0; c < totalCols; c++) {
                const v = vec[c] ?? 0;
                if (v < 0)
                    colHasNeg[c] = true;
                const digits = `${Math.abs(v)}`.length;
                if (digits > colMaxDigits[c])
                    colMaxDigits[c] = digits;
            }
        }
        const lines = item.rows.map((r, idx) => {
            const pfx = formatPrefixLatex(r.prefix);
            const vec = rowVectors[idx];
            const vecEntries = vec.map((v, c) => formatAlignedMonzoEntryLatex(v, colHasNeg[c], colMaxDigits[c]));
            const ket = `|${vecEntries.join('\\ ')}\\rangle`;
            const lead = pfx ? `${pad}\\mathllap{${pfx}}` : pad;
            const topRule = idx === item.anchorIdx ? '\\hline\n' : '';
            const botRule = idx === item.anchorIdx && idx < item.rows.length - 1 ? ' \\\\ \\hline' : ' \\\\';
            return `${topRule}${lead}${ket}${botRule}`;
        });
        const prefixComment = includeComments && item.title ? `% ${item.title}\n` : '';
        return `${prefixComment}\\begin{array}{l}\n${lines.join('\n')}\n\\end{array}`;
    });
    return `$$\n${blocks.join('\n\\quad\n')}\n$$`;
}
/**
 * Render the document as a KaTeX math block of pure Monzo matrices (View A),
 * with tonic-reset directives rendered as labeled arrows.
 */
export function renderKatexMatrix(doc, options = {}) {
    if (doc.chords.length === 0)
        return '';
    const includeComments = options.includeTitleComments ?? true;
    const blocks = doc.items.map((item) => {
        if (item.kind === 'tonic-event') {
            return formatTonicArrowLatex(item.raw);
        }
        const cols = item.maxDim;
        const colSpec = `c|${'r'.repeat(cols)}`;
        const header = `  & ${Array.from({ length: cols }, (_, c) => `\\scriptstyle ${ODD_PRIMES[c]}`).join(' & ')} \\\\ \\hline`;
        const lines = item.rows.map((r, idx) => {
            const p = formatPrefixLatex(r.prefix);
            const vals = Array.from({ length: cols }, (_, c) => {
                const v = r.vec[c] ?? 0;
                return idx === item.anchorIdx ? `\\mathbf{${v}}` : `${v}`;
            }).join(' & ');
            const topRule = idx === item.anchorIdx ? '\\hline\n' : '';
            const botRule = idx === item.anchorIdx && idx < item.rows.length - 1 ? ' \\\\ \\hline' : ' \\\\';
            return `${topRule}${p} & ${vals}${botRule}`;
        });
        const prefixComment = includeComments ? `% ${item.title}\n` : '';
        return `${prefixComment}\\begin{array}{${colSpec}}\n${header}\n${lines.join('\n')}\n\\end{array}`;
    });
    return `$$\n${blocks.join('\n\\quad\n')}\n$$`;
}
/**
 * Render each chord in the document as a detailed KaTeX audit table (View B)
 * containing local relative ratios, input monzos, absolute ratios, and cents.
 */
export function renderKatexDetailTables(doc, options = {}) {
    if (doc.chords.length === 0)
        return '';
    const includeComments = options.includeTitleComments ?? true;
    const tables = doc.chords.map((chord) => {
        const lines = chord.rows.map((r, idx) => {
            const prefix = formatPrefixLatex(r.prefix);
            const ket = `${prefix}|${r.vec.join('\\ ')}\\rangle${r.octStr}`;
            const rel = `\\tfrac{${r.relFrac.n}}{${r.relFrac.d}}`;
            const abs = `\\tfrac{${r.tonicFrac.n}}{${r.tonicFrac.d}}`;
            const cStr = formatSignedCents(r.tonicCents).replace('¢', '\\text{¢}');
            const topRule = idx === chord.anchorIdx ? '\\hline\n' : '';
            const botRule = idx === chord.anchorIdx && idx < chord.rows.length - 1 ? ' \\\\ \\hline' : ' \\\\';
            return `${topRule}${rel} & ${ket} & ${abs}\\ (${cStr})${botRule}`;
        });
        const prefixComment = includeComments ? `% ${chord.title} (Detail)\n` : '';
        return `$$\n${prefixComment}\\begin{array}{r|l|r}\n\\text{rel} & \\text{monzo} & \\text{abs (¢)} \\\\ \\hline\n${lines.join('\n')}\n\\end{array}\n$$`;
    });
    return tables.join('\n\n');
}
//# sourceMappingURL=katex.js.map