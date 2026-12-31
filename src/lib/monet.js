// Claude Monet–inspired impressionist ASCII painting engine.
// Shares the calligraphic brushstroke grammar, organic grain, twilight/paper
// palette harmony, and single-draw-call sprite atlas pipeline of `willow.js`.
//
// Instead of coarse noise-multiplied rectangles, every scene is composed from
// layered directional strokes (Bezier currents, hanging fronds, arched bridges,
// botanical vines, flowing silk strands), broken-color optical mixing, horizontal
// water reflections, and drifting light motes. Pure functions only (no DOM).
import { lattice } from './nebula';
import { mixRgb } from './asciiShader';
import { createRandom, WILLOW_GLYPHS } from './willow';

export const MONET_GLYPHS = WILLOW_GLYPHS;
const CH = Object.create(null);
for (let i = 0; i < MONET_GLYPHS.length; i++) CH[MONET_GLYPHS[i]] = i;
const pool = (s) => [...s].map((c) => CH[c]);

// Directional impressionist brushstroke pools (light to heavy), matching willow.js.
const STROKE = [
  pool('.-~~=~'),     // 0: flat / water ripple / horizon mist
  pool('.,;///'),     // 1: rising diagonal
  pool('.:!||l'),     // 2: vertical / hanging frond / reflection column
  pool(".'`\\\\\\"),  // 3: falling diagonal
];
const STROKE_ALT = [
  pool('.,-~=~'),
  pool('.,;/(/'),
  pool(".':|!/"),
  pool('.,`\\|\\'),
];
const DAB = pool(".,'`~;:*");
const STRUCTURE = pool(':;vxnowqdpbmO0Q&$%#');
const DRIFT = pool("'`,~-*");

export const MONET_PALETTES = {
  dark: {
    light: false,
    // Giverny at twilight — harmonised 1-to-1 with Caelestia dark tokens.
    shadow: [108, 128, 224],   // deep periwinkle shadow
    mist: [139, 139, 141],     // twilight silver fog
    water: [127, 208, 245],    // Giverny pond aqua (--ok)
    lilac: [176, 182, 255],    // lavender iris (willow moss)
    blossom: [204, 188, 255],  // pale Monet rose-lilac (--signal)
    moon: [238, 241, 255],     // moonlight specular white
    signal: [204, 188, 255],   // WebGL2 lantern tint (matches blossom)
    core: [238, 241, 255],     // WebGL2 lantern highlight (matches moon)
    ink: [215, 218, 236],
  },
  light: {
    light: true,
    // Giverny morning on warm paper — harmonised with :root[data-theme='light'].
    shadow: [47, 83, 137],     // Prussian water blue (--accent)
    mist: [96, 102, 118],      // slate mist
    water: [43, 116, 69],      // Giverny willow-green (--ok)
    lilac: [78, 96, 140],      // soft iris slate
    blossom: [138, 79, 6],     // warm Monet ochre (--signal)
    moon: [92, 52, 4],         // deep warm ink highlight
    signal: [138, 79, 6],      // WebGL2 lantern tint (matches blossom)
    core: [92, 52, 4],         // WebGL2 lantern highlight (matches moon)
    ink: [74, 58, 38],
  },
};

const TONES = 10;     // light ramp per hue family
const DIMS = 4;       // depth/alpha steps per tone
const WARM_BANDS = 2; // 0 = cool water/lilac, 1 = warm blossom/moonlight
const STRUCT_TONES = 8;
export const STRUCT_SWATCH = WARM_BANDS * TONES * DIMS;
export const MONET_FPS = 12;
export const MONET_LOOP_S = 14;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = Math.PI * 2;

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

function brokenColor(p, light, warm) {
  if (warm === 0) {
    // Cool Giverny pond harmony: shadow -> water aqua -> lilac -> moonlight
    const mid = mixRgb(p.water, p.lilac, 0.52);
    const dark = mixRgb(p.shadow, p.mist, 0.28);
    if (light < 0.35) return mixRgb(dark, mid, light / 0.35);
    if (light < 0.7) return mixRgb(mid, p.water, (light - 0.35) / 0.35);
    return mixRgb(p.water, p.moon, (light - 0.7) / 0.3);
  }
  // Warm Monet reflection harmony: lilac -> blossom -> moonlight/ochre
  const dark = mixRgb(p.shadow, p.lilac, 0.5);
  if (light < 0.35) return mixRgb(dark, p.lilac, light / 0.35);
  if (light < 0.7) return mixRgb(p.lilac, p.blossom, (light - 0.35) / 0.35);
  return mixRgb(p.blossom, p.moon, (light - 0.7) / 0.3);
}

/** 88 painterly swatches: cool & warm Monet ramps (tone x depth) + timber/structure ramp. */
export function monetSwatches(p = MONET_PALETTES.dark) {
  const out = [];
  for (let warm = 0; warm < WARM_BANDS; warm++) {
    for (let tone = 0; tone < TONES; tone++) {
      const fg = brokenColor(p, tone / (TONES - 1), warm);
      for (let dim = 0; dim < DIMS; dim++) {
        const a = (p.light ? 0.28 : 0.2) + ((p.light ? 0.66 : 0.78) * dim) / (DIMS - 1);
        out.push({ fg, a, bg: fg, ba: a * (p.light ? 0.04 : 0.055) });
      }
    }
  }
  for (let i = 0; i < STRUCT_TONES; i++) {
    const k = i / (STRUCT_TONES - 1);
    const fg = mixRgb(p.mist, mixRgb(p.ink, p.blossom, 0.45), 0.3 + 0.7 * k);
    out.push({ fg, a: 0.26 + 0.7 * k, bg: fg, ba: 0.08 * k });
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

/** Reusable per-grid painter buffers + organic per-cell grain (allocated once per resize). */
export function createMonetCanvas(cols, rows) {
  const total = cols * rows;
  const grain = new Float32Array(total);
  const lock = new Float32Array(total);
  const alt = new Uint8Array(total);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      grain[i] = lattice(x * 3 + 11, y * 5 + 17);
      lock[i] = 0.58 + 0.84 * noise(x * 0.24 - y * 0.11, y * 0.13 + 3);
      alt[i] = lattice(x * 7 + 3, y * 13 + 5) > 0.55 ? 1 : 0;
    }
  }
  return {
    cols,
    rows,
    total,
    grain,
    lock,
    alt,
    hits: new Float32Array(total),
    light: new Float32Array(total),
    depth: new Float32Array(total),
    dirX: new Float32Array(total),
    dirY: new Float32Array(total),
    warm: new Float32Array(total),
    dab: new Uint8Array(total),
    struct: new Uint8Array(total),
  };
}

function clearCanvas(c) {
  c.hits.fill(0);
  c.light.fill(0);
  c.depth.fill(0);
  c.dirX.fill(0);
  c.dirY.fill(0);
  c.warm.fill(0);
  c.dab.fill(0);
  c.struct.fill(0);
}

/** Deposit one painterly brushstroke sample into cell (cx, cy). */
function deposit(c, cx, cy, dx, dy, light, depth, warm = 0, isDab = 0, isStruct = 0) {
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
  if (isDab) c.dab[i] = 1;
  if (isStruct) c.struct[i] = 1;
}

/** Paint a flowing Bezier curve with tapered strokes and organic width. */
function strokeBezier(c, points, steps, { light = 0.65, depth = 0.7, warm = 0, width = 1, shimmer = 0, phase = 0, isStruct = 0, isDab = 0, pulseFn = null } = {}) {
  let prev = bezier(points, 0);
  for (let s = 1; s <= steps; s++) {
    const f = s / steps;
    const pt = bezier(points, f);
    const dx = pt[0] - prev[0];
    const dy = (pt[1] - prev[1]) * 2;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = (dx / len) * 0.5;
    const mod = pulseFn ? pulseFn(f) : 1;
    const l = clamp01((light + shimmer * Math.sin(f * 10 + phase)) * mod);
    const d = clamp01(depth * (0.45 + 0.55 * Math.sin(f * Math.PI)) * mod + 0.25 * depth);
    const half = (width - 1) * 0.5;
    for (let o = -half; o <= half + 0.01; o += 0.7) {
      const edgeFade = width > 1 ? 1 - Math.abs(o) / (half + 0.9) : 1;
      deposit(c, pt[0] + px * o, pt[1] + py * o, dx, dy, l * (0.7 + 0.3 * edgeFade), d * edgeFade, warm, isDab, isStruct);
    }
    prev = pt;
  }
}

/** Paint a Monet impressionist oval dab (broken horizontal/curved taches, never a solid block). */
function paintTache(c, cx, cy, rx, ry, { light = 0.65, depth = 0.7, warm = 0, tilt = 0, isDab = 1, t = 0 } = {}) {
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(c.cols - 1, Math.ceil(cx + rx + 1));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(c.rows - 1, Math.ceil(cy + ry + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(0.8, rx);
      const ny = (y - cy) / Math.max(0.8, ry);
      const r2 = nx * nx + ny * ny;
      if (r2 > 1.15) continue;
      const n = noise(x * 0.28 + t * 0.15, y * 0.35 + 4);
      const falloff = Math.exp(-r2 * 1.45) * (0.55 + 0.75 * n);
      if (falloff < 0.22) continue;
      const dx = 1;
      const dy = tilt + 0.25 * Math.sin(x * 0.4 + y * 0.7);
      deposit(c, x, y, dx, dy, clamp01(light * (0.55 + 0.6 * falloff)), clamp01(depth * falloff), warm, isDab && r2 < 0.45 ? 1 : 0, 0);
    }
  }
}

/** Paint a shimmering horizontal Monet pond water band with broken ripple reflections. */
function paintWater(c, x0, x1, yTop, yBot, t, { light = 0.38, depth = 0.45, warm = 0, moonX = null, moonSpread = 12 } = {}) {
  const startY = Math.max(0, Math.floor(yTop));
  const endY = Math.min(c.rows - 1, Math.ceil(yBot));
  const startX = Math.max(0, Math.floor(x0));
  const endX = Math.min(c.cols - 1, Math.ceil(x1));
  for (let y = startY; y <= endY; y++) {
    const v = (y - yTop) / Math.max(1, yBot - yTop);
    for (let x = startX; x <= endX; x++) {
      const ripple = Math.sin(x * 0.22 - t * 1.8 + y * 1.7) * 0.5 + 0.5;
      const clump = noise(x * 0.14 + t * 0.25, y * 0.65);
      if (clump * 0.7 + ripple * 0.4 < 0.52) continue;
      let l = light * (0.65 + 0.45 * ripple) * (1 - 0.35 * v);
      let d = depth * (0.45 + 0.55 * clump) * (0.75 + 0.25 * Math.sin(v * Math.PI));
      let w = warm;
      if (moonX !== null) {
        const wobble = Math.sin(y * 1.6 - t * 2.4) * (1.8 + v * 3.5);
        const mx = Math.abs(x - (moonX + wobble)) / (moonSpread * (0.55 + v * 0.85));
        const glint = Math.exp(-mx * mx * 1.8) * (0.55 + 0.45 * ripple);
        l = clamp01(l + glint * 0.72);
        d = clamp01(d + glint * 0.6);
        w = clamp01(w + glint * 0.85);
      }
      deposit(c, x, y, 1, 0.04 * Math.sin(x * 0.3 + t), l, d, w, 0, 0);
    }
  }
}

/** Paint a hanging willow-style botanical frond (shared organic signature with WillowField). */
function paintFrond(c, sx, sy, lengthSteps, sway, phase, { light = 0.6, depth = 0.65, warm = 0 } = {}) {
  let x = sx;
  let y = sy;
  let angle = Math.PI * 0.5 + sway * 0.25;
  for (let k = 0; k < lengthSteps; k++) {
    const f = k / Math.max(1, lengthSteps);
    angle += (Math.PI * 0.5 + sway * (0.35 + 0.6 * f) + 0.14 * Math.sin(phase + k * 0.45) - angle) * 0.22;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    x += dx * 0.85;
    y += dy * 0.55;
    const clump = noise(x * 0.25 + 12, y * 0.25 + 7);
    if (clump < 0.26) continue;
    deposit(c, x, y, dx, dy * 2, clamp01(light * (0.55 + 0.55 * f) * (0.7 + 0.5 * clump)), clamp01(depth * (0.9 - 0.35 * f)), warm, 0, 0);
  }
}

/** Resolve accumulated brushstrokes into (glyphs, swatches) with organic clearing & grain. */
function resolveCanvas(c, glyphs, swatches, mask, t, drifters = null) {
  const { cols, rows, hits, light, depth, dirX, dirY, warm, dab, struct, grain, lock, alt } = c;
  glyphs.fill(0);
  swatches.fill(0);

  for (let i = 0; i < hits.length; i++) {
    const g = grain[i];
    if (mask && mask[i] < 0.08 + g * 0.88) continue;
    if (!hits[i]) continue;
    const lk = depth[i] * lock[i];
    if (lk < 0.16 + 0.14 * g) continue;

    if (struct[i] && hits[i] > 0.5) {
      const shade = clamp01(light[i] * 0.78 + depth[i] * 0.25);
      glyphs[i] = STRUCTURE[Math.min(STRUCTURE.length - 1, Math.floor(shade ** 0.85 * STRUCTURE.length))];
      swatches[i] = STRUCT_SWATCH + Math.min(STRUCT_TONES - 1, Math.floor(shade * STRUCT_TONES));
      continue;
    }

    const weight = clamp01(lk * 0.72 + Math.min(4, hits[i]) * 0.055 + (g - 0.5) * 0.28);
    if (dab[i] && g > 0.35) {
      glyphs[i] = DAB[Math.min(DAB.length - 1, Math.floor(clamp01(light[i] * 0.85 + g * 0.25) * DAB.length))];
    } else {
      const size = Math.sqrt(dirX[i] * dirX[i] + dirY[i] * dirY[i]);
      const flat = dirX[i] > 0.7 * size;
      const upright = dirX[i] < -0.68 * size;
      const set = flat ? 0 : upright ? 2 : dirY[i] < 0 ? 1 : 3;
      const glyphSet = (alt[i] ? STROKE_ALT : STROKE)[set];
      glyphs[i] = glyphSet[Math.min(glyphSet.length - 1, Math.floor(weight * glyphSet.length))];
    }
    // Optical broken-color dithering: warm flecks interlace with cool strokes.
    const warmBit = warm[i] + (g - 0.5) * 0.32 > 0.45 ? 1 : 0;
    swatches[i] = pickSwatch(light[i], lk * 0.65 + light[i] * 0.45, warmBit);
  }

  // Drifting Monet light motes / petals / sparks carried by the breeze.
  if (drifters) {
    for (let k = 0; k < drifters.length; k++) {
      const [u0, v0, spanU, ampV, ch, warmBit] = drifters[k];
      const frac = (u0 + t / MONET_LOOP_S) % 1;
      const x = Math.floor((spanU[0] + (spanU[1] - spanU[0]) * frac) * cols);
      const y = Math.floor((v0 + ampV * Math.sin(frac * TAU * 2 + k)) * rows);
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const i = y * cols + x;
      if (glyphs[i] || (mask && mask[i] < 0.85)) continue;
      const edge = Math.min(1, frac * 8, (1 - frac) * 8);
      glyphs[i] = DRIFT[ch % DRIFT.length];
      swatches[i] = pickSwatch(0.65 + 0.35 * edge, edge * 0.75, warmBit);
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
      const twinkle = 0.5 + 0.5 * Math.sin(t * (1.2 + seed * 1.8) + seed * 40);
      if (open < 0.25) {
        glyphs[i] = CH['.'];
        swatches[i] = pickSwatch(0.16 + 0.12 * twinkle, 0.14, 0);
      } else {
        glyphs[i] = twinkle > 0.78 ? CH['*'] : twinkle > 0.45 ? CH['+'] : CH['.'];
        swatches[i] = pickSwatch(0.42 + 0.4 * twinkle, 0.38 + 0.35 * twinkle, seed > 0.998 ? 1 : 0);
      }
    }
  }
}

// Seeded drifting motes for ambient breeze (deterministic per stage bounds).
function makeDrifters(seed, count, uRange, vRange) {
  const rnd = createRandom(seed);
  return Array.from({ length: count }, () => [
    rnd(),
    rnd.range(vRange[0], vRange[1]),
    uRange,
    rnd.range(0.015, 0.045),
    Math.floor(rnd() * DRIFT.length),
    rnd() > 0.45 ? 1 : 0,
  ]);
}

const DRIFT_WIDE = makeDrifters(101, 26, [0.06, 0.96], [0.14, 0.84]);
const DRIFT_RIGHT = makeDrifters(202, 22, [0.54, 0.96], [0.16, 0.82]);

// -------------------------------------------------- 10 Monet ASCII paintings

/** 1. Expertise · ML & AI — Nymphéas (three floating water-lily clusters on twilight pond). */
function paintNympheas(c, t) {
  const { cols, rows } = c;
  paintWater(c, cols * 0.04, cols * 0.96, rows * 0.14, rows * 0.9, t, { light: 0.26, depth: 0.3, warm: 0 });
  const clusters = [
    { u: 0.26 + 0.04 * Math.cos(t * 0.22), v: 0.36 + 0.04 * Math.sin(t * 0.22), r: 1.1 },
    { u: 0.74 + 0.04 * Math.cos(t * 0.22 + 2.1), v: 0.34 + 0.04 * Math.sin(t * 0.22 + 2.1), r: 1.2 },
    { u: 0.54 + 0.04 * Math.cos(t * 0.22 + 4.2), v: 0.72 + 0.03 * Math.sin(t * 0.22 + 4.2), r: 1.15 },
  ];
  const rnd = createRandom(303);
  clusters.forEach((cl, ci) => {
    const cx = cl.u * cols;
    const cy = cl.v * rows;
    // Soft pond ripple halo around each floating lily cluster.
    for (let ring = 0; ring < 2; ring++) {
      const rx = cols * (0.105 + ring * 0.045) * cl.r;
      const ry = rows * (0.082 + ring * 0.036) * cl.r;
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const a = (k / 24) * TAU;
        pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
      for (let k = 0; k < 24; k += 4) {
        strokeBezier(c, [pts[k], pts[k + 1], pts[k + 2], pts[k + 3]], 14, {
          light: 0.54 - ring * 0.14, depth: 0.56 - ring * 0.14, warm: 0, shimmer: 0.15, phase: t * 2 + ci + k,
        });
      }
    }
    // Layered lily pads (cool aqua/lilac horizontal taches).
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * TAU + ci + t * 0.06;
      const px = cx + Math.cos(a) * cols * 0.052 * cl.r + rnd.normal(1.2);
      const py = cy + Math.sin(a) * rows * 0.044 * cl.r + rnd.normal(0.6);
      paintTache(c, px, py, cols * 0.048 * cl.r, rows * 0.04 * cl.r, { light: 0.68, depth: 0.84, warm: 0.2, isDab: 0, t });
    }
    // Luminous Monet lily blossom in the centre of each cluster (warm lilac/moonlight).
    paintTache(c, cx, cy - 0.4, cols * 0.034 * cl.r, rows * 0.036 * cl.r, { light: 0.98, depth: 0.98, warm: 0.98, isDab: 1, t });
  });
  return DRIFT_WIDE;
}

/** 2. Expertise · Full Stack — Sky, Bridge & Reflection (three poetic horizons). */
function paintHorizons(c, t) {
  const { cols, rows } = c;
  // Upper twilight clouds (soft broken horizon strokes).
  for (let i = 0; i < 6; i++) {
    const cx = cols * (0.14 + i * 0.15) + Math.sin(t * 0.35 + i) * 3;
    const cy = rows * (0.18 + (i % 2) * 0.05);
    paintTache(c, cx, cy, cols * 0.11, rows * 0.055, { light: 0.54, depth: 0.58, warm: 0.45, isDab: 0, t });
  }
  // Middle arched Giverny walkway spanning the horizon.
  const bridgeY = rows * 0.5;
  const arch = [
    [cols * 0.05, bridgeY + rows * 0.04],
    [cols * 0.35, bridgeY - rows * 0.07],
    [cols * 0.65, bridgeY - rows * 0.07],
    [cols * 0.95, bridgeY + rows * 0.04],
  ];
  strokeBezier(c, arch, 70, { light: 0.85, depth: 0.9, warm: 0.75, width: 2.2, shimmer: 0.15, phase: -t * 2 });
  strokeBezier(c, arch.map(([x, y]) => [x, y - rows * 0.05]), 64, { light: 0.68, depth: 0.75, warm: 0.4, width: 1.2 });
  // Vertical request filaments glistening from sky through bridge into water.
  for (let i = 0; i < 7; i++) {
    const fx = cols * (0.18 + i * 0.11);
    const wave = 0.55 + 0.45 * Math.sin(t * 2.4 - i * 0.9);
    strokeBezier(c, [[fx, rows * 0.2], [fx + Math.sin(t + i) * 1.4, rows * 0.5], [fx, rows * 0.84]], 32, {
      light: 0.45 + 0.45 * wave, depth: 0.42 + 0.35 * wave, warm: wave > 0.65 ? 0.8 : 0.2,
      pulseFn: (f) => 0.6 + 0.4 * Math.sin(f * 10 - t * 3.8 + i),
    });
  }
  // Lower pond water shimmer.
  paintWater(c, cols * 0.04, cols * 0.96, rows * 0.62, rows * 0.9, t, { light: 0.48, depth: 0.56, warm: 0.25, moonX: cols * 0.5, moonSpread: cols * 0.2 });
  return DRIFT_WIDE;
}

/** 3. Expertise / EPAM · Cloud & DevOps — Parlement dans le Brouillard (lanterns rising in mist). */
function paintMistLanterns(c, t, rightStage = false) {
  const { cols, rows } = c;
  const xStart = rightStage ? cols * 0.55 : cols * 0.12;
  const xEnd = rightStage ? cols * 0.96 : cols * 0.88;
  const span = xEnd - xStart;
  const waterY = rows * 0.66;
  const count = 6;
  const lit = Math.min(count, Math.floor(t * 0.85) % (count + 2));

  // Soft misty twilight horizon & pond water below.
  paintWater(c, xStart - 2, xEnd + 2, waterY, rows * 0.88, t, { light: 0.36, depth: 0.45, warm: 0.15 });

  for (let i = 0; i < count; i++) {
    const cx = xStart + ((i + 0.5) / count) * span;
    const h = rows * (0.22 + ((i * 7) % 3) * 0.065);
    const topY = waterY - h;
    const isUp = i < lit;
    const archW = span * 0.065;
    // Soft Gothic/lantern silhouette rising from mist.
    strokeBezier(c, [[cx - archW, waterY], [cx - archW, topY + 2], [cx, topY - 1.5], [cx + archW, topY + 2], [cx + archW, waterY]], 34, {
      light: isUp ? 0.78 : 0.36, depth: isUp ? 0.85 : 0.46, warm: isUp ? 0.55 : 0.1, width: 1.4,
    });
    if (isUp) {
      // Glowing warm lantern core inside the arch + shimmering reflection in water!
      paintTache(c, cx, topY + h * 0.42, archW * 0.85, h * 0.3, { light: 0.92, depth: 0.9, warm: 0.9, isDab: 1, t });
      paintWater(c, cx - archW * 1.4, cx + archW * 1.4, waterY + 0.5, rows * 0.88, t, {
        light: 0.55, depth: 0.62, warm: 0.78, moonX: cx, moonSpread: archW * 1.1,
      });
    }
  }
  return rightStage ? DRIFT_RIGHT : DRIFT_WIDE;
}

/** 4. Experience · MultiView IoT — Quatre Courants (4 braided silk river currents merging). */
function paintCurrents(c, t) {
  const { cols, rows } = c;
  const x0 = cols * 0.48;
  const xMerge = cols * 0.79;
  const x1 = cols * 0.97;
  const midY = rows * 0.5;
  const lanes = [0.22, 0.4, 0.6, 0.78];

  lanes.forEach((lane, idx) => {
    const sy = rows * lane;
    const warm = idx % 2 === 0 ? 0.25 : 0.75;
    // Each semantic view is painted as 3 delicate interlaced silk strands.
    for (let s = -1; s <= 1; s++) {
      const off = s * 1.25;
      const sway = Math.sin(t * 1.2 + idx * 1.4 + s) * 1.4;
      const pts = [
        [x0, sy + off],
        [x0 + (xMerge - x0) * 0.45, sy + off + sway],
        [xMerge - (xMerge - x0) * 0.12, midY + (sy - midY) * 0.18 + off * 0.5],
        [x1, midY + off * 0.45 + Math.sin(t * 1.8 + s) * 0.7],
      ];
      strokeBezier(c, pts, 56, {
        light: 0.62 + (s === 0 ? 0.24 : 0),
        depth: 0.68 + (s === 0 ? 0.2 : 0),
        warm,
        width: s === 0 ? 1.5 : 1,
        pulseFn: (f) => 0.72 + 0.32 * Math.sin(f * 12 - t * 3.8 + idx * 1.2),
      });
    }
  });
  // Luminous confluence bloom where all four currents unite.
  paintTache(c, xMerge + 2, midY, cols * 0.045, rows * 0.075, { light: 0.95, depth: 0.92, warm: 0.88, isDab: 1, t });
  return DRIFT_RIGHT;
}

/** 5. Experience · Amco International — Impression, Ondes (moonlit concentric ripples on water). */
function paintRipples(c, t) {
  const { cols, rows } = c;
  const cx = cols * 0.74;
  const cy = rows * 0.52;
  paintWater(c, cols * 0.5, cols * 0.97, rows * 0.18, rows * 0.86, t, { light: 0.26, depth: 0.32, warm: 0.1, moonX: cx, moonSpread: cols * 0.09 });
  // Bright moonlight droplet source.
  paintTache(c, cx, cy, cols * 0.028, rows * 0.04, { light: 0.98, depth: 0.96, warm: 0.95, isDab: 1, t });

  const rings = 5;
  const maxRx = cols * 0.22;
  const maxRy = rows * 0.32;
  const phase = (t * 0.28) % 1;
  for (let r = 0; r < rings; r++) {
    const k = (r / rings + phase) % 1;
    const rx = maxRx * (0.14 + 0.86 * k);
    const ry = maxRy * (0.14 + 0.86 * k);
    const fade = (1 - k) * Math.min(1, k * 5);
    const segs = 36;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * TAU;
      const a1 = ((s + 0.75) / segs) * TAU;
      const x = cx + Math.cos(a0) * rx;
      const y = cy + Math.sin(a0) * ry;
      const dx = -Math.sin(a0) * rx;
      const dy = Math.cos(a0) * ry * 2;
      const glint = 0.6 + 0.4 * Math.sin(a1 * 3 - t * 2);
      deposit(c, x, y, dx, dy, clamp01(0.45 + 0.52 * fade * glint), clamp01(0.88 * fade), k < 0.45 ? 0.75 : 0.2, 0, 0);
    }
  }
  return DRIFT_RIGHT;
}

/** 6. Experience · Tomato CV — Jardin de Giverny (botanical vine with swaying fruits + study frame). */
function paintBotanicalVine(c, t) {
  const { cols, rows } = c;
  const x0 = cols * 0.54;
  const x1 = cols * 0.96;
  const sway = Math.sin(t * 0.9) * 1.4;
  // Main graceful curving vine bough across the upper right sky (layered calligraphic strands).
  const mainVine = [
    [x0, rows * 0.25],
    [x0 + (x1 - x0) * 0.35, rows * 0.16 + sway * 0.4],
    [x0 + (x1 - x0) * 0.7, rows * 0.32 - sway * 0.4],
    [x1, rows * 0.21 + sway * 0.3],
  ];
  strokeBezier(c, mainVine, 64, { light: 0.76, depth: 0.88, warm: 0.28, width: 1.8 });
  strokeBezier(c, mainVine.map(([x, y], i) => [x, y + (i % 2 ? 1.1 : -0.9)]), 58, { light: 0.58, depth: 0.68, warm: 0.15, width: 1.2 });
  // Delicate hanging botanical tendrils (echoing the hero willow).
  for (let i = 0; i < 18; i++) {
    const [bx, by] = bezier(mainVine, 0.05 + (i / 18) * 0.9);
    paintFrond(c, bx, by, 8 + (i % 5) * 2.5, Math.sin(t * 0.7 + i) * 0.45, i * 1.1 + t, { light: 0.58, depth: 0.68, warm: 0.18 });
  }
  // Four hanging round fruits; one softly isolated by a whisper-thin optical sketch frame.
  const fruits = [
    [0.62, 0.44], [0.73, 0.62], [0.83, 0.42], [0.91, 0.6],
  ];
  const current = Math.floor(t * 0.85) % fruits.length;
  fruits.forEach(([fu, fv], idx) => {
    const fx = fu * cols + Math.sin(t * 1.1 + idx) * 0.8;
    const fy = fv * rows;
    const [anchorX, anchorY] = bezier(mainVine, 0.16 + idx * 0.23);
    strokeBezier(c, [[anchorX, anchorY], [(anchorX + fx) * 0.5, (anchorY + fy) * 0.5], [fx, fy - 2]], 16, { light: 0.52, depth: 0.6, warm: 0.15 });
    const focused = idx === current;
    paintTache(c, fx, fy, cols * 0.032, rows * 0.062, {
      light: focused ? 0.94 : 0.62, depth: focused ? 0.95 : 0.72, warm: focused ? 0.95 : 0.55, isDab: 1, t,
    });
    if (focused) {
      // Delicate corner brackets (Monet study frame, not a chunky box).
      const rx = cols * 0.05;
      const ry = rows * 0.095;
      const corners = [
        [[fx - rx, fy - ry + 2], [fx - rx, fy - ry], [fx - rx + 3, fy - ry]],
        [[fx + rx - 3, fy - ry], [fx + rx, fy - ry], [fx + rx, fy - ry + 2]],
        [[fx - rx, fy + ry - 2], [fx - rx, fy + ry], [fx - rx + 3, fy + ry]],
        [[fx + rx - 3, fy + ry], [fx + rx, fy + ry], [fx + rx, fy + ry - 2]],
      ];
      corners.forEach((pts) => strokeBezier(c, pts, 14, { light: 0.96, depth: 0.92, warm: 0.9 }));
    }
  });
  return DRIFT_RIGHT;
}

/** 7. Project · ForgeTask — Cathédrale de Lumière (twilight mist distilled into glowing rays). */
function paintCathedral(c, t) {
  const { cols, rows } = c;
  const prismX = cols * 0.74;
  const prismY = rows * 0.48;
  const waterY = rows * 0.72;

  // Pond reflection below.
  paintWater(c, cols * 0.56, cols * 0.97, waterY, rows * 0.88, t, { light: 0.36, depth: 0.45, warm: 0.4, moonX: prismX, moonSpread: cols * 0.09 });

  // Drifting atmospheric mist wisps sweeping in from the left into the arched light prism.
  for (let i = 0; i < 6; i++) {
    const sy = rows * (0.24 + i * 0.09);
    const wave = Math.sin(t * 1.1 + i * 1.3) * 1.6;
    strokeBezier(c, [
      [cols * 0.56, sy + wave],
      [cols * 0.65, sy + (prismY - sy) * 0.35 - wave * 0.5],
      [prismX - 1.5, prismY + (sy - prismY) * 0.14],
    ], 34, {
      light: 0.52 + 0.18 * (i % 2), depth: 0.62, warm: i % 2 ? 0.6 : 0.15,
      pulseFn: (f) => 0.65 + 0.35 * Math.sin(f * 9 - t * 3.4 + i),
    });
  }

  // Sculptural Gothic light facade (Rouen Cathedral twin spires + luminous rose window).
  const archW = cols * 0.068;
  const spireTop = rows * 0.14;
  const archTop = rows * 0.26;
  strokeBezier(c, [
    [prismX - archW, waterY],
    [prismX - archW, archTop + 2],
    [prismX - archW * 0.58, spireTop],
    [prismX - archW * 0.22, archTop + 4],
  ], 42, { light: 0.82, depth: 0.88, warm: 0.58, width: 1.5 });
  strokeBezier(c, [
    [prismX + archW * 0.22, archTop + 4],
    [prismX + archW * 0.58, spireTop + 1.5],
    [prismX + archW, archTop + 2],
    [prismX + archW, waterY],
  ], 42, { light: 0.82, depth: 0.88, warm: 0.68, width: 1.5 });
  strokeBezier(c, [
    [prismX - archW * 0.65, waterY],
    [prismX - archW * 0.65, prismY - 2],
    [prismX, archTop + 2],
    [prismX + archW * 0.65, prismY - 2],
    [prismX + archW * 0.65, waterY],
  ], 48, { light: 0.9, depth: 0.94, warm: 0.8, width: 1.6 });
  paintTache(c, prismX, prismY - 1, cols * 0.038, rows * 0.075, { light: 0.98, depth: 0.96, warm: 0.96, isDab: 1, t });

  // Three serene, shimmering horizontal rays of pure distilled light streaming right.
  [0.36, 0.48, 0.6].forEach((lane, i) => {
    const ly = rows * lane;
    strokeBezier(c, [
      [prismX + archW * 0.4, prismY + (ly - prismY) * 0.35],
      [cols * 0.86, ly + Math.sin(t * 1.4 + i) * 0.6],
      [cols * 0.97, ly],
    ], 36, {
      light: 0.84, depth: 0.85, warm: i === 1 ? 0.92 : 0.38, width: i === 1 ? 1.8 : 1.3,
      pulseFn: (f) => 0.72 + 0.32 * Math.sin(f * 10 - t * 4 + i * 1.5),
    });
  });
  return DRIFT_RIGHT;
}

/** 8. Project · In & Out — Impression, Soleil Levant (harbor lantern & sweeping water routes). */
function paintHarbor(c, t) {
  const { cols, rows } = c;
  const sunX = cols * 0.76;
  const sunY = rows * 0.34;
  const horizonY = rows * 0.56;

  // Soft distant twilight mist along the horizon.
  paintTache(c, cols * 0.64, horizonY - 2, cols * 0.09, rows * 0.045, { light: 0.4, depth: 0.46, warm: 0.25, isDab: 0, t });
  paintTache(c, cols * 0.88, horizonY - 2, cols * 0.09, rows * 0.045, { light: 0.4, depth: 0.46, warm: 0.25, isDab: 0, t });

  // Luminous Impression, Sunrise orb hovering softly above the harbor mist.
  paintTache(c, sunX, sunY, cols * 0.045, rows * 0.082, { light: 0.98, depth: 0.96, warm: 0.98, isDab: 1, t });
  paintTache(c, sunX, sunY, cols * 0.075, rows * 0.13, { light: 0.52, depth: 0.48, warm: 0.7, isDab: 0, t });

  // Shimmering Impressionist harbor water + vertical sun reflection path!
  paintWater(c, cols * 0.55, cols * 0.97, horizonY, rows * 0.88, t, {
    light: 0.44, depth: 0.56, warm: 0.22, moonX: sunX, moonSpread: cols * 0.065,
  });

  // Sweeping graceful Bezier water routes fanning from the harbor lantern toward distant shore lights.
  const shores = [
    [0.57, 0.66], [0.58, 0.78], [0.64, 0.85],
    [0.95, 0.64], [0.95, 0.76], [0.89, 0.85],
  ];
  shores.forEach(([su, sv], idx) => {
    const sx = su * cols;
    const sy = sv * rows;
    const midX = (sunX + sx) * 0.5;
    const curveY = (horizonY + sy) * 0.5 - rows * 0.04;
    strokeBezier(c, [[sunX, horizonY + 1], [midX, curveY], [sx, sy]], 30, {
      light: 0.74, depth: 0.76, warm: idx % 2 ? 0.75 : 0.22, width: 1.2,
      pulseFn: (f) => 0.65 + 0.4 * Math.sin(f * 10 - t * 3.8 + idx),
    });
    paintTache(c, sx, sy, 2.2, 1.4, { light: 0.88, depth: 0.86, warm: 0.88, isDab: 1, t });
  });
  return DRIFT_RIGHT;
}

/** 9. Project · Connect the Schools — Le Pont Japonais (Japanese footbridge & lily reflections). */
function paintJapaneseBridge(c, t) {
  const { cols, rows } = c;
  const x0 = cols * 0.56;
  const x1 = cols * 0.96;
  const span = x1 - x0;
  const bankY = rows * 0.56;
  const archH = rows * 0.14;
  const waterY = rows * 0.59;

  // Shimmering Giverny lily pond underneath the bridge.
  paintWater(c, x0, x1, waterY, rows * 0.88, t, { light: 0.4, depth: 0.5, warm: 0.18, moonX: (x0 + x1) * 0.5, moonSpread: span * 0.24 });

  // Delicate weeping willow fronds framing both ends of the bridge!
  for (let i = 0; i < 9; i++) {
    paintFrond(c, x0 + i * 1.3, rows * (0.16 + (i % 3) * 0.045), 14 + (i % 4) * 3.5, Math.sin(t * 0.7 + i) * 0.48, i + t, {
      light: 0.68, depth: 0.76, warm: 0.22,
    });
    paintFrond(c, x1 - i * 1.3, rows * (0.18 + (i % 3) * 0.045), 13 + (i % 4) * 3.5, Math.sin(t * 0.7 + i + 2) * 0.48, i + 3 + t, {
      light: 0.68, depth: 0.76, warm: 0.26,
    });
  }

  // Arched Japanese footbridge: lower timber deck, upper handrail, and vertical pickets.
  const deck = [
    [x0 + span * 0.05, bankY],
    [x0 + span * 0.35, bankY - archH],
    [x0 + span * 0.65, bankY - archH],
    [x1 - span * 0.05, bankY],
  ];
  const rail = deck.map(([x, y]) => [x, y - rows * 0.075]);
  strokeBezier(c, deck, 56, { light: 0.84, depth: 0.92, warm: 0.65, width: 1.8, isStruct: 1 });
  strokeBezier(c, rail, 52, { light: 0.86, depth: 0.88, warm: 0.8, width: 1.2 });

  for (let p = 1; p < 10; p++) {
    const f = p / 10;
    const [dx, dy] = bezier(deck, f);
    const [rx, ry] = bezier(rail, f);
    strokeBezier(c, [[dx, dy], [rx, ry]], 6, { light: 0.72, depth: 0.76, warm: 0.5 });
  }

  // Broken mirrored reflection of the arch shimmering upside-down in the pond!
  const mirrored = deck.map(([x, y]) => [x + Math.sin(t * 2 + x * 0.2) * 0.9, waterY + (waterY - y) * 0.82]);
  strokeBezier(c, mirrored, 48, {
    light: 0.54, depth: 0.58, warm: 0.35, width: 1.5,
    pulseFn: (f) => 0.55 + 0.45 * Math.sin(f * 14 - t * 3.2),
  });

  // Floating lily blossoms beneath the arch + glowing lantern motes crossing the bridge.
  paintTache(c, x0 + span * 0.34, rows * 0.77, 3.2, 1.8, { light: 0.88, depth: 0.86, warm: 0.9, isDab: 1, t });
  paintTache(c, x0 + span * 0.68, rows * 0.8, 3.6, 1.9, { light: 0.85, depth: 0.84, warm: 0.85, isDab: 1, t });
  const cross = (t * 0.24) % 1;
  const [mx, my] = bezier(rail, cross);
  const [mx2, my2] = bezier(rail, 1 - cross);
  paintTache(c, mx, my - 0.5, 2.2, 1.6, { light: 1, depth: 0.98, warm: 1, isDab: 1, t });
  paintTache(c, mx2, my2 - 0.5, 2.0, 1.5, { light: 0.92, depth: 0.9, warm: 0.3, isDab: 1, t });
  return DRIFT_RIGHT;
}

/** 10. Project · Hack2Dawn — Voile au Vent (fluid multi-strand silk banner in twilight wind). */
function paintSilkBanner(c, t) {
  const { cols, rows } = c;
  const mastX = cols * 0.63;
  const topY = rows * 0.18;
  const waterY = rows * 0.7;
  const bannerW = cols * 0.3;
  const bannerH = rows * 0.32;

  // Twilight water reflections below the mast.
  paintWater(c, cols * 0.55, cols * 0.96, waterY, rows * 0.88, t, {
    light: 0.4, depth: 0.5, warm: 0.32, moonX: mastX + bannerW * 0.35, moonSpread: bannerW * 0.45,
  });

  // Slender timber mast slightly flexing in the wind + glowing finial.
  const flex = Math.sin(t * 1.4) * 0.9;
  strokeBezier(c, [
    [mastX, waterY + 1],
    [mastX + flex * 0.3, (topY + waterY) * 0.5],
    [mastX + flex, topY],
  ], 36, { light: 0.85, depth: 0.92, warm: 0.5, width: 1.5, isStruct: 1 });
  paintTache(c, mastX + flex, topY - 0.5, 1.8, 1.2, { light: 1, depth: 0.98, warm: 1, isDab: 1, t });

  // Multi-strand silk pennant simulated with fluid travelling waves (sister physics to willow.js!).
  const strands = 14;
  for (let s = 0; s < strands; s++) {
    const v = s / (strands - 1);
    const sy = topY + 1 + v * bannerH;
    const isStripe = Math.abs(v - 0.5) < 0.16;
    const reach = bannerW * (1 - 0.18 * (1 - Math.abs(v - 0.5) * 2));
    const steps = 30;
    let prevX = mastX + flex * (1 - v * 0.35);
    let prevY = sy;
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const wave = Math.sin(u * 5.2 - t * 3.8 + v * 1.4) * rows * 0.045 * u;
      const flutter = Math.sin(u * 10 - t * 6 + s) * 0.45 * u * u;
      const nx = mastX + flex * (1 - u) + u * reach;
      const ny = sy + wave + flutter;
      const light = clamp01((isStripe ? 0.88 : 0.62) + 0.24 * Math.sin(u * 8 - t * 3.8));
      const depth = clamp01((0.88 - 0.24 * u) * (isStripe ? 1.05 : 0.9));
      deposit(c, nx, ny, nx - prevX, (ny - prevY) * 2, light, depth, isStripe ? 0.92 : 0.28, 0, 0);
      prevX = nx;
      prevY = ny;
    }
  }
  return DRIFT_RIGHT;
}

/** 11. Project · Who Leads? (NTU Robotics) — Deux Rives (two coordinated arcs passing light over water). */
function paintDuet(c, t) {
  const { cols, rows } = c;
  const x0 = cols * 0.56;
  const x1 = cols * 0.96;
  const midX = (x0 + x1) * 0.5;
  const waterY = rows * 0.68;

  // Shimmering Giverny twilight water below.
  paintWater(c, x0, x1, waterY, rows * 0.88, t, { light: 0.38, depth: 0.48, warm: 0.25, moonX: midX, moonSpread: (x1 - x0) * 0.26 });

  // Two opposing graceful botanical/silk arcs leaning inward toward each other (lead & follow).
  const swayA = Math.sin(t * 1.15) * 1.4;
  const swayB = Math.sin(t * 1.15 + 0.6) * 1.4;
  const tipL = [midX - cols * 0.055 + swayA * 0.5, rows * 0.43 + swayA * 0.25];
  const tipR = [midX + cols * 0.055 + swayB * 0.5, rows * 0.43 - swayB * 0.25];

  for (let s = -1; s <= 1; s++) {
    const off = s * 1.3;
    strokeBezier(c, [
      [x0 + 2 + off, waterY],
      [x0 + (midX - x0) * 0.38 + off, rows * 0.32 + swayA * 0.3],
      [tipL[0], tipL[1] + off * 0.4],
    ], 42, { light: 0.72 + (s === 0 ? 0.18 : 0), depth: 0.8, warm: 0.22, width: s === 0 ? 1.6 : 1.1 });

    strokeBezier(c, [
      [x1 - 2 + off, waterY],
      [x1 - (x1 - midX) * 0.38 + off, rows * 0.32 - swayB * 0.3],
      [tipR[0], tipR[1] + off * 0.4],
    ], 42, { light: 0.72 + (s === 0 ? 0.18 : 0), depth: 0.8, warm: 0.78, width: s === 0 ? 1.6 : 1.1 });
  }

  // Luminous carried light bar / handover pulse gliding between both arcs.
  strokeBezier(c, [tipL, [midX, (tipL[1] + tipR[1]) * 0.5 - 1.2], tipR], 24, {
    light: 0.98, depth: 0.96, warm: 0.94, width: 1.8,
  });
  const pass = 0.5 + 0.42 * Math.sin(t * 1.8);
  const px = tipL[0] + (tipR[0] - tipL[0]) * pass;
  const py = tipL[1] + (tipR[1] - tipL[1]) * pass - 0.6;
  paintTache(c, px, py, 2.8, 2.2, { light: 1, depth: 0.98, warm: 1, isDab: 1, t });

  // Soft willow tendrils draping off the outer shoulders.
  for (let i = 0; i < 4; i++) {
    paintFrond(c, x0 + 3 + i * 1.8, rows * (0.34 + i * 0.03), 10 + i * 2, Math.sin(t * 0.8 + i) * 0.4, i + t, { light: 0.56, depth: 0.64, warm: 0.18 });
    paintFrond(c, x1 - 3 - i * 1.8, rows * (0.34 + i * 0.03), 10 + i * 2, Math.sin(t * 0.8 + i + 2) * 0.4, i + 2 + t, { light: 0.56, depth: 0.64, warm: 0.68 });
  }
  return DRIFT_RIGHT;
}

/** 12. Project · Copy or Keep? (NTU PP) — Reflets de Mémoire (scattered water pages compacting into luminous bands). */
function paintReflections(c, t) {
  const { cols, rows } = c;
  const x0 = cols * 0.56;
  const x1 = cols * 0.96;
  const midX = (x0 + x1) * 0.5;
  const waterY = rows * 0.64;

  // Shimmering Giverny pond below.
  paintWater(c, x0, x1, waterY, rows * 0.88, t, { light: 0.36, depth: 0.46, warm: 0.28, moonX: x0 + (x1 - x0) * 0.72, moonSpread: (x1 - x0) * 0.2 });

  // Left half of stage: sparse evicted/surviving horizontal reflection pages drifting right.
  const slots = [0.22, 0.3, 0.38, 0.46, 0.54, 0.6];
  slots.forEach((sv, idx) => {
    const sy = rows * sv;
    const survivor = idx % 2 === 0;
    const drift = Math.sin(t * 1.4 + idx * 1.1) * 1.2;
    if (survivor) {
      // Surviving tokens glide smoothly across into the dense compacted pages on the right.
      const targetY = rows * (0.34 + (idx / 2) * 0.085);
      strokeBezier(c, [
        [x0 + 1, sy + drift * 0.4],
        [midX - 2, sy + (targetY - sy) * 0.45],
        [midX + 3, targetY],
        [x1 - 2, targetY + Math.sin(t * 1.8 + idx) * 0.4],
      ], 48, {
        light: 0.84, depth: 0.88, warm: idx === 2 ? 0.9 : 0.3, width: 1.7,
        pulseFn: (f) => 0.7 + 0.34 * Math.sin(f * 11 - t * 4.2 + idx),
      });
    } else {
      // Evicted slots dissolve gently into faint twilight mist on the left.
      paintTache(c, x0 + (midX - x0) * 0.45 + drift, sy, (midX - x0) * 0.32, 1.3, {
        light: 0.34, depth: 0.38, warm: 0.12, isDab: 0, t,
      });
    }
  });

  // Compact dense luminous memory band glowing softly on the right horizon.
  paintTache(c, x0 + (x1 - x0) * 0.78, rows * 0.42, (x1 - x0) * 0.14, rows * 0.13, {
    light: 0.9, depth: 0.82, warm: 0.82, isDab: 1, t,
  });
  return DRIFT_RIGHT;
}

export const MONET_SCENES = {
  nympheas: (c, t) => paintNympheas(c, t),
  horizons: (c, t) => paintHorizons(c, t),
  mistLanterns: (c, t) => paintMistLanterns(c, t, false),
  currents: (c, t) => paintCurrents(c, t),
  mistLanternsRight: (c, t) => paintMistLanterns(c, t, true),
  ripples: (c, t) => paintRipples(c, t),
  vine: (c, t) => paintBotanicalVine(c, t),
  reflections: (c, t) => paintReflections(c, t),
  duet: (c, t) => paintDuet(c, t),
  cathedral: (c, t) => paintCathedral(c, t),
  harbor: (c, t) => paintHarbor(c, t),
  bridge: (c, t) => paintJapaneseBridge(c, t),
  sail: (c, t) => paintSilkBanner(c, t),
};

/**
 * Render one frame of a Monet scene (optionally cross-fading from `fromId` while
 * `blend` goes 0 -> 1) into `(glyphs, swatches)` buffers. Returns drawn cells.
 */
export function renderMonet(canvas, sceneId, time, glyphs, swatches, mask = null, fromId = null, blend = 1) {
  const paintTo = MONET_SCENES[sceneId] || MONET_SCENES.nympheas;
  clearCanvas(canvas);
  const drifters = paintTo(canvas, time);

  // Smooth impressionist cross-fade: scale active strokes by blend and layer previous scene.
  if (fromId && fromId !== sceneId && blend < 1 && MONET_SCENES[fromId]) {
    const e = blend * blend * (3 - 2 * blend);
    const prevHits = new Float32Array(canvas.hits);
    const prevLight = new Float32Array(canvas.light);
    const prevDepth = new Float32Array(canvas.depth);
    const prevDirX = new Float32Array(canvas.dirX);
    const prevDirY = new Float32Array(canvas.dirY);
    const prevWarm = new Float32Array(canvas.warm);
    const prevDab = new Uint8Array(canvas.dab);
    const prevStruct = new Uint8Array(canvas.struct);

    clearCanvas(canvas);
    MONET_SCENES[fromId](canvas, time);
    for (let i = 0; i < canvas.total; i++) {
      const a = 1 - e;
      const b = e;
      canvas.hits[i] = canvas.hits[i] * a + prevHits[i] * b;
      canvas.light[i] = canvas.light[i] * a + prevLight[i] * b;
      canvas.depth[i] = canvas.depth[i] * a + prevDepth[i] * b;
      canvas.dirX[i] = canvas.dirX[i] * a + prevDirX[i] * b;
      canvas.dirY[i] = canvas.dirY[i] * a + prevDirY[i] * b;
      canvas.warm[i] = canvas.warm[i] * a + prevWarm[i] * b;
      canvas.dab[i] = b > 0.5 ? prevDab[i] : canvas.dab[i];
      canvas.struct[i] = b > 0.5 ? prevStruct[i] : canvas.struct[i];
    }
  }

  resolveCanvas(canvas, glyphs, swatches, mask, time, drifters);
  let drawn = 0;
  for (let i = 0; i < glyphs.length; i++) if (glyphs[i]) drawn++;
  return drawn;
}
