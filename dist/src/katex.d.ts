import type { KatexOptions, MonzoDocument } from './types.js';
/**
 * Render the document as a rugged vertical stack of full monzos (including prime-2 `e2`),
 * using `\phantom{widestPrefix}\mathllap{prefix}` inside `\begin{array}{l}` so every row's
 * opening `|` aligns strictly vertically in KaTeX without relying on unsupported `@{}` specs.
 */
export declare function renderKatexFullMonzoStack(doc: MonzoDocument, options?: KatexOptions): string;
/**
 * Render the document as a KaTeX math block of pure Monzo matrices (View A),
 * with tonic-reset directives rendered as labeled arrows.
 */
export declare function renderKatexMatrix(doc: MonzoDocument, options?: KatexOptions): string;
/**
 * Render each chord in the document as a detailed KaTeX audit table (View B)
 * containing local relative ratios, input monzos, absolute ratios, and cents.
 */
export declare function renderKatexDetailTables(doc: MonzoDocument, options?: KatexOptions): string;
//# sourceMappingURL=katex.d.ts.map