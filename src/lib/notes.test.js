import { describe, expect, it } from 'vitest';
import { breakEven, convolve, descent, growTree, judge, neighbours, notes, roundTo, route, spreadKept, startOf, values } from './notes';
import { createBandScene, renderWillow } from './willow';

const sizes = [[160, 92], [160, 110], [80, 62], [80, 78]];

describe('notes', () => {
  notes.forEach((note) => {
    it(`${note.title}: keeps its squares inside the drawing for every value`, () => {
      note.controls.forEach((c) => c.values.forEach((v) => {
        const state = { ...startOf(note), [c.key]: v };
        sizes.forEach(([W, H]) => [0, 0.9, 3.3, 8].forEach((t) => {
          const { blocks, labels } = note.at(state, t, W, H);
          expect(blocks.length).toBe(note.at(startOf(note), 0, W, H).blocks.length);
          blocks.filter((b) => b[4] > 0.02 && b[2] > 0.05).forEach(([x, y, s, colour]) => {
            expect(['blue', 'amber', 'olive', 'cream', 'faint', 'ink']).toContain(colour);
            expect(x - s / 2).toBeGreaterThanOrEqual(-1);
            expect(x + s / 2).toBeLessThanOrEqual(W + 1);
            expect(y - s / 2).toBeGreaterThanOrEqual(-1);
            expect(y + s / 2).toBeLessThanOrEqual(H + 1);
          });
          labels.forEach(([x, y]) => expect(x > 0 && x < W && y > 0 && y < H).toBe(true));
        }));
        expect(note.read(state).flat().join(' ')).not.toMatch(/NaN|undefined|Infinity/);
      }));
    });
  });

  it('computes what the text says', () => {
    expect(Math.abs(descent(1).at(-1))).toBe(0); // one step is enough
    expect(Math.abs(descent(1.9).at(-1))).toBeLessThan(0.92);
    expect(Math.abs(descent(2.1).at(-1))).toBeGreaterThan(0.92);
    expect(breakEven(20, 3)).toBe(10);
    expect(roundTo(0.4, 1)).toBe(0);
    expect(convolve('blur').every((v) => v >= 0)).toBe(true);
    const best = Math.max(...Array.from({ length: 180 }, (_, a) => spreadKept(a)));
    expect(spreadKept(30)).toBeGreaterThan(0.85);
    expect(best).toBeLessThan(1);
    expect(spreadKept(120)).toBeCloseTo(1 - spreadKept(30), 6);
    expect(growTree([{ x: 0, y: 0, c: 0 }, { x: 1, y: 0, c: 1 }], 1)).toMatchObject({ axis: 'x', cut: 0.5 });
    expect([0, 1]).toContain(neighbours(7)(0.5, 0.5));
    expect(judge(0.2).caught).toBe(20);
    expect(judge(0.8).alarms).toBe(0);
    expect(judge(0.8).lost).toBeGreaterThan(0);
    expect(route(0, 0.95)).toHaveLength(1);
    expect(values(12, 0.95)[36]).toBeCloseTo(0.95 ** (route(12, 0.95).length - 1), 6);
    const wrong = (id, key, v) => parseInt(notes.find((n) => n.id === id).read({ [key]: v }).find(([k]) => k === 'misses on new points')[1], 10);
    // Too simple and too detailed are both worse than the middle.
    expect(wrong('neighbours', 'k', 7)).toBeLessThan(Math.min(wrong('neighbours', 'k', 1), wrong('neighbours', 'k', 51)));
    expect(wrong('trees', 'depth', 3)).toBeLessThan(Math.min(wrong('trees', 'depth', 1), wrong('trees', 'depth', 9)));
  });
});

describe('branches for the other sections', () => {
  const draw = (options) => {
    const scene = createBandScene(180, 36, 1.9, options);
    const glyphs = new Uint8Array(180 * 36);
    renderWillow(scene, 1, glyphs, new Uint8Array(180 * 36));
    return (x0, x1, y0 = 0, y1 = 36) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n += glyphs[y * 180 + x] > 0; return n; };
  };
  it('hang from the top edge, or from a bough that leaves the left side free', () => {
    const edge = draw({});
    expect(edge(0, 180, 0, 10)).toBeGreaterThan(edge(0, 180, 26, 36));
    const bough = draw({ tip: 0.5 });
    expect(bough(0, 80)).toBe(0);
    expect(bough(135, 180)).toBeGreaterThan(bough(90, 135));
  });
});
