import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Node 25+ has its own Web Storage globals; without --localstorage-file they are
// undefined and hide jsdom's. Use jsdom's storage (no-op on Node 20 in CI).
for (const name of ['localStorage', 'sessionStorage']) {
  if (!globalThis[name] && globalThis.jsdom) {
    Object.defineProperty(globalThis, name, { value: globalThis.jsdom.window[name], configurable: true });
  }
}

// jsdom lacks these browser APIs; tests that need behaviour override them.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
}

// Default: everything is "in view" shortly after being observed, like a tall
// browser window. Tests that need control use mockIntersectionObserver().
window.IntersectionObserver = class {
  constructor(callback) {
    this.callback = callback;
    this.active = true;
  }
  observe(target) {
    queueMicrotask(() => {
      if (this.active) this.callback([{ target, isIntersecting: true, intersectionRatio: 1 }], this);
    });
  }
  unobserve() {}
  disconnect() {
    this.active = false;
  }
};
