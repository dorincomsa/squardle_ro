import { isWord5, normalizeInput, parseWordList } from './letters';

describe('normalizeInput', () => {
  it.each([
    ['ă', 'a'],
    ['â', 'a'],
    ['î', 'i'],
    ['ș', 's'], // comma below (U+0219)
    ['ş', 's'], // cedilla (U+015F)
    ['ț', 't'], // comma below (U+021B)
    ['ţ', 't'], // cedilla (U+0163)
    ['Ă', 'a'],
    ['Ș', 's'],
    ['Ţ', 't'],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeInput(input)).toBe(expected);
  });

  it('reads "ȚARĂȘ" as "taras"', () => {
    expect(normalizeInput('ȚARĂȘ')).toBe('taras');
  });

  it('lowercases plain letters and drops non-letters', () => {
    expect(normalizeInput('CaRtE')).toBe('carte');
    expect(normalizeInput(' a-1b ')).toBe('ab');
  });
});

describe('isWord5', () => {
  it('accepts exactly five a–z letters', () => {
    expect(isWord5('carte')).toBe(true);
  });

  it.each(['cart', 'cartea', 'Carte', 'cărte', 'car e', ''])('rejects %j', (text) => {
    expect(isWord5(text)).toBe(false);
  });
});

describe('parseWordList', () => {
  it('keeps valid words, dedupes and sorts', () => {
    expect(parseWordList('radar\r\ncarte\n\ncarte\n')).toEqual(['carte', 'radar']);
  });

  it('ignores empty, short, long, uppercase and diacritic entries', () => {
    expect(parseWordList('\ncasa\ncartea\nCARTE\ncărți\n  arama  ')).toEqual(['arama']);
  });
});
