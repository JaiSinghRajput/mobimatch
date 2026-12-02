export * from './types';

/**
 * Normalizes a category name for duplicate detection (trim, collapse spaces, lowercase).
 * Never used to rewrite or alter stored Category Entry content.
 */
export function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Splits multiline admin input into independent plain-text category entries.
 * Splits ONLY on newline boundaries, trims outer whitespace per line,
 * ignores blank lines, and never splits on '=' or interprets words.
 */
export function splitMultilineEntries(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
