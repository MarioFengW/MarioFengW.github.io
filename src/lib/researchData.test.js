import { describe, expect, it } from 'vitest';
import { ARENA_MATRICES, asciiMeter, HANDOVER_RESULTS, PP_GPUS, ppDecision } from './researchData';

describe('researchData explorers', () => {
  it('computes accurate PP cost-controller verdicts across GPU, horizon, and tight budget', () => {
    const h64 = ppDecision('rtx4090', 64, false);
    expect(h64.headline).toContain('1.66–3.73×');
    expect(h64.bars.length).toBeGreaterThanOrEqual(2);

    const h1 = ppDecision('rtx5070ti', 1, false);
    expect(h1.winner).toContain('Keep-Indexed');
    expect(h1.detail).toContain('0.38×');

    const h8 = ppDecision('rtx3090', 8, false);
    expect(h8.winner).toContain('Compact');

    const tight = ppDecision('rtx4090', 64, true);
    expect(tight.winner).toContain('Masked');
    expect(tight.headline).toContain('Zero OOM');
    expect(PP_GPUS).toHaveLength(3);
  });

  it('exposes exact arena matrices, handover results, and clamped ASCII meters', () => {
    expect(ARENA_MATRICES[1][0][1]).toBe('83 ± 4');
    expect(ARENA_MATRICES[4][0][1]).toBe('66 ± 6');
    expect(ARENA_MATRICES[8][0][1]).toBe('44 ± 2');
    expect(HANDOVER_RESULTS.single.waiting).toBe(7);
    expect(HANDOVER_RESULTS.varied.waiting).toBe(95);

    expect(asciiMeter(0, 10)).toBe('[..........]');
    expect(asciiMeter(1, 10)).toBe('[##########]');
    expect(asciiMeter(2, 10)).toBe('[##########]');
  });
});
