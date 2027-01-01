import React, { useEffect, useRef, useState } from 'react';
import { Branches } from './WillowField';

const LEAVES = ['/', '~', '\\', 'v', '*', ';', "'", '|'];

/** True once the node has been on screen. Starts true, so nothing is hidden without JavaScript. */
export function useArrived(threshold = 0.3) {
  const ref = useRef(null);
  const [arrived, setArrived] = useState(true);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return undefined;
    setArrived(false);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setArrived(true);
      seen.disconnect();
    }, { threshold });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [threshold]);
  return [arrived, ref];
}

/** Text that the wind writes: a leaf lands in the place of each letter and becomes it. */
export function Windblown({ children: text }) {
  const [arrived, ref] = useArrived();
  let n = 0;
  return (
    <span className="wb" ref={ref} data-arrived={arrived}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <React.Fragment key={`${word}${w}`}>
            {w > 0 && ' '}
            <span className="wb-word">
              {[...word].map((letter, i) => <i key={i} data-leaf={LEAVES[(n * 5) % LEAVES.length]} style={{ '--n': n++ }}><b>{letter}</b></i>)}
            </span>
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}

/** How a section begins: its title, and the willow where its `shape` leaves room for it. */
export default function Opening({ as: Title = 'h2', id, title, line, shape = 'right' }) {
  return (
    <header className={`op is-${shape}`}>
      <Branches loose shape={shape} />
      <Title id={id}><Windblown>{title}</Windblown></Title>
      <p className="pf-lead">{line}</p>
    </header>
  );
}
