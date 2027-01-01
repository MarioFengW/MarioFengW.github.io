import { describe, expect, it } from 'vitest';
import { scenes } from './blocks';

const sizes = [[160, 70], [160, 84], [80, 78], [80, 50], [80, 66], [160, 104], [80, 62]];

describe('figures made of squares', () => {
  Object.entries(scenes).forEach(([name, scene]) => {
    it(`${name}: keeps the same squares, inside the drawing, in every step`, () => {
      const steps = scene.steps?.length ?? 3;
      sizes.forEach(([W, H]) => {
        const count = scene.at(0, 0, W, H).blocks.length;
        for (let step = 0; step < steps; step++) {
          [0, 1.3, 4.7, 12].forEach((t) => {
            const { blocks } = scene.at(step, t, W, H);
            expect(blocks.length).toBe(count);
            blocks.filter((b) => b[4] > 0.02 && b[2] > 0.05).forEach(([x, y, s]) => {
              expect(x - s / 2, `${name} ${step} x`).toBeGreaterThanOrEqual(-1);
              expect(x + s / 2, `${name} ${step} x`).toBeLessThanOrEqual(W + 1);
              expect(y - s / 2, `${name} ${step} y`).toBeGreaterThanOrEqual(-1);
              expect(y + s / 2, `${name} ${step} y`).toBeLessThanOrEqual(H + 1);
            });
          });
        }
      });
    });
  });

  it('draws the real numbers', () => {
    const count = (name, step, colour) => scenes[name].at(step, 0, 160, 70).blocks.filter((b) => b[3] === colour && b[4] > 0).length;
    expect([0, 1, 2].map((s) => count('trips', s, 'tone'))).toEqual([83, 66, 44]);
    expect([0, 1, 2].map((s) => count('trips', s, 'ink'))).toEqual([1, 4, 8]);
    expect(['blue', 'amber', 'olive', 'cream'].map((c) => count('views', 0, c))).toEqual([32, 27, 7, 3]);
    expect(count('defects', 1, 'olive')).toBe(90);
    expect(count('letters', 1, 'amber')).toBe(45);
    expect(scenes.flag.at(1, 0, 160, 70).blocks).toHaveLength(70);
  });
});
