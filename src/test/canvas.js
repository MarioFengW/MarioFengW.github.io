import { vi } from 'vitest';

/** 2D context that records its last frame: blits (drawImage) and text (fillText). */
export function createRecording2D(canvas) {
  return {
    canvas,
    frame: [],
    texts: [],
    fills: [],
    clears: 0,
    font: '',
    fillStyle: '',
    textBaseline: '',
    setTransform() {},
    scale() {},
    fillRect() { this.fills.push(this.fillStyle); },
    clearRect() { this.frame = []; this.clears += 1; },
    fillText(ch, x, y) { this.texts.push([ch, x, y, this.fillStyle]); },
    drawImage(_img, sx, sy, sw, sh, dx, dy) { this.frame.push([sx, sy, sw, sh, dx, dy]); },
  };
}

/** WebGL2 stand-in: every method is recorded in `calls`; constants are their own names. */
export function createFakeGL(canvas, { compiles = true } = {}) {
  const calls = [];
  const lose = { loseContext: () => calls.push(['loseContext']) };
  const gl = new Proxy({ canvas, calls }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop !== 'string') return undefined;
      if (prop === prop.toUpperCase()) return prop;
      return (...args) => {
        calls.push([prop, ...args]);
        if (prop === 'getShaderParameter' || prop === 'getProgramParameter') return compiles;
        if (prop === 'getExtension') return args[0] === 'WEBGL_lose_context' ? lose : null;
        if (prop === 'getUniformLocation') return { kind: prop, name: args[1] }; // (program, name)
        if (prop.startsWith('create')) return { kind: prop, name: args[0] };
        return undefined;
      };
    },
  });
  return gl;
}

/**
 * Route canvas.getContext through fakes. `webgl2` decides what a 'webgl2' request
 * returns: false (unsupported, the default), true (a fake GL) or a factory.
 * Returns the map canvas -> context, one context per canvas like the real API.
 */
export function mockCanvasContexts({ webgl2 = false } = {}) {
  const contexts = new Map();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function getContext(type) {
    const existing = contexts.get(this);
    if (existing) return existing.type === type ? existing.ctx : null;
    let ctx = null;
    if (type === '2d') ctx = createRecording2D(this);
    else if (type === 'webgl2' && webgl2) ctx = typeof webgl2 === 'function' ? webgl2(this) : createFakeGL(this);
    if (ctx) contexts.set(this, { type, ctx });
    return ctx;
  });
  return {
    get: (canvas) => contexts.get(canvas)?.ctx,
    all: () => [...contexts.values()].map((c) => c.ctx),
  };
}
