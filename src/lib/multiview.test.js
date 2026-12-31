import { describe, expect, it } from 'vitest';
import { evaluateSubset, FEATURE_VIEWS, metricBar, PAPER_METRICS, stackDiagram } from './multiview';

describe('multiview research model', () => {
  it('returns the exact verified paper benchmark when all 4 views are enabled', () => {
    const all = evaluateSubset(FEATURE_VIEWS.map((v) => v.id));
    expect(all.exact).toBe(true);
    expect(all.f1Macro).toBe(PAPER_METRICS.f1Macro);
    expect(all.accuracy).toBe(PAPER_METRICS.accuracy);
    expect(all.deltaVsBaseline).toBe(PAPER_METRICS.deltaPP);
  });

  it('scales monotonically as complementary views are enabled and handles empty selection', () => {
    const none = evaluateSubset([]);
    expect(none.count).toBe(0);
    expect(none.f1Macro).toBe(0);

    const one = evaluateSubset(['volume']);
    const two = evaluateSubset(['volume', 'timing']);
    const three = evaluateSubset(['volume', 'timing', 'protocol']);
    expect(one.exact).toBe(false);
    expect(two.f1Macro).toBeGreaterThan(one.f1Macro);
    expect(three.f1Macro).toBeGreaterThan(two.f1Macro);
    expect(PAPER_METRICS.f1Macro).toBeGreaterThan(three.f1Macro);
  });

  it('renders fixed-width ASCII metric bars and live stacking diagrams', () => {
    expect(metricBar(65, 10)).toBe('[..........]');
    expect(metricBar(92, 10)).toBe('[##########]');
    expect(metricBar(82.56, 20)).toHaveLength(22);

    const full = stackDiagram(FEATURE_VIEWS.map((v) => v.id));
    expect(full).toHaveLength(4);
    expect(full[0]).toContain('[ RF:volume ]');
    expect(full[1]).toContain('[ meta-learner ]');

    const empty = stackDiagram([]);
    expect(empty[0]).toContain('off');
    expect(empty[1]).toContain('enable >= 1 view');
  });
});
