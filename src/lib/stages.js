// Shapes the nebula takes in the "What I work on" stage. Each factory returns a
// pure density multiplier `(x, y) => m` for one frame (cells, time in seconds).
// Gas outside the shape thins out; inside it gathers and brightens.

const TAU = Math.PI * 2;

function gauss(d2, r) {
  return Math.exp(-d2 / (2 * r * r));
}

/** Machine learning: the gas condenses into three clusters that orbit slowly. */
export function clusters(cols, rows, t) {
  const r = Math.min(cols, rows * 2) * 0.16;
  const centers = [0, 1, 2].map((i) => {
    const a = t * 0.18 + (i * TAU) / 3;
    return { x: cols * (0.5 + 0.26 * Math.cos(a)), y: rows * (0.5 + 0.28 * Math.sin(a)) };
  });
  return (x, y) => {
    let m = 0;
    for (const c of centers) {
      const dx = x - c.x;
      const dy = (y - c.y) * 2; // cells are ~2x taller than wide
      m = Math.max(m, gauss(dx * dx + dy * dy, r));
    }
    return 0.08 + 1.5 * m;
  };
}

/** Full stack: three layers (ui, api, data) joined by a channel of requests. */
export function layers(cols, rows, t) {
  const bands = [0.2, 0.5, 0.8];
  const thickness = Math.max(1.2, rows * 0.07);
  const mid = cols / 2;
  return (x, y) => {
    let band = 0;
    for (const b of bands) {
      const d = y - b * rows;
      band = Math.max(band, gauss(d * d, thickness));
    }
    const dx = x - mid;
    const channel = gauss(dx * dx, 2.2) * (0.5 + 0.5 * Math.sin(y * 0.7 - t * 5));
    return 0.06 + Math.max(1.4 * band, 1.6 * channel);
  };
}

export const GRID = { cols: 3, rows: 2 };
const ROLLOUT_SLOTS = GRID.cols * GRID.rows + 2; // all lit for a beat, then restart

/** How many containers are up at time t (a rolling deploy, 0..6). */
export function containersUp(t) {
  return Math.min(GRID.cols * GRID.rows, Math.floor(t * 1.1) % ROLLOUT_SLOTS);
}

/** Cloud: a 3x2 grid of containers that come up one by one, then recycle. */
export function containers(cols, rows, t) {
  const up = containersUp(t);
  const cw = cols / GRID.cols;
  const ch = rows / GRID.rows;
  return (x, y) => {
    const gx = Math.min(GRID.cols - 1, Math.floor(x / cw));
    const gy = Math.min(GRID.rows - 1, Math.floor(y / ch));
    const lx = (x - gx * cw) / cw;
    const ly = (y - gy * ch) / ch;
    const inset = 0.12;
    if (lx < inset || lx > 1 - inset || ly < inset * 1.6 || ly > 1 - inset * 1.6) return 0.04;
    const edge = lx < inset + 0.05 || lx > 0.95 - inset || ly < inset * 1.6 + 0.1 || ly > 0.9 - inset * 1.6;
    const lit = gy * GRID.cols + gx < up;
    if (edge) return 1.25;
    return lit ? 1.15 : 0.1;
  };
}

export const STAGE_SHAPES = [clusters, layers, containers];

/** Shape for `stage`, cross-fading from `from` while `k` goes 0 -> 1. */
export function stageShape(cols, rows, t, stage, from = stage, k = 1, shapes = STAGE_SHAPES) {
  const to = shapes[stage](cols, rows, t);
  if (from === stage || k >= 1) return to;
  const prev = shapes[from](cols, rows, t);
  const e = k * k * (3 - 2 * k);
  return (x, y) => prev(x, y) * (1 - e) + to(x, y) * e;
}

// ---------------------------------------------------------------- experience
// One shape per role, read from what the work did.

function smooth(e0, e1, x) {
  const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

/** Research (MultiView stacking): three views stream in and merge into one prediction. */
export function streams(cols, rows, t) {
  const lanes = [0.22, 0.5, 0.78];
  const merge = 0.62; // where the views have joined
  const width = Math.max(1.4, rows * 0.05);
  return (x, y) => {
    const u = x / cols;
    const pull = smooth(0.08, merge, u);
    const pulse = 0.8 + 0.2 * Math.sin(x * 0.3 - t * 5); // data flowing along the lanes
    let m = 0;
    for (const lane of lanes) {
      const ly = (lane + (0.5 - lane) * pull) * rows;
      const d = y - ly;
      m = Math.max(m, gauss(d * d, width * (u > merge ? 1.6 : 1)));
    }
    return 0.05 + 1.5 * m * pulse;
  };
}

/** Data analyst (campaigns to 45,000+ contacts): rings broadcast from one source. */
export function broadcast(cols, rows, t) {
  const cx = cols * 0.32;
  const cy = rows * 0.5;
  const maxR = Math.hypot(cols, rows * 2) * 0.75;
  const gap = maxR / 4;
  const offset = (t * 9) % gap;
  return (x, y) => {
    const dx = x - cx;
    const dy = (y - cy) * 2;
    const r = Math.hypot(dx, dy);
    let m = gauss(r * r, 3); // the source
    for (let k = 0; k < 4; k++) {
      const ring = offset + k * gap;
      const d = r - ring;
      m = Math.max(m, gauss(d * d, 1.6) * (1 - ring / maxR));
    }
    return 0.05 + 1.5 * m;
  };
}

export const FRUIT = [
  [0.18, 0.35], [0.4, 0.68], [0.6, 0.3], [0.82, 0.62],
];

/** Which fruit the detector is on at time t. */
export function scanning(t) {
  return Math.floor(t * 0.9) % FRUIT.length;
}

/** Quality control (Mask R-CNN on tomatoes): round fruit, one boxed at a time. */
export function detection(cols, rows, t) {
  const r = Math.min(cols, rows * 2) * 0.09;
  const current = scanning(t);
  const pts = FRUIT.map(([fx, fy]) => ({ x: fx * cols, y: fy * rows }));
  return (x, y) => {
    let m = 0.05;
    pts.forEach((p, i) => {
      const dx = x - p.x;
      const dy = (y - p.y) * 2;
      const d = Math.hypot(dx, dy);
      const fruit = d < r ? 1.25 : gauss((d - r) * (d - r), 1) * 0.9;
      m = Math.max(m, i === current ? fruit + 0.1 : fruit * 0.75);
      if (i === current) {
        const bx = Math.abs(dx) - r * 1.5;
        const by = Math.abs(dy) - r * 1.5;
        const onEdge = Math.max(bx, by) > -1.2 && Math.max(bx, by) < 0.6;
        if (onEdge) m = Math.max(m, 1.45); // the bounding box
      }
    });
    return m;
  };
}

export const EXPERIENCE_SHAPES = [streams, containers, broadcast, detection];

// ------------------------------------------------------------ whole page
// Shapes for the sections that are not a list of stages.

/** Hero: a night sky of thin cloud. It clears where the willow stands (see WillowField). */
export function heroGas(cols, rows) {
  if (cols < 70) return (x, y) => 0.3 * (1 - smooth(0.06, 0.2, y / rows));
  return (x, y) => {
    const dx = (x / cols - 0.66) / 0.5;
    const dy = (y / rows - 0.72) / 0.6;
    const sky = 0.14 + 0.32 * (1 - smooth(0.1, 0.6, y / rows));
    return sky * smooth(0.8, 1.15, Math.hypot(dx, dy));
  };
}

/** Between moments: thin gas everywhere, stars keep twinkling. */
export function quietGas() {
  return () => 0.35;
}

/** The live Guadalajara weather, in gas: rain streaks, snowfall, cloud banks, fog, wind, sun. */
export function weatherGas(type) {
  return (cols, rows, t) => {
    switch (type) {
      case 'rain':
      case 'thunder':
      case 'storm': {
        const flash = type !== 'rain' && t % 4 < 0.12;
        return (x, y) => {
          if (flash) return 1.2;
          const lane = x % 5 === 0;
          const drop = (((y - t * 14 + x * 3.7) % 9) + 9) % 9;
          return lane && drop < 3 ? 1.4 : 0.12;
        };
      }
      case 'snow':
        return (x, y) => {
          const fall = Math.floor(y - t * 3 + Math.sin(t + x) * 0.6);
          return (x * 13 + fall * 7) % 23 === 0 ? 1.4 : 0.18;
        };
      case 'cloud':
        return (x, y) => {
          const d = y - rows * 0.35 - Math.sin(x * 0.08 + t * 0.4) * rows * 0.06;
          return 0.15 + 1.2 * gauss(d * d, rows * 0.12);
        };
      case 'fog':
        return () => 0.75;
      case 'wind':
        return (x, y) => {
          const streak = (((x - y * 2 - t * 20) % 17) + 17) % 17;
          return streak < 4 ? 1.3 : 0.15;
        };
      case 'sun':
        return (x, y) => {
          const dx = x - cols * 0.8;
          const dy = (y - rows * 0.2) * 2;
          const r2 = dx * dx + dy * dy;
          const ray = 0.5 + 0.5 * Math.cos(Math.atan2(dy, dx) * 8 + t * 0.6);
          return 0.12 + 1.5 * gauss(r2, cols * 0.08) + 0.6 * ray * gauss(r2, cols * 0.25);
        };
      default:
        return () => 0.25; // clear night: let the stars show
    }
  };
}

// --------------------------------------------------------------- projects
// Project cards sit on the left (~58% of the column) on desktop, leaving the
// right-hand stage (u = 0.57..0.96, v = 0.16..0.84) open so every project's
// ASCII scene reads whole instead of hiding behind opaque cards.

function segmentDistance2(dx, dy, vx, vy) {
  const k = Math.max(0, Math.min(1, (dx * vx + dy * vy) / (vx * vx + vy * vy)));
  const px = dx - k * vx;
  const py = dy - k * vy;
  return { d2: px * px + py * py, k };
}

/** ForgeTask (RAG reporting): scattered documents funnel into retrieval, out come clean lines. */
export function retrieval(cols, rows, t) {
  const s0 = cols * 0.57;
  const s1 = cols * 0.96;
  const span = Math.max(1, s1 - s0);
  const midY = rows * 0.5;
  return (x, y) => {
    const u = (x - s0) / span;
    if (u < -0.04 || u > 1.04) return 0.05;
    let m = 0.06;

    // Left of stage: document clusters drifting inward toward the funnel throat.
    if (u >= 0 && u < 0.44) {
      const seed = (Math.floor(x / 3) * 31 + Math.floor((y + t * 1.8) / 2) * 17) % 9;
      const halfOpen = rows * (0.34 - 0.25 * smooth(0.08, 0.44, u));
      const distY = Math.abs(y - midY);
      if (seed === 0 && distY < halfOpen) {
        m = Math.max(m, 1.35 * (0.75 + 0.25 * smooth(0, 0.4, u)));
      }
      // Subtle converging funnel walls so the squeeze silhouette is unmistakable.
      const wallDist = Math.abs(distY - halfOpen);
      m = Math.max(m, 1.25 * gauss(wallDist * wallDist, 0.85) * smooth(0.05, 0.18, u));
    }

    // Center throat: glowing retrieval core where chunks compress into context.
    if (u >= 0.36 && u <= 0.62) {
      const cx = s0 + span * 0.49;
      const dx = x - cx;
      const dy = (y - midY) * 2;
      const pulse = 0.85 + 0.15 * Math.sin(t * 4);
      m = Math.max(m, 1.65 * pulse * gauss(dx * dx + dy * dy, Math.max(2.2, span * 0.07)));
    }

    // Right of stage: three structured report lanes streaming out cleanly.
    if (u > 0.5) {
      const fadeIn = smooth(0.5, 0.58, u);
      [0.34, 0.5, 0.66].forEach((lane, i) => {
        const d = y - lane * rows;
        const packet = 0.7 + 0.3 * Math.sin(x * 0.38 - t * 5.5 + i * 1.4);
        m = Math.max(m, 1.45 * fadeIn * gauss(d * d, 0.95) * packet);
      });
    }
    return m;
  };
}

/** In & Out (food-bank logistics): donors, drivers and admins meet at a hub; routes fan out. */
export function hub(cols, rows, t) {
  const cx = cols * 0.76;
  const cy = rows * 0.5;
  const rawEnds = [
    [0.59, 0.24], [0.58, 0.5], [0.59, 0.76],
    [0.94, 0.18], [0.95, 0.4], [0.95, 0.6], [0.94, 0.82],
  ];
  const ends = rawEnds.map(([fx, fy], i) => {
    const ex = fx * cols;
    const ey = fy * rows;
    return { ex, ey, vx: ex - cx, vy: (ey - cy) * 2, incoming: i < 3 };
  });
  return (x, y) => {
    const dx = x - cx;
    const dy = (y - cy) * 2;
    const r = Math.hypot(dx, dy);
    // Pulsing central hub core + outer ring.
    const core = 1.7 * gauss(r * r, 2.8);
    const ring = 1.2 * gauss((r - 5.2) * (r - 5.2), 0.9) * (0.75 + 0.25 * Math.sin(t * 3));
    let m = 0.06 + Math.max(core, ring);

    ends.forEach(({ ex, ey, vx, vy, incoming }, i) => {
      const { d2, k } = segmentDistance2(dx, dy, vx, vy);
      // Incoming spokes pulse toward the hub; outgoing routes fan away from it.
      const dir = incoming ? -1 : 1;
      const flow = 0.62 + 0.38 * Math.sin(k * 12 - dir * t * 5.2 + i);
      m = Math.max(m, 1.35 * gauss(d2, 1.05) * flow);

      const edx = x - ex;
      const edy = (y - ey) * 2;
      m = Math.max(m, 1.5 * gauss(edx * edx + edy * edy, 1.7));
    });
    return m;
  };
}

export const PAIRS = [2, 0, 4, 1, 3];

/** Connect the Schools (needs matching): schools left, partners right, matched one by one. */
export function matching(cols, rows, t) {
  const n = PAIRS.length;
  const lit = Math.floor(t * 0.85) % (n + 1);
  const at = (fx, i) => ({ x: cols * fx, y: rows * (0.18 + ((i + 0.5) / n) * 0.64) });
  return (x, y) => {
    let m = 0.06;
    for (let i = 0; i < n; i++) {
      const school = at(0.61, i);
      const partner = at(0.92, i);
      [school, partner].forEach((p) => {
        const dx = x - p.x;
        const dy = (y - p.y) * 2;
        m = Math.max(m, 1.55 * gauss(dx * dx + dy * dy, 1.8));
      });
      if (i < lit) {
        const target = at(0.92, PAIRS[i]);
        const { d2, k } = segmentDistance2(x - school.x, (y - school.y) * 2, target.x - school.x, (target.y - school.y) * 2);
        const pulse = 0.72 + 0.28 * Math.sin(k * 10 - t * 4.5 + i);
        m = Math.max(m, 1.35 * gauss(d2, 0.85) * pulse);
      }
    }
    return m;
  };
}

/** Hack2Dawn (Capture The Flag): a CTF pennant waving on its pole in the right stage. */
export function flag(cols, rows, t) {
  const pole = cols * 0.64;
  const top = rows * 0.2;
  const base = rows * 0.82;
  const w = cols * 0.29;
  const h = rows * 0.3;
  return (x, y) => {
    // Grounded pole base + vertical mast + finial tip.
    if (Math.abs(y - base) < 0.75 && Math.abs(x - pole) < cols * 0.055) return 1.2;
    if (Math.abs(x - pole) < 0.85 && y >= top - 0.6 && y <= base) return 1.45;
    const u = (x - pole) / w;
    if (u < 0 || u > 1) return 0.06;
    const wave = Math.sin(u * 5.2 - t * 4.2) * rows * 0.045 * u;
    const v = (y - top - wave) / h;
    if (v < 0 || v > 1) return 0.06;
    // Swallowtail CTF notch on the trailing edge.
    const notch = 1 - 0.18 * (1 - Math.abs(v - 0.5) * 2);
    if (u > notch) return 0.06;
    const stripe = Math.abs(v - 0.5) < 0.14 ? 0.25 : 0;
    return 1.15 + stripe + 0.3 * Math.sin(u * 9 - t * 4.2);
  };
}

export const PROJECT_SHAPES = [retrieval, hub, matching, flag];

/** Cross-fade between two shape factories while k goes 0 -> 1. */
export function blendShapes(from, to, cols, rows, t, k) {
  const next = to(cols, rows, t);
  if (!from || from === to || k >= 1) return next;
  const prev = from(cols, rows, t);
  const e = k * k * (3 - 2 * k);
  return (x, y) => prev(x, y) * (1 - e) + next(x, y) * e;
}
