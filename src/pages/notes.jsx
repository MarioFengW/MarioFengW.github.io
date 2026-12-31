import React from 'react';
import Header from '../components/Header';
import PageNebula from '../components/PageNebula';
import CommandPalette from '../components/CommandPalette';
import AsciiFlow from '../components/AsciiFlow';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { quietGas } from '../lib/stages';
import { notes } from '../data/notes';

const NOTES_FOCUS = { key: 'notes-page', shape: quietGas, label: '[ notes ] engineering writeups' };

export default function NotesPage() {
  useNebulaFocus('notes-archive', NOTES_FOCUS);

  return (
    <>
      <a className="skip-link" href="#notes-archive" data-no-transition="">Skip to content</a>
      <PageNebula />
      <Header subpage />
      <main>
        <div className="wrap">
          <div id="notes-archive" className="subpage-article">
            <p className="subpage-crumb" data-clearing="">
              <a href="/" data-no-transition="">~/home</a> / notes
            </p>
            <h1 className="subpage-title" data-clearing="">Engineering Notes</h1>
            <p className="subpage-lead" data-clearing="">
              Short technical breakdowns of systems I have built and researched — ASCII rendering, MultiView ML, and OCI cloud deployments.
            </p>

            <nav className="notes-toc" aria-label="Notes index" data-clearing="">
              {notes.map((note) => (
                <a key={note.slug} href={`#${note.slug}`}>
                  <span aria-hidden="true">$ cat </span>
                  {note.slug}.md
                </a>
              ))}
            </nav>

            <div className="notes-articles">
              {notes.map((note) => (
                <article key={note.slug} id={note.slug} className="note-card" data-clearing="">
                  <header className="note-card-head">
                    <span className="note-card-tag">{note.tag}</span>
                    <span className="note-card-meta">{note.date} · {note.readTime}</span>
                  </header>
                  <h2 className="note-card-title">{note.title}</h2>
                  <p className="note-card-summary">{note.summary}</p>
                  {note.diagram && (
                    <div className="note-card-diagram">
                      <AsciiFlow lines={note.diagram} />
                    </div>
                  )}
                  <div className="note-card-body">
                    {note.paragraphs.map((text) => (
                      <p key={text.slice(0, 24)}>{text}</p>
                    ))}
                  </div>
                  {note.cta && (
                    <a className="btn btn-primary note-card-cta" href={note.cta.href} data-no-transition="">
                      <span aria-hidden="true">&gt;</span>
                      <span>{note.cta.label}</span>
                    </a>
                  )}
                </article>
              ))}
            </div>

            <div className="subpage-actions" data-clearing="">
              <a className="btn" href="/" data-no-transition="">
                <span aria-hidden="true">&lt;</span>
                <span>back to portfolio</span>
              </a>
            </div>
          </div>
        </div>
      </main>
      <CommandPalette subpage />
    </>
  );
}

export function Head() {
  const title = 'Engineering Notes · Mario Feng Wu';
  const desc = 'Technical notes on ASCII canvas/WebGL2 rendering, MultiView IoT intrusion detection, and OCI/OKE deployments.';
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content="https://mariofengw.github.io/og-image.png" />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}
