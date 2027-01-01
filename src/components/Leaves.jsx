import React, { useEffect, useRef } from 'react';
import { clearOf, leafAt, leafCount, SHED, shedAt } from '../lib/leaves';
import { DRIFT_CHARS, driftSwatch, WILLOW_FPS, WILLOW_PALETTES, willowSwatches } from '../lib/willow';
import { textBox } from '../lib/textBox';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useReducedMotion from '../hooks/useReducedMotion';

const TEXT = 'h1, h2, h3, p, li, dt, dd, th, td, summary, button, label, a, strong, .bk-canvas';

/**
 * The leaves of the opening tree behind the whole page: some loose, and some that fall from
 * the branches of each section. They fade before they reach any text or figure.
 */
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
    let branches = []; // the groups of branches, in page coordinates
    let covers = [];
    let readAt = 0;
    let drawn = ''; // the moment and the scroll of the last frame
    let visible = typeof IntersectionObserver === 'undefined';

    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const style = getComputedStyle(canvas);
      const zoom = canvas.offsetWidth ? width / canvas.offsetWidth : 1;
      const light = document.documentElement.dataset.theme === 'light';
      const font = `500 ${(parseFloat(style.fontSize) || 13) * zoom}px ${style.fontFamily}`;
      ctx.font = font;
      const cell = ctx.measureText('M').width || 8;
      size = { W: width, H: height, dpr, font, cell, line: (parseFloat(style.lineHeight) || 15) * zoom, unit: cell * 0.07, ink: light ? '#fff' : '#000', swatches: willowSwatches(light ? WILLOW_PALETTES.light : WILLOW_PALETTES.dark) };
      return true;
    };
    const read = () => {
      const onPage = (r) => ({ left: r.left, right: r.right, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY });
      boxes = [...page.querySelectorAll(TEXT)].map(textBox).filter((r) => r.width && r.height).map(onPage);
      branches = [...page.querySelectorAll('.wind-top > div')].map((node) => ({ ...onPage(node.getBoundingClientRect()), shape: node.parentElement.dataset.shape }));
      covers = [...page.querySelectorAll('.pf-cover')].map((node) => onPage(node.getBoundingClientRect()));
    };
    const draw = () => {
      if (!size && !measure()) return;
      if (!boxes || clock - readAt > 1) { read(); readAt = clock; }
      const { W, H, dpr, cell, line, unit } = size;
      const top = canvas.getBoundingClientRect().top + window.scrollY;
      const inView = (list, far) => list.filter((b) => b.bottom > top - far && b.top < top + H + far).map((b) => ({ ...b, top: b.top - top, bottom: b.bottom - top }));
      const near = inView(boxes, 30);
      const bands = inView(covers, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = size.font;
      ctx.textBaseline = 'top';
      const put = ({ x, y, k, fade, kind }) => {
        // Leaves go from cell to cell of the page, as on the opening screen.
        const cx = Math.floor(x / cell) * cell;
        const cy = Math.floor((y + top) / line) * line - top;
        if (cx < -cell || cx > W || cy < -line || cy > H) return;
        const open = clearOf(near, cx + cell / 2, cy + line / 2);
        if (!open) return;
        const { fg, a } = size.swatches[driftSwatch(k, fade)];
        ctx.globalAlpha = a * open * Math.min(1, fade * 2);
        ctx.fillStyle = bands.some((b) => cy > b.top && cy < b.bottom) ? size.ink : `rgb(${fg.map(Math.round).join(',')})`;
        ctx.fillText(DRIFT_CHARS[kind], cx, cy);
      };
      for (let i = leafCount(W, H) - 1; i >= 0; i--) put(leafAt(i, clock, W, H, top, unit));
      inView(branches, 300).forEach((b) => { for (let i = 0; i < SHED; i++) put(shedAt(i, clock, b, b.shape, unit)); });
      ctx.globalAlpha = 1;
    };
    const still = () => reduced || isPaused();
    const tick = (now) => {
      frame = 0;
      if (!visible) return;
      if (!still()) clock += Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      // The pace of the tree, and also every time that the page moves.
      const moment = `${Math.floor(clock * WILLOW_FPS)} ${window.scrollY}`;
      if (still() || !size || moment !== drawn) { drawn = moment; draw(); }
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
