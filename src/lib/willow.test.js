import { describe, expect, it } from 'vitest';
import {
  BARK_SWATCH,
  LOOP_S,
  WILLOW_GLYPHS,
  WILLOW_PALETTES,
  createCrownScene,
  createRandom,
  createWillowPlayer,
  createWillowScene,
  fitWillow,
  gust,
  renderWillow,
  willowSwatches,
  createMeadowScene,
} from './willow';

const COLS = 160;
const ROWS = 50;
const scene = createWillowScene(COLS, ROWS, 2);
const frame = (t, mask = null) => {
  const glyphs = new Uint8Array(COLS * ROWS);
  const swatches = new Uint8Array(COLS * ROWS);
  const drawn = renderWillow(scene, t, glyphs, swatches, mask);
  return { glyphs, swatches, drawn };
};

describe('willow', () => {
  it('grows the same tree every time', () => {
    const a = createRandom(7);
    const b = createRandom(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(frame(3).glyphs).toEqual(frame(3).glyphs);
  });

  it('draws leaves, a lit trunk and grass with valid indexes', () => {
    const { glyphs, swatches, drawn } = frame(0);
    expect(drawn).toBeGreaterThan(800);
    expect(drawn).toBeLessThan(COLS * ROWS * 0.8); // the sky stays open
    expect(Math.max(...glyphs)).toBeLessThan(WILLOW_GLYPHS.length);
    expect(Math.max(...swatches)).toBeLessThan(willowSwatches().length);
    expect(swatches.some((s) => s >= BARK_SWATCH)).toBe(true);
    const below = glyphs.slice((ROWS - 3) * COLS);
    expect(below.some(Boolean)).toBe(true);
  });

  it('moves with the wind and loops without a seam', () => {
    expect(frame(1).glyphs).not.toEqual(frame(2.5).glyphs);
    expect(gust(300, 400, 0)).toBeCloseTo(gust(300, 400, Math.PI * 2), 6);
    const start = frame(0).glyphs;
    const end = frame(LOOP_S).glyphs;
    expect(end).toEqual(start);
  });

  it('replays computed frames instead of drawing them again', () => {
    const play = createWillowPlayer(scene);
    const first = play(0.5);
    expect(play(0.5 + LOOP_S)).toBe(first);
    expect(first.glyphs).toEqual(frame(0.5).glyphs);
    expect(play(1.5)).not.toBe(first);
  });

  it('leaves masked cells empty, so the copy stays readable', () => {
    const mask = new Float32Array(COLS * ROWS).fill(1);
    for (let y = 0; y < ROWS; y++) for (let x = 40; x < 90; x++) mask[y * COLS + x] = 0;
    const { glyphs } = frame(0, mask);
    for (let y = 0; y < ROWS; y++) for (let x = 40; x < 90; x++) expect(glyphs[y * COLS + x]).toBe(0);
  });

  it('fits the whole tree in a phone band and keeps it right of the copy on wide screens', () => {
    const phone = fitWillow(80, 25, 2);
    expect(330 * phone.kx + phone.ox).toBeGreaterThan(-6);
    expect(2420 * phone.kx + phone.ox).toBeLessThan(86);
    const wide = fitWillow(240, 75, 1.92);
    expect(1640 * wide.kx + wide.ox).toBeGreaterThan(240 * 0.55); // the trunk
  });

  it('bakes different colours per theme and keeps alphas in range', () => {
    const dark = willowSwatches(WILLOW_PALETTES.dark);
    const light = willowSwatches(WILLOW_PALETTES.light);
    expect(dark).toHaveLength(light.length);
    expect(dark[0].fg).not.toEqual(light[0].fg);
    for (const s of [...dark, ...light]) {
      expect(s.a).toBeGreaterThan(0);
      expect(s.a).toBeLessThanOrEqual(1);
    }
  });

  const cellsOf = (made) => {
    const glyphs = new Uint8Array(made.cols * made.rows);
    renderWillow(made, 2, glyphs, new Uint8Array(glyphs.length));
    return (x0, x1, y0, y1) => { let n = 0; glyphs.forEach((g, i) => { const x = i % made.cols; const y = Math.floor(i / made.cols); if (g && x >= x0 && x < x1 && y >= y0 && y < y1) n++; }); return n; };
  };

  it('brings each crown in from its side, with no straight cut above or below', () => {
    const [left, right, arch] = ['left', 'right', 'arch'].map((shape) => cellsOf(createCrownScene(320, 44, 1.83, { shape })));
    expect(left(0, 100, 0, 44)).toBeGreaterThan(600);
    expect(left(175, 320, 0, 44)).toBe(0);
    expect(right(220, 320, 0, 44)).toBeGreaterThan(600);
    expect(right(0, 145, 0, 44)).toBe(0);
    expect(arch(125, 195, 0, 44)).toBe(0);
    [left, right, arch].forEach((count) => {
      expect(count(0, 320, 0, 1)).toBeLessThan(12);
      expect(count(0, 320, 43, 44)).toBeLessThan(12);
    });
  });

  it('stands on the lawn of the end, with room for the knight on its left', () => {
    [[320, 60], [80, 34]].forEach(([cols, rows]) => {
      const made = createMeadowScene(cols, rows, 1.83);
      expect(cellsOf(made)(0, cols, 0, Math.floor(made.base.y))).toBeGreaterThan(cols * 2);
      expect(made.base.x / cols).toBeGreaterThan(0.5);
      expect(made.trunk.length).toBeGreaterThan(8);
    });
  });
});
