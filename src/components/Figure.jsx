import React, { useEffect, useRef, useState } from 'react';
import * as figures from '../lib/figures';

/** A figure from src/lib/figures.js, redrawn at the width it really has. */
export default function Figure({ name, label, state }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(480);
  useEffect(() => {
    const measure = () => ref.current?.clientWidth && setWidth(Math.max(280, ref.current.clientWidth));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const { h, svg } = figures[name](width, state);
  return <svg ref={ref} className="fig" role="img" aria-label={label} viewBox={`0 0 ${width} ${h.toFixed(0)}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
