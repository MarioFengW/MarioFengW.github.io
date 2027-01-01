import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caseOrder, cases } from './cases';
import { work } from './work';
import { scenes } from '../lib/blocks';
import { experience, timeline } from './content';

describe('project pages', () => {
  it('has a page and a place in the order for every project', () => {
    expect([...caseOrder].sort()).toEqual(Object.keys(cases).sort());
    caseOrder.forEach((slug) => expect(existsSync(`src/pages/work/${slug}.jsx`)).toBe(true));
  });

  it('sends every row of the home page to its own page, with the same kind and number', () => {
    work.forEach((item) => {
      const page = cases[item.to.split('/')[2]];
      expect(page.title).toBe(item.title);
      expect(page.kind).toBe(item.kind);
      expect(page.big.choices.map((c) => c[1])).toContain(item.number);
    });
  });

  it('draws every part that names a figure, with one step for each sentence', () => {
    Object.values(cases).flatMap((c) => c.sections).filter((s) => s.scene).forEach((s) => {
      expect(scenes[s.scene], s.heading).toBeDefined();
      if (s.steps) expect(scenes[s.scene].steps.length, s.heading).toBe(s.steps.length);
    });
  });

  it('has a figure for every project, and a place on the path for every job', () => {
    work.forEach((item) => expect(scenes[item.scene], item.title).toBeDefined());
    const figures = timeline.map((stop) => stop[5]).filter(Boolean);
    expect(figures.sort()).toEqual(experience.map((job) => job.figure).sort());
  });
});
