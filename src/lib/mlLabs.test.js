import { describe, expect, it } from 'vitest';
import {
  alphaBarAt,
  attentionLab,
  bpttLab,
  diffusionLab,
  fitRidgeLab,
  initGmmLab,
  ML_SYLLABUS,
  stepGmmLab,
} from './mlLabs';

describe('EE5184 interactive ML labs math', () => {
  it('fitRidgeLab shows variance shrinking and bias rising as lambda increases', () => {
    const loose = fitRidgeLab({ degree: 9, lambda: 0.0001, noise: 0.25 });
    const reg = fitRidgeLab({ degree: 9, lambda: 2.0, noise: 0.25 });
    expect(loose.points).toHaveLength(18);
    expect(loose.curve).toHaveLength(41);
    expect(reg.variance).toBeLessThan(loose.variance);
    expect(reg.bias2).toBeGreaterThan(loose.bias2);
    expect(reg.weightNorm).toBeLessThan(loose.weightNorm);
    expect(reg.mse).toBeCloseTo(reg.bias2 + reg.variance + reg.irreducible, 3);
  });

  it('EM for 2D GMM monotonically increases log-likelihood', () => {
    let state = initGmmLab();
    expect(state.points).toHaveLength(48);
    expect(state.components).toHaveLength(3);
    const startLL = state.logLikelihood;
    for (let i = 0; i < 6; i++) {
      const next = stepGmmLab(state);
      expect(next.logLikelihood).toBeGreaterThanOrEqual(state.logLikelihood - 1e-6);
      state = next;
    }
    expect(state.logLikelihood).toBeGreaterThan(startLL);
    expect(state.iter).toBe(6);
  });

  it('bpttLab models vanishing, exploding, clipping, and LSTM highway', () => {
    const van = bpttLab({ rho: 0.75, steps: 30, clipping: false });
    expect(van.regime).toBe('vanishing');
    expect(van.finalRnn).toBeLessThan(0.01);
    expect(van.finalLstm).toBeGreaterThan(van.finalRnn);

    const exp = bpttLab({ rho: 1.25, steps: 30, clipping: false });
    expect(exp.regime).toBe('exploding');
    expect(exp.finalRnn).toBeGreaterThan(100);

    const clipped = bpttLab({ rho: 1.25, steps: 30, clipTau: 2.0, clipping: true });
    expect(clipped.regime).toBe('exploding (clipped)');
    expect(clipped.finalRnn).toBeLessThanOrEqual(2.0);
  });

  it('attentionLab enforces causal masks and scaling raises entropy vs unscaled saturation', () => {
    const unscaled = attentionLab({ dk: 64, scaled: false, causal: false });
    const scaled = attentionLab({ dk: 64, scaled: true, causal: false });
    expect(scaled.entropies[2]).toBeGreaterThan(unscaled.entropies[2]);

    const causal = attentionLab({ dk: 16, scaled: true, causal: true });
    // Upper triangle strictly masked to 0
    expect(causal.weights[0][1]).toBe(0);
    expect(causal.weights[2][5]).toBe(0);
    // Rows sum to 1
    causal.weights.forEach((row) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5));
  });

  it('diffusionLab decays alpha_bar smoothly from 1 to ~0 across both schedules', () => {
    expect(alphaBarAt(0, 'cosine')).toBeCloseTo(1, 4);
    expect(alphaBarAt(1000, 'cosine')).toBeLessThan(0.01);
    expect(alphaBarAt(0, 'linear')).toBeCloseTo(1, 4);
    expect(alphaBarAt(500, 'cosine')).toBeGreaterThan(alphaBarAt(500, 'linear'));

    const d0 = diffusionLab({ t: 0, schedule: 'cosine' });
    const d1000 = diffusionLab({ t: 1000, schedule: 'cosine' });
    expect(d0.points).toHaveLength(72);
    expect(d0.signal).toBeCloseTo(1, 2);
    expect(d1000.noise).toBeGreaterThan(0.99);
    expect(ML_SYLLABUS).toHaveLength(8);
  });
});
