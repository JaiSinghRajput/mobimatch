import { describe, it, expect } from 'vitest';
import { normalizeText, splitMultilineEntries } from '../src';

describe('Category Entry Text Helpers', () => {
  it('splits multiline text strictly on newlines and preserves = and internal spacing', () => {
    const input = [
      '  BT6829G = Redmi Note 9 Pro = Vivo Y30  ',
      '',
      'BN46 = Redmi Note 8 = Redmi 8',
      '   ',
      'EB-BA505ABU = Samsung A50 = Samsung A30s',
    ].join('\n');

    const entries = splitMultilineEntries(input);
    expect(entries).toEqual([
      'BT6829G = Redmi Note 9 Pro = Vivo Y30',
      'BN46 = Redmi Note 8 = Redmi 8',
      'EB-BA505ABU = Samsung A50 = Samsung A30s',
    ]);
  });

  it('does not split single lines containing equals signs', () => {
    const entries = splitMultilineEntries('Redmi Note 9 Pro = Redmi Note 10');
    expect(entries).toEqual(['Redmi Note 9 Pro = Redmi Note 10']);
  });

  it('normalizes category names cleanly', () => {
    expect(normalizeText('  Battery   Cells  ')).toBe('battery cells');
  });
});
