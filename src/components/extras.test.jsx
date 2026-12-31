import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CommandPalette, { openCommandPalette } from './CommandPalette';
import PageNebula from './PageNebula';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { registerSection, resetFocus, setActiveSection } from '../lib/nebulaFocus';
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
  useNebulaFocus('monet-test', { key: 'monet-bridge', shape: quietGas, monet: 'bridge', label: '[ test ] bridge' });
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
