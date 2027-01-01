import React, { useEffect, useRef } from 'react';
import { BlocksCanvas, useSteps } from './Blocks';
import { useArrived } from './Opening';
import useReducedMotion from '../hooks/useReducedMotion';
import { scenes } from '../lib/blocks';
import { experience, timeline } from '../data/content';

const number = (month) => { const [y, m] = month.split('-').map(Number); return y * 12 + m - 1; };
const TODAY = number('2026-12'); // months after this one are only outlined
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const say = (month) => { const [y, m] = month.split('-').map(Number); return `${NAMES[m - 1]} ${y}`; };

function Figure({ name }) {
  const [step, , ref] = useSteps(scenes[name].steps.length, 2.6, true);
  return <div className="pa-figure" ref={ref}><BlocksCanvas name={name} step={step} /></div>;
}

/** One stop: its text on one side of the path and its figure on the other. */
function Stop({ name, start, end, colour, detail, figure, scene }) {
  const [arrived, ref] = useArrived(0.25);
  const job = experience.find((j) => j.figure === figure);
  const months = number(end) - number(start) + 1;
  return (
    <li className={`is-${colour}`} ref={ref} data-arrived={arrived}>
      <span className="pa-months" aria-hidden="true">
        {Array.from({ length: months }, (_, i) => <i key={i} className={number(start) + i > TODAY ? 'is-next' : undefined} style={{ '--i': i / months }} />)}
      </span>
      <div className="pa-text">
        <p className="pa-when">{say(start)} to {figure === 'views' ? 'now' : say(end)}</p>
        <h3>{name}</h3>
        {job ? <p>{job.title.replace(' — ', ': ')}</p> : <p>{detail}</p>}
        {job && <p className="pa-big"><strong>{job.big[0]}</strong> {job.big[1]}</p>}
        {job && (
          <details>
            <summary>What I did</summary>
            <ul>{job.points.map((point) => <li key={point}>{point}</li>)}</ul>
            <p className="pa-stack">{job.stack.join(', ')}</p>
            {job.page && <p><a href={job.page} data-no-transition="">See the project</a></p>}
          </details>
        )}
      </div>
      <Figure name={figure || scene} />
    </li>
  );
}

const stops = [...timeline].sort((a, b) => number(b[1]) - number(a[1]));

/**
 * Studies, jobs and communities along one path, the latest first. The line draws itself
 * with the scroll, and the months of a stop light up as its tip goes by, in both directions.
 */
export default function Path() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const path = ref.current;
    if (reduced) return undefined;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const tip = window.innerHeight * 0.62;
      const box = path.getBoundingClientRect();
      if (!box.height) return;
      path.style.setProperty('--p', Math.min(1, Math.max(0, (tip - box.top) / box.height)).toFixed(4));
      path.querySelectorAll('.pa-months').forEach((months) => {
        const { top } = months.getBoundingClientRect();
        months.style.setProperty('--lit', Math.min(1.2, Math.max(0, (tip - top) / (window.innerHeight * 0.26))).toFixed(3));
      });
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };
    ask();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
      path.style.removeProperty('--p');
      path.querySelectorAll('.pa-months').forEach((months) => months.style.removeProperty('--lit'));
    };
  }, [reduced]);
  return (
    <div className="pa-wrap" ref={ref}>
      <span className="pa-line" aria-hidden="true" />
      <ol className="pa">
        {stops.map(([name, start, end, colour, detail, figure, scene]) => <Stop key={name} {...{ name, start, end, colour, detail, figure, scene }} />)}
      </ol>
      <span className="pa-tip" aria-hidden="true" />
    </div>
  );
}
