// The knight who sleeps under the last willow. It is a small model in plate armour, made of
// simple solids, lit by the same lamp as the tree and written in the same thin letters.
// Units are the ones of the willow scene: x from the left side of the trunk, y up from the lawn, z to the viewer.
// No DOM.
const len = Math.hypot;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = len(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const BOX = { left: -350, right: 112, top: 262 }; // what the drawing may cover

// ---- the solids: each returns a distance; `at` is 0..1 along it ------------------------------
/** A limb from a to b, with radius ra at a and rb at b. `rings` are the plates of the armour. */
const limb = (ink, a, b, ra, rb, rings = 0) => {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return {
    ink, mid, reach: Math.sqrt(l2) / 2 + Math.max(ra, rb),
    far(p) { const t = clamp01(dot(sub(p, a), ab) / l2); return len(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - ra - (rb - ra) * t; },
    line: rings ? (p) => { const t = (dot(sub(p, a), ab) / l2) * rings; return Math.abs(t - Math.round(t)) * Math.sqrt(l2) / rings < 2.4 && t > 0.3 && t < rings - 0.3; } : null,
  };
};
/** An ellipsoid of radii r, turned by `turn` in the plane of the picture. */
const egg = (ink, c, r, turn = 0, line = null) => {
  const [co, si] = [Math.cos(turn), Math.sin(turn)];
  const local = (p) => { const d = sub(p, c); return [d[0] * co + d[1] * si, -d[0] * si + d[1] * co, d[2]]; };
  return {
    ink, mid: c, reach: Math.max(...r),
    far(p) { const q = local(p); const k0 = len(q[0] / r[0], q[1] / r[1], q[2] / r[2]); const k1 = len(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r); },
    line: line && ((p) => line(local(p))),
  };
};
/** A flat bar from a to b: half width w in the picture, half depth d. */
const bar = (ink, a, b, w, d, line = null) => {
  const along = unit(sub(b, a));
  const half = len(...sub(b, a)) / 2;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const side = unit([-along[1], along[0], 0]);
  const out = [along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0]];
  const local = (p) => { const q = sub(p, mid); return [dot(q, along), dot(q, side), dot(q, out)]; };
  return {
    ink, mid, reach: half + w,
    far(p) { const q = local(p).map(Math.abs); const e = [q[0] - half, q[1] - w, q[2] - d]; return len(Math.max(e[0], 0), Math.max(e[1], 0), Math.max(e[2], 0)) + Math.min(Math.max(...e), 0) - 1; },
    line: line && ((p) => line(local(p))),
  };
};

// The pose: sitting, with its back along the trunk, the head bowed over the chest, one knee up
// and the other leg stretched, a hand on the lap and the other around the sword.
// The trunk leans back: its side is at x = BACK * y.
export const BACK = 0.465;
const HIP = [-34, 38, 0];
const CHEST = [2, 116, 4];
const HEAD = [-2, 204, 18];
const parts = [
  // cloak, between the back and the trunk, and spread on the lawn
  egg('cloak', [-60, 13, -34], [112, 22, 32], 0),
  egg('cloak', [34, 92, -24], [96, 30, 24], 1.12),
  // far leg, bent
  limb('plate', [-40, 44, -24], [-166, 146, -22], 31, 23, 3),
  limb('plate', [-166, 146, -22], [-202, 24, -22], 22, 15, 3),
  egg('plate', [-168, 149, -20], [25, 25, 25], 0.8),
  egg('plate', [-224, 13, -20], [36, 13, 15], 0.05),
  // near leg, stretched
  limb('plate', [-38, 38, 30], [-176, 54, 42], 33, 24, 4),
  limb('plate', [-176, 54, 42], [-300, 22, 44], 22, 15, 4),
  egg('plate', [-178, 58, 46], [25, 25, 26], 0.1, (q) => Math.abs(q[0]) < 2.4),
  egg('plate', [-322, 36, 44], [15, 36, 16], 0.2, (q) => Math.abs(q[1] - 6) < 2 || Math.abs(q[1] + 10) < 2),
  // body
  egg('mail', HIP, [44, 37, 40], 0.3),
  egg('plate', [-20, 68, 6], [48, 39, 43], 1.1, (q) => Math.abs(((q[0] + 60) % 15) - 7) < 2),
  egg('chest', CHEST, [60, 47, 48], 1.13),
  limb('belt', [-58, 80, 20], [-4, 50, 46], 8, 8),
  // far arm, around the sword
  limb('mail', [-10, 146, -6], [-58, 118, 18], 19, 16),
  limb('plate', [-58, 118, 18], [-88, 182, 40], 16, 12, 2),
  egg('plate', [-93, 194, 44], [15, 13, 14]),
  // a straight longsword: plain cross, long grip, round pommel
  bar('blade', [-140, 2, 78], [-105, 150, 54], 9, 2.5, (q) => Math.abs(q[1]) < 1.6),
  bar('blade', [-144, 168, 52], [-66, 150, 52], 4, 4),
  limb('belt', [-102, 162, 52], [-86, 226, 48], 5.5, 5),
  egg('gold', [-83, 237, 48], [11, 11, 8]),
  // near arm, on the lap: a sleeve of mail under banded shoulder plates, and a gauntlet
  limb('mail', [14, 134, 46], [-14, 74, 66], 21, 18),
  limb('mail', [-14, 74, 66], [-56, 76, 66], 18, 15),
  limb('plate', [-50, 76, 67], [-86, 80, 66], 18, 14, 2),
  egg('plate', [-100, 80, 66], [17, 12, 13], 0),
  egg('plate', [10, 134, 46], [50, 34, 31], 1.15, (q) => Math.abs(((q[0] + 90) % 17) - 8) < 2.4),
  // a smooth round helmet, closed, bowed over the chest
  limb('mail', [-6, 160, 24], [26, 172, 12], 24, 26),
  egg('helm', HEAD, [38, 45, 36], 0.85, (q) => Math.abs(q[0] - 3) < 1.8 && q[1] > 4),
  egg('helm', [HEAD[0] - 3, HEAD[1] + 20, HEAD[2]], [26, 32, 25], 0.62),
  egg('visor', [HEAD[0] - 12, HEAD[1] - 16, HEAD[2] + 6], [36, 29, 31], 0.93, (q) => (Math.abs(q[1] - 9) < 3.6 && q[0] < 22) || (q[1] < -3 && q[1] > -15 && q[0] < 2 && Math.abs(((q[0] + 60) % 9) - 4.5) < 1.5)),
];

const nearest = (p) => {
  let best = 1e9;
  let which = null;
  for (const s of parts) {
    const rough = len(p[0] - s.mid[0], p[1] - s.mid[1], p[2] - s.mid[2]) - s.reach;
    if (rough >= best) continue;
    const d = s.far(p);
    if (d < best) { best = d; which = s; }
  }
  return [best, which];
};

const LAMP = unit([-0.62, 0.58, 0.6]); // warm, from the left, as on the tree
const SKY = unit([0.75, 0.6, 0.15]); // cold, from behind
const SHINE = { plate: 0.55, chest: 0.6, helm: 0.65, visor: 0.5, blade: 0.8, gold: 0.5, mail: 0.1, belt: 0, cloak: 0 };

/** One ray into the picture at x, y: null, or what it meets: { ink, light, part }. */
export function look(x, y) {
  let z = 130;
  for (let n = 0; n < 48 && z > -110; n++) {
    const [d, s] = nearest([x, y, z]);
    if (d < 0.7) {
      const p = [x, y, z];
      const e = 1.2;
      const normal = unit([0, 1, 2].map((i) => { const a = [...p]; const b = [...p]; a[i] += e; b[i] -= e; return nearest(a)[0] - nearest(b)[0]; }));
      const lamp = Math.max(0, dot(normal, LAMP));
      const half = unit([LAMP[0], LAMP[1], LAMP[2] + 1]);
      const shine = Math.max(0, dot(normal, half)) ** 18 * SHINE[s.ink];
      // What is near another part, or near the ground, gets less light.
      const open = clamp01((nearest([x + normal[0] * 14, y + normal[1] * 14, z + normal[2] * 14])[0]) / 14);
      let light = (0.1 + 0.68 * lamp + 0.22 * Math.max(0, dot(normal, SKY))) * (0.45 + 0.55 * open) * (0.62 + 0.38 * clamp01(y / 70)) + shine;
      const cut = s.line?.(p);
      if (cut) light *= s.ink === 'visor' ? 0.08 : 0.35;
      if (s.ink === 'mail') light *= 0.5 + 0.35 * Math.sin(x * 0.9) * Math.sin(y * 0.9); // rings
      if (s.ink === 'cloak') light *= 0.62 + 0.38 * Math.sin(x / 7 + y / 19);
      return { ink: s.ink, light: clamp01(light), part: parts.indexOf(s), z };
    }
    z -= Math.max(0.6, d * 0.95);
  }
  return null;
}

// ---- letters -------------------------------------------------------------------------------
// The strokes of the tree: one pool per direction, light to heavy.
const STROKES = ['.,-~~==#', '.,;////#', '.:!|||l#', ".'`\\\\\\#"].map((t) => [...t]);
const SX = 3;
const SY = 5;
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };

/**
 * The knight on a grid of cells. `kx`, `ky` are cells per unit, and `x`, `y` the cell where
 * the left side of the trunk meets the lawn. Returns cells { x, y, glyph, paper, ink, light }: each letter follows the form
 * under it, as the marks of an engraving do. A cell without glyph only hides what is behind.
 * It takes a while, so it stops after each line of rays: the page can go on in between.
 */
export function* knightSteps({ x, y, kx, ky }) {
  const x0 = Math.floor(x + BOX.left * kx) - 1;
  const y0 = Math.floor(y - BOX.top * ky) - 1;
  const cols = Math.ceil((BOX.right - BOX.left) * kx) + 3;
  const rows = Math.ceil(BOX.top * ky) + 2;
  const w = cols * SX;
  const h = rows * SY;
  const hits = new Array(w * h);
  const light = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const hit = look((x0 + (i + 0.5) / SX - x) / kx, (y - y0 - (j + 0.5) / SY) / ky);
      hits[j * w + i] = hit;
      light[j * w + i] = hit ? hit.light : 0;
    }
    yield;
  }
  // A dark line where one part passes in front of another: it is what tells them apart.
  hits.forEach((hit, n) => {
    if (!hit) return;
    const i = n % w;
    for (const m of [i ? n - 1 : -1, i < w - 1 ? n + 1 : -1, n - w, n + w]) {
      const other = hits[m];
      if (other && other.part !== hit.part && other.z > hit.z + 3) { light[n] *= 0.22; hit.light = light[n]; break; }
    }
  });
  const at = (i, j) => light[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
  // The samples are not square: compare slopes in units of the model.
  const px = SX * kx;
  const py = SY * ky;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const count = new Map();
      let sum = 0;
      let n = 0;
      let [xx, yy, xy] = [0, 0, 0];
      for (let j = -1; j <= SY; j++) {
        for (let i = -1; i <= SX; i++) {
          const a = c * SX + i;
          const b = r * SY + j;
          const gx = (at(a + 1, b) - at(a - 1, b)) * px;
          const gy = (at(a, b + 1) - at(a, b - 1)) * py;
          xx += gx * gx; yy += gy * gy; xy += gx * gy;
          const hit = i >= 0 && j >= 0 && i < SX && j < SY ? hits[b * w + a] : null;
          if (!hit) continue;
          n += 1;
          sum += hit.light;
          count.set(hit.ink, (count.get(hit.ink) || 0) + 1 + hit.light);
        }
      }
      // A loose outline, as the one of the locks: no cell is filled for a thin sliver.
      if (n < SX * SY * (0.25 + 0.25 * hash(x0 + c, y0 + r))) continue;
      const cell = { x: x0 + c, y: y0 + r, glyph: '', ink: '', light: 0 };
      if (n > 3) {
        // Along the form: a quarter turn from the steepest change of light.
        const turn = 0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2;
        const set = ((Math.round(turn / (Math.PI / 4)) % 4) + 4) % 4; // 0 flat, 1 falls to the right, 2 upright, 3 rises
        const mean = sum / n;
        const grain = hash(cell.x, cell.y);
        const k = clamp01(mean * 1.05 + (grain - 0.5) * 0.16) * (0.55 + 0.45 * (n / (SX * SY)));
        const pool = STROKES[[0, 3, 2, 1][set]];
        cell.glyph = pool[Math.min(pool.length - 1, Math.floor(k * pool.length))];
        // On paper the letters are the shadow, not the light.
        cell.paper = pool[Math.min(pool.length - 1, Math.floor(clamp01(1.02 - mean * 1.15 + (grain - 0.5) * 0.16) * pool.length))];
        cell.ink = [...count].sort((a, b) => b[1] - a[1])[0][0];
        cell.light = mean;
        // Some blades of the lawn stand in front.
        if (cell.y >= Math.floor(y) - 1 && hash(cell.x, cell.y) < 0.5) continue;
      }
      cells.push(cell);
    }
  }
  return cells;
}

/** The same, all at once. */
export function writeKnight(place) {
  const steps = knightSteps(place);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * Whether the tree passes in front of the knight in a cell. The locks that shine are the
 * ones nearest to the viewer: they fall over the armour, and the dim ones stay behind it. The helmet and the sword are
 * what tells that it is a knight, so almost nothing covers them.
 */
export const inFront = (bright, cell) => bright > (CLEAR[cell.ink] ?? 0.8) + 0.25 * cell.light;
const CLEAR = { helm: 0.9, visor: 0.9, blade: 1, gold: 1, belt: 1 };

/** How much light the breath adds to a part at time t: the chest first, then the helmet. */
export const breathAt = (ink, t) => ({ chest: 0.16, helm: 0.05, visor: 0.05 }[ink] || 0) * Math.sin((t * Math.PI * 2) / 4.6);
