// Single source of truth for JS-driven motion timing (CSS mirrors these with
// --ease and literal durations). No animation library: every effect is CSS,
// WAAPI, a View Transition, or a small requestAnimationFrame loop.

// Frame rates for the CPU ASCII field pass:
// - WebGL2 pointer lantern updates independently at full display refresh (60/120 Hz).
// - CPU swirl boosts to `pointerActive` while the mouse moves, then coasts to `field`.
export const frameRates = {
  hero: 24,
  weather: 20,
  field: 14,
  mobileField: 12,
  morph: 24,
  pointerActive: 24, // the lantern itself still follows the cursor at the display rate
  sky: 6, // the hero's sky drifts under half a cell per second
};

// Exponential damping rates (s^-1) used with `1 - Math.exp(-lambda * dt)`
// so pointer feel is identical across 60 Hz, 120 Hz, and 144 Hz screens.
export const POINTER_DAMPING = {
  gpu: 28,      // ~82ms to 90% — crisp lantern glued to the cursor
  swirl: 18,    // ~128ms to 90% — organic fluid inertia in the gas swirl
  fadeIn: 24,   // quick light-up on hover
  fadeOut: 10,  // gentle lantern fade on pointerleave / blur
};

export const motionTokens = {
  duration: {
    fast: 0.18, // feedback
    normal: 0.3, // boot dissolve
    wipeCover: 0.08, // page-wipe cover
    wipeReveal: 0.12, // page-wipe reveal
    morph: 0.6, // nebula shape morph (snappier than 0.9s)
  },
};

/** Cubic ease-out for hand-rolled tweens: fast start, gentle settle. */
export function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}
