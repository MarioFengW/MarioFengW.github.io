import React, { useEffect, useRef } from 'react';
import { DRAWING, rgb } from '../lib/palette';
import { breathAt, inFront, knightSteps } from '../lib/knight';
import { leafLight } from '../lib/willow';

// The colours of the tree, so that both are lit by the same night.
const INKS = {
  plate: 'blue', chest: 'blue', helm: 'frost', visor: 'blue', blade: 'core', gold: 'amber',
  warm: 'amber', cool: 'green', mail: 'haze', belt: 'bark', cloak: 'shade',
};

/**
 * The knight who sleeps under the last willow, over the canvas of the tree and in its same
 * grid. `base` comes from the scene: { cols, rows, x, y, kx, ky }. The tree calls `frameRef`
 * with each frame it draws, so that the locks that swing in front of the knight cover it.
 */
export default function Knight({ base, frameRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx || !base) return undefined;
    let work = 0;
    let cells = null;
    let look = null;
    let last = null;
    const steps = knightSteps(base);

    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const style = getComputedStyle(canvas);
      const light = document.documentElement.dataset.theme === 'light';
      look = {
        w: canvas.width / base.cols,
        h: canvas.height / base.rows,
        light,
        inks: Object.fromEntries(Object.entries(INKS).map(([k, v]) => [k, rgb(DRAWING[light ? 'light' : 'dark'][v])])),
        bg: style.getPropertyValue('--bg').trim(),
        font: style.fontFamily,
      };
      return true;
    };
    const draw = () => {
      if (!cells || !last || last[0].length !== base.cols * base.rows || (!look && !measure())) return;
      const [glyphs, swatches, t] = last;
      const { w, h, light, inks, bg, font } = look;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `500 ${h * 0.91}px ${font}`;
      ctx.textBaseline = 'middle';
      cells.forEach((c) => {
        const i = c.y * base.cols + c.x;
        if (!c.glyph || c.x < 0 || c.x >= base.cols || inFront(leafLight(glyphs[i], swatches[i]), c)) return;
        ctx.fillStyle = bg;
        ctx.fillRect(c.x * w, c.y * h, w + 0.5, h + 0.5);
        const lit = Math.max(0, c.light * (1 + breathAt(c.ink, t)));
        const shade = Math.max(0, 1 - lit * 1.15);
        const k = light ? 1 : 0.42 + 1.75 * lit;
        // Bright metal goes to white; on paper the same letters are ink, faint where there is light.
        const white = light ? 0 : Math.max(0, lit - 0.5) * 1.3;
        // The night of the tree on the metal: its amber where the lamp falls, its green in the shade.
        const near = lit > 0.42 ? inks.warm : inks.cool;
        const share = Math.min(0.2, Math.abs(lit - 0.42) * 0.5);
        const colour = inks[c.ink].map((v, n) => v + (near[n] - v) * share).map((v) => Math.round(Math.min(255, v * k + (255 - v) * white))).join(' ');
        ctx.fillStyle = `rgb(${colour} / ${light ? 0.02 + 0.16 * shade * shade : 0.05 + 0.15 * lit})`;
        ctx.fillRect(c.x * w, c.y * h, w + 0.5, h + 0.5);
        ctx.fillStyle = `rgb(${colour} / ${light ? 0.34 + 0.66 * shade : 1})`;
        ctx.fillText(light ? c.paper : c.glyph, c.x * w, (c.y + 0.5) * h);
      });
    };
    // A few milliseconds of work per frame, until the model is ready.
    const prepare = () => {
      work = 0;
      const until = performance.now() + 9;
      let step;
      do step = steps.next(); while (!step.done && performance.now() < until);
      if (step.done) { cells = step.value; draw(); } else work = requestAnimationFrame(prepare);
    };
    const holder = frameRef;
    holder.current = (...frame) => {
      last = frame;
      if (!cells && !work) work = requestAnimationFrame(prepare);
      draw();
    };
    const again = () => { look = null; draw(); };
    const watchers = [];
    if (typeof ResizeObserver !== 'undefined') { const r = new ResizeObserver(again); r.observe(canvas); watchers.push(r); }
    const theme = new MutationObserver(again);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    watchers.push(theme);
    let gone = false;
    document.fonts?.ready?.then(() => { if (!gone) again(); });
    return () => { gone = true; holder.current = null; cancelAnimationFrame(work); watchers.forEach((o) => o.disconnect()); };
  }, [base, frameRef]);
  return <canvas ref={ref} className="knight" />;
}
