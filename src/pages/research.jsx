import React, { useState } from 'react';
import Header from '../components/Header';
import PageNebula from '../components/PageNebula';
import CommandPalette from '../components/CommandPalette';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { streams } from '../lib/stages';
import {
  ARENA_AGENTS,
  ARENA_MATRICES,
  asciiMeter,
  HANDOVER_RESULTS,
  PP_GPUS,
  PP_HORIZONS,
  ppDecision,
  RESEARCH_STATUS,
} from '../lib/researchData';

const RESEARCH_FOCUS = {
  key: 'research-notebook',
  shape: streams,
  monet: 'currents',
  label: '[ research ] verifiable results & interactive studies',
};

function StatusTag({ kind }) {
  const s = RESEARCH_STATUS[kind] || RESEARCH_STATUS.settled;
  return (
    <span className={`res-status is-${kind}`}>
      <span aria-hidden="true">{s.glyph}</span> {s.label}
    </span>
  );
}

export default function ResearchPage() {
  useNebulaFocus('research-top', RESEARCH_FOCUS);

  // Study 1: Copy or Keep? interactive GPU + horizon + memory cap explorer.
  const [gpuId, setGpuId] = useState('rtx4090');
  const [horizon, setHorizon] = useState(64);
  const [tightBudget, setTightBudget] = useState(false);
  const pp = ppDecision(gpuId, horizon, tightBudget);

  // Study 2: Who Leads? interactive handover & arena matrix explorer.
  const [handoverMode, setHandoverMode] = useState('varied');
  const [obstacles, setObstacles] = useState(1);
  const handover = HANDOVER_RESULTS[handoverMode];
  const matrix = ARENA_MATRICES[obstacles];

  return (
    <>
      <a className="skip-link" href="#research-top" data-no-transition="">Skip to content</a>
      <PageNebula />
      <Header subpage />
      <main>
        <div className="wrap">
          <div id="research-top" className="res-page">
            <header className="res-hero" data-clearing="">
              <p className="res-crumb">
                <a href="/" data-no-transition="">~/mario-feng-wu</a> / research
              </p>
              <h1 className="res-title">Research Notebook</h1>
              <p className="res-lead">
                A compact archive of my empirical work in <strong>GPU inference systems</strong>,{' '}
                <strong>multi-agent robotics</strong>, <strong>IoT intrusion detection</strong> and{' '}
                <strong>clinical machine learning</strong> — with exact numbers, honest status markers and interactive readouts.
              </p>
              <nav className="res-jump" aria-label="Research studies">
                <a href="#copy-or-keep">01 copy or keep?</a>
                <a href="#who-leads">02 who leads?</a>
                <a href="#multiview-iot">03 multiview iot</a>
                <a href="#clinical-cv">04 aiim &amp; tomato cv</a>
                <a href="#for-agents">for agents</a>
              </nav>
            </header>

            {/* ---------------------------------------- 01: Copy or Keep? */}
            <section id="copy-or-keep" className="res-study" aria-labelledby="h-pp">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="paper" /> · NTU Parallel Programming MiniConf 2026 (Paper 35)
                </p>
                <h2 id="h-pp">Copy or Keep? KV-Cache Compaction</h2>
                <p>
                  After evicting tokens from an LLM KV cache, should the runtime <strong>copy</strong> surviving tokens into dense 16-token pages (<em>Compact</em>), leave them behind an attention mask (<em>Masked</em>), or read them via a token-level page table with no copy (<em>Keep-Indexed</em>)?
                </p>
                <p>
                  Evaluated on <code>Qwen/Qwen3-8B</code> geometry (FlashInfer FA2, bfloat16) across RTX 3090, RTX 4090 and RTX 5070 Ti GPUs, plus 2× RTX 3090 NVLink strong-scaling runs and a 0.47 ms host cost controller.
                </p>
                <div className="res-links">
                  <a className="btn" href="https://github.com/squarejellyfish/pp-final" target="_blank" rel="noopener noreferrer">
                    <span>view paper &amp; code</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              <div className="res-panel" data-clearing="">
                <p className="res-panel-hint">Interactive regime explorer · select GPU, decode horizon &amp; memory cap</p>
                <div className="res-controls" role="group" aria-label="GPU selector">
                  {PP_GPUS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className={`res-pill${gpuId === g.id ? ' is-on' : ''}`}
                      aria-pressed={gpuId === g.id}
                      onClick={() => setGpuId(g.id)}
                    >
                      {g.label.split(' (')[0]}
                    </button>
                  ))}
                </div>
                <div className="res-controls" role="group" aria-label="Decode horizon">
                  {PP_HORIZONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className={`res-pill${horizon === h.id ? ' is-on' : ''}`}
                      aria-pressed={horizon === h.id}
                      onClick={() => setHorizon(h.id)}
                    >
                      {h.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`res-pill is-toggle${tightBudget ? ' is-on' : ''}`}
                    aria-pressed={tightBudget}
                    onClick={() => setTightBudget((v) => !v)}
                  >
                    {tightBudget ? '[x] tight memory cap' : '[ ] tight memory cap'}
                  </button>
                </div>

                <div className="res-readout" aria-live="polite">
                  <p className="res-verdict">
                    <span className="res-verdict-key">controller pick:</span> {pp.winner}
                  </p>
                  <p className="res-headline">{pp.headline}</p>
                  <ul className="res-bars">
                    {pp.bars.map((b) => (
                      <li key={b.name}>
                        <span className="res-bar-name">{b.name}</span>
                        <code className="res-bar-glyph">{asciiMeter(b.score)}</code>
                        <span className="res-bar-note">{b.note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="res-detail">{pp.detail}</p>
                  <p className="res-footnote">{pp.gpu.e2eNote}</p>
                </div>
              </div>
            </section>

            {/* ---------------------------------------- 02: Who Leads? */}
            <section id="who-leads" className="res-study" aria-labelledby="h-rpl">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · NTU CSIE — Robot Perception &amp; Learning (Fall 2026)
                </p>
                <h2 id="h-rpl">Who Leads? Zero-Shot Coordination</h2>
                <p>
                  How should a robot be trained so it can coordinate with a partner it has never met, without explicit messages? We studied two-robot 1.8 m bar carrying in MuJoCo (107,520 arena trips) and bimanual <code>StateACT</code> imitation-learning handover against stubborn partners.
                </p>
                <p>
                  <strong>Key takeaway:</strong> understand the task itself, not just one partner. A self-play robot succeeds in 89% of trips with its own copy but collapses to 21% with strangers; training across varied partner timings lifts my handover policy from <strong>7% → 95%</strong> (waiting) and <strong>31% → 91%</strong> (approaching) across 900 trials per condition.
                </p>
                <div className="res-links">
                  <a className="btn" href="https://github.com/MarioFengW/who-leads" target="_blank" rel="noopener noreferrer">
                    <span>view arena &amp; poster</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              <div className="res-panel" data-clearing="">
                <p className="res-panel-hint">My bimanual handover experiment (900 trials/cell) · toggle training regime</p>
                <div className="res-controls" role="group" aria-label="Handover training regime">
                  <button
                    type="button"
                    className={`res-pill${handoverMode === 'single' ? ' is-on' : ''}`}
                    aria-pressed={handoverMode === 'single'}
                    onClick={() => setHandoverMode('single')}
                  >
                    one kind of giver
                  </button>
                  <button
                    type="button"
                    className={`res-pill${handoverMode === 'varied' ? ' is-on' : ''}`}
                    aria-pressed={handoverMode === 'varied'}
                    onClick={() => setHandoverMode('varied')}
                  >
                    varied givers
                  </button>
                </div>

                <div className="res-readout" aria-live="polite">
                  <ul className="res-bars">
                    <li>
                      <span className="res-bar-name">giver waits</span>
                      <code className="res-bar-glyph">{asciiMeter(handover.waiting / 100)}</code>
                      <strong className="res-bar-note">{handover.waiting}%</strong>
                    </li>
                    <li>
                      <span className="res-bar-name">giver approaches</span>
                      <code className="res-bar-glyph">{asciiMeter(handover.approaching / 100)}</code>
                      <strong className="res-bar-note">{handover.approaching}%</strong>
                    </li>
                  </ul>
                  <p className="res-detail">{handover.takeaway}</p>
                </div>

                <p className="res-panel-hint res-mt">All-against-all carrying arena (%, mean ± s.d.) · select obstacle count</p>
                <div className="res-controls" role="group" aria-label="Arena obstacle count">
                  {[1, 4, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`res-pill${obstacles === n ? ' is-on' : ''}`}
                      aria-pressed={obstacles === n}
                      onClick={() => setObstacles(n)}
                    >
                      {n} {n === 1 ? 'obstacle' : 'obstacles'}
                    </button>
                  ))}
                </div>
                <div className="res-table-wrap">
                  <table className="res-table" aria-label={`Arena success rates with ${obstacles} obstacles`}>
                    <thead>
                      <tr>
                        <th scope="col">Row \ Col</th>
                        {ARENA_AGENTS.map((a) => <th key={a.id} scope="col">{a.id}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {ARENA_AGENTS.map((rowAgent, r) => (
                        <tr key={rowAgent.id}>
                          <th scope="row">{rowAgent.label}</th>
                          {matrix[r].map((val, c) => (
                            <td key={`${r}-${c}`} className={(r === 0 && c === 1) || (r === 1 && c === 0) ? 'is-bold' : ''}>
                              {val}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ---------------------------------------- 03: MultiView IoT */}
            <section id="multiview-iot" className="res-study" aria-labelledby="h-mv">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="manuscript" /> · Tecnológico de Monterrey — Next-Gen Scientist
                </p>
                <h2 id="h-mv">MultiView Stacking for IoT Intrusion Detection</h2>
                <p>
                  Instead of feeding every flow feature of <code>CIC IoT-DIAD 2024</code> (27.8M+ flows) into one monolithic classifier, we split the feature space into <strong>four semantic views</strong>, train a dedicated Random Forest per view, and combine them with a Random Forest meta-learner under 3-fold CV with undersampling and SMOTE strictly inside the folds.
                </p>
                <p>
                  Verified with ablations and LightGBM/stacking controls; preparing a manuscript for journal submission.
                </p>
                <div className="res-links">
                  <a className="btn" href="https://nextgenscientist.mx/" target="_blank" rel="noopener noreferrer">
                    <span>nextgenscientist.mx</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              <div className="res-panel" data-clearing="">
                <p className="res-panel-hint">Verified benchmark · 20/20 paired partitions won</p>
                <div className="res-readout">
                  <ul className="res-bars">
                    <li>
                      <span className="res-bar-name">MultiView 4-RF</span>
                      <code className="res-bar-glyph">{asciiMeter((82.56 - 70) / 22)}</code>
                      <strong className="res-bar-note">82.56% F1-Macro</strong>
                    </li>
                    <li>
                      <span className="res-bar-name">Single-RF base</span>
                      <code className="res-bar-glyph">{asciiMeter((80.79 - 70) / 22)}</code>
                      <span className="res-bar-note">80.79% F1-Macro</span>
                    </li>
                    <li>
                      <span className="res-bar-name">Overall accuracy</span>
                      <code className="res-bar-glyph">{asciiMeter((90.18 - 70) / 22)}</code>
                      <strong className="res-bar-note">90.18%</strong>
                    </li>
                  </ul>
                  <p className="res-detail">
                    <strong>+1.77 pp F1-Macro</strong> over the single-model baseline across all 20 paired train/test splits (no partition lost).
                  </p>
                </div>
              </div>
            </section>

            {/* ---------------------------------------- 04 & 05: AIIM & Tomato CV */}
            <section id="clinical-cv" className="res-two-up" aria-label="Additional research studies">
              <article className="res-card" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="nda" /> · NTU CSIE — AI &amp; Intelligent Medicine (Fall 2026)
                </p>
                <h2>NAFLD First-Detection Risk Modeling</h2>
                <p>
                  Longitudinal clinical ML pipeline predicting first NAFLD detection at a patient&apos;s next health checkup under strict NDA/IRB rules. Engineered leakage-guarded patient-disjoint (70/15/15) and strict temporal splits, strictly prior air-pollution lag features (<code>k = 1..5</code>), paired bootstrap AUROC/AUPRC/Brier calibration, and automated pre-commit &amp; CI privacy guards blocking raw data or small-cell tables (<code>n &lt; 10</code>).
                </p>
              </article>

              <article className="res-card" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · Tecnológico de Monterrey (Sep – Nov 2024)
                </p>
                <h2>Real-Time Tomato Defect Detection</h2>
                <p>
                  Computer-vision quality-control study led by Dr. Saul Cuen Rochin using <strong>Mask R-CNN</strong>. Annotated and augmented <strong>250+</strong> fresh tomato images for generalization, reaching a <strong>90%</strong> real-time defect detection rate during grading tests.
                </p>
              </article>
            </section>

            {/* ---------------------------------------- For agents */}
            <footer id="for-agents" className="res-agents" data-clearing="">
              <div className="res-agents-head">
                <h2>For agents &amp; readers</h2>
                <p>Machine-readable editions of this portfolio and research archive, zero scraping required.</p>
              </div>
              <div className="res-agents-links">
                <a href="/llms.txt" target="_blank" rel="noopener noreferrer">&gt; llms.txt ↗</a>
                <a href="/data.json" target="_blank" rel="noopener noreferrer">&gt; data.json ↗</a>
                <a href="/Mario_Feng_Wu_Resume.pdf" target="_blank" rel="noopener noreferrer">&gt; resume.pdf ↗</a>
                <a href="/" data-no-transition="">&lt; back to portfolio</a>
              </div>
            </footer>
          </div>
        </div>
      </main>
      <CommandPalette subpage />
    </>
  );
}

export function Head() {
  const title = 'Research Notebook · Mario Feng Wu';
  const desc = 'Interactive research archive covering GPU KV-cache compaction, zero-shot multi-robot coordination, MultiView IoT intrusion detection and clinical ML.';
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={desc} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="canonical" href="https://mariofengw.github.io/research/" />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content="https://mariofengw.github.io/og-image.png" />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}
