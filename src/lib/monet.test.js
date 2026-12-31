import { describe, expect, it } from 'vitest';
import {
  MONET_GLYPHS,
  MONET_PALETTES,
  MONET_SCENES,
  createMonetCanvas,
  monetSwatches,
  renderMonet,
} from './monet';

describe('monet impressionist ASCII engine', () => {
  it('renders every Monet scene with valid glyph and swatch indices', () => {
    const cols = 120;
    const rows = 40;
    const canvas = createMonetCanvas(cols, rows);
    const glyphs = new Uint8Array(cols * rows);
    const swatches = new Uint8Array(cols * rows);
    const maxSwatch = monetSwatches(MONET_PALETTES.dark).length;

    Object.keys(MONET_SCENES).forEach((id) => {
      const drawn = renderMonet(canvas, id, 3.5, glyphs, swatches, null);
      expect(drawn, id).toBeGreaterThan(80);
      expect(Math.max(...glyphs), id).toBeLessThan(MONET_GLYPHS.length);
      expect(Math.max(...swatches), id).toBeLessThan(maxSwatch);
    });
  });

  it('cross-fades smoothly between two Monet scenes and respects clearing masks', () => {
    const cols = 80;
    const rows = 30;
    const canvas = createMonetCanvas(cols, rows);
    const gA = new Uint8Array(cols * rows);
    const sA = new Uint8Array(cols * rows);
    const gMid = new Uint8Array(cols * rows);
    const sMid = new Uint8Array(cols * rows);

    renderMonet(canvas, 'bridge', 2, gA, sA, null);
    const midDrawn = renderMonet(canvas, 'sail', 2, gMid, sMid, null, 'bridge', 0.5);
    expect(midDrawn).toBeGreaterThan(50);
    expect(Array.from(gMid)).not.toEqual(Array.from(gA));

    // Zero mask clears strokes cleanly (leaving at most subtle dim dots in sky).
    const mask = new Float32Array(cols * rows).fill(0);
    const gClear = new Uint8Array(cols * rows);
    const sClear = new Uint8Array(cols * rows);
    const cleared = renderMonet(canvas, 'bridge', 2, gClear, sClear, mask);
    expect(cleared).toBeLessThan(20);
  });

  it('builds distinct dark twilight and light Giverny paper palettes', () => {
    const dark = monetSwatches(MONET_PALETTES.dark);
    const light = monetSwatches(MONET_PALETTES.light);
    expect(dark).toHaveLength(light.length);
    expect(dark[0].fg).not.toEqual(light[0].fg);
    for (const s of [...dark, ...light]) {
      expect(s.a).toBeGreaterThan(0);
      expect(s.a).toBeLessThanOrEqual(1);
    }
  });
});
