import React from 'react';
import { notes } from '../data/notes';
import SectionHeading from './SectionHeading';

/**
 * Compact, text-first Lab & Notes shelf inspired by minimal engineering sites:
 * surfaces the interactive MultiView IoT explainer and technical writeups
 * directly on the home page without visual clutter.
 */
export default function NotesPreview() {
  return (
    <section id="notes" className="notes-section">
      <SectionHeading title="Lab & notes" />
      <div className="notes-shell" data-clearing="">
        <a className="lab-feature" href="/research/multiview" data-no-transition="">
          <span className="lab-feature-tag">interactive lab</span>
          <span className="lab-feature-title">MultiView IoT Ablation Explorer</span>
          <span className="lab-feature-desc">
            Toggle the 4 semantic feature views from my CIC IoT-DIAD 2024 research and watch F1-Macro &amp; stacking respond live.
          </span>
          <span className="lab-feature-cta">
            &gt; launch explorer <span aria-hidden="true">↗</span>
          </span>
        </a>

        <ol className="notes-list">
          {notes.map((note, index) => (
            <li key={note.slug} className="notes-row">
              <a href={`/notes#${note.slug}`} data-no-transition="">
                <span className="notes-idx">0{index + 1}</span>
                <span className="notes-main">
                  <span className="notes-title">{note.title}</span>
                  <span className="notes-summary">{note.summary}</span>
                </span>
                <span className="notes-meta">
                  <span>{note.tag}</span>
                  <span>{note.readTime}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>

        <div className="notes-all">
          <a href="/notes" data-no-transition="">
            &gt; read all notes <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}
