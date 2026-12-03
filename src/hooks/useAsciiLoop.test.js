import { describe, expect, it } from 'vitest';
import { dampAlpha, stepPointer } from './useAsciiLoop';
import { POINTER_DAMPING } from '../lib/motion-tokens';

describe('dt-normalized pointer damping', () => {
  it('converges identically across 24 Hz, 60 Hz, and 120 Hz frame rates', () => {
    const simulate = (fps, durationSec) => {
      const steps = Math.round(fps * durationSec);
      const dt = 1 / fps;
      let p = { x: 0, y: 0, strength: 1 };
      const target = { x: 100, y: 50 };
      for (let i = 0; i < steps; i++) {
        p = stepPointer(p, target, dt, { posLambda: POINTER_DAMPING.gpu });
      }
      return p;
    };

    // 1/12 s (~83.3 ms) divides evenly into 24 Hz (2), 60 Hz (5), and 120 Hz (10) frames
    const at24 = simulate(24, 1 / 12);
    const at60 = simulate(60, 1 / 12);
    const at120 = simulate(120, 1 / 12);

    // Frame-rate invariance: 83.3 ms reaches ~90.3% regardless of refresh rate
    expect(at60.x).toBeGreaterThan(90);
    expect(Math.abs(at60.x - at120.x)).toBeLessThan(1e-6);
    expect(Math.abs(at24.x - at60.x)).toBeLessThan(1e-6);
    expect(Math.abs(at60.y - at120.y)).toBeLessThan(1e-6);
  });

  it('fades pointer strength smoothly to null after pointerleave (target = null)', () => {
    let p = { x: 50, y: 20, strength: 1 };
    const dt = 1 / 60;
    for (let i = 0; i < 6; i++) {
      p = stepPointer(p, null, dt);
    }
    // After 100ms, still smoothly fading out (not abruptly snapped off)
    expect(p).not.toBeNull();
    expect(p.strength).toBeLessThan(0.5);
    expect(p.strength).toBeGreaterThan(0.1);

    // Within 600ms total, settles cleanly to null
    for (let i = 0; i < 36; i++) {
      p = stepPointer(p, null, dt);
    }
    expect(p).toBeNull();
  });

  it('clamps extreme dt spikes to keep motion stable after background tab resume', () => {
    const a = dampAlpha(POINTER_DAMPING.gpu, 5.0);
    const b = dampAlpha(POINTER_DAMPING.gpu, 0.1);
    expect(a).toBeCloseTo(b, 8);
    expect(dampAlpha(POINTER_DAMPING.gpu, 0)).toBe(0);
  });
});
