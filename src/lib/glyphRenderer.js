// Draws a glyph frame (glyph + swatch index per cell, from asciiShader) onto a canvas
// by copying tiles from a pre-baked sprite atlas. WebGL2 does the whole frame in one
// draw call; without WebGL2 the Canvas 2D fallback blits one tile per drawn cell.
// The WebGL2 renderer also warms the cells around the pointer (the lantern) in the
// shader, so `drawLantern` can repaint it every display frame without new buffers.
import { ATLAS_GLYPHS, getSwatches } from './asciiShader';

const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;

/**
 * Bake every glyph in every swatch colour into one canvas: column = glyph index,
 * row = swatch index, tiles sized in device pixels. Returns null without 2D canvas.
 * `alphabet` and `swatches` default to the nebula's; the willow brings its own.
 */
export function buildSpriteAtlas(palette, font, cellW, cellH, dpr, { alphabet = ATLAS_GLYPHS, swatches = getSwatches(palette) } = {}) {
  const tileW = Math.max(1, Math.ceil(cellW * dpr));
  const tileH = Math.max(1, Math.ceil(cellH * dpr));
  const canvas = document.createElement('canvas');
  canvas.width = alphabet.length * tileW;
  canvas.height = swatches.length * tileH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);
  ctx.font = font;
  ctx.textBaseline = 'top';
  const w = tileW / dpr;
  const h = tileH / dpr;
  swatches.forEach((sw, s) => {
    for (let g = 1; g < alphabet.length; g++) {
      if (sw.bg && sw.ba > 0.01) {
        ctx.fillStyle = rgba(sw.bg, sw.ba);
        ctx.fillRect(g * w, s * h, w, h);
      }
      ctx.fillStyle = rgba(sw.fg, sw.a);
      ctx.fillText(alphabet[g], g * w, s * h);
    }
  });
  return { canvas, tileW, tileH };
}

function create2DRenderer(canvas, ctx) {
  let atlas = null;
  return {
    kind: '2d',
    uploadAtlas(next) {
      atlas = next;
    },
    draw(cols, rows, glyphs, swatches, { cellW, cellH, dpr }) {
      if (!atlas) return;
      // The CPU pass already warmed the cells: no separate lantern here.
      const { tileW, tileH } = atlas;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < rows; y++) {
        const dy = Math.round(y * cellH * dpr);
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (!glyphs[i]) continue;
          ctx.drawImage(atlas.canvas, glyphs[i] * tileW, swatches[i] * tileH, tileW, tileH, Math.round(x * cellW * dpr), dy, tileW, tileH);
        }
      }
    },
    drawLantern() {},
    dispose() {
      atlas = null;
    },
  };
}

// One full-screen triangle; each fragment finds its cell, then copies the matching
// texel of that cell's atlas tile (no filtering, so glyphs stay pixel-exact).
const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uAtlas;
uniform highp usampler2D uGlyph;
uniform highp usampler2D uSwatch;
uniform vec2 uCell;    // cell size in device pixels
uniform ivec2 uTile;   // atlas tile size in device pixels
uniform ivec2 uGrid;   // cols, rows
uniform float uHeight; // canvas height in device pixels
uniform vec2 uPointer; // pointer in cells
uniform float uLantern; // lantern strength 0..1 (0 = off)
uniform vec3 uSignal;  // warm lantern colour
uniform vec3 uCore;    // hot centre colour
uniform float uLight;  // 1 on the light theme
out vec4 outColor;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y);
  ivec2 cell = ivec2(floor(p / uCell));
  if (cell.x >= uGrid.x || cell.y >= uGrid.y) discard;
  uint g = texelFetch(uGlyph, cell, 0).r;
  if (g == 0u) discard;
  uint s = texelFetch(uSwatch, cell, 0).r;
  ivec2 local = min(ivec2(p - vec2(cell) * uCell), uTile - 1);
  vec4 texel = texelFetch(uAtlas, ivec2(int(g) * uTile.x, int(s) * uTile.y) + local, 0);
  // Warm lantern: same falloff as lanternLight() in asciiShader.js. Texels are
  // premultiplied, so un-premultiply, tint, lift alpha, premultiply again.
  if (uLantern > 0.004 && texel.a > 0.001) {
    vec2 d = (vec2(cell) + 0.5 - uPointer) * vec2(0.55, 1.1);
    float d2 = dot(d, d);
    if (d2 < 260.0) {
      float f = exp(-d2 / 52.0) * uLantern;
      vec3 warm = mix(uSignal, uCore, smoothstep(0.45, 0.95, f));
      float k = clamp(f * mix(0.78, 0.68, uLight), 0.0, 0.9);
      float a = clamp(texel.a + f * mix(0.24, 0.16, uLight) * step(0.05, texel.a), 0.0, 1.0);
      texel = vec4(mix(texel.rgb / texel.a, warm, k) * a, a);
    }
  }
  outColor = texel;
}`;

/** GPU objects for one context; null if the shaders fail to compile or link. */
function initGL(gl) {
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  const ok = gl.getShaderParameter(vs, gl.COMPILE_STATUS) && gl.getShaderParameter(fs, gl.COMPILE_STATUS) &&
    gl.getProgramParameter(program, gl.LINK_STATUS);
  gl.deleteShader(vs); // freed once the program is gone
  gl.deleteShader(fs);
  if (!ok) {
    gl.deleteProgram(program);
    return null;
  }

  const texture = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };
  const res = {
    program,
    atlas: texture(),
    glyph: texture(),
    swatch: texture(),
    vao: gl.createVertexArray(),
    uCell: gl.getUniformLocation(program, 'uCell'),
    uTile: gl.getUniformLocation(program, 'uTile'),
    uGrid: gl.getUniformLocation(program, 'uGrid'),
    uHeight: gl.getUniformLocation(program, 'uHeight'),
    uPointer: gl.getUniformLocation(program, 'uPointer'),
    uLantern: gl.getUniformLocation(program, 'uLantern'),
    uSignal: gl.getUniformLocation(program, 'uSignal'),
    uCore: gl.getUniformLocation(program, 'uCore'),
    uLight: gl.getUniformLocation(program, 'uLight'),
  };
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'uAtlas'), 0);
  gl.uniform1i(gl.getUniformLocation(program, 'uGlyph'), 1);
  gl.uniform1i(gl.getUniformLocation(program, 'uSwatch'), 2);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return res;
}

function createWebGL2Renderer(canvas, gl) {
  let res = initGL(gl);
  if (!res) return null;
  let atlas = null;
  let palette = null;
  let lost = false;
  let gridCols = 0;
  let gridRows = 0;
  let lastView = null; // cell geometry of the frame in the cell textures

  const upload = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, res.atlas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); // the canvas is premultiplied
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (palette) {
      const unit = (rgb) => rgb.map((c) => c / 255);
      gl.useProgram(res.program);
      if (Array.isArray(palette.signal)) gl.uniform3fv(res.uSignal, unit(palette.signal));
      if (Array.isArray(palette.core)) gl.uniform3fv(res.uCore, unit(palette.core));
      gl.uniform1f(res.uLight, palette.light ? 1 : 0);
    }
  };
  // One full-screen pass over the cell textures already uploaded.
  const paint = ({ cellW, cellH, dpr }, pointer) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(res.program);
    gl.uniform2f(res.uCell, cellW * dpr, cellH * dpr);
    gl.uniform2i(res.uTile, atlas.tileW, atlas.tileH);
    gl.uniform2i(res.uGrid, gridCols, gridRows);
    gl.uniform1f(res.uHeight, canvas.height);
    const strength = pointer ? pointer.strength ?? 1 : 0;
    gl.uniform2f(res.uPointer, pointer ? pointer.x : -9999, pointer ? pointer.y : -9999);
    gl.uniform1f(res.uLantern, strength > 0.004 ? strength : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, res.atlas);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, res.glyph);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, res.swatch);
    gl.bindVertexArray(res.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const cellTexture = (unit, tex, cols, rows, data, allocate) => {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (allocate) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, cols, rows, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, data);
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RED_INTEGER, gl.UNSIGNED_BYTE, data);
  };

  // A lost context keeps the page alive; when it comes back, rebuild and re-upload.
  const onLost = (event) => {
    event.preventDefault();
    lost = true;
  };
  const onRestored = () => {
    res = initGL(gl);
    lost = !res;
    gridCols = 0;
    gridRows = 0;
    lastView = null;
    if (res && atlas) upload();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    kind: 'webgl2',
    uploadAtlas(next, nextPalette = null) {
      atlas = next;
      palette = nextPalette;
      if (res && !lost) upload();
    },
    // `pointer` ({ x, y, strength } in cells, or null) lights the lantern.
    draw(cols, rows, glyphs, swatches, view, pointer = null) {
      if (!res || lost || !atlas) return;
      const allocate = cols !== gridCols || rows !== gridRows;
      cellTexture(gl.TEXTURE1, res.glyph, cols, rows, glyphs, allocate);
      cellTexture(gl.TEXTURE2, res.swatch, cols, rows, swatches, allocate);
      gridCols = cols;
      gridRows = rows;
      lastView = view;
      paint(view, pointer);
    },
    // Repaint the last frame with the lantern at a new spot: no buffer upload.
    drawLantern(pointer, cols, rows) {
      if (!res || lost || !atlas || !lastView || cols !== gridCols || rows !== gridRows) return;
      paint(lastView, pointer);
    },
    // Frees the GPU objects; the context itself goes with the canvas. It is not
    // force-lost, so a remount of the same canvas (React StrictMode) still works.
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (res) {
        gl.deleteProgram(res.program);
        [res.atlas, res.glyph, res.swatch].forEach((tex) => gl.deleteTexture(tex));
        gl.deleteVertexArray(res.vao);
      }
      res = null;
      atlas = null;
      lastView = null;
    },
  };
}

/** WebGL2 renderer when available, else Canvas 2D, else null. */
export function createGlyphRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
  if (gl) return createWebGL2Renderer(canvas, gl);
  const ctx = canvas.getContext('2d');
  return ctx ? create2DRenderer(canvas, ctx) : null;
}
