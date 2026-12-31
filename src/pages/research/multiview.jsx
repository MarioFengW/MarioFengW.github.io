import React, { useState } from 'react';
import Header from '../../components/Header';
import PageNebula from '../../components/PageNebula';
import CommandPalette from '../../components/CommandPalette';
import AsciiFlow from '../../components/AsciiFlow';
import useNebulaFocus from '../../hooks/useNebulaFocus';
import { streams } from '../../lib/stages';
import { evaluateSubset, FEATURE_VIEWS, metricBar, PAPER_METRICS, stackDiagram } from '../../lib/multiview';

const MULTIVIEW_FOCUS = {
  key: 'lab-multiview',
  shape: streams,
  label: '[ multiview ] four views merging into one prediction',
};

export default function MultiViewPage() {
  useNebulaFocus('multiview-lab', MULTIVIEW_FOCUS);
  const [activeIds, setActiveIds] = useState(FEATURE_VIEWS.map((v) => v.id));

  const toggleView = (id) => {
    setActiveIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const resetAll = () => setActiveIds(FEATURE_VIEWS.map((v) => v.id));
  const result = evaluateSubset(activeIds);
  const diagram = stackDiagram(activeIds);

  return (
    <>
      <a className="skip-link" href="#multiview-lab" data-no-transition="">Skip to content</a>
      <PageNebula />
      <Header subpage />
      <main>
        <div className="wrap">
          <article id="multiview-lab" className="subpage-article">
            <p className="subpage-crumb" data-clearing="">
              <a href="/" data-no-transition="">~/home</a> / research / multiview-iot
            </p>
            <h1 className="subpage-title" data-clearing="">MultiView IoT Lab</h1>
            <p className="subpage-lead" data-clearing="">
              Instead of feeding every network feature into one big classifier, we split IoT traffic into{' '}
              <strong>four semantic views</strong>, train a dedicated Random Forest on each view, and learn how to combine their predictions.
            </p>

            <section className="lab-grid" aria-label="Interactive view ablation">
              <div className="lab-panel" data-clearing="">
                <div className="lab-panel-head">
                  <h2>1. Toggle semantic views</h2>
                  <button type="button" className="lab-reset" onClick={resetAll}>
                    [ reset all 4 ]
                  </button>
                </div>
                <p className="lab-hint">
                  Turn individual views on or off to see how multi-view stacking behaves when complementary signals are present or missing.
                </p>
                <div className="lab-views" role="group" aria-label="Semantic feature views">
                  {FEATURE_VIEWS.map((view) => {
                    const checked = activeIds.includes(view.id);
                    return (
                      <button
                        key={view.id}
                        type="button"
                        className={`lab-view-btn${checked ? ' is-on' : ''}`}
                        aria-pressed={checked}
                        onClick={() => toggleView(view.id)}
                      >
                        <span className="lab-view-check" aria-hidden="true">
                          {checked ? '[x]' : '[ ]'}
                        </span>
                        <span className="lab-view-body">
                          <span className="lab-view-title">{view.title}</span>
                          <span className="lab-view-plain">{view.plain}</span>
                          <span className="lab-view-detail">{view.detail}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lab-panel" data-clearing="">
                <h2>2. Live stacking readout</h2>
                <div className="lab-readout" aria-live="polite">
                  <div className="lab-metric-row">
                    <span className="lab-metric-label">active ({result.count}/4)</span>
                    <code className="lab-metric-bar">{metricBar(result.f1Macro)}</code>
                    <strong className="lab-metric-val">
                      {result.count > 0 ? `${result.f1Macro.toFixed(2)}%` : '0.00%'} F1-Macro
                    </strong>
                  </div>
                  <div className="lab-metric-row is-baseline">
                    <span className="lab-metric-label">single RF baseline</span>
                    <code className="lab-metric-bar">{metricBar(PAPER_METRICS.baselineF1)}</code>
                    <span className="lab-metric-val">{PAPER_METRICS.baselineF1.toFixed(2)}% F1-Macro</span>
                  </div>
                  <p className="lab-delta">
                    {result.exact ? (
                      <>
                        <span className="lab-badge">verified paper result</span> +{PAPER_METRICS.deltaPP} pp F1-Macro over single-model baseline · {PAPER_METRICS.accuracy}% accuracy · wins {PAPER_METRICS.partitions}/{PAPER_METRICS.partitions} paired partitions.
                      </>
                    ) : result.count === 0 ? (
                      'Enable at least one semantic view to produce a prediction.'
                    ) : (
                      <>
                        <span className="lab-badge is-sim">illustrative subset</span> {result.deltaVsBaseline >= 0 ? '+' : ''}
                        {result.deltaVsBaseline.toFixed(2)} pp vs baseline ({result.count} of 4 views active — enable all 4 to inspect the exact reported benchmark).
                      </>
                    )}
                  </p>
                </div>

                <div className="lab-diagram-wrap">
                  <p className="lab-subhead">Live pipeline</p>
                  <AsciiFlow lines={diagram} />
                </div>

                <dl className="facts lab-facts">
                  <div>
                    <dt>dataset</dt>
                    <dd>{PAPER_METRICS.dataset}</dd>
                  </div>
                  <div>
                    <dt>validation</dt>
                    <dd>{PAPER_METRICS.partitions}/{PAPER_METRICS.partitions} paired partitions won</dd>
                  </div>
                  <div>
                    <dt>controls</dt>
                    <dd>{PAPER_METRICS.controls}</dd>
                  </div>
                </dl>
              </div>
            </section>

            <section className="subpage-prose" data-clearing="">
              <h2>Why this matters in 30 seconds</h2>
              <p>
                IoT attacks do not look alike: a volumetric flood spikes byte counts, a slow botnet shows up in packet timing, and a malformed handshake hides in TCP flags. When a single tree ensemble sees every column mixed together, dominant volume features drown out subtle timing and flag cues.
              </p>
              <p>
                Training one specialist Random Forest per semantic view forces each learner to extract clean signal from its own domain, and a learned meta-classifier weighs their probability outputs — improving macro-averaged F1 across rare and frequent attack classes alike.
              </p>
              <div className="subpage-actions">
                <a className="btn btn-primary" href="/notes#multiview-iot" data-no-transition="">
                  <span aria-hidden="true">&gt;</span>
                  <span>read the technical note</span>
                </a>
                <a className="btn" href="/#experience" data-no-transition="">
                  <span aria-hidden="true">&lt;</span>
                  <span>back to portfolio</span>
                </a>
              </div>
            </section>
          </article>
        </div>
      </main>
      <CommandPalette subpage />
    </>
  );
}

export function Head() {
  const title = 'MultiView IoT Lab · Mario Feng Wu';
  const desc = 'Interactive 4-view ablation explorer for MultiView Stacking IoT intrusion detection on CIC IoT-DIAD 2024.';
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content="https://mariofengw.github.io/og-image.png" />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}
