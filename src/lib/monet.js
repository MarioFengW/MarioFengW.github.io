// Willow-sister generative impressionist ASCII art engine.
// Matches the Hero Willow's exact calligraphic brushstroke grammar, organic
// grain, z-sorted wind-rippled canopy physics (gust), sculpted cylindrical 3D
// shading, high-contrast moonlight chiaroscuro, and single-draw-call WebGL2
// sprite atlas pipeline. Pure functions only (no DOM).
import { lattice } from './nebula';
import { mixRgb } from './asciiShader';
import results from '../data/results.json';
import { createRandom, gust, LOOP_S, WILLOW_GLYPHS } from './willow';

const drivePath = results.drive;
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

// The "willow" palette of the wallpaper (see WILLOW_PALETTES). Cool strokes run from deep
// leaf to frost; warm ones from bark to straw, with amber in between.
export const MONET_PALETTES = {
  dark: {
    light: false,
    shadow: [128, 148, 174],
    mist: [130, 129, 125],
    water: [128, 148, 174],
    lilac: [163, 182, 208],
    earth: [230, 207, 174],
    blossom: [213, 223, 240],
    moon: [230, 207, 174],
    straw: [220, 174, 102],
    grass: [169, 204, 147],
    signal: [220, 174, 102],
    core: [230, 207, 174],
    ink: [230, 207, 174],
  },
  light: {
    light: true,
    shadow: [70, 92, 122],
    mist: [104, 103, 100],
    water: [70, 92, 122],
    lilac: [47, 102, 148],
    earth: [108, 82, 48],
    blossom: [55, 80, 127],
    moon: [108, 82, 48],
    straw: [128, 84, 15],
    grass: [53, 104, 45],
    signal: [128, 84, 15],
    core: [108, 82, 48],
    ink: [108, 82, 48],
  },
};

const TONES = 10;     // light ramp per hue family
const DIMS = 4;       // depth/alpha steps per tone
const WARM_BANDS = 2; // 0 = cool willow/twilight, 1 = warm moonlight/blossom
const STRUCT_TONES = 8;
export const STRUCT_SWATCH = WARM_BANDS * TONES * DIMS;
const GRASS_SWATCH = STRUCT_SWATCH + STRUCT_TONES;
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
  const dark = mixRgb(p.mist, p.earth, 0.4);
  if (light < 0.4) return mixRgb(dark, p.earth, light / 0.4);
  if (light < 0.72) return mixRgb(p.earth, p.blossom, (light - 0.4) / 0.32);
  return mixRgb(p.blossom, p.straw, (light - 0.72) / 0.28);
}

/** Cool and warm ramps (tone x depth), the ramp of solid things, and grass (depth only). */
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
    const fg = mixRgb(p.mist, p.ink, 0.34 + 0.66 * k);
    out.push({ fg, a: 0.26 + 0.72 * k, bg: fg, ba: 0.08 * k });
  }
  for (let dim = 0; dim < DIMS; dim++) out.push({ fg: p.grass, a: 0.26 + (0.7 * dim) / (DIMS - 1), bg: p.grass, ba: 0.03 });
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
      const strength = lk * 0.74 + light[i] * 0.38;
      swatches[i] = warm[i] > 0.5 ? pickSwatch(light[i], strength, 1) : GRASS_SWATCH + Math.min(DIMS - 1, Math.floor(clamp01(strength) * DIMS));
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

// -------------------------------------------------- Landscapes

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

// ------------------------------------------------ Project scenes: each one shows its project
//
// They are laid out on a square stage 100 units wide, so shapes keep their proportions on
// any screen. `X` and `Y` turn stage units into cells; one unit is `s` columns or `s / ASPECT` rows.

function stage(c) {
  const x0 = c.cols * 0.555;
  const s = Math.min((c.cols * 0.425) / 100, (c.rows * 0.86 * ASPECT) / 100);
  const left = x0 + (c.cols * 0.425 - 100 * s) / 2;
  const top = c.rows * 0.53 - (50 * s) / ASPECT;
  return { s, X: (u) => left + u * s, Y: (v) => top + (v * s) / ASPECT };
}

/** Solid block lit from the left, in the willow trunk's shading. */
function block(c, st, u, v, w, h, tone = 1) {
  const [x0, x1, y0, y1] = [st.X(u), st.X(u + w), st.Y(v), st.Y(v + h)].map(Math.round);
  for (let y = y0; y < Math.max(y1, y0 + 1); y++) {
    for (let x = x0; x < Math.max(x1, x0 + 1); x++) {
      const across = (x - x0) / Math.max(1, x1 - x0);
      depositBark(c, x, y, tone * (0.95 - 0.55 * across) * (0.62 + 0.55 * noise(x * 0.3 + 5, y * 0.4)));
    }
  }
}

/** Solid ball or wheel. */
function ball(c, st, u, v, r, tone = 1) {
  const [cx, cy, rx, ry] = [st.X(u), st.Y(v), r * st.s, (r * st.s) / ASPECT];
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      depositBark(c, x, y, tone * clamp01(0.62 - 0.36 * nx - 0.3 * ny) * (0.72 + 0.4 * noise(x * 0.3, y * 0.4)));
    }
  }
}

/** Bright stroke through stage points. */
function rule(c, st, points, { light = 0.86, depth = 0.92, warm = 0.1, width = 1.2, ...rest } = {}) {
  const cells = points.map(([u, v]) => [st.X(u), st.Y(v)]);
  for (let i = 1; i < cells.length; i++) {
    const steps = Math.max(2, Math.ceil(Math.hypot(cells[i][0] - cells[i - 1][0], cells[i][1] - cells[i - 1][1]) * 1.6));
    strokeBezier(c, [cells[i - 1], cells[i]], steps, { light, depth: depth * 1.4, warm, width, ...rest });
  }
}

const frameOf = (u, v, w, h) => [[u, v], [u + w, v], [u + w, v + h], [u, v + h], [u, v]];

/** Flat lit panel (a window, a card, a memory page). */
function panel(c, st, u, v, w, h, { light = 0.8, depth = 0.95, warm = 0.9, kind = 1 } = {}) {
  const [x0, x1, y0, y1] = [st.X(u), st.X(u + w), st.Y(v), st.Y(v + h)].map(Math.round);
  for (let y = Math.max(0, y0); y < Math.min(c.rows, Math.max(y1, y0 + 1)); y++) {
    for (let x = Math.max(0, x0); x < Math.min(c.cols, Math.max(x1, x0 + 1)); x++) {
      c.hits[y * c.cols + x] = 0; // panels sit in front of what is already there
      if (depth <= 0) continue;
      deposit(c, x, y, 1, 0, clamp01(light * (0.8 + 0.35 * noise(x * 0.4, y * 0.6))), depth, warm, kind);
    }
  }
}

const ease = (v) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};

// 16 of 40 pages survive; the rest of the memory is left empty.
const PAGES = [0, 3, 4, 9, 11, 14, 17, 18, 22, 25, 27, 30, 31, 34, 37, 39].map((slot, i) => ({
  from: [slot % 8, Math.floor(slot / 8)],
  to: [i % 8, Math.floor(i / 8)],
  wait: i / 16,
}));

/** Amco: one campaign turns into a stream of letters. */
function paintMail(c, phase) {
  const st = stage(c);
  const letters = Array.from({ length: 11 }, (_, i) => {
    const f = ((phase / TAU) * 2 + i / 11) % 1;
    const a = -Math.PI / 2 + (((i * 7) % 11) / 10 - 0.5) * 2.1;
    const r = 14 + 74 * f;
    return { f, u: 50 + r * Math.cos(a), v: 88 + r * Math.sin(a), w: 7 + 15 * f };
  }).sort((p, q) => p.f - q.f);
  letters.forEach(({ f, u, v, w }) => {
    const h = w * 0.64;
    const fade = ease(f / 0.12) * ease((1 - f) / 0.16);
    const [x, y] = [u - w / 2, v - h / 2];
    if (fade < 0.2) return;
    panel(c, st, x, y, w, h, { depth: 0 });
    rule(c, st, frameOf(x, y, w, h), { light: 0.55 + 0.4 * f, depth: fade, width: 1 });
    rule(c, st, [[x, y], [u, y + h * 0.55], [x + w, y]], { light: 0.95, depth: fade, warm: 0.95, width: 1 });
  });
  block(c, st, 34, 86, 32, 11, 0.95);
  panel(c, st, 38, 88.5, 24, 2.4, { depth: 0 }); // the slot they come out of
  return null;
}

/** Copy or Keep? The pages that survive leave a memory full of holes and pack together below. */
function paintPages(c, phase) {
  const st = stage(c);
  const t = phase / TAU;
  const at = (col, row) => [6 + col * 11.2, 8 + row * 10.4];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const [u, v] = at(col, row);
      rule(c, st, frameOf(u, v, 9, 7.6), { light: 0.34, depth: 0.42, width: 1 });
    }
  }
  rule(c, st, frameOf(3.5, 71, 92.5, 25), { light: 0.8, width: 1 });
  const fade = ease((1 - t) / 0.06) * ease(t / 0.06);
  PAGES.forEach(({ from, to, wait }) => {
    const k = ease((t - 0.14 - wait * 0.34) / 0.18);
    const [u0, v0] = at(...from);
    const [u1, v1] = [6 + to[0] * 11.2, 74 + to[1] * 10.4];
    panel(c, st, u0 + (u1 - u0) * k, v0 + (v1 - v0) * k, 9, 7.6, { light: 0.62 + 0.36 * k, depth: 0.95 * fade, warm: k > 0.5 ? 0.95 : 0.1 });
  });
  return null;
}

/** One robot of "Who Leads?": a wheeled base and an arm that ends at the bar. */
function paintRobot(c, st, u, grip, side) {
  block(c, st, u - 10, 68, 20, 11, 1);
  block(c, st, u - 7, 64.5, 14, 4, 0.8);
  ball(c, st, u - 6, 80.5, 3.6, 0.75);
  ball(c, st, u + 6, 80.5, 3.6, 0.75);
  const elbow = [u - side * 7, 45];
  rule(c, st, [[u, 64], elbow, [grip[0], grip[1] - 3]], { light: 0.96, depth: 1, width: 2.6 });
  ball(c, st, elbow[0], elbow[1], 2.4, 1.1);
  [-2.4, 2.4].forEach((d) => rule(c, st, [[grip[0] + d, grip[1] - 3], [grip[0] + d, grip[1] + 2]], { light: 1, width: 1 }));
}

/** Who Leads? Two robots carry one bar past a column. */
function paintCarry(c, phase) {
  const st = stage(c);
  const move = 4 * Math.sin(phase);
  const tilt = 1.6 * Math.sin(phase * 2);
  paintMoon(c, st.X(50), st.Y(16), 8 * st.s, { warm: 0.94 });
  // The column they have to go around, behind the bar.
  for (let v = 30; v < 79; v += ASPECT / st.s) {
    for (let u = 40; u < 60; u += 1 / st.s) {
      const edge = (u - 40) / 20;
      deposit(c, st.X(u), st.Y(v), 0, 1, 0.5 - 0.3 * edge, 0.66 - 0.22 * edge, 0.1, 0);
    }
  }
  paintMoonlitWater(c, st.X(0), st.X(100), st.Y(85), st.Y(99), phase, { moonX: st.X(50), moonSpread: 14 * st.s, ambient: 0.24, warm: 0.2 });
  const [left, right] = [[27 + move, 52 + tilt], [73 + move, 52 - tilt]];
  for (let o = -1; o <= 1; o++) {
    rule(c, st, [[left[0] - 5, left[1] + o * 1.3], [right[0] + 5, right[1] + o * 1.3]], { light: 0.92, depth: 1, warm: 1, width: 1.4 });
  }
  paintRobot(c, st, 17 + move, left, 1);
  paintRobot(c, st, 83 + move, right, -1);
  return DRIFT_RIGHT;
}

/** AutoSDV: the path the car recorded, with the car going along it. */
function paintDrive(c, phase) {
  const st = stage(c);
  // Recorded x and y in metres; the stage is 43 m wide, as in the figure of the results.
  const at = ([x, y]) => [(y + 14) * (100 / 43), 10 + (x + 9) * (100 / 43)];
  const n = drivePath.length;
  const head = (phase / TAU) * 1.12;
  for (let i = 1; i < n; i++) {
    const speed = drivePath[i][2] / 3.5;
    const passed = i / n <= head;
    const near = passed ? Math.exp(-(((head - i / n) / 0.07) ** 2)) : 0;
    rule(c, st, [at(drivePath[i - 1]), at(drivePath[i])], {
      light: passed ? 0.66 + 0.34 * near : 0.34,
      depth: passed ? 0.95 : 0.62,
      warm: passed && speed > 0.45 ? 0.95 : 0.1,
      width: 1.6 + 2 * speed,
    });
  }
  const [u, v] = at(drivePath[Math.min(n - 1, Math.floor(head * n))]);
  ball(c, st, u, v, 3.4, 1.3);
  return null;
}

/** ForgeTask: a task board where one card moves to the last column. */
function paintBoard(c, phase) {
  const st = stage(c);
  const t = phase / TAU;
  const col = (i) => 4 + i * 32;
  for (let i = 0; i < 3; i++) {
    rule(c, st, frameOf(col(i), 8, 28, 82), { light: 0.72, width: 1 });
    block(c, st, col(i) + 1, 9.5, 26.5, 6, i === 2 ? 1.1 : 0.7);
  }
  const card = (u, v, done) => {
    panel(c, st, u, v, 22, 13, { light: done ? 0.95 : 0.5, depth: done ? 1 : 0.7, warm: done ? 1 : 0.1, kind: 0 });
    if (done) rule(c, st, [[u + 7, v + 6], [u + 10, v + 9.5], [u + 16, v + 3]], { light: 0.1, depth: 0.5, warm: 0, width: 1.4 });
  };
  [22, 39, 56].forEach((v) => card(col(0) + 3, v, false));
  card(col(1) + 3, 22, false);
  [22, 39].forEach((v) => card(col(2) + 3, v, true));
  const k = ease((t - 0.2) / 0.3) - ease((t - 0.86) / 0.12);
  card(col(1) + 3 + 32 * k, 39 + 17 * k - 7 * Math.sin(Math.PI * k), k > 0.6);
  return null;
}

// Half width of the pawn below its head, as [height, half width] corners.
const PAWN = [[43, 5], [45, 5], [45.1, 15], [49, 15], [49.1, 6], [56, 6.5], [66, 10], [72, 16], [72.1, 21], [77, 21], [77.1, 27], [86, 27]];

function pawnHalf(v) {
  if (v < 43) return 11.5 * Math.sqrt(Math.max(0, 1 - ((v - 32) / 11.5) ** 2));
  const j = Math.max(1, PAWN.findIndex(([pv]) => pv >= v));
  const [[v0, h0], [v1, h1]] = [PAWN[j - 1], PAWN[j]];
  return h0 + ((h1 - h0) * (v - v0)) / (v1 - v0);
}

/** Hack2Dawn: the club's pawn in front of the rising sun. */
function paintPawnDawn(c, phase) {
  const st = stage(c);
  paintMoon(c, st.X(50), st.Y(46), 27 * st.s, { warm: 1 });
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    const far = i % 2 ? 41 : 47;
    const ray = [33, far].map((r) => [50 + r * Math.cos(a), 46 + r * Math.sin(a)]);
    rule(c, st, ray, { light: 0.65 + 0.25 * Math.sin(phase * 2 + i * 1.3), warm: 1, width: 1.6 });
  }
  paintMoonlitWater(c, st.X(0), st.X(100), st.Y(87), st.Y(99), phase, { moonX: st.X(50), moonSpread: 26 * st.s, ambient: 0.26, warm: 0.6 });
  // An empty edge around the pawn keeps its outline clear against the sun.
  for (let y = Math.max(0, Math.round(st.Y(18))); y <= Math.min(c.rows - 1, st.Y(85.5)); y++) {
    const w = pawnHalf(((y - st.Y(0)) * ASPECT) / st.s);
    for (let x = Math.round(st.X(48 - w)); x <= st.X(52 + w); x++) {
      const u = (x - st.X(50)) / st.s;
      if (x >= 0 && x < c.cols) c.hits[y * c.cols + x] = 0;
      if (w > 0 && Math.abs(u) <= w) depositBark(c, x, y, clamp01(0.58 - (0.42 * u) / w) * (0.7 + 0.42 * noise(x * 0.3, y * 0.4)));
    }
  }
  return DRIFT_RIGHT;
}

/** In & Out: a truck that takes boxes of food through the night. */
function paintTruck(c, phase) {
  const st = stage(c);
  const bump = 0.5 * Math.sin(phase * 6);
  paintMoon(c, st.X(80), st.Y(16), 7 * st.s, { warm: 0.9, crescent: true });
  const hills = (x) => st.Y(70) - (st.s / ASPECT) * (12 + 9 * Math.sin((x / c.cols) * 21) + 5 * Math.sin((x / c.cols) * 47));
  paintMountainLayer(c, st.X(0), st.X(100), st.Y(74), hills, { light: 0.46, depth: 0.5, warm: 0.1, mistBand: 0.5 });
  panel(c, st, 6, 33, 58, 41, { depth: 0 }); // nothing shows through the truck
  rule(c, st, frameOf(6, 33 + bump, 57, 39), { light: 0.96, depth: 1, width: 1.6 });
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) panel(c, st, 10 + i * 13, 38 + row * 17 + bump, 10, 13, { light: 0.86, warm: 1, kind: 0 });
  }
  block(c, st, 65, 46 + bump, 17, 27, 1.05);
  block(c, st, 82, 57 + bump, 12, 16, 0.95);
  panel(c, st, 70, 49 + bump, 9.5, 9, { light: 0.95, warm: 0.1, kind: 0 });
  panel(c, st, 91, 62 + bump, 3, 4, { light: 1, warm: 1 });
  block(c, st, 6, 72 + bump, 88, 3, 0.6);
  [20, 33, 82].forEach((u) => {
    ball(c, st, u, 77, 6, 0.85);
    const [dx, dy] = [3 * Math.cos(phase * 6), 3 * Math.sin(phase * 6)];
    rule(c, st, [[u - dx, 77 - dy], [u + dx, 77 + dy]], { light: 1, warm: 1, width: 1 });
  });
  rule(c, st, [[0, 84.5], [100, 84.5]], { light: 0.7, width: 1 });
  for (let i = -1; i < 7; i++) {
    const u = i * 16 + 16 * (1 - (((phase / TAU) * 12) % 1));
    if (u >= 0 && u <= 91) rule(c, st, [[u, 91], [u + 8, 91]], { light: 0.9, warm: 1, width: 1.4 });
  }
  return null;
}

/** Connect the Schools: a school with its lights on, and help arriving from both sides. */
function paintSchool(c, phase) {
  const st = stage(c);
  const helpers = [[2, 30, 30, 8, 47, 27], [98, 34, 70, 10, 54, 27], [4, 12, 26, -4, 47, 24], [97, 14, 74, -4, 54, 24]];
  helpers.forEach(([u0, v0, u1, v1, u2, v2], i) => {
    strokeBezier(c, [[u0, v0], [u1, v1], [u2, v2]].map(([u, v]) => [st.X(u), st.Y(v)]), 90, {
      light: 0.9, depth: 0.95, warm: i % 2 ? 0.95 : 0.1, width: 1.2, pulseFn: (f) => 0.5 + 0.6 * Math.max(0, Math.sin(f * 14 - phase * 3 + i)),
    });
    paintTache(c, st.X(u0), st.Y(v0), 3 * st.s, (3 * st.s) / ASPECT, { light: 1, depth: 1, warm: 0.9, kind: 1, seed: i });
  });
  block(c, st, 6, 54, 88, 30, 0.72);
  block(c, st, 36, 46, 28, 38, 1);
  for (let k = 0; k <= 16; k++) block(c, st, 50 - k, 30 + k, 2 * k, 1.8, 1.1); // gable
  [[4, 36], [64, 96]].forEach(([a, b]) => rule(c, st, [[a, 53], [b, 53]], { light: 1, width: 1.8 }));
  [10, 22, 68, 80].forEach((u) => [59, 71].forEach((v) => {
    panel(c, st, u, v, 8, 7, { light: 0.8 + 0.2 * Math.sin(phase + u + v), warm: 1 });
  }));
  panel(c, st, 45, 66, 10, 18, { light: 0.95, warm: 1 });
  panel(c, st, 46.5, 50, 7, 7, { light: 1, warm: 0.1 });
  rule(c, st, [[50, 30], [50, 13]], { light: 0.9, width: 1 });
  for (let v = 0; v < 8; v += ASPECT / st.s) {
    rule(c, st, Array.from({ length: 8 }, (_, i) => [51 + i * 2, 13.5 + v + 1.3 * Math.sin(i * 0.7 - phase * 4) * (i / 7)]), { light: 0.95, warm: 1, width: 1 });
  }
  paintCrispGrass(c, st.X(0), st.X(100), st.Y(84.5), st.Y(92), phase, st.X(50));
  return null;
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
  lighthouse: (c, phase) => paintLighthouse(c, phase),
  mail: (c, phase) => paintMail(c, phase),
  vine: (c, phase) => paintBotanicalVine(c, phase),
  drive: (c, phase) => paintDrive(c, phase),
  pages: (c, phase) => paintPages(c, phase),
  carry: (c, phase) => paintCarry(c, phase),
  board: (c, phase) => paintBoard(c, phase),
  truck: (c, phase) => paintTruck(c, phase),
  school: (c, phase) => paintSchool(c, phase),
  pawn: (c, phase) => paintPawnDawn(c, phase),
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
