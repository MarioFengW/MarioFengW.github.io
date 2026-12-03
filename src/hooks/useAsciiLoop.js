import { useEffect, useRef } from 'react';
import { gridSize } from '../lib/ascii';
import { POINTER_DAMPING, frameRates } from '../lib/motion-tokens';

/** Frame-rate-independent exponential smoothing factor in 0..1. */
export function dampAlpha(lambda, dt) {
  const clamped = Math.min(0.1, Math.max(0, dt));
  return 1 - Math.exp(-lambda * clamped);
}

/**
 * Advance a pointer state `{ x, y, strength }` toward `target` over `dt` seconds.
 * Smoothly fades `strength` out to 0 when `target` is null (`pointerleave` / `blur`),
 * returning null once settled below threshold so idle frames skip pointer math.
 */
export function stepPointer(
  current,
  target,
  dt,
  { posLambda = POINTER_DAMPING.gpu, fadeInLambda = POINTER_DAMPING.fadeIn, fadeOutLambda = POINTER_DAMPING.fadeOut } = {}
) {
  if (target) {
    if (!current) {
      return { x: target.x, y: target.y, strength: dampAlpha(fadeInLambda, Math.max(dt, 1 / 60)) };
    }
    const kPos = dampAlpha(posLambda, dt);
    const kFade = dampAlpha(fadeInLambda, dt);
    return {
      x: current.x + (target.x - current.x) * kPos,
      y: current.y + (target.y - current.y) * kPos,
      strength: current.strength + (1 - current.strength) * kFade,
    };
  }
  if (!current) return null;
  const nextStrength = current.strength * (1 - dampAlpha(fadeOutLambda, dt));
  if (nextStrength < 0.01) return null;
  return { x: current.x, y: current.y, strength: nextStrength };
}

/** How many monospace cells (in `probeHost`'s font) cover a width x height box. */
export function measureGrid(probeHost, width, height) {
  const probe = document.createElement('span');
  probe.textContent = 'M'.repeat(20);
  probe.style.visibility = 'hidden';
  probe.style.position = 'absolute';
  probeHost.appendChild(probe);
  const rendered = probe.getBoundingClientRect().width;
  // Under CSS `zoom`, rects are zoomed but computed line-height is not: scale it
  // by the same factor so rows and columns stay in one unit (1 without zoom).
  const zoom = probe.offsetWidth ? rendered / probe.offsetWidth : 1;
  const charWidth = rendered / 20;
  probeHost.removeChild(probe);
  const lineHeight = parseFloat(window.getComputedStyle(probeHost).lineHeight) * zoom;
  return { ...gridSize(width, height, charWidth, lineHeight), charWidth, lineHeight };
}

export const GAS_PARALLAX = 0.4; // how fast the page-wide gas drifts against the scroll

/**
 * Where a field sits in the page-wide nebula, in rows. Every field samples the
 * same gas at (its screen position + scroll * GAS_PARALLAX), so sections show
 * one continuous nebula drifting slower than the page instead of separate ones.
 */
export function fieldOffset(wrap, lineHeight) {
  if (!wrap || !lineHeight) return 0;
  const top = wrap.getBoundingClientRect().top;
  return Math.round((top + window.scrollY * GAS_PARALLAX) / lineHeight);
}

function canHoverFine() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

/**
 * Shared engine for full-box ASCII animations.
 *
 * Upgraded pointer architecture:
 * - Decouples 60/120 Hz GPU lantern updates (`onPointerFrame`) from CPU noise frames (`draw`).
 * - Uses dt-normalized exponential damping (`dampAlpha`) instead of per-frame `* 0.12` lerp.
 * - Boosts CPU swirl cadence to `pointerActiveFps` while the mouse moves, then coasts to `fps`.
 * - Caches `wrapRect` on measure/resize (zero per-pointermove layout reads).
 * - Ignores non-mouse pointers (`touch`) and fades cleanly out on `pointerleave` / `blur`.
 */
export default function useAsciiLoop(
  wrapRef,
  probeRef,
  draw,
  {
    playing = true,
    fps = 24,
    pointerActiveFps = frameRates.pointerActive,
    trackPointer = false,
    redrawKey = null,
    onPointerFrame = null,
  } = {}
) {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const onPointerFrameRef = useRef(onPointerFrame);
  onPointerFrameRef.current = onPointerFrame;
  const elapsedRef = useRef(0); // seconds shown so far; survives pause/resume

  useEffect(() => {
    const wrap = wrapRef.current;
    const probeHost = probeRef.current;
    if (!wrap || !probeHost) return undefined;

    const baseFrameMs = 1000 / Math.max(1, fps);
    const activeFrameMs = 1000 / Math.max(fps, pointerActiveFps);
    const ACTIVE_WINDOW_MS = 380;

    let cols = 0;
    let rows = 0;
    let rafId = 0;
    let lastCpuFrame = 0;
    let lastRafNow = 0;
    let lastPointerMoveAt = -Infinity;
    let isVisible = true;
    let target = null;
    let gpuPointer = null;
    let swirlPointer = null;
    let wrapRect = { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    let metrics = { charWidth: 0, lineHeight: 0 };
    const runStart = performance.now();
    const baseElapsed = elapsedRef.current;

    function measure() {
      const rect = wrap.getBoundingClientRect();
      wrapRect = rect;
      const grid = measureGrid(probeHost, rect.width, rect.height);
      ({ cols, rows } = grid);
      metrics = { charWidth: grid.charWidth, lineHeight: grid.lineHeight };
    }

    function renderCpu(now) {
      const t = playing ? baseElapsed + (now - runStart) / 1000 : baseElapsed;
      elapsedRef.current = t;
      drawRef.current(cols, rows, t, swirlPointer, gpuPointer);
    }

    function refresh() {
      measure();
      renderCpu(performance.now());
    }

    function clearPointer() {
      target = null;
    }

    function pointerIsActive(now) {
      if (now - lastPointerMoveAt < ACTIVE_WINDOW_MS) return true;
      if (target && swirlPointer) {
        const dist = Math.hypot(target.x - swirlPointer.x, target.y - swirlPointer.y);
        if (dist > 0.25) return true;
      }
      if (!target && (gpuPointer || swirlPointer)) return true; // fading out
      return false;
    }

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      if (!isVisible || document.hidden) {
        lastRafNow = now;
        return;
      }
      const dt = lastRafNow ? (now - lastRafNow) / 1000 : 1 / 60;
      lastRafNow = now;

      const prevGpu = gpuPointer;
      if (target || gpuPointer || swirlPointer) {
        gpuPointer = stepPointer(gpuPointer, target, dt, { posLambda: POINTER_DAMPING.gpu });
        swirlPointer = stepPointer(swirlPointer, target, dt, { posLambda: POINTER_DAMPING.swirl });
      }

      const targetInterval = pointerIsActive(now) ? activeFrameMs : baseFrameMs;
      if (now - lastCpuFrame >= targetInterval) {
        lastCpuFrame = now;
        renderCpu(now);
        return;
      }

      // Between CPU noise frames, re-composite GPU lantern uniform at full 60/120 Hz.
      if (onPointerFrameRef.current && (gpuPointer || prevGpu)) {
        onPointerFrameRef.current(gpuPointer, cols, rows);
      }
    }

    function handlePointerMove(event) {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (!metrics.charWidth || !metrics.lineHeight) return;
      const rect = wrapRect;
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) {
        target = null;
        return;
      }
      target = {
        x: (event.clientX - rect.left) / metrics.charWidth,
        y: (event.clientY - rect.top) / metrics.lineHeight,
      };
      lastPointerMoveAt = performance.now();
    }

    function handleMouseOut(event) {
      if (!event.relatedTarget && !event.toElement) clearPointer();
    }

    refresh();

    let resizeObserver;
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(refresh);
      resizeObserver.observe(wrap);
    } else {
      window.addEventListener('resize', refresh);
    }
    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) refresh();
    });

    const enablePointer = trackPointer && canHoverFine();
    let observer;
    if (playing) {
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(([entry]) => {
          isVisible = entry.isIntersecting;
        });
        observer.observe(wrap);
      }
      rafId = requestAnimationFrame(loop);
      if (enablePointer) {
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        document.addEventListener('pointerleave', clearPointer);
        document.addEventListener('mouseout', handleMouseOut);
        window.addEventListener('blur', clearPointer);
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', refresh);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', clearPointer);
      document.removeEventListener('mouseout', handleMouseOut);
      window.removeEventListener('blur', clearPointer);
    };
  }, [wrapRef, probeRef, playing, fps, pointerActiveFps, trackPointer, redrawKey]);
}
