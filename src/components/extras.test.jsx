import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CommandPalette, { openCommandPalette } from './CommandPalette';
import NotesPreview from './NotesPreview';
import MultiViewPage, { Head as MultiViewHead } from '../pages/research/multiview';
import NotesPage, { Head as NotesHead } from '../pages/notes';
import { notes } from '../data/notes';
import { mockIntersectionObserver, mockReducedMotion } from '../test/browser';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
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
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true }); // already open -> toggles closed
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: '/' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Command input' }), { target: { value: 'theme' } });
    fireEvent.click(screen.getByRole('button', { name: /theme/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.pointerDown(container.querySelector('.palette-backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('NotesPreview & NotesPage', () => {
  it('renders the interactive lab feature and all notes on the home preview', () => {
    render(<NotesPreview />);
    expect(screen.getByRole('link', { name: /MultiView IoT Ablation Explorer/ })).toHaveAttribute('href', '/research/multiview');
    notes.forEach((n) => expect(screen.getByText(n.title)).toBeInTheDocument());
  });

  it('renders the full NotesPage with Head metadata', () => {
    mockReducedMotion(true);
    mockIntersectionObserver();
    render(<NotesPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Engineering Notes' })).toBeInTheDocument();
    notes.forEach((n) => expect(screen.getByRole('heading', { level: 2, name: n.title })).toBeInTheDocument());

    const { container } = render(<NotesHead />);
    expect(container.querySelector('title')).toHaveTextContent('Engineering Notes');
  });
});

describe('MultiViewPage interactive lab', () => {
  it('toggles semantic feature views and updates the live F1-Macro readout', () => {
    mockReducedMotion(true);
    mockIntersectionObserver();
    render(<MultiViewPage />);
    expect(screen.getByText(/verified paper result/i)).toBeInTheDocument();
    expect(screen.getByText(/82\.56% F1-Macro/)).toBeInTheDocument();

    const view1 = screen.getByRole('button', { name: /View 1/ });
    expect(view1).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(view1);
    expect(view1).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/illustrative subset/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset all 4/ }));
    expect(screen.getByText(/verified paper result/i)).toBeInTheDocument();

    const { container } = render(<MultiViewHead />);
    expect(container.querySelector('title')).toHaveTextContent('MultiView IoT Lab');
  });
});
