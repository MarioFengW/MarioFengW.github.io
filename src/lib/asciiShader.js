// Ansenjeo-inspired glyph-framebuffer shader for AsciiField: semantic material
// glyph pools, directional contour strokes (/ \ | -) and Bayer-smoothed tone steps.
// Each frame is written as two index buffers (glyph, swatch) that a renderer blits
// from a pre-baked sprite atlas. Pure functions only (no DOM), unit-tested with Vitest.
import { clamp } from './ascii';
import { lattice, nebulaSample, sculpt } from './nebula';

// Glyph alphabet baked into the sprite atlas columns (index 0 = empty).
export const ATLAS_GLYPHS = " .,:;~-=/\\|_+#%@^*'";
const CH = Object.create(null);
for (let i = 0; i < ATLAS_GLYPHS.length; i++) CH[ATLAS_GLYPHS[i]] = i;

export const MATERIAL_GLYPHS = {
  star: ['.', ':', '+', '*'],
  mist: ['.', ',', ':', '~', '-'],
  body: [',', ';', '~', '=', '+'],
  dense: [':', '=', '+', '%', '#', '@'],
  ember: ["'", '^', '*', '%', '@'],
};
const POOL = Object.fromEntries(Object.entries(MATERIAL_GLYPHS).map(([k, v]) => [k, v.map((c) => CH[c])]));

// Atlas rows: each swatch bakes a glyph colour and a faint cell tint (see getSwatches).
export const SWATCH = {
  DUST: 0,
  MIST: 1,
  BODY_MOSS: 2,
  BODY_ACCENT: 3,
  BODY_ROSE_DIM: 4,
  BODY_ROSE: 5,
  EDGE: 6,
  EDGE_WARM: 7,
  WARM_MIST: 8,
  WARM_BODY: 9,
  DENSE: 10,
  CORE: 11,
  STAR_DIM: 12,
  STAR: 13,
};

// 4x4 ordered Bayer matrix normalized to -0.5..+0.5, smooths steps between glyph tones
const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function bayerThreshold(x, y) {
  return (BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16 - 0.5;
}

export const PALETTES = {
  dark: {
    light: false,
    // The desktop's twilight scheme: outline, primary, success, secondary, tertiary, white.
    dust: [139, 139, 141],
    accent: [140, 158, 255],
    moss: [127, 208, 245],
    rose: [186, 188, 242],
    signal: [193, 187, 254],
    core: [238, 241, 255],
  },
  light: {
    light: true,
    dust: [92, 72, 160],
    accent: [47, 83, 137],
    moss: [43, 116, 69],
    rose: [78, 96, 140],
    signal: [138, 79, 6],
    core: [122, 67, 0],
  },
};

export function mixRgb(a, b, k) {
  const t = clamp(k, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Swatch colours for a palette, in SWATCH order: glyph fg/alpha and cell tint bg/alpha.
 * Faint gas (dust, mist) has no tint: it covers wide areas, so a tint there would
 * turn every clearing edge into a hard-edged box. Denser material keeps its tint.
 */
export function getSwatches(p = PALETTES.dark) {
  const L = p.light;
  return [
    { fg: p.dust, a: L ? 0.3 : 0.24, bg: null, ba: 0 },
    { fg: mixRgb(p.dust, p.accent, 0.55), a: L ? 0.42 : 0.36, bg: null, ba: 0 },
    { fg: mixRgb(p.accent, p.moss, 0.38), a: L ? 0.56 : 0.52, bg: p.moss, ba: L ? 0.04 : 0.075 },
    { fg: p.accent, a: L ? 0.68 : 0.66, bg: p.accent, ba: L ? 0.05 : 0.085 },
    { fg: mixRgb(p.accent, p.rose, 0.52), a: L ? 0.58 : 0.56, bg: p.rose, ba: L ? 0.045 : 0.08 },
    { fg: p.rose, a: L ? 0.68 : 0.7, bg: p.rose, ba: L ? 0.055 : 0.095 },
    { fg: mixRgb(p.accent, p.moss, 0.28), a: L ? 0.76 : 0.78, bg: p.accent, ba: L ? 0.055 : 0.095 },
    { fg: mixRgb(p.accent, p.signal, 0.65), a: L ? 0.86 : 0.88, bg: p.signal, ba: L ? 0.08 : 0.13 },
    { fg: mixRgb(p.accent, p.signal, 0.58), a: L ? 0.74 : 0.76, bg: p.signal, ba: L ? 0.07 : 0.12 },
    { fg: p.signal, a: L ? 0.84 : 0.88, bg: p.signal, ba: L ? 0.09 : 0.15 },
    { fg: p.signal, a: L ? 0.86 : 0.9, bg: p.signal, ba: L ? 0.09 : 0.16 },
    { fg: p.core, a: L ? 0.94 : 0.96, bg: p.signal, ba: L ? 0.11 : 0.18 },
    { fg: mixRgb(p.accent, p.core, 0.45), a: 0.48, bg: null, ba: 0 },
    { fg: p.core, a: 0.88, bg: null, ba: 0 },
  ];
}

/** Atlas index of the contour stroke perpendicular to a 2D field gradient. */
export function edgeGlyphIndex(gx, gy) {
  const angle = Math.atan2(gx, -gy * 0.55);
  const octant = ((Math.round((angle / Math.PI) * 4) % 4) + 4) % 4;
  return [CH['-'], CH['/'], CH['|'], CH['\\']][octant];
}

/**
 * Radial warm-lantern falloff around the pointer in cell coordinates (0 when far),
 * scaled by `pointer.strength` (0..1, default 1) so the lantern fades in and out.
 */
export function lanternLight(x, y, pointer) {
  if (!pointer) return 0;
  const strength = pointer.strength ?? 1;
  if (strength <= 0.001) return 0;
  const dx = (x - pointer.x) * 0.55;
  const dy = (y - pointer.y) * 1.1;
  const d2 = dx * dx + dy * dy;
  return d2 > 260 ? 0 : Math.exp(-d2 / 52) * strength;
}

const pack = (glyph, swatch) => (swatch << 8) | glyph;

/**
 * Glyph and swatch of one cell, packed as (swatch << 8) | glyph; 0 = empty.
 * `density` is the sculpted gas density, `star` the star brightness (0 = none).
 * Positional arguments and a packed number keep the per-cell path allocation-free.
 */
export function shadeCell(x, y, t, density, hue, star, gradX, gradY, lantern) {
  if (star > 0) {
    return pack(POOL.star[Math.min(3, Math.floor(star * 4))], star > 0.55 || lantern > 0.35 ? SWATCH.STAR : SWATCH.STAR_DIM);
  }
  const d = density + lantern * 0.24;
  if (d < 0.06) return 0;

  const dither = bayerThreshold(x, y);
  if (gradX * gradX + gradY * gradY > 0.0576 && d > 0.28 && d < 1.15) {
    return pack(edgeGlyphIndex(gradX, gradY), lantern > 0.3 ? SWATCH.EDGE_WARM : SWATCH.EDGE);
  }
  if (d > 0.88) {
    const pool = lantern > 0.35 ? POOL.ember : POOL.dense;
    const tone = clamp((d - 0.55) / 0.75 + dither * 0.16, 0, 0.999);
    return pack(pool[Math.floor(tone * pool.length)], d > 1.05 || lantern > 0.4 ? SWATCH.CORE : SWATCH.DENSE);
  }
  if (d > 0.34) {
    const grain = lattice(x * 3 + 11, y * 5 + 17);
    const tone = clamp((d - 0.3) / 0.65 + dither * 0.18 + grain * 0.08, 0, 0.999);
    let glyph = POOL.body[Math.floor(tone * POOL.body.length)];
    if (glyph === CH[';']) {
      const wind = Math.sin(x * 0.16 - t * 1.4 + y * 0.35);
      if (wind > 0.65) glyph = CH['/'];
      else if (wind < -0.65) glyph = CH['\\'];
    }
    let swatch;
    if (lantern > 0.45) swatch = SWATCH.WARM_BODY;
    else if (lantern > 0.2) swatch = SWATCH.WARM_MIST;
    else if (hue > 0.62) swatch = d > 0.6 ? SWATCH.BODY_ROSE : SWATCH.BODY_ROSE_DIM;
    else swatch = d > 0.58 ? SWATCH.BODY_ACCENT : SWATCH.BODY_MOSS;
    return pack(glyph, swatch);
  }
  const tone = clamp((d - 0.06) / 0.32 + dither * 0.18, 0, 0.999);
  const swatch = lantern > 0.3 ? SWATCH.WARM_MIST : hue > 0.5 ? SWATCH.MIST : SWATCH.DUST;
  return pack(POOL.mist[Math.floor(tone * POOL.mist.length)], swatch);
}

const SAMPLE_OCTAVES = 3; // one detail octave less than the default: cheaper, barely softer
const STAR_RATE = 0.993;
const GPU_LANTERN_LIFT = 0.14; // density lift near the pointer when the GPU does the warming

/**
 * Write one frame into `outGlyph` / `outSwatch` (length >= cols * rows; glyph 0 = empty).
 * `shape(x, y)` multiplies the gas density; cells it fully clears (m = 0) away from
 * the pointer skip the noise and only keep the occasional star. Returns drawn cells.
 *
 * With `options.gpuLantern` (the WebGL2 renderer warms the cells itself, every
 * display frame) the CPU keeps the gas swirl and a smaller density lift near the
 * pointer but picks no warm swatches, so the light is not applied twice.
 */
export function renderGlyphBuffer(cols, rows, t, pointer, shape, yOffset, outGlyph, outSwatch, shapeBuf = null, options = null) {
  const gpuLantern = Boolean(options && options.gpuLantern);
  if (cols <= 0 || rows <= 0) return 0;
  const total = cols * rows;
  let grid = null;
  if (shape) {
    grid = shapeBuf && shapeBuf.length >= total ? shapeBuf : new Float32Array(total);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) grid[y * cols + x] = shape(x, y);
    }
  }
  const pWorld = pointer ? { x: pointer.x, y: pointer.y + yOffset, strength: pointer.strength ?? 1 } : null;
  let drawn = 0;

  for (let y = 0; y < rows; y++) {
    const worldY = y + yOffset;
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      const m = grid ? grid[idx] : 1;
      const lantern = lanternLight(x, y, pointer);
      let packed;

      if (grid && m <= 0.001 && lantern < 0.05) {
        const seed = lattice(x * 7 + 3, worldY * 13 + 5);
        // Inside clearings keep stars faint (`.` / `:` in STAR_DIM) so bright `*`/`+` glyphs never cut through copy.
        packed = seed > STAR_RATE ? shadeCell(x, y, t, 0, 0, 0.06 + 0.22 * (0.5 + 0.5 * Math.sin(t * (1.2 + seed * 1.5) + seed * 40)), 0, 0, 0) : 0;
      } else {
        const sample = nebulaSample(x, worldY, t, pWorld, SAMPLE_OCTAVES, m, lantern * 0.24);
        let gradX = 0;
        let gradY = 0;
        if (grid) {
          gradX = ((x + 1 < cols ? grid[idx + 1] : m) - (x > 0 ? grid[idx - 1] : m)) * 0.5;
          gradY = ((y + 1 < rows ? grid[idx + cols] : m) - (y > 0 ? grid[idx - cols] : m)) * 0.5;
        }
        const density = grid ? sculpt(sample.density, m) : sample.density;
        packed = gpuLantern
          ? shadeCell(x, y, t, density + lantern * GPU_LANTERN_LIFT, sample.hue, sample.star, gradX, gradY, 0)
          : shadeCell(x, y, t, density, sample.hue, sample.star, gradX, gradY, lantern);
      }

      outGlyph[idx] = packed & 0xff;
      outSwatch[idx] = packed >> 8;
      if (packed) drawn++;
    }
  }
  return drawn;
}
