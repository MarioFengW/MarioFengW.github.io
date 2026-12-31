// Verified research data and pure explorer helpers for `/research/`.
// Every number comes directly from Mario's papers, repositories, and resume.

export const RESEARCH_STATUS = {
  paper: { glyph: '■', label: 'miniconf paper' },
  settled: { glyph: '■', label: 'settled' },
  manuscript: { glyph: '◧', label: 'manuscript in prep' },
  nda: { glyph: '○', label: 'nda cohort' },
};

// ------------------------------------------------ Copy or Keep? (NTU PP, Paper 35)
export const PP_GPUS = [
  {
    id: 'rtx4090',
    label: 'RTX 4090 (24 GiB · sm_89)',
    compactVsMaskedH64: '1.66–3.73× faster',
    compactRange: [1.66, 3.73],
    keepIndexedH1: 0.43,
    keepIndexedH64: 0.97,
    e2eNote: 'End-to-end Qwen3-8B decode: Compact 1.03–1.18× faster than Masked over 64 steps.',
  },
  {
    id: 'rtx5070ti',
    label: 'RTX 5070 Ti (16 GiB · sm_120)',
    compactVsMaskedH64: '1.79–3.79× faster',
    compactRange: [1.79, 3.79],
    keepIndexedH1: 0.38,
    keepIndexedH64: 0.96,
    e2eNote: 'Cost controller median host decision latency: 0.47 ms (transfers across GPUs without calibration).',
  },
  {
    id: 'rtx3090',
    label: 'RTX 3090 (24 GiB · sm_86)',
    compactVsMaskedH64: '1.18–3.70× faster',
    compactRange: [1.18, 3.7],
    keepIndexedH1: null,
    keepIndexedH64: null,
    e2eNote: '2× RTX 3090 NVLink strong-scaling efficiency: 94.4% (Compact) and 98.1% (Masked).',
  },
];

export const PP_HORIZONS = [
  { id: 1, label: 'H = 1 step' },
  { id: 2, label: 'H = 2 steps' },
  { id: 8, label: 'H = 8 steps' },
  { id: 64, label: 'H = 64 steps' },
];

/**
 * Pure decision readout matching Paper 35's published regimes:
 * - Tight memory budget (0.150–0.185 GiB/layer): 20–38% of cells only fit Masked;
 *   Compact raises isolated peak 24–50%, so controller picks Masked with 0 violations.
 * - Standard budget (0.194 GiB/layer):
 *   - H <= 2: Masked beats 16-token Compact; Keep-Indexed (page size 1) wins at 0.38–0.43x of Compact.
 *   - H >= 8: Compact beats Masked across all 28 regimes; Keep-Indexed stays competitive (0.96–0.97x at H=64).
 */
export function ppDecision(gpuId, horizon, tightBudget = false) {
  const gpu = PP_GPUS.find((g) => g.id === gpuId) || PP_GPUS[0];
  if (tightBudget) {
    return {
      gpu,
      winner: 'Masked (in-place)',
      headline: 'Zero OOM violations under tight 0.150–0.185 GiB/layer cap',
      detail: 'Compact raises isolated peak memory by 24–50%. Under a tight per-layer budget, 20–38% of regimes fit only Masked, and the 0.47 ms cost controller selects Masked safely.',
      bars: [
        { name: 'Masked', score: 0.92, note: 'safe · fits budget' },
        { name: 'Compact', score: 0.35, note: '+24–50% peak · exceeds cap' },
      ],
    };
  }
  if (horizon <= 2) {
    const idxRatio = gpu.keepIndexedH1 ? `${gpu.keepIndexedH1.toFixed(2)}× of Compact` : 'no copy, token-level table';
    return {
      gpu,
      winner: gpu.keepIndexedH1 ? 'Keep-Indexed (or Masked)' : 'Masked (in-place)',
      headline: `Short horizon (H = ${horizon}): copy cost is not amortized`,
      detail: `Masked beats 16-token page Compact only for H ≤ 2 decode steps. When the backend reads token-level page tables (page size 1), Keep-Indexed runs at ${idxRatio}.`,
      bars: [
        { name: 'Keep-Indexed', score: 0.96, note: idxRatio },
        { name: 'Masked', score: 0.82, note: 'wins vs Compact for H ≤ 2' },
        { name: 'Compact', score: 0.48, note: 'copy overhead dominates' },
      ],
    };
  }
  const idxH64 = gpu.keepIndexedH64 ? `${gpu.keepIndexedH64.toFixed(2)}× of Compact` : 'token-level index';
  return {
    gpu,
    winner: horizon >= 64 && gpu.keepIndexedH64 ? 'Compact / Keep-Indexed' : 'Compact (dense pages)',
    headline: horizon >= 64 ? `Compact is ${gpu.compactVsMaskedH64} than Masked` : 'Compact wins in all 28 regimes from H = 8',
    detail: `Dense 16-token pages amortize compaction cost across decode steps (${gpu.compactVsMaskedH64} at H = 64 on ${gpu.label.split(' (')[0]}). Keep-Indexed avoids copying (${idxH64} at H = 64).`,
    bars: [
      { name: 'Compact', score: 0.95, note: horizon >= 64 ? gpu.compactVsMaskedH64 : 'wins 28/28 regimes' },
      ...(gpu.keepIndexedH64 ? [{ name: 'Keep-Indexed', score: 0.97, note: `${idxH64} · no copy` }] : []),
      { name: 'Masked', score: 0.36, note: 'scans evicted slots' },
    ],
  };
}

// ------------------------------------------------ Who Leads? (NTU RPL, 107,520 trips)
export const ARENA_AGENTS = [
  { id: 'A', label: 'A (role-adaptive)' },
  { id: 'B', label: 'B (varied + 5s mem)' },
  { id: 'C', label: 'C (ctrl: passive only)' },
  { id: 'D', label: 'D (ctrl: self-play)' },
];

// Exact arena success rates (%) from MarioFengW/who-leads README (mean ± s.d., 64 fresh scenes/task).
export const ARENA_MATRICES = {
  1: [
    ['85 ± 5', '83 ± 4', '63 ± 3', '83 ± 3'],
    ['83 ± 1', '86 ± 2', '58 ± 6', '61 ± 21'],
    ['63 ± 3', '58 ± 8', '0 ± 0', '60 ± 4'],
    ['83 ± 5', '61 ± 6', '60 ± 6', '81 ± 4'],
  ],
  4: [
    ['75 ± 3', '66 ± 6', '55 ± 2', '66 ± 3'],
    ['66 ± 2', '62 ± 1', '50 ± 6', '43 ± 10'],
    ['55 ± 3', '50 ± 7', '0 ± 0', '50 ± 1'],
    ['66 ± 3', '43 ± 2', '50 ± 4', '54 ± 3'],
  ],
  8: [
    ['61 ± 3', '44 ± 2', '41 ± 4', '41 ± 4'],
    ['44 ± 3', '27 ± 1', '35 ± 4', '18 ± 5'],
    ['41 ± 1', '35 ± 2', '0 ± 0', '38 ± 1'],
    ['41 ± 4', '18 ± 1', '38 ± 6', '24 ± 2'],
  ],
};

// Mario's exact bimanual imitation-learning handover experiment (900 trials per cell).
export const HANDOVER_RESULTS = {
  single: {
    label: 'Trained with one kind of giver',
    waiting: 7,
    approaching: 31,
    takeaway: 'Overfits to one partner timing; stalls or fails when facing a stubborn giver.',
  },
  varied: {
    label: 'Trained with varied givers',
    waiting: 95,
    approaching: 91,
    takeaway: 'Varied-timing demonstrations jump cooperative handover from 7% -> 95% (waiting) and 31% -> 91% (approaching) across 900 trials each.',
  },
};

/** Fixed-width ASCII bar (0..1) for crisp terminal-style inline readouts. */
export function asciiMeter(ratio, width = 18) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  return `[${'#'.repeat(filled)}${'.'.repeat(width - filled)}]`;
}
