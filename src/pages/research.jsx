import React, { useEffect, useRef, useState } from 'react';
import Header from '../components/Header';
import CommandPalette from '../components/CommandPalette';
import Leaves from '../components/Leaves';
import Note from '../components/Note';
import { Branches } from '../components/WillowField';
import { GROUPS, notes } from '../lib/notes';

/** One note at a time. The address keeps the chosen one (#attention), so it can be shared. */
export default function NotesPage() {
  const [now, setNow] = useState(0);
  const menu = useRef(null);
  useEffect(() => {
    const read = () => {
      const i = notes.findIndex((n) => `#${n.id}` === window.location.hash);
      if (i < 0) return;
      setNow(i);
      menu.current.scrollIntoView?.({ block: 'start' });
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const open = (i, event) => {
    event?.preventDefault();
    setNow(i);
    window.history.replaceState(window.history.state, '', `#${notes[i].id}`);
  };
  const link = (i, label) => <a href={`#${notes[i].id}`} data-no-transition="" aria-current={i === now ? 'true' : undefined} onClick={(e) => open(i, e)}>{label}</a>;
  const { group } = notes[now];
  const turn = (by) => (now + by + notes.length) % notes.length;
  return (
    <>
      <a className="skip-link" href="#research-top" data-no-transition="">Skip to content</a>
      <Header subpage />
      <main id="research-top" className="pf nt">
        <Leaves />
        <Branches tip={0.46} />
        <header className="nt-top">
          <h1>Notes</h1>
          <p className="pf-lead">{notes.length} ideas from machine learning that I keep coming back to. Each one has a figure you can move.</p>
        </header>

        <nav className="nt-menu" aria-label="Notes" ref={menu}>
          <div className="pf-choose" role="group" aria-label="Topic">
            {GROUPS.map((name, g) => <button key={name} type="button" aria-pressed={g === group} onClick={() => g !== group && open(notes.findIndex((n) => n.group === g))}>{name}</button>)}
          </div>
          <ul>{notes.map((n, i) => n.group === group && <li key={n.id}>{link(i, n.title)}</li>)}</ul>
        </nav>
        {/* Without JavaScript every note is shown. */}
        <noscript><style>{'.nt-note[hidden] { display: grid !important; }'}</style></noscript>
        {notes.map((n, i) => <Note key={n.id} note={n} hidden={i !== now} />)}

        <div className="nt-turn">
          {[['Previous', turn(-1)], ['Next', turn(1)]].map(([word, i]) => (
            <a key={word} href={`#${notes[i].id}`} data-no-transition="" onClick={(e) => open(i, e)}><span>{word}</span> {notes[i].title}</a>
          ))}
        </div>
      </main>
      <CommandPalette subpage />
    </>
  );
}

export function Head() {
  const title = 'Notes · Mario Feng Wu';
  const desc = 'Short notes on machine learning, each with a figure to move.';
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="canonical" href="https://mariofengw.github.io/research/" />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content="https://mariofengw.github.io/og-image.png" />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}
