import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import Header from './Header';
import MotionToggle from './MotionToggle';
import Expertise from './Expertise';
import Projects from './Projects';
import Footer from './Footer';
import { CLEARINGS_DIRTY_EVENT, invalidateClearings } from './PageNebula';
import { expertise } from '../data/content';
import { mockAnimationFrame, mockIntersectionObserver, mockReducedMotion } from '../test/browser';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** matchMedia that matches the queries containing `fragment` (and nothing else). */
function mockMedia(fragment) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: query.includes(fragment),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function pointerDown(node, pointerType) {
  const event = createEvent.pointerDown(node);
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(node, event);
}

describe('Header polish', () => {
  it('closes the mobile menu on a tap outside the header, not inside it', () => {
    render(<Header />);
    const toggle = screen.getByRole('button', { name: '[ menu ]' });
    fireEvent.click(toggle);
    fireEvent.pointerDown(screen.getByRole('navigation', { name: 'Primary' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.pointerDown(document.body);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('clears the current section once the page is back at the top', () => {
    const io = mockIntersectionObserver();
    const about = document.createElement('section');
    about.id = 'projects';
    document.body.appendChild(about);
    try {
      render(<Header />);
      const nav = screen.getByRole('navigation', { name: 'Primary' });
      act(() => io.trigger(true));
      expect(within(nav).getByRole('link', { name: 'projects' })).toHaveAttribute('aria-current', 'location');

      vi.stubGlobal('scrollY', 0);
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });
      expect(nav.querySelector('[aria-current]')).toBeNull();
    } finally {
      about.remove();
    }
  });
});

describe('MotionToggle state', () => {
  it('exposes the paused state through aria-pressed', () => {
    mockReducedMotion(false);
    render(<MotionToggle />);
    const toggle = screen.getByRole('button', { name: 'Pause background animation' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Expertise stage tabs', () => {
  it('renders one tab per area next to the pipeline, the first one pressed', () => {
    mockReducedMotion(false);
    const { container } = render(<Expertise />);
    const tabs = within(screen.getByRole('group', { name: 'Expertise areas' })).getAllByRole('button');
    expect(tabs).toHaveLength(expertise.length);
    expect(tabs[0]).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.stage-viewport .stage-nav .stage-pipeline')).not.toBeNull();
  });

  it('on desktop a tab scrolls the page to that point of the pinned track', () => {
    mockReducedMotion(false);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    vi.stubGlobal('innerHeight', 800);
    const { container } = render(<Expertise />);
    container.querySelector('.stage-pin').getBoundingClientRect = () => ({ top: 100, height: 2400 });
    fireEvent.click(screen.getByRole('button', { name: `[ ${expertise[expertise.length - 1].node} ]` }));
    expect(scrollTo).toHaveBeenCalledWith({ top: window.scrollY + 100 + 1600, behavior: 'smooth' });
  });

  it('on phones the steps are a swipe carousel: a tab scrolls the track and selects the area', () => {
    mockMedia('max-width: 860px');
    const { container } = render(<Expertise />);
    const track = container.querySelector('.stage-steps');
    track.scrollTo = vi.fn();
    expect(track.style.transform).toBe('');
    const last = screen.getByRole('button', { name: `[ ${expertise[expertise.length - 1].node} ]` });
    fireEvent.click(last);
    expect(track.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
    expect(last).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Projects diagram reveal', () => {
  it('scans each diagram in once its card is on screen, and shows all without the observer', () => {
    mockReducedMotion(false);
    const io = mockIntersectionObserver();
    const { container } = render(<Projects />);
    const stack = container.querySelector('.project-stack');
    expect(stack).toHaveAttribute('data-reveal');
    const cards = [...container.querySelectorAll('.project-card')];
    expect(cards.some((card) => card.hasAttribute('data-revealed'))).toBe(false);
    act(() => io.trigger(true));
    cards.forEach((card) => expect(card).toHaveAttribute('data-revealed', 'true'));
  });

  it('under reduced motion every diagram is visible at once and nothing is gated', () => {
    mockReducedMotion(true);
    mockIntersectionObserver();
    const { container } = render(<Projects />);
    expect(container.querySelector('.project-stack')).not.toHaveAttribute('data-reveal');
    container.querySelectorAll('.project-card').forEach((card) => expect(card).toHaveAttribute('data-revealed', 'true'));
  });
});

describe('Contact touch feedback', () => {
  /** Wire frames over 1.5 s after an optional pointerdown on the GitHub channel. */
  function wireFrames(pointerType) {
    mockReducedMotion(false);
    const io = mockIntersectionObserver();
    const raf = mockAnimationFrame();
    const { container, unmount } = render(<Footer />);
    io.trigger(true);
    raf.step(0);
    if (pointerType) act(() => pointerDown(screen.getByRole('link', { name: /github/ }), pointerType));
    const frames = [];
    for (let t = 100; t < 1500; t += 100) {
      raf.step(t);
      frames.push(container.querySelector('.contact-wires .ascii-flow-head').textContent);
    }
    unmount();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    return frames;
  }

  it('a touch on a channel sends a packet down its wire; a mouse press does not (hover already did)', () => {
    const idle = wireFrames(null);
    expect(wireFrames('touch')).not.toEqual(idle);
    expect(wireFrames('mouse')).toEqual(idle);
  });
});

describe('invalidateClearings', () => {
  it('tells the page nebula that content moved', () => {
    const listener = vi.fn();
    window.addEventListener(CLEARINGS_DIRTY_EVENT, listener);
    invalidateClearings();
    window.removeEventListener(CLEARINGS_DIRTY_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
