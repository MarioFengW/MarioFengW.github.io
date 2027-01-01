import React from 'react';

/** Short sentences that take turns with the steps of a figure. Choosing one moves it there. */
export default function Beats({ items, now, choose, label }) {
  return (
    <ol className="bt" aria-label={label}>
      {items.map(([name, text], i) => (
        <li key={`${name}${text}`}>
          <button type="button" aria-pressed={i === now} onClick={() => choose(i)}>
            {name && <strong>{name}</strong>}
            {text && <span>{text}</span>}
          </button>
        </li>
      ))}
    </ol>
  );
}
