import React, { useEffect, useRef, useState } from 'react';
import { timeline } from '../data/content';

const number = (month) => { const [y, m] = month.split('-').map(Number); return y * 12 + m - 1; };
const FIRST = number('2023-08');
const LAST = number('2027-06');
const TODAY = number('2026-12'); // months after this one are only outlined
const MONTHS = LAST - FIRST + 1;
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const say = (month) => { const [y, m] = month.split('-').map(Number); return `${NAMES[m - 1]} ${y}`; };
const YEARS = [2024, 2025, 2026, 2027];

/** Every study, job and board as a row of squares, one per month. They fill in when they come into view. */
export default function Timeline() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(true); // drawn without JavaScript
  const [open, setOpen] = useState(0);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    setDrawn(false);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setDrawn(true);
      seen.disconnect();
    }, { threshold: 0.25 });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  const [, from, to, , detail] = timeline[open];
  return (
    <div className="tl" ref={ref} data-drawn={drawn} style={{ '--months': MONTHS }}>
      <p className="tl-note">One square is one month.</p>
      <ol>
        {timeline.map(([name, start, end, colour], row) => (
          <li key={name}>
            <button type="button" className={`is-${colour}`} aria-pressed={row === open} onClick={() => setOpen(row)} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(row)} onFocus={() => setOpen(row)}>
              <span className="tl-name">{name}</span>
              <span className="tl-row" aria-hidden="true">
                {Array.from({ length: number(end) - number(start) + 1 }, (_, i) => {
                  const column = number(start) - FIRST + i;
                  return <i key={column} className={number(start) + i > TODAY ? 'is-next' : undefined} style={{ gridColumn: column + 1, '--d': `${column * 22}ms` }} />;
                })}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="tl-row tl-years" aria-hidden="true">
        {YEARS.map((y) => <span key={y} style={{ gridColumn: `${number(`${y}-01`) - FIRST + 1} / span 6` }}>{y}</span>)}
      </div>
      <p className="tl-detail" aria-live="polite"><strong>{say(from)} to {say(to)}</strong> {detail}</p>
    </div>
  );
}
