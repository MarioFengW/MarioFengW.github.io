import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PALETTE, rgb } from './palette';
import { work } from '../data/work';
import { caseOrder, cases } from '../data/cases';

const css = readFileSync('src/styles/global.css', 'utf8');
const TOKENS = { blue: '--accent', sky: '--sky', frost: '--frost', mist: '--mist', amber: '--glow', olive: '--olive', green: '--ok', cream: '--signal' };
const light = css.indexOf(":root[data-theme='light']");
const blocks = { dark: css.slice(0, light), light: css.slice(light, css.indexOf('}', light)) };
const shine = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [shine(a), shine(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe('palette', () => {
  ['dark', 'light'].forEach((theme) => it(`is the same in the styles and reads on the ${theme} page`, () => {
    Object.entries(PALETTE[theme]).forEach(([name, hex]) => {
      expect(blocks[theme], name).toContain(`${TOKENS[name]}: ${hex};`);
      expect(contrast(hex, theme === 'dark' ? '#000000' : '#f4f2ec'), name).toBeGreaterThan(4.5);
    });
  }));

  it('gives every project its own colour, never the one of the project before', () => {
    expect(new Set(work.map((item) => item.tone)).size).toBe(work.length);
    work.forEach((item) => expect(cases[item.to.split('/')[2]].tone).toBe(item.tone));
    caseOrder.forEach((slug, i) => {
      expect(PALETTE.dark[cases[slug].tone], slug).toBeDefined();
      expect(cases[slug].tone).not.toBe(cases[caseOrder[(i + 1) % caseOrder.length]].tone);
    });
  });
});
