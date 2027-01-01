import { describe, expect, it } from 'vitest';
import { BOX, breathAt, look, writeKnight } from './knight';

describe('knight', () => {
  it('lies between the lawn and the tree, inside its box', () => {
    expect(look(-14, 192).ink).toMatch(/helm|visor/);
    expect(look(-322, 36).ink).toBe('plate');
    for (let x = BOX.left; x <= BOX.right; x += 15) expect(look(x, BOX.top)).toBeNull();
    for (let y = 2; y < BOX.top; y += 15) expect(look(BOX.left, y)).toBeNull();
  });

  it('is written with the sword, the helmet and the cloak in their own inks', () => {
    const cells = writeKnight({ x: 100, y: 40, kx: 0.2, ky: 0.11 });
    const inks = new Set(cells.map((c) => c.ink));
    ['plate', 'helm', 'blade', 'mail', 'cloak'].forEach((ink) => expect(inks.has(ink), ink).toBe(true));
    expect(cells.filter((c) => c.glyph).length).toBeGreaterThan(500);
    cells.forEach((c) => { expect(c.y).toBeLessThanOrEqual(40); expect(c.light).toBeLessThanOrEqual(1); });
  });

  it('breathes with the chest more than with the helmet', () => {
    expect(breathAt('chest', 1.15)).toBeGreaterThan(breathAt('helm', 1.15));
    expect(breathAt('blade', 1.15)).toBe(0);
  });
});
