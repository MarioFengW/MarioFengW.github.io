// The ASCII willow of the hero: a tree of hanging strands that swing in the wind,
// a lit trunk and a strip of grass. Every frame is written straight into two index
// buffers (glyph, swatch per cell) that glyphRenderer blits from a sprite atlas,
// like the nebula. Pure functions only (no DOM).
//
// The scene is built once in its own units (the size of the original drawing) and
// mapped to cells by a scale, so one tree serves a wide hero and a phone.
import { fbm, lattice } from './nebula';
import { DRAWING, rgb } from './palette';
import { mixRgb } from './asciiShader';
import STRANDS from '../data/willowStrands';

export const WILLOW_GLYPHS = " .,:;'`-~=/\\|(l!_*+vxnowqdpbmO0Q&$%#";
const CH = Object.create(null);
for (let i = 0; i < WILLOW_GLYPHS.length; i++) CH[WILLOW_GLYPHS[i]] = i;
const pool = (s) => [...s].map((c) => CH[c]);

// Leaves: one pool per stroke direction, light to heavy. The blanks at the start leave the
// dark gaps between locks, as in the wallpaper.
const LEAF = [pool('  .-~~=~'), pool('  .,;////'), pool(' .:!|||l'), pool(" .'`\\\\\\\\")];
const LEAF_ALT = [pool('  .,-~=~'), pool(' .,;/(//'), pool(" .':|!|/"), pool(' .,`\\|\\\\')];
const GRASS = [pool(" .`'\\\\\\|"), pool(' .,`\\\\v'), pool(" .',\\\\|v")];
const BARK = pool(':;vxnowqdpbmO0Q&$%#');
export const DRIFT_CHARS = "'`,~-*"; // the leaves that the wind carries off
const DRIFT = pool(DRIFT_CHARS);

const treeColours = (p, light) => ({
  light,
  shade: rgb(p.shade),
  haze: rgb(p.haze),
  accent: rgb(p.blue),
  moss: rgb(p.green),
  signal: rgb(p.amber),
  core: rgb(p.core),
  bark: rgb(p.bark),
});
export const WILLOW_PALETTES = { dark: treeColours(DRAWING.dark, false), light: treeColours(DRAWING.light, true) };

const TONES = 12; // steps of light along the leaf ramp
const HUES = 3; // two tones of the shade, from green to amber in the middle
const DIMS = 6; // steps of brightness per tone and hue
const BRIGHT = 1.5; // the brightest step, over the colour of the ramp
const GLOW = 1.3; // thin letters on a screen look darker than in the wallpaper's video
const BARK_TONES = 8;
export const BARK_SWATCH = TONES * HUES * DIMS;
const GRASS_SWATCH = BARK_SWATCH + BARK_TONES;
const GRASS_TONES = 18; // from the dark of the lawn to the tips that the lamp lights

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Brighter or darker, without washing out the hue once a channel is full. */
const times = (c, k) => { const most = Math.min(k, 250 / Math.max(...c)); return c.map((v) => v * most); };

/** The wallpaper's own ramp: cool shade, green, amber, then a cold white where the lamp hits. */
function leafColor(p, light, hue) {
  // On paper the shade does not darken to black, or it would turn into the brightest part.
  const [low, half] = p.light ? [1, 1] : [0.8, 0.7];
  const dark = times(mixRgb(p.shade, p.haze, hue * 0.6), low);
  const mid = times(mixRgb(p.moss, p.signal, 0.25 + 0.35 * hue), half);
  if (light < 0.3) return mixRgb(dark, mid, light / 0.3);
  if (light < 0.62) return mixRgb(mid, p.signal, (light - 0.3) / 0.32);
  return mixRgb(p.signal, p.core, (light - 0.62) / 0.38);
}

/** Swatch colours: the leaf ramp (tone x hue x brightness), the bark ramp, then the grass. */
export function willowSwatches(p = WILLOW_PALETTES.dark) {
  const out = [];
  for (let tone = 0; tone < TONES; tone++) {
    for (let hue = 0; hue < HUES; hue++) {
      const base = leafColor(p, tone / (TONES - 1), hue / (HUES - 1));
      for (let dim = 0; dim < DIMS; dim++) {
        // Locks that stand out shine, the ones behind go dark (or pale, on paper).
        const k = ((dim + 0.8) / DIMS) * BRIGHT;
        out.push({ fg: p.light ? base : times(base, k * GLOW), a: p.light ? Math.min(1, 0.2 + 0.7 * k) : 1, bg: base, ba: 0.045 * k * k });
      }
    }
  }
  for (let i = 0; i < BARK_TONES; i++) {
    const k = i / (BARK_TONES - 1);
    const fg = mixRgb(mixRgb(p.shade, p.bark, 0.4), p.bark, k);
    out.push({ fg, a: 0.25 + 0.72 * k, bg: fg, ba: 0.09 * k });
  }
  for (let i = 0; i < GRASS_TONES; i++) {
    const li = ((i + 0.5) / GRASS_TONES) * 1.25;
    const low = times(mixRgb(p.haze, p.moss, 0.55), p.light ? 1 : 0.55);
    const body = mixRgb(low, mixRgb(p.moss, p.signal, 0.3), Math.min(1, li * 1.5));
    const fg = mixRgb(body, p.core, Math.max(0, Math.min(0.7, (li - 0.72) * 1.3)));
    const k = Math.min(1, 0.2 + li * 1.25);
    out.push({ fg: p.light ? fg : times(fg, k * 1.1 * GLOW), a: p.light ? 0.2 + 0.8 * k : 1, bg: fg, ba: 0.05 * k * k });
  }
  return out;
}

const dimOf = (depth) => Math.min(DIMS - 1, Math.floor(clamp01(depth) * DIMS));
const leafSwatch = (light, depth, hue = 0.5) =>
  (Math.min(TONES - 1, Math.floor(clamp01(light) * TONES)) * HUES + Math.min(HUES - 1, Math.floor(clamp01(hue) * HUES))) * DIMS + dimOf(depth);
/** The hue of a strand, from where it hangs: noise spreads around the middle, so open it up. */
const hueAt = (x, y) => clamp01((fbm(x / 300 + 20, y / 300, 2) - 0.5) * 1.7 + 0.5);

/** Swatch of a leaf in the air, `t` (0..1) along its way. */
export const driftSwatch = (t, fade) => leafSwatch(0.55 + 0.45 * t, fade);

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
const SEAT = FORK_X - 100; // the foot of the trunk that leans back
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
    return { x: sx, y: sy, hue: hueAt(sx, sy), depth: (0.42 + 0.58 * z) * (1 + 0.55 * tone), steps, length, cos, sin, lights, phase: rnd() * TAU };
  });
  const drift = Array.from({ length: 34 }, () => [rnd(), rnd.normal(90), rnd.normal(95), Math.floor(rnd() * DRIFT.length)]);
  return { strands, drift };
}

/** Bark cells never move: bake them once per grid as [cell, glyph, swatch]. */
/** The trunk and its limbs. With `seat` it leans back from its foot, to rest against it. */
function bakeTrunk(cols, rows, view, seat = false) {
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
  limb([from, [fx * 0.75 + (fx - 40) * 0.25, fy - 60], [fx - 40, fy - 240]], (t) => 15 - 10 * t, 0.6);
  limb(
seat
      ? [[SEAT - 6, SCENE.horizon + 6], [SEAT + 34, SCENE.horizon - 75], [SEAT + 66, SCENE.horizon - 145], [fx + 8, fy - 30]]
      : [[SCENE.trunk + 18, SCENE.horizon + 6], [SCENE.trunk + 6, SCENE.horizon - 90], [SCENE.trunk - 40, SCENE.horizon - 150], [fx, fy - 30]],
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
  const ground = wide ? Math.max(3, Math.round(rows * 0.23)) : 2;
  const byHeight = ((rows - ground - 1) * aspect) / (horizon - top);
  const byWidth = (wide ? cols * 0.87 : cols * 1.14) / (right - left);
  const kx = Math.min(byHeight, byWidth);
  const width = (right - left) * kx;
  return {
    kx,
    ky: kx / aspect,
    ox: (wide ? cols - width : (cols - width) / 2) - left * kx,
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
    lawn: bakeLawn(cols, rows, view),
    hits: new Float32Array(total),
    light: new Float32Array(total),
    weigh: new Float32Array(total),
    hue: new Float32Array(total),
    ink: new Float32Array(total),
    near: new Float32Array(total),
    depth: new Float32Array(total),
    dirX: new Float32Array(total),
    dirY: new Float32Array(total),
  };
}

/** The boughs at the top of the crown with their locks, as they hang on the tree. */
let boughs = null;
function topBoughs() {
  if (boughs) return boughs;
  const { strands } = growWillow();
  // The outline of the crown, in columns 60 wide.
  const dome = new Map();
  strands.forEach((s) => { const c = Math.floor(s.x / 60); dome.set(c, Math.min(dome.get(c) ?? Infinity, s.y)); });
  const outline = (x) => {
    const c = x / 60 - 0.5;
    const a = Math.floor(c);
    const [u, v] = [dome.get(a) ?? dome.get(a + 1), dome.get(a + 1) ?? dome.get(a)];
    return u + (v - u) * (c - a);
  };
  // Only the outer boughs, and a gentler slope, so that they fit beside a title at full size.
  boughs = strands.map((s) => ({ s, from: outline(s.x) })).filter(({ s, from }) => s.y - from < BOUGHS.deep)
    .map(({ s, from }) => ({ ...s, y: s.y - (from - SCENE.top) * 0.68 }));
  return boughs;
}
const BOUGHS = { deep: 230, tall: 760 }; // scene units: how far in from the outline, and the height with the locks

/**
 * Boughs of the same tree at the size that they have on it, as if it stood just outside the
 * screen: the same locks, lights and wind. They end where each lock ends.
 * `shape` is the side they come from: right, left (mirrored) or arch (both).
 */
export function createCrownScene(cols, rows, aspect, { shape = 'right' } = {}) {
  const kx = Math.min(0.155, ((rows - 1) * aspect) / BOUGHS.tall);
  const ky = kx / aspect;
  const view = { kx, ky, ox: 0, oy: 1 - SCENE.top * ky, aspect };
  const wide = cols / kx;
  const phone = cols < 120; // there the title goes under the boughs, so they can reach further in
  const share = shape === 'arch' ? (phone ? 0.49 : 0.37) : (phone ? 0.84 : 0.56);
  const shown = Math.min(shape === 'arch' ? 1100 : 1500, wide * share);
  const cut = SCENE.left + shown; // the part of the tree at the edge of the screen
  const near = topBoughs().filter((s, i) => s.x < cut + 420 && (kx > 0.06 || i % 2));
  const right = near.map((s) => ({ ...s, x: s.x + wide - cut }));
  const left = near.map((s) => ({ ...s, x: cut - s.x, cos: s.cos.map((c) => -c), way: -1 }));
  const strands = shape === 'left' ? left : shape === 'arch' ? [...left, ...right] : right;
  return { ...createWillowScene(cols, rows, aspect, { strands, drift: [] }, view), lawn: null };
}

/** How bright a cell of the tree is, 0..1, or -1 when it is not a leaf. */
export const leafLight = (glyph, swatch) => (glyph && swatch < BARK_SWATCH ? (swatch % DIMS) / (DIMS - 1) : -1);

/**
 * The same tree on a lawn as wide as the screen: the end of the page. It stands on the right.
 * `base` is where the knight lies, in cells.
 */
export function createMeadowScene(cols, rows, aspect) {
  const ground = Math.max(3, Math.round(rows * 0.13));
  const wide = cols > 160;
  const size = wide ? 0.66 : 0.9; // the knight, compared with the tree
  const ky = (rows - ground - 2) / (SCENE.horizon - SCENE.top);
  const kx = wide ? Math.min(ky * aspect, cols / (SCENE.right - SCENE.left)) : ky * aspect;
  const at = wide ? cols * 0.97 - (SCENE.right - SCENE.trunk) * kx : cols * 0.8;
  const view = { kx, ky: kx / aspect, ox: at - SCENE.trunk * kx, oy: rows - ground - (SCENE.horizon * kx) / aspect, aspect };
  const tree = growWillow();
  const scene = createWillowScene(cols, rows, aspect, tree, view);
  const base = { cols, rows, x: (SEAT - 40) * kx + view.ox, y: rows - ground + 1.6, kx: kx * size, ky: (kx * size) / aspect };
  return { ...scene, trunk: bakeTrunk(cols, rows, view, true), base };
}

const BAND_SCALE = 0.07; // cells per scene unit: the size of the tree on a wide screen

/**
 * Where a strand of a group of branches hangs: `place` across (0..1), how far down it may
 * `reach`, and the `way` its leaves fly, which is towards the open side. u, v are random.
 */
export function bandSpot(shape, u, v = 0) {
  if (shape === 'left') return { place: 0.6 * u ** 1.5, reach: 1 - 0.7 * u ** 1.5, way: 1 };
  if (shape === 'arch') {
    const d = u ** 1.4;
    return { place: v < 0.5 ? 0.33 * d : 1 - 0.33 * d, reach: 1 - 0.8 * d, way: v < 0.5 ? 1 : -1 };
  }
  if (shape === 'curtain') return { place: u, reach: 0.3 + 0.7 * u ** 2, way: -1 };
  if (shape === 'deep') return { place: 1 - 0.34 * u ** 1.3, reach: 1.25 - 0.95 * u ** 1.3, way: -1 };
  const place = 1 - 0.62 * u ** 1.5; // right: thick at the edge, open on the left
  return { place, reach: 0.35 + 0.65 * ((place - 0.3) / 0.7), way: -1 };
}
const THICK = { curtain: 2.9, arch: 2.3, deep: 1.5 }; // strands per column

/** Branches of the same tree for the covers and sections. Shape and seed make each group its own. */
export function createBandScene(cols, rows, aspect, { seed = 7, shape = 'right' } = {}) {
  const rnd = createRandom(seed + cols);
  const kx = BAND_SCALE;
  const ky = kx / aspect;
  // The lawn stays far below, so nothing of it is drawn.
  const view = { kx, ky, ox: 0, oy: rows + 40 - SCENE.horizon * ky, aspect };
  const wide = cols / kx;
  const tall = rows / ky;
  const topY = -view.oy / ky;
  const strands = [];
  for (let n = 0; n < Math.round(cols * (THICK[shape] || 2.1)); n++) {
    const z = rnd();
    const { place, reach: deep, way } = bandSpot(shape, rnd(), rnd());
    const x = place * wide;
    const y = topY - 12 * z;
    const reach = tall * (0.2 + 0.95 * noise(x / 150 + seed, 3)) * deep * rnd.range(0.55, 1);
    const steps = Math.max(3, Math.round(Math.min(reach, topY + tall - y) / STEP));
    const cos = new Float32Array(steps);
    const sin = new Float32Array(steps);
    const lights = new Float32Array(steps);
    let angle = Math.PI / 2 + rnd.range(-0.1, 0.5);
    for (let k = 0; k < steps; k++) {
      const f = k / steps;
      angle += (Math.PI / 2 + 0.16 - angle) * 0.1 + 0.04 * Math.sin(k * 0.7 + n);
      cos[k] = -way * Math.cos(angle);
      sin[k] = Math.sin(angle);
      const clump = noise(x / 58 + 40, (k * STEP) / 90 + 7);
      lights[k] = 1 - z > clump * 1.9 ? -1 : clamp01((1.25 - 1.15 * place) * (0.55 + 0.8 * clump) * (0.6 + 0.6 * f) * (1 + TONE_STEPS[n % 5]) * 1.25);
    }
    strands.push({ x, y, hue: hueAt(x + seed * 90, 400), depth: 0.42 + 0.58 * z, steps, length: steps, cos, sin, lights, way: -way, phase: rnd() * TAU });
  }
  return createWillowScene(cols, rows, aspect, { strands, drift: [] }, view);
}

const hillAt = (view) => SCENE.horizon * view.ky + view.oy; // the row where the lawn begins

/**
 * The lawn of the wallpaper: thousands of leaning blades, lit from the left along the first
 * rows and lost in the dark further down. The blades are drawn once; the wind that runs over
 * them changes their characters and their light (see drawLawn).
 */
function bakeLawn(cols, rows, view) {
  const top = hillAt(view);
  const first = Math.max(0, Math.floor(top) - 1);
  const deep = rows - top;
  if (deep < 1.5) return null;
  const total = cols * rows;
  const ink = new Float32Array(total);
  const lit = new Float32Array(total);
  const rnd = createRandom(4211);
  // Measured in the wallpaper's units, whatever the size of this lawn.
  const ux = 2560 / cols;
  const count = Math.round(cols * deep * 2.7);
  for (let n = 0; n < count; n++) {
    const t = rnd() ** 1.25;
    const x = rnd.range(-20, 2580);
    const y = SCENE.horizon + t * 430;
    const g = fbm(x / 260 + 5, y / 110, 3);
    const lamp = Math.exp(-(((x - LAMP_X) / 1150) ** 2) * 0.9);
    const band = 0.8 * Math.exp(-t * 15) + 0.27 * Math.exp(-t * 2.6);
    const li = ((0.16 + 0.95 * lamp) * band * (0.25 + 1.5 * fbm(x / 75 + 2, y / 26, 2)) * g) / 0.5;
    if (rnd() > 0.1 + li * 1.3 + 0.35 * g * (1 - t * 0.5)) continue;
    const size = (5 + 30 * t) / 13; // in rows
    const lean = 0.25 + 1.1 * g + rnd.normal(0.16);
    const own = clamp01(li * rnd.range(0.55, 1.2) * 1.12);
    const shine = Math.min(1, 0.22 + own * 1.25) * (0.4 + 0.6 * Math.min(1, own * 1.5));
    const reach = Math.max(1, Math.ceil(size));
    for (let k = 0; k < reach; k++) {
      const f = k / reach;
      const cx = Math.floor((x - Math.sin(lean) * size * f * 13) / ux);
      const cy = Math.floor(top + t * deep - Math.cos(lean) * size * f);
      if (cx < 0 || cx >= cols || cy < first || cy >= rows) continue;
      const i = cy * cols + cx;
      const c = Math.min(0.5, 0.3 * Math.min(1, size));
      lit[i] = (lit[i] * ink[i] + own * shine * c) / (ink[i] + shine * c || 1);
      ink[i] = ink[i] * (1 - c) + shine * c;
    }
  }
  const near = new Float32Array(total);
  average(ink, near, cols, rows);
  const cells = [];
  for (let i = first * cols; i < total; i++) {
    if (ink[i] < 0.004) continue;
    const x = i % cols;
    const y = Math.floor(i / cols);
    const grain = lattice(x * 7 + 1, y * 13 + 9);
    const rel = (ink[i] / Math.max(near[i], 0.012)) ** 1.25;
    cells.push([i, Math.floor(grain * 2.999), (rel - 0.42) / 1.15 + (((grain * 7) % 1) - 0.5) * 0.22, lit[i] * (0.62 + 0.62 * Math.min(1.35, rel)), x * ux * 1.6, (SCENE.horizon + ((y - top) / deep) * 430) * 2.4]);
  }
  return cells;
}

function drawLawn(lawn, phase, glyphs, swatches, mask) {
  for (const [i, set, k, li, gx, gy] of lawn) {
    if (mask && mask[i] < 0.5) continue;
    const wind = gust(gx, gy, phase);
    const list = GRASS[set];
    const glyph = list[Math.floor(Math.min(0.999, clamp01(k + 0.55 * (wind - 0.5))) * list.length)];
    if (!glyph) continue;
    glyphs[i] = glyph;
    swatches[i] = GRASS_SWATCH + Math.min(GRASS_TONES - 1, Math.floor((li * (0.62 + 0.76 * wind) * GRASS_TONES) / 1.25));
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

const AROUND = 5; // cells on each side that a lock is compared with

/** Mean of the drawn cells in the window around each cell, in two passes. */
function average(from, to, cols, rows) {
  const R = AROUND;
  const sums = new Float32Array(from.length);
  const counts = new Float32Array(from.length);
  for (let y = 0; y < rows; y++) {
    let sum = 0;
    let n = 0;
    const row = y * cols;
    for (let x = -R; x < cols; x++) {
      const next = x + R < cols ? from[row + x + R] : 0;
      const old = x - R - 1 >= 0 ? from[row + x - R - 1] : 0;
      sum += next - old;
      n += (next > 0) - (old > 0);
      if (x >= 0) { sums[row + x] = sum; counts[row + x] = n; }
    }
  }
  for (let x = 0; x < cols; x++) {
    let sum = 0;
    let n = 0;
    for (let y = -R; y < rows; y++) {
      if (y + R < rows) { sum += sums[(y + R) * cols + x]; n += counts[(y + R) * cols + x]; }
      if (y - R - 1 >= 0) { sum -= sums[(y - R - 1) * cols + x]; n -= counts[(y - R - 1) * cols + x]; }
      if (y >= 0) to[y * cols + x] = n > 0 ? sum / n : 0;
    }
  }
}

/** One short stroke over a cell. In front covers behind; the brightest gives the colour. */
function paint(scene, x, y, dx, dy, l, own, tint, cover) {
  const { cols, rows, view, hits, light, hue, ink, depth, dirX, dirY, weigh } = scene;
  const cx = Math.floor(x * view.kx + view.ox);
  const cy = Math.floor(y * view.ky + view.oy);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
  const i = cy * cols + cx;
  const lum = own * (0.3 + 0.62 * (l > 1 ? 1 : l));
  const w = lum * lum * cover;
  if (!hits[i]) { light[i] = 0; depth[i] = 0; ink[i] = 0; dirX[i] = 0; dirY[i] = 0; weigh[i] = 0; }
  hits[i] += 1;
  weigh[i] += w;
  const share = w / weigh[i];
  light[i] += (l - light[i]) * share;
  depth[i] += (own - depth[i]) * share;
  if (share > 0.4) hue[i] = tint;
  ink[i] += (lum - ink[i]) * cover;
  dirX[i] += ((dx * dx - dy * dy) - dirX[i]) * cover;
  dirY[i] += (2 * dx * dy - dirY[i]) * cover;
}

/**
 * Write one frame (glyph 0 = empty). `mask` (0..1 per cell) opens the tree around
 * the copy: cells thin out as it falls and are empty at 0. Returns drawn cells.
 */
export function renderWillow(scene, time, glyphs, swatches, mask = null) {
  const { cols, rows, view, strands, hits, light, hue, ink, near, depth, dirX, dirY } = scene;
  ink.fill(0);
  const { kx, ky, ox, oy } = view;
  const phase = ((time % LOOP_S) / LOOP_S) * TAU;
  glyphs.fill(0);
  swatches.fill(0);
  hits.fill(0);
  if (scene.lawn) drawLawn(scene.lawn, phase, glyphs, swatches, mask);

  for (const s of strands) {
    const wind = gust(s.x, s.y, phase);
    const sway = 0.62 * (wind - 0.5) * (s.way || 1);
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
      const l = s.lights[k] * glow;
      paint(scene, x, y, dx, dy, l, own * 0.8, s.hue, 0.34);
      // Two narrow leaves on every other step, one on each side, as the wallpaper has them.
      if (k & 1) continue;
      const q = 8 + ((k * 7 + s.steps * 5) % 9);
      paint(scene, x + (dx - dy * 0.42) * q, y + (dy + dx * 0.42) * q, dx - dy * 0.42, dy + dx * 0.42, l, own * 0.85, s.hue, 0.22);
      paint(scene, x + (dx + dy * 0.42) * q, y + (dy - dx * 0.42) * q, dx + dy * 0.42, dy - dx * 0.42, l, own * 1.05, s.hue, 0.22);
    }
  }

  // How much each cell stands out from the ones around it, as the wallpaper does it.
  average(ink, near, cols, rows);

  let drawn = 0;
  for (let i = 0; i < hits.length; i++) {
    if (!hits[i]) continue;
    const grain = scene.grain[i];
    if (mask && mask[i] < 0.08 + grain * 0.9) continue;
    if (ink[i] < 0.03) continue;
    const rel = (ink[i] / Math.max(near[i], 0.02)) ** 1.25;
    // dirX, dirY hold the doubled angle: compare it with fixed cosines instead of atan2.
    const size = Math.sqrt(dirX[i] * dirX[i] + dirY[i] * dirY[i]);
    const flat = dirX[i] > 0.75 * size;
    const upright = dirX[i] < -0.74 * size;
    const set = flat ? 0 : upright ? 2 : dirY[i] < 0 ? 1 : 3;
    const weight = (rel - 0.42) / 1.15 + (((grain * 7) % 1) - 0.5) * 0.22;
    const glyphSet = (scene.alt[i] ? LEAF_ALT : LEAF)[set];
    const glyph = glyphSet[Math.floor(Math.min(0.999, clamp01(weight)) * glyphSet.length)];
    if (!glyph) continue;
    glyphs[i] = glyph;
    swatches[i] = leafSwatch(light[i], (depth[i] * (0.62 + 0.62 * Math.min(1.35, rel))) / BRIGHT, hue[i]);
  }

  for (const [cell, glyph, swatch] of scene.trunk) {
    if (mask && mask[cell] < 0.5) continue;
    const y = ((cell / cols) | 0) + 0.5;
    // Leaves hang in front of the upper trunk; the lower trunk stays bare.
    const sceneY = (y - oy) / ky;
    if (hits[cell] && sceneY < SCENE.horizon - 300 && lattice(cell, 5) > 0.35) continue;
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
