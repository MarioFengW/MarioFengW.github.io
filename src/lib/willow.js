// The ASCII willow of the hero: a tree of hanging strands that swing in the wind,
// a lit trunk and a strip of grass. Every frame is written straight into two index
// buffers (glyph, swatch per cell) that glyphRenderer blits from a sprite atlas,
// like the nebula. Pure functions only (no DOM).
//
// The scene is built once in its own units (the size of the original drawing) and
// mapped to cells by a scale, so one tree serves a wide hero and a phone.
import { lattice } from './nebula';
import { mixRgb } from './asciiShader';
import STRANDS from '../data/willowStrands';

export const WILLOW_GLYPHS = " .,:;'`-~=/\\|(l!_*+vxnowqdpbmO0Q&$%#";
const CH = Object.create(null);
for (let i = 0; i < WILLOW_GLYPHS.length; i++) CH[WILLOW_GLYPHS[i]] = i;
const pool = (s) => [...s].map((c) => CH[c]);

// Leaves: one pool per stroke direction, light to heavy.
const LEAF = [pool('.-~~=~'), pool('.,;///'), pool('.:!||l'), pool(".'`\\\\\\")];
const LEAF_ALT = [pool('.,-~=~'), pool('.,;/(/'), pool(".':|!/"), pool('.,`\\|\\')];
const GRASS = [pool('.`\'\\\\|'), pool('.,`\\\\v'), pool(".',\\|v")];
const BARK = pool(':;vxnowqdpbmO0Q&$%#');
const DRIFT = pool("'`,~-*");

export const WILLOW_PALETTES = {
  dark: {
    light: false,
    // The four colours of the desktop wallpaper: blue in the shade on the right, olive in
    // the middle, amber near the lamp on the left and cream on the brightest leaves.
    shade: [128, 148, 174],
    moss: [160, 162, 116],
    signal: [191, 158, 107],
    core: [217, 195, 165],
    bark: [217, 195, 165],
    mist: [130, 129, 125],
    grass: [160, 162, 116],
  },
  light: {
    light: true,
    shade: [70, 92, 122],
    moss: [88, 91, 44],
    signal: [122, 90, 36],
    core: [84, 62, 32],
    bark: [92, 70, 44],
    mist: [104, 103, 100],
    grass: [88, 91, 44],
  },
};

const PALE = [240, 238, 230]; // the colour that the brightest strands lean to
const TONES = 12; // steps of light along the leaf ramp
const DIMS = 7; // steps of depth (alpha) per tone
const BARK_TONES = 8;
export const BARK_SWATCH = TONES * DIMS;
const GRASS_SWATCH = BARK_SWATCH + BARK_TONES;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function leafColor(p, light) {
  if (light < 0.3) return mixRgb(p.shade, p.moss, light / 0.3);
  if (light < 0.62) return mixRgb(p.moss, p.signal, (light - 0.3) / 0.32);
  return mixRgb(p.signal, p.core, (light - 0.62) / 0.38);
}

/** Swatch colours: the leaf ramp (tone x depth), the bark ramp, then grass (depth only). */
export function willowSwatches(p = WILLOW_PALETTES.dark) {
  const out = [];
  for (let tone = 0; tone < TONES; tone++) {
    const fg = leafColor(p, tone / (TONES - 1));
    for (let dim = 0; dim < DIMS; dim++) {
      // Strands that stand out go pale and bright, the ones behind stay faint: that
      // contrast, and not the hue, is what makes the crown read as in the wallpaper.
      const k = dim / (DIMS - 1);
      const lit = p.light ? fg : mixRgb(fg, PALE, 0.58 * k ** 3);
      out.push({ fg: lit, a: (p.light ? 0.3 : 0.32) + (p.light ? 0.65 : 0.68) * k, bg: fg, ba: p.light ? 0.02 : 0.025 + 0.02 * k });
    }
  }
  for (let i = 0; i < BARK_TONES; i++) {
    const k = i / (BARK_TONES - 1);
    const fg = mixRgb(p.mist, p.bark, 0.35 + 0.65 * k);
    out.push({ fg, a: 0.25 + 0.72 * k, bg: fg, ba: 0.09 * k });
  }
  for (let dim = 0; dim < DIMS; dim++) {
    out.push({ fg: p.grass, a: 0.24 + (0.7 * dim) / (DIMS - 1), bg: p.grass, ba: 0.03 });
  }
  return out;
}

const dimOf = (depth) => Math.min(DIMS - 1, Math.floor(clamp01(depth) * DIMS));
const leafSwatch = (light, depth) =>
  Math.min(TONES - 1, Math.floor(clamp01(light) * TONES)) * DIMS + Math.min(DIMS - 1, Math.floor(clamp01(depth) * DIMS));

/** Small seeded generator, so the same tree grows on every visit. */
export function createRandom(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.normal = (sd) => sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return next;
}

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

const TAU = Math.PI * 2;
export const LOOP_S = 12; // the wind repeats every 12 seconds without a seam

/** Wind strength 0..1 at a place; gusts travel right to left in whole cycles. */
export function gust(x, y, phase) {
  return (
    0.5 +
    0.25 * Math.sin(x * 0.0024 + y * 0.0012 + phase + 0.4) +
    0.15 * Math.sin(x * 0.0061 + y * 0.003 + 3 * phase + 1.1) +
    0.1 * Math.sin(x * 0.0127 - y * 0.006 + 5 * phase + 2.7)
  );
}

// Scene landmarks, in scene units.
export const SCENE = { horizon: 1190, trunk: 1640, left: 330, right: 2420, top: 170 };
const FORK_X = SCENE.trunk - 70;
const FORK_Y = SCENE.horizon - 215;
const LAMP_X = 60; // warm light from the left, where the copy is
const LAMP_Y = 900;
const STEP = 11;

const horizonAt = (x) => SCENE.horizon + 10 * Math.sin(x / 700 + 0.6) - 8 * Math.exp(-(((x - SCENE.trunk) / 260) ** 2));
const lampAt = (x, y) => Math.exp(-((Math.hypot((x - LAMP_X) / 1.35, y - LAMP_Y) / 700) ** 1.3));

function bezier(points, t) {
  let p = points;
  while (p.length > 1) p = p.slice(1).map((q, i) => [p[i][0] * (1 - t) + q[0] * t, p[i][1] * (1 - t) + q[1] * t]);
  return p[0];
}

const STRAND_BYTES = 9;
const TONE_STEPS = [-0.6, -0.38, -0.1, 0.12, 0.45];

/** Where each strand of the wallpaper hangs and how it leaves its bough (see willowStrands.js). */
function readStrands(stride) {
  const raw = atob(STRANDS);
  const at = (i) => raw.charCodeAt(i);
  const out = [];
  for (let i = 0; i + STRAND_BYTES <= raw.length; i += STRAND_BYTES * stride) {
    out.push({
      x: (at(i) + at(i + 1) * 256) / 8,
      y: (at(i + 2) + at(i + 3) * 256) / 8,
      z: at(i + 4) / 255,
      tone: TONE_STEPS[at(i + 5)],
      steps: at(i + 6),
      angle: (at(i + 7) / 255) * 5,
      wind: (at(i + 8) / 255) * 2,
    });
  }
  return out;
}

/** Grow the wallpaper's tree. `stride` keeps one strand in every so many, for small grids. */
export function growWillow({ stride = 1, seed = 1337 } = {}) {
  const rnd = createRandom(seed);
  const strands = readStrands(Math.max(1, Math.round(stride))).map(({ x: sx, y: sy, z, tone, steps, angle: first, wind: lift }) => {
    let angle = first;
    const cos = new Float32Array(steps);
    const sin = new Float32Array(steps);
    const lights = new Float32Array(steps); // -1 marks a gap in the strand
    let x = sx;
    let y = sy;
    let length = 0;
    for (let k = 0; k < steps; k++) {
      const f = k / steps;
      angle += (Math.PI / 2 + lift * (0.35 + 0.75 * f) - angle) * 0.2 + 0.05 * Math.sin(k * 0.7 + sx * 0.05);
      x += Math.cos(angle) * STEP;
      y += Math.sin(angle) * STEP;
      if (y > horizonAt(x) - 26 - 40 * z) break;
      const clump = noise(x / 58 + 40, y / 90 + 7);
      const light = lampAt(x, y) * (0.62 + 0.75 * clump) * (0.55 + 0.6 * z) * (0.55 + 0.75 * f) * (1 + tone);
      cos[k] = Math.cos(angle);
      sin[k] = Math.sin(angle);
      lights[k] = 1 - z > clump * 1.7 ? -1 : Math.min(1, light * 1.3);
      length = k + 1;
    }
    return { x: sx, y: sy, depth: (0.42 + 0.58 * z) * (1 + 0.55 * tone), steps, length, cos, sin, lights, phase: rnd() * TAU };
  });
  const drift = Array.from({ length: 34 }, () => [rnd(), rnd.normal(90), rnd.normal(95), Math.floor(rnd() * DRIFT.length)]);
  return { strands, drift };
}

/** Bark cells never move: bake them once per grid as [cell, glyph, swatch]. */
function bakeTrunk(cols, rows, view) {
  const cells = new Map();
  const limb = (points, widthAt, tone) => {
    for (let i = 160; i >= 0; i--) {
      const t = i / 160;
      const [x, y] = bezier(points, t);
      const w = Math.max(widthAt(t), 0.55 / view.kx);
      for (let u = -w; u <= w; u += 0.35 / view.kx) {
        const cx = Math.floor((x + u) * view.kx + view.ox);
        const cy = Math.floor(y * view.ky + view.oy);
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
        const v = u / w;
        const bark = noise(v * 5 + 3 + y / 160, y / 42);
        const shade = clamp01(Math.max(0.06, 0.72 - 0.62 * v) * (0.45 + 0.9 * bark) * tone);
        const glyph = BARK[Math.min(BARK.length - 1, Math.floor(shade ** 0.8 * BARK.length))];
        cells.set(cy * cols + cx, [glyph, BARK_SWATCH + Math.min(BARK_TONES - 1, Math.floor(shade * 1.1 * BARK_TONES))]);
      }
    }
  };
  const fx = FORK_X;
  const fy = FORK_Y;
  const from = [fx, fy + 10];
  limb([from, [fx * 0.75 + (fx - 190) * 0.25, fy - 60], [fx - 190, fy - 150]], (t) => 19 - 14 * t, 0.85);
  limb([from, [fx * 0.75 + (fx + 130) * 0.25, fy - 60], [fx + 130, fy - 190]], (t) => 17 - 12 * t, 0.5);
  limb(
    [[SCENE.trunk + 18, SCENE.horizon + 6], [SCENE.trunk + 6, SCENE.horizon - 90], [SCENE.trunk - 40, SCENE.horizon - 150], [fx, fy - 30]],
    (t) => (t < 0.2 ? 62 - 130 * t : 36 - 20 * (t - 0.2)),
    1
  );
  return [...cells].map(([cell, [glyph, swatch]]) => [cell, glyph, swatch]);
}

/**
 * Place the tree on a grid of cells. `aspect` is cell height / width.
 * Wide boxes keep the tree on the right; narrow ones (the phone band) fit it all.
 */
export function fitWillow(cols, rows, aspect) {
  const { horizon, left, right, top } = SCENE;
  const wide = cols / (rows * aspect) > 1.15 && cols > 120;
  const ground = wide ? Math.max(3, Math.round(rows * 0.09)) : 2;
  const byHeight = ((rows - ground - 1) * aspect) / (horizon - top);
  const byWidth = (wide ? cols * 0.8 : cols * 1.04) / (right - left);
  const kx = Math.min(byHeight, byWidth);
  const width = (right - left) * kx;
  return {
    kx,
    ky: kx / aspect,
    ox: (wide ? cols * 1.03 - width : (cols - width) / 2) - left * kx,
    oy: rows - ground - (horizon * kx) / aspect,
    aspect,
  };
}

/** Everything that depends on the grid but not on time. */
export function createWillowScene(cols, rows, aspect, tree = null, place = null) {
  const view = place || fitWillow(cols, rows, aspect);
  // Cells shrink the drawing: fewer strands are enough to fill a smaller tree.
  const grown = tree || growWillow({ stride: view.kx > 0.085 ? 1 : view.kx > 0.055 ? 2 : 3 });
  const total = cols * rows;
  // Texture that never changes: per-cell grain, glyph family and the locks of the crown.
  const grain = new Float32Array(total);
  const lock = new Float32Array(total);
  const alt = new Uint8Array(total);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      grain[i] = lattice(x * 3 + 11, y * 5 + 17);
      lock[i] = 0.55 + 0.9 * noise(x * 0.31 - y * 0.12, y * 0.09 + 3);
      alt[i] = lattice(x * 7 + 3, y * 13 + 5) > 0.6 ? 1 : 0;
    }
  }
  return {
    grain,
    lock,
    alt,
    cols,
    rows,
    view,
    ...grown,
    trunk: place ? [] : bakeTrunk(cols, rows, view),
    hits: new Float32Array(total),
    light: new Float32Array(total),
    ink: new Float32Array(total),
    near: new Float32Array(total),
    depth: new Float32Array(total),
    dirX: new Float32Array(total),
    dirY: new Float32Array(total),
  };
}

const BAND_SCALE = 0.07; // cells per scene unit: the size of the tree on a wide screen

/**
 * Branches of the same tree for the other sections. With `tip` (0..1, how far to the left
 * it reaches) they hang from a bough that comes in from the right edge; without it, they
 * hang from the top edge itself.
 */
export function createBandScene(cols, rows, aspect, { tip = null, seed = 7 } = {}) {
  const rnd = createRandom(seed + cols);
  const kx = BAND_SCALE;
  const ky = kx / aspect;
  // The lawn stays far below, so nothing of it is drawn.
  const view = { kx, ky, ox: 0, oy: rows + 40 - SCENE.horizon * ky, aspect };
  const wide = cols / kx;
  const tall = rows / ky;
  const topY = -view.oy / ky;
  const at = (x, y) => [wide * x, topY + tall * y];
  const span = tip === null ? 0 : 1 - tip;
  const curve = [at(1.04, 0.34), at(1 - 0.3 * span, -0.04), at(1 - 0.68 * span, 0), at(tip ?? 0, 0.27)];
  const strands = [];
  const many = Math.round(cols * (tip === null ? 2.1 : 2.6 * span));
  for (let n = 0; n < many; n++) {
    const z = rnd();
    let x;
    let y;
    let reach;
    let place;
    if (tip === null) {
      place = 1 - rnd() ** 1.5 * (cols > 110 ? 0.62 : 0.8); // thick at the right edge, open on the left
      [x, y] = [place * wide, topY - 12 * z];
      reach = tall * (0.2 + 0.95 * noise((place * wide) / 150 + seed, 3)) * (0.35 + 0.65 * ((place - 0.3) / 0.7)) * rnd.range(0.55, 1);
    } else {
      const t = rnd() ** 1.15; // 0 at the edge of the screen, 1 at the tip
      [x, y] = bezier(curve, t);
      place = x / wide;
      // Locks of different length, long by the edge and short at the tip.
      reach = (topY + tall * 0.97 - y) * (1 - 0.62 * t) * (0.42 + 0.75 * noise(x / 120 + seed, 3)) * rnd.range(0.5, 1);
    }
    const steps = Math.max(3, Math.round(Math.min(reach, topY + tall - y) / STEP));
    const cos = new Float32Array(steps);
    const sin = new Float32Array(steps);
    const lights = new Float32Array(steps);
    // From a bough the leaves leave along it and then fall.
    let angle = tip === null ? Math.PI / 2 + rnd.range(-0.1, 0.5) : Math.PI / 2 + rnd.range(-0.25, 1.1);
    for (let k = 0; k < steps; k++) {
      const f = k / steps;
      angle += (Math.PI / 2 + 0.16 - angle) * 0.1 + 0.04 * Math.sin(k * 0.7 + n);
      cos[k] = Math.cos(angle);
      sin[k] = Math.sin(angle);
      const clump = noise(x / 58 + 40, (k * STEP) / 90 + 7);
      lights[k] = 1 - z > clump * 1.9 ? -1 : clamp01((1.25 - 1.15 * place) * (0.55 + 0.8 * clump) * (0.6 + 0.6 * f) * (1 + TONE_STEPS[n % 5]) * 1.25);
    }
    strands.push({ x, y, depth: 0.42 + 0.58 * z, steps, length: steps, cos, sin, lights, phase: rnd() * TAU });
  }
  const scene = createWillowScene(cols, rows, aspect, { strands, drift: [] }, view);
  if (tip !== null) scene.trunk = bakeBough(cols, rows, view, curve);
  return scene;
}

/** Cells of a bough that lies along `curve`, thick at its start. */
function bakeBough(cols, rows, view, curve) {
  const cells = new Map();
  for (let i = 400; i >= 0; i--) {
    const t = i / 400;
    const [x, y] = bezier(curve, t);
    const half = 1.15 * (1 - t) ** 0.8; // in rows
    const cx = Math.floor(x * view.kx + view.ox);
    for (let d = -half; d <= half + 0.01; d += 0.5) {
      const cy = Math.floor(y * view.ky + view.oy + d);
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
      const shade = clamp01((0.62 - 0.3 * (d / (half || 1))) * (0.45 + 0.9 * noise(x / 40, d * 3 + 5)) * (1 - 0.35 * t));
      cells.set(cy * cols + cx, [BARK[Math.min(BARK.length - 1, Math.floor(shade ** 0.8 * BARK.length))], BARK_SWATCH + Math.min(BARK_TONES - 1, Math.floor(shade * 1.1 * BARK_TONES))]);
    }
  }
  return [...cells].map(([cell, [glyph, swatch]]) => [cell, glyph, swatch]);
}

function drawGrass(scene, phase, glyphs, swatches, mask) {
  const { cols, rows, view } = scene;
  const bottom = Math.max(1, rows - (SCENE.horizon * view.ky + view.oy));
  for (let y = Math.max(0, Math.floor(rows - bottom) - 1); y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const sx = (x + 0.5 - view.ox) / view.kx;
      const down = y + 0.5 - (SCENE.horizon * view.ky + view.oy); // a level lawn
      if (down < 0) continue;
      const t = down / bottom;
      const lit = Math.exp(-(((sx - LAMP_X) / 1150) ** 2) * 0.9);
      const seed = lattice(x * 7 + 1, y * 13 + 9);
      const wind = gust(sx * 1.6, y * 40, phase);
      const bottomFade = t > 0.68 ? Math.max(0.15, 1 - (t - 0.68) / 0.36) : 1;
      const li = (0.16 + 0.95 * lit) * (1.15 * Math.exp(-down * 0.75) + 0.3 * Math.exp(-t * 2.6)) * (0.5 + noise(x / 9 + 2, y * 0.8)) * bottomFade;
      if (seed > 0.12 + li * 1.25 || (mask && mask[i] < 0.5)) continue;
      const set = GRASS[Math.floor(lattice(x + 31, y + 7) * GRASS.length)];
      glyphs[i] = set[Math.min(set.length - 1, Math.floor(clamp01(li + 0.55 * (wind - 0.5) + seed * 0.3) * set.length))];
      // Moss, with frost tips where the lamp hits the first row.
      const tip = down < 1.5 && li > 0.75 && lattice(x + 5, y + 90) < li - 0.55;
      const strength = 0.08 + li * 0.95 + 0.35 * (wind - 0.5);
      swatches[i] = tip ? leafSwatch(0.95, strength) : GRASS_SWATCH + dimOf(strength);
    }
  }
}

export const WILLOW_FPS = 12;
const CACHE_LIMIT = 24 * 1024 * 1024; // bytes; larger grids are drawn live

/**
 * The wind loops, so each frame of the loop is computed once and then replayed:
 * after the first 12 seconds the tree costs no more than handing over a buffer.
 */
export function createWillowPlayer(scene, mask = null) {
  const total = scene.cols * scene.rows;
  const count = LOOP_S * WILLOW_FPS;
  const frames = total * 2 * count <= CACHE_LIMIT ? new Array(count) : null;
  const live = frames ? null : { glyphs: new Uint8Array(total), swatches: new Uint8Array(total) };
  return (time) => {
    const index = Math.floor(time * WILLOW_FPS + 1e-6) % count;
    if (frames && frames[index]) return frames[index];
    const frame = live || { glyphs: new Uint8Array(total), swatches: new Uint8Array(total) };
    renderWillow(scene, index / WILLOW_FPS, frame.glyphs, frame.swatches, mask);
    if (frames) frames[index] = frame;
    return frame;
  };
}

/** Mean of the drawn cells in a 5 x 5 window, in two passes. Empty cells do not count. */
function average(from, to, cols, rows) {
  const sums = new Float32Array(from.length);
  const counts = new Float32Array(from.length);
  for (let y = 0; y < rows; y++) {
    let sum = 0;
    let n = 0;
    const row = y * cols;
    for (let x = -2; x < cols; x++) {
      const next = x + 2 < cols ? from[row + x + 2] : 0;
      const old = x - 3 >= 0 ? from[row + x - 3] : 0;
      sum += next - old;
      n += (next > 0) - (old > 0);
      if (x >= 0) { sums[row + x] = sum; counts[row + x] = n; }
    }
  }
  for (let x = 0; x < cols; x++) {
    let sum = 0;
    let n = 0;
    for (let y = -2; y < rows; y++) {
      if (y + 2 < rows) { sum += sums[(y + 2) * cols + x]; n += counts[(y + 2) * cols + x]; }
      if (y - 3 >= 0) { sum -= sums[(y - 3) * cols + x]; n -= counts[(y - 3) * cols + x]; }
      if (y >= 0) to[y * cols + x] = n > 0 ? sum / n : 0;
    }
  }
}

/**
 * Write one frame (glyph 0 = empty). `mask` (0..1 per cell) opens the tree around
 * the copy: cells thin out as it falls and are empty at 0. Returns drawn cells.
 */
export function renderWillow(scene, time, glyphs, swatches, mask = null) {
  const { cols, rows, view, strands, hits, light, ink, near, depth, dirX, dirY } = scene;
  const { kx, ky, ox, oy } = view;
  const phase = ((time % LOOP_S) / LOOP_S) * TAU;
  glyphs.fill(0);
  swatches.fill(0);
  hits.fill(0);
  drawGrass(scene, phase, glyphs, swatches, mask);

  for (const s of strands) {
    const wind = gust(s.x, s.y, phase);
    const sway = 0.62 * (wind - 0.5);
    const glow = 0.86 + 0.28 * wind;
    const flutter = 6 * phase + s.phase + s.x * 0.01;
    const own = s.depth;
    // sin(flutter - k * d) for each step, by rotating one vector instead of calling sin.
    const d = 3.2 / s.steps;
    const cosD = Math.cos(d);
    const sinD = Math.sin(d);
    let ripple = Math.sin(flutter);
    let rippleCos = Math.cos(flutter);
    let x = s.x;
    let y = s.y;
    for (let k = 0; k < s.length; k++) {
      const f = k / s.steps;
      // Turn the resting direction by a small angle (series, not trig: this is the hot path).
      const turn = f * sway + f * f * 0.11 * ripple;
      const nextRipple = ripple * cosD - rippleCos * sinD;
      rippleCos = rippleCos * cosD + ripple * sinD;
      ripple = nextRipple;
      const c = 1 - turn * turn * 0.5;
      const dx = s.cos[k] * c - s.sin[k] * turn;
      const dy = s.sin[k] * c + s.cos[k] * turn;
      x += dx * STEP;
      y += dy * STEP;
      if (s.lights[k] < 0) continue;
      const cx = Math.floor(x * kx + ox);
      const cy = Math.floor(y * ky + oy);
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
      const i = cy * cols + cx;
      const keep = hits[i] > 0 ? 0.45 : 0; // strands in front cover those behind
      const add = 1 - keep;
      hits[i] += 1;
      // The brightest strand gives the cell its colour, wherever it hangs.
      const l = s.lights[k] * glow;
      light[i] += (l - light[i]) * (hits[i] === 1 ? 1 : l > light[i] ? 0.85 : 0.2);
      depth[i] = depth[i] * keep + own * add;
      dirX[i] = dirX[i] * keep + (dx * dx - dy * dy) * add;
      dirY[i] = dirY[i] * keep + 2 * dx * dy * add;
    }
  }

  // How much each cell stands out from the ones around it, as the wallpaper does it.
  for (let i = 0; i < hits.length; i++) ink[i] = hits[i] ? Math.min(1, 0.35 + 0.22 * hits[i]) * (0.25 + light[i]) * depth[i] * (0.6 + 0.4 * scene.lock[i]) : 0;
  average(ink, near, cols, rows);

  let drawn = 0;
  for (let i = 0; i < hits.length; i++) {
    if (!hits[i]) continue;
    const grain = scene.grain[i];
    if (mask && mask[i] < 0.08 + grain * 0.9) continue;
    // Thin spots stay nearly empty, so the crown reads as separate hanging locks.
    if (depth[i] * scene.lock[i] < 0.24 + 0.12 * grain) continue;
    const rel = (ink[i] / Math.max(near[i], 0.02)) ** 1.25;
    // dirX, dirY hold the doubled angle: compare it with fixed cosines instead of atan2.
    const size = Math.sqrt(dirX[i] * dirX[i] + dirY[i] * dirY[i]);
    const flat = dirX[i] > 0.94 * size;
    const upright = dirX[i] < -0.72 * size;
    const set = flat ? 0 : upright ? 2 : dirY[i] < 0 ? 1 : 3;
    const weight = clamp01((rel - 0.42) / 1.15 + (grain - 0.5) * 0.22 + 0.12);
    const glyphSet = (scene.alt[i] ? LEAF_ALT : LEAF)[set];
    glyphs[i] = glyphSet[Math.min(glyphSet.length - 1, Math.floor(weight * glyphSet.length))];
    swatches[i] = leafSwatch(light[i], (rel - 0.35) * 0.72 + light[i] * 0.4);
  }

  for (const [cell, glyph, swatch] of scene.trunk) {
    if (mask && mask[cell] < 0.5) continue;
    const y = ((cell / cols) | 0) + 0.5;
    // Leaves hang in front of the upper trunk; the lower trunk stays bare.
    const sceneY = (y - oy) / ky;
    if (hits[cell] && sceneY < SCENE.horizon - 175 && lattice(cell, 5) > 0.35) continue;
    glyphs[cell] = glyph;
    swatches[cell] = swatch;
  }

  // Loose leaves carried off by the wind.
  for (const [start, jx, jy, ch] of scene.drift) {
    const t = (start + time / LOOP_S) % 1;
    const sx = 1150 - 1230 * t ** 0.8 + jx;
    const sy = 1010 - 70 * Math.sin(t * 3) + jy + 16 * Math.sin(3 * phase + ch);
    const cx = Math.floor(sx * kx + ox);
    const cy = Math.floor(sy * ky + oy);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || sy > SCENE.horizon - 14) continue;
    const i = cy * cols + cx;
    if (glyphs[i] || (mask && mask[i] < 0.95)) continue;
    glyphs[i] = DRIFT[ch];
    swatches[i] = leafSwatch(0.55 + 0.45 * t, Math.min(1, t * 9, (1 - t) * 9) * 0.8);
  }

  for (let i = 0; i < glyphs.length; i++) if (glyphs[i]) drawn++;
  return drawn;
}
