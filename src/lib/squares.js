// Small helpers that the figures share. Pure functions only.

export const hash = (i, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453;
  return v - Math.floor(v);
};
/** A fixed shuffle of 0..n-1. */
export const shuffle = (n, k) => Array.from({ length: n }, (_, i) => i).sort((a, b) => hash(a, k) - hash(b, k));
export const rankOf = (order) => order.reduce((out, v, i) => { out[v] = i; return out; }, []);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Centre of cell i in a grid of `cols` whose centre is (cx, cy). */
export const cell = (i, n, cols, cx, cy, pitch) => {
  const rows = Math.ceil(n / cols);
  return [cx + ((i % cols) - (cols - 1) / 2) * pitch, cy + (Math.floor(i / cols) - (rows - 1) / 2) * pitch];
};
export const narrow = (W) => W < 120;
