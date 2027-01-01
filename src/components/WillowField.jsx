import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createBandScene, createCrownScene, createMeadowScene, WILLOW_GLYPHS, WILLOW_PALETTES, WILLOW_FPS, createWillowPlayer, createWillowScene, willowSwatches } from '../lib/willow';
import { buildSpriteAtlas, createGlyphRenderer } from '../lib/glyphRenderer';
import { clearingMask, toCells } from '../lib/clearings';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useAsciiLoop from '../hooks/useAsciiLoop';
import { textBox } from '../lib/textBox';
import useReducedMotion from '../hooks/useReducedMotion';
import { measureView } from './AsciiField';
import Knight from './Knight';

const themePalette = () => (document.documentElement.dataset.theme === 'light' ? WILLOW_PALETTES.light : WILLOW_PALETTES.dark);

/** Per-cell mask that opens the tree around the hero copy, or null when nothing overlaps. */
function copyMask(wrap, rect, cols, rows) {
  // The strips open around the text of the section that they hang over.
  const strip = wrap.closest('.wind-top');
  const copy = strip ? (strip.closest('section') || strip.parentElement).querySelectorAll('h1, h2, .pf-lead, .pf-cover-line, .bt, .pf-idea, a') : wrap.parentElement?.querySelectorAll('[data-clearing]');
  const blocks = [...(copy ?? [])].map((node) => {
    const r = textBox(node);
    return { left: r.left - rect.left, right: r.right - rect.left, top: r.top - rect.top, bottom: r.bottom - rect.top };
    }).filter((b) => b.bottom > 0 && b.top < rect.height && b.right > b.left);
  const open = clearingMask(toCells(blocks, rect.width / cols, rect.height / rows, cols, rows));
  if (!open) return null;
  const mask = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) mask[y * cols + x] = open(x, y);
  // The opening crown reaches past the copy: no loose tips of its locks on the far side of the text.
  if (!strip) {
    const edge = Math.floor((Math.min(...blocks.map((b) => b.left)) / rect.width) * cols);
    const [from, to] = [Math.min(...blocks.map((b) => b.top)), Math.max(...blocks.map((b) => b.bottom))].map((v) => Math.round((v / rect.height) * rows));
    for (let y = Math.max(0, from); y < Math.min(rows, to); y++) mask.fill(0, y * cols, y * cols + Math.max(0, edge));
  }
  return mask;
}

/**
 * The hero's ASCII willow, swinging in the wind. Decorative. It scrolls with the
 * hero (native scrolling, no work per scroll event) and stops drawing when it is
 * off screen, when the visitor pauses the ASCII or when they prefer reduced
 * motion; a still tree stays in place. The tree is built once per grid size.
 */
export default function WillowField({ grow = createWillowScene, onScene = null, onFrame = null }) {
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
        onScene?.(state.scene);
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
    onFrame?.(glyphs, swatches, t);
  }, [grow, onScene, onFrame]);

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

/**
 * Branches of the opening willow behind a title. On a cover they hang from its top edge;
 * `loose` ones are the whole crown of a tree that stands just outside the screen.
 * `shape` is where they hang (see bandSpot) and is read by the leaves that fall from them.
 */
export function Branches({ shape = 'right', seed = 7, loose = false }) {
  const grow = useCallback((cols, rows, aspect) => (loose ? createCrownScene(cols, rows, aspect, { shape }) : createBandScene(cols, rows, aspect, { seed, shape })), [seed, shape, loose]);
  return <div className="wind-top" data-shape={shape} aria-hidden="true"><div><WillowField grow={grow} /></div></div>;
}

/** The end of the page: the willow on its lawn, and a knight who sleeps under its locks. */
export function Meadow() {
  const [base, setBase] = useState(null);
  const knight = useRef(null);
  const found = useCallback((scene) => setBase(scene.base), []);
  const moved = useCallback((...frame) => knight.current?.(...frame), []);
  return <div className="meadow" aria-hidden="true"><WillowField grow={createMeadowScene} onScene={found} onFrame={moved} /><Knight base={base} frameRef={knight} /></div>;
}
