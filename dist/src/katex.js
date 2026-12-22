import { ODD_PRIMES } from './monzo.js';
import { formatSignedCents } from './rational.js';
function escapePrefixLatex(prefix) {
    if (!prefix)
        return '';
    return `\\text{${prefix.replace('~', '\\sim')}}`;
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
            const label = item.raw.replace(/\|/g, '\\mid ').replace(/>/g, '\\rangle');
            return `\\xrightarrow{\\text{${label}}}`;
        }
        const cols = item.maxDim;
        const colSpec = `c|${'r'.repeat(cols)}`;
        const header = `  & ${Array.from({ length: cols }, (_, c) => `\\scriptstyle ${ODD_PRIMES[c]}`).join(' & ')} \\\\ \\hline`;
        const lines = item.rows.map((r, idx) => {
            const p = escapePrefixLatex(r.prefix);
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
 * containing local relative ratios, input kets, tonic ratios, and cents.
 */
export function renderKatexDetailTables(doc, options = {}) {
    if (doc.chords.length === 0)
        return '';
    const includeComments = options.includeTitleComments ?? true;
    const tables = doc.chords.map((chord) => {
        const lines = chord.rows.map((r, idx) => {
            const prefix = r.prefix.replace('~', '\\sim');
            const ket = `${prefix}|${r.vec.join('\\ ')}\\rangle${r.octStr}`;
            const rel = `\\tfrac{${r.relFrac.n}}{${r.relFrac.d}}`;
            const tonic = `\\tfrac{${r.tonicFrac.n}}{${r.tonicFrac.d}}`;
            const cStr = formatSignedCents(r.tonicCents).replace('¢', '\\text{¢}');
            const topRule = idx === chord.anchorIdx ? '\\hline\n' : '';
            const botRule = idx === chord.anchorIdx && idx < chord.rows.length - 1 ? ' \\\\ \\hline' : ' \\\\';
            return `${topRule}${rel} & ${ket} & ${tonic}\\ (${cStr})${botRule}`;
        });
        const prefixComment = includeComments ? `% ${chord.title} (Detail)\n` : '';
        return `$$\n${prefixComment}\\begin{array}{r|l|r}\n\\text{rel} & \\text{ket} & \\text{tonic (¢)} \\\\ \\hline\n${lines.join('\n')}\n\\end{array}\n$$`;
    });
    return tables.join('\n\n');
}
//# sourceMappingURL=katex.js.map