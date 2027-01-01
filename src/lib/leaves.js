// The leaves that the wind carries behind every page after the opening screen. They are the
// ones that the opening tree lets go: same characters, colours, cells, path and pace.
// Each one depends only on the time, so nothing is kept between frames. No DOM.
import { bandSpot, LOOP_S } from './willow';

const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 9.1) * 43758.5453; return v - Math.floor(v); };
const wrap = (v, size) => ((v % size) + size) % size;
const MARGIN = 40;
const FAR = 1230; // how far a leaf of the opening tree flies, in units of its scene
const TAU = Math.PI * 2;

/** How many loose leaves fill a screen without crowding it, with those still out of its sides. */
export const leafCount = (W, H) => Math.round(Math.min(110, ((W + 400) * H) / 15000));
export const SHED = 46; // leaves in the air under each group of branches, a little over the opening tree

/** The life of leaf i at time t: how far along it is, and a number that changes with each life. */
function life(i, t) {
  const s = hash(i, 1) + t / LOOP_S;
  const k = s % 1;
  return { k, id: i + Math.floor(s) * 131, far: FAR * k ** 0.8, fade: Math.min(1, k * 9, (1 - k) * 9) * 0.8 };
}
const wave = (k, id, t) => -70 * Math.sin(k * 3) + 16 * Math.sin((3 * TAU * t) / LOOP_S + hash(id, 6) * 6);
const leaf = (x, y, { k, id, fade }) => ({ x, y, k, fade, kind: Math.floor(hash(id, 5) * 6) });

/** A loose leaf. It belongs to the page, so it moves with it; `unit` is px per scene unit. */
export function leafAt(i, t, W, H, scroll = 0, unit = 0.55) {
  const now = life(i, t);
  const x = hash(now.id, 3) * (W + FAR * unit * 0.8) - now.far * unit;
  const y = wrap(hash(now.id, 4) * (H + 2 * MARGIN) - scroll, H + 2 * MARGIN) - MARGIN;
  return leaf(x, y + wave(now.k, now.id, t) * unit, now);
}

/** A leaf that falls from branches of this `shape`, which hang in `box`. */
export function shedAt(i, t, box, shape, unit = 0.55) {
  const now = life(i + 500, t);
  const { place, reach, way } = bandSpot(shape, hash(now.id, 3), hash(now.id, 8));
  const x = box.left + place * (box.right - box.left) + way * now.far * unit;
  const y = box.top + (box.bottom - box.top) * (0.15 + 0.75 * reach * hash(now.id, 4));
  return leaf(x, y + (wave(now.k, now.id, t) + 260 * now.k) * unit, now);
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
