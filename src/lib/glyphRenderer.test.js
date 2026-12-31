import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ATLAS_GLYPHS, PALETTES, getSwatches } from './asciiShader';
import { MONET_GLYPHS, MONET_PALETTES, monetSwatches } from './monet';
import { buildSpriteAtlas, createGlyphRenderer } from './glyphRenderer';
import { createFakeGL, mockCanvasContexts } from '../test/canvas';

const SWATCHES = getSwatches().length;
const layout = { cellW: 8, cellH: 15, dpr: 1 };

describe('buildSpriteAtlas', () => {
  beforeEach(() => mockCanvasContexts());

  it('bakes every glyph in every swatch into device-pixel tiles', () => {
    const atlas = buildSpriteAtlas(PALETTES.dark, '500 13px monospace', 7.5, 15, 2);
    expect(atlas.tileW).toBe(15);
    expect(atlas.tileH).toBe(30);
    expect(atlas.canvas.width).toBe(ATLAS_GLYPHS.length * 15);
    expect(atlas.canvas.height).toBe(SWATCHES * 30);
    const ctx = atlas.canvas.getContext('2d');
    expect(ctx.font).toBe('500 13px monospace');
    expect(ctx.texts).toHaveLength((ATLAS_GLYPHS.length - 1) * SWATCHES);
    expect(ctx.texts.map((t) => t[0])).not.toContain(' ');
  });

  it('uses the palette colours, so light and dark atlases differ', () => {
    const dark = buildSpriteAtlas(PALETTES.dark, '13px monospace', 8, 15, 1).canvas.getContext('2d');
    const light = buildSpriteAtlas(PALETTES.light, '13px monospace', 8, 15, 1).canvas.getContext('2d');
    expect(light.texts.map((t) => t[3])).not.toEqual(dark.texts.map((t) => t[3]));
  });

  it('returns null when 2D canvas is unavailable', () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    expect(buildSpriteAtlas(PALETTES.dark, '13px monospace', 8, 15, 1)).toBeNull();
  });
});

describe('createGlyphRenderer', () => {
  it('returns null when the canvas has no context at all', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(createGlyphRenderer(document.createElement('canvas'))).toBeNull();
  });

  describe('Canvas 2D fallback', () => {
    let contexts;
    beforeEach(() => {
      contexts = mockCanvasContexts({ webgl2: false });
    });

    it('blits each non-empty cell from its atlas tile', () => {
      const canvas = document.createElement('canvas');
      const renderer = createGlyphRenderer(canvas);
      expect(renderer.kind).toBe('2d');
      const atlas = buildSpriteAtlas(PALETTES.dark, '13px monospace', 8, 15, 1);

      renderer.draw(3, 2, new Uint8Array([0, 1, 0, 0, 0, 2]), new Uint8Array([0, 4, 0, 0, 0, 13]), layout);
      expect(contexts.get(canvas).frame).toEqual([]); // nothing before an atlas is uploaded

      renderer.uploadAtlas(atlas);
      renderer.draw(3, 2, new Uint8Array([0, 1, 0, 0, 0, 2]), new Uint8Array([0, 4, 0, 0, 0, 13]), layout);
      expect(contexts.get(canvas).frame).toEqual([
        [1 * 8, 4 * 15, 8, 15, 8, 0],
        [2 * 8, 13 * 15, 8, 15, 16, 15],
      ]);
      renderer.dispose();
    });
  });

  describe('WebGL2', () => {
    let contexts;
    beforeEach(() => {
      contexts = mockCanvasContexts({ webgl2: true });
    });
    const count = (gl, name) => gl.calls.filter((c) => c[0] === name).length;

    function setup() {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 30;
      const renderer = createGlyphRenderer(canvas);
      const gl = contexts.get(canvas);
      const atlas = buildSpriteAtlas(PALETTES.dark, '13px monospace', 8, 15, 1);
      return { canvas, renderer, gl, atlas };
    }
    const g = new Uint8Array([0, 1, 0, 0, 0, 2]);
    const s = new Uint8Array([0, 4, 0, 0, 0, 13]);

    it('compiles one program and draws a whole frame in one call', () => {
      const { renderer, gl, atlas } = setup();
      expect(renderer.kind).toBe('webgl2');
      expect(count(gl, 'linkProgram')).toBe(1);

      renderer.draw(3, 2, g, s, layout);
      expect(count(gl, 'drawArrays')).toBe(0); // no atlas yet

      renderer.uploadAtlas(atlas);
      expect(gl.calls.some((c) => c[0] === 'texImage2D' && c.includes(atlas.canvas))).toBe(true);
      renderer.draw(3, 2, g, s, layout);
      renderer.draw(3, 2, g, s, layout);
      expect(count(gl, 'drawArrays')).toBe(2);
      // Cell index textures: allocated once (R8UI), then updated in place.
      expect(gl.calls.filter((c) => c[0] === 'texImage2D' && c.includes('R8UI'))).toHaveLength(2);
      expect(gl.calls.filter((c) => c[0] === 'texSubImage2D' && c.includes(g))).toHaveLength(1);
      expect(gl.calls.some((c) => c[0] === 'uniform2f' && c[2] === 8 && c[3] === 15)).toBe(true);
      expect(gl.calls.some((c) => c[0] === 'uniform2i' && c[2] === 8 && c[3] === 15)).toBe(true);
    });

    it('re-allocates the cell textures when the grid changes size', () => {
      const { renderer, gl, atlas } = setup();
      renderer.uploadAtlas(atlas);
      renderer.draw(3, 2, g, s, layout);
      renderer.draw(2, 3, g, s, layout);
      expect(gl.calls.filter((c) => c[0] === 'texImage2D' && c.includes('R8UI'))).toHaveLength(4);
    });

    it('pauses on context loss and rebuilds everything when the context returns', () => {
      const { canvas, renderer, gl, atlas } = setup();
      renderer.uploadAtlas(atlas);
      const lost = new Event('webglcontextlost', { cancelable: true });
      canvas.dispatchEvent(lost);
      expect(lost.defaultPrevented).toBe(true);
      renderer.draw(3, 2, g, s, layout);
      expect(count(gl, 'drawArrays')).toBe(0);

      canvas.dispatchEvent(new Event('webglcontextrestored'));
      expect(count(gl, 'linkProgram')).toBe(2);
      renderer.draw(3, 2, g, s, layout);
      expect(count(gl, 'drawArrays')).toBe(1);
      expect(gl.calls.filter((c) => c[0] === 'texImage2D' && c.includes(atlas.canvas))).toHaveLength(2);
    });

    it('releases its GPU objects and listeners on dispose', () => {
      const { canvas, renderer, gl, atlas } = setup();
      renderer.uploadAtlas(atlas);
      renderer.dispose();
      expect(count(gl, 'deleteProgram')).toBe(1);
      expect(count(gl, 'deleteTexture')).toBe(3);
      expect(count(gl, 'deleteVertexArray')).toBe(1);
      const lost = new Event('webglcontextlost', { cancelable: true });
      canvas.dispatchEvent(lost);
      expect(lost.defaultPrevented).toBe(false);
      renderer.draw(3, 2, g, s, layout);
      expect(count(gl, 'drawArrays')).toBe(0);
    });

    it('lights the lantern from the pointer and repaints it without re-uploading cells', () => {
      const { renderer, gl, atlas } = setup();
      const uniform = (name) => gl.calls.filter((c) => c[1] && c[1].name === name);
      renderer.drawLantern({ x: 1, y: 1, strength: 1 }, 3, 2);
      expect(count(gl, 'drawArrays')).toBe(0); // nothing drawn yet

      renderer.uploadAtlas(atlas, PALETTES.dark);
      expect(uniform('uSignal').at(-1)[2]).toEqual(PALETTES.dark.signal.map((c) => c / 255));
      expect(uniform('uLight').at(-1)[2]).toBe(0);
      renderer.draw(3, 2, g, s, layout, null);
      expect(uniform('uLantern').at(-1)[2]).toBe(0); // no pointer: lantern off

      const uploads = gl.calls.filter((c) => c[0] === 'texSubImage2D' || c[0] === 'texImage2D').length;
      renderer.drawLantern({ x: 2, y: 1, strength: 0.5 }, 3, 2);
      expect(count(gl, 'drawArrays')).toBe(2);
      expect(uniform('uLantern').at(-1)[2]).toBe(0.5);
      expect(uniform('uPointer').at(-1).slice(2)).toEqual([2, 1]);
      expect(gl.calls.filter((c) => c[0] === 'texSubImage2D' || c[0] === 'texImage2D')).toHaveLength(uploads);

      renderer.drawLantern({ x: 2, y: 1, strength: 1 }, 4, 2); // stale grid: skip
      expect(count(gl, 'drawArrays')).toBe(2);
    });

    it('uploads Monet palettes and tolerates palettes without lantern colours', () => {
      const { renderer, gl } = setup();
      for (const palette of [MONET_PALETTES.dark, MONET_PALETTES.light]) {
        const atlas = buildSpriteAtlas(palette, '13px monospace', 8, 15, 1, {
          alphabet: MONET_GLYPHS,
          swatches: monetSwatches(palette),
        });
        expect(() => renderer.uploadAtlas(atlas, palette)).not.toThrow();
        expect(gl.calls.some((c) => c[1]?.name === 'uSignal')).toBe(true);
      }
      const minimalAtlas = buildSpriteAtlas(PALETTES.dark, '13px monospace', 8, 15, 1);
      expect(() => renderer.uploadAtlas(minimalAtlas, { light: false })).not.toThrow();
    });

    it('gives up (no renderer) when the shaders do not compile', () => {
      HTMLCanvasElement.prototype.getContext.mockImplementation(function getContext() {
        return createFakeGL(this, { compiles: false });
      });
      expect(createGlyphRenderer(document.createElement('canvas'))).toBeNull();
    });
  });
});
