import React, { useCallback, useEffect, useRef } from 'react';
import { PALETTES, renderGlyphFrame } from '../lib/asciiShader';
import useAsciiLoop, { fieldOffset, measureGrid } from '../hooks/useAsciiLoop';
import { frameRates } from '../lib/motion-tokens';

const themePalette = () => (document.documentElement.dataset.theme === 'light' ? PALETTES.light : PALETTES.dark);

/** Size the canvas to the box and read cell size and font from the probe. */
function measureView(probe, canvas, rect, cols, rows) {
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
    ctx: canvas.getContext('2d'),
    cols,
    rows,
    dpr,
    width: rect.width,
    height: rect.height,
    cellW: charWidth,
    cellH: lineHeight,
    cssLine,
    font: `500 ${+fontSize.toFixed(2)}px ${style.fontFamily || 'monospace'}`,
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
 * The hidden <pre> only lends its font to the grid measurement. Cell size and
 * font are re-read only when the grid or the box changes, not every frame.
 */
export default function AsciiField({
  className = '',
  playing = true,
  fps = frameRates.hero,
  shapeFor = null,
  redrawKey = null,
}) {
  const wrapRef = useRef(null);
  const probeRef = useRef(null);
  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const lastFrameRef = useRef(null);
  const shapeRef = useRef(shapeFor);
  shapeRef.current = shapeFor;

  const draw = useCallback((cols, rows, t, pointer) => {
    lastFrameRef.current = [cols, rows, t, pointer];
    const wrap = wrapRef.current;
    if (!wrap || !probeRef.current || !canvasRef.current || cols <= 0 || rows <= 0) return;

    const rect = wrap.getBoundingClientRect();
    let view = viewRef.current;
    if (!view || view.cols !== cols || view.rows !== rows || view.width !== rect.width || view.height !== rect.height) {
      view = measureView(probeRef.current, canvasRef.current, rect, cols, rows);
      viewRef.current = view;
    }
    const { ctx, dpr, width, height, cellW, cellH, cssLine, font } = view;
    if (!ctx) return;

    const shape = shapeRef.current ? shapeRef.current(cols, rows, t) : null;
    const cells = renderGlyphFrame(cols, rows, t, pointer, shape, fieldOffset(wrap, cssLine), themePalette());

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = font;
    ctx.textBaseline = 'top';
    for (const cell of cells) {
      const px = cell.x * cellW;
      const py = cell.y * cellH;
      if (cell.bg && cell.bgAlpha > 0.01) {
        ctx.fillStyle = `rgba(${cell.bg[0]},${cell.bg[1]},${cell.bg[2]},${cell.bgAlpha.toFixed(3)})`;
        ctx.fillRect(px, py, cellW + 0.5, cellH + 0.5);
      }
      ctx.fillStyle = `rgba(${cell.fg[0]},${cell.fg[1]},${cell.fg[2]},${cell.alpha.toFixed(3)})`;
      ctx.fillText(cell.char, px, py);
    }
  }, []);

  // Colours live in the canvas, not in CSS: repaint the last frame on a theme
  // switch so a paused field changes palette too.
  useEffect(() => {
    const themeObserver = new MutationObserver(() => {
      if (lastFrameRef.current) draw(...lastFrameRef.current);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => themeObserver.disconnect();
  }, [draw]);

  useAsciiLoop(wrapRef, probeRef, draw, { playing, fps, trackPointer: true, redrawKey });

  return (
    <div ref={wrapRef} className={`ascii-field ${className}`.trim()} aria-hidden="true">
      <pre ref={probeRef} className="ascii-field-pre ascii-field-probe" />
      <canvas ref={canvasRef} className="ascii-field-canvas" />
    </div>
  );
}
