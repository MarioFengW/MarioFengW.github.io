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
// right-hand stage (u = 0.57..0.96, v = 0.16..0.84) open for unmistakable,
// iconic ASCII illustrations recognizable even to a non-technical visitor:
//   1. ForgeTask           -> 3-column Kanban board + AI spark
//   2. In & Out            -> moving food-bank delivery truck on highway
//   3. Connect the Schools -> schoolhouse bridged to partner tower
//   4. Hack2Dawn           -> waving CTF flag planted on a hilltop

function segmentDistance2(dx, dy, vx, vy) {
  const k = Math.max(0, Math.min(1, (dx * vx + dy * vy) / (vx * vx + vy * vy)));
  const px = dx - k * vx;
  const py = dy - k * vy;
  return { d2: px * px + py * py, k };
}

/** ForgeTask: a 3-column Kanban board with active cards advancing + glowing AI spark. */
export function retrieval(cols, rows, t) {
  const x0 = cols * 0.59;
  const x1 = cols * 0.94;
  const y0 = rows * 0.24;
  const y1 = rows * 0.78;
  const w = x1 - x0;
  const h = y1 - y0;
  const headerY = y0 + h * 0.18;
  const col1 = x0 + w / 3;
  const col2 = x0 + (w * 2) / 3;
  const activeCol = Math.floor(t * 0.9) % 3;
  const sparkX = x1 - w * 0.08;
  const sparkY = y0 - h * 0.13;

  // Card layout per column: [colIndex, yFracTop, yFracBottom]
  const cards = [
    [0, 0.27, 0.43], [0, 0.5, 0.66], [0, 0.73, 0.88],
    [1, 0.27, 0.45], [1, 0.53, 0.71],
    [2, 0.27, 0.42], [2, 0.49, 0.64], [2, 0.71, 0.86],
  ];

  return (x, y) => {
    let m = 0.05;

    // 4-point AI spark pulsing above the Done column.
    const sdx = Math.abs(x - sparkX);
    const sdy = Math.abs(y - sparkY) * 2;
    const sparkPulse = 0.85 + 0.2 * Math.sin(t * 4.5);
    if (sdx + sdy < 3.6) {
      const star = Math.min(sdx, sdy) < 0.9 ? 1.55 : 0.9;
      m = Math.max(m, star * sparkPulse * (1 - (sdx + sdy) / 5));
    }

    // Crisp outer Kanban frame, header divider, and 2 vertical column dividers.
    const inBox = x >= x0 - 0.8 && x <= x1 + 0.8 && y >= y0 - 0.6 && y <= y1 + 0.6;
    if (inBox) {
      const onOuter =
        Math.abs(x - x0) < 0.85 || Math.abs(x - x1) < 0.85 ||
        Math.abs(y - y0) < 0.65 || Math.abs(y - y1) < 0.65;
      const onHeader = Math.abs(y - headerY) < 0.55 && x >= x0 && x <= x1;
      const onDivider = (Math.abs(x - col1) < 0.7 || Math.abs(x - col2) < 0.7) && y >= y0 && y <= y1;
      if (onOuter) m = Math.max(m, 1.38);
      else if (onHeader || onDivider) m = Math.max(m, 1.05);

      // Header dots (3 little column title pills).
      if (y > y0 + 0.5 && y < headerY - 0.4) {
        for (let c = 0; c < 3; c++) {
          const cx = x0 + ((c + 0.5) * w) / 3;
          if (Math.abs(x - cx) < w * 0.09) m = Math.max(m, c === activeCol ? 1.55 : 1.0);
        }
      }

      // Kanban task cards inside the 3 columns.
      for (let i = 0; i < cards.length; i++) {
        const [c, ft, fb] = cards[i];
        const cx0 = x0 + (c * w) / 3 + w * 0.055;
        const cx1 = x0 + ((c + 1) * w) / 3 - w * 0.055;
        const cy0 = y0 + ft * h;
        const cy1 = y0 + fb * h;
        if (x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1) {
          const isFocus = c === activeCol && i === (c === 0 ? 1 : c === 1 ? 3 : 5);
          const pulse = isFocus ? 1.55 + 0.15 * Math.sin(t * 6) : 1.05;
          m = Math.max(m, pulse);
        }
      }
    }
    return m;
  };
}

/** In & Out (food-bank logistics): a side-profile delivery truck cruising a dashed road. */
export function hub(cols, rows, t) {
  const bob = Math.sin(t * 6) * 0.22;
  const cargoL = cols * 0.6;
  const cargoR = cols * 0.79;
  const cabR = cols * 0.9;
  const cargoTop = rows * 0.34 + bob;
  const cabTop = rows * 0.46 + bob;
  const chassisY = rows * 0.65 + bob;
  const wheelY = rows * 0.68;
  const w1x = cols * 0.67;
  const w2x = cols * 0.845;
  const wheelR = Math.max(2.1, Math.min(cols * 0.036, rows * 0.11));
  const roadY = wheelY + wheelR * 0.55 + 0.8;

  return (x, y) => {
    let m = 0.05;

    // Animated dashed road streaming leftward under the truck.
    if (Math.abs(y - roadY) < 0.6 && x >= cols * 0.56 && x <= cols * 0.97) {
      const dash = (((x + t * 14) % 7) + 7) % 7;
      if (dash < 4) m = Math.max(m, 1.15);
    }

    // Motion wind streaks trailing behind the cargo box.
    if (x >= cols * 0.55 && x < cargoL - 1.2) {
      [0.41, 0.52, 0.6].forEach((fy, idx) => {
        const sy = rows * fy + bob;
        const drift = (((x + t * 16 + idx * 4) % 9) + 9) % 9;
        if (Math.abs(y - sy) < 0.5 && drift < 4.5) m = Math.max(m, 0.95);
      });
    }

    // Headlight cone shining ahead of the cab.
    if (x > cabR && x <= cols * 0.97) {
      const beamY = rows * 0.58 + bob;
      const spread = 0.8 + (x - cabR) * 0.22;
      if (Math.abs(y - beamY) < spread) {
        const fade = 1 - (x - cabR) / Math.max(1, cols * 0.97 - cabR);
        m = Math.max(m, 0.55 + 0.8 * fade);
      }
    }

    // Cargo trailer body with a clean hollow '+' / food-aid cross emblem inside.
    if (x >= cargoL && x <= cargoR && y >= cargoTop && y <= chassisY) {
      const cx = (cargoL + cargoR) * 0.5;
      const cy = (cargoTop + chassisY) * 0.5;
      const inPlus = (Math.abs(x - cx) < 1.3 && Math.abs(y - cy) < rows * 0.085) ||
        (Math.abs(x - cx) < cols * 0.038 && Math.abs(y - cy) < 0.75);
      const border = x < cargoL + 1.1 || x > cargoR - 1.1 || y < cargoTop + 0.7 || y > chassisY - 0.7;
      if (inPlus) m = Math.max(m, 1.6);
      else if (border) m = Math.max(m, 1.35);
      else m = Math.max(m, 0.72);
    }

    // Front cab with slanted windshield edge & hollow window cutout.
    if (x > cargoR + 0.3 && x <= cabR && y >= cabTop && y <= chassisY) {
      const slope = (y - cabTop) / Math.max(1, chassisY - cabTop);
      const frontEdge = cols * (0.865 + 0.035 * Math.min(1, slope * 1.5));
      if (x <= frontEdge) {
        const inWindow = x >= cols * 0.815 && x <= frontEdge - 1.1 && y >= cabTop + 0.9 && y <= cabTop + (chassisY - cabTop) * 0.48;
        m = Math.max(m, inWindow ? 0.08 : 1.32);
      }
    }

    // Two circular wheels (solid rubber tire, hollow hubcap).
    [w1x, w2x].forEach((wx) => {
      const d = Math.hypot(x - wx, (y - wheelY) * 2);
      if (d <= wheelR + 0.6) {
        if (d < wheelR * 0.42) m = 0.1;
        else m = Math.max(m, 1.55);
      }
    });

    return m;
  };
}

export const PAIRS = [2, 0, 4, 1, 3];

/** Connect the Schools: a schoolhouse on the left bridged by light arcs to a partner building. */
export function matching(cols, rows, t) {
  const groundY = rows * 0.76;
  // Schoolhouse (left of right stage)
  const schL = cols * 0.59;
  const schR = cols * 0.71;
  const schMid = (schL + schR) * 0.5;
  const roofPeak = rows * 0.34;
  const roofBase = rows * 0.49;

  // Partner building (right of right stage)
  const parL = cols * 0.84;
  const parR = cols * 0.95;
  const parTop = rows * 0.32;

  // Bridge endpoints
  const bStart = schR;
  const bEnd = parL;
  const bSpan = Math.max(1, bEnd - bStart);

  return (x, y) => {
    let m = 0.05;

    // Ground line connecting both buildings.
    if (Math.abs(y - groundY) < 0.6 && x >= cols * 0.57 && x <= cols * 0.96) {
      m = Math.max(m, 1.0);
    }

    // Schoolhouse bell spire + triangular pitched roof.
    if (Math.abs(x - schMid) < 0.7 && y >= roofPeak - rows * 0.07 && y <= roofPeak) {
      m = Math.max(m, 1.45);
    }
    if (y >= roofPeak && y <= roofBase) {
      const f = (y - roofPeak) / Math.max(1, roofBase - roofPeak);
      const halfW = (schR - schL) * 0.58 * f;
      if (Math.abs(x - schMid) <= halfW) {
        const edge = Math.abs(Math.abs(x - schMid) - halfW) < 1.1 || Math.abs(y - roofBase) < 0.6;
        m = Math.max(m, edge ? 1.45 : 1.05);
      }
    }

    // Schoolhouse walls, central doorway cutout, and 2 windows.
    if (x >= schL && x <= schR && y > roofBase && y <= groundY) {
      const inDoor = Math.abs(x - schMid) < (schR - schL) * 0.16 && y >= groundY - rows * 0.11;
      const inWinL = Math.abs(x - (schL + (schR - schL) * 0.24)) < 1.2 && Math.abs(y - (roofBase + rows * 0.08)) < 1.1;
      const inWinR = Math.abs(x - (schR - (schR - schL) * 0.24)) < 1.2 && Math.abs(y - (roofBase + rows * 0.08)) < 1.1;
      if (inDoor) m = 0.08;
      else if (inWinL || inWinR) m = Math.max(m, 1.55);
      else m = Math.max(m, 1.18);
    }

    // Partner building tower with 2x3 lit window grid.
    if (x >= parL && x <= parR && y >= parTop && y <= groundY) {
      const bw = parR - parL;
      const bh = groundY - parTop;
      const lx = (x - parL) / bw;
      const ly = (y - parTop) / bh;
      const winCol = (lx > 0.18 && lx < 0.42) || (lx > 0.58 && lx < 0.82);
      const winRow = (ly > 0.14 && ly < 0.28) || (ly > 0.38 && ly < 0.52) || (ly > 0.62 && ly < 0.76);
      const border = x < parL + 1.1 || x > parR - 1.1 || y < parTop + 0.7;
      if (winCol && winRow) m = Math.max(m, 1.58);
      else if (border) m = Math.max(m, 1.32);
      else m = Math.max(m, 0.78);
    }

    // Two glowing bidirectional light arches bridging school <-> partner.
    if (x >= bStart - 0.5 && x <= bEnd + 0.5) {
      const u = (x - bStart) / bSpan;
      const arch1 = rows * 0.56 - Math.sin(u * Math.PI) * rows * 0.14;
      const arch2 = rows * 0.64 - Math.sin(u * Math.PI) * rows * 0.08;
      const d1 = y - arch1;
      const d2 = y - arch2;
      const fwd = 0.68 + 0.38 * Math.sin(u * 10 - t * 5.2);
      const back = 0.68 + 0.38 * Math.sin(u * 10 + t * 5.2);
      m = Math.max(m, 1.48 * gauss(d1 * d1, 0.8) * fwd);
      m = Math.max(m, 1.32 * gauss(d2 * d2, 0.8) * back);
    }

    return m;
  };
}

/** Hack2Dawn (Capture The Flag): a waving CTF pennant planted on a curved hilltop. */
export function flag(cols, rows, t) {
  const pole = cols * 0.64;
  const top = rows * 0.2;
  const base = rows * 0.78;
  const w = cols * 0.29;
  const h = rows * 0.3;
  return (x, y) => {
    let m = 0.05;
    // Curved hilltop mound grounding the flagpole (strictly inside right stage).
    const hillDx = (x - pole) / (cols * 0.08);
    if (Math.abs(hillDx) <= 1) {
      const hillTop = base - (1 - hillDx * hillDx) * rows * 0.06;
      if (y >= hillTop && y <= base + rows * 0.05) {
        m = Math.max(m, Math.abs(y - hillTop) < 0.8 ? 1.35 : 0.85);
      }
    }
    // Vertical mast + bright finial tip.
    if (Math.abs(x - pole) < 0.85 && y >= top - 0.6 && y <= base) {
      m = Math.max(m, y < top + 0.8 ? 1.65 : 1.42);
    }
    const u = (x - pole) / w;
    if (u >= 0 && u <= 1) {
      const wave = Math.sin(u * 5.2 - t * 4.2) * rows * 0.045 * u;
      const v = (y - top - wave) / h;
      if (v >= 0 && v <= 1) {
        const notch = 1 - 0.18 * (1 - Math.abs(v - 0.5) * 2);
        if (u <= notch) {
          const stripe = Math.abs(v - 0.5) < 0.14 ? 0.28 : 0;
          m = Math.max(m, 1.15 + stripe + 0.3 * Math.sin(u * 9 - t * 4.2));
        }
      }
    }
    return m;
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
