// Willow-sister generative impressionist ASCII art engine.
// Matches the Hero Willow's exact calligraphic brushstroke grammar, organic
// grain, z-sorted wind-rippled canopy physics (gust), sculpted cylindrical 3D
// shading, high-contrast moonlight chiaroscuro, and single-draw-call WebGL2
// sprite atlas pipeline. Pure functions only (no DOM).
import { lattice } from './nebula';
import { mixRgb } from './asciiShader';
import { createRandom, gust, LOOP_S, WILLOW_GLYPHS } from './willow';

export const MONET_GLYPHS = WILLOW_GLYPHS;
const CH = Object.create(null);
for (let i = 0; i < MONET_GLYPHS.length; i++) CH[MONET_GLYPHS[i]] = i;
const pool = (s) => [...s].map((c) => CH[c]);

// Directional calligraphic brushstroke pools (light to heavy), matching willow.js.
const STROKE = [
  pool('.-~~=~'),     // 0: flat / water glint / cloud / pine tier
  pool('.,;///'),     // 1: rising diagonal
  pool('.:!||l'),     // 2: vertical / hanging frond / waterfall / rain
  pool(".'`\\\\\\"),  // 3: falling diagonal
];
const STROKE_ALT = [
  pool('.,-~=~'),
  pool('.,;/(/'),
  pool(".':|!/"),
  pool('.,`\\|\\'),
];
const GRASS = [
  pool(".`'\\\\|"),
  pool('.,`\\\\v'),
  pool(".,'\\|v"),
];
const DAB = pool(".,'`~;:*");
// Used ONLY on sculpted thick trunks, lighthouse towers, hulls and rocky cliffs.
const BARK = pool(':;vxnowqdpbmO0Q&$%#');
const DRIFT = pool("'`,~-*");

export const MONET_PALETTES = {
  dark: {
    light: false,
    // Luminous twilight harmony — matched 1-to-1 with WILLOW_PALETTES & Caelestia tokens.
    shadow: [118, 138, 232],   // deep periwinkle shadow
    mist: [139, 139, 141],     // twilight silver fog
    water: [142, 212, 250],    // luminous aqua-sky (--ok)
    lilac: [180, 186, 255],    // willow lavender body
    blossom: [212, 196, 255],  // bright Monet rose-lilac (--signal)
    moon: [244, 246, 255],     // crisp moonlight specular white
    signal: [204, 188, 255],   // WebGL2 lantern tint
    core: [244, 246, 255],     // WebGL2 lantern highlight
    ink: [222, 224, 240],
  },
  light: {
    light: true,
    // Giverny morning on warm paper — matched with :root[data-theme='light'].
    shadow: [47, 83, 137],     // Prussian water blue (--accent)
    mist: [96, 102, 118],      // slate mist
    water: [43, 116, 69],      // Giverny willow-green (--ok)
    lilac: [78, 96, 140],      // soft iris slate
    blossom: [138, 79, 6],     // warm Monet ochre (--signal)
    moon: [92, 52, 4],         // deep warm ink highlight
    signal: [138, 79, 6],      // WebGL2 lantern tint
    core: [92, 52, 4],         // WebGL2 lantern highlight
    ink: [74, 58, 38],
  },
};

const TONES = 10;     // light ramp per hue family
const DIMS = 4;       // depth/alpha steps per tone
const WARM_BANDS = 2; // 0 = cool willow/twilight, 1 = warm moonlight/blossom
const STRUCT_TONES = 8;
export const STRUCT_SWATCH = WARM_BANDS * TONES * DIMS;
export const MONET_FPS = 12;
export const MONET_LOOP_S = LOOP_S; // seamless 12 s wind loop matching willow.js

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = Math.PI * 2;
const ASPECT = 2.0; // monospace cell height / width ratio

function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = lattice(xi, yi);
  const b = lattice(xi + 1, yi);
  const c = lattice(xi, yi + 1);
  const d = lattice(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y) {
  return 0.62 * noise(x, y) + 0.28 * noise(x * 2.1 + 7.3, y * 2.1 + 3.1) + 0.1 * noise(x * 4.3 + 1.9, y * 4.3 + 9.2);
}

function brokenColor(p, light, warm) {
  if (warm === 0) {
    const dark = mixRgb(p.shadow, p.mist, 0.22);
    const mid = mixRgb(p.lilac, p.water, 0.4);
    if (light < 0.3) return mixRgb(dark, mid, light / 0.3);
    if (light < 0.64) return mixRgb(mid, p.water, (light - 0.3) / 0.34);
    return mixRgb(p.water, p.moon, (light - 0.64) / 0.36);
  }
  const dark = mixRgb(p.shadow, p.lilac, 0.5);
  if (light < 0.32) return mixRgb(dark, p.lilac, light / 0.32);
  if (light < 0.66) return mixRgb(p.lilac, p.blossom, (light - 0.32) / 0.34);
  return mixRgb(p.blossom, p.moon, (light - 0.66) / 0.34);
}

/** 88 painterly swatches: cool & warm tonal ramps (tone x depth) + sculpted bark/stone ramp. */
export function monetSwatches(p = MONET_PALETTES.dark) {
  const out = [];
  for (let warm = 0; warm < WARM_BANDS; warm++) {
    for (let tone = 0; tone < TONES; tone++) {
      const fg = brokenColor(p, tone / (TONES - 1), warm);
      for (let dim = 0; dim < DIMS; dim++) {
        const a = (p.light ? 0.3 : 0.22) + ((p.light ? 0.66 : 0.78) * dim) / (DIMS - 1);
        out.push({ fg, a, bg: fg, ba: a * (p.light ? 0.04 : 0.05) });
      }
    }
  }
  for (let i = 0; i < STRUCT_TONES; i++) {
    const k = i / (STRUCT_TONES - 1);
    const fg = mixRgb(p.mist, mixRgb(p.ink, p.signal, 0.44), 0.34 + 0.66 * k);
    out.push({ fg, a: 0.26 + 0.72 * k, bg: fg, ba: 0.08 * k });
  }
  return out;
}

function pickSwatch(light, depth, warmFlag) {
  const tone = Math.min(TONES - 1, Math.floor(clamp01(light) * TONES));
  const dim = Math.min(DIMS - 1, Math.floor(clamp01(depth) * DIMS));
  return (warmFlag ? TONES * DIMS : 0) + tone * DIMS + dim;
}

function bezier(points, t) {
  let p = points;
  while (p.length > 1) {
    p = p.slice(1).map((q, i) => [p[i][0] * (1 - t) + q[0] * t, p[i][1] * (1 - t) + q[1] * t]);
  }
  return p[0];
}

// ------------------------------------------------------------ painter buffer

/** Reusable per-grid painter buffers + organic per-cell grain + per-scene cache. */
export function createMonetCanvas(cols, rows) {
  const total = cols * rows;
  const grain = new Float32Array(total);
  const lock = new Float32Array(total);
  const alt = new Uint8Array(total);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      grain[i] = lattice(x * 3 + 11, y * 5 + 17);
      lock[i] = 0.62 + 0.84 * noise(x * 0.28 - y * 0.12, y * 0.1 + 3);
      alt[i] = lattice(x * 7 + 3, y * 13 + 5) > 0.58 ? 1 : 0;
    }
  }
  return {
    cols,
    rows,
    total,
    grain,
    lock,
    alt,
    cache: new Map(),
    hits: new Float32Array(total),
    light: new Float32Array(total),
    depth: new Float32Array(total),
    dirX: new Float32Array(total),
    dirY: new Float32Array(total),
    warm: new Float32Array(total),
    kind: new Uint8Array(total), // 0 = stroke, 1 = dab, 2 = grass, 3 = sculpted bark/stone
  };
}

function clearCanvas(c) {
  c.hits.fill(0);
  c.light.fill(0);
  c.depth.fill(0);
  c.dirX.fill(0);
  c.dirY.fill(0);
  c.warm.fill(0);
  c.kind.fill(0);
}

function getCached(c, key, builder) {
  let val = c.cache.get(key);
  if (!val) {
    val = builder();
    c.cache.set(key, val);
  }
  return val;
}

/** Deposit one painterly sample with Willow-style front-over-back occlusion. */
function deposit(c, cx, cy, dx, dy, light, depth, warm = 0, kind = 0) {
  const x = Math.floor(cx);
  const y = Math.floor(cy);
  if (x < 0 || y < 0 || x >= c.cols || y >= c.rows) return;
  const i = y * c.cols + x;
  const keep = c.hits[i] > 0 ? 0.42 : 0;
  const add = 1 - keep;
  c.hits[i] += 1;
  c.light[i] = c.light[i] * keep + light * add;
  c.depth[i] = c.depth[i] * keep + depth * add;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;
  c.dirX[i] = c.dirX[i] * keep + (nx * nx - ny * ny) * add;
  c.dirY[i] = c.dirY[i] * keep + 2 * nx * ny * add;
  c.warm[i] = c.warm[i] * keep + warm * add;
  if (kind > 0 || keep === 0) c.kind[i] = kind;
}

/** Hard-write a sculpted cylindrical bark/stone cell (matches willow.js). */
function depositBark(c, cx, cy, shade) {
  const x = Math.floor(cx);
  const y = Math.floor(cy);
  if (x < 0 || y < 0 || x >= c.cols || y >= c.rows) return;
  const i = y * c.cols + x;
  c.hits[i] = Math.max(c.hits[i], 2);
  c.light[i] = clamp01(shade);
  c.depth[i] = clamp01(0.45 + 0.55 * shade);
  c.kind[i] = 3;
}

/** Coherent directional moonlight/lamp falloff matching willow.js. */
function lampGlow(x, y, lx, ly, rx, ry) {
  const d = Math.hypot((x - lx) / Math.max(1, rx), (y - ly) / Math.max(1, ry));
  return Math.exp(-(d ** 1.3));
}

// -------------------------------------------------- Willow-grade primitives

/** Sculpted 3D cylindrical trunk/tower/hull (willow.js cross-section shading). */
function paintSculptedLimb(c, points, widthAt, { steps = 90, lightSide = -1, tone = 0.95, warm = 0.2 } = {}) {
  for (let s = steps; s >= 0; s--) {
    const f = s / steps;
    const [x, y] = bezier(points, f);
    const w = widthAt(f);
    if (w < 1.25) {
      const [nx, ny] = bezier(points, Math.min(1, f + 0.02));
      deposit(c, x, y, nx - x, (ny - y) * ASPECT, clamp01(0.76 * tone), 0.86, warm, 0);
      continue;
    }
    for (let u = -w; u <= w; u += 0.42) {
      const v = (u / w) * -lightSide;
      const grain = noise(v * 3.8 + 4 + y * 0.14, y * 0.28 + x * 0.05);
      const shade = clamp01(Math.max(0.08, 0.74 - 0.6 * v) * (0.5 + 0.84 * grain) * tone);
      depositBark(c, x + u, y, shade);
    }
  }
}

/** Paint a tapered calligraphic Bezier brushstroke. */
function strokeBezier(c, points, steps, { light = 0.75, depth = 0.8, warm = 0, width = 1.2, shimmer = 0, phase = 0, kind = 0, pulseFn = null } = {}) {
  let prev = bezier(points, 0);
  for (let s = 1; s <= steps; s++) {
    const f = s / steps;
    const pt = bezier(points, f);
    const dx = pt[0] - prev[0];
    const dy = (pt[1] - prev[1]) * ASPECT;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = (dx / len) / ASPECT;
    const mod = pulseFn ? pulseFn(f) : 1;
    const l = clamp01((light + shimmer * Math.sin(f * 10 + phase)) * mod);
    const d = clamp01(depth * (0.52 + 0.48 * Math.sin(f * Math.PI)) * mod + 0.25 * depth);
    const half = (width - 1) * 0.5;
    for (let o = -half; o <= half + 0.01; o += 0.6) {
      const edgeFade = width > 1 ? 1 - Math.abs(o) / (half + 0.95) : 1;
      deposit(c, pt[0] + px * o, pt[1] + py * o, dx, dy, l * (0.76 + 0.24 * edgeFade), d * edgeFade, warm, kind);
    }
    prev = pt;
  }
}

/** Soft-edged atmospheric dab / cloud / lotus pad / halo. */
function paintTache(c, cx, cy, rx, ry, { light = 0.74, depth = 0.78, warm = 0, tilt = 0, kind = 0, seed = 4 } = {}) {
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(c.cols - 1, Math.ceil(cx + rx + 1));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(c.rows - 1, Math.ceil(cy + ry + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(0.8, rx);
      const ny = (y - cy) / Math.max(0.8, ry);
      const r2 = nx * nx + ny * ny;
      if (r2 > 1.1) continue;
      const n = noise(x * 0.26 + seed, y * 0.34 + seed * 0.7);
      const falloff = Math.exp(-r2 * 1.4) * (0.6 + 0.7 * n);
      if (falloff < 0.22) continue;
      deposit(c, x, y, 1, tilt + 0.2 * Math.sin(x * 0.36 + y * 0.6), clamp01(light * (0.6 + 0.56 * falloff)), clamp01(depth * falloff), warm, kind && r2 < 0.55 ? kind : 0);
    }
  }
}

/** Bright luminous moon (crescent or full) with delicate twilight halo. */
function paintMoon(c, cx, cy, rCols, { warm = 0.9, crescent = false } = {}) {
  const rx = rCols;
  const ry = rCols / ASPECT;
  // Subtle atmospheric glow ring around moon (sparse, never muddy).
  paintTache(c, cx, cy, rx * 2.1, ry * 2.1, { light: 0.48, depth: 0.38, warm: warm * 0.75, kind: 0, seed: 19 });
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(c.cols - 1, Math.ceil(cx + rx + 1));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(c.rows - 1, Math.ceil(cy + ry + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(1, rx);
      const ny = (y - cy) / Math.max(0.8, ry);
      const r2 = nx * nx + ny * ny;
      if (r2 > 1.02) continue;
      if (crescent) {
        const sx = (x - (cx + rx * 0.4)) / Math.max(1, rx * 0.9);
        const sy = (y - (cy - ry * 0.14)) / Math.max(0.8, ry * 0.9);
        if (sx * sx + sy * sy < 0.86) continue;
      }
      const rim = Math.sqrt(Math.max(0, 1 - r2));
      const shade = clamp01(0.86 + 0.14 * rim);
      deposit(c, x, y, -ny, nx, shade, clamp01(0.9 + 0.1 * rim), warm, r2 < 0.72 ? 1 : 0);
    }
  }
}

/**
 * Grow a true Willow-style domed weeping tree crown radiating from a fork!
 * Produces the iconic lush, graceful arched silhouette of `willow.js`.
 */
function growWillowDome(cols, rows, {
  seed = 1337,
  forkX,
  forkY,
  rxLeft,
  rxRight,
  ryUp,
  horizonY,
  lampX,
  lampY,
  boughCount = 26,
  strandsPerKnot = 2,
  maxSteps = 20,
  warm = 0.08,
}) {
  const rnd = createRandom(seed);
  const starts = [];
  for (let i = 0; i < boughCount; i++) {
    const angle = ((-175 + (i / Math.max(1, boughCount - 1)) * 170 + rnd.normal(3)) * Math.PI) / 180;
    const r = i % 2 === 0 ? rnd.range(0.82, 1.04) : rnd.range(0.45, 0.78);
    const cs = Math.cos(angle);
    const sn = Math.sin(angle);
    const ex = forkX + cs * (cs < 0 ? rxLeft : rxRight) * r;
    const ey = forkY + sn * ryUp * r;
    const mid = [forkX + (ex - forkX) * 0.42, ey - 1.5 - 2.4 * (1 - r)];
    const bough = [[forkX, forkY], [forkX + (ex - forkX) * 0.12, forkY - ryUp * 0.25], mid, [ex, ey]];
    for (let k = 0; k <= 6; k++) {
      const [bx, by] = bezier(bough, 0.38 + 0.103 * k);
      const z = rnd();
      const tone = [-0.45, -0.22, 0.02, 0.2, 0.42][Math.floor(rnd() * 5)];
      for (let n = 0; n < strandsPerKnot; n++) {
        starts.push([bx + rnd.normal(1.2), by + rnd.normal(0.7), clamp01(z + rnd.normal(0.1)), tone]);
      }
    }
  }
  starts.sort((a, b) => a[2] - b[2]); // back to front

  return starts.map(([sx, sy, z, tone]) => {
    const edge = (forkX - sx) / Math.max(1, rxLeft);
    const steps = Math.max(7, Math.floor(rnd.range(maxSteps * 0.52, maxSteps) * (1 - 0.18 * Math.abs(edge))));
    const lift = 0.32 + 0.9 * noise(sx * 0.09 + 3, sy * 0.12 + 9) + 0.16 * Math.max(0, edge);
    let angle = (sx < forkX - rxLeft * 0.18 ? Math.PI + 0.72 : Math.PI / 2 - 0.7 + 0.7 * rnd()) + rnd.normal(0.18);
    const cos = new Float32Array(steps);
    const sin = new Float32Array(steps);
    const lights = new Float32Array(steps);
    let x = sx;
    let y = sy;
    let length = 0;
    for (let k = 0; k < steps; k++) {
      const f = k / steps;
      angle += (Math.PI / 2 + lift * (0.32 + 0.72 * f) - angle) * 0.2 + 0.05 * Math.sin(k * 0.7 + sx * 0.15);
      x += Math.cos(angle) * 0.92;
      y += (Math.sin(angle) * 0.92) / ASPECT;
      if (y > horizonY - 1.2 - 1.5 * z) break;
      const clump = noise(x * 0.24 + 40, y * 0.36 + 7);
      const lit = lampGlow(x, y, lampX, lampY, Math.max(rxLeft, rxRight) * 1.4, ryUp * 1.6);
      const l = (0.28 + 0.95 * lit) * (0.64 + 0.68 * clump) * (0.52 + 0.58 * z) * (0.58 + 0.68 * f) * (1 + tone);
      cos[k] = Math.cos(angle);
      sin[k] = Math.sin(angle);
      lights[k] = 1 - z > clump * 1.75 ? -1 : clamp01(l * 1.15);
      length = k + 1;
    }
    return { x: sx, y: sy, depth: clamp01((0.46 + 0.54 * z) * (1 + 0.45 * tone)), steps, length, cos, sin, lights, phase: rnd() * TAU, warm };
  });
}

function drawWillowStrands(c, strands, phase) {
  for (let sIdx = 0; sIdx < strands.length; sIdx++) {
    const s = strands[sIdx];
    const wind = gust(s.x * 16, s.y * 28, phase);
    const sway = 0.56 * (wind - 0.5);
    const glow = 0.9 + 0.25 * wind;
    const flutter = 5 * phase + s.phase + s.x * 0.08;
    let x = s.x;
    let y = s.y;
    for (let k = 0; k < s.length; k++) {
      const f = k / s.steps;
      const turn = f * sway + f * f * 0.13 * Math.sin(flutter - k * 0.24);
      const cs = 1 - turn * turn * 0.5;
      const dx = s.cos[k] * cs - s.sin[k] * turn;
      const dy = s.sin[k] * cs + s.cos[k] * turn;
      x += dx * 0.92;
      y += (dy * 0.92) / ASPECT;
      if (s.lights[k] < 0) continue;
      deposit(c, x, y, dx, dy, clamp01(s.lights[k] * glow), s.depth, s.warm, 0);
    }
  }
}

/**
 * Grow a lush Japanese windswept black pine with curved sculpted trunk and
 * full layered needle boughs lit with high-contrast moonlight chiaroscuro.
 */
function growPineTree(cols, rows, {
  seed = 77,
  baseX,
  baseY,
  topX,
  topY,
  lean = 1,
  spread = cols * 0.16,
  lampX = cols * 0.5,
  lampY = rows * 0.35,
  warm = 0.14,
}) {
  const rnd = createRandom(seed);
  const midX = (baseX + topX) * 0.5 + lean * spread * 0.26;
  const midY = (baseY + topY) * 0.52;
  const trunk = [
    [baseX, baseY],
    [baseX + lean * spread * 0.1, baseY - (baseY - topY) * 0.28],
    [midX, midY],
    [topX, topY],
  ];

  const pads = [];
  const tiers = 8;
  for (let t = 0; t < tiers; t++) {
    const f = 0.34 + (t / (tiers - 1)) * 0.66;
    const [bx, by] = bezier(trunk, f);
    const side = t === tiers - 1 ? 0 : t % 2 === 0 ? lean : -lean * 0.78;
    const reach = spread * (1.28 - 0.52 * (t / tiers)) * (0.78 + 0.32 * rnd());
    const tipX = bx + side * reach;
    const tipY = by - (1.4 + rnd() * 1.6) + (t === tiers - 1 ? -1.8 : 0);
    const bough = [[bx, by], [(bx + tipX) * 0.5, by + 0.6], [tipX, tipY]];
    const subPads = 4 + (t < 4 ? 2 : 1);
    for (let p = 0; p < subPads; p++) {
      const pf = 0.34 + (p / Math.max(1, subPads - 1)) * 0.66;
      const [px, py] = bezier(bough, pf);
      const z = rnd();
      pads.push({
        x: px + rnd.normal(1.8),
        y: py + rnd.normal(0.6),
        rx: (3.6 + rnd() * 3.4) * (1.14 - 0.24 * f),
        ry: (1.7 + rnd() * 1.2) * (1.08 - 0.18 * f),
        z,
        lit: clamp01(0.32 + 0.88 * lampGlow(px, py, lampX, lampY, spread * 1.5, rows * 0.36) + 0.24 * (1 - f)),
        phase: rnd() * TAU,
        bough,
        warm,
      });
    }
  }
  pads.sort((a, b) => a.z - b.z);
  return { trunk, pads, baseW: Math.max(1.6, spread * 0.11) };
}

function drawPineTree(c, pine, phase, lightSide = -1) {
  const seen = new Set();
  for (const pad of pine.pads) {
    if (!seen.has(pad.bough)) {
      seen.add(pad.bough);
      strokeBezier(c, pad.bough, 18, { light: 0.56, depth: 0.72, warm: 0.12, width: 1.1 });
    }
  }
  paintSculptedLimb(c, pine.trunk, (f) => pine.baseW * (1 - 0.72 * f), { steps: 64, lightSide, tone: 0.94 });
  for (const pad of pine.pads) {
    const sway = (gust(pad.x * 14, pad.y * 20, phase) - 0.5) * 1.25;
    const cx = pad.x + sway;
    const cy = pad.y + Math.sin(phase * 2 + pad.phase) * 0.18;
    const x0 = Math.max(0, Math.floor(cx - pad.rx - 1));
    const x1 = Math.min(c.cols - 1, Math.ceil(cx + pad.rx + 1));
    const y0 = Math.max(0, Math.floor(cy - pad.ry - 1));
    const y1 = Math.min(c.rows - 1, Math.ceil(cy + pad.ry + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / pad.rx;
        const ny = (y - cy) / pad.ry;
        const dome = ny > 0.28 ? ny * 1.55 : ny;
        const r2 = nx * nx + dome * dome;
        if (r2 > 1.04) continue;
        const clump = noise(x * 0.34 + pad.phase, y * 0.44 + 3);
        if (r2 > 0.58 && clump < 0.35) continue;
        const topEdge = clamp01(0.68 - ny * 0.5);
        const l = clamp01(pad.lit * (0.62 + 0.58 * topEdge) * (0.74 + 0.42 * clump) * (0.68 + 0.38 * pad.z));
        const d = clamp01((0.58 + 0.42 * pad.z) * (1 - 0.32 * r2));
        deposit(c, x, y, 1, -nx * 0.42 + sway * 0.18, l, d, pad.warm + (topEdge > 0.72 ? 0.26 : 0), 0);
      }
    }
  }
}

/**
 * Shanshui (ink-wash) twilight mountain silhouette: crisp moonlight-kissed
 * crests dissolving into pure black valley mist at the base.
 */
function paintMountainLayer(c, x0, x1, baseY, ridgeFn, { light = 0.84, depth = 0.84, warm = 0.16, lightSide = -1, mistBand = 0.44 } = {}) {
  const sx0 = Math.max(0, Math.floor(x0));
  const sx1 = Math.min(c.cols - 1, Math.ceil(x1));
  const by = Math.min(c.rows - 1, Math.ceil(baseY));
  for (let x = sx0; x <= sx1; x++) {
    const ry = ridgeFn(x);
    const slope = (ridgeFn(x + 1) - ridgeFn(x - 1)) * 0.5;
    const h = Math.max(1, baseY - ry);
    const yStart = Math.max(0, Math.floor(ry));
    const facing = clamp01(0.5 + slope * lightSide * 0.75);
    for (let y = yStart; y <= by; y++) {
      const v = (y - ry) / h;
      const mist = v > 1 - mistBand ? clamp01((1 - v) / mistBand) : 1;
      const tex = fbm(x * 0.12 + 3, y * 0.24 + 8);
      if (mist * (0.4 + 0.82 * tex) < 0.3) continue;
      const crestBoost = Math.exp(-v * 5.0) * 0.48;
      const l = clamp01((light * (0.38 + 0.62 * facing) + crestBoost) * (0.64 + 0.5 * tex) * (0.38 + 0.62 * mist));
      const d = clamp01(depth * (0.36 + 0.64 * mist) * (0.66 + 0.45 * tex));
      deposit(c, x, y, 1, (slope * (1 - v * 0.65) + (tex - 0.5) * 0.35) * ASPECT, l, d, warm + crestBoost * 0.65, 0);
    }
  }
}

/** Crisp 2–3 row Willow-style swaying grass band (used sparingly, only where grounded). */
function paintCrispGrass(c, x0, x1, horizonY, endY, phase, lampX, { density = 0.9, warm = 0.08 } = {}) {
  const sx0 = Math.max(0, Math.floor(x0));
  const sx1 = Math.min(c.cols - 1, Math.ceil(x1));
  const sy0 = Math.max(0, Math.floor(horizonY));
  const sy1 = Math.min(c.rows - 1, Math.ceil(endY));
  const spanY = Math.max(1, sy1 - sy0);
  for (let y = sy0; y <= sy1; y++) {
    const down = y - horizonY + 0.5;
    if (down < 0) continue;
    const t = down / spanY;
    for (let x = sx0; x <= sx1; x++) {
      const lit = Math.exp(-(((x - lampX) / (c.cols * 0.36)) ** 2) * 0.9);
      const seed = lattice(x * 7 + 1, y * 13 + 9);
      const wind = gust(x * 18, y * 30, phase);
      const fade = t > 0.62 ? Math.max(0.14, 1 - (t - 0.62) / 0.4) : 1;
      const li = (0.22 + 0.9 * lit) * (1.15 * Math.exp(-down * 0.72) + 0.25 * Math.exp(-t * 2.4)) * (0.55 + noise(x * 0.14 + 2, y * 0.7)) * fade * density;
      if (seed > 0.1 + li * 1.15) continue;
      const tip = down < 1.25 && li > 0.62 && lattice(x + 5, y + 90) < li - 0.35;
      deposit(c, x, y, 0.45 + 0.5 * (wind - 0.5), 1, clamp01(tip ? 0.98 : 0.36 + 0.48 * li), clamp01(0.28 + li * 0.85), tip ? 0.85 : warm, 2);
    }
  }
}

/**
 * Quiet moonlit night water: mostly clean dark negative space punctuated by
 * sparse horizontal shimmer ripples and a vivid shimmering moonlight reflection path!
 */
function paintMoonlitWater(c, x0, x1, yTop, yBot, phase, { moonX = null, moonSpread = 9, ambient = 0.28, warm = 0.12, waveAmp = 1 } = {}) {
  const sy0 = Math.max(0, Math.floor(yTop));
  const sy1 = Math.min(c.rows - 1, Math.ceil(yBot));
  const sx0 = Math.max(0, Math.floor(x0));
  const sx1 = Math.min(c.cols - 1, Math.ceil(x1));
  const spanY = Math.max(1, sy1 - sy0);
  for (let y = sy0; y <= sy1; y++) {
    const v = (y - sy0) / spanY;
    const edgeFade = Math.sin(clamp01(v) * Math.PI * 0.9 + 0.08);
    for (let x = sx0; x <= sx1; x++) {
      const ripple = 0.5 + 0.5 * Math.sin(x * 0.26 - phase * 2 + y * 1.85);
      const clump = noise(x * 0.14 + phase * 0.3, y * 0.72);
      let glint = 0;
      if (moonX !== null) {
        const wobble = Math.sin(y * 1.85 - phase * 3) * (1.1 + v * 2.8) * waveAmp;
        const mx = Math.abs(x - (moonX + wobble)) / Math.max(2, moonSpread * (0.36 + v * 0.92));
        glint = Math.exp(-mx * mx * 1.9) * (0.45 + 0.55 * ripple);
      }
      // Keep ~70% of dark water open black sky so reflections & moon path sparkle cleanly!
      if (glint < 0.14 && clump * 0.65 + ripple * 0.35 < 0.66 - ambient * 0.22) continue;
      const l = clamp01(ambient * (0.7 + 0.45 * ripple) * (1 - 0.3 * v) + glint * 0.96);
      const d = clamp01((0.36 * ambient + glint * 0.88) * (0.65 + 0.35 * edgeFade));
      const w = clamp01(warm + glint * 0.92);
      deposit(c, x, y, 1, 0.04 * Math.sin(x * 0.28 + phase), l, d, w, 0);
    }
  }
}

/** Sculpted luminous floating paper sky lantern with domed silhouette, ribs & warm flame core. */
function paintSkyLantern(c, cx, cy, rx, ry, glow = 1) {
  paintTache(c, cx, cy, rx * 2.4, ry * 2.2, { light: 0.46 * glow, depth: 0.34 * glow, warm: 0.85, kind: 0, seed: 31 });
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(c.cols - 1, Math.ceil(cx + rx + 1));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(c.rows - 1, Math.ceil(cy + ry + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const ny = (y - cy) / Math.max(0.8, ry);
      const taper = ny > 0 ? 1 - ny * 0.3 : 1;
      const nx = (x - cx) / Math.max(0.8, rx * taper);
      const r2 = nx * nx + ny * ny;
      if (r2 > 1.04) continue;
      const core = Math.exp(-((nx * 1.05) ** 2 + ((ny - 0.28) * 1.2) ** 2) * 1.3);
      const rib = Math.abs(Math.sin(nx * Math.PI * 1.5)) < 0.22 ? 0.14 : 0;
      const l = clamp01((0.64 + 0.48 * core + rib) * glow);
      const d = clamp01((0.76 + 0.24 * core) * glow);
      deposit(c, x, y, -ny * 0.4, nx, l, d, clamp01(0.75 + 0.25 * core), core > 0.42 ? 1 : 0);
    }
  }
}

/** Paint a bright, recognizable floating lotus blossom (radiating petal arcs + moonlit core). */
function paintLotus(c, cx, cy, rCols, phase, seed = 10) {
  const rx = rCols;
  const ry = (rCols / ASPECT) * 0.56;
  // Wide dark-aqua floating lily pad beneath the blossom.
  paintTache(c, cx - rx * 0.2, cy + ry * 0.35, rx * 1.45, ry * 0.92, {
    light: 0.54, depth: 0.72, warm: 0.08, seed,
  });
  paintTache(c, cx + rx * 0.45, cy + ry * 0.5, rx * 1.15, ry * 0.75, {
    light: 0.48, depth: 0.66, warm: 0.08, seed: seed + 3,
  });
  // Delicate water ripple ring around the pad.
  for (let s = 0; s < 28; s++) {
    const a = (s / 28) * TAU;
    const w = 0.5 + 0.5 * Math.sin(a * 3 - phase * 2);
    if (w < 0.35) continue;
    deposit(c, cx + Math.cos(a) * rx * 1.75, cy + ry * 0.35 + Math.sin(a) * ry * 1.15, -Math.sin(a), Math.cos(a) * 0.6, 0.54 * w, 0.52 * w, 0.15, 0);
  }
  // Radiating bright cupped lotus petals rising above the pad!
  const petals = [-0.95, -0.52, 0, 0.52, 0.95];
  petals.forEach((p, idx) => {
    const tipX = cx + p * rx * 0.95;
    const tipY = cy - ry * (1.25 - Math.abs(p) * 0.55);
    strokeBezier(c, [
      [cx + p * rx * 0.15, cy + ry * 0.1],
      [cx + p * rx * 0.72, cy - ry * 0.55],
      [tipX, tipY],
    ], 16, { light: idx === 2 ? 1 : 0.9, depth: 0.96, warm: 0.96, width: idx === 2 ? 1.8 : 1.3 });
  });
  // Luminous glowing stamen core.
  paintTache(c, cx, cy - ry * 0.35, rx * 0.34, ry * 0.42, { light: 1, depth: 1, warm: 1, kind: 1, seed: seed + 9 });
}

/** Resolve accumulated brushstrokes into (glyphs, swatches) with Willow grain & clearing. */
function resolveCanvas(c, glyphs, swatches, mask, phase, drifters = null) {
  const { cols, rows, hits, light, depth, dirX, dirY, warm, kind, grain, lock, alt } = c;
  glyphs.fill(0);
  swatches.fill(0);

  for (let i = 0; i < hits.length; i++) {
    const g = grain[i];
    if (mask && mask[i] < 0.08 + g * 0.88) continue;
    if (!hits[i]) continue;

    if (kind[i] === 3) {
      if (mask && mask[i] < 0.45) continue;
      const shade = clamp01(light[i]);
      glyphs[i] = BARK[Math.min(BARK.length - 1, Math.floor(shade ** 0.82 * BARK.length))];
      swatches[i] = STRUCT_SWATCH + Math.min(STRUCT_TONES - 1, Math.floor(shade * 1.08 * STRUCT_TONES));
      continue;
    }

    const lk = depth[i] * lock[i];
    if (lk < 0.17 + 0.13 * g) continue;

    if (kind[i] === 2) {
      const set = GRASS[Math.floor(lattice((i % cols) + 31, ((i / cols) | 0) + 7) * GRASS.length)];
      glyphs[i] = set[Math.min(set.length - 1, Math.floor(clamp01(light[i] * 0.86 + g * 0.24) * set.length))];
      swatches[i] = pickSwatch(light[i], lk * 0.74 + light[i] * 0.38, warm[i] > 0.5 ? 1 : 0);
      continue;
    }

    const weight = clamp01(lk * 0.74 + Math.min(4, hits[i]) * 0.055 + (g - 0.5) * 0.26);
    if (kind[i] === 1 && g > 0.3) {
      glyphs[i] = DAB[Math.min(DAB.length - 1, Math.floor(clamp01(light[i] * 0.88 + g * 0.2) * DAB.length))];
    } else {
      const size = Math.sqrt(dirX[i] * dirX[i] + dirY[i] * dirY[i]);
      const flat = dirX[i] > 0.72 * size;
      const upright = dirX[i] < -0.68 * size;
      const set = flat ? 0 : upright ? 2 : dirY[i] < 0 ? 1 : 3;
      const glyphSet = (alt[i] ? STROKE_ALT : STROKE)[set];
      glyphs[i] = glyphSet[Math.min(glyphSet.length - 1, Math.floor(weight * glyphSet.length))];
    }
    const warmBit = warm[i] + (g - 0.5) * 0.24 > 0.5 ? 1 : 0;
    swatches[i] = pickSwatch(light[i], lk * 0.68 + light[i] * 0.52, warmBit);
  }

  // Drifting leaves / petals / fireflies carried on the wind.
  if (drifters) {
    const fracBase = phase / TAU;
    for (let k = 0; k < drifters.length; k++) {
      const [u0, v0, spanU, ampV, ch, warmBit] = drifters[k];
      const frac = (u0 + fracBase) % 1;
      const x = Math.floor((spanU[0] + (spanU[1] - spanU[0]) * (1 - frac)) * cols);
      const y = Math.floor((v0 + ampV * Math.sin(frac * TAU * 2 + k)) * rows);
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const i = y * cols + x;
      if (glyphs[i] || (mask && mask[i] < 0.88)) continue;
      const edge = Math.min(1, frac * 8, (1 - frac) * 8);
      glyphs[i] = DRIFT[ch % DRIFT.length];
      swatches[i] = pickSwatch(0.68 + 0.32 * edge, edge * 0.8, warmBit);
    }
  }

  // Whisper-faint stars in open twilight sky (never bright over clearings).
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (glyphs[i]) continue;
      const seed = lattice(x * 7 + 3, y * 13 + 5);
      if (seed <= 0.9968) continue;
      const open = mask ? mask[i] : 1;
      const twinkle = 0.5 + 0.5 * Math.sin(phase * 2 + seed * 40);
      if (open < 0.25) {
        glyphs[i] = CH['.'];
        swatches[i] = pickSwatch(0.14 + 0.1 * twinkle, 0.12, 0);
      } else {
        glyphs[i] = twinkle > 0.78 ? CH['*'] : twinkle > 0.45 ? CH['+'] : CH['.'];
        swatches[i] = pickSwatch(0.45 + 0.45 * twinkle, 0.4 + 0.38 * twinkle, seed > 0.9982 ? 1 : 0);
      }
    }
  }
}

function makeDrifters(seed, count, uRange, vRange) {
  const rnd = createRandom(seed);
  return Array.from({ length: count }, () => [
    rnd(),
    rnd.range(vRange[0], vRange[1]),
    uRange,
    rnd.range(0.014, 0.042),
    Math.floor(rnd() * DRIFT.length),
    rnd() > 0.4 ? 1 : 0,
  ]);
}

const DRIFT_WIDE = makeDrifters(101, 26, [0.05, 0.97], [0.14, 0.84]);
const DRIFT_RIGHT = makeDrifters(202, 22, [0.54, 0.97], [0.14, 0.82]);

// -------------------------------------------------- 14 Gallery-grade ASCII paintings

/** 1. Expertise · ML & AI + /research/ — Giverny Lotus Pond & Sweeping Willow Dome. */
function paintNympheas(c, phase) {
  const { cols, rows } = c;
  const moonX = cols * 0.76;

  // Radiant crescent moon + quiet dark mirror pond below with sparkling moon path.
  paintMoon(c, moonX, rows * 0.18, Math.max(3.8, cols * 0.03), { warm: 0.92, crescent: true });
  paintMoonlitWater(c, cols * 0.04, cols * 0.98, rows * 0.62, rows * 0.96, phase, {
    moonX, moonSpread: cols * 0.08, ambient: 0.24, warm: 0.12,
  });

  // Three large, unmistakable luminous floating lotus blossoms!
  paintLotus(c, cols * 0.22 + Math.cos(phase) * 0.8, rows * 0.78, Math.max(5.5, cols * 0.046), phase, 11);
  paintLotus(c, cols * 0.74 + Math.cos(phase + 2.1) * 0.9, rows * 0.74, Math.max(6.4, cols * 0.054), phase, 22);
  paintLotus(c, cols * 0.52 + Math.cos(phase + 4.2) * 0.7, rows * 0.86, Math.max(5.2, cols * 0.042), phase, 33);

  // Sweeping domed weeping willow crown arching from the right bank (Hero Willow DNA!).
  const willow = getCached(c, 'nympheas-willow', () =>
    growWillowDome(cols, rows, {
      seed: 311,
      forkX: cols * 0.98,
      forkY: rows * 0.36,
      rxLeft: cols * 0.32,
      rxRight: cols * 0.08,
      ryUp: rows * 0.32,
      horizonY: rows * 0.72,
      lampX: cols * 0.64,
      lampY: rows * 0.32,
      boughCount: 24,
      strandsPerKnot: 2,
      maxSteps: Math.max(15, Math.floor(rows * 0.52)),
    })
  );
  drawWillowStrands(c, willow, phase);
  return DRIFT_WIDE;
}

/** 2. Expertise · Full Stack — Shanshui Moonlit Peaks & Quiet Lake Mirror. */
function paintHorizons(c, phase) {
  const { cols, rows } = c;
  const lakeY = rows * 0.66;
  const moonX = cols * 0.74;

  // Bright full moon + high misty cloud ribbons.
  paintMoon(c, moonX, rows * 0.2, Math.max(4.4, cols * 0.034), { warm: 0.9 });
  for (let i = 0; i < 3; i++) {
    const cx = ((cols * (0.18 + i * 0.32) + (phase / TAU) * cols * 0.07) % (cols * 1.1)) - cols * 0.05;
    paintTache(c, cx, rows * (0.28 + (i % 2) * 0.08), cols * 0.13, rows * 0.036, {
      light: 0.54, depth: 0.46, warm: 0.32, seed: 20 + i * 5,
    });
  }

  // Tall, sculptural dramatic Shanshui mountain peaks (far misty range + closer bold peaks).
  const farRidge = (x) => {
    const u = x / cols;
    const p1 = Math.exp(-(((u - 0.36) / 0.16) ** 2)) * 0.34;
    const p2 = Math.exp(-(((u - 0.64) / 0.18) ** 2)) * 0.3;
    return lakeY - rows * (0.12 + p1 + p2 + 0.03 * Math.sin(u * 18));
  };
  const nearRidge = (x) => {
    const u = x / cols;
    const pL = Math.exp(-(((u - 0.16) / 0.14) ** 2)) * 0.36;
    const pR = Math.exp(-(((u - 0.85) / 0.17) ** 2)) * 0.44;
    return lakeY - rows * (0.04 + pL + pR + 0.025 * Math.sin(u * 21 + 1.2));
  };

  paintMountainLayer(c, 0, cols - 1, lakeY, farRidge, { light: 0.56, depth: 0.54, warm: 0.24, lightSide: 1, mistBand: 0.52 });
  paintMountainLayer(c, 0, cols - 1, lakeY, nearRidge, { light: 0.92, depth: 0.92, warm: 0.16, lightSide: 1, mistBand: 0.34 });

  // Calm dark lake with luminous moon reflection column + delicate inverted peaks.
  paintMoonlitWater(c, 0, cols - 1, lakeY, rows * 0.96, phase, {
    moonX, moonSpread: cols * 0.085, ambient: 0.22, warm: 0.16,
  });
  for (let x = 2; x < cols - 2; x += 2) {
    const peakH = Math.max(0, lakeY - nearRidge(x)) * 0.52;
    if (peakH < 2.5) continue;
    for (let dy = 1; dy < peakH; dy += 1.2) {
      const y = lakeY + dy;
      if (y >= rows - 1) break;
      const wobble = Math.sin(dy * 1.5 - phase * 2 + x * 0.12) * 1.1;
      const fade = (1 - dy / peakH) * 0.72;
      if (noise(x * 0.22, y * 0.55) < 0.46) continue;
      deposit(c, x + wobble, y, 1, 0.04, 0.58 * fade, 0.62 * fade, 0.18, 0);
    }
  }
  return DRIFT_WIDE;
}

/** 3. Expertise · Cloud & DevOps — Glowing Sky Lanterns Over Misty Valley. */
function paintMistLanterns(c, phase) {
  const { cols, rows } = c;
  const waterY = rows * 0.76;

  // Low, dark atmospheric pine-covered hills flanking a quiet twilight river.
  const bankRidge = (x) => {
    const u = x / cols;
    const valley = 1 - Math.exp(-(((u - 0.55) / 0.3) ** 2)) * 0.78;
    return waterY - rows * (0.03 + 0.18 * valley + 0.025 * Math.sin(u * 25));
  };
  paintMountainLayer(c, 0, cols - 1, waterY, bankRidge, { light: 0.56, depth: 0.72, warm: 0.12, lightSide: -1, mistBand: 0.42 });
  paintMoonlitWater(c, cols * 0.06, cols * 0.96, waterY, rows * 0.96, phase, {
    moonX: cols * 0.58, moonSpread: cols * 0.14, ambient: 0.2, warm: 0.32,
  });

  // Varying perspective sizes: big glowing foreground lanterns + mid + tiny distant sparks!
  const lanterns = [
    { u: 0.18, v0: 0.52, rx: 3.4, ry: 2.3 },
    { u: 0.32, v0: 0.28, rx: 4.2, ry: 2.8 },
    { u: 0.47, v0: 0.58, rx: 2.6, ry: 1.8 },
    { u: 0.61, v0: 0.24, rx: 5.0, ry: 3.3 },
    { u: 0.73, v0: 0.46, rx: 3.8, ry: 2.5 },
    { u: 0.84, v0: 0.22, rx: 4.5, ry: 3.0 },
    { u: 0.91, v0: 0.54, rx: 2.8, ry: 1.9 },
    { u: 0.67, v0: 0.64, rx: 2.3, ry: 1.6 },
  ];
  const rise = phase / TAU;
  lanterns.forEach((ln, idx) => {
    const v = ((ln.v0 - rise * 0.42 + 1) % 0.64) + 0.1;
    const lx = ln.u * cols + Math.sin(phase * 2 + idx * 1.4) * 1.8;
    const ly = v * rows;
    const glow = Math.min(1, (v - 0.08) * 7, (0.76 - v) * 6);
    if (glow <= 0.06) return;
    paintSkyLantern(c, lx, ly, ln.rx, ln.ry, glow);
    // Warm golden shimmer on the river directly beneath the bigger lanterns.
    if (ln.rx >= 3.4) {
      paintMoonlitWater(c, lx - 6, lx + 6, waterY + 0.5, rows * 0.94, phase, {
        moonX: lx, moonSpread: ln.rx * 0.85, ambient: 0.08, warm: 0.92,
      });
    }
  });
  return DRIFT_WIDE;
}

/** 4. Experience · MultiView IoT — Four Flowing S-Curve Streams & Willow Bank. */
function paintCurrents(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.52;
  const x1 = cols * 0.99;
  const mergeX = cols * 0.8;
  const mergeY = rows * 0.6;
  const poolY = rows * 0.78;

  // Soft weeping willow tendrils framing the upper-right source bank.
  const bankWillow = getCached(c, 'currents-willow', () =>
    growWillowDome(cols, rows, {
      seed: 404,
      forkX: x1,
      forkY: rows * 0.28,
      rxLeft: cols * 0.2,
      rxRight: 4,
      ryUp: rows * 0.22,
      horizonY: rows * 0.62,
      lampX: mergeX,
      lampY: mergeY,
      boughCount: 14,
      strandsPerKnot: 2,
      maxSteps: Math.max(10, Math.floor(rows * 0.34)),
    })
  );
  drawWillowStrands(c, bankWillow, phase);

  // Four graceful, organic S-curving water currents braiding horizontally -> downward into one river!
  const lanes = [
    { sy: 0.22, ctrlX: 0.66, ctrlY: 0.26 },
    { sy: 0.36, ctrlX: 0.64, ctrlY: 0.42 },
    { sy: 0.52, ctrlX: 0.67, ctrlY: 0.56 },
    { sy: 0.68, ctrlX: 0.7, ctrlY: 0.69 },
  ];
  lanes.forEach(({ sy, ctrlX, ctrlY }, idx) => {
    const warm = idx % 2 === 0 ? 0.16 : 0.82;
    for (let s = -2; s <= 2; s++) {
      const off = s * 0.95;
      const sway = Math.sin(phase * 2 + idx * 1.3 + s * 0.5) * 1.6;
      const pts = [
        [x0 + 2, rows * sy + off],
        [cols * ctrlX + sway, rows * ctrlY + off * 0.85],
        [mergeX - 2 + off * 0.4, mergeY + (sy - 0.45) * rows * 0.22],
        [cols * 0.96, rows * 0.66 + off * 0.45 + Math.sin(phase * 2 + s) * 0.8],
      ];
      strokeBezier(c, pts, 56, {
        light: 0.74 + (s === 0 ? 0.26 : 0),
        depth: 0.8 + (s === 0 ? 0.18 : 0),
        warm,
        width: s === 0 ? 2.0 : 1.15,
        pulseFn: (f) => 0.64 + 0.4 * Math.sin(f * 13 - phase * 4 + idx),
      });
    }
  });

  // Luminous confluence vortex & shimmering twilight water below.
  paintTache(c, mergeX, mergeY + 1, cols * 0.055, rows * 0.075, { light: 1, depth: 0.96, warm: 0.94, kind: 1, seed: 51 });
  paintMoonlitWater(c, x0, x1, poolY, rows * 0.95, phase, {
    moonX: mergeX + 2, moonSpread: cols * 0.11, ambient: 0.22, warm: 0.24,
  });
  return DRIFT_RIGHT;
}

/** 5. Experience · EPAM Cloud — Coastal Lighthouse, Sweeping Beam & Moonlit Sea. */
function paintLighthouse(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.53;
  const x1 = cols * 0.98;
  const seaY = rows * 0.72;
  const towerX = cols * 0.83;
  const cliffY = rows * 0.64;
  const lampY = rows * 0.2;

  // Dramatic luminous beam cone sweeping gracefully across the dark night sky!
  const sweep = Math.sin(phase) * 0.26;
  const beamSteps = 48;
  for (let s = 1; s <= beamSteps; s++) {
    const f = s / beamSteps;
    const bx = towerX - f * (cols * 0.34);
    const by = lampY + f * rows * (0.12 + sweep * 0.22);
    const spread = 0.7 + f * rows * 0.16;
    for (let dy = -spread; dy <= spread; dy += 0.6) {
      const edge = 1 - Math.abs(dy) / (spread + 0.5);
      const fade = (1 - f * 0.68) * edge;
      if (fade < 0.12) continue;
      deposit(c, bx, by + dy, -1, 0.22, clamp01(0.55 + 0.45 * fade), clamp01(0.76 * fade), 0.82, 0);
    }
  }

  // Rocky promontory headland + tall, slender cylindrically-shaded stone lighthouse.
  const cliff = (x) => {
    const d = (x - (towerX + 2)) / Math.max(4, cols * 0.14);
    return seaY - Math.max(0, rows * 0.12 * Math.exp(-d * d * 1.5));
  };
  paintMountainLayer(c, cols * 0.66, x1, seaY + 1, cliff, { light: 0.7, depth: 0.86, warm: 0.14, lightSide: -1, mistBand: 0.2 });

  const towerPts = [
    [towerX, cliffY + 2],
    [towerX, (cliffY + lampY) * 0.5],
    [towerX, lampY + 2],
  ];
  paintSculptedLimb(c, towerPts, (f) => Math.max(1.5, cols * (0.023 - 0.009 * f)), { steps: 60, lightSide: -1, tone: 0.98 });

  // Bright lantern gallery & domed cupola + radiant beacon star.
  strokeBezier(c, [[towerX - 3.6, lampY + 2.1], [towerX + 3.6, lampY + 2.1]], 14, { light: 0.9, depth: 0.9, warm: 0.5, width: 1.2 });
  strokeBezier(c, [[towerX - 3.2, lampY - 1.8], [towerX, lampY - 3.6], [towerX + 3.2, lampY - 1.8]], 18, { light: 0.92, depth: 0.92, warm: 0.6, width: 1.3 });
  paintTache(c, towerX, lampY, Math.max(3.0, cols * 0.025), Math.max(1.7, rows * 0.04), {
    light: 1, depth: 1, warm: 1, kind: 1, seed: 61,
  });

  // Shimmering dark sea with crisp vertical beacon reflection & distant harbor lights.
  paintMoonlitWater(c, x0, x1, seaY, rows * 0.95, phase, {
    moonX: towerX - 1.5, moonSpread: cols * 0.075, ambient: 0.26, warm: 0.28, waveAmp: 1.25,
  });
  [[0.61, 0.58], [0.69, 0.54]].forEach(([u, v], idx) => {
    const bob = Math.sin(phase * 2 + idx * 1.8) * 0.35;
    paintSkyLantern(c, u * cols, v * rows + bob, 2.0, 1.3, 0.88);
  });
  return DRIFT_RIGHT;
}

/** 6. Experience · Amco International — Twilight Rain & Expanding Moonlit Ripples. */
function paintRipples(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.53;
  const x1 = cols * 0.98;
  const pondY = rows * 0.52;
  const cx = cols * 0.76;
  const cy = rows * 0.72;

  paintMoon(c, cols * 0.85, rows * 0.2, Math.max(3.6, cols * 0.028), { warm: 0.9, crescent: true });
  paintMoonlitWater(c, x0, x1, pondY, rows * 0.94, phase, {
    moonX: cols * 0.85, moonSpread: cols * 0.07, ambient: 0.16, warm: 0.12,
  });

  // Crisp, vivid slanting twilight rain streaks falling cleanly against black sky.
  const drops = getCached(c, 'ripples-rain', () => {
    const rnd = createRandom(606);
    return Array.from({ length: 64 }, () => [rnd.range(x0 + 2, x1 - 1), rnd(), rnd.range(4.2, 8.5), rnd.range(0.58, 0.96)]);
  });
  const fall = phase / TAU;
  for (let d = 0; d < drops.length; d++) {
    const [dx0, v0, len, br] = drops[d];
    const yHead = rows * 0.08 + ((v0 + fall * 2) % 1) * (pondY - rows * 0.02);
    for (let k = 0; k < len; k++) {
      const f = k / len;
      deposit(c, dx0 - k * 0.34, yHead - k * 0.68, -0.34, -1.36, clamp01(br * (1 - f * 0.52)), clamp01(0.84 * (1 - f * 0.45)), 0.12, 0);
    }
  }

  // Large, bright shimmering concentric ripples expanding across the calm dark pond!
  const centers = [
    { x: cx, y: cy, scale: 1.25, offset: 0 },
    { x: cols * 0.63, y: rows * 0.64, scale: 0.78, offset: 0.33 },
    { x: cols * 0.88, y: rows * 0.8, scale: 0.82, offset: 0.66 },
  ];
  centers.forEach((ct) => {
    for (let r = 0; r < 3; r++) {
      const k = (r / 3 + fall + ct.offset) % 1;
      const rx = cols * 0.15 * ct.scale * (0.14 + 0.86 * k);
      const ry = (rx / ASPECT) * 0.45;
      const fade = (1 - k) * Math.min(1, k * 5);
      const segs = 44;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * TAU;
        const glint = 0.68 + 0.32 * Math.sin(a * 2 - phase * 2);
        deposit(c, ct.x + Math.cos(a) * rx, ct.y + Math.sin(a) * ry, -Math.sin(a) * rx, Math.cos(a) * ry * ASPECT, clamp01((0.58 + 0.44 * fade) * glint), clamp01(0.96 * fade), k < 0.42 ? 0.84 : 0.18, 0);
      }
    }
  });
  return DRIFT_RIGHT;
}

/** 7. Experience · Tomato CV — Sweeping Bonsai Orchard Bough & Luminous Fruit. */
function paintBotanicalVine(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.54;
  const x1 = cols * 0.99;

  // Graceful arched willow/orchard canopy sweeping from the right bank!
  const canopy = getCached(c, 'vine-dome', () =>
    growWillowDome(cols, rows, {
      seed: 707,
      forkX: x1,
      forkY: rows * 0.34,
      rxLeft: cols * 0.42,
      rxRight: cols * 0.06,
      ryUp: rows * 0.24,
      horizonY: rows * 0.82,
      lampX: cols * 0.58,
      lampY: rows * 0.44,
      boughCount: 22,
      strandsPerKnot: 2,
      maxSteps: Math.max(13, Math.floor(rows * 0.42)),
    })
  );
  drawWillowStrands(c, canopy, phase);

  // Sculpted diagonal curved branch arching gracefully upward from right margin (NEVER a straight flat bar!).
  const mainBranch = [
    [x1 + 1, rows * 0.4],
    [cols * 0.89, rows * 0.3],
    [cols * 0.76, rows * 0.24],
    [cols * 0.62, rows * 0.29],
  ];
  paintSculptedLimb(c, mainBranch, (f) => Math.max(1.0, cols * (0.017 - 0.012 * f)), { steps: 60, lightSide: -1, tone: 0.9 });

  // Four plump glowing hanging fruits with delicate optical study frame cycling gently.
  const fruits = [
    [0.64, 0.5, 0.86],
    [0.74, 0.66, 0.62],
    [0.83, 0.46, 0.38],
    [0.91, 0.6, 0.16],
  ];
  const current = Math.floor((phase / TAU) * 4) % fruits.length;
  fruits.forEach(([fu, fv, anchorF], idx) => {
    const sway = (gust(fu * cols * 12, fv * rows * 16, phase) - 0.5) * 1.4;
    const fx = fu * cols + sway;
    const fy = fv * rows;
    const [ax, ay] = bezier(mainBranch, anchorF);
    strokeBezier(c, [[ax, ay], [(ax + fx) * 0.5, (ay + fy) * 0.5], [fx, fy - 1.8]], 14, { light: 0.64, depth: 0.72, warm: 0.18, width: 1 });
    const focused = idx === current;
    const r = Math.max(2.9, cols * 0.025);
    paintTache(c, fx, fy, r, (r / ASPECT) * 1.15, {
      light: focused ? 1 : 0.74, depth: focused ? 0.98 : 0.8, warm: focused ? 0.98 : 0.68, kind: 1, seed: 80 + idx,
    });
    if (focused) {
      const rx = r * 1.85;
      const ry = (r / ASPECT) * 1.95;
      const corners = [
        [[fx - rx, fy - ry + 1.6], [fx - rx, fy - ry], [fx - rx + 2.8, fy - ry]],
        [[fx + rx - 2.8, fy - ry], [fx + rx, fy - ry], [fx + rx, fy - ry + 1.6]],
        [[fx - rx, fy + ry - 1.6], [fx - rx, fy + ry], [fx - rx + 2.8, fy + ry]],
        [[fx + rx - 2.8, fy + ry], [fx + rx, fy + ry], [fx + rx, fy + ry - 1.6]],
      ];
      corners.forEach((pts) => strokeBezier(c, pts, 10, { light: 1, depth: 0.96, warm: 0.96, width: 1 }));
    }
  });
  paintCrispGrass(c, x0, x1, rows * 0.92, rows - 1, phase, cols * 0.65, { density: 0.8 });
  return DRIFT_RIGHT;
}

/** 8. Project · Copy or Keep? — Terraced Shanshui Waterfall & Luminous Mist Pool. */
function paintReflections(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.54;
  const x1 = cols * 0.98;
  const poolY = rows * 0.76;

  // Dramatic sloped misty mountain cliff framing the right edge.
  const cliff = (x) => {
    const u = clamp01((x - x0) / Math.max(1, x1 - x0));
    const peak = Math.exp(-(((u - 0.78) / 0.34) ** 2)) * 0.56;
    return poolY - rows * (0.04 + peak + 0.03 * Math.sin(u * 14));
  };
  paintMountainLayer(c, x0 + 4, x1, poolY, cliff, { light: 0.64, depth: 0.74, warm: 0.14, lightSide: -1, mistBand: 0.36 });

  // Scattered gentle upper streams entering from left, compacting into 3 silky cascading ribbons!
  for (let i = 0; i < 3; i++) {
    const sy = rows * (0.26 + i * 0.1);
    strokeBezier(c, [
      [x0 + 2, sy],
      [cols * 0.68, sy + Math.sin(phase * 2 + i) * 0.9],
      [cols * 0.78 + i * 3.5, rows * (0.28 + i * 0.06)],
    ], 32, {
      light: 0.72, depth: 0.72, warm: 0.28, width: 1.4,
      pulseFn: (f) => 0.62 + 0.38 * Math.sin(f * 10 - phase * 4 + i),
    });
  }

  // Three curved, luminous cascading waterfall curtains pouring into glowing mist!
  const falls = [
    { x: cols * 0.76, y0: rows * 0.32, w: 3.4, curve: -1.8 },
    { x: cols * 0.84, y0: rows * 0.22, w: 4.8, curve: -2.4 },
    { x: cols * 0.91, y0: rows * 0.3, w: 3.0, curve: -1.4 },
  ];
  falls.forEach((fl, idx) => {
    for (let u = -fl.w * 0.5; u <= fl.w * 0.5; u += 0.6) {
      const edge = 1 - Math.abs(u) / (fl.w * 0.58);
      for (let y = fl.y0; y <= poolY + 0.5; y += 0.65) {
        const f = (y - fl.y0) / Math.max(1, poolY - fl.y0);
        const cx = fl.x + u + fl.curve * f * f + Math.sin(y * 0.28 + phase) * 0.3;
        const ripple = 0.62 + 0.38 * Math.sin(y * 0.72 - phase * 5 + u * 1.3 + idx);
        deposit(c, cx, y, fl.curve * 0.05, 1, clamp01((0.7 + 0.34 * ripple) * edge), clamp01((0.84 + 0.16 * f) * edge), f > 0.7 ? 0.82 : 0.2, 0);
      }
    }
    paintTache(c, fl.x + fl.curve, poolY - 0.5, fl.w * 1.6, 2.3, { light: 0.98, depth: 0.92, warm: 0.9, kind: 1, seed: 90 + idx });
  });

  paintMoonlitWater(c, x0, x1, poolY, rows * 0.95, phase, {
    moonX: cols * 0.82, moonSpread: cols * 0.11, ambient: 0.24, warm: 0.28,
  });
  return DRIFT_RIGHT;
}

/** 9. Project · Who Leads? — Twin Sweeping Pines Framing Radiant Full Moonrise. */
function paintDuet(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.52;
  const x1 = cols * 0.98;
  const midX = (x0 + x1) * 0.5;
  const waterY = rows * 0.74;

  // Huge luminous full moon rising right between the twin leaning pines!
  paintMoon(c, midX, rows * 0.35, Math.max(5.4, cols * 0.044), { warm: 0.94 });
  paintMoonlitWater(c, x0, x1, waterY, rows * 0.96, phase, {
    moonX: midX, moonSpread: (x1 - x0) * 0.16, ambient: 0.22, warm: 0.26,
  });

  // Two lush, sculpted windswept Japanese black pines leaning inward (lead & follow).
  const trees = getCached(c, 'duet-pines', () => ({
    left: growPineTree(cols, rows, {
      seed: 901,
      baseX: x0 + (x1 - x0) * 0.1,
      baseY: waterY + 1,
      topX: midX - (x1 - x0) * 0.2,
      topY: rows * 0.22,
      lean: 1,
      spread: (x1 - x0) * 0.24,
      lampX: midX,
      lampY: rows * 0.35,
      warm: 0.16,
    }),
    right: growPineTree(cols, rows, {
      seed: 902,
      baseX: x1 - (x1 - x0) * 0.1,
      baseY: waterY + 1,
      topX: midX + (x1 - x0) * 0.2,
      topY: rows * 0.2,
      lean: -1,
      spread: (x1 - x0) * 0.24,
      lampX: midX,
      lampY: rows * 0.35,
      warm: 0.3,
    }),
  }));
  drawPineTree(c, trees.left, phase, 1);
  drawPineTree(c, trees.right, phase, -1);
  // Repaint the moon core softly so it glows cleanly between the two crowns!
  paintMoon(c, midX, rows * 0.35, Math.max(5.4, cols * 0.044), { warm: 0.94 });
  return DRIFT_RIGHT;
}

/** 10. Project · ForgeTask — Graceful Torii Sanctuary Arch & Diagonal Moonbeams. */
function paintCathedral(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.53;
  const x1 = cols * 0.98;
  const cx = x0 + (x1 - x0) * 0.44;
  const groundY = rows * 0.78;
  const span = (x1 - x0) * 0.34;
  const topY = rows * 0.28;

  // Sweeping diagonal shafts of bright moonlight pouring cleanly through the arch!
  for (let ray = -2; ray <= 2; ray++) {
    const rx0 = cx + ray * (span * 0.28) - cols * 0.09;
    const rx1 = cx + ray * (span * 0.38) + cols * 0.08;
    const pulse = 0.74 + 0.26 * Math.sin(phase * 2 + ray * 1.1);
    strokeBezier(c, [[rx0, rows * 0.06], [(rx0 + rx1) * 0.5, (topY + groundY) * 0.5], [rx1, groundY + 3]], 48, {
      light: 0.78 * pulse, depth: 0.62 * pulse, warm: 0.88, width: 3.2,
    });
  }

  // Graceful, sleek sanctuary archway (calligraphic timber strokes — NO chunky block pillars!).
  strokeBezier(c, [[cx - span * 0.56, groundY + 1], [cx - span * 0.52, topY + 2]], 44, {
    light: 0.86, depth: 0.92, warm: 0.42, width: 2.2,
  });
  strokeBezier(c, [[cx + span * 0.56, groundY + 1], [cx + span * 0.52, topY + 2]], 44, {
    light: 0.84, depth: 0.9, warm: 0.42, width: 2.2,
  });

  // Iconic wide-winged curved kasagi roof + secondary nuki tie-beam + central tablet.
  const kasagi = [
    [cx - span * 1.04, topY - 2.2],
    [cx - span * 0.36, topY + 1.4],
    [cx + span * 0.36, topY + 1.4],
    [cx + span * 1.04, topY - 2.2],
  ];
  strokeBezier(c, kasagi, 60, { light: 0.98, depth: 0.98, warm: 0.72, width: 2.4 });
  strokeBezier(c, kasagi.map(([x, y]) => [x, y + 1.3]), 56, { light: 0.76, depth: 0.84, warm: 0.4, width: 1.4 });
  strokeBezier(c, [[cx - span * 0.8, topY + 4.8], [cx, topY + 5.0], [cx + span * 0.8, topY + 4.8]], 46, {
    light: 0.84, depth: 0.88, warm: 0.5, width: 1.5,
  });
  strokeBezier(c, [[cx, topY + 1.4], [cx, topY + 5.0]], 10, { light: 0.92, depth: 0.9, warm: 0.8, width: 1.8 });

  // Asymmetric weeping willow bough arching softly from the right corner (like Hero Willow).
  const willow = getCached(c, 'cathedral-willow', () =>
    growWillowDome(cols, rows, {
      seed: 1001,
      forkX: x1 + 1,
      forkY: rows * 0.36,
      rxLeft: (x1 - x0) * 0.36,
      rxRight: 4,
      ryUp: rows * 0.26,
      horizonY: groundY - 2,
      lampX: cx,
      lampY: rows * 0.42,
      boughCount: 16,
      strandsPerKnot: 2,
      maxSteps: Math.max(12, Math.floor(rows * 0.42)),
    })
  );
  drawWillowStrands(c, willow, phase);

  // Quiet mirror water & crisp 2-row meadow edge.
  paintMoonlitWater(c, x0, x1, groundY, rows * 0.93, phase, {
    moonX: cx, moonSpread: span * 0.52, ambient: 0.2, warm: 0.38,
  });
  paintCrispGrass(c, x0, x1, rows * 0.91, rows - 1, phase, cx, { density: 0.82 });
  return DRIFT_RIGHT;
}

/** 11. Project · Hack2Dawn — Tall Ship with Billowing Silk Sail on Moonlit Sea. */
function paintSilkBanner(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.53;
  const x1 = cols * 0.98;
  const seaY = rows * 0.72;
  const mastX = cols * 0.72;
  const topY = rows * 0.14;
  const sailBot = seaY - 3.2;
  const sailW = (x1 - x0) * 0.52;
  const bob = Math.sin(phase * 2) * 0.5;

  // Radiant crescent moon & calm dark sea with sparkling wake.
  paintMoon(c, cols * 0.91, rows * 0.2, Math.max(3.6, cols * 0.028), { warm: 0.92, crescent: true });
  paintMoonlitWater(c, x0, x1, seaY, rows * 0.96, phase, {
    moonX: mastX + sailW * 0.28, moonSpread: sailW * 0.52, ambient: 0.24, warm: 0.26, waveAmp: 1.3,
  });

  // Sculpted graceful crescent wooden hull + bowsprit riding the swells.
  const hull = [
    [mastX - sailW * 0.48, seaY - 2.0 + bob],
    [mastX - sailW * 0.14, seaY + 1.4 + bob],
    [mastX + sailW * 0.36, seaY + 1.4 + bob],
    [mastX + sailW * 0.68, seaY - 2.2 + bob],
  ];
  paintSculptedLimb(c, hull, (f) => Math.max(1.3, 2.4 * Math.sin(f * Math.PI)), { steps: 54, lightSide: -1, tone: 0.94 });
  strokeBezier(c, [[mastX + sailW * 0.62, seaY - 1.8 + bob], [mastX + sailW * 0.88, seaY - 4.4 + bob]], 16, {
    light: 0.82, depth: 0.84, warm: 0.42, width: 1.2,
  });

  // Slender flexing main mast + forestay rigging + glowing masthead lantern.
  const flex = (gust(mastX * 12, topY * 20, phase) - 0.5) * 1.8;
  strokeBezier(c, [
    [mastX, seaY - 0.4 + bob],
    [mastX + flex * 0.4, (topY + seaY) * 0.5 + bob],
    [mastX + flex, topY + bob],
  ], 38, { light: 0.92, depth: 0.94, warm: 0.5, width: 1.5 });
  strokeBezier(c, [[mastX + flex, topY + 1 + bob], [mastX - sailW * 0.42, seaY - 1.8 + bob]], 30, {
    light: 0.52, depth: 0.54, warm: 0.18, width: 1,
  });
  paintTache(c, mastX + flex, topY - 0.6 + bob, 2.1, 1.3, { light: 1, depth: 1, warm: 1, kind: 1, seed: 111 });

  // Lush billowing multi-strand curved sail catching bright moonlight on its windward belly!
  const ribs = 28;
  for (let r = 0; r < ribs; r++) {
    const v = r / (ribs - 1);
    const sy = topY + 1.4 + v * (sailBot - topY - 1.4) + bob;
    const isBatten = r % 6 === 0;
    const archReach = sailW * (0.38 + 0.62 * Math.sin(v * Math.PI * 0.84 + 0.16));
    const steps = 30;
    let prevX = mastX + flex * (1 - v);
    let prevY = sy;
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const wind = gust((mastX + u * archReach) * 14, sy * 20, phase);
      const belly = Math.sin(u * Math.PI) * (sailW * 0.24 * Math.sin(v * Math.PI) + (wind - 0.5) * 3.0);
      const nx = mastX + flex * (1 - u) + u * archReach + belly * 0.55;
      const ny = sy - Math.sin(u * Math.PI) * 1.4 + Math.sin(u * 4.5 - phase * 2 + v * 1.2) * 0.45 * u;
      // Chiaroscuro across the curved belly of the sail (bright lit crest, soft twilight trailing edge).
      const crest = Math.sin(u * Math.PI * 0.88 + 0.1);
      const lit = clamp01((isBatten ? 0.94 : 0.48 + 0.52 * crest) * (0.78 + 0.34 * wind));
      const d = clamp01((0.94 - 0.22 * u) * (isBatten ? 1.06 : 0.92));
      deposit(c, nx, ny, (nx - prevX) * 0.7, (ny - prevY) * ASPECT + 0.55 * (u - 0.4), lit, d, isBatten ? 0.86 : 0.2 + 0.48 * crest, 0);
      prevX = nx;
      prevY = ny;
    }
  }
  return DRIFT_RIGHT;
}

/** 12. Project · In & Out — Moonlit Archipelago & Glowing Maritime Routes. */
function paintHarbor(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.53;
  const x1 = cols * 0.98;
  const seaY = rows * 0.58;
  const moonX = cols * 0.76;

  paintMoon(c, moonX, rows * 0.22, Math.max(4.6, cols * 0.038), { warm: 0.94 });

  // Sculptural coastal islands rising cleanly above the horizon.
  const islands = (x) => {
    const u = (x - x0) / Math.max(1, x1 - x0);
    const a = Math.exp(-(((u - 0.2) / 0.15) ** 2)) * 0.2;
    const b = Math.exp(-(((u - 0.82) / 0.18) ** 2)) * 0.25;
    return seaY - rows * (0.015 + a + b + 0.018 * Math.sin(u * 18));
  };
  paintMountainLayer(c, x0, x1, seaY, islands, { light: 0.78, depth: 0.88, warm: 0.2, lightSide: -1, mistBand: 0.26 });

  // Quiet dark sea with vivid moonlight column.
  paintMoonlitWater(c, x0, x1, seaY, rows * 0.95, phase, {
    moonX, moonSpread: cols * 0.075, ambient: 0.2, warm: 0.2,
  });

  // Bright sweeping maritime beacon arcs curving from the central harbor to island ports!
  const ports = [
    [0.57, 0.68], [0.6, 0.81], [0.67, 0.89],
    [0.95, 0.67], [0.93, 0.8], [0.87, 0.89],
  ];
  ports.forEach(([pu, pv], idx) => {
    const px = pu * cols;
    const py = pv * rows;
    const midX = (moonX + px) * 0.5;
    const midY = (seaY + py) * 0.5 - rows * 0.045;
    strokeBezier(c, [[moonX, seaY + 1], [midX, midY], [px, py]], 32, {
      light: 0.88, depth: 0.88, warm: idx % 2 ? 0.86 : 0.24, width: 1.4,
      pulseFn: (f) => 0.64 + 0.4 * Math.sin(f * 10 - phase * 4 + idx),
    });
    paintTache(c, px, py, 2.5, 1.4, { light: 1, depth: 0.96, warm: 0.96, kind: 1, seed: 120 + idx });
  });
  return DRIFT_RIGHT;
}

/** 13. Project · Connect the Schools — Giverny Arched Bridge & Hero-Style Willow. */
function paintJapaneseBridge(c, phase) {
  const { cols, rows } = c;
  const x0 = cols * 0.52;
  const x1 = cols * 0.99;
  const span = x1 - x0;
  const midX = (x0 + x1) * 0.5;
  const bankY = rows * 0.63;
  const archH = rows * 0.2;
  const waterY = rows * 0.67;

  // Calm dark Giverny pond underneath with moonlight reflection.
  paintMoonlitWater(c, x0, x1, waterY, rows * 0.96, phase, {
    moonX: midX, moonSpread: span * 0.2, ambient: 0.22, warm: 0.18,
  });

  // One grand, lush domed weeping willow sweeping from the right bank (Hero Willow DNA!)
  // plus a softer weeping canopy framing the left bank.
  const willows = getCached(c, 'bridge-willows', () => ({
    right: growWillowDome(cols, rows, {
      seed: 1301,
      forkX: x1,
      forkY: rows * 0.36,
      rxLeft: span * 0.44,
      rxRight: 4,
      ryUp: rows * 0.3,
      horizonY: waterY + 1,
      lampX: midX,
      lampY: rows * 0.44,
      boughCount: 22,
      strandsPerKnot: 2,
      maxSteps: Math.max(14, Math.floor(rows * 0.46)),
    }),
    left: growWillowDome(cols, rows, {
      seed: 1302,
      forkX: x0,
      forkY: rows * 0.42,
      rxLeft: 4,
      rxRight: span * 0.28,
      ryUp: rows * 0.22,
      horizonY: waterY + 1,
      lampX: midX,
      lampY: rows * 0.44,
      boughCount: 14,
      strandsPerKnot: 2,
      maxSteps: Math.max(11, Math.floor(rows * 0.36)),
    }),
  }));
  drawWillowStrands(c, willows.left, phase);
  drawWillowStrands(c, willows.right, phase);

  // High, graceful arched Japanese timber bridge — pure calligraphic curves (ZERO bark noise!).
  const deck = [
    [x0 + span * 0.06, bankY],
    [x0 + span * 0.34, bankY - archH],
    [x0 + span * 0.66, bankY - archH],
    [x1 - span * 0.06, bankY],
  ];
  const rail = deck.map(([x, y]) => [x, y - rows * 0.075]);
  strokeBezier(c, deck, 56, { light: 0.94, depth: 0.96, warm: 0.68, width: 2.1 });
  strokeBezier(c, rail, 52, { light: 0.98, depth: 0.94, warm: 0.88, width: 1.4 });
  for (let p = 1; p < 9; p++) {
    const f = p / 9;
    const [dx, dy] = bezier(deck, f);
    const [rx, ry] = bezier(rail, f);
    strokeBezier(c, [[dx, dy], [rx, ry]], 6, { light: 0.78, depth: 0.82, warm: 0.5, width: 1 });
  }

  // Shimmering inverted mirror reflection of the arch in the dark pond below!
  const mirrored = deck.map(([x, y]) => [x + Math.sin(phase * 2 + x * 0.2) * 0.85, waterY + (waterY - y) * 0.72]);
  strokeBezier(c, mirrored, 48, {
    light: 0.58, depth: 0.6, warm: 0.38, width: 1.5,
    pulseFn: (f) => 0.52 + 0.48 * Math.sin(f * 14 - phase * 3),
  });

  // Floating luminous lotus beneath the arch + twin glowing fireflies crossing!
  paintLotus(c, x0 + span * 0.36, rows * 0.84, 4.2, phase, 131);
  const cross = (phase / TAU) % 1;
  const [mx, my] = bezier(rail, cross);
  const [mx2, my2] = bezier(rail, 1 - cross);
  paintTache(c, mx, my - 0.5, 2.4, 1.5, { light: 1, depth: 1, warm: 1, kind: 1, seed: 133 });
  paintTache(c, mx2, my2 - 0.5, 2.2, 1.4, { light: 0.94, depth: 0.92, warm: 0.32, kind: 1, seed: 134 });
  return DRIFT_RIGHT;
}

/** 14. Contact / Footer — Quiet Crescent Moon, High Clouds & Crisp Meadow Edge. */
function paintStarlight(c, phase) {
  const { cols, rows } = c;
  const moonX = cols * 0.89;
  paintMoon(c, moonX, rows * 0.16, Math.max(3.6, cols * 0.028), { warm: 0.92, crescent: true });
  for (let i = 0; i < 3; i++) {
    const cx = cols * (0.18 + i * 0.3) + Math.sin(phase + i) * 2.5;
    paintTache(c, cx, rows * (0.14 + (i % 2) * 0.05), cols * 0.11, rows * 0.034, {
      light: 0.46, depth: 0.46, warm: 0.28, seed: 140 + i,
    });
  }
  paintCrispGrass(c, 0, cols - 1, rows * 0.92, rows - 1, phase, moonX, { density: 0.86 });
  return DRIFT_WIDE;
}

export const MONET_SCENES = {
  nympheas: (c, phase) => paintNympheas(c, phase),
  horizons: (c, phase) => paintHorizons(c, phase),
  mistLanterns: (c, phase) => paintMistLanterns(c, phase),
  currents: (c, phase) => paintCurrents(c, phase),
  mistLanternsRight: (c, phase) => paintLighthouse(c, phase),
  ripples: (c, phase) => paintRipples(c, phase),
  vine: (c, phase) => paintBotanicalVine(c, phase),
  reflections: (c, phase) => paintReflections(c, phase),
  duet: (c, phase) => paintDuet(c, phase),
  cathedral: (c, phase) => paintCathedral(c, phase),
  harbor: (c, phase) => paintHarbor(c, phase),
  bridge: (c, phase) => paintJapaneseBridge(c, phase),
  sail: (c, phase) => paintSilkBanner(c, phase),
  starlight: (c, phase) => paintStarlight(c, phase),
};

/**
 * Render one frame of a Monet/Willow-sister scene (optionally cross-fading from
 * `fromId` while `blend` goes 0 -> 1) into `(glyphs, swatches)` buffers.
 * Returns drawn cells.
 */
export function renderMonet(canvas, sceneId, time, glyphs, swatches, mask = null, fromId = null, blend = 1) {
  const phase = ((time % MONET_LOOP_S) / MONET_LOOP_S) * TAU;
  const paintTo = MONET_SCENES[sceneId] || MONET_SCENES.nympheas;
  clearCanvas(canvas);
  const drifters = paintTo(canvas, phase);

  // Smooth impressionist cross-fade between scenes.
  if (fromId && fromId !== sceneId && blend < 1 && MONET_SCENES[fromId]) {
    const e = blend * blend * (3 - 2 * blend);
    const prevHits = new Float32Array(canvas.hits);
    const prevLight = new Float32Array(canvas.light);
    const prevDepth = new Float32Array(canvas.depth);
    const prevDirX = new Float32Array(canvas.dirX);
    const prevDirY = new Float32Array(canvas.dirY);
    const prevWarm = new Float32Array(canvas.warm);
    const prevKind = new Uint8Array(canvas.kind);

    clearCanvas(canvas);
    MONET_SCENES[fromId](canvas, phase);
    for (let i = 0; i < canvas.total; i++) {
      const a = 1 - e;
      const b = e;
      canvas.hits[i] = canvas.hits[i] * a + prevHits[i] * b;
      canvas.light[i] = canvas.light[i] * a + prevLight[i] * b;
      canvas.depth[i] = canvas.depth[i] * a + prevDepth[i] * b;
      canvas.dirX[i] = canvas.dirX[i] * a + prevDirX[i] * b;
      canvas.dirY[i] = canvas.dirY[i] * a + prevDirY[i] * b;
      canvas.warm[i] = canvas.warm[i] * a + prevWarm[i] * b;
      canvas.kind[i] = b > 0.5 ? prevKind[i] : canvas.kind[i];
    }
  }

  resolveCanvas(canvas, glyphs, swatches, mask, phase, drifters);
  let drawn = 0;
  for (let i = 0; i < glyphs.length; i++) if (glyphs[i]) drawn++;
  return drawn;
}
