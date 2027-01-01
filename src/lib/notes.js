// The notes: one idea each, drawn with the squares of blocks.js. A note has `controls`
// (each a list of values), `at(state, t, W, H)` for its figure and `read(state)` for the
// numbers under it. Every number is computed here or in mlLabs.js. Pure functions only.
import { ATTN_TOKENS, attentionLab, bpttLab, createNoise, diffusionLab, fitRidgeLab, initGmmLab, stepGmmLab } from './mlLabs';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
/** Remembers the last few results: figures ask for the same one in every frame. */
const memo = (f, limit = 40) => {
  const kept = new Map();
  return (...args) => {
    const key = args.join('|');
    if (!kept.has(key)) {
      if (kept.size >= limit) kept.delete(kept.keys().next().value);
      kept.set(key, f(...args));
    }
    return kept.get(key);
  };
};
const HIDDEN = [0, 0, 0, 'faint', 0];
/** Side of a small square, in the same proportion on a wide screen and on a phone. */
const unit = (W) => (W > 120 ? 2.1 : 1.5);
/** Maps 0..1 to the drawing, with room for labels below. */
const frame = (W, H, { left = 0.05, right = 0.95, top = 0.06, bottom = 0.88 } = {}) => [
  (x) => W * (left + (right - left) * x),
  (y) => H * (bottom - (bottom - top) * y),
];
const pct = (v) => `${Math.round(v * 100)}%`;

// ------------------------------------------------------- gradient descent
const START = -0.92;
const DESCENT = 14;
/** The loss is x² / 2, so each step multiplies the place by (1 - rate). */
export const descent = (rate) => range(DESCENT + 1, (i) => START * (1 - rate) ** i);

const gradient = {
  id: 'gradient-descent', title: 'Gradient descent', group: 0,
  text: 'To learn is to walk downhill. At each step the model moves against the slope of its error, <code>x ← x − η·slope</code>, and the learning rate <code>η</code> sets how long that step is.',
  hint: 'Too short and it never gets there. Too long and it jumps from side to side, until it leaves the valley.',
  label: 'A valley made of squares and the steps of a model that goes down it.',
  controls: [{ key: 'rate', label: 'learning rate η', values: [0.05, 0.2, 0.5, 1, 1.5, 1.9, 2.1], start: 1, rest: 1.5, auto: true, format: (v) => v.toFixed(2) }],
  live: true,
  at({ rate }, t, W, H) {
    const [X, Y] = frame(W, H);
    const u = unit(W);
    const place = (x) => [X((x + 1) / 2), Y(0.92 * x * x + 0.04)];
    const path = descent(rate);
    const now = Math.min(DESCENT, Math.floor(t * 3.2) % (DESCENT + 6));
    return {
      blocks: [
        ...range(45, (i) => [...place(-1 + i / 22), u * 0.8, 'faint', 1]),
        ...path.map((x, i) => (Math.abs(x) > 1 || i > now ? [...place(clamp(x, -1, 1)), 0, 'amber', 0] : [...place(x), i === now ? u * 2.6 : u * 1.2, i === now ? 'cream' : 'amber', i === now ? 1 : 0.8])),
      ],
      labels: [],
    };
  },
  read: ({ rate }) => {
    const end = descent(rate)[DESCENT];
    return [['error left after 14 steps', rate > 2 ? 'more than at the start' : pct((end / START) ** 2)], ['each step multiplies the distance by', Math.abs(1 - rate).toFixed(2)]];
  },
};

// ------------------------------------------------------- bias and variance
const ridgeOf = memo((degree, lambda) => fitRidgeLab({ degree, lambda, noise: 0.24 }));
const ridge = {
  id: 'ridge', title: 'Bias and variance', group: 0,
  text: 'A model can miss because it is too stiff (bias) or because it follows the noise (variance). Ridge regression accepts a little more of the first to have less of the second: it adds <code>λ‖w‖²</code> to the error.',
  hint: 'Use degree 9 and raise λ: the curve calms down. Raise it too much and it goes flat.',
  label: 'Noisy points, the true curve and the curve that the model fits.',
  controls: [
    { key: 'lambda', label: 'penalty λ', values: [0.0001, 0.001, 0.01, 0.03, 0.1, 0.3, 1, 3, 10], start: 0, rest: 0.03, auto: true, format: (v) => String(v) },
    { key: 'degree', label: 'degree', values: [1, 3, 9], start: 2, buttons: true, format: (v) => `degree ${v}` },
  ],
  at({ degree, lambda }, t, W, H) {
    const [X, Y] = frame(W, H);
    const u = unit(W);
    const data = ridgeOf(degree, lambda);
    const put = (p) => [X((p.x + 1) / 2), Y(clamp(0.5 + p.y / 3.2))];
    return {
      blocks: [
        ...data.truth.map((p) => [...put(p), u * 0.8, 'faint', 1]),
        ...data.curve.map((p) => [...put(p), u * 1.2, 'blue', 1]),
        ...data.points.map((p) => [...put(p), u * 1.7, 'cream', 1]),
      ],
      labels: [],
    };
  },
  read: ({ degree, lambda }) => {
    const d = ridgeOf(degree, lambda);
    return [['bias²', d.bias2.toFixed(3)], ['variance', d.variance.toFixed(3)], ['error on new data', d.mse.toFixed(3)]];
  },
};

// ------------------------------------------------- two classes on a square
const hill = (x) => 0.5 + 0.3 * Math.sin(x * 7 + 0.4);
/** Points of two classes split by a curve, with some of them on the wrong side. */
const twoClasses = (n, seed) => {
  const rnd = createNoise(seed);
  return range(n, () => {
    const x = 0.03 + 0.94 * rnd();
    const y = 0.03 + 0.94 * rnd();
    const above = y > hill(x);
    return { x, y, c: rnd() < 0.13 ? Number(!above) : Number(above) };
  });
};
const SEEN = twoClasses(84, 21);
const NEW = twoClasses(600, 5);
const COLS = 22;
const ROWS = 13;
const missed = (points, guess) => points.filter((p) => guess(p.x, p.y) !== p.c).length / points.length;

function drawMap(guess, W, H) {
  const [X, Y] = frame(W, H, { left: 0.04, right: 0.96, top: 0.05, bottom: 0.95 });
  const u = unit(W);
  return {
    blocks: [
      ...range(COLS * ROWS, (i) => {
        const x = ((i % COLS) + 0.5) / COLS;
        const y = (Math.floor(i / COLS) + 0.5) / ROWS;
        return [X(x), Y(y), Math.min((W * 0.92) / COLS, (H * 0.9) / ROWS) * 0.86, guess(x, y) ? 'blue' : 'amber', 0.3];
      }),
      ...SEEN.map((p) => [X(p.x), Y(p.y), u * 1.35, p.c ? 'blue' : 'amber', 1]),
    ],
    labels: [],
  };
}

export const neighbours = memo((k) => memo((x, y) => {
  const near = SEEN.map((p) => [(p.x - x) ** 2 + (p.y - y) ** 2, p.c]).sort((a, b) => a[0] - b[0]).slice(0, k);
  return Number(near.reduce((sum, [, c]) => sum + c, 0) * 2 > k);
}, 2000));
const errorsOf = memo((kind, v) => {
  const guess = kind === 'near' ? neighbours(v) : treeOf(v).guess;
  return [missed(SEEN, guess), missed(NEW, guess)];
});
const nearest = {
  id: 'neighbours', title: 'Nearest neighbours', group: 0,
  text: 'The simplest way to decide: look at the <code>k</code> known points that are closest and let them vote. Nothing is trained. The background shows what a new point would be called in each place.',
  hint: 'With one neighbour, every odd point makes its own island. With many, the border loses its shape.',
  label: 'Points of two classes and, behind them, the class that each place would get.',
  controls: [{ key: 'k', label: 'neighbours k', values: [1, 3, 7, 15, 31, 51], start: 0, rest: 7, auto: true, format: String }],
  at: ({ k }, t, W, H) => drawMap(neighbours(k), W, H),
  read: ({ k }) => { const [a, b] = errorsOf('near', k); return [['misses on known points', pct(a)], ['misses on new points', pct(b)]]; },
};

// ---------------------------------------------------------- decision trees
const gini = (points) => { const p = points.reduce((s, q) => s + q.c, 0) / (points.length || 1); return 2 * p * (1 - p); };
/** Grow a tree by the best split at each node, as CART does. */
export function growTree(points, depth) {
  const ones = points.reduce((s, p) => s + p.c, 0);
  const leaf = { c: Number(ones * 2 > points.length) };
  if (!depth || !ones || ones === points.length) return leaf;
  let best = null;
  ['x', 'y'].forEach((axis) => {
    const sorted = [...points].sort((a, b) => a[axis] - b[axis]);
    for (let i = 1; i < sorted.length; i++) {
      const score = i * gini(sorted.slice(0, i)) + (sorted.length - i) * gini(sorted.slice(i));
      if (!best || score < best.score - 1e-9) best = { score, axis, cut: (sorted[i - 1][axis] + sorted[i][axis]) / 2 };
    }
  });
  const { axis, cut } = best;
  const low = points.filter((p) => p[axis] <= cut);
  const high = points.filter((p) => p[axis] > cut);
  if (!low.length || !high.length) return leaf;
  return { axis, cut, low: growTree(low, depth - 1), high: growTree(high, depth - 1) };
}
const leaves = (node) => (node.axis ? leaves(node.low) + leaves(node.high) : 1);
const treeOf = memo((depth) => {
  const root = growTree(SEEN, depth);
  const guess = (x, y) => { let n = root; while (n.axis) n = (n.axis === 'x' ? x : y) <= n.cut ? n.low : n.high; return n.c; };
  return { guess, leaves: leaves(root) };
});
const tree = {
  id: 'trees', title: 'Decision trees', group: 0,
  text: 'A tree asks one yes or no question at a time, such as “is it to the left of here?”. Each question cuts the plane in two, and it picks the cut that separates the colours best.',
  hint: 'Add questions in a row and watch the boxes get smaller. In the end some boxes guard a single point.',
  label: 'The same points, cut into boxes by a decision tree.',
  controls: [{ key: 'depth', label: 'questions in a row', values: [1, 2, 3, 4, 6, 9], start: 0, rest: 3, auto: true, format: String }],
  at: ({ depth }, t, W, H) => drawMap(treeOf(depth).guess, W, H),
  read: ({ depth }) => { const [a, b] = errorsOf('tree', depth); return [['boxes', String(treeOf(depth).leaves)], ['misses on known points', pct(a)], ['misses on new points', pct(b)]]; },
};

// --------------------------------------------------------------- mixtures
const EM = range(10).reduce((out) => [...out, stepGmmLab(out[out.length - 1])], [initGmmLab()]);
const THREE = ['blue', 'cream', 'green'];
const mixtures = {
  id: 'gmm-em', title: 'Mixtures', group: 1,
  text: 'The points come from three groups, but nobody says which. Expectation and maximisation takes turns: first it guesses how much each group owns each point, then it moves and reshapes the groups to fit that guess.',
  hint: 'Each round can only make the data more likely under the model, never less.',
  label: 'Points and three groups that move to fit them.',
  controls: [{ key: 'round', label: 'rounds', values: range(EM.length), start: 0, auto: true, format: String }],
  at({ round }, t, W, H) {
    const [X, Y] = frame(W, H, { bottom: 0.95 });
    const u = unit(W);
    const s = EM[round];
    const put = (x, y) => [X(clamp(0.5 + x / 2.3)), Y(clamp(0.5 + y / 2.3))];
    return {
      blocks: [
        ...s.points.map((p, i) => [...put(p.x, p.y), u * 1.5, THREE[s.resp[i].indexOf(Math.max(...s.resp[i]))], 1]),
        ...s.components.flatMap((c, k) => range(26, (i) => {
          const a = (i / 26) * Math.PI * 2;
          return [...put(c.mx + Math.cos(a) * Math.sqrt(c.vx) * 1.9, c.my + Math.sin(a) * Math.sqrt(c.vy) * 1.9), u * 0.7, THREE[k], 0.75];
        })),
        ...s.components.map((c, k) => [...put(c.mx, c.my), u * 2.8, THREE[k], 1]),
      ],
      labels: [],
    };
  },
  read: ({ round }) => [['log-likelihood', EM[round].logLikelihood.toFixed(2)], ['size of each group', EM[round].components.map((c) => pct(c.pi)).join(', ')]],
};

// --------------------------------------------------- principal components
const CLOUD = (() => {
  const rnd = createNoise(23);
  const bell = () => rnd() + rnd() + rnd() - 1.5;
  const raw = range(64, () => { const a = bell() * 0.62; const b = bell() * 0.17; const c = Math.PI * 0.17; return [a * Math.cos(c) - b * Math.sin(c), a * Math.sin(c) + b * Math.cos(c)]; });
  const mean = [0, 1].map((j) => raw.reduce((s, p) => s + p[j], 0) / raw.length);
  return raw.map((p) => [p[0] - mean[0], p[1] - mean[1]]);
})();
const TOTAL = CLOUD.reduce((s, [x, y]) => s + x * x + y * y, 0);
/** Share of the spread that is left after flattening the cloud on a line at `angle` degrees. */
export const spreadKept = (angle) => {
  const a = (angle * Math.PI) / 180;
  return CLOUD.reduce((s, [x, y]) => s + (x * Math.cos(a) + y * Math.sin(a)) ** 2, 0) / TOTAL;
};
const pca = {
  id: 'components', title: 'Principal components', group: 1,
  text: 'To describe many measures with one, flatten the points on a line. Most lines mix everything up. The first principal component is the line that keeps the points as spread out as possible.',
  hint: 'Turn the line and look for the angle that keeps the most.',
  label: 'A cloud of points and their shadow on a line that turns.',
  controls: [{ key: 'angle', label: 'angle', values: range(12, (i) => i * 15 - 135), start: 0, auto: true, format: (v) => `${v}°` }],
  at({ angle }, t, W, H) {
    const u = unit(W);
    const a = (angle * Math.PI) / 180;
    const size = Math.min(W * 0.5, H * 0.72);
    const put = (x, y) => [W / 2 + x * size, H / 2 - y * size];
    return {
      blocks: [
        ...range(33, (i) => { const r = ((i - 16) / 16) * 0.64; return [...put(r * Math.cos(a), r * Math.sin(a)), u * 0.6, 'faint', 1]; }),
        ...CLOUD.map(([x, y]) => [...put(x, y), u * 1.3, 'faint', 1]),
        ...CLOUD.map(([x, y]) => { const r = x * Math.cos(a) + y * Math.sin(a); return [...put(r * Math.cos(a), r * Math.sin(a)), u * 1.5, 'blue', 0.85]; }),
      ],
      labels: [],
    };
  },
  read: ({ angle }) => [['spread kept with one number', pct(spreadKept(angle))]],
};

// ------------------------------------------------------------ convolution
const PICTURE = ['............', '.....##.....', '....####....', '...######...', '..########..', '.##########.', '.....##.....', '.....##.....', '.....##.....', '.....##.....', '...######...', '............'].map((r) => [...r].map((c) => Number(c === '#')));
const FILTERS = {
  outline: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]],
  'sides': [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
  'tops and bottoms': [[-1, -2, -1], [0, 0, 0], [1, 2, 1]],
  blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
};
export const convolve = memo((name) => range(100, (i) => {
  const r = Math.floor(i / 10);
  const c = i % 10;
  let sum = 0;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) sum += FILTERS[name][y][x] * PICTURE[r + y][c + x];
  return sum;
}));
const convolution = {
  id: 'convolution', title: 'Convolution', group: 1,
  text: 'A small window slides over the picture and asks the same question everywhere. Its nine numbers decide the question, and the answers form a new picture. A network that sees learns those numbers by itself.',
  hint: 'Change the window and see what it looks for. The same few numbers serve the whole picture.',
  label: 'A picture of squares on the left, a window that slides over it, and the result on the right.',
  controls: [{ key: 'filter', label: 'window', values: Object.keys(FILTERS), start: 0, auto: true, buttons: true, format: String }],
  live: true,
  at({ filter }, t, W, H) {
    const pitch = Math.min(W / 27, H / 14);
    const out = convolve(filter);
    const top = Math.max(...out.map(Math.abs));
    const now = Math.floor(t * 14) % 100;
    const wr = Math.floor(now / 10);
    const wc = now % 10;
    const left = (r, c) => [W / 2 + (c - 12.5) * pitch, H / 2 + (r - 5.5) * pitch];
    const right = (r, c) => [W / 2 + (c + 2.5) * pitch, H / 2 + (r - 4.5) * pitch];
    return {
      blocks: [
        ...range(144, (i) => {
          const r = Math.floor(i / 12);
          const c = i % 12;
          const inside = r >= wr && r < wr + 3 && c >= wc && c < wc + 3;
          return [...left(r, c), pitch * (PICTURE[r][c] ? 0.84 : inside ? 0.6 : 0.24), inside ? 'cream' : PICTURE[r][c] ? 'green' : 'faint', 1];
        }),
        ...out.map((v, i) => [...right(Math.floor(i / 10), i % 10), v ? pitch * (0.26 + 0.62 * (Math.abs(v) / top)) : pitch * 0.18, i === now ? 'cream' : v > 0 ? 'blue' : v < 0 ? 'amber' : 'faint', 1]),
      ],
      labels: [],
    };
  },
  read: () => [['numbers to learn', '9'], ['if each place had its own', `${100 * 9}`]],
};

// -------------------------------------------------------------- diffusion
const diffusionOf = memo((t, schedule) => diffusionLab({ t, schedule }));
const diffusion = {
  id: 'diffusion', title: 'Diffusion', group: 1,
  text: 'Take a drawing and add noise little by little until nothing is left. A model learns to undo one of those steps, and repeating it turns pure noise into a new drawing: <code>zₜ = √ᾱₜ·x + √(1−ᾱₜ)·ε</code>.',
  hint: 'Move the time and compare the two ways of adding noise. The linear one destroys the drawing much earlier.',
  label: 'A spiral of squares that dissolves into noise, and a bar with how much of it is left.',
  controls: [
    { key: 'time', label: 'time t', values: range(11, (i) => i * 100), start: 0, rest: 300, auto: true, format: String },
    { key: 'schedule', label: 'noise', values: ['cosine', 'linear'], start: 0, buttons: true, format: String },
  ],
  at({ time, schedule }, t, W, H) {
    const u = unit(W);
    const d = diffusionOf(time, schedule);
    const size = Math.min(W * 0.46, H * 0.4);
    return {
      blocks: [
        ...d.points.map((p, i) => [W / 2 + p.x * size, H * 0.44 - p.y * size * 0.95, u * 1.5, i % 2 ? 'blue' : 'green', 1]),
        ...range(20, (i) => [W / 2 + (i - 9.5) * u * 1.8, H * 0.95, u * 1.2, i < Math.round(d.signal * 20) ? 'cream' : 'faint', 1]),
      ],
      labels: [],
    };
  },
  read: ({ time, schedule }) => { const d = diffusionOf(time, schedule); return [['weight of the drawing', d.signal.toFixed(2)], ['weight of the noise', d.noise.toFixed(2)]]; },
};

// ---------------------------------------------------------- long memories
const STEPS = 30;
const signalOf = memo((rho, clip) => bpttLab({ rho, steps: STEPS, clipTau: 2, clipping: clip === 'on' }));
const short = (v) => (v >= 1000 || v < 0.001 ? v.toExponential(0).replace('e+', ' × 10^').replace('e-', ' × 10^-') : v.toFixed(v < 0.1 ? 3 : 2));
const memories = {
  id: 'bptt', title: 'Long memories', group: 2,
  text: 'A recurrent network learns from the past by passing a signal back through time, and each step multiplies it by about the same factor <code>ρ</code>. After 30 steps it has vanished or exploded.',
  hint: 'Cross 1 in either direction. Clipping stops the explosion, and a gated cell, drawn here with a fixed factor of 0.955, keeps more of the signal.',
  label: 'Size of the signal at each step back in time, on a logarithmic scale.',
  controls: [
    { key: 'rho', label: 'factor ρ', values: [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3], start: 1, rest: 0.9, auto: true, format: (v) => v.toFixed(1) },
    { key: 'clip', label: 'clipping', values: ['off', 'on'], start: 0, buttons: true, format: (v) => `clipping ${v}` },
  ],
  at({ rho, clip }, t, W, H) {
    const [X, Y] = frame(W, H, { left: 0.05, right: 0.95, top: 0.06, bottom: 0.94 });
    const u = unit(W);
    const d = signalOf(rho, clip);
    const y = (v) => Y(0.5 + clamp(Math.log10(Math.max(1e-9, v)) / 4, -1, 1) / 2);
    return {
      blocks: [
        ...range(31, (i) => [X(i / 30), y(1), u * 0.6, 'faint', 1]),
        ...d.lstm.map((p) => [X(p.t / 30), y(p.value), u * 1, 'green', 0.9]),
        ...d.rnn.map((p) => [X(p.t / 30), y(p.value), u * 1.7, 'amber', 1]),
      ],
      labels: [],
    };
  },
  read: ({ rho, clip }) => { const d = signalOf(rho, clip); return [['plain network', short(d.finalRnn)], ['gated cell', short(d.finalLstm)]]; },
};

// -------------------------------------------------------------- attention
const attentionOf = memo((dk, scaled, view) => attentionLab({ dk, scaled: scaled === 'on', causal: view === 'only the past' }));
const attention = {
  id: 'attention', title: 'Attention', group: 2,
  text: 'Each word asks how much every other word matters to it, and the answers of a row add up to one: <code>softmax(QKᵀ / √dₖ)</code>. Each row is the word that asks, and bigger squares get more of its attention.',
  hint: 'Turn the scaling off with 64 numbers per word and one square takes it all. The vectors are written by hand, so it is an illustration and not a trained model.',
  label: 'A table of squares: how much each word of a sentence looks at the others.',
  controls: [
    { key: 'dk', label: 'numbers per word', values: [4, 16, 64], start: 2, buttons: true, format: (v) => `${v} numbers` },
    { key: 'scaled', label: 'scaling', values: ['on', 'off'], start: 0, auto: true, buttons: true, format: (v) => `scaling ${v}` },
    { key: 'view', label: 'view', values: ['whole sentence', 'only the past'], start: 0, buttons: true, format: String },
  ],
  at({ dk, scaled, view }, t, W, H) {
    const { weights } = attentionOf(dk, scaled, view);
    const pitch = Math.min(W / 8.4, H / 7);
    const x0 = W / 2 - pitch * 2;
    const y0 = H / 2 - pitch * 2.1;
    return {
      blocks: weights.flatMap((row, r) => row.map((w, c) => {
        const hidden = view === 'only the past' && c > r;
        return [x0 + c * pitch, y0 + r * pitch, hidden ? pitch * 0.1 : pitch * (0.14 + 0.78 * Math.sqrt(w)), hidden ? 'faint' : r === c ? 'blue' : 'cream', 1];
      })),
      labels: [
        ...ATTN_TOKENS.map((w, r) => [x0 - pitch * 0.75, y0 + r * pitch, w, 'right']),
        ...(W > 120 ? ATTN_TOKENS.map((w, c) => [x0 + c * pitch, y0 - pitch * 0.72, w, 'center']) : []),
      ],
    };
  },
  read: ({ dk, scaled, view }) => {
    const { weights } = attentionOf(dk, scaled, view);
    return [['where “sways” looks most', ATTN_TOKENS[weights[2].indexOf(Math.max(...weights[2]))]], ['with a weight of', pct(Math.max(...weights[2]))]];
  },
};

// ------------------------------------------------------------- fewer bits
const WAVE = range(49, (i) => 0.5 + 0.3 * Math.sin(i * 0.21) + 0.17 * Math.sin(i * 0.47 + 1));
/** Round a number of 0..1 to the nearest of the 2^bits levels. */
export const roundTo = (v, bits) => Math.round(v * (2 ** bits - 1)) / (2 ** bits - 1);
const bits = {
  id: 'bits', title: 'Fewer bits', group: 2,
  text: 'A model is a long list of numbers, and each one takes space. Writing them with fewer bits means rounding them to a few levels. The model gets smaller and faster to read, and a little less exact.',
  hint: 'Each bit that you add doubles the levels and halves the error, more or less.',
  label: 'A smooth curve and the same curve rounded to a few levels.',
  controls: [{ key: 'bits', label: 'bits per number', values: [1, 2, 3, 4, 5, 6, 8], start: 0, rest: 3, auto: true, format: String }],
  at({ bits: b }, t, W, H) {
    const [X, Y] = frame(W, H, { bottom: 0.94 });
    const u = unit(W);
    return {
      blocks: [
        ...WAVE.map((v, i) => [X(i / 48), Y(v), u * 0.7, 'faint', 1]),
        ...WAVE.map((v, i) => [X(i / 48), Y(roundTo(v, b)), u * 1.45, 'amber', 1]),
      ],
      labels: [],
    };
  },
  read: ({ bits: b }) => [['levels', String(2 ** b)], ['mean error', (WAVE.reduce((s, v) => s + Math.abs(v - roundTo(v, b)), 0) / WAVE.length).toFixed(3)], ['a billion numbers take', `${(b / 8).toFixed(b % 8 ? 2 : 0)} GB`]],
};

// ------------------------------------------------------------- break-even
/** Steps until a cost C paid once is repaid by paying 1 instead of b per step. */
export const breakEven = (C, b) => C / (b - 1);
const even = {
  id: 'break-even', title: 'When a copy pays for itself', group: 2,
  text: 'Copying costs <code>C</code> once and makes every later step cost <code>1</code> instead of <code>b</code>. It has paid for itself after <code>n = C / (b − 1)</code> steps.',
  hint: 'The same question decides when to tidy the memory of a language model.',
  link: ['See Copy or Keep?', '/work/copy-or-keep/'],
  label: 'Total cost of keeping and of copying, step by step, with the place where they cross.',
  controls: [
    { key: 'C', label: 'cost of the copy C', values: [0, 4, 8, 12, 16, 20, 24, 30], start: 3, rest: 16, auto: true, format: String },
    { key: 'b', label: 'cost of a step without it b', values: [1.5, 2, 3, 4, 6], start: 2, format: String },
  ],
  at({ C, b }, t, W, H) {
    const [X, Y] = frame(W, H, { top: 0.06, bottom: 0.84 });
    const u = unit(W);
    const top = 48;
    const n = breakEven(C, b);
    const line = (cost, colour) => range(33, (i) => { const c = cost(i / 2); return [X(i / 32), Y(clamp(c / top)), c > top ? 0 : u * 1.25, colour, c > top ? 0 : 1]; });
    const cross = n <= 16 && b * n <= top;
    return {
      blocks: [
        ...line((i) => b * i, 'amber'),
        ...line((i) => C + i, 'blue'),
        cross ? [X(n / 16), Y((b * n) / top), u * 3.2, 'cream', 1] : HIDDEN,
      ],
      labels: [[X(1), Y(-0.1), 'steps', 'right']],
    };
  },
  read: ({ C, b }) => [['the copy pays off after', `${breakEven(C, b).toFixed(1)} steps`], ['amber line', 'keep'], ['blue line', 'copy']],
};

// -------------------------------------------------------------- threshold
const SCORES = (() => {
  const rnd = createNoise(31);
  const bell = (m, s) => clamp(m + s * (rnd() + rnd() + rnd() - 1.5) * 1.6, 0.01, 0.99);
  return [...range(80, () => [bell(0.34, 0.17), 0]), ...range(20, () => [bell(0.68, 0.17), 1])];
})();
export const judge = memo((cut) => {
  const count = (c, hit) => SCORES.filter(([s, k]) => k === c && (s >= cut) === hit).length;
  return { caught: count(1, true), lost: count(1, false), alarms: count(0, true) };
});
const BINS = 25;
const STACK = (() => { const high = Array(BINS).fill(0); return SCORES.map(([s]) => { const b = Math.min(BINS - 1, Math.floor(s * BINS)); return [b, high[b]++]; }); })();
const TALLEST = Math.max(...STACK.map(([, h]) => h)) + 1;
const threshold = {
  id: 'threshold', title: 'Where to draw the line', group: 3,
  text: 'A detector gives each case a score, and someone has to choose from which score to raise the alarm. Here 20 of the 100 cases are attacks. A low line catches them all and cries wolf. A high one is quiet and lets some through.',
  hint: 'Move the line. Olive squares are attacks caught, amber ones are attacks missed, blue ones are false alarms.',
  label: 'One hundred cases stacked by their score, with a line that decides which ones raise the alarm.',
  controls: [{ key: 'cut', label: 'alarm from', values: [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], start: 0, rest: 0.5, auto: true, format: (v) => v.toFixed(1) }],
  at({ cut }, t, W, H) {
    const [X] = frame(W, H);
    const pitch = Math.min((W * 0.9) / BINS, (H * 0.84) / TALLEST);
    const base = H * 0.9;
    return {
      blocks: [
        ...SCORES.map(([s, k], i) => [X((STACK[i][0] + 0.5) / BINS), base - (STACK[i][1] + 0.5) * pitch, pitch * 0.82, k ? (s >= cut ? 'green' : 'amber') : s >= cut ? 'blue' : 'faint', 1]),
        ...range(18, (i) => [X(cut), base - (i / 17) * H * 0.84, unit(W) * 0.7, 'cream', 1]),
      ],
      labels: [],
    };
  },
  read: ({ cut }) => { const { caught, lost, alarms } = judge(cut); return [['attacks caught', `${caught} of ${caught + lost}`], ['false alarms', String(alarms)], ['alarms that are right', caught + alarms ? pct(caught / (caught + alarms)) : 'none']]; },
};

// ------------------------------------------------------ learning by reward
const WORLD = ['.........', '.##.#.#X.', '.#....#..', '...##...G', '.#....#..'];
const WIDE = 9;
const TALL = WORLD.length;
const SPOT = WORLD.join('');
const GOAL = SPOT.indexOf('G');
const PIT = SPOT.indexOf('X');
const HOME = WIDE * (TALL - 1);
const moves = range(SPOT.length, (i) => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => {
  const x = (i % WIDE) + dx;
  const y = Math.floor(i / WIDE) + dy;
  const to = y * WIDE + x;
  return x < 0 || y < 0 || x >= WIDE || y >= TALL || SPOT[to] === '#' ? i : to;
}));
/** Value of each place after some rounds of value iteration: 1 at the goal, -1 in the pit. */
export const values = memo((rounds, gamma) => {
  let v = range(SPOT.length, (i) => (i === GOAL ? 1 : i === PIT ? -1 : 0));
  for (let n = 0; n < rounds; n++) v = v.map((old, i) => (i === GOAL || i === PIT || SPOT[i] === '#' ? old : gamma * Math.max(...moves[i].map((j) => v[j]))));
  return v;
});
export const route = memo((rounds, gamma) => {
  const v = values(rounds, gamma);
  const path = [HOME];
  while (path.length < 30) {
    const at = path[path.length - 1];
    const to = moves[at].reduce((a, b) => (v[b] > v[a] ? b : a));
    if (at === GOAL || v[to] <= v[at]) break;
    path.push(to);
  }
  return path;
});
const reward = {
  id: 'reward', title: 'Learning by reward', group: 3,
  text: 'Nobody tells the robot where to go. It only knows that one place is good and another is bad. Round after round, each place learns from its best neighbour, <code>V ← γ·max V</code>, until the value reaches the start and there is a path to follow.',
  hint: 'Stop early and the robot does not know where to go. A smaller γ makes far rewards matter less.',
  label: 'A small map with walls, a goal and a pit. The value spreads from the goal and a robot follows it.',
  controls: [
    { key: 'rounds', label: 'rounds', values: [0, 2, 4, 6, 8, 10, 12], start: 0, auto: true, format: String },
    { key: 'gamma', label: 'discount γ', values: [0.8, 0.95], start: 1, buttons: true, format: (v) => `γ = ${v}` },
  ],
  live: true,
  at({ rounds, gamma }, t, W, H) {
    const pitch = Math.min((W * 0.94) / WIDE, (H * 0.94) / TALL);
    const put = (i) => [W / 2 + ((i % WIDE) - (WIDE - 1) / 2) * pitch, H / 2 + (Math.floor(i / WIDE) - (TALL - 1) / 2) * pitch];
    const v = values(rounds, gamma);
    const path = route(rounds, gamma);
    const now = Math.max(0, Math.min(path.length - 1, (t - 0.8) * 3.5 % (path.length + 4)));
    const a = put(path[Math.floor(now)]);
    const b = put(path[Math.ceil(now)]);
    const k = now % 1;
    return {
      blocks: [
        ...range(SPOT.length, (i) => {
          if (SPOT[i] === '#') return [...put(i), pitch * 0.9, 'faint', 1];
          if (i === GOAL) return [...put(i), pitch * 0.9, 'green', 1];
          if (i === PIT) return [...put(i), pitch * 0.9, 'amber', 1];
          return [...put(i), pitch * (v[i] > 0 ? 0.16 + 0.6 * v[i] : 0.1), v[i] > 0 ? 'green' : 'faint', v[i] > 0 ? 0.6 : 1];
        }),
        [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, pitch * 0.4, 'ink', 1, 1],
      ],
      labels: [],
    };
  },
  read: ({ rounds, gamma }) => {
    const path = route(rounds, gamma);
    return [['value at the start', values(rounds, gamma)[HOME].toFixed(2)], ['path to the goal', path[path.length - 1] === GOAL ? `${path.length - 1} steps` : 'not yet']];
  },
};

export const GROUPS = ['Learning from examples', 'Finding structure', 'Sequences and language models', 'Deciding'];
export const notes = [gradient, ridge, nearest, tree, mixtures, pca, convolution, diffusion, memories, attention, bits, even, threshold, reward];
export const startOf = (note) => Object.fromEntries(note.controls.map((c) => [c.key, c.values[c.start]]));
