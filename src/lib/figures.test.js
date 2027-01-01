import { describe, expect, it } from 'vitest';
import * as figures from './figures';
import results from '../data/results.json';

describe('figures', () => {
  it.each(['carry', 'handover', 'layout', 'drive', 'views', 'even'])('%s draws finite numbers at every width', (name) => {
    for (const w of [280, 340, 560, 640]) {
      const { h, svg } = figures[name](w, { C: 12, b: 3 });
      expect(h).toBeGreaterThan(100);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it('keeps the measured values that the text quotes', () => {
    const last = results.layout.lines.map((l) => l[6]);
    expect(last).toHaveLength(36);
    expect(Math.min(...last)).toBeCloseTo(1.66, 2);
    expect(Math.max(...last)).toBeCloseTo(3.73, 2);
    expect(Math.max(...results.drive.map((p) => p[2]))).toBeCloseTo(3.4, 1);
    expect(figures.breakEven(12, 3)).toBe(6);
  });
});
