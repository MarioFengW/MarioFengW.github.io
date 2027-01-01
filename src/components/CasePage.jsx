import React, { useEffect, useRef, useState } from 'react';
import Header from './Header';
import CommandPalette from './CommandPalette';
import Blocks, { BlocksCanvas, useSteps } from './Blocks';
import Leaves from './Leaves';
import Cover from './Cover';
import Beats from './Beats';
import { useArrived } from './Opening';
import { scenes } from '../lib/blocks';
import useReducedMotion from '../hooks/useReducedMotion';
import { caseOrder, cases } from '../data/cases';

/** Counts from the number that was there to the new one, keeping its format. */
function Count({ value }) {
  const [shown, setShown] = useState(value);
  const from = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const [, head, digits, tail] = value.match(/^([^\d]*)([\d.,]+)(.*)$/) || [];
    const target = Number((digits || '').replace(/,/g, ''));
    const start = from.current ?? 0;
    from.current = target;
    if (reduced || !digits || !Number.isFinite(target)) { setShown(value); return undefined; }
    const decimals = (digits.split('.')[1] || '').length;
    const began = performance.now();
    let frame = 0;
    const tick = (now) => {
      const k = Math.min(1, Math.max(0, (now - began) / 800));
      const n = start + (target - start) * (1 - (1 - k) ** 3);
      setShown(k === 1 ? value : `${head}${n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${tail}`);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <span aria-hidden="true">{shown}</span>;
}

/** The giant number of a project. With more than one value, buttons change it, and its squares too. */
function Big({ heading, label, choices, scene, start = 0 }) {
  const [index, choose, ref] = useSteps(choices.length, 4);
  const [touched, setTouched] = useState(false);
  const current = touched || scene ? index : start;
  const [, value, note] = choices[current];
  // Sized for the longest value, so the number never changes size between buttons.
  const length = Math.max(3, ...choices.map((c) => c[1].length));
  return (
    <section className="pf-big" aria-labelledby="h-big" ref={scene ? ref : undefined}>
      <h2 id="h-big">{heading}</h2>
      <div className={scene ? 'pf-bigscene' : undefined}>
        <p className="pf-huge" style={{ '--n': length }}><Count value={value} /><span className="sr-only">{value}</span></p>
        {scene && <BlocksCanvas name={scene} step={current} />}
      </div>
      {choices.length > 1 && (
        <div className="pf-choose" role="group" aria-label={label}>
          {choices.map(([name], i) => (
            <button key={name} type="button" aria-pressed={i === current} onClick={() => { setTouched(true); choose(i); }}>{name}</button>
          ))}
        </div>
      )}
      <p className="pf-note">{note}</p>
    </section>
  );
}

const amount = (text) => Number.parseFloat(String(text).replace(',', '')) || 0;

function Table({ caption, head, rows, words }) {
  const most = words ? 0 : Math.max(...rows.flatMap((r) => [amount(r[1]), amount(r[2])]));
  const bar = (v) => (words ? undefined : { '--w': `${(amount(v) / most) * 100}%` });
  return (
    <table className={`pf-table${words ? ' is-words' : ' is-bars'}`}>
      <caption>{caption}</caption>
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map(([name, before, after, up]) => (
          <tr key={name}><th scope="row">{name}</th><td style={bar(before)}>{before}</td>{after && <td className={up ? 'is-up' : ''} style={bar(after)}>{after}</td>}</tr>
        ))}
      </tbody>
    </table>
  );
}

function Body({ text = [], steps, after, table }) {
  return (
    <div className="pf-prose">
      {text.map((p) => <p key={p}>{p}</p>)}
      {steps && <ol className="pf-steps">{steps.map((s) => <li key={s}>{s}</li>)}</ol>}
      {after && <p>{after}</p>}
      {table && <Table {...table} />}
    </div>
  );
}

/** A part of a project that is told by a figure or by bars, with little text beside it. */
function Chapter({ heading, scene, text, steps, table }) {
  const items = steps ? steps.map((s) => ['', s]) : scene ? scenes[scene].steps : [];
  const [index, choose, ref] = useSteps(Math.max(1, items.length), 3.4, true);
  const [arrived, seen] = useArrived(0.2);
  const bars = table && <Table {...table} />;
  return (
    <section className="ch" ref={seen} data-arrived={arrived}>
      <div className="ch-text">
        <h2>{heading}</h2>
        {text?.map((p) => <p key={p}>{p}</p>)}
        {items.length > 1 ? <Beats items={items} now={index} choose={choose} label={heading} /> : items[0]?.[1] && <p className="pf-note">{items[0][1]}</p>}
        {scene && bars}
      </div>
      <div className="ch-figure" ref={ref}>{scene ? <BlocksCanvas name={scene} step={index} /> : bars}</div>
    </section>
  );
}
const SHAPES = ['right', 'curtain', 'deep', 'arch']; // where the willow hangs, from one project to the next
const isChapter = (s) => s.scene || (s.table && !s.table.words);

/** The page of one project (src/data/cases.js). */
export default function CasePage({ slug }) {
  const item = cases[slug];
  const place = caseOrder.indexOf(slug);
  const nextSlug = caseOrder[(place + 1) % caseOrder.length];
  const next = cases[nextSlug];
  return (
    <>
      <a className="skip-link" href="#main" data-no-transition="">Skip to content</a>
      <Header subpage />
      <main id="main" className={`pf pf-case is-${item.tone}`}>
        <Leaves />
        <Cover title={item.title} line={item.line} shape={SHAPES[place % SHAPES.length]} seed={11 + place * 17}>
          <p><a href="/#projects" data-no-transition="">All work</a></p>
        </Cover>
        <dl className="pf-facts">
          {item.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <section className="pf-section pf-split" aria-labelledby="h-intro">
          <h2 id="h-intro">{item.intro[0]}</h2>
          <Body text={item.intro[1]} />
        </section>
        {item.figure && <Blocks name={item.figure.scene} heading={item.figure.heading} />}
        <Big {...item.big} />
        <div className="chs">{item.sections.filter(isChapter).map((s) => <Chapter key={s.heading} {...s} />)}</div>
        <section className="pf-section pf-more" aria-label="Details">
          {item.sections.filter((s) => !isChapter(s)).map((s) => (
            <details key={s.heading}>
              <summary><h2>{s.heading}</h2></summary>
              <Body {...s} />
            </details>
          ))}
        </section>
        <p className="pf-out">
          {item.links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}
        </p>
        <a className={`pf-nextcase is-${next.tone}`} href={`/work/${nextSlug}/`} data-no-transition="">
          <span>Next</span>
          <strong>{next.title}</strong>
        </a>
      </main>
      <CommandPalette subpage />
    </>
  );
}

export function CaseHead({ slug }) {
  const { title, description } = cases[slug];
  const url = `https://mariofengw.github.io/work/${slug}/`;
  return (
    <>
      <title>{`${title} · Mario Feng Wu`}</title>
      <meta name="description" content={description} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="canonical" href={url} />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:title" content={`${title} · Mario Feng Wu`} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
    </>
  );
}
