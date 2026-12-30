import React from 'react';
import { render, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Hero from './Hero';
import { resetFocus } from '../lib/nebulaFocus';
import { mockCanvasContexts } from '../test/canvas';

describe('WillowField', () => {
  beforeEach(() => {
    resetFocus();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 1200, bottom: 750, width: 1200, height: 750, x: 0, y: 0,
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('is decorative and never takes the pointer or focus', () => {
    mockCanvasContexts();
    const { container } = render(<Hero />);
    const field = container.querySelector('.willow-field');
    expect(field).toHaveAttribute('aria-hidden', 'true');
    expect(field.querySelector('a, button, [tabindex]')).toBeNull();
  });

  it('unmounts cleanly, also without any canvas support', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { unmount } = render(<Hero />);
    expect(() => act(() => unmount())).not.toThrow();
  });
});
