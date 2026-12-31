import React, { useCallback, useEffect, useRef } from 'react';
import { PALETTES, renderGlyphBuffer } from '../lib/asciiShader';
import { MONET_GLYPHS, MONET_PALETTES, monetSwatches } from '../lib/monet';
import { buildSpriteAtlas, createGlyphRenderer } from '../lib/glyphRenderer';
import useAsciiLoop, { fieldOffset, measureGrid } from '../hooks/useAsciiLoop';
import { frameRates } from '../lib/motion-tokens';

const themePalette = () => (document.documentElement.dataset.theme === 'light' ? PALETTES.light : PALETTES.dark);
const monetThemePalette = () => (document.documentElement.dataset.theme === 'light' ? MONET_PALETTES.light : MONET_PALETTES.dark);

/** Size the canvas to the box and read cell size and font from the probe. */
export function measureView(probe, canvas, rect, cols, rows) {
  const { charWidth, lineHeight } = measureGrid(probe, rect.width, rect.height);
  const style = window.getComputedStyle(probe);
  const cssLine = parseFloat(style.lineHeight) || lineHeight;
  // Under CSS zoom the rect (and so each cell) is scaled but the computed font
  // size is not: scale the font by the same factor so glyphs fill their cells.
  const zoom = lineHeight && cssLine ? lineHeight / cssLine : 1;
  const fontSize = (parseFloat(style.fontSize) || 13) * zoom;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelW = Math.max(1, Math.round(rect.width * dpr));
  const pixelH = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== pixelW) canvas.width = pixelW;
  if (canvas.height !== pixelH) canvas.height = pixelH;
  return {
    cols,
    rows,
    dpr,
    width: rect.width,
    height: rect.height,
    cellW: charWidth,
    cellH: lineHeight,
    cssLine,
    font: `500 ${+fontSize.toFixed(2)}px ${style.fontFamily || 'monospace'}`,
    atlas: null,
    palette: null,
  };
}

/**
 * Animated ASCII nebula drawn on one canvas (Ansenjeo-style glyph framebuffer):
 * material glyph pools (stars, mist, gas, dense core), contour strokes along
 * sculpted shapes, a faint tint behind each glyph and a warm pointer lantern.
 * Purely decorative. `playing` is controlled by the parent (pause button /
 * reduced motion); when paused it keeps showing the last frame.
 *
 * `shapeFor(cols, rows, t)` may return a density multiplier `(x, y) => m` that
 * sculpts the gas for that frame. `redrawKey` repaints a paused field.
 *
 * Each frame is two index buffers (glyph, swatch per cell) copied from a sprite
 * atlas: in one WebGL2 draw call, or one Canvas 2D blit per cell without WebGL2.
 * Cell size, font and atlas are rebuilt only when the grid, the box or the theme
 * changes. The hidden <pre> only lends its font to the grid measurement.
 *
 * The pointer comes as two eased copies (see useAsciiLoop): a slower one swirls
 * the gas on CPU frames, a quicker one moves the lantern. With WebGL2 the shader
 * warms the cells, and between CPU frames only the lantern is repainted
 * (`drawPointerFrame`), so it follows the cursor at the display refresh rate.
 */
export default function AsciiField({
  className = '',
  playing = true,
  fps = frameRates.hero,
  shapeFor = null,
  paintFor = null,
  redrawKey = null,
}) {
  const wrapRef = useRef(null);
  const probeRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const viewRef = useRef(null);
  const buffersRef = useRef(null);
  const lastFrameRef = useRef(null);
  const shapeRef = useRef(shapeFor);
  shapeRef.current = shapeFor;
  const paintRef = useRef(paintFor);
  paintRef.current = paintFor;

  const draw = useCallback((cols, rows, t, swirlPointer, gpuPointer = swirlPointer) => {
    lastFrameRef.current = [cols, rows, t, swirlPointer, gpuPointer];
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !probeRef.current || !canvas || cols <= 0 || rows <= 0) return;

    const rect = wrap.getBoundingClientRect();
    let view = viewRef.current;
    if (!view || view.cols !== cols || view.rows !== rows || view.width !== rect.width || view.height !== rect.height) {
      view = measureView(probeRef.current, canvas, rect, cols, rows);
    }
    if (!rendererRef.current) rendererRef.current = createGlyphRenderer(canvas);
    const renderer = rendererRef.current;
    if (!renderer) return;

    const painter = paintRef.current;
    const mode = painter ? 'monet' : 'nebula';
    const palette = painter ? monetThemePalette() : themePalette();
    if (!view.atlas || view.palette !== palette || view.mode !== mode) {
      const atlas = painter
        ? buildSpriteAtlas(palette, view.font, view.cellW, view.cellH, view.dpr, {
            alphabet: MONET_GLYPHS,
            swatches: monetSwatches(palette),
          })
        : buildSpriteAtlas(palette, view.font, view.cellW, view.cellH, view.dpr);
      if (!atlas) return;
      renderer.uploadAtlas(atlas, palette);
      view = { ...view, atlas, palette, mode };
    }
    viewRef.current = view;

    const total = cols * rows;
    if (!buffersRef.current || buffersRef.current.glyphs.length !== total) {
      buffersRef.current = { glyphs: new Uint8Array(total), swatches: new Uint8Array(total), shape: new Float32Array(total) };
    }
    const { glyphs, swatches, shape: shapeBuf } = buffersRef.current;
    const gpuLantern = renderer.kind === 'webgl2';
    if (painter) {
      painter(cols, rows, t, glyphs, swatches);
      renderer.draw(cols, rows, glyphs, swatches, view, gpuLantern ? gpuPointer : null);
      return;
    }
    const shape = shapeRef.current ? shapeRef.current(cols, rows, t) : null;
    renderGlyphBuffer(cols, rows, t, swirlPointer, shape, fieldOffset(wrap, view.cssLine), glyphs, swatches, shapeBuf, { gpuLantern });
    renderer.draw(cols, rows, glyphs, swatches, view, gpuLantern ? gpuPointer : null);
  }, []);

  const drawPointerFrame = useCallback((gpuPointer, cols, rows) => {
    rendererRef.current?.drawLantern(gpuPointer, cols, rows);
  }, []);

  // Colours are baked into the atlas, not CSS: repaint the last frame on a theme
  // switch (the new palette rebuilds the atlas) so a paused field changes too.
  useEffect(() => {
    const themeObserver = new MutationObserver(() => {
      if (lastFrameRef.current) draw(...lastFrameRef.current);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      themeObserver.disconnect();
      rendererRef.current?.dispose();
      rendererRef.current = null;
      viewRef.current = null;
    };
  }, [draw]);

  useAsciiLoop(wrapRef, probeRef, draw, { playing, fps, trackPointer: true, redrawKey, onPointerFrame: drawPointerFrame });

  return (
    <div ref={wrapRef} className={`ascii-field ${className}`.trim()} aria-hidden="true">
      <pre ref={probeRef} className="ascii-field-pre ascii-field-probe" />
      <canvas ref={canvasRef} className="ascii-field-canvas" />
    </div>
  );
}
