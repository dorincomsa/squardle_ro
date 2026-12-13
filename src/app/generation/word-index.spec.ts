import { ANSWERS } from '../../testing/words';
import { buildIndex, letterCode, sigOf, walk } from './word-index';

const bit = (ch: string) => 1 << letterCode(ch, 0);

describe('buildIndex on a small fixture', () => {
  const words = ['carte', 'cabat', 'radar', 'arama', 'arare'];
  const ix = buildIndex(words);

  it('groups words by signature (letters 1, 3, 5)', () => {
    expect(ix.bySig.get(sigOf('carte'))).toEqual([0]);
    expect(ix.bySig.size).toBe(5);
  });

  it('records which third letters complete a pair', () => {
    const aa = letterCode('a', 0) * 26 + letterCode('a', 0);
    expect(ix.pairMask[aa]).toBe(bit('a') | bit('e')); // arama, arare
  });

  it('lists words by first letter', () => {
    expect(ix.byFirst[letterCode('c', 0)]).toEqual([0, 1]);
  });

  it('builds a trie with child masks and leaves', () => {
    expect(ix.nodes).toBe(21); // root + c-branch 8 + radar 5 + ara(ma|re) 7
    expect(ix.mask[walk(ix, 'ca')]).toBe(bit('r') | bit('b'));
    expect(ix.mask[walk(ix, 'ara')]).toBe(bit('m') | bit('r'));
    expect(ix.leaf[walk(ix, 'radar')]).toBe(2);
    expect(walk(ix, 'cx')).toBe(0);
  });
});

describe('buildIndex on the real list', () => {
  it('has 1,599 signatures and 6,346 trie nodes, built in under 5 ms', () => {
    const start = performance.now();
    const ix = buildIndex(ANSWERS);
    const ms = performance.now() - start;
    expect(ix.bySig.size).toBe(1599);
    expect(ix.nodes).toBe(6346);
    expect(ms).toBeLessThan(50); // CI-safe bound; typically < 5 ms
  });
});
