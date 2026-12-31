// Interactive explainer model for Mario's MultiView Stacking IoT intrusion
// detection research (CIC IoT-DIAD 2024). Headline paper figures are exact;
// partial subset estimates illustrate how combining complementary semantic
// feature views reduces single-view variance in the learned meta-learner.

export const PAPER_METRICS = {
  dataset: 'CIC IoT-DIAD 2024',
  f1Macro: 82.56,
  baselineF1: 80.79,
  deltaPP: 1.77,
  accuracy: 90.18,
  partitions: 20,
  controls: 'SMOTE · paired ablations · LightGBM & stacking controls',
};

export const FEATURE_VIEWS = [
  {
    id: 'volume',
    short: 'volume',
    title: 'View 1 · Packet & Byte Volume',
    plain: 'How much data moves — catches floods and volumetric DDoS bursts.',
    detail: 'Packet counts, byte totals, payload size statistics and flow asymmetry.',
    weight: 0.28,
  },
  {
    id: 'timing',
    short: 'timing',
    title: 'View 2 · Inter-Arrival & Cadence',
    plain: 'When packets arrive — exposes bots, beaconing and rhythmic scans.',
    detail: 'Flow duration, IAT mean/std/min/max and active/idle window ratios.',
    weight: 0.26,
  },
  {
    id: 'protocol',
    short: 'flags',
    title: 'View 3 · Protocol & Flag Semantics',
    plain: 'How devices talk — spots malformed handshakes and SYN/FIN abuse.',
    detail: 'TCP flag counts (SYN/ACK/FIN/RST/PSH), header lengths and L4 ratios.',
    weight: 0.24,
  },
  {
    id: 'rates',
    short: 'rates',
    title: 'View 4 · Throughput & Burst Dynamics',
    plain: 'How fast traffic spikes — separates normal IoT chatter from attacks.',
    detail: 'Packets/sec, bytes/sec, subflow burst rates and directional ratios.',
    weight: 0.22,
  },
];

/**
 * Evaluate a subset of active view IDs.
 * - All 4 views active -> exact paper F1-Macro (82.56%) and accuracy (90.18%).
 * - 0 views active -> 0.
 * - 1..3 views -> deterministic illustrative ablation curve showing complementary
 *   gain as semantic views combine into the meta-learner.
 */
export function evaluateSubset(activeIds) {
  const active = FEATURE_VIEWS.filter((v) => activeIds.includes(v.id));
  const count = active.length;
  if (count === 0) {
    return { count: 0, f1Macro: 0, accuracy: 0, deltaVsBaseline: -PAPER_METRICS.baselineF1, exact: false };
  }
  if (count === FEATURE_VIEWS.length) {
    return {
      count,
      f1Macro: PAPER_METRICS.f1Macro,
      accuracy: PAPER_METRICS.accuracy,
      deltaVsBaseline: PAPER_METRICS.deltaPP,
      exact: true,
    };
  }
  const weightSum = active.reduce((acc, v) => acc + v.weight, 0);
  // Single views land below the concatenated single-RF baseline (~74-77%);
  // 2-3 views climb smoothly via cross-view complementarity up toward 82.56%.
  const synergy = count === 1 ? 0 : count === 2 ? 0.55 : 0.92;
  const f1 = +(72.4 + weightSum * 8.4 + synergy * 2.1).toFixed(2);
  const acc = +(82.5 + weightSum * 6.5 + synergy * 1.4).toFixed(2);
  return {
    count,
    f1Macro: Math.min(82.1, f1),
    accuracy: Math.min(89.8, acc),
    deltaVsBaseline: +(Math.min(82.1, f1) - PAPER_METRICS.baselineF1).toFixed(2),
    exact: false,
  };
}

/** Fixed-width ASCII progress bar for metric readouts (65%..95% zoom window). */
export function metricBar(value, width = 24, min = 65, max = 92) {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const filled = Math.round(ratio * width);
  return `[${'#'.repeat(filled)}${'.'.repeat(width - filled)}]`;
}

/** Live ASCII stacking diagram reflecting which of the 4 RF views are toggled on. */
export function stackDiagram(activeIds) {
  const row = (id, label, connector, tail = '') => {
    const on = activeIds.includes(id);
    const box = on ? `[ RF:${label.padEnd(6)} ]` : `( ${label.padEnd(6)} off )`;
    return on ? `${box} ${connector}${tail}` : `${box}    ${tail}`;
  };
  const any = activeIds.length > 0;
  const out = any ? '[ meta-learner ] --> intrusion class' : '( enable >= 1 view )';
  return [
    row('volume', 'volume', '--+'),
    row('timing', 'timing', '--+--> ', out),
    row('protocol', 'flags', '--+'),
    row('rates', 'rates', '--+'),
  ];
}
