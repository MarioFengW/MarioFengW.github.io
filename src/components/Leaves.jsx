import React, { useEffect, useRef } from 'react';
import { clearOf, leafAt, leafCount } from '../lib/leaves';
import { textBox } from '../lib/textBox';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useReducedMotion from '../hooks/useReducedMotion';

const TEXT = 'h1, h2, h3, p, li, dt, dd, th, td, summary, button, label, a, strong, .bk-canvas';
const FRAME = 1000 / 30;

/** Leaves floating behind the whole page. They fade before they reach any text or figure. */
export default function Leaves() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const page = canvas?.closest('.pf');
    const ctx = canvas?.getContext?.('2d');
    if (!ctx || !page) return undefined;
    let frame = 0;
    let last = 0;
    let clock = 20;
    let size = null;
    let boxes = null; // text, in page coordinates, read again every second
    let readAt = 0;
    let visible = typeof IntersectionObserver === 'undefined';

    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const style = getComputedStyle(canvas);
      size = { W: width, H: height, dpr, font: style.fontFamily, colour: {} };
      ['--ok', '--glow', '--signal', '--accent'].forEach((c) => { size.colour[c] = style.getPropertyValue(c).trim() || style.color; });
      return true;
    };
    const read = () => {
      boxes = [...page.querySelectorAll(TEXT)].map(textBox).filter((r) => r.width && r.height)
        .map((r) => ({ left: r.left, right: r.right, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }));
    };
    const draw = () => {
      if (!size && !measure()) return;
      if (!boxes || clock - readAt > 1) { read(); readAt = clock; }
      const { W, H, dpr } = size;
      const top = canvas.getBoundingClientRect().top + window.scrollY;
      const near = boxes.filter((b) => b.bottom > top - 30 && b.top < top + H + 30).map((b) => ({ ...b, top: b.top - top, bottom: b.bottom - top }));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let i = leafCount(W, H) - 1; i >= 0; i--) {
        const leaf = leafAt(i, clock, W, H, window.scrollY);
        const alpha = leaf.alpha * clearOf(near, leaf.x + leaf.size * 0.3, leaf.y - leaf.size * 0.3);
        if (alpha < 0.02) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = size.colour[leaf.colour];
        ctx.font = `700 ${leaf.size}px ${size.font}`;
        ctx.fillText(leaf.char, leaf.x, leaf.y);
      }
    };
    const still = () => reduced || isPaused();
    const tick = (now) => {
      frame = 0;
      if (!visible) return;
      if (still() || now - last >= FRAME - 2) {
        if (!still()) clock += Math.min(0.1, last ? (now - last) / 1000 : 0);
        last = now;
        draw();
      }
      if (!still()) frame = requestAnimationFrame(tick);
    };
    const wake = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };
    const again = () => { size = null; boxes = null; wake(); };
    const scrolled = () => { if (still()) wake(); };

    const watchers = [];
    if (!visible) {
      const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; wake(); });
      seen.observe(page);
      watchers.push(seen);
    }
    if (typeof ResizeObserver !== 'undefined') {
      const resized = new ResizeObserver(again);
      resized.observe(page);
      resized.observe(canvas);
      watchers.push(resized);
    }
    const theme = new MutationObserver(again);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    watchers.push(theme);
    window.addEventListener('scroll', scrolled, { passive: true });
    const unpause = subscribe(wake);
    wake();
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      watchers.forEach((w) => w.disconnect());
      window.removeEventListener('scroll', scrolled);
      unpause();
    };
  }, [reduced]);
  return <div className="leaves" aria-hidden="true"><canvas ref={ref} /></div>;
}
