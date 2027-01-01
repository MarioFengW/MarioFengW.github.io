import React, { useEffect, useRef } from 'react';
import { work } from '../data/work';

function Row({ item }) {
  return (
    <>
      <span className="pf-text">
        <span className="pf-title">{item.title}</span>
        <span className="pf-line">{item.line}</span>
      </span>
      <span className="pf-result">
        <span className="pf-number">{item.number}</span>
        <span className="pf-unit">{item.unit}</span>
      </span>
    </>
  );
}

/**
 * The projects as a list of large type. The active row is covered by a coloured copy
 * of itself. Going down, the colour falls from the row above and leaves through the
 * bottom; going up, it rises from the row below and leaves through the top. Its edge
 * leans the other way each time. It works for the pointer, for a page that scrolls
 * under a still pointer, for the keyboard and, on touch screens, for the row that
 * crosses the middle of the screen.
 */
export default function WorkIndex() {
  const listRef = useRef(null);

  useEffect(() => {
    const rows = [...listRef.current.querySelectorAll('.pf-row')];
    let active = -1;
    let last = -1;

    const activate = (index, y) => {
      if (index === active) return;
      const row = rows[index];
      const box = row.getBoundingClientRect();
      // Compare with the row we come from; on the first one, with the edge the pointer crossed.
      const down = last >= 0 ? index > last : y === undefined || y < box.top + box.height / 2;
      if (active >= 0) rows[active].dataset.fill = down ? 'below' : 'above';
      const cover = row.querySelector('.pf-cover-row');
      cover.style.transition = 'none';
      row.dataset.fill = down ? 'above' : 'below';
      cover.getBoundingClientRect(); // place it on its side before it moves
      cover.style.transition = '';
      row.dataset.fill = 'full';
      active = index;
      last = index;
    };
    const clear = (index, y) => {
      if (index !== active) return;
      const box = rows[index].getBoundingClientRect();
      rows[index].dataset.fill = y === undefined || y >= box.top + box.height / 2 ? 'below' : 'above';
      active = -1;
    };

    const undo = [];
    const on = (node, type, fn) => {
      node.addEventListener(type, fn);
      undo.push(() => node.removeEventListener(type, fn));
    };
    rows.forEach((row, index) => {
      on(row, 'pointerenter', (e) => e.pointerType !== 'touch' && activate(index, e.clientY));
      on(row, 'pointerleave', (e) => e.pointerType !== 'touch' && clear(index, e.clientY));
      on(row, 'focus', () => row.matches(':focus-visible') && activate(index));
      on(row, 'blur', () => clear(index));
    });
    on(listRef.current, 'pointerleave', () => { last = -1; });

    if (window.matchMedia?.('(hover: none)').matches && typeof IntersectionObserver !== 'undefined') {
      const middle = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const index = rows.indexOf(entry.target);
          if (entry.isIntersecting) activate(index);
          else clear(index, entry.boundingClientRect.top < 0 ? -1e6 : 1e6);
        });
      }, { rootMargin: '-50% 0px -50% 0px' });
      rows.forEach((row) => middle.observe(row));
      undo.push(() => middle.disconnect());
    }
    return () => undo.forEach((fn) => fn());
  }, []);

  return (
    <section id="projects" className="pf-section" aria-labelledby="h-work">
      <header className="pf-head">
        <h2 id="h-work">Selected work</h2>
        <p className="pf-key"><span className="is-research">research</span> <span className="is-software">software</span></p>
      </header>
      <ol className="pf-list" ref={listRef}>
        {work.map((item) => (
          <li key={item.title}>
            <a className={`pf-row is-${item.kind}`} href={item.to} data-no-transition="" data-fill="above">
              <Row item={item} />
              <span className="pf-cover-row" aria-hidden="true"><Row item={item} /></span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
