import { describe, expect, it } from 'vitest';
import { breakEven, convolve, descent, growTree, judge, neighbours, notes, roundTo, route, spreadKept, startOf, values } from './notes';
import { beats } from './beats';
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
            expect(['blue', 'sky', 'frost', 'mist', 'amber', 'olive', 'green', 'cream', 'faint', 'ink']).toContain(colour);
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

describe('the steps of each note', () => {
  it('exist for every note and use only values that its controls have', () => {
    notes.forEach((note) => {
      expect(beats[note.id]?.length, note.id).toBeGreaterThan(2);
      beats[note.id].forEach(([text, state]) => Object.entries(state).forEach(([key, value]) => {
        expect(note.controls.find((c) => c.key === key)?.values, `${note.id}: ${text}`).toContain(value);
      }));
    });
  });
  it('say the numbers that the figures measure', () => {
    const read = (id, i) => JSON.stringify(notes.find((n) => n.id === id).read({ ...startOf(notes.find((n) => n.id === id)), ...beats[id][i][1] }));
    expect(read('components', 0)).toContain('7%');
    expect(read('components', 2)).toContain('93%');
    expect(read('threshold', 0)).toMatch(/20 of 20.*66/);
    expect(read('threshold', 1)).toMatch(/17 of 20.*11/);
    expect(read('threshold', 2)).toContain('3 of 20');
  });
});

describe('branches of the covers', () => {
  it('hang from the top edge and leave the left side open', () => {
    const glyphs = new Uint8Array(180 * 36);
    renderWillow(createBandScene(180, 36, 1.9), 1, glyphs, new Uint8Array(180 * 36));
    const count = (x0, x1, y0, y1) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n += glyphs[y * 180 + x] > 0; return n; };
    expect(count(0, 180, 0, 10)).toBeGreaterThan(count(0, 180, 26, 36));
    expect(count(0, 60, 0, 36)).toBe(0);
  });

  it('hang in another place for each shape', () => {
    const halves = (shape) => {
      const glyphs = new Uint8Array(180 * 36);
      renderWillow(createBandScene(180, 36, 1.9, { shape }), 1, glyphs, new Uint8Array(180 * 36));
      const out = [0, 0, 0];
      glyphs.forEach((g, i) => { if (g) out[Math.floor((i % 180) / 60)]++; });
      return out;
    };
    const [left, arch, curtain] = ['left', 'arch', 'curtain'].map(halves);
    expect(left[0]).toBeGreaterThan(left[2] * 5);
    expect(Math.min(arch[0], arch[2])).toBeGreaterThan(arch[1] * 3);
    expect(Math.min(...curtain)).toBeGreaterThan(50);
  });
});
