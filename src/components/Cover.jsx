import React from 'react';
import { Branches } from './WillowField';

/** The coloured opening of a project page: a title, one line and the willow as ink. */
export default function Cover({ title, line, shape, seed, children }) {
  return (
    <header className="pf-cover">
      {children}
      <h1>{title}</h1>
      <p className="pf-cover-line">{line}</p>
      <Branches shape={shape} seed={seed} />
    </header>
  );
}
