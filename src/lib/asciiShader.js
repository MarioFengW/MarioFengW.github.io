// Ansenjeo-inspired glyph-framebuffer shader for AsciiField: semantic material
// glyph pools, directional contour strokes (/ \ | -) and Bayer-smoothed tone steps.
// Pure functions only (no DOM) so every stage is unit-testable with Vitest.
import { clamp } from './ascii';
import { lattice, nebulaSample, sculpt } from './nebula';

export const MATERIAL_GLYPHS = {
  star: ['.', ':', '+', '*'],
  mist: ['.', ',', ':', '~', '-'],
  body: [',', ';', '~', '=', '+'],
  dense: [':', '=', '+', '%', '#', '@'],
  ember: ["'", '^', '*', '%', '@'],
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
    void: [11, 13, 16],
    dust: [132, 112, 196],
    accent: [143, 169, 211],
    moss: [127, 196, 147],
    rose: [220, 146, 196],
    signal: [224, 173, 98],
    core: [244, 230, 200],
  },
  light: {
    light: true,
    void: [244, 242, 236],
    dust: [92, 72, 160],
    accent: [47, 83, 137],
    moss: [43, 116, 69],
    rose: [160, 58, 122],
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
 * Pick a directional ASCII contour glyph perpendicular to a 2D field gradient.
 * Cells on sharp boundaries of sculpted section shapes draw crisp strokes.
 */
export function edgeGlyphForGradient(gx, gy) {
  const angle = Math.atan2(gx, -gy * 0.55);
  const octant = ((Math.round((angle / Math.PI) * 4) % 4) + 4) % 4;
  if (octant === 0) return '-';
  if (octant === 1) return '/';
  if (octant === 2) return '|';
  return '\\';
}

/** Radial warm-lantern falloff around the pointer in cell coordinates. */
export function lanternLight(x, y, pointer) {
  if (!pointer) return 0;
  const dx = (x - pointer.x) * 0.55;
  const dy = (y - pointer.y) * 1.1;
  return Math.exp(-(dx * dx + dy * dy) / 52);
}

/**
 * Shade a single grid cell into glyph + foreground RGB/alpha + subtle cell tint.
 * Returns null for empty space.
 */
export function shadeCell({
  x,
  y,
  t,
  sample,
  sculptedDensity,
  gradX = 0,
  gradY = 0,
  lantern = 0,
  palette = PALETTES.dark,
}) {
  const { hue, star } = sample;

  if (star > 0) {
    const si = Math.min(MATERIAL_GLYPHS.star.length - 1, Math.floor(star * MATERIAL_GLYPHS.star.length));
    const fg = mixRgb(palette.accent, palette.core, clamp(0.45 + lantern * 0.55, 0, 1));
    return {
      char: MATERIAL_GLYPHS.star[si],
      fg,
      alpha: clamp(0.32 + star * 0.58, 0, 1),
      bg: null,
      bgAlpha: 0,
      material: 'star',
    };
  }

  const dither = bayerThreshold(x, y);
  const density = sculptedDensity + lantern * 0.24;
  if (density < 0.06) return null;

  const gradMag = Math.hypot(gradX, gradY);

  // Material-specific glyph vocabularies + Bayer-smoothed transitions
  const grain = lattice(x * 3 + 11, y * 5 + 17);
  const windPhase = Math.sin(x * 0.16 - t * 1.4 + y * 0.35);

  let char;
  let material;
  let baseRgb;
  let bgAlpha = 0;

  if (gradMag > 0.24 && density > 0.28 && density < 1.15) {
    char = edgeGlyphForGradient(gradX, gradY);
    material = 'edge';
    baseRgb = mixRgb(palette.accent, palette.moss, hue * 0.45);
    bgAlpha = palette.light ? 0.05 : 0.09;
  } else if (density > 0.88) {
    const pool = lantern > 0.35 ? MATERIAL_GLYPHS.ember : MATERIAL_GLYPHS.dense;
    const tone = clamp((density - 0.55) / 0.75 + dither * 0.16, 0, 0.999);
    char = pool[Math.min(pool.length - 1, Math.floor(tone * pool.length))];
    material = 'dense';
    baseRgb = mixRgb(palette.signal, palette.core, clamp((density - 0.85) * 1.4, 0, 1));
    bgAlpha = palette.light ? 0.09 : 0.16;
  } else if (density > 0.34) {
    const pool = MATERIAL_GLYPHS.body;
    const tone = clamp((density - 0.3) / 0.65 + dither * 0.18 + grain * 0.08, 0, 0.999);
    char = pool[Math.min(pool.length - 1, Math.floor(tone * pool.length))];
    if (char === ';' && windPhase > 0.65) char = '/';
    else if (char === ';' && windPhase < -0.65) char = '\\';
    material = 'body';
    baseRgb = hue > 0.62
      ? mixRgb(palette.accent, palette.rose, (hue - 0.62) / 0.38)
      : mixRgb(palette.accent, palette.moss, clamp(0.62 - hue, 0, 1));
    bgAlpha = palette.light ? 0.045 : 0.08;
  } else {
    const pool = MATERIAL_GLYPHS.mist;
    const tone = clamp((density - 0.06) / 0.32 + dither * 0.18, 0, 0.999);
    char = pool[Math.min(pool.length - 1, Math.floor(tone * pool.length))];
    material = 'mist';
    baseRgb = mixRgb(palette.dust, palette.accent, hue);
    bgAlpha = palette.light ? 0.02 : 0.035;
  }

  const warmMix = clamp(lantern * 0.78, 0, 1);
  const fg = warmMix > 0.02 ? mixRgb(baseRgb, palette.signal, warmMix) : baseRgb;
  const alpha = clamp(
    (palette.light ? 0.24 : 0.18) + density * (palette.light ? 0.56 : 0.68) + lantern * 0.28,
    0,
    1
  );

  return {
    char,
    fg,
    alpha,
    bg: fg,
    bgAlpha: clamp(bgAlpha + lantern * (palette.light ? 0.06 : 0.11), 0, 0.24),
    material,
  };
}

/**
 * Evaluate one full viewport frame into an array of shaded cells.
 * Keeps full compatibility with `shape(x, y)` multipliers and `withClearings`.
 */
export function renderGlyphFrame(
  cols,
  rows,
  t,
  pointer = null,
  shape = null,
  yOffset = 0,
  palette = PALETTES.dark
) {
  if (cols <= 0 || rows <= 0) return [];
  const cells = [];

  let shapeGrid = null;
  if (shape) {
    shapeGrid = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      const rowOff = y * cols;
      for (let x = 0; x < cols; x++) {
        shapeGrid[rowOff + x] = shape(x, y);
      }
    }
  }

  for (let y = 0; y < rows; y++) {
    const rowOff = y * cols;
    const worldY = y + yOffset;
    const pWorld = pointer ? { x: pointer.x, y: pointer.y + yOffset } : null;
    for (let x = 0; x < cols; x++) {
      const sample = nebulaSample(x, worldY, t, pWorld);
      let sculptedDensity = sample.density;
      let gradX = 0;
      let gradY = 0;

      if (shapeGrid) {
        const m = shapeGrid[rowOff + x];
        sculptedDensity = sculpt(sample.density, m);
        const mR = x + 1 < cols ? shapeGrid[rowOff + x + 1] : m;
        const mL = x > 0 ? shapeGrid[rowOff + x - 1] : m;
        const mD = y + 1 < rows ? shapeGrid[rowOff + cols + x] : m;
        const mU = y > 0 ? shapeGrid[rowOff - cols + x] : m;
        gradX = (mR - mL) * 0.5;
        gradY = (mD - mU) * 0.5;
      }

      const lantern = lanternLight(x, y, pointer);
      const shaded = shadeCell({
        x,
        y,
        t,
        sample,
        sculptedDensity,
        gradX,
        gradY,
        lantern,
        palette,
      });

      if (shaded) {
        shaded.x = x;
        shaded.y = y;
        cells.push(shaded);
      }
    }
  }

  return cells;
}
