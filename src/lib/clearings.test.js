import { describe, expect, it, vi } from 'vitest';
import { clearingMask, createClearingCache, toCells, withClearings } from './clearings';

describe('clearings', () => {
  it('converts screen rects to padded cell rects and drops off-screen ones', () => {
    const cells = toCells(
      [{ left: 100, right: 200, top: 150, bottom: 300 }, { left: 0, right: 50, top: -900, bottom: -800 }],
      10, 15, 100, 40
    );
    expect(cells).toHaveLength(1);
    expect(cells[0]).toEqual({ x0: 8, x1: 22, y0: 9, y1: 21 });
    expect(toCells([{ left: 0, right: 1, top: 0, bottom: 1 }], 0, 15, 10, 10)).toEqual([]);
  });

  it('is closed inside a clearing and open well outside it', () => {
    const mask = clearingMask([{ x0: 10, x1: 20, y0: 10, y1: 20 }]);
    expect(mask(15, 15)).toBe(0);
    expect(mask(60, 15)).toBe(1);
    const edge = mask(22, 15);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(1);
  });

  it('cuts the clearings out of a shape, and does nothing without any', () => {
    const shape = () => 1.2;
    expect(clearingMask([])).toBeNull();
    expect(withClearings(shape, null)).toBe(shape);
    const cut = withClearings(shape, clearingMask([{ x0: 0, x1: 5, y0: 0, y1: 5 }]));
    expect(cut(2, 2)).toBe(0);
    expect(cut(40, 30)).toBeCloseTo(1.2);
  });
});

describe('createClearingCache', () => {
  const node = (left, top, right, bottom) => ({ getBoundingClientRect: () => ({ left, top, right, bottom }) });

  it('measures the clearings once, then only again after invalidate()', () => {
    const query = vi.fn(() => [node(100, 150, 200, 300)]);
    const cache = createClearingCache(query);
    expect(query).not.toHaveBeenCalled(); // lazy: nothing measured until a frame needs it
    const mask = cache.maskFor(100, 40, 1000, 600);
    expect(cache.maskFor(100, 40, 1000, 600)).toBe(mask);
    expect(query).toHaveBeenCalledTimes(1);
    cache.invalidate();
    expect(query).toHaveBeenCalledTimes(1);
    expect(cache.maskFor(100, 40, 1000, 600)).not.toBe(mask);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('matches the live mask cell by cell', () => {
    const cache = createClearingCache(() => [node(100, 150, 200, 300)]);
    const mask = cache.maskFor(100, 40, 1000, 600);
    const live = clearingMask(toCells([{ left: 100, top: 150, right: 200, bottom: 300 }], 10, 15, 100, 40));
    for (const [x, y] of [[0, 0], [15, 15], [9, 9], [24, 22], [99, 39]]) expect(mask(x, y)).toBeCloseTo(live(x, y), 6);
  });

  it('rebuilds for a new grid or viewport size without re-measuring', () => {
    const query = vi.fn(() => [node(100, 150, 200, 300)]);
    const cache = createClearingCache(query);
    const a = cache.maskFor(100, 40, 1000, 600);
    const b = cache.maskFor(50, 20, 1000, 600);
    expect(b).not.toBe(a);
    expect(b(10, 10)).toBe(0); // 50x20 grid: the clearing covers cell (10, 10)
    expect(cache.maskFor(50, 20, 500, 600)).not.toBe(b);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('has no mask without clearings on screen', () => {
    expect(createClearingCache(() => []).maskFor(10, 10, 100, 100)).toBeNull();
    expect(createClearingCache(() => [node(0, -900, 50, -800)]).maskFor(10, 10, 100, 100)).toBeNull();
  });
});
