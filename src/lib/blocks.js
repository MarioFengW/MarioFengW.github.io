// The figures of the portfolio. Every one of them is a handful of squares that move from
// one arrangement to the next, so they share one engine (components/Blocks.jsx).
//
// A scene has `steps` ([button, note]) and `at(step, t, W, H)`, which returns the squares
// as [x, y, size, colour, alpha] (centre, in scene units) and the labels as
// [x, y, text, align]. The number of squares of a scene never changes: each keeps its
// place in the list, and that is what lets it travel. Pure functions only (no DOM).

import { chapters } from './chapters';
import { cell, clamp, hash, narrow, rankOf, shuffle } from './squares';

/* ---------------------------------------------------------------- trips --- */
const TRIP_RATES = [83, 66, 44];
const TRIP_OBSTACLES = [1, 4, 8];
const tripRank = rankOf(shuffle(100, 1));
const trips = {
  label: 'One hundred trips as squares: the ones that reach the goal line up on the right, the others stay on the way.',
  at(step, t, W, H) {
    const pitch = narrow(W) ? 3.6 : 5.2;
    const goal = W - pitch * 6.5;
    const mid = (goal - pitch * 5) / 2;
    const blocks = tripRank.map((rank, i) => {
      if (rank < TRIP_RATES[step]) return [goal + ((rank % 10) - 4.5) * pitch, H / 2 + (Math.floor(rank / 10) - 4.5) * pitch, pitch * 0.78, 'tone', 1];
      return [mid * (0.12 + 1.6 * hash(i, 3)), H * (0.16 + 0.68 * hash(i, 4)), pitch * 0.6, 'faint', 0.75];
    });
    for (let i = 0; i < 8; i++) {
      const on = i < TRIP_OBSTACLES[step];
      blocks.push([mid * (0.5 + 1.1 * hash(i, 8)), H * (0.16 + 0.56 * ((i * 3) % 8) / 7), on ? pitch * 1.5 : 0, 'ink', on ? 1 : 0]);
    }
    return { blocks, labels: [[goal, H / 2 + pitch * 6.4, `${TRIP_RATES[step]} arrive`, 'center'], [mid, H / 2 + pitch * 6.4, `${100 - TRIP_RATES[step]} do not`, 'center']] };
  },
};

/* --------------------------------------------------------------- memory --- */
const SLOTS = 96;
const keepRank = rankOf(shuffle(SLOTS, 5));
const KEPT = 40;
const survivors = keepRank.map((r) => r < KEPT);
const packed = survivors.reduce((out, s, i) => { out.list[i] = s ? out.n++ : -1; return out; }, { list: [], n: 0 }).list;
const memory = {
  live: true,
  label: 'The memory of a language model as 96 squares. After dropping some, reading behind a mask passes through every place, and reading after a copy passes only through the ones that are left.',
  steps: [
    ['Full', 'Each square is a token that the model remembers.'],
    ['Drop', 'The model forgets some of them. The ones that stay are scattered.'],
    ['Keep behind a mask', 'Nothing moves, but every reading passes through the empty places too.'],
    ['Copy together', 'Moving them costs time once. After that, every reading is shorter.'],
  ],
  at(step, t, W, H) {
    const cols = narrow(W) ? 12 : 24;
    const pitch = (W * 0.94) / cols;
    const head = (t * 26) % (SLOTS + 14);
    const reading = step >= 2;
    const blocks = survivors.map((kept, i) => {
      const gone = step > 0 && !kept;
      const place = step === 3 ? (kept ? packed[i] : i) : i;
      const [x, y] = cell(place, SLOTS, cols, W / 2, H / 2, pitch);
      const last = step === 3 ? KEPT : SLOTS;
      const near = reading && place < last && (step === 2 || kept) ? clamp(1 - Math.abs(head - place) / 2.5) : 0;
      if (gone) return [x, y, step === 3 ? 0 : pitch * (0.16 + 0.4 * near), near > 0.1 ? 'ink' : 'faint', step === 3 ? 0 : 0.8];
      return [x, y, pitch * (0.66 + 0.28 * near), near > 0.1 ? 'ink' : 'tone', 1];
    });
    return { blocks, labels: [] };
  },
};

/* ------------------------------------------------------------------ car --- */
// A sketch of the run: park, U-turn, box, sprint. In units of a 160 x 70 drawing.
const ROAD = [[8, 52], [38, 52], [46, 60], [58, 60], [66, 52], [112, 52], [128, 54], [143, 47], [148, 35], [143, 23], [128, 16], [112, 18], [8, 18]];
const roadLength = ROAD.slice(1).map((p, i) => Math.hypot(p[0] - ROAD[i][0], p[1] - ROAD[i][1]));
const ROAD_TOTAL = roadLength.reduce((a, b) => a + b, 0);
function onRoad(distance) {
  let left = clamp(distance, 0, ROAD_TOTAL);
  for (let i = 0; i < roadLength.length; i++) {
    if (left <= roadLength[i]) {
      const k = left / roadLength[i];
      return [ROAD[i][0] + (ROAD[i + 1][0] - ROAD[i][0]) * k, ROAD[i][1] + (ROAD[i + 1][1] - ROAD[i][1]) * k];
    }
    left -= roadLength[i];
  }
  return ROAD[ROAD.length - 1];
}
const MARKS = 84;
const CAR = 6;
// From, to, where it stops, seconds stopped, speed: one row per manoeuvre.
const LEGS = [[0, 78, 47, 1.8, 20], [84, 196, -1, 0, 20], [160, 236, 206, 2.2, 20], [226, ROAD_TOTAL, -1, 0, 52]];
const BOX_AT = 216;
const car = {
  live: true,
  label: 'Sketch of the route of the car: it parks, turns around, waits for a box and sprints.',
  steps: [
    ['Park', 'Into a recess in the wall, for 3.8 seconds.'],
    ['Turn', 'A U-turn in 22.5 seconds, inside 2.7 by 3 metres.'],
    ['Wait', 'It stops about 2 metres from a box until someone takes it away.'],
    ['Sprint', 'Over a speed bump at 1 m/s, and then up to 3.4 m/s.'],
  ],
  at(step, t, W, H) {
    const k = W / 160;
    const top = (H - 70 * k) / 2;
    const grow = narrow(W) ? 1.5 : 1;
    const put = ([x, y]) => [x * k, top + y * k];
    const [from, to, stop, wait, speed] = LEGS[step];
    const drive = (to - from) / speed;
    const now = t % (drive + wait + 0.9);
    const before = stop < 0 ? Infinity : (stop - from) / speed;
    const position = from + speed * (now < before ? now : Math.max(before, now - wait));
    const blocks = Array.from({ length: MARKS }, (_, i) => {
      const d = (i / (MARKS - 1)) * ROAD_TOTAL;
      const active = d >= from && d <= to;
      return [...put(onRoad(d)), (active ? 1.5 : 1.1) * k * grow, active ? 'tone' : 'faint', active ? 0.8 : 0.5];
    });
    for (let i = 0; i < 4; i++) { // the box
      const there = step === 2 && now < before + wait * 0.8;
      const [x, y] = put(onRoad(BOX_AT));
      blocks.push([x + ((i % 2) - 0.5) * 3.4 * k, y + (there ? 0 : -11 * k) + (Math.floor(i / 2) - 0.5) * 3.4 * k, step === 2 ? 3 * k : 0, 'amber', there ? 1 : 0]);
    }
    for (let i = 0; i < CAR; i++) { // the car and its tail
      const [x, y] = put(onRoad(Math.min(to, position) - i * (step === 3 ? 4.4 : 2.6)));
      blocks.push([x, y, (i === 0 ? 5 : 4.2 - i * 0.5) * k * grow, 'ink', 1 - i * 0.14, 1]);
    }
    return { blocks, labels: [] };
  },
};

/* ---------------------------------------------------------------- views --- */
const VIEW_SIZES = [32, 27, 7, 3];
const VIEW_NAMES = ['Volume', 'Time', 'Flags', 'Topology'];
const VIEW_COLOURS = ['blue', 'amber', 'green', 'cream'];
const viewOrder = shuffle(69, 7);
const views = {
  label: 'The 69 features of the traffic as squares: together for a single model, or split into four groups of 32, 27, 7 and 3.',
  steps: [['Four views', 'Each colour is a small model that looks only at its own features.'], ['One model', 'A single model looks at the 69 features at once.']],
  at(step, t, W, H) {
    const blocks = [];
    const labels = [];
    const small = W / H < 1.5; // two by two; otherwise the four in a row
    const pitch = small ? 4.4 : W / 27;
    let start = 0;
    VIEW_SIZES.forEach((n, g) => {
      const cx = small ? W * (g % 2 ? 0.75 : 0.25) : W * [0.17, 0.45, 0.68, 0.87][g];
      const cy = small ? H * (g < 2 ? 0.27 : 0.76) : H * 0.45;
      for (let i = 0; i < n; i++) {
        const index = start + i;
        const [x, y] = step === 0 ? cell(i, n, [6, 6, 3, 3][g], cx, cy, pitch) : cell(viewOrder[index], 69, small ? 10 : 12, W / 2, H / 2, pitch);
        blocks.push([x, y, pitch * 0.78, VIEW_COLOURS[g], 1]);
      }
      if (step === 0) labels.push([cx, cy + pitch * (small ? 4.3 : 4.8), `${VIEW_NAMES[g]} ${n}`, 'center']);
      start += n;
    });
    return { blocks, labels };
  },
};

/* -------------------------------------------------------------- release --- */
const COPY = 25;
const USERS = 16;
const release = {
  live: true,
  label: 'Two copies of the app. People use one while the new version is built and tested in the other. Then the traffic moves.',
  steps: [
    ['Build', 'The new version goes to the copy that nobody is using.'],
    ['Test', 'A browser creates, edits and deletes a task in it, as a person would.'],
    ['Switch', 'Everything passed, so people move to the new copy without noticing.'],
    ['If it fails', 'People stay where they were and an issue opens by itself.'],
  ],
  at(step, t, W, H) {
    const pitch = narrow(W) ? 4.2 : 5;
    const x = W * 0.78;
    const ys = [H * 0.25, H * 0.73];
    const blocks = [];
    for (let i = 0; i < COPY; i++) blocks.push([...cell(i, COPY, 5, x, ys[0], pitch), pitch * 0.78, step === 2 ? 'faint' : 'blue', 1]);
    const scan = (t * 9) % (COPY + 6);
    for (let i = 0; i < COPY; i++) {
      const [cx, cy] = cell(i, COPY, 5, x, ys[1], pitch);
      if (step === 3) blocks.push([cx + (hash(i, 2) - 0.5) * pitch * 4, cy + (hash(i, 6) - 0.5) * pitch * 2.6, pitch * 0.5, 'faint', 0.9]);
      else {
        const tested = step === 2 || (step === 1 && i < scan);
        blocks.push([cx, cy, pitch * (step === 1 && Math.abs(i - scan) < 1.2 ? 1 : 0.78), tested ? 'olive' : 'amber', 1]);
      }
    }
    const target = step === 2 ? 1 : 0;
    for (let i = 0; i < USERS; i++) {
      const k = (t * 0.22 + i / USERS) % 1;
      const lane = (hash(i, 9) - 0.5) * pitch * 3;
      const bend = clamp((k - 0.25) / 0.45);
      const ease = bend * bend * (3 - 2 * bend);
      blocks.push([W * 0.06 + (x - pitch * 3.2 - W * 0.06) * k, H * 0.49 + (ys[target] - H * 0.49) * ease + lane * (1 - 0.4 * ease), pitch * 0.5, 'ink', Math.min(1, k * 8, (1 - k) * 8), 1]);
    }
    return { blocks, labels: [[x, ys[0] - pitch * 3.4, step === 2 ? 'resting' : 'in use', 'center'], [x, ys[1] + pitch * 3.9, step === 2 ? 'in use' : 'resting', 'center'], [W * 0.06, H * 0.49 - pitch * 2.6, 'people', 'left']] };
  },
};

/* ----------------------------------------------------------------- flag --- */
const LETTERS = {
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
};
const flagCells = [...'FLAG'].flatMap((letter, l) => LETTERS[letter].flatMap((row, y) => [...row].map((on, x) => (on === '1' ? [l * 6 + x, y] : null)).filter(Boolean)));
while (flagCells.length < 70) flagCells.push([flagCells.length - 60 + 6.5, 9]); // the underline
const flagOrder = shuffle(70, 11);
const flag = {
  live: true,
  label: 'Seventy squares, one per participant. Out of order they say nothing; once the challenge is broken they spell the word flag.',
  steps: [
    ['Locked', 'Each challenge hides a short text. At first it looks like noise.'],
    ['Broken', 'Whoever finds the trick reads the flag and scores.'],
    ['Who came', 'One square for each of the 70 people who competed.'],
  ],
  at(step, t, W, H) {
    const pitch = Math.min((W * 0.94) / 23, (H * 0.84) / 10);
    const blocks = flagOrder.map((place, i) => {
      if (step === 0) {
        const beat = Math.floor(t * 1.4 + hash(i, 1));
        return [W * (0.05 + 0.9 * hash(i, beat % 17)), H * (0.08 + 0.84 * hash(i, 30 + (beat % 19))), pitch * 0.7, hash(i, beat) > 0.75 ? 'ink' : 'tone', 0.35 + 0.65 * hash(i, 50 + beat)];
      }
      if (step === 1) {
        const [x, y] = flagCells[place];
        return [W / 2 + (x - 11) * pitch, H / 2 + (y - 4.5) * pitch, pitch * 0.84, y === 9 ? 'ink' : 'tone', 1];
      }
      return [...cell(place, 70, 14, W / 2, H / 2, pitch * 1.35), pitch * 0.95, 'tone', 1];
    });
    return { blocks, labels: [] };
  },
};

/* ------------------------------------------------------------- donation --- */
const LOAD = 20;
const donation = {
  label: 'A donation moving through its six stops, from pending to finalized.',
  steps: [
    ['Pending', 'The donor registers it. The staff still have to review it.'],
    ['Confirmed', 'The staff accept it, and drivers can see it.'],
    ['Active', 'A driver takes it. The app picks a free vehicle that can carry it.'],
    ['Collected', 'The load is on board.'],
    ['Completed', 'It has arrived.'],
    ['Finalized', 'The donation is closed and the vehicle is free again.'],
    ['Cancelled', 'The seventh state: it can also stop here.'],
  ],
  at(step, t, W, H) {
    const small = narrow(W);
    const stop = (i) => (small ? [W * (0.18 + 0.32 * (i < 3 ? i : 5 - i)), H * (i < 3 ? 0.3 : 0.74)] : [W * (0.09 + 0.164 * i), H * 0.55]);
    const unit = small ? 3.1 : 3.6;
    const blocks = [];
    for (let i = 0; i < 6; i++) { // the floor of each stop
      const [x, y] = stop(i);
      const done = step < 6 && i <= step;
      for (let j = 0; j < 5; j++) blocks.push([x + (j - 2) * unit, y + unit * 3.4, unit * 0.72, done ? 'olive' : 'faint', done ? 1 : 0.7]);
    }
    const at = stop(Math.min(step, 5));
    for (let i = 0; i < LOAD; i++) {
      if (step === 6) blocks.push([W * (0.08 + 0.84 * hash(i, 4)), H * (0.1 + 0.28 * hash(i, 5)), unit * 0.6, 'faint', 0.9]);
      else if (step === 5) blocks.push([...cell(i, LOAD, 5, at[0], at[1] - unit * 0.2, unit * 1.18), unit, 'amber', 1]);
      else blocks.push([...cell(i, LOAD, 5, at[0], at[1] + unit * 0.9, unit), unit * 0.8, 'amber', 1]);
    }
    return { blocks, labels: [] };
  },
};

/* ---------------------------------------------------------------- match --- */
const NEEDS = [6, 3, 8, 2, 5, 7, 1, 4];
const offerRow = [5, 2, 7, 0, 3, 6, 1, 4]; // where each offer stands before the match
const match = {
  label: 'Eight needs on the left and eight offers on the right. Once compared, each offer moves next to the need with the same shape.',
  steps: [
    ['Apart', 'Schools say what they need and partners say what they have. In any order, they do not meet.'],
    ['Compared', 'The platform looks for the offers that resemble each need most.'],
    ['Matched', 'An administrator accepts the pair, and the project starts.'],
  ],
  at(step, t, W, H) {
    const rowH = (H * 0.84) / 8;
    const pitch = Math.min(rowH * 0.9, W * 0.05);
    const blocks = [];
    const y = (row) => H * 0.12 + rowH * (row + 0.5);
    const middle = W / 2;
    NEEDS.forEach((n, row) => {
      for (let i = 0; i < 8; i++) {
        const on = i < n;
        const x = step === 2 ? middle - (i + 0.5) * pitch : W * 0.04 + (n - i - 0.5) * pitch;
        blocks.push([x, y(row), on ? pitch * 0.8 : 0, step === 2 ? 'olive' : 'amber', on ? 1 : 0]);
      }
    });
    NEEDS.forEach((n, row) => {
      for (let i = 0; i < 8; i++) {
        const on = i < n;
        const place = step === 0 ? offerRow[row] : row;
        const x = step === 2 ? middle + (i + 0.5) * pitch : W * 0.96 - (n - i - 0.5) * pitch;
        blocks.push([x, y(place), on ? pitch * 0.8 : 0, step === 2 ? 'olive' : 'blue', on ? 1 : 0]);
      }
    });
    return { blocks, labels: step === 2 ? [] : [[W * 0.04, H * 0.06, 'needs', 'left'], [W * 0.96, H * 0.06, 'offers', 'right']] };
  },
};

/* ------------------------------------------------- experience, in small --- */
const pipeline = {
  live: true,
  label: 'A change goes through test, pack and scan, and then to development or production.',
  steps: [['', 'Test, pack, scan, and then two places to go.']],
  at(step, t, W, H) {
    const xs = [0.1, 0.34, 0.58, 0.88];
    const ends = [H * 0.24, H * 0.76];
    const unit = W * 0.032;
    const blocks = [];
    const stations = [[xs[0], H / 2], [xs[1], H / 2], [xs[2], H / 2], [xs[3], ends[0]], [xs[3], ends[1]]];
    stations.forEach(([x, y], s) => {
      for (let i = 0; i < 9; i++) {
        const [cx, cy] = cell(i, 9, 3, x * W, y, unit);
        blocks.push([cx, cy, unit * 0.78, s < 3 ? 'blue' : s === 3 ? 'olive' : 'amber', s < 3 && i === 4 ? 0.25 : 0.95]);
      }
    });
    for (let i = 0; i < 10; i++) {
      const k = (t * 0.16 + i / 10) % 1;
      const x = xs[0] + (xs[3] - xs[0]) * k;
      const split = clamp((x - xs[2] - 0.05) / 0.18);
      blocks.push([x * W, H / 2 + (ends[i % 2] - H / 2) * split * split * (3 - 2 * split), unit * 0.62, 'ink', Math.min(1, k * 9, (1 - k) * 9), 1]);
    }
    return { blocks, labels: ['test', 'pack', 'scan'].map((name, i) => [xs[i] * W, H / 2 + unit * 3.6, name, 'center']).concat(['development', 'production'].map((name, i) => [W < 420 ? W : xs[3] * W, ends[i] + unit * 3.4, name, W < 420 ? 'right' : 'center'])) };
  },
};
const letters = {
  label: 'One campaign opens into 45 squares, one for every 1,000 contacts.',
  steps: [['One campaign', 'One campaign, prepared once.'], ['45,000 contacts', 'One square for every 1,000 contacts.']],
  at(step, t, W, H) {
    const pitch = Math.min(W / 10, H / 5.6);
    return { labels: [], blocks: Array.from({ length: 45 }, (_, i) => (step === 0 ? [...cell(i, 45, 9, W / 2, H / 2, pitch * 0.16), pitch * 0.3, 'amber', 1] : [...cell(i, 45, 9, W / 2, H / 2, pitch), pitch * 0.7, 'amber', 1])) };
  },
};
const defectRank = rankOf(shuffle(100, 21));
const defects = {
  label: 'One hundred defects as squares: ninety are found.',
  steps: [['Before', 'One square for each of 100 defects.'], ['Found', 'The model finds 90 of every 100.']],
  at(step, t, W, H) {
    const pitch = Math.min(W / 17, H / 7.4);
    return { labels: [], blocks: defectRank.map((rank, i) => {
      const found = step === 1 && rank < 90;
      return [...cell(i, 100, 16, W / 2, H / 2, pitch), pitch * (found ? 0.8 : 0.42), found ? 'olive' : 'faint', 1];
    }) };
  },
};

/* ------------------------------------------------------------ checkups --- */
// Of 100 checkups, 34 are flagged. About 10 have a first detection, 7 of them flagged.
const checkupOrder = shuffle(100, 31);
const checkups = {
  label: 'One hundred checkups as squares: 34 are flagged, and 7 of the 10 first detections are among them.',
  steps: [['The test', 'One square for every 100th part of the checkups.'], ['Flagged', 'The model sets 34 of every 100 apart.'], ['Found', 'About 7 of every 10 first detections are among them.']],
  at(step, t, W, H) {
    const pitch = narrow(W) ? 4.4 : 6;
    const [left, right] = [W * 0.3, W * 0.8];
    const blocks = checkupOrder.map((place, i) => {
      const flagged = i < 34;
      const detected = step === 2 && (i < 7 || (i >= 34 && i < 37));
      const [x, y] = step === 0 ? cell(place, 100, 14, W / 2, H / 2, pitch) : flagged ? cell(i, 34, 5, right, H * 0.46, pitch) : cell(i - 34, 66, 9, left, H * 0.46, pitch);
      if (detected) return [x, y, pitch * 0.95, 'amber', 1];
      return [x, y, pitch * (step === 0 || flagged ? 0.74 : 0.5), step === 0 || flagged ? 'tone' : 'faint', step === 2 ? 0.55 : 1];
    });
    const foot = H * 0.46 + pitch * 5.2;
    const labels = step === 0 ? [] : step === 1 ? [[left, foot, '66 are not', 'center'], [right, foot, '34 flagged', 'center']] : [[left, foot, '3 missed', 'center'], [right, foot, '7 found', 'center']];
    return { blocks, labels };
  },
};

export const scenes = { trips, memory, checkups, car, views, release, flag, donation, match, pipeline, letters, defects, ...chapters };
