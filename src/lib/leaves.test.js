import { describe, expect, it } from 'vitest';
import { clearOf, leafAt, leafCount, SHED, shedAt } from './leaves';

describe('leaves in the wind', () => {
  it('cover the whole screen at any time and scroll', () => {
    [[1440, 900], [375, 812]].forEach(([W, H]) => [0, 7, 300].forEach((t) => [0, 5000].forEach((scroll) => {
      const quarters = new Set();
      for (let i = 0; i < leafCount(W, H); i++) {
        const { x, y, fade } = leafAt(i, t, W, H, scroll, 0.4);
        if (fade > 0.1 && x > 0 && x < W && y > 0 && y < H) quarters.add(`${x > W / 2}${y > H / 2}`);
      }
      expect(quarters.size).toBeGreaterThan(W > 1000 ? 3 : 2); // a phone holds few leaves
    })));
  });

  it('fall from the branches towards the open side', () => {
    const box = { left: 0, right: 1400, top: 0, bottom: 300 };
    const starts = (shape) => { // where the leaves that have just come off are
      const out = [];
      for (let t = 0; t < 24; t += 0.5) for (let i = 0; i < SHED; i++) { const l = shedAt(i, t, box, shape); if (l.k < 0.02) out.push(l.x); }
      return out.reduce((a, b) => a + b, 0) / out.length;
    };
    expect(starts('left')).toBeLessThan(600);
    expect(starts('right')).toBeGreaterThan(800);
    const one = (t) => shedAt(0, t, box, 'left');
    const start = [...Array(120).keys()].map((n) => n / 5).find((t) => one(t).k < 0.02);
    expect(one(start + 6).x).toBeGreaterThan(one(start).x);
  });

  it('vanish over text', () => {
    const box = [{ left: 100, right: 300, top: 100, bottom: 140 }];
    expect(clearOf(box, 200, 120)).toBe(0);
    expect(clearOf(box, 302, 120)).toBe(0);
    expect(clearOf(box, 400, 120)).toBe(1);
  });
});
