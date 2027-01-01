import React from 'react';
import { BlocksCanvas, useSteps } from './Blocks';
import { notes, startOf } from '../lib/notes';

// Each note opens with the state that shows its idea best.
const SHOWN = { 'gradient-descent': { rate: 1.5 }, ridge: { degree: 9, lambda: 0.1 }, neighbours: { k: 7 }, trees: { depth: 4 }, 'gmm-em': { round: 9 }, components: { angle: 30 }, diffusion: { time: 200, schedule: 'cosine' }, bits: { bits: 3 }, reward: { rounds: 12, gamma: 0.95 } };
const STATES = notes.map((note) => ({ ...startOf(note), ...SHOWN[note.id] }));

/** One note at a time: its squares become the figure of the next one. */
export default function Ideas() {
  const [step, choose, ref] = useSteps(notes.length, 4, true);
  const { id, title, hint } = notes[step];
  return (
    <div className="pf-ideas" ref={ref}>
      <div className="pf-idea">
        <h3>{title}</h3>
        <p>{hint}</p>
        <p><a href={`/research/#${id}`} data-no-transition="">Open this note</a></p>
        <div className="pf-dots" role="group" aria-label="Choose a note">
          {notes.map((n, i) => <button key={n.id} type="button" aria-label={n.title} title={n.title} aria-pressed={i === step} onClick={() => choose(i)} />)}
        </div>
      </div>
      <BlocksCanvas scene={notes[step]} step={STATES[step]} />
    </div>
  );
}
