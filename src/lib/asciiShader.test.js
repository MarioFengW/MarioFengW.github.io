import { describe, expect, it } from 'vitest';
import {
  MATERIAL_GLYPHS,
  PALETTES,
  bayerThreshold,
  edgeGlyphForGradient,
  lanternLight,
  mixRgb,
  renderGlyphFrame,
  shadeCell,
} from './asciiShader';

const cell = (overrides) => ({
  x: 4,
  y: 4,
  t: 0,
  sample: { density: 0.5, hue: 0.3, star: 0 },
  sculptedDensity: 0.5,
  ...overrides,
});

describe('asciiShader primitives', () => {
  it('mixRgb clamps and interpolates endpoints accurately', () => {
    expect(mixRgb([0, 100, 200], [100, 200, 0], 0)).toEqual([0, 100, 200]);
    expect(mixRgb([0, 100, 200], [100, 200, 0], 1)).toEqual([100, 200, 0]);
    expect(mixRgb([0, 100, 200], [100, 200, 0], 0.5)).toEqual([50, 150, 100]);
    expect(mixRgb([0, 0, 0], [10, 10, 10], 5)).toEqual([10, 10, 10]);
  });

  it('bayerThreshold stays centered in -0.5..0.5 and tiles every 4 cells', () => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const v = bayerThreshold(x, y);
        expect(v).toBeGreaterThan(-0.5);
        expect(v).toBeLessThan(0.5);
        expect(v).toBe(bayerThreshold(x + 4, y + 4));
      }
    }
  });

  it('edgeGlyphForGradient maps vertical, horizontal, and diagonal gradients to contour strokes', () => {
    expect(edgeGlyphForGradient(1, 0)).toBe('|');
    expect(edgeGlyphForGradient(0, 1)).toBe('-');
    expect(['/', '\\']).toContain(edgeGlyphForGradient(1, 1));
    expect(['/', '\\']).toContain(edgeGlyphForGradient(1, -1));
  });

  it('lanternLight peaks at pointer and decays radially', () => {
    expect(lanternLight(10, 10, null)).toBe(0);
    const center = lanternLight(10, 10, { x: 10, y: 10 });
    const near = lanternLight(14, 10, { x: 10, y: 10 });
    const far = lanternLight(40, 30, { x: 10, y: 10 });
    expect(center).toBeCloseTo(1, 5);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThan(center);
  });
});

describe('shadeCell', () => {
  it('returns null for empty space below threshold', () => {
    expect(shadeCell(cell({ sample: { density: 0.01, hue: 0.5, star: 0 }, sculptedDensity: 0.01 }))).toBeNull();
  });

  it('draws stars and directional contours', () => {
    const star = shadeCell(cell({ sample: { density: 0, hue: 0.5, star: 0.9 }, sculptedDensity: 0 }));
    expect(star.material).toBe('star');
    expect(MATERIAL_GLYPHS.star).toContain(star.char);
    expect(star.bg).toBeNull();

    const edge = shadeCell(cell({ x: 5, y: 5, t: 1, sculptedDensity: 0.6, gradX: 0.8, gradY: 0 }));
    expect(edge.material).toBe('edge');
    expect(edge.char).toBe('|');
  });

  it('picks the glyph pool by material density: mist, body, dense, and ember under the lantern', () => {
    const mist = shadeCell(cell({ sculptedDensity: 0.2 }));
    expect(mist.material).toBe('mist');
    expect(MATERIAL_GLYPHS.mist).toContain(mist.char);

    const body = shadeCell(cell({ sculptedDensity: 0.6, sample: { density: 0.6, hue: 0.8, star: 0 } }));
    expect(body.material).toBe('body');
    expect([...MATERIAL_GLYPHS.body, '/', '\\']).toContain(body.char);

    const dense = shadeCell(cell({ sculptedDensity: 1.2 }));
    expect(dense.material).toBe('dense');
    expect(MATERIAL_GLYPHS.dense).toContain(dense.char);

    const ember = shadeCell(cell({ sculptedDensity: 1.2, lantern: 0.9 }));
    expect(ember.material).toBe('dense');
    expect(MATERIAL_GLYPHS.ember).toContain(ember.char);
  });

  it('bends body glyphs with the wind', () => {
    const seen = new Set();
    for (let x = 0; x < 80; x++) {
      for (let t = 0; t < 6; t += 0.5) {
        const res = shadeCell(cell({ x, y: 3, t, sculptedDensity: 0.55 }));
        if (res && res.material === 'body') seen.add(res.char);
      }
    }
    expect(seen.has('/') || seen.has('\\')).toBe(true);
  });

  it('warms foreground RGB and lifts cell surface tint under the pointer lantern', () => {
    const base = shadeCell(cell({ x: 10, y: 10, sample: { density: 0.5, hue: 0.2, star: 0 }, lantern: 0 }));
    const lit = shadeCell(cell({ x: 10, y: 10, sample: { density: 0.5, hue: 0.2, star: 0 }, lantern: 0.9 }));
    expect(lit.fg[0]).toBeGreaterThan(base.fg[0]);
    expect(lit.bgAlpha).toBeGreaterThan(base.bgAlpha);
    expect(lit.bgAlpha).toBeLessThanOrEqual(0.24);
  });

  it('uses the light palette when the theme is light', () => {
    const dark = shadeCell(cell({ palette: PALETTES.dark }));
    const light = shadeCell(cell({ palette: PALETTES.light }));
    expect(light.fg).not.toEqual(dark.fg);
    expect(light.bgAlpha).toBeLessThan(dark.bgAlpha);
  });
});

describe('renderGlyphFrame', () => {
  it('handles empty dimensions and stays deterministic', () => {
    expect(renderGlyphFrame(0, 10, 1)).toEqual([]);
    expect(renderGlyphFrame(10, 0, 1)).toEqual([]);
    const a = renderGlyphFrame(40, 16, 2.5, { x: 20, y: 8 });
    const b = renderGlyphFrame(40, 16, 2.5, { x: 20, y: 8 });
    expect(a.length).toBeGreaterThan(0);
    expect(a).toEqual(b);
    expect(a.every((c) => c.x >= 0 && c.x < 40 && c.y >= 0 && c.y < 16)).toBe(true);
  });

  it('produces edge material cells when sculpting a sharp geometric shape', () => {
    const box = (x, y) => (x > 10 && x < 30 && y > 4 && y < 12 ? 1.25 : 0.04);
    const cells = renderGlyphFrame(40, 16, 1, null, box, 0, PALETTES.dark);
    expect(cells.some((c) => c.material === 'edge')).toBe(true);
  });
});
