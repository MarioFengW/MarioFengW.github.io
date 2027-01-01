import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createBandScene, WILLOW_GLYPHS, WILLOW_PALETTES, WILLOW_FPS, createWillowPlayer, createWillowScene, willowSwatches } from '../lib/willow';
import { buildSpriteAtlas, createGlyphRenderer } from '../lib/glyphRenderer';
import { clearingMask, toCells } from '../lib/clearings';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useAsciiLoop from '../hooks/useAsciiLoop';
import { textBox } from '../lib/textBox';
import useReducedMotion from '../hooks/useReducedMotion';
import { measureView } from './AsciiField';

const themePalette = () => (document.documentElement.dataset.theme === 'light' ? WILLOW_PALETTES.light : WILLOW_PALETTES.dark);

/** Per-cell mask that opens the tree around the hero copy, or null when nothing overlaps. */
function copyMask(wrap, rect, cols, rows) {
  // The strips open around the text of the section that they hang over.
  const strip = wrap.closest('.wind-top');
  const copy = strip ? (strip.nextElementSibling || strip.parentElement).querySelectorAll('h1, h2, .pf-lead, .pf-cover-line, a') : wrap.parentElement?.querySelectorAll('[data-clearing]');
  const blocks = [...(copy ?? [])].map((node) => {
    const r = textBox(node);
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
export default function WillowField({ grow = createWillowScene }) {
  const wrapRef = useRef(null);
  const probeRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({ renderer: null, view: null, scene: null, play: null, last: null });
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
        state.scene = grow(cols, rows, view.cellH / view.cellW || 2);
      }
      state.play = createWillowPlayer(state.scene, copyMask(wrap, rect, cols, rows));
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
    const { glyphs, swatches } = state.play(t);
    state.renderer.draw(cols, rows, glyphs, swatches, view);
  }, [grow]);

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

  useAsciiLoop(wrapRef, probeRef, draw, { playing: !paused && !reducedMotion, fps: WILLOW_FPS, pointerActiveFps: WILLOW_FPS });

  return (
    <div ref={wrapRef} className="willow-field" aria-hidden="true">
      <pre ref={probeRef} className="ascii-field-pre ascii-field-probe" />
      <canvas ref={canvasRef} className="ascii-field-canvas" />
    </div>
  );
}

// One function per tip, always the same one, so the tree is not grown again on every render.
const growers = new Map();
const growTo = (tip) => {
  if (!growers.has(tip)) growers.set(tip, (cols, rows, aspect) => createBandScene(cols, rows, aspect, { tip: tip === null || cols > 110 ? tip : Math.min(tip, 0.42) }));
  return growers.get(tip);
};

/**
 * Branches of the opening willow over the start of a section, behind its text: on a bough
 * that reaches `tip` of the width, or straight from the top edge without it.
 */
export function Branches({ tip = null }) {
  return <div className={`wind-top${tip === null ? '' : ' has-bough'}`} aria-hidden="true"><div><WillowField grow={growTo(tip)} /></div></div>;
}
