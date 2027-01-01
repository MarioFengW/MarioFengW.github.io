import React, { useEffect, useRef, useState } from 'react';
import { scenes } from '../lib/blocks';
import { isPaused, subscribe } from '../lib/nebulaFocus';
import useReducedMotion from '../hooks/useReducedMotion';

const COLOURS = { tone: '--tone', blue: '--accent', sky: '--sky', frost: '--frost', mist: '--mist', amber: '--glow', olive: '--olive', green: '--ok', cream: '--signal', ink: '--ink', faint: '--square' };

// What a square looks like while the wind carries it, and the ones that stay faint: the
// characters of the willow on the opening screen.
const FLYING = ['/', '\\', '~', '|', '*', '=', '(', 'v'];
const QUIET = ['.', ':', '+', '-', 'x', ';', '~', '*'];

/**
 * Canvas of one scene, by `name` or given as `scene`. Squares travel to their place in
 * `step` (an index, or the state of a note); nothing runs off screen.
 */
export function BlocksCanvas({ name, scene = scenes[name], step }) {
  const canvasRef = useRef(null);
  const stepRef = useRef(step);
  const sceneRef = useRef(scene);
  const wakeRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    stepRef.current = step;
    sceneRef.current = scene;
    wakeRef.current?.(true);
  }, [scene, step]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return undefined;
    let now = [];
    let colours = {};
    let font = '';
    let mono = '';
    let size = null;
    let frame = 0;
    let visible = false;
    let last = 0;
    let clock = 0; // time since this step began, in seconds
    let gone = false;

    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const W = width > 520 ? 160 : 80;
      size = { W, H: (W * height) / width, unit: canvas.width / W, dpr };
      const style = getComputedStyle(canvas);
      colours = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, style.getPropertyValue(v).trim() || style.color]));
      mono = style.fontFamily;
      font = `${Math.round(13 * dpr)}px ${style.fontFamily}`;
      return true;
    };
    const paint = (labels) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < now.length; i++) {
        const [x, y, s, c, a, flying] = now[i];
        if (s < 0.05 || a < 0.02) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = colours[c];
        const side = Math.max(1, Math.round(s * size.unit));
        if (flying || c === 'faint') {
          ctx.font = `700 ${Math.round(Math.max(side * (flying ? 1.7 : 1.5), 12 * size.dpr))}px ${mono}`;
          // Big faint squares are walls.
          ctx.fillText(!flying && side > 20 * size.dpr ? '#' : (flying ? FLYING : QUIET)[(i * 7 + (flying ? Math.floor(clock * 9) : 0)) % 8], x * size.unit, y * size.unit);
          continue;
        }
        ctx.fillRect(Math.round(x * size.unit - side / 2), Math.round(y * size.unit - side / 2), side, side);
      }
      ctx.font = font;
      ctx.fillStyle = colours.ink;
      ctx.globalAlpha = sceneRef.current.controls ? 1 : Math.min(1, clock * 2);
      labels.forEach(([x, y, text, align]) => {
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x * size.unit, y * size.unit);
      });
      ctx.globalAlpha = 1;
    };
    const tick = (time) => {
      frame = 0;
      if (gone || !visible || (!size && !measure())) return;
      const still = reduced || isPaused();
      const dt = last ? Math.min(0.2, (time - last) / 1000) : 0;
      last = time;
      clock = still ? 3 : clock + dt;
      const scene = sceneRef.current;
      const { blocks, labels } = scene.at(stepRef.current, clock, size.W, size.H);
      let moving = false;
      if (still) now = blocks.map((b) => [...b.slice(0, 5), 0]);
      // Another scene can have more squares, which grow out of the ones here, or fewer.
      const had = now.length;
      for (let i = had; i < blocks.length; i++) now.push(had ? [...now[i % had].slice(0, 2), 0, blocks[i][3], 1, 0] : [...blocks[i].slice(0, 2), 0, blocks[i][3], blocks[i][4], 0]);
      now.forEach((own, i) => {
        const b = blocks[i] || [own[0], own[1], 0, own[3], 0];
        // Squares leave one after another; the ones that always move (b[5]) follow their path.
        const wait = scene.controls ? 0 : (i / now.length) * 0.35;
        const k = b[5] ? 1 : clock < wait ? 0 : 1 - Math.exp(-dt * 7.5);
        for (let j = 0; j < 3; j++) {
          own[j] += (b[j] - own[j]) * k;
          if (Math.abs(b[j] - own[j]) > 0.03) moving = true;
        }
        own[4] += (b[4] - own[4]) * k;
        own[5] = !still && !b[5] && Math.abs(b[0] - own[0]) + Math.abs(b[1] - own[1]) > 2.5;
        if (k) own[3] = b[3];
      });
      if (now.length > blocks.length && !moving) now.length = blocks.length;
      paint(labels);
      if (!still && (scene.live || moving || clock < 0.8)) frame = requestAnimationFrame(tick);
    };
    const wake = (restart) => {
      if (restart) clock = 0;
      last = 0;
      if (!frame && visible) frame = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(false); }, { threshold: 0.15 });
    seen.observe(canvas);
    const resized = new ResizeObserver(() => { size = null; now = []; wake(false); });
    resized.observe(canvas);
    const theme = new MutationObserver(() => { size = null; wake(false); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const unpause = subscribe(() => wake(false));
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      theme.disconnect();
      unpause();
      wakeRef.current = null;
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="bk-canvas" role="img" aria-label={scene.label} />;
}

/**
 * Steps through a list on its own, once, while it is on screen. Choosing one stops it.
 * Returns [index, choose, ref].
 */
export function useSteps(count, seconds = 3.4, loop = false) {
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    setPaused(isPaused());
    return subscribe(() => setPaused(isPaused()));
  }, []);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return undefined;
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  const running = auto && visible && !paused && !reduced && count > 1 && (loop || index < count - 1);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearTimeout(timer);
  }, [running, index, count, seconds]);
  return [index, (i) => { setAuto(false); setIndex(i); }, ref];
}

/** A scene with its buttons and one line of text. */
export default function Blocks({ name, heading }) {
  const { steps } = scenes[name];
  const [index, choose, ref] = useSteps(steps.length);
  return (
    <section className="bk" ref={ref} aria-label={heading}>
      <BlocksCanvas name={name} step={index} />
      <div className="pf-choose" role="group" aria-label={heading}>
        {steps.map(([label], i) => <button key={label} type="button" aria-pressed={i === index} onClick={() => choose(i)}>{label}</button>)}
      </div>
      <p className="bk-note">{steps[index][1]}</p>
    </section>
  );
}
