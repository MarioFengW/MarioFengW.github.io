import React, { useEffect, useRef } from 'react';
import NebulaBar, { paintNebulaBar } from './NebulaBar';

const WIDTH = 16;
const STEPS = 64;

export function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? window.scrollY / max : 0;
}

/**
 * Page scroll progress drawn as nebula gas filling the bar.
 * Updates DOM text nodes imperatively via ref (zero React re-renders on scroll).
 */
export default function ScrollMeter() {
  const barRef = useRef(null);
  const lastStepRef = useRef(-1);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const step = Math.round(scrollProgress() * STEPS);
      if (step === lastStepRef.current) return;
      lastStepRef.current = step;
      paintNebulaBar(barRef.current, step / STEPS, WIDTH);
    };
    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return <NebulaBar ref={barRef} className="scroll-meter" progress={0} width={WIDTH} />;
}
