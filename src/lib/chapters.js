// The small figures inside the project pages and along the path of the experience section.
// They follow the rules of blocks.js: steps, at(step, t, W, H), and always the same squares.
import { cell, clamp, hash, narrow, rankOf, shuffle } from './squares';

const ease = (k) => { const v = clamp(k); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const list = (n, make) => Array.from({ length: n }, (_, i) => make(i));

/** One hundred squares, of which values[step] are lit. */
const hundred = (values, steps, word, label) => {
  const rank = rankOf(shuffle(100, 41));
  return {
    label, steps,
    at(step, t, W, H) {
      const cols = narrow(W) ? 10 : 20;
      const pitch = Math.min((W * 0.94) / cols, (H * 0.8) / (100 / cols));
      return {
        blocks: rank.map((r, i) => [...cell(i, 100, cols, W / 2, H * 0.45, pitch), pitch * (r < values[step] ? 0.78 : 0.44), r < values[step] ? 'tone' : 'faint', 1]),
        labels: [[W / 2, H * 0.45 + pitch * (100 / cols / 2 + 0.7), `${values[step]} ${word}`, 'center']],
      };
    },
  };
};
const partner = hundred([89, 21], [['With its copy', 'It arrives in 89% of trips.'], ['With a stranger', 'The same robot arrives in 21%.']], 'of 100 arrive', 'The same robot arrives in 89 of 100 trips with its own copy and in 21 with a robot it never met.');
const degree = hundred([0, 97], [['Out of 100', ''], ['GPA', '97 out of 100.']], 'of 100', 'One hundred squares, 97 of them lit: the GPA.');

/** Pictures of pixels, one per step. The squares of one become the next. */
const pictures = (rows, steps, label) => {
  const drawn = rows.map((picture) => picture.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : [x, y, c])).filter(Boolean)));
  const most = Math.max(...drawn.map((d) => d.length));
  const order = shuffle(most, 3);
  return {
    label, steps,
    at(step, t, W, H) {
      const picture = rows[step];
      const pitch = Math.min((W * 0.9) / picture[0].length, (H * 0.86) / picture.length);
      const cells = drawn[step];
      return {
        labels: [],
        blocks: order.map((k) => {
          const [x, y, c] = cells[k % cells.length];
          return [W / 2 + (x - (picture[0].length - 1) / 2) * pitch, H / 2 + (y - (picture.length - 1) / 2) * pitch, pitch * 0.84, c === 'o' ? 'amber' : c === '+' ? 'ink' : 'tone', 1];
        }),
      };
    },
  };
};
const kinds = pictures([
  ['###############', '#o.o.o........#', '###############', '#.............#', '#..+++++++++..#', '#.............#', '#..++++++.....#', '#.............#', '###############'],
  ['...#.#.#.#...', '.###########.', '.#.........#.', '##..+++++..##', '.#..+ooo+..#.', '##..+++++..##', '.#.........#.', '.###########.', '...#.#.#.#...'],
  ['...#####...', '..#.....#..', '..#.....#..', '###########', '#.........#', '#...+++...#', '#....+....#', '#....+....#', '###########'],
], [['Web', 'Find the hole in a page and get in through it.'], ['Reverse engineering', 'Take a program apart to see what it does.'], ['Cryptography', 'Open a message without having the key.']], 'Three pictures made of squares: a web page, a chip and a lock.');
const workshop = pictures([
  ['...#####...', '..#..+..#..', '.#..+.+..#.', '.#..+.+..#.', '..#..+..#..', '...#.+.#...', '...#####...', '...ooooo...', '....ooo....'],
  ['..##...##...##..', '..##...##...##..', '................', '.####.####.####.', '.####.####.####.', '.#..#.#..#.#..#.', '................', 'oooooooooooooooo'],
  ['....#......+....#....', '...#......+......#...', '..#.......+.......#..', '.#.......+.........#.', '..#......+........#..', '...#....+........#...', '....#...+.......#....'],
], [['Ideas', ''], ['Teams', ''], ['Code', '']], 'Three pictures made of squares: a light bulb, a team and code.');

/** A wall that gains a row with each thing that was built. */
const wall = (rows) => ({
  label: `A wall of ${rows} rows. Each thing that was built adds one.`,
  steps: list(rows, (i) => [`${i + 1}`, '']),
  at(step, t, W, H) {
    const cols = 12;
    const pitch = Math.min((W * 0.8) / cols, (H * 0.84) / rows);
    return {
      labels: [],
      blocks: list(rows * cols, (i) => {
        const row = Math.floor(i / cols);
        const placed = row <= step;
        const shift = row % 2 ? 0.25 : -0.25;
        if (!placed) return [W * (0.05 + 0.9 * hash(i, 2)), H * (0.06 + 0.3 * hash(i, 5)), pitch * 0.34, 'faint', 0.8];
        return [W / 2 + ((i % cols) - (cols - 1) / 2 + shift) * pitch, H * 0.94 - (row + 0.5) * pitch, pitch * 0.84, row === step ? 'ink' : 'tone', 1];
      }),
    };
  },
});

const carry = {
  live: true,
  label: 'Two robots carry a bar towards an obstacle. First each one pulls to its own side. Then one gives way and both go around.',
  steps: [['Each wants a side', 'They pull apart in front of the obstacle and nothing moves.'], ['One gives way', 'In 80% of trips it is the first robot, and the pair goes around.']],
  at(step, t, W, H) {
    const unit = narrow(W) ? 4 : 5.4;
    const long = W * 0.17;
    const k = (t * 0.2) % 1;
    const middle = step ? W * (0.14 + 0.72 * k) : W * 0.3;
    const road = (x) => H / 2 + (step ? H * 0.3 * Math.exp(-(((x - W / 2) / (W * 0.14)) ** 2)) : 0);
    const pull = step ? 0 : Math.sin(t * 4) * H * 0.07;
    const front = [middle + long / 2, road(middle + long / 2) + pull];
    const back = [middle - long / 2, road(middle - long / 2) - pull];
    const show = step ? clamp(Math.min(k, 1 - k) * 9) : 1;
    return {
      labels: [],
      blocks: [
        ...list(40, (i) => { const x = W * (0.04 + (0.92 * i) / 39); return [x, step ? road(x) : H / 2, unit * 0.3, 'faint', step ? 0.8 : 0.3]; }),
        ...list(9, (i) => [...cell(i, 9, 3, W / 2, H * 0.44, unit), unit * 0.8, 'amber', 1]),
        ...list(8, (i) => [mix(back[0], front[0], i / 7), mix(back[1], front[1], i / 7), unit * 0.46, 'tone', show, 1]),
        [...back, unit * 1.4, 'ink', show, 1], [...front, unit * 1.4, 'ink', show, 1],
      ],
    };
  },
};

const THINGS = [[0.34, 0.24], [0.52, 0.72], [0.2, 0.76], [0.6, 0.34], [0.86, 0.2], [0.92, 0.66], [0.8, 0.88], [0.74, 0.1]];
const sense = {
  live: true,
  label: 'A robot holding a bar. It feels the bar, it sees the obstacles near it, and it never sees its partner.',
  steps: [['It feels', 'Its own motion, the bar, and the force on its wrist.'], ['It sees', 'The goal, and the obstacles within 4 metres.'], ['It never sees', 'The partner, its plan or its role.']],
  at(step, t, W, H) {
    const unit = narrow(W) ? 4 : 5.4;
    const [x, y] = [W * 0.36, H / 2];
    const radius = Math.min(H * 0.42, W * 0.3);
    return {
      labels: step === 2 ? [[x + unit * 9, y + unit * 2.6, 'who?', 'center']] : [],
      blocks: [
        ...list(28, (i) => { const a = (i / 28) * Math.PI * 2 + t * 0.25; return [x + Math.cos(a) * radius, y + Math.sin(a) * radius, unit * (step === 1 ? 0.5 : 0.3), step === 1 ? 'tone' : 'faint', step === 1 ? 1 : 0.4, 1]; }),
        ...THINGS.map(([u, v]) => { const near = Math.hypot(u * W - x, v * H - y) < radius; return [u * W, v * H, unit * 1.3, step === 1 && near ? 'amber' : 'faint', step === 1 ? 1 : 0.35]; }),
        ...list(7, (i) => [x + unit * (1.6 + i), y, unit * (step === 0 ? 0.5 + 0.34 * Math.max(0, Math.sin(t * 5 - i)) : 0.5), step === 0 ? 'cream' : 'tone', 1]),
        [x, y, unit * 1.7, 'ink', 1],
        [x + unit * 9, y, unit * 1.7, 'faint', step === 2 ? 0.55 + 0.45 * Math.sin(t * 3) : 0.35],
      ],
    };
  },
};

const handover = {
  live: true,
  label: 'One arm passes a block to another, which has to adapt: the first one waits, comes closer or lets go too early.',
  steps: [['It waits', 'The block stays still until somebody takes it.'], ['It comes closer', 'The block arrives before it was expected.'], ['It lets go too early', 'The block falls for a moment and has to be caught.']],
  at(step, t, W, H) {
    const unit = narrow(W) ? 4 : 5.4;
    const k = (t * 0.28) % 1;
    const meet = W * (step === 1 ? 0.6 : 0.46);
    const giver = step === 1 ? mix(W * 0.3, meet, ease(k / 0.4)) : meet;
    const back = ease((k - 0.55) / 0.35);
    const taker = mix(mix(W * 0.86, meet + unit * 2, ease(k / 0.48)), W * 0.86, back);
    const drop = step === 2 ? H * 0.16 * Math.sin(Math.PI * clamp((k - 0.34) / 0.2)) : 0;
    const block = k < 0.52 ? giver + unit : taker - unit;
    const arm = (tip, way) => list(9, (i) => [clamp(tip + way * i * unit * 1.02, unit, W - unit), H * 0.5, unit * 0.7, way < 0 ? 'tone' : 'ink', 1, 1]);
    const release = ease((k - 0.52) / 0.2) * unit * 2;
    return {
      labels: [],
      blocks: [...arm(giver - unit * 0.8 - release, -1), ...arm(taker + unit * 0.8, 1), ...list(4, (i) => [...cell(i, 4, 2, block, H * 0.5 + drop, unit * 0.95), unit * 0.9, 'amber', 1, 1])],
    };
  },
};

const SLOTS = 32;
const keptSlot = rankOf(shuffle(SLOTS, 13)).map((r) => r < 14);
const cards = {
  label: 'The memory of a model as squares, and then the same memory in three graphics cards.',
  steps: [['The same memory', 'Every version reads the same tokens, in the same places.'], ['Three cards', 'An RTX 4090, a 3090 and a 5070 Ti.']],
  at(step, t, W, H) {
    const names = ['4090', '3090', '5070 Ti'];
    const pitch = step ? Math.min((W * 0.29) / 4, (H * 0.76) / 8) : Math.min((W * 0.9) / 8, (H * 0.8) / 4);
    const centre = (c) => W * (0.17 + 0.33 * c);
    return {
      labels: step ? names.map((name, c) => [centre(c), H * 0.45 + pitch * 4.9, name, 'center']) : [],
      blocks: list(SLOTS * 3, (i) => {
        const slot = i % SLOTS;
        const at = step ? cell(slot, SLOTS, 4, centre(Math.floor(i / SLOTS)), H * 0.45, pitch) : cell(slot, SLOTS, 8, W / 2, H / 2, pitch);
        return [...at, pitch * (keptSlot[slot] ? 0.8 : 0.4), keptSlot[slot] ? 'tone' : 'faint', step || i < SLOTS ? 1 : 0];
      }),
    };
  },
};

const keptCell = rankOf(shuffle(40, 17));
const peak = {
  label: 'Sketch of the memory in use: the old version, then both versions at once, then only the copy.',
  steps: [['Before', 'The tokens that stay are scattered among the ones that were dropped.'], ['While it copies', 'Both versions exist at once. The peak grows by 24 to 50%.'], ['After', 'Only the tidy version is left.']],
  at(step, t, W, H) {
    const pitch = Math.min((W * 0.92) / 13, (H * 0.84) / 5.4);
    return {
      labels: [],
      blocks: [
        ...keptCell.map((r, i) => [...cell(i, 40, 8, W * 0.36, H / 2, pitch), step === 2 ? 0 : pitch * (r < 15 ? 0.8 : 0.4), r < 15 ? 'tone' : 'faint', step === 2 ? 0 : 1]),
        ...keptCell.filter((r) => r < 15).map((r) => {
          const from = cell(keptCell.indexOf(r), 40, 8, W * 0.36, H / 2, pitch);
          return step === 0 ? [...from, 0, 'amber', 0] : [...cell(r, 15, 3, step === 1 ? W * 0.36 + pitch * 6.2 : W / 2, H / 2, pitch), pitch * 0.8, step === 1 ? 'amber' : 'tone', 1];
        }),
      ],
    };
  },
};

const years = {
  label: 'The years from 1996 to 2016, one column each. The models learn from the ones before 2011 and are tested on the rest.',
  steps: [['Twenty-one years', 'One column for each year of checkups, from 1996 to 2016.'], ['Learn', 'The models only see what was known before 2011.'], ['Test', 'They are tested once, on what came after.']],
  at(step, t, W, H) {
    const pitch = (W * 0.95) / 21;
    const rows = narrow(W) ? 9 : 7;
    const x = (c) => W / 2 + (c - 10) * pitch;
    const foot = H * 0.45 + (rows / 2 + 0.9) * pitch;
    return {
      labels: [[x(0) - pitch / 2, foot, '1996', 'left'], [x(15), foot, '2011', 'center'], [x(20) + pitch / 2, foot, '2016', 'right']],
      blocks: list(21 * rows, (i) => {
        const c = Math.floor(i / rows);
        const on = step === 0 || (step === 1) === (c < 15);
        return [x(c), H * 0.45 + ((i % rows) - (rows - 1) / 2) * pitch, pitch * (on ? 0.78 : 0.4), on ? (step === 2 ? 'amber' : 'tone') : 'faint', 1];
      }),
    };
  },
};

const anydate = {
  live: true,
  label: 'Sketch of a curve of risk that grows with time, and a mark that reads it at any date.',
  steps: [['', 'A sketch of the idea: one curve for each person, which can be read at any date.']],
  at(step, t, W, H) {
    const curve = (k) => [W * (0.07 + 0.86 * k), H * (0.8 - 0.62 * (1 - Math.exp(-1.5 * k)) / (1 - Math.exp(-1.5)))];
    const unit = W / 44;
    const now = 0.5 - 0.5 * Math.cos(t * 0.8);
    const [x, y] = curve(now);
    return {
      labels: [[W * 0.07, H * 0.92, 'today', 'left'], [W * 0.93, H * 0.92, 'later', 'right']],
      blocks: [
        ...list(36, (i) => [...curve(i / 35), unit * 0.62, i / 35 <= now ? 'tone' : 'faint', 1]),
        ...list(10, (i) => [x, mix(y, H * 0.82, (i + 1) / 10), unit * 0.3, 'amber', 0.9, 1]),
        [x, y, unit * 1.5, 'ink', 1, 1],
      ],
    };
  },
};

/** Point k (0..1) of the outline of a box. */
const outline = (k, x0, y0, x1, y1) => {
  const [w, h] = [x1 - x0, y1 - y0];
  let d = (((k % 1) + 1) % 1) * 2 * (w + h);
  if (d < w) return [x0 + d, y0];
  d -= w;
  if (d < h) return [x1, y0 + d];
  d -= h;
  if (d < w) return [x1 - d, y1];
  return [x0, y1 - (d - w)];
};
const mapping = {
  live: true,
  label: 'Sketch of a corridor: first the loose points of the laser, then clean walls, and then a lane with the car.',
  steps: [['Scan', 'The laser of the car measures the walls while it goes around.'], ['Map', 'The loose points become walls, without the people who walked by.'], ['Lanes', 'A script draws the lanes from measurements of the map.']],
  at(step, t, W, H) {
    const unit = narrow(W) ? 2.6 : 3.4;
    const loop = (t * 0.11) % 1;
    const walls = list(92, (i) => {
      const inner = i >= 58;
      const k = inner ? (i - 58) / 34 : i / 58;
      const [x, y] = inner ? outline(k, W * 0.3, H * 0.36, W * 0.7, H * 0.64) : outline(k, W * 0.06, H * 0.08, W * 0.94, H * 0.92);
      if (step) return [x, y, unit * 0.9, step === 1 ? 'tone' : 'faint', 1];
      const fresh = clamp(1 - ((((loop - k) % 1) + 1) % 1) * 1.5);
      return [x + (hash(i, 3) - 0.5) * unit * 2.4, y + (hash(i, 4) - 0.5) * unit * 2.4, unit * (0.4 + 0.5 * fresh), fresh > 0.3 ? 'cream' : 'tone', 0.3 + 0.7 * fresh];
    });
    const lane = list(44, (i) => [...outline(i / 44, W * 0.18, H * 0.22, W * 0.82, H * 0.78), step === 2 ? unit * 0.55 : 0, 'olive', step === 2 ? 1 : 0]);
    const drive = list(5, (i) => [...outline(loop - i * 0.012, W * 0.18, H * 0.22, W * 0.82, H * 0.78), unit * (i ? 1 - i * 0.14 : 1.7), 'ink', 1 - i * 0.17, 1]);
    return { labels: [], blocks: [...walls, ...lane, ...drive] };
  },
};

const mistakes = {
  live: true,
  label: 'Three problems of the car: a narrow doorway, a wrong position and a box that flickers.',
  steps: [['Doorway', ''], ['Lost', ''], ['Flicker', '']],
  at(step, t, W, H) {
    const unit = narrow(W) ? 3.6 : 4.8;
    const k = (t * 0.2) % 1;
    const wallOf = (i) => { const r = i < 6 ? i : i + 4; return [W * 0.55, H * (0.05 + (0.9 * r) / 15)]; };
    const path = (p) => {
      const q = clamp(p);
      if (step === 0) return [W * (0.1 + 0.8 * q), mix(H * 0.16, H * 0.5, ease(q / 0.42))];
      if (step === 1) return [W * (0.1 + 0.8 * q), H * 0.5];
      return [W * (q < 0.35 ? 0.1 + q * 0.9 : q < 0.78 ? 0.415 : 0.415 + (q - 0.78) * 2.1), H * 0.5];
    };
    const wrong = H * 0.26 * ease((k - 0.15) / 0.3) * (1 - ease((k - 0.6) / 0.15));
    const [gx, gy] = path(k);
    const there = step === 2 && k < 0.62;
    const show = clamp(Math.min(k, 1 - k) * 12);
    return {
      labels: step === 1 && wrong > H * 0.1 ? [[clamp(gx, W * 0.24, W * 0.76), gy - wrong - unit * 2, 'where it thinks it is', 'center']] : [],
      blocks: [
        ...list(12, (i) => [...wallOf(i), unit, 'tone', step === 0 ? 1 : 0]),
        ...list(4, (i) => [...cell(i, 4, 2, W * 0.62, H * 0.5, unit), step === 2 ? unit * 0.9 : 0, 'amber', there ? 0.25 + 0.75 * (Math.sin(t * 9) > -0.2 ? 1 : 0) : 0]),
        [gx, gy - wrong, step === 1 ? unit * 1.3 : 0, 'cream', step === 1 ? show : 0, 1],
        ...list(5, (i) => [...path(k - i * 0.016), unit * (i ? 0.9 - i * 0.14 : 1.5), 'ink', show * (1 - i * 0.18), 1]),
      ],
    };
  },
};

const FLOWS = [10, 9, 8, 6, 3, 2, 1, 1];
const balance = {
  label: 'Sketch of eight kinds of traffic as columns: very uneven, then cut to the same limit, then the rarest two with a few made-up examples.',
  steps: [['All the traffic', 'Some attacks are far rarer than others.'], ['A limit', 'At most 50,000 flows of each common kind, and every one of the rare ones.'], ['More of the rarest', 'Synthetic examples of the two rarest, only inside the training data.']],
  at(step, t, W, H) {
    const pitch = Math.min((H * 0.88) / 10, (W * 0.9) / 12);
    const gap = (W * 0.9) / 8;
    return {
      labels: [],
      blocks: list(80, (i) => {
        const [c, r] = [Math.floor(i / 10), i % 10];
        const made = step === 2 && c > 5 && r > 0 && r < 3;
        const on = r < FLOWS[c];
        const cut = step > 0 && r > 4;
        return [W * 0.05 + gap * (c + 0.5), H * 0.94 - (r + 0.5) * pitch, on || made ? pitch * (cut ? 0.3 : 0.8) : 0, made ? 'cream' : cut ? 'faint' : 'tone', on || made ? 1 : 0];
      }),
    };
  },
};

const splits = {
  label: 'Twenty random splits of the data, one column each. The four views are above the single model in all of them.',
  steps: [['One model', 'Twenty random splits of the same data. A sketch of the order, not to scale.'], ['Four views', 'Ahead in all 20.']],
  at(step, t, W, H) {
    const pitch = (W * 0.92) / 20;
    const low = (i) => H * (0.66 + 0.14 * hash(i, 6));
    return {
      labels: [[W * 0.04, H * 0.95, 'one model', 'left'], ...(step ? [[W * 0.04, H * 0.06, 'four views', 'left']] : [])],
      blocks: [
        ...list(20, (i) => [W * 0.04 + (i + 0.5) * pitch, low(i), pitch * 0.66, step ? 'faint' : 'tone', 1]),
        ...list(20, (i) => [W * 0.04 + (i + 0.5) * pitch, step ? low(i) - H * (0.34 + 0.12 * hash(i, 7)) : low(i), step ? pitch * 0.8 : 0, 'tone', step ? 1 : 0]),
      ],
    };
  },
};

const alike = [2, 5, 6, 10, 13];
const sprints = {
  label: 'Sixteen past sprints as columns. The assistant takes the five most similar and writes a report.',
  steps: [['Look back', 'Every sprint that the project has finished.'], ['Pick five', 'The five that resemble this one most.'], ['Write', 'The report compares with what really happened before.']],
  at(step, t, W, H) {
    const pitch = Math.min((W * 0.94) / 16, (H * 0.8) / 7);
    return {
      labels: [],
      blocks: list(48, (i) => {
        const [c, r] = [Math.floor(i / 3), i % 3];
        const pick = alike.indexOf(c);
        const home = [W / 2 + (c - 7.5) * pitch, H * 0.26 + (r - 1) * pitch];
        if (step === 0) return [...home, pitch * 0.76, 'tone', 1];
        if (pick < 0) return [...home, pitch * 0.36, 'faint', 1];
        if (step === 1) return [W / 2 + (pick - 2) * pitch * 1.5, H * 0.74 + (r - 1) * pitch, pitch * 0.84, 'amber', 1];
        return [...cell(pick * 3 + r, 15, 5, W / 2, H * 0.74, pitch), pitch * 0.9, r === 0 && pick < 2 ? 'ink' : 'tone', 1];
      }),
    };
  },
};

const fleet = {
  label: 'Six vehicles. The busy ones are left out, then the ones that cannot carry the load, and one is chosen.',
  steps: [['All of them', 'The vehicles of the driver who accepted.'], ['Free', 'The busy ones are left out.'], ['Able to carry it', 'So are the ones that cannot take that weight or that kind of load.'], ['Chosen', 'The load goes on board.']],
  at(step, t, W, H) {
    const out = [1, 9, 2, 9, 1, 2]; // the step that leaves each one out
    const unit = Math.min(W / 24, H / 15);
    const spot = (v) => [W * (0.2 + 0.3 * (v % 3)), H * (v < 3 ? 0.26 : 0.72)];
    const body = [[-2, -1], [-1, -1], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1.1], [1, 1.1]];
    const chosen = 3;
    return {
      labels: [],
      blocks: [
        ...list(60, (i) => {
          const v = Math.floor(i / 10);
          const [x, y] = spot(v);
          const [dx, dy] = body[i % 10];
          const gone = step >= out[v];
          const rest = step === 3 && v !== chosen;
          return [x + dx * unit, y + dy * unit, unit * (gone ? 0.34 : 0.86), gone ? 'faint' : step === 3 && !rest ? 'tone' : 'olive', gone ? 0.8 : rest ? 0.45 : 1];
        }),
        ...list(4, (i) => { const [x, y] = step === 3 ? [spot(chosen)[0] - unit, spot(chosen)[1] - unit * 2.6] : [W / 2, H * 0.49]; return [...cell(i, 4, 2, x, y, unit * 0.9), unit * 0.8, 'ink', 1]; }),
      ],
    };
  },
};

const STAIRS = 17;
const stairs = {
  live: true,
  label: 'Seventeen steps of a stair, one for each migration of the database.',
  steps: [['', 'Seventeen migrations. Each one adds a piece on top of the one before.']],
  at(step, t, W, H) {
    const pitch = (W * 0.94) / STAIRS;
    const rise = Math.min(pitch, (H * 0.86) / STAIRS);
    const now = Math.floor(t * 3.4) % (STAIRS + 6);
    const at = (i, r) => [W * 0.03 + (i + 0.5) * pitch, H * 0.93 - (r + 0.5) * rise * 1];
    return {
      labels: [],
      blocks: list(STAIRS, (i) => list(i + 1, (r) => [...at(i, r), rise * 0.8, i === now ? 'ink' : i < now ? 'tone' : 'faint', i <= now ? 1 : 0.5])).flat(),
    };
  },
};

const flight = {
  live: true,
  label: 'A line of squares that travels from Guadalajara to Taipei.',
  steps: [['', 'From Guadalajara to Taipei.']],
  at(step, t, W, H) {
    const unit = W / 34;
    const arc = (k) => [W * (0.14 + 0.72 * k), H * (0.66 - 0.44 * Math.sin(Math.PI * k))];
    const k = (t * 0.2) % 1.25;
    return {
      labels: [[W < 420 ? 0 : W * 0.14, H * 0.9, 'Guadalajara', W < 420 ? 'left' : 'center'], [W * 0.86, H * 0.9, 'Taipei', 'center']],
      blocks: [
        ...list(30, (i) => [...arc((i + 2) / 33), unit * 0.4, i / 30 < k ? 'tone' : 'faint', 1]),
        ...[0, 1].flatMap((side) => list(9, (i) => [...cell(i, 9, 3, W * (side ? 0.86 : 0.14), H * 0.7, unit), unit * 0.8, side ? 'cream' : 'amber', 1])),
        ...list(5, (i) => [...arc(clamp(k - i * 0.022)), unit * (i ? 0.8 - i * 0.1 : 1.2), 'ink', k > 1.04 ? 0 : 1 - i * 0.17, 1]),
      ],
    };
  },
};

export const chapters = { partner, degree, kinds, workshop, wall3: wall(3), wall5: wall(5), carry, sense, handover, cards, peak, years, anydate, mapping, mistakes, balance, splits, sprints, fleet, stairs, flight };
