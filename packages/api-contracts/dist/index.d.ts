export * from './types';
/**
 * Normalizes a category name for duplicate detection (trim, collapse spaces, lowercase).
 * Never used to rewrite or alter stored Category Entry content.
 */
export declare function normalizeText(text: string): string;
/**
 * Splits multiline admin input into independent plain-text category entries.
 * Splits ONLY on newline boundaries, trims outer whitespace per line,
 * ignores blank lines, and never splits on '=' or interprets words.
 */
export declare function splitMultilineEntries(text: string): string[];
//# sourceMappingURL=index.d.ts.map