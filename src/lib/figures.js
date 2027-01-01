// Figures of the site. Each one is a pure function (width, state) -> { h, svg }, so it can be
// drawn on the server at a default width and redrawn in the browser at the real one.
// Colours come from the .fig classes in global.css. Sources of the measured values: src/data/README.md.
import results from '../data/results.json';

const f1 = (v) => v.toFixed(1);
const txt = (x, y, s, o = '') => `<text x="${f1(+x)}" y="${f1(+y)}" ${o}>${s}</text>`;
const line = (x1, y1, x2, y2, c) => `<line class="${c}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`;
const dot = (x, y, r, c) => `<circle class="${c}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}"/>`;
const path = (pts, c) => `<path class="${c}" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('')}"/>`;
const MID = 'text-anchor="middle"';
const END = 'text-anchor="end"';
const STRONG = 'class="strong"';

// ---------------------------------------------------------------- results

const CARRY = [
  ['The two robots meet for the first time'],
  ['1 obstacle', 83, true],
  ['4 obstacles', 66, true],
  ['8 obstacles', 44, true],
  ['Each method, with partners it never met'],
  ['Learns both roles', 49, true],
  ['its control', 13, false, '12 and 14%'],
  ['Practises with many', 41, true],
  ['its control', 28, false],
];

/** Two robots, one bar: the designs together, then each method against its control. */
export function carry(w) {
  const L = 160;
  const X = (v) => L + (v / 100) * (w - L - 48);
  let y = 0;
  let svg = '';
  CARRY.forEach(([name, value, hot, label], i) => {
    if (value === undefined) {
      y += i ? 46 : 16;
      svg += txt(0, y, name, STRONG);
      return;
    }
    y += 28;
    svg += txt(0, y, name, hot ? 'class="name"' : '');
    svg += `<rect class="${hot ? 'win' : 'plain'}" x="${L}" y="${y - 13}" width="${f1(X(value) - L)}" height="16"/>`;
    svg += txt(X(value) + 8, y, label || `${value}%`, hot ? STRONG : '');
  });
  return { h: y + 12, svg };
}

const GIVERS = [['Waits', 7, 95], ['Comes closer', 31, 91], ['Lets go too early', 28, 56], ['Lets go late', 90, 78], ['As in training', 96, 95]];

export function handover(w) {
  const h = 300;
  const L = w < 420 ? 126 : 140;
  const T = 34;
  const row = (h - T - 22) / GIVERS.length;
  const X = (v) => L + (v / 100) * (w - L - 40);
  let svg = [0, 50, 100].map((v) => line(X(v), T - 8, X(v), h - 22, 'grid') + txt(X(v), h - 5, `${v}%`, MID)).join('');
  GIVERS.forEach(([name, a, b], i) => {
    const y = T + row * (i + 0.5);
    const right = b >= a; // the "after" number goes on the outer side
    svg += txt(0, y + 5, name, 'class="name"') + line(X(a), y, X(b), y, 'link') + dot(X(a), y, 6, 'before') + dot(X(b), y, 8, 'after');
    svg += txt(X(b) + (right ? 13 : -13), y + 5, b, `${STRONG} ${right ? '' : END}`) + txt(X(a) + (right ? -11 : 11), y + 5, a, right ? END : '');
  });
  svg += dot(L + 6, 10, 5, 'before') + txt(L + 16, 15, 'one partner') + dot(L + 116, 10, 6, 'after') + txt(L + 128, 15, 'varied partners', STRONG);
  return { h, svg };
}

export function layout(w) {
  const { steps, lines } = results.layout;
  const h = Math.max(230, Math.min(w * 0.72, 430));
  const [L, R, T, B] = [40, 16, 26, 44];
  const X = (i) => L + (i / (steps.length - 1)) * (w - L - R);
  const Y = (v) => T + (1 - (v - 0.5) / 3.5) * (h - T - B);
  const mid = steps.map((_, i) => {
    const a = lines.map((l) => l[i]).sort((p, q) => p - q);
    return (a[17] + a[18]) / 2;
  });
  const curve = (r) => r.map((v, i) => [X(i), Y(v)]);
  return {
    h,
    svg:
      `<rect class="lose" x="${L}" y="${f1(Y(1))}" width="${f1(w - L - R)}" height="${f1(Y(0.5) - Y(1))}"/>` +
      [1, 2, 3, 4].map((v) => line(L, Y(v), w - R, Y(v), v === 1 ? 'axis' : 'grid') + txt(L - 8, Y(v) + 4, `${v}×`, END)).join('') +
      steps.map((s, i) => txt(X(i), h - B + 20, s, MID)).join('') +
      txt((L + w - R) / 2, h - 5, 'decode steps after the eviction', MID) +
      lines.map((l) => path(curve(l), 'thin')).join('') +
      path(curve(mid), 'hot') +
      txt(X(6) - 2, Y(2.18), `median ${mid[6].toFixed(1)}×`, `${STRONG} ${END}`) +
      txt(L + 8, Y(4) + 20, 'above 1×, copying is faster') +
      txt(w - R - 8, Y(0.5) - 8, 'masking is faster', END),
  };
}

export function drive(w) {
  const pts = results.drive; // x, y in metres, speed in m/s
  const k = w / 43;
  const X = (y) => (y + 14) * k;
  const Y = (x) => (x + 9) * k;
  const seg = pts.slice(1).map((p, i) => {
    const q = pts[i];
    return `<line x1="${f1(X(q[1]))}" y1="${f1(Y(q[0]))}" x2="${f1(X(p[1]))}" y2="${f1(Y(p[0]))}" stroke-width="${f1(k * (0.22 + 0.42 * p[2]))}"/>`;
  }).join('');
  const small = w < 440;
  const label = (x, y, name, note, a = 'start') =>
    txt(X(y), Y(x), name, `${STRONG} text-anchor="${a}"`) + (note && !small ? txt(X(y), Y(x) + 17, note, `text-anchor="${a}"`) : '');
  const s = pts[0];
  const e = pts[pts.length - 1];
  return {
    h: (w * 34) / 43,
    svg:
      `<g class="road">${seg}</g>${dot(X(s[1]), Y(s[0]), k * 0.75, 'after')}${dot(X(e[1]), Y(e[0]), k * 0.75, 'before')}` +
      label(18, -0.6, 'Start', '', 'middle') + label(8.4, 3.6, 'Parks', '3.8 s in the bay') +
      label(-1.6, -12.6, 'U-turn', '1.2 m radius') + label(-2.4, 7.2, 'Waits for a box', 'stops, then goes on') +
      label(12.5, 24.2, 'Sprint', 'peak 3.4 m/s', 'end') + label(24, 23.6, 'Finish', '', 'end'),
  };
}

export function views(w) {
  const [L, R, y] = [20, 14, 78];
  const X = (v) => L + ((v - 80) / 3.5) * (w - L - R);
  const cell = (w - L - R) / 20;
  return {
    h: 190,
    svg:
      line(L, y, w - R, y, 'axis') + [80, 81, 82, 83].map((v) => line(X(v), y, X(v), y + 6, 'axis') + txt(X(v), y + 24, `${v}%`, MID)).join('') +
      line(X(80.79), y, X(82.56), y, 'link') + dot(X(80.79), y, 8, 'before') + dot(X(82.56), y, 11, 'after') +
      txt(X(80.79), y - 38, 'One model', MID) + txt(X(80.79), y - 20, '80.79', `${STRONG} ${MID}`) +
      txt(X(82.56), y - 38, 'Four views', MID) + txt(X(82.56), y - 20, '82.56', `${STRONG} ${MID}`) +
      Array.from({ length: 20 }, (_, i) => `<rect class="win" x="${f1(L + i * cell)}" y="${y + 58}" width="${f1(cell - 4)}" height="22"/>`).join('') +
      txt(L, y + 104, 'Four views won 20 of 20 paired splits'),
  };
}

// ---------------------------------------------------------------- notes

/** Steps until a one-time cost C is repaid by paying 1 instead of b per step. */
export const breakEven = (C, b) => C / (b - 1);

export function even(w, { C, b }) {
  const h = 260;
  const [N, top, L, B] = [16, 48, 14, 30];
  const X = (n) => L + (n / N) * (w - L - 14);
  const Y = (t) => h - B - (Math.min(t, top) / top) * (h - B - 16);
  const n0 = breakEven(C, b);
  const nb = Math.min(N, top / b);
  return {
    h,
    svg:
      line(L, Y(0), w - 14, Y(0), 'axis') + path([[X(0), Y(0)], [X(nb), Y(b * nb)]], 'thin2') + path([[X(0), Y(C)], [X(N), Y(C + N)]], 'hot') +
      (n0 <= N
        ? line(X(n0), Y(b * n0), X(n0), Y(0), 'drop') + dot(X(n0), Y(b * n0), 7, 'after') +
          txt(Math.max(L + 40, Math.min(w - 50, X(n0))), h - 8, `n = ${n0.toFixed(1)}`, `${STRONG} ${MID}`)
        : txt(w - 16, h - 8, 'not within 16 steps', END)) +
      txt(X(nb) - 34, Y(b * nb) + 12, 'keep', END) + txt(X(N) - 2, Y(C + N) + 22, 'copy', `${STRONG} ${END}`),
  };
}
