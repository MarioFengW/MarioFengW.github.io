// The leaves and blades of grass that the wind carries behind every page after the opening
// screen. Each one follows its own path, so a frame needs only the time. No DOM.
const CHARS = ["'", '`', ',', '~', '-', '*', '/', '\\', 'v', ';'];
const COLOURS = ['--ok', '--glow', '--signal', '--accent'];
const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 9.1) * 43758.5453; return v - Math.floor(v); };
const wrap = (v, size) => ((v % size) + size) % size;
const MARGIN = 30;

/** How many leaves fill a screen without crowding it. */
export const leafCount = (W, H) => Math.round(Math.min(110, Math.max(26, (W * H) / 13000)));

/** Leaf i at time t (seconds), with the page scrolled by `scroll` px: near ones move more. */
export function leafAt(i, t, W, H, scroll = 0) {
  const near = hash(i, 1);
  const speed = 16 + 34 * near;
  const gust = 26 * Math.sin(t * 0.35 + hash(i, 2) * 2) + 9 * Math.sin(t * 0.9 + i);
  const x = wrap(hash(i, 3) * (W + 2 * MARGIN) - t * speed + gust, W + 2 * MARGIN) - MARGIN;
  const y = wrap(hash(i, 4) * (H + 2 * MARGIN) + t * (3 + 7 * near) + (8 + 12 * near) * Math.sin(t * 0.7 + i * 1.7) - scroll * (0.08 + 0.22 * near), H + 2 * MARGIN) - MARGIN;
  return {
    x, y,
    size: Math.round(11 + 8 * near),
    alpha: 0.3 + 0.55 * near,
    char: CHARS[(Math.floor(hash(i, 5) * CHARS.length) + Math.floor(t * 0.8 + hash(i, 6))) % CHARS.length],
    colour: COLOURS[Math.floor(hash(i, 7) * COLOURS.length)],
  };
}

/** 0 over a box of text, 1 once the leaf is `edge` px away from every one of them. */
export function clearOf(boxes, x, y, edge = 26) {
  let open = 1;
  for (const b of boxes) {
    const away = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
    if (away < edge * open) open = Math.max(0, (away - 6) / (edge - 6));
    if (!open) return 0;
  }
  return open;
}
