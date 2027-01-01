import { describe, expect, it } from 'vitest';
import { ARENA_AGENTS, ARENA_MATRICES } from './researchData';

describe('arena results', () => {
  it('keeps the published success rates of the two designs together', () => {
    expect([1, 4, 8].map((n) => ARENA_MATRICES[n][0][1])).toEqual(['83 ± 4', '66 ± 6', '44 ± 2']);
    [1, 4, 8].forEach((n) => ARENA_MATRICES[n].forEach((row) => expect(row).toHaveLength(ARENA_AGENTS.length)));
  });
});
