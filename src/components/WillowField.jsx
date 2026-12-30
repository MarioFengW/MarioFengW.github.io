import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WILLOW_GLYPHS, WILLOW_PALETTES, createWillowScene, renderWillow, willowSwatches } from '../lib/willow';
import { buildSpriteAtlas, createGlyphRenderer } from '../lib/glyphRenderer';
import { clearingMask, toCells } from '../lib/clearings';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import { frameRates } from '../lib/motion-tokens';
import useAsciiLoop from '../hooks/useAsciiLoop';
import useReducedMotion from '../hooks/useReducedMotion';
import { measureView } from './AsciiField';

const themePalette = () => (document.documentElement.dataset.theme === 'light' ? WILLOW_PALETTES.light : WILLOW_PALETTES.dark);

/** Per-cell mask that opens the tree around the hero copy, or null when nothing overlaps. */
function copyMask(wrap, rect, cols, rows) {
  const blocks = [...(wrap.parentElement?.querySelectorAll('[data-clearing]') ?? [])].map((node) => {
    const r = node.getBoundingClientRect();
    return { left: r.left - rect.left, right: r.right - rect.left, top: r.top - rect.top, bottom: r.bottom - rect.top };
  });
  const open = clearingMask(toCells(blocks, rect.width / cols, rect.height / rows, cols, rows));
  if (!open) return null;
  const mask = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) mask[y * cols + x] = open(x, y);
  return mask;
}

/**
 * The hero's ASCII willow, swinging in the wind. Decorative. It scrolls with the
 * hero (native scrolling, no work per scroll event) and stops drawing when it is
 * off screen, when the visitor pauses the ASCII or when they prefer reduced
 * motion; a still tree stays in place. The tree is built once per grid size.
 */
export default function WillowField() {
  const wrapRef = useRef(null);
  const probeRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({ renderer: null, view: null, scene: null, mask: null, buffers: null, last: null });
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(isPaused);
  useEffect(() => subscribe(() => setPaused(isPaused())), []);

  const draw = useCallback((cols, rows, t) => {
    const state = stateRef.current;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || !probeRef.current || cols <= 0 || rows <= 0) return;
    state.last = [cols, rows, t];
    const rect = wrap.getBoundingClientRect();
    let { view } = state;
    if (!view || view.cols !== cols || view.rows !== rows || view.width !== rect.width || view.height !== rect.height) {
      view = measureView(probeRef.current, canvas, rect, cols, rows);
      if (!state.scene || state.scene.cols !== cols || state.scene.rows !== rows) {
        state.scene = createWillowScene(cols, rows, view.cellH / view.cellW || 2);
        state.buffers = { glyphs: new Uint8Array(cols * rows), swatches: new Uint8Array(cols * rows) };
      }
      state.mask = copyMask(wrap, rect, cols, rows);
    }
    if (!state.renderer) state.renderer = createGlyphRenderer(canvas);
    if (!state.renderer) return;
    const palette = themePalette();
    if (!view.atlas || view.palette !== palette) {
      const atlas = buildSpriteAtlas(palette, view.font, view.cellW, view.cellH, view.dpr, {
        alphabet: WILLOW_GLYPHS,
        swatches: willowSwatches(palette),
      });
      if (!atlas) return;
      state.renderer.uploadAtlas(atlas, palette);
      view = { ...view, atlas, palette };
    }
    state.view = view;
    const { glyphs, swatches } = state.buffers;
    renderWillow(state.scene, t, glyphs, swatches, state.mask);
    state.renderer.draw(cols, rows, glyphs, swatches, view);
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    const repaint = () => state.last && draw(...state.last);
    const theme = new MutationObserver(repaint); // colours live in the atlas, not in CSS
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // The display font changes the size of the name: read the copy's boxes again.
    let gone = false;
    document.fonts?.ready?.then(() => {
      if (gone) return;
      state.view = null;
      repaint();
    });
    return () => {
      gone = true;
      theme.disconnect();
      state.renderer?.dispose();
      state.renderer = null;
      state.view = null;
    };
  }, [draw]);

  useAsciiLoop(wrapRef, probeRef, draw, { playing: !paused && !reducedMotion, fps: frameRates.willow, pointerActiveFps: frameRates.willow });

  return (
    <div ref={wrapRef} className="willow-field" aria-hidden="true">
      <pre ref={probeRef} className="ascii-field-pre ascii-field-probe" />
      <canvas ref={canvasRef} className="ascii-field-canvas" />
    </div>
  );
}
