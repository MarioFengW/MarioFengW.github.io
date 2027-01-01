import React, { useMemo, useState } from 'react';
import { BlocksCanvas, useSteps } from './Blocks';
import { startOf } from '../lib/notes';

/** One idea: a few lines, a figure made of squares, its controls and what it measures. */
export default function Note({ note, hidden = false }) {
  const { id, title, text, hint, link, controls } = note;
  const main = controls.find((c) => c.auto);
  // The main control moves by itself, once, and rests where the idea shows best, until somebody takes it.
  const walk = useMemo(() => [...main.values.slice(main.start), ...('rest' in main ? [main.rest] : [])], [main]);
  const [auto, choose, ref] = useSteps(walk.length, 1.5);
  const [own, setOwn] = useState({});
  const state = useMemo(() => ({ ...startOf(note), [main.key]: walk[auto], ...own }), [note, main, walk, auto, own]);
  const pick = (key, value) => {
    choose(auto); // stops the walk where it is
    setOwn((old) => ({ ...old, [main.key]: state[main.key], [key]: value }));
  };
  return (
    <section id={id} className="pf-section nt-note" hidden={hidden} aria-labelledby={`h-${id}`}>
      <div className="nt-prose">
        <h2 id={`h-${id}`}>{title}</h2>
        {/* Our own text, from lib/notes.js. */}
        <p dangerouslySetInnerHTML={{ __html: text }} />
        <p>{hint}</p>
        {link && <p><a href={link[1]} data-no-transition="">{link[0]}</a></p>}
      </div>
      <div className="nt-figure" ref={ref}>
        <BlocksCanvas scene={note} step={state} />
        {controls.map(({ key, label, values, buttons, format }) => (buttons ? (
          <div key={key} className="pf-choose" role="group" aria-label={label}>
            {values.map((v) => <button key={v} type="button" aria-pressed={state[key] === v} onClick={() => pick(key, v)}>{format(v)}</button>)}
          </div>
        ) : (
          <label key={key} className="nt-slider">
            <span>{label} <strong>{format(state[key])}</strong></span>
            <input type="range" min={0} max={values.length - 1} step={1} value={values.indexOf(state[key])} aria-valuetext={format(state[key])} onChange={(e) => pick(key, values[Number(e.target.value)])} />
          </label>
        )))}
        <dl className="nt-read">{note.read(state).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
    </section>
  );
}
