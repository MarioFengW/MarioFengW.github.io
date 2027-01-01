import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import CommandPalette, { openCommandPalette } from './CommandPalette';
import PageNebula from './PageNebula';
import CasePage from './CasePage';
import ResearchPage, { Head as ResearchHead } from '../pages/research';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { registerSection, resetFocus, setActiveSection } from '../lib/nebulaFocus';
import { notes } from '../lib/notes';
import { quietGas } from '../lib/stages';
import { mockAnimationFrame, mockIntersectionObserver, mockReducedMotion } from '../test/browser';
import { mockCanvasContexts } from '../test/canvas';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
  resetFocus();
});

describe('CommandPalette', () => {
  it('opens with / or Cmd+K, runs shell commands, autocompletes, and closes on Escape', () => {
    mockReducedMotion(true);
    render(<CommandPalette />);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: '/' });
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();

    const input = screen.getByRole('textbox', { name: 'Command input' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.change(input, { target: { value: 'who' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input).toHaveValue('whoami');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText(/Mario Feng Wu/)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'clear' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.queryByText(/Mario Feng Wu/)).toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('ignores / inside inputs and opens via openCommandPalette helper', () => {
    const { container } = render(
      <>
        <input aria-label="other" />
        <CommandPalette />
      </>
    );
    fireEvent.keyDown(screen.getByLabelText('other'), { key: '/' });
    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => openCommandPalette());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: '/' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Command input' }), { target: { value: 'theme' } });
    fireEvent.click(screen.getByRole('button', { name: /theme/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.pointerDown(container.querySelector('.palette-backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

function MonetSection() {
  useNebulaFocus('monet-test', { key: 'monet-bridge', shape: quietGas, monet: 'truck', label: '[ test ] bridge' });
  return <section id="monet-test" />;
}

describe('PageNebula Monet integration', () => {
  it('switches AsciiField to the Monet painter when focus defines a monet scene', () => {
    mockReducedMotion(false);
    mockIntersectionObserver();
    const raf = mockAnimationFrame();
    const contexts = mockCanvasContexts({ webgl2: false });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 320, bottom: 120, width: 320, height: 120, x: 0, y: 0,
    });
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({ ...real(el), lineHeight: '15px', fontSize: '13px' }));

    const { container } = render(
      <>
        <PageNebula />
        <MonetSection />
      </>
    );
    act(() => setActiveSection('monet-test'));
    raf.step(1000);
    const ctx = contexts.get(container.querySelector('canvas'));
    expect(ctx.frame.length).toBeGreaterThan(0);
    expect(container.querySelector('.nebula-hud').textContent).toContain('[ test ] bridge');
  });
});

describe('ResearchPage notebook', () => {
  it('shows every note with its figure, and the controls change the numbers', () => {
    mockReducedMotion(true);
    mockIntersectionObserver();
    render(<ResearchPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeInTheDocument();
    expect(document.querySelectorAll('.nt-note .bk-canvas')).toHaveLength(notes.length);
    const numbers = (id) => document.querySelector(`#${id} .nt-read`).textContent;
    notes.forEach((note, i) => {
      if (i) fireEvent.click(screen.getByRole('link', { name: `Next ${note.title}` }));
      expect(document.querySelectorAll('.nt-note:not([hidden])')).toHaveLength(1);
      const seen = new Set([numbers(note.id)]);
      const section = within(document.querySelector(`#${note.id}`));
      const main = note.controls.find((c) => c.auto);
      main.values.forEach((v, i) => {
        if (main.buttons) fireEvent.click(section.getByRole('button', { name: main.format(v) }));
        else fireEvent.change(section.getAllByRole('slider')[0], { target: { value: String(i) } });
        seen.add(numbers(note.id));
      });
      if (note.id !== 'convolution') expect(seen.size, note.id).toBeGreaterThan(1);
    });
    expect(document.body.textContent).not.toMatch(/NaN|undefined|\bweek \d/i);
    expect(document.querySelector('img, svg')).toBeNull();

    const { container } = render(<ResearchHead />);
    expect(container.querySelector('title')).toHaveTextContent('Notes');
  });
});

describe('CasePage', () => {
  it('changes the giant number with its buttons and links to the next project', () => {
    mockReducedMotion(true);
    mockIntersectionObserver();
    render(<CasePage slug="who-leads" />);
    expect(document.querySelector('.pf-huge')).toHaveTextContent('83%');
    fireEvent.click(screen.getByRole('button', { name: '8 obstacles' }));
    expect(document.querySelector('.pf-huge')).toHaveTextContent('44%');
    expect(screen.getByRole('link', { name: /Next/ })).toHaveAttribute('href', '/work/copy-or-keep/');
    // No pictures on the site: only the figures made of squares.
    expect(document.querySelector('img, svg')).toBeNull();
    expect(screen.getByRole('img', { name: /hundred trips/ })).toHaveClass('bk-canvas');
  });
});
