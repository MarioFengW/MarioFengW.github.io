import React, { useState } from 'react';
import Header from '../components/Header';
import PageNebula from '../components/PageNebula';
import CommandPalette from '../components/CommandPalette';
import { AttentionLab, BpttLab, DiffusionLab, GmmEmLab, RidgeLab } from '../components/MlLabs';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { streams } from '../lib/stages';
import { ML_SYLLABUS } from '../lib/mlLabs';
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
  key: 'ml-notebook',
  shape: streams,
  monet: 'nympheas',
  label: '[ ml notebook ] interactive EE5184 studies & empirical research',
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

  // Applied research interactive readouts (PP + RPL)
  const [gpuId, setGpuId] = useState('rtx4090');
  const [horizon, setHorizon] = useState(64);
  const [tightBudget, setTightBudget] = useState(false);
  const pp = ppDecision(gpuId, horizon, tightBudget);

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
              <h1 className="res-title">ML &amp; Research Notebook</h1>
              <p className="res-lead">
                An interactive notebook built from my <strong>NTU EE5184 Machine Learning</strong> study vault (Weeks 2–14: classical shrinkage, EM, BPTT, self-attention and diffusion) paired with my empirical research in <strong>GPU systems</strong>, <strong>robotics</strong> and <strong>IoT security</strong>.
              </p>
              <nav className="res-jump" aria-label="Notebook sections">
                <a href="#ridge">01 bias–variance</a>
                <a href="#gmm-em">02 gmm · em</a>
                <a href="#bptt">03 bptt (w³⁰)</a>
                <a href="#attention">04 self-attention</a>
                <a href="#diffusion">05 diffusion</a>
                <a href="#applied-research">applied research</a>
                <a href="#for-agents">for agents</a>
              </nav>
            </header>

            {/* ================= PART I: INTERACTIVE ML NOTEBOOK (EE5184) */}
            <section id="ridge" className="res-study" aria-labelledby="h-ridge">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · EE5184 Weeks 2–3 · Statistical Learning
                </p>
                <h2 id="h-ridge">Bias–Variance &amp; Ridge Shrinkage</h2>
                <p>
                  Expected prediction error decomposes cleanly into <code>MSE = Bias² + Variance + σ²</code>. On centered inputs, Ridge regression solves <code>(XᵀX + λI)w = Xᵀy</code>, shrinking each principal direction by <code>dⱼ² / (dⱼ² + λ)</code>.
                </p>
                <p>
                  Switch to <strong>degree 9</strong> and drag <code>λ</code> from <code>10⁻⁴</code> toward <code>1.0</code>: a tiny amount of controlled bias collapses variance and cuts test MSE dramatically.
                </p>
              </div>
              <RidgeLab />
            </section>

            <section id="gmm-em" className="res-study" aria-labelledby="h-gmm">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · EE5184 Week 6 · Latent-Variable Models
                </p>
                <h2 id="h-gmm">EM for a Gaussian Mixture Model</h2>
                <p>
                  When cluster assignments are latent, direct maximum likelihood is coupled across components. <strong>Expectation–Maximization</strong> alternates two exact steps: the <strong>E-step</strong> computes soft responsibilities <code>γᵢₖ = P(zᵢ = k | xᵢ)</code>, and the <strong>M-step</strong> updates <code>(μₖ, Σₖ, πₖ)</code> as responsibility-weighted moments.
                </p>
                <p>
                  Click <code>&gt; step E → M</code> to watch the covariance ellipses snap onto the three clusters while the log-likelihood <code>ℓ(θ)</code> climbs monotonically without ever decreasing.
                </p>
              </div>
              <GmmEmLab />
            </section>

            <section id="bptt" className="res-study" aria-labelledby="h-bptt">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · EE5184 Week 12 · Sequences &amp; Stability
                </p>
                <h2 id="h-bptt">Vanishing &amp; Exploding Gradients (W³⁰)</h2>
                <p>
                  Backpropagating through <code>T</code> recurrent steps multiplies the Jacobian repeatedly, scaling sensitivity roughly as <code>‖W‖ᵀ</code>. Even a slight tilt below <code>ρ = 1</code> vanishes exponentially by <code>T = 30</code>; slightly above <code>1</code> explodes.
                </p>
                <p>
                  Compare vanilla RNN sensitivity against <strong>gradient clipping</strong> (bounding explosion at <code>τ = 2.0</code>) and the <strong>LSTM additive cell highway</strong>, which preserves long-range signal across 30 steps.
                </p>
              </div>
              <BpttLab />
            </section>

            <section id="attention" className="res-study" aria-labelledby="h-attn">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · EE5184 Week 13 · Transformers
                </p>
                <h2 id="h-attn">Scaled Dot-Product Self-Attention</h2>
                <p>
                  Attention computes <code>A = softmax(QKᵀ / √dₖ + M)</code>. Without the <code>1 / √dₖ</code> factor, dot-product variance grows with embedding dimension <code>dₖ</code>, saturating softmax into near one-hot spikes with tiny gradients.
                </p>
                <p>
                  Uncheck <code>÷ √dₖ</code> at <code>dₖ = 64</code> to watch Shannon entropy collapse, and toggle <strong>BERT bidirectional</strong> vs <strong>GPT causal mask</strong> (blocking future keys <code>j &gt; i</code>).
                </p>
              </div>
              <AttentionLab />
            </section>

            <section id="diffusion" className="res-study" aria-labelledby="h-diff">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · EE5184 Week 14 · Generative Models
                </p>
                <h2 id="h-diff">Forward Diffusion Kernel q(zₜ | x₀)</h2>
                <p>
                  A diffusion model defines a closed-form forward noising kernel <code>zₜ = √ᾱₜ·x₀ + √(1 − ᾱₜ)·ε</code>, letting training sample any timestep <code>t</code> directly and optimize the ELBO via noise prediction <code>‖ε − ε_θ(zₜ, t)‖²</code>.
                </p>
                <p>
                  Drag <code>t</code> from <code>0</code> to <code>1000</code> and compare the <strong>cosine</strong> vs <strong>linear βₜ</strong> schedules: notice how the linear schedule destroys signal much earlier around <code>t = 500</code>.
                </p>
              </div>
              <DiffusionLab />
            </section>

            {/* Compact EE5184 Syllabus Map */}
            <section className="res-syllabus" data-clearing="" aria-label="EE5184 Syllabus index">
              <h2 className="res-subhead">NTU EE5184 · Course Map (Weeks 2–14)</h2>
              <ol className="res-syllabus-list">
                {ML_SYLLABUS.map((row) => (
                  <li key={row.weeks}>
                    <span className="res-syl-w">{row.weeks}</span>
                    <span className="res-syl-t">{row.topic}</span>
                    <StatusTag kind={row.status} />
                  </li>
                ))}
              </ol>
            </section>

            {/* ================= PART II: APPLIED RESEARCH ARCHIVE */}
            <div id="applied-research" className="res-divider" data-clearing="">
              <p className="res-kicker">Part II · Empirical &amp; Systems Research</p>
              <h2>Applied Research Archive</h2>
            </div>

            <section id="copy-or-keep" className="res-study" aria-labelledby="h-pp">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="paper" /> · NTU Parallel Programming MiniConf 2026 (Paper 35)
                </p>
                <h2 id="h-pp">Copy or Keep? KV-Cache Compaction</h2>
                <p>
                  Evaluated <strong>Compact</strong> (dense 16-token pages), <strong>Masked</strong> (in-place) and <strong>Keep-Indexed</strong> (page size 1) on <code>Qwen/Qwen3-8B</code> (FlashInfer FA2, bfloat16) across RTX 3090, 4090 and 5070 Ti GPUs, with a 0.47 ms host cost controller.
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
                    <button key={g.id} type="button" className={`res-pill${gpuId === g.id ? ' is-on' : ''}`} aria-pressed={gpuId === g.id} onClick={() => setGpuId(g.id)}>
                      {g.label.split(' (')[0]}
                    </button>
                  ))}
                </div>
                <div className="res-controls" role="group" aria-label="Decode horizon">
                  {PP_HORIZONS.map((h) => (
                    <button key={h.id} type="button" className={`res-pill${horizon === h.id ? ' is-on' : ''}`} aria-pressed={horizon === h.id} onClick={() => setHorizon(h.id)}>
                      {h.label}
                    </button>
                  ))}
                  <button type="button" className={`res-pill is-toggle${tightBudget ? ' is-on' : ''}`} aria-pressed={tightBudget} onClick={() => setTightBudget((v) => !v)}>
                    {tightBudget ? '[x] tight memory cap' : '[ ] tight memory cap'}
                  </button>
                </div>
                <div className="res-readout" aria-live="polite">
                  <p className="res-verdict"><span className="res-verdict-key">controller pick:</span> {pp.winner}</p>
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

            <section id="who-leads" className="res-study" aria-labelledby="h-rpl">
              <div className="res-prose" data-clearing="">
                <p className="res-kicker">
                  <StatusTag kind="settled" /> · NTU CSIE — Robot Perception &amp; Learning (Fall 2026)
                </p>
                <h2 id="h-rpl">Who Leads? Zero-Shot Coordination</h2>
                <p>
                  Two-robot 1.8 m bar carrying in MuJoCo (107,520 arena trips) plus my bimanual <code>StateACT</code> imitation-learning handover study: training with varied givers lifts success from <strong>7% → 95%</strong> (waiting) and <strong>31% → 91%</strong> (approaching) across 900 trials per cell.
                </p>
                <div className="res-links">
                  <a className="btn" href="https://github.com/MarioFengW/who-leads" target="_blank" rel="noopener noreferrer">
                    <span>view arena &amp; poster</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              <div className="res-panel" data-clearing="">
                <p className="res-panel-hint">Bimanual handover (900 trials/cell) · toggle training regime</p>
                <div className="res-controls" role="group" aria-label="Handover training regime">
                  <button type="button" className={`res-pill${handoverMode === 'single' ? ' is-on' : ''}`} aria-pressed={handoverMode === 'single'} onClick={() => setHandoverMode('single')}>
                    one kind of giver
                  </button>
                  <button type="button" className={`res-pill${handoverMode === 'varied' ? ' is-on' : ''}`} aria-pressed={handoverMode === 'varied'} onClick={() => setHandoverMode('varied')}>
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
                <p className="res-panel-hint res-mt">All-against-all carrying arena (%, mean ± s.d.)</p>
                <div className="res-controls" role="group" aria-label="Arena obstacle count">
                  {[1, 4, 8].map((n) => (
                    <button key={n} type="button" className={`res-pill${obstacles === n ? ' is-on' : ''}`} aria-pressed={obstacles === n} onClick={() => setObstacles(n)}>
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
                            <td key={`${r}-${c}`} className={(r === 0 && c === 1) || (r === 1 && c === 0) ? 'is-bold' : ''}>{val}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section id="more-research" className="res-three-up" aria-label="Additional research studies">
              <article className="res-card" data-clearing="">
                <p className="res-kicker"><StatusTag kind="manuscript" /> · ITESM Next-Gen Scientist</p>
                <h3>MultiView IoT Intrusion</h3>
                <p>
                  Four semantic Random Forests + learned meta-learner on <code>CIC IoT-DIAD 2024</code> (27.8M+ flows). Beats baseline in <strong>20/20</strong> partitions: <strong>82.56%</strong> vs 80.79% F1-Macro, <strong>90.18%</strong> accuracy.
                </p>
              </article>
              <article className="res-card" data-clearing="">
                <p className="res-kicker"><StatusTag kind="nda" /> · NTU AIIM (Fall 2026)</p>
                <h3>NAFLD Risk Modeling</h3>
                <p>
                  Leakage-guarded longitudinal clinical ML pipeline (patient-disjoint &amp; temporal splits, prior air-pollution lags <code>k=1..5</code>, paired bootstrap calibration &amp; privacy CI).
                </p>
              </article>
              <article className="res-card" data-clearing="">
                <p className="res-kicker"><StatusTag kind="settled" /> · ITESM (2024)</p>
                <h3>Tomato Defect Detection</h3>
                <p>
                  Real-time quality control with <strong>Mask R-CNN</strong> led by Dr. Saul Cuen Rochin: <strong>90%</strong> detection rate across <strong>250+</strong> annotated &amp; augmented images.
                </p>
              </article>
            </section>

            <footer id="for-agents" className="res-agents" data-clearing="">
              <div className="res-agents-head">
                <h2>For agents &amp; readers</h2>
                <p>Machine-readable editions of this portfolio and ML notebook, zero scraping required.</p>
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
  const title = 'ML & Research Notebook · Mario Feng Wu';
  const desc = 'Interactive NTU EE5184 Machine Learning labs (Ridge, EM-GMM, BPTT, Self-Attention, Diffusion) paired with empirical GPU, robotics and IoT ML research.';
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
