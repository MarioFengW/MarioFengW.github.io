import React, { forwardRef } from 'react';
import { nebulaBar } from '../lib/nebulaBar';

/**
 * Imperatively update an existing NebulaBar DOM node without triggering a React
 * re-render (keeps scroll-linked bars at 0ms React overhead during scrolling).
 */
export function paintNebulaBar(root, progress = 0, width = 16) {
  if (!root) return;
  const bar = nebulaBar(progress, width);
  const dust = root.querySelector('.nebula-bar-dust');
  const gas = root.querySelector('.nebula-bar-gas');
  const head = root.querySelector('.nebula-bar-head');
  const sky = root.querySelector('.nebula-bar-sky');
  const pct = root.querySelector('.nebula-bar-percent');
  if (dust) dust.textContent = bar.dust;
  if (gas) gas.textContent = bar.gas;
  if (head) head.textContent = bar.head;
  if (sky) sky.textContent = bar.sky;
  if (pct) pct.textContent = bar.percent;
}

/**
 * Progress drawn as nebula gas between brackets: dust, then denser gas, then a
 * bright head, then empty sky. Decorative (aria-hidden); parents that need the
 * value for assistive tech say it in words.
 */
const NebulaBar = forwardRef(function NebulaBar({ progress = 0, width = 16, className = '' }, ref) {
  const bar = nebulaBar(progress, width);
  return (
    <span ref={ref} className={`nebula-bar ${className}`.trim()} aria-hidden="true">
      <span className="nebula-bar-edge">[</span>
      <span className="nebula-bar-dust">{bar.dust}</span>
      <span className="nebula-bar-gas">{bar.gas}</span>
      <span className="nebula-bar-head">{bar.head}</span>
      <span className="nebula-bar-sky">{bar.sky}</span>
      <span className="nebula-bar-edge">]</span>
      <span className="nebula-bar-percent">{bar.percent}</span>
    </span>
  );
});

export default NebulaBar;
