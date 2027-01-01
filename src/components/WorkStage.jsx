import React, { useEffect, useRef, useState } from 'react';
import { BlocksCanvas } from './Blocks';
import { Windblown } from './Opening';
import { scenes } from '../lib/blocks';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useReducedMotion from '../hooks/useReducedMotion';
import { work } from '../data/work';

/**
 * The projects, one after another, next to a figure that stays. The project that crosses
 * the middle of the screen is the active one: the squares of the last one leave their
 * places and build the next, and the number rolls the way the page moves.
 */
export default function WorkStage() {
  const listRef = useRef(null);
  const [now, setNow] = useState({ at: 0, step: 0, way: 'down' });
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    setPaused(isPaused());
    return subscribe(() => setPaused(isPaused()));
  }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const items = [...listRef.current.children];
    const go = (at) => setNow((was) => (was.at === at ? was : { at, step: 0, way: at > was.at ? 'down' : 'up' }));
    // On a phone the figure covers the top of the screen, so the line is lower.
    const line = window.matchMedia?.('(max-width: 760px)').matches ? 72 : 55;
    const middle = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        go(items.indexOf(entry.target));
      });
    }, { rootMargin: `-${line}% 0px -${100 - line}% 0px` });
    items.forEach((item) => middle.observe(item));
    const seen = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      // After a jump over the list, show the project at the end that is nearer.
      if (!entry.isIntersecting) go(entry.boundingClientRect.top < 0 ? items.length - 1 : 0);
    });
    seen.observe(listRef.current);
    return () => { middle.disconnect(); seen.disconnect(); };
  }, []);

  const item = work[now.at];
  const count = scenes[item.scene].steps?.length ?? 3; // the trips have one step per number of obstacles
  // The figure tells its own story while its project is there.
  useEffect(() => {
    if (!visible || paused || reduced) return undefined;
    const timer = setTimeout(() => setNow((was) => ({ ...was, step: (was.step + 1) % count })), 2600);
    return () => clearTimeout(timer);
  }, [now, count, visible, paused, reduced]);

  return (
    <section id="projects" className="pf-section" aria-labelledby="h-work">
      <header className="ws-head">
        <h2 id="h-work"><Windblown>Selected work</Windblown></h2>
        <p className="ws-key"><span className="is-research">research</span> <span className="is-software">software</span></p>
      </header>
      <div className="ws">
        <div className={`ws-stage is-${item.kind}`} aria-hidden="true">
          <BlocksCanvas name={item.scene} step={now.step} />
          <p className="ws-number" key={now.at} data-way={now.way}><strong>{item.number}</strong><span>{item.unit}</span></p>
        </div>
        <ol ref={listRef}>
          {work.map(({ title, line, to, kind, number, unit }, i) => (
            <li key={title} className={`is-${kind}`} data-now={i === now.at}>
              <a href={to} data-no-transition="">
                <span className="ws-title">{title}</span>
                <span className="ws-line">{line}</span>
                <span className="sr-only">{number} {unit}</span>
                <span className="ws-open">See the project</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
