import { describe, expect, it } from 'vitest';
import { clearOf, leafAt, leafCount } from './leaves';

describe('leaves in the wind', () => {
  it('cover the whole screen at any time and scroll', () => {
    [[1440, 900], [375, 812]].forEach(([W, H]) => [0, 7, 300].forEach((t) => [0, 5000].forEach((scroll) => {
      const quarters = new Set();
      for (let i = 0; i < leafCount(W, H); i++) {
        const { x, y } = leafAt(i, t, W, H, scroll);
        expect(x >= -30 && x <= W + 30 && y >= -30 && y <= H + 30).toBe(true);
        quarters.add(`${x > W / 2}${y > H / 2}`);
      }
      expect(quarters.size).toBe(4);
    })));
  });

  it('vanish over text', () => {
    const box = [{ left: 100, right: 300, top: 100, bottom: 140 }];
    expect(clearOf(box, 200, 120)).toBe(0);
    expect(clearOf(box, 302, 120)).toBe(0);
    expect(clearOf(box, 400, 120)).toBe(1);
  });
});
