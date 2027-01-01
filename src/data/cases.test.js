import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caseOrder, cases } from './cases';
import { work } from './work';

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
});
