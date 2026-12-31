import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getFocus, isPaused, registeredSections, setActiveSection, subscribe } from '../lib/nebulaFocus';
import { blendShapes } from '../lib/stages';
import { createMonetCanvas, MONET_FPS, renderMonet } from '../lib/monet';
import { createClearingCache, withClearings } from '../lib/clearings';
import { easeOutCubic, frameRates, motionTokens } from '../lib/motion-tokens';
import useReducedMotion from '../hooks/useReducedMotion';
import AsciiField from './AsciiField';
import ScrambleText from './ScrambleText';

export const MORPH_S = motionTokens.duration.morph; // seconds for the gas to re-form into the next shape
export const CLEARINGS_DIRTY_EVENT = 'nebula:clearings-dirty';

/** Tell the nebula that content moved without a scroll (e.g. an accordion toggled). */
export function invalidateClearings() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CLEARINGS_DIRTY_EVENT));
}

/** Touch-only devices get a lower idle frame rate for the CPU gas pass. */
function isCoarseMobile() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches;
}

/** The registered section whose box contains the middle of the viewport. */
export function sectionAtMiddle(ids, mid) {
  for (const id of ids) {
    const node = document.getElementById(id);
    if (!node) continue;
    const rect = node.getBoundingClientRect();
    if (rect.top <= mid && rect.bottom > mid) return id;
  }
  return null;
}

/**
 * The page's single background: one fixed ASCII nebula behind every section.
 * Sections tell it what shape to take (see useNebulaFocus); when the focus
 * changes - scrolling into another section, a new step, a hovered entry, the
 * card on top of the project stack - the same gas re-forms into the new shape.
 * There are no per-section backgrounds, so there are no seams between them.
 */
export default function PageNebula() {
  const reducedMotion = useReducedMotion();
  const [focus, setFocus] = useState(getFocus);
  const [paused, setPausedState] = useState(isPaused);
  const [morphing, setMorphing] = useState(false);
  const [layoutTick, setLayoutTick] = useState(0);
  const morphRef = useRef({ from: null, to: getFocus().shape, fromMonet: null, toMonet: getFocus().monet || null, start: null });
  const monetCanvasRef = useRef(null);
  const keyRef = useRef(getFocus().key);
  const clearingsRef = useRef(null);
  if (!clearingsRef.current) clearingsRef.current = createClearingCache();
  const playingRef = useRef(true);

  useEffect(
    () =>
      subscribe(() => {
        const next = getFocus();
        setPausedState(isPaused());
        if (next.key === keyRef.current) return;
        clearingsRef.current.invalidate(); // the new focus can move or reveal content
        keyRef.current = next.key;
        morphRef.current = {
          from: morphRef.current.to,
          to: next.shape,
          fromMonet: morphRef.current.toMonet,
          toMonet: next.monet || null,
          start: null,
        };
        setFocus(next);
        setMorphing(true);
      }),
    []
  );

  useEffect(() => {
    if (!morphing) return undefined;
    const id = setTimeout(() => setMorphing(false), MORPH_S * 1000 + 50);
    return () => clearTimeout(id);
  }, [morphing, focus.key]);

  // Which section owns the screen: the one under the middle of the viewport.
  // Scrolling and resizing also move the content, so the clearings are re-read.
  // A paused field repaints once after a layout change so its clearings follow.
  useEffect(() => {
    let tickId = 0;
    const invalidate = () => {
      clearingsRef.current.invalidate();
      if (!playingRef.current && !tickId) {
        tickId = requestAnimationFrame(() => {
          tickId = 0;
          setLayoutTick((n) => n + 1);
        });
      }
    };
    let rafId = 0;
    const check = () => {
      rafId = 0;
      setActiveSection(sectionAtMiddle(registeredSections(), window.innerHeight / 2));
    };
    const schedule = () => {
      invalidate();
      if (!rafId) rafId = requestAnimationFrame(check);
    };
    check();
    // Sections register in their own effects, after this one: check again on the
    // next frame so the first screen gets its shape without waiting for a scroll.
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Content that grows or shrinks without a scroll (fonts, expanding entries).
    const layout = typeof ResizeObserver === 'function' ? new ResizeObserver(invalidate) : null;
    layout?.observe(document.body);
    window.addEventListener(CLEARINGS_DIRTY_EVENT, invalidate);
    // Accordion panels animate grid-template-rows: re-read once they settle.
    const onTransitionEnd = (event) => {
      if (event.propertyName === 'grid-template-rows') invalidate();
    };
    document.addEventListener('transitionend', onTransitionEnd);
    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(tickId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener(CLEARINGS_DIRTY_EVENT, invalidate);
      document.removeEventListener('transitionend', onTransitionEnd);
      layout?.disconnect();
    };
  }, []);

  const playing = !reducedMotion && !paused;
  playingRef.current = playing;

  const shapeFor = useCallback(
    (cols, rows, t) => {
      const morph = morphRef.current;
      if (morph.start === null) morph.start = t;
      const linear = playing ? Math.min(1, (t - morph.start) / MORPH_S) : 1;
      const k = linear < 1 ? easeOutCubic(linear) : 1;
      const shape = blendShapes(morph.from, morph.to, cols, rows, t, k);
      // The gas opens around the content on screen (the field covers the viewport).
      return withClearings(shape, clearingsRef.current.maskFor(cols, rows, window.innerWidth, window.innerHeight));
    },
    [playing]
  );

  const paintFor = useCallback(
    (cols, rows, t, glyphs, swatches) => {
      const morph = morphRef.current;
      if (morph.start === null) morph.start = t;
      const linear = playing ? Math.min(1, (t - morph.start) / MORPH_S) : 1;
      const k = linear < 1 ? easeOutCubic(linear) : 1;
      if (!monetCanvasRef.current || monetCanvasRef.current.cols !== cols || monetCanvasRef.current.rows !== rows) {
        monetCanvasRef.current = createMonetCanvas(cols, rows);
      }
      const mask = clearingsRef.current.maskFor(cols, rows, window.innerWidth, window.innerHeight);
      renderMonet(monetCanvasRef.current, morph.toMonet, t, glyphs, swatches, mask?.grid ?? null, morph.fromMonet, k);
    },
    [playing]
  );

  const coarse = isCoarseMobile();
  const isMonet = Boolean(focus.monet);
  let fps = isMonet ? (coarse ? 10 : MONET_FPS) : (coarse ? frameRates.mobileField : frameRates.field);
  if (!isMonet && morphing) fps = coarse ? Math.min(frameRates.morph, 18) : frameRates.morph;
  else if (focus.key === 'hero') fps = frameRates.sky;
  else if (focus.key.startsWith('weather-')) fps = coarse ? 15 : frameRates.weather;

  return (
    <div className="page-nebula" aria-hidden="true">
      <AsciiField
        className="page-nebula-field"
        playing={playing}
        fps={fps}
        shapeFor={isMonet ? null : shapeFor}
        paintFor={isMonet ? paintFor : null}
        redrawKey={playing ? null : `${focus.key}-${layoutTick}`}
      />
      {focus.label && (
        <p className="nebula-hud">
          <ScrambleText key={focus.key} text={focus.label} immediate />
        </p>
      )}
    </div>
  );
}
