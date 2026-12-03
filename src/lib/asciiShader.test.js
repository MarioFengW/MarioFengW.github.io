import { describe, expect, it } from 'vitest';
import {
  ATLAS_GLYPHS,
  MATERIAL_GLYPHS,
  PALETTES,
  SWATCH,
  bayerThreshold,
  edgeGlyphIndex,
  getSwatches,
  lanternLight,
  mixRgb,
  renderGlyphBuffer,
  shadeCell,
} from './asciiShader';

// shadeCell packs (swatch << 8) | glyph; 0 is empty space.
const unpack = (packed) => ({ char: ATLAS_GLYPHS[packed & 0xff], swatch: packed >> 8 });
const shade = ({ x = 4, y = 4, t = 0, density = 0.5, hue = 0.3, star = 0, gradX = 0, gradY = 0, lantern = 0 } = {}) =>
  shadeCell(x, y, t, density, hue, star, gradX, gradY, lantern);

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

  it('edgeGlyphIndex maps vertical, horizontal, and diagonal gradients to contour strokes', () => {
    expect(ATLAS_GLYPHS[edgeGlyphIndex(1, 0)]).toBe('|');
    expect(ATLAS_GLYPHS[edgeGlyphIndex(0, 1)]).toBe('-');
    expect(['/', '\\']).toContain(ATLAS_GLYPHS[edgeGlyphIndex(1, 1)]);
    expect(['/', '\\']).toContain(ATLAS_GLYPHS[edgeGlyphIndex(1, -1)]);
  });

  it('lanternLight peaks at pointer, decays radially and is cut off far away', () => {
    expect(lanternLight(10, 10, null)).toBe(0);
    const center = lanternLight(10, 10, { x: 10, y: 10 });
    const near = lanternLight(14, 10, { x: 10, y: 10 });
    const far = lanternLight(40, 30, { x: 10, y: 10 });
    expect(center).toBeCloseTo(1, 5);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThan(center);
    expect(far).toBe(0);
  });

  it('lanternLight scales with pointer.strength', () => {
    expect(lanternLight(10, 10, { x: 10, y: 10, strength: 0.5 })).toBeCloseTo(0.5, 5);
    expect(lanternLight(10, 10, { x: 10, y: 10, strength: 0 })).toBe(0);
  });
});

describe('atlas alphabet and swatches', () => {
  it('holds every material glyph and contour stroke, with index 0 left empty', () => {
    expect(ATLAS_GLYPHS[0]).toBe(' ');
    const all = [...Object.values(MATERIAL_GLYPHS).flat(), '-', '/', '|', '\\'];
    for (const ch of all) expect(ATLAS_GLYPHS.indexOf(ch)).toBeGreaterThan(0);
  });

  it('has one swatch per SWATCH entry in both themes, with distinct light colours', () => {
    const dark = getSwatches(PALETTES.dark);
    const light = getSwatches(PALETTES.light);
    expect(dark).toHaveLength(Object.keys(SWATCH).length);
    expect(light).toHaveLength(dark.length);
    expect(Math.max(...Object.values(SWATCH))).toBe(dark.length - 1);
    expect(light[SWATCH.BODY_ACCENT].fg).not.toEqual(dark[SWATCH.BODY_ACCENT].fg);
    expect(light[SWATCH.STAR].bg).toBeNull();
  });

  it('leaves faint gas untinted, so clearings fade out instead of showing as a box', () => {
    for (const palette of [PALETTES.dark, PALETTES.light]) {
      const swatches = getSwatches(palette);
      for (const faint of [SWATCH.DUST, SWATCH.MIST]) {
        expect(swatches[faint].bg).toBeNull();
        expect(swatches[faint].ba).toBe(0);
      }
      // Denser material keeps its cell tint.
      expect(swatches[SWATCH.BODY_ACCENT].ba).toBeGreaterThan(0);
    }
  });
});

describe('shadeCell', () => {
  it('returns 0 for empty space below threshold', () => {
    expect(shade({ density: 0.01 })).toBe(0);
  });

  it('draws stars, dim or bright', () => {
    const bright = unpack(shade({ density: 0, star: 0.9 }));
    expect(MATERIAL_GLYPHS.star).toContain(bright.char);
    expect(bright.swatch).toBe(SWATCH.STAR);
    expect(unpack(shade({ density: 0, star: 0.2 })).swatch).toBe(SWATCH.STAR_DIM);
  });

  it('draws directional contours on sharp shape edges, warm under the lantern', () => {
    const edge = unpack(shade({ density: 0.6, gradX: 0.8 }));
    expect(edge).toEqual({ char: '|', swatch: SWATCH.EDGE });
    expect(unpack(shade({ density: 0.6, gradX: 0.8, lantern: 0.5 })).swatch).toBe(SWATCH.EDGE_WARM);
  });

  it('picks the glyph pool by material density: mist, body, dense, and ember under the lantern', () => {
    const mist = unpack(shade({ density: 0.2 }));
    expect(MATERIAL_GLYPHS.mist).toContain(mist.char);
    expect([SWATCH.DUST, SWATCH.MIST]).toContain(mist.swatch);

    const body = unpack(shade({ density: 0.6, hue: 0.8 }));
    expect([...MATERIAL_GLYPHS.body, '/', '\\']).toContain(body.char);
    expect([SWATCH.BODY_ROSE_DIM, SWATCH.BODY_ROSE]).toContain(body.swatch);
    expect([SWATCH.BODY_MOSS, SWATCH.BODY_ACCENT]).toContain(unpack(shade({ density: 0.6, hue: 0.2 })).swatch);

    const dense = unpack(shade({ density: 1.2 }));
    expect(MATERIAL_GLYPHS.dense).toContain(dense.char);
    expect(dense.swatch).toBe(SWATCH.CORE);

    const ember = unpack(shade({ density: 1.2, lantern: 0.9 }));
    expect(MATERIAL_GLYPHS.ember).toContain(ember.char);
  });

  it('bends body glyphs with the wind', () => {
    const seen = new Set();
    for (let x = 0; x < 80; x++) {
      for (let t = 0; t < 6; t += 0.5) seen.add(unpack(shade({ x, y: 3, t, density: 0.55 })).char);
    }
    expect(seen.has('/') || seen.has('\\')).toBe(true);
  });

  it('warms mist and body swatches under the pointer lantern', () => {
    expect(unpack(shade({ density: 0.2, lantern: 0.5 })).swatch).toBe(SWATCH.WARM_MIST);
    expect(unpack(shade({ density: 0.5, lantern: 0.3 })).swatch).toBe(SWATCH.WARM_MIST);
    expect(unpack(shade({ density: 0.5, lantern: 0.6 })).swatch).toBe(SWATCH.WARM_BODY);
  });
});

describe('renderGlyphBuffer', () => {
  const run = (cols, rows, ...args) => {
    const g = new Uint8Array(cols * rows);
    const s = new Uint8Array(cols * rows);
    const n = renderGlyphBuffer(cols, rows, ...args, g, s);
    return { n, g, s };
  };
  const box = (x, y) => (x > 10 && x < 30 && y > 4 && y < 12 ? 1.25 : 0.04);

  it('handles empty dimensions', () => {
    expect(renderGlyphBuffer(0, 10, 1, null, null, 0, new Uint8Array(0), new Uint8Array(0))).toBe(0);
  });

  it('writes valid glyph and swatch indices deterministically', () => {
    const a = run(40, 16, 2.5, { x: 20, y: 8 }, box, 0);
    const b = run(40, 16, 2.5, { x: 20, y: 8 }, box, 0);
    expect(a.n).toBeGreaterThan(50);
    expect(a.n).toBe(b.n);
    expect(Array.from(a.g)).toEqual(Array.from(b.g));
    expect(Array.from(a.s)).toEqual(Array.from(b.s));
    expect(a.g.every((v) => v < ATLAS_GLYPHS.length)).toBe(true);
    expect(a.s.every((v) => v <= SWATCH.STAR)).toBe(true);
    expect(a.g.filter((v) => v > 0)).toHaveLength(a.n);
  });

  it('draws contour edges around a sharp sculpted shape and reuses a shape buffer', () => {
    const shapeBuf = new Float32Array(40 * 16);
    const g = new Uint8Array(40 * 16);
    const s = new Uint8Array(40 * 16);
    renderGlyphBuffer(40, 16, 1, null, box, 0, g, s, shapeBuf);
    expect(Array.from(s).some((v, i) => g[i] && v === SWATCH.EDGE)).toBe(true);
    expect(shapeBuf[5 * 40 + 20]).toBe(1.25);
  });

  it('leaves clearings empty except for stars', () => {
    const { g, s } = run(60, 20, 4, null, () => 0, 0);
    for (let i = 0; i < g.length; i++) {
      if (g[i]) {
        expect(MATERIAL_GLYPHS.star).toContain(ATLAS_GLYPHS[g[i]]);
        expect([SWATCH.STAR_DIM, SWATCH.STAR]).toContain(s[i]);
      }
    }
  });

  it('leaves the warm swatches to the GPU when gpuLantern is set', () => {
    const warm = (s, g) => Array.from(s).some((v, i) => g[i] && (v === SWATCH.WARM_MIST || v === SWATCH.WARM_BODY || v === SWATCH.EDGE_WARM));
    const pointer = { x: 20, y: 8, strength: 1 };
    const cpu = run(40, 16, 1, pointer, () => 0.5, 0);
    expect(warm(cpu.s, cpu.g)).toBe(true);
    const g = new Uint8Array(40 * 16);
    const s = new Uint8Array(40 * 16);
    renderGlyphBuffer(40, 16, 1, pointer, () => 0.5, 0, g, s, null, { gpuLantern: true });
    expect(warm(s, g)).toBe(false);
    expect(g.some((v) => v > 0)).toBe(true);
  });

  it('a faded-out pointer (strength 0) draws the same frame as no pointer', () => {
    const none = run(30, 10, 2, null, null, 0);
    const faded = run(30, 10, 2, { x: 15, y: 5, strength: 0 }, null, 0);
    expect(Array.from(faded.g)).toEqual(Array.from(none.g));
    expect(Array.from(faded.s)).toEqual(Array.from(none.s));
  });

  it('samples the page-wide gas at the field offset', () => {
    const a = run(30, 10, 2, null, null, 0);
    const b = run(30, 10, 2, null, null, 7);
    expect(Array.from(a.g)).not.toEqual(Array.from(b.g));
  });
});
