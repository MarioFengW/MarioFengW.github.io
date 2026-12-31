// Pure, deterministic mathematical engines for the 5 interactive EE5184 ML labs
// on `/research/`. Zero DOM or third-party dependencies so every equation and
// edge case is unit-tested directly with Vitest.

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMuller(rnd) {
  const u1 = Math.max(1e-7, rnd());
  const u2 = rnd();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ------------------------------------------------ 1. Ridge & Bias-Variance

/** Solve Ax = b via Gaussian elimination with partial pivoting. */
export function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const diag = M[col][col] || 1e-12;
    for (let c = col; c <= n; c++) M[col][c] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

const trueFn = (x) => Math.sin(Math.PI * x) * 0.72 + 0.18 * x;

function polyBasis(x, degree) {
  const out = new Array(degree + 1);
  let p = 1;
  for (let d = 0; d <= degree; d++) {
    out[d] = p;
    p *= x;
  }
  return out;
}

/**
 * Fit polynomial Ridge regression (X^T X + lambda * I_0) w = X^T y (intercept
 * unpenalized) on a deterministic sample and compute empirical Bias^2, Variance
 * (via repeated noisy draws), and total test MSE.
 */
export function fitRidgeLab({ degree = 5, lambda = 0.05, noise = 0.22 } = {}) {
  const rnd = mulberry32(42);
  const n = 18;
  const xs = Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1));
  const ys = xs.map((x) => trueFn(x) + boxMuller(rnd) * noise);

  const fitWeights = (targetY) => {
    const p = degree + 1;
    const X = xs.map((x) => polyBasis(x, degree));
    const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
    const Xty = new Array(p).fill(0);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < p; a++) {
        Xty[a] += X[i][a] * targetY[i];
        for (let b = 0; b < p; b++) XtX[a][b] += X[i][a] * X[i][b];
      }
    }
    for (let a = 1; a < p; a++) XtX[a][a] += Math.max(1e-8, lambda);
    return solveLinear(XtX, Xty);
  };

  const w = fitWeights(ys);
  const evalAt = (weights, x) => polyBasis(x, degree).reduce((acc, v, i) => acc + v * weights[i], 0);

  // Monte Carlo bias-variance decomposition across 24 draws at the same x grid.
  const grid = Array.from({ length: 41 }, (_, i) => -1 + (2 * i) / 40);
  const trials = 24;
  const preds = grid.map(() => []);
  for (let t = 0; t < trials; t++) {
    const drawY = xs.map((x) => trueFn(x) + boxMuller(rnd) * noise);
    const wt = fitWeights(drawY);
    grid.forEach((gx, gi) => preds[gi].push(evalAt(wt, gx)));
  }

  let bias2 = 0;
  let variance = 0;
  grid.forEach((gx, gi) => {
    const mean = preds[gi].reduce((a, b) => a + b, 0) / trials;
    const f = trueFn(gx);
    bias2 += (mean - f) * (mean - f);
    variance += preds[gi].reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / trials;
  });
  bias2 /= grid.length;
  variance /= grid.length;
  const irreducible = noise * noise;

  return {
    points: xs.map((x, i) => ({ x, y: ys[i] })),
    truth: grid.map((x) => ({ x, y: trueFn(x) })),
    curve: grid.map((x) => ({ x, y: Math.max(-1.6, Math.min(1.6, evalAt(w, x))) })),
    bias2: +bias2.toFixed(4),
    variance: +variance.toFixed(4),
    irreducible: +irreducible.toFixed(4),
    mse: +(bias2 + variance + irreducible).toFixed(4),
    weightNorm: +Math.hypot(...w.slice(1)).toFixed(2),
  };
}

// ------------------------------------------------ 2. EM for a 2D GMM

const GMM_CENTERS = [
  [-0.58, 0.36, 0.16, 0.2],
  [0.52, 0.44, 0.2, 0.14],
  [0.06, -0.5, 0.24, 0.15],
];

function gaussian2D(x, y, c) {
  const vx = Math.max(0.012, c.vx);
  const vy = Math.max(0.012, c.vy);
  const dx = x - c.mx;
  const dy = y - c.my;
  const norm = 1 / (2 * Math.PI * Math.sqrt(vx * vy));
  return norm * Math.exp(-0.5 * ((dx * dx) / vx + (dy * dy) / vy));
}

export function initGmmLab(seed = 19) {
  const rnd = mulberry32(seed);
  const points = [];
  GMM_CENTERS.forEach(([mx, my, sx, sy]) => {
    for (let i = 0; i < 16; i++) {
      points.push({
        x: Math.max(-0.92, Math.min(0.92, mx + boxMuller(rnd) * sx)),
        y: Math.max(-0.92, Math.min(0.92, my + boxMuller(rnd) * sy)),
      });
    }
  });
  // Deliberately off-centre initial means so each EM step visibly moves into place.
  const components = [
    { mx: -0.18, my: 0.08, vx: 0.18, vy: 0.18, pi: 1 / 3 },
    { mx: 0.15, my: 0.05, vx: 0.18, vy: 0.18, pi: 1 / 3 },
    { mx: 0.0, my: -0.1, vx: 0.18, vy: 0.18, pi: 1 / 3 },
  ];
  return computeGmmEstep(points, components, 0, []);
}

function computeGmmEstep(points, components, iter, history) {
  const kCount = components.length;
  let ll = 0;
  const resp = points.map((pt) => {
    const weighted = components.map((c) => c.pi * gaussian2D(pt.x, pt.y, c));
    const total = weighted.reduce((a, b) => a + b, 0) || 1e-12;
    ll += Math.log(total);
    return weighted.map((v) => v / total);
  });
  return {
    points,
    components,
    resp,
    iter,
    logLikelihood: +ll.toFixed(2),
    history: [...history, +ll.toFixed(2)],
  };
}

/** Run one full E-step + M-step of Expectation-Maximization for diagonal 2D Gaussians. */
export function stepGmmLab(state) {
  const { points, components, resp, iter, history } = state;
  const n = points.length;
  const nextComponents = components.map((_, k) => {
    let nk = 0;
    let mx = 0;
    let my = 0;
    for (let i = 0; i < n; i++) {
      const r = resp[i][k];
      nk += r;
      mx += r * points[i].x;
      my += r * points[i].y;
    }
    nk = Math.max(1e-6, nk);
    mx /= nk;
    my /= nk;
    let vx = 0;
    let vy = 0;
    for (let i = 0; i < n; i++) {
      const r = resp[i][k];
      vx += r * (points[i].x - mx) ** 2;
      vy += r * (points[i].y - my) ** 2;
    }
    return {
      mx,
      my,
      vx: Math.max(0.015, vx / nk),
      vy: Math.max(0.015, vy / nk),
      pi: nk / n,
    };
  });
  return computeGmmEstep(points, nextComponents, iter + 1, history);
}

// ------------------------------------------------ 3. BPTT Gradients (W^T)

/**
 * Compute gradient norm backpropagated T steps: ||W||^t, clipped RNN with
 * threshold tau, and LSTM additive cell-state highway (forget gate f = 0.94).
 */
export function bpttLab({ rho = 0.85, steps = 30, clipTau = 2.0, clipping = false } = {}) {
  const rnn = [];
  const lstm = [];
  let gRnn = 1;
  let gLstm = 1;
  for (let t = 0; t <= steps; t++) {
    rnn.push({ t, value: gRnn });
    lstm.push({ t, value: gLstm });
    gRnn *= rho;
    if (clipping && gRnn > clipTau) gRnn = clipTau;
    if (gRnn > 1e6) gRnn = 1e6;
    gLstm *= 0.955; // additive cell highway near 1.0
  }
  const finalRnn = rnn[rnn.length - 1].value;
  const regime =
    rho < 0.95 ? 'vanishing' : rho > 1.05 ? (clipping ? 'exploding (clipped)' : 'exploding') : 'critical';
  return {
    rnn,
    lstm,
    finalRnn,
    finalLstm: lstm[lstm.length - 1].value,
    regime,
  };
}

// ------------------------------------------------ 4. Scaled Dot-Product Self-Attention

export const ATTN_TOKENS = ['the', 'willow', 'sways', 'in', 'night', 'wind'];

// Deterministic 4D semantic Q/K vectors so attention forms meaningful links
// (e.g., "sways" -> "willow" & "wind"; "wind" -> "night" & "sways").
const Q_BASE = [
  [0.9, 0.2, -0.3, 0.1],
  [0.4, 1.3, 0.5, -0.2],
  [0.1, 1.2, 1.1, 0.8],
  [0.6, -0.1, 0.8, 0.4],
  [-0.2, 0.3, 1.2, 1.1],
  [0.1, 0.8, 1.0, 1.3],
];
const K_BASE = [
  [0.8, 0.3, -0.2, 0.1],
  [0.3, 1.4, 0.6, 0.1],
  [0.1, 0.9, 1.1, 0.7],
  [0.5, 0.1, 0.6, 0.3],
  [-0.1, 0.2, 1.1, 1.2],
  [0.1, 0.7, 0.9, 1.4],
];

/**
 * Compute A = softmax((Q K^T) / sqrt(dk) + M) where Q/K variance scales with dk
 * (matching the Week 13 proof that unscaled dot-products grow as O(sqrt(dk))).
 */
export function attentionLab({ dk = 16, scaled = true, causal = false } = {}) {
  const n = ATTN_TOKENS.length;
  // Raw dot-product standard deviation scales with sqrt(dk / 4) as embedding dim grows.
  const dimGrow = Math.sqrt(dk / 4);
  const denom = scaled ? Math.sqrt(dk) : 1;
  const weights = [];
  const entropies = [];

  for (let i = 0; i < n; i++) {
    const logits = [];
    for (let j = 0; j < n; j++) {
      if (causal && j > i) {
        logits.push(-Infinity);
        continue;
      }
      let dot = 0;
      for (let d = 0; d < 4; d++) dot += Q_BASE[i][d] * K_BASE[j][d];
      logits.push((dot * dimGrow * 2.2) / denom);
    }
    const maxL = Math.max(...logits.filter(Number.isFinite));
    const exps = logits.map((v) => (Number.isFinite(v) ? Math.exp(Math.max(-40, Math.min(40, v - maxL))) : 0));
    const sum = exps.reduce((a, b) => a + b, 0) || 1;
    const row = exps.map((v) => v / sum);
    weights.push(row);
    const h = -row.reduce((acc, p) => (p > 1e-9 ? acc + p * Math.log2(p) : acc), 0);
    entropies.push(+h.toFixed(2));
  }
  return { tokens: ATTN_TOKENS, weights, entropies };
}

// ------------------------------------------------ 5. Forward Diffusion q(z_t | x)

/** Compute alpha_bar(t) for linear beta_t or cosine schedule (t in 0..1000). */
export function alphaBarAt(t, schedule = 'cosine') {
  const frac = Math.max(0, Math.min(1, t / 1000));
  if (schedule === 'linear') {
    // Closed-form integral of linear beta(s) from 1e-4 to 0.02 over 1000 steps.
    const integral = 1000 * (0.0001 * frac + 0.5 * (0.02 - 0.0001) * frac * frac);
    return Math.exp(-integral);
  }
  const s = 0.008;
  const f = (u) => Math.cos(((u + s) / (1 + s)) * (Math.PI / 2)) ** 2;
  return Math.max(1e-5, f(frac) / f(0));
}

/** Generate 72 points on a clean 2D spiral diffused to timestep t via q(z_t | x_0). */
export function diffusionLab({ t = 250, schedule = 'cosine' } = {}) {
  const rnd = mulberry32(77);
  const ab = alphaBarAt(t, schedule);
  const sig = Math.sqrt(ab);
  const noi = Math.sqrt(Math.max(0, 1 - ab));
  const points = [];
  const count = 72;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const theta = u * Math.PI * 3.2;
    const r = 0.14 + 0.72 * u;
    const x0 = Math.cos(theta) * r;
    const y0 = Math.sin(theta) * r;
    const ex = boxMuller(rnd) * 0.42;
    const ey = boxMuller(rnd) * 0.42;
    points.push({
      x: Math.max(-1.15, Math.min(1.15, sig * x0 + noi * ex)),
      y: Math.max(-1.15, Math.min(1.15, sig * y0 + noi * ey)),
    });
  }
  const curve = Array.from({ length: 41 }, (_, i) => {
    const step = i * 25;
    const a = alphaBarAt(step, schedule);
    return { t: step, signal: Math.sqrt(a), noise: Math.sqrt(Math.max(0, 1 - a)) };
  });
  return {
    points,
    curve,
    alphaBar: +ab.toFixed(4),
    signal: +sig.toFixed(3),
    noise: +noi.toFixed(3),
    snrDb: +(10 * Math.log10(Math.max(1e-5, ab) / Math.max(1e-5, 1 - ab))).toFixed(1),
  };
}

// EE5184 course syllabus map from Mario's NTU Fall 2026 vault.
export const ML_SYLLABUS = [
  { weeks: 'W2–W3', topic: 'Bias–Variance, Ridge Shrinkage, LDA & SVM Hinge Loss', status: 'settled' },
  { weeks: 'W4', topic: 'AdaBoost (α = 2β, exponential loss) & Bootstrap / Bagging', status: 'settled' },
  { weeks: 'W5–W6', topic: 'PCA, K-means, Hierarchical Clustering, Naive Bayes, GMM (EM) & Gibbs', status: 'settled' },
  { weeks: 'W7–W10', topic: 'MLP, MLE/Cross-Entropy, Backprop, CNN, GNN & VAE (ELBO + Gaussian KL)', status: 'settled' },
  { weeks: 'W11', topic: 'GANs, Wasserstein Distance & Normalizing Flows (Change of Variables)', status: 'settled' },
  { weeks: 'W12', topic: 'RNN, BPTT, Vanishing/Exploding Gradients (W³⁰), Clipping & LSTM', status: 'settled' },
  { weeks: 'W13', topic: 'Scaled Self-Attention (Q, K, V), Causal Masking, Transformers, BERT & GPT', status: 'settled' },
  { weeks: 'W14', topic: 'Diffusion Models — Forward Kernel q(zₜ|x), ELBO & Noise Prediction', status: 'settled' },
];
