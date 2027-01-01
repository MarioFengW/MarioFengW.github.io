import React, { useMemo, useState } from 'react';
import { BlocksCanvas, useSteps } from './Blocks';
import Beats from './Beats';
import { startOf } from '../lib/notes';
import { beats } from '../lib/beats';

/** One idea: a few lines, a figure made of squares, its controls and what it measures. */
export default function Note({ note, hidden = false }) {
  const { id, title, text, link, controls } = note;
  const told = beats[id];
  // The note tells itself, sentence by sentence, until somebody takes a control.
  const [beat, choose, ref] = useSteps(told.length, 4.5, true);
  const [own, setOwn] = useState(null);
  const state = useMemo(() => own || { ...startOf(note), ...told[beat][1] }, [note, told, beat, own]);
  const pick = (key, value) => {
    choose(beat); // stops the story where it is
    setOwn({ ...state, [key]: value });
  };
  return (
    <section id={id} className="pf-section nt-note" hidden={hidden} aria-labelledby={`h-${id}`}>
      <div className="nt-prose">
        <h2 id={`h-${id}`}>{title}</h2>
        {/* Our own text, from lib/notes.js. */}
        <p dangerouslySetInnerHTML={{ __html: text }} />
        <Beats items={told.map(([sentence]) => ['', sentence])} now={own ? -1 : beat} choose={(i) => { setOwn(null); choose(i); }} label={`${title}, step by step`} />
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
