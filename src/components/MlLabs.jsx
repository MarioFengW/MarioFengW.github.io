import React, { useMemo, useState } from 'react';
import {
  ATTN_TOKENS,
  attentionLab,
  bpttLab,
  diffusionLab,
  fitRidgeLab,
  initGmmLab,
  stepGmmLab,
} from '../lib/mlLabs';

const COMP_COLORS = ['var(--accent)', 'var(--signal)', 'var(--ok)'];

function polylinePoints(pts, mapX, mapY) {
  return pts.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
}

// ------------------------------------------------ 01. Bias-Variance & Ridge
export function RidgeLab() {
  const [degree, setDegree] = useState(9);
  const [lambdaLog, setLambdaLog] = useState(-1.4); // 10^-4 .. 10^1
  const [noise, setNoise] = useState(0.24);
  const lambda = +(10 ** lambdaLog).toFixed(4);
  const data = useMemo(() => fitRidgeLab({ degree, lambda, noise }), [degree, lambda, noise]);

  const mapX = (x) => 22 + ((x + 1) / 2) * 316;
  const mapY = (y) => 100 - (y / 1.5) * 78;

  return (
    <div className="res-panel" data-clearing="">
      <p className="res-panel-hint">Interactive Ridge fit · adjust polynomial degree, λ shrinkage &amp; noise σ</p>
      <div className="res-controls" role="group" aria-label="Polynomial degree">
        {[1, 3, 9].map((d) => (
          <button
            key={d}
            type="button"
            className={`res-pill${degree === d ? ' is-on' : ''}`}
            aria-pressed={degree === d}
            onClick={() => setDegree(d)}
          >
            degree {d}
          </button>
        ))}
      </div>
      <div className="ml-sliders">
        <label className="ml-slider">
          <span>λ shrinkage: <strong>{lambda < 0.01 ? lambda.toExponential(1) : lambda.toFixed(2)}</strong></span>
          <input
            type="range"
            min={-4}
            max={1}
            step={0.1}
            value={lambdaLog}
            onChange={(e) => setLambdaLog(Number(e.target.value))}
          />
        </label>
        <label className="ml-slider">
          <span>noise σ: <strong>{noise.toFixed(2)}</strong></span>
          <input
            type="range"
            min={0.05}
            max={0.5}
            step={0.03}
            value={noise}
            onChange={(e) => setNoise(Number(e.target.value))}
          />
        </label>
      </div>

      <svg className="ml-svg" viewBox="0 0 360 195" role="img" aria-label="Ridge regression fit against noisy samples and true sine curve">
        <line x1="22" y1="100" x2="338" y2="100" className="ml-axis" />
        <line x1="180" y1="16" x2="180" y2="182" className="ml-axis" />
        <polyline points={polylinePoints(data.truth, mapX, mapY)} className="ml-truth" />
        <polyline points={polylinePoints(data.curve, mapX, mapY)} className="ml-fit" />
        {data.points.map((p, i) => (
          <circle key={i} cx={mapX(p.x)} cy={mapY(p.y)} r="2.7" className="ml-dot" />
        ))}
      </svg>

      <div className="ml-stats" aria-live="polite">
        <span>bias² <strong>{data.bias2.toFixed(3)}</strong></span>
        <span>var <strong>{data.variance.toFixed(3)}</strong></span>
        <span>σ² <strong>{data.irreducible.toFixed(3)}</strong></span>
        <span>MSE <strong>{data.mse.toFixed(3)}</strong></span>
        <span>‖w‖₂ <strong>{data.weightNorm.toFixed(2)}</strong></span>
      </div>
    </div>
  );
}

// ------------------------------------------------ 02. EM for a 2D GMM
export function GmmEmLab() {
  const [state, setState] = useState(() => initGmmLab());

  const stepOnce = () => setState((s) => stepGmmLab(s));
  const converge = () =>
    setState((s) => {
      let next = s;
      for (let i = 0; i < 8; i++) next = stepGmmLab(next);
      return next;
    });
  const reset = () => setState(initGmmLab());

  const mapX = (x) => 180 + x * 150;
  const mapY = (y) => 104 - y * 86;

  // Sparkline for log-likelihood history in bottom-right corner
  const hist = state.history;
  const minLL = Math.min(...hist);
  const maxLL = Math.max(...hist, minLL + 1);
  const spark = hist
    .map((v, i) => {
      const sx = 250 + (hist.length > 1 ? (i / (hist.length - 1)) * 96 : 0);
      const sy = 186 - ((v - minLL) / (maxLL - minLL)) * 28;
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="res-panel" data-clearing="">
      <p className="res-panel-hint">Interactive EM algorithm · step E → M and watch ellipses &amp; log-likelihood ℓ(θ)</p>
      <div className="res-controls" role="group" aria-label="EM iteration controls">
        <button type="button" className="res-pill is-on" onClick={stepOnce}>&gt; step E → M</button>
        <button type="button" className="res-pill" onClick={converge}>run ×8</button>
        <button type="button" className="res-pill" onClick={reset}>reset</button>
      </div>

      <svg className="ml-svg" viewBox="0 0 360 205" role="img" aria-label="2D Gaussian Mixture Model fitted via Expectation-Maximization">
        <line x1="20" y1="104" x2="340" y2="104" className="ml-axis" />
        <line x1="180" y1="14" x2="180" y2="192" className="ml-axis" />
        {state.components.map((c, k) => {
          const cx = mapX(c.mx);
          const cy = mapY(c.my);
          const rx = Math.sqrt(c.vx) * 150;
          const ry = Math.sqrt(c.vy) * 86;
          return (
            <g key={k}>
              <ellipse cx={cx} cy={cy} rx={rx * 1.8} ry={ry * 1.8} fill="none" stroke={COMP_COLORS[k]} strokeOpacity="0.32" strokeDasharray="3 3" />
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={COMP_COLORS[k]} fillOpacity="0.08" stroke={COMP_COLORS[k]} strokeWidth="1.2" />
              <line x1={cx - 4} y1={cy} x2={cx + 4} y2={cy} stroke={COMP_COLORS[k]} strokeWidth="1.4" />
              <line x1={cx} y1={cy - 4} x2={cx} y2={cy + 4} stroke={COMP_COLORS[k]} strokeWidth="1.4" />
            </g>
          );
        })}
        {state.points.map((pt, i) => {
          const r = state.resp[i];
          const best = r[0] >= r[1] && r[0] >= r[2] ? 0 : r[1] >= r[2] ? 1 : 2;
          return (
            <circle key={i} cx={mapX(pt.x)} cy={mapY(pt.y)} r="2.6" fill={COMP_COLORS[best]} fillOpacity="0.88" />
          );
        })}
        {hist.length > 1 && (
          <g>
            <rect x="244" y="152" width="108" height="40" className="ml-inset" />
            <polyline points={spark} fill="none" stroke="var(--signal)" strokeWidth="1.3" />
            <text x="248" y="162" className="ml-svg-label">ℓ(θ)</text>
          </g>
        )}
      </svg>

      <div className="ml-stats" aria-live="polite">
        <span>iter <strong>{state.iter}</strong></span>
        <span>log-likelihood <strong>{state.logLikelihood.toFixed(2)}</strong></span>
        <span>π <strong>{state.components.map((c) => c.pi.toFixed(2)).join(' / ')}</strong></span>
      </div>
    </div>
  );
}

// ------------------------------------------------ 03. BPTT Gradients (W^30)
export function BpttLab() {
  const [rho, setRho] = useState(0.84);
  const [steps, setSteps] = useState(30);
  const [clipping, setClipping] = useState(false);
  const [showLstm, setShowLstm] = useState(true);
  const data = useMemo(() => bpttLab({ rho, steps, clipTau: 2.0, clipping }), [rho, steps, clipping]);

  const mapX = (t) => 30 + (t / Math.max(1, steps)) * 310;
  // Log10 scale from 10^-4 to 10^4
  const mapY = (v) => {
    const lv = Math.max(-4, Math.min(4, Math.log10(Math.max(1e-5, v))));
    return 98 - (lv / 4) * 76;
  };
  const rnnPts = data.rnn.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.value).toFixed(1)}`).join(' ');
  const lstmPts = data.lstm.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.value).toFixed(1)}`).join(' ');
  const fmt = (v) => (v < 0.001 || v > 999 ? v.toExponential(1) : v.toFixed(2));

  return (
    <div className="res-panel" data-clearing="">
      <p className="res-panel-hint">Interactive Wᵀ gradient norm (log₁₀ scale) · drag spectral radius ρ across 1.0</p>
      <div className="ml-sliders">
        <label className="ml-slider">
          <span>spectral radius ρ = ‖W‖: <strong>{rho.toFixed(2)}</strong></span>
          <input type="range" min={0.6} max={1.3} step={0.02} value={rho} onChange={(e) => setRho(Number(e.target.value))} />
        </label>
        <label className="ml-slider">
          <span>horizon T: <strong>{steps} steps</strong></span>
          <input type="range" min={8} max={30} step={1} value={steps} onChange={(e) => setSteps(Number(e.target.value))} />
        </label>
      </div>
      <div className="res-controls" role="group" aria-label="BPTT mitigations">
        <button type="button" className={`res-pill is-toggle${clipping ? ' is-on' : ''}`} aria-pressed={clipping} onClick={() => setClipping((v) => !v)}>
          {clipping ? '[x] gradient clip (τ = 2.0)' : '[ ] gradient clip (τ = 2.0)'}
        </button>
        <button type="button" className={`res-pill${showLstm ? ' is-on' : ''}`} aria-pressed={showLstm} onClick={() => setShowLstm((v) => !v)}>
          {showLstm ? '[x] LSTM cell highway' : '[ ] LSTM cell highway'}
        </button>
      </div>

      <svg className="ml-svg" viewBox="0 0 360 192" role="img" aria-label="Log-scale gradient norm over T backpropagation steps">
        <line x1="30" y1={mapY(1)} x2="340" y2={mapY(1)} className="ml-axis" />
        <text x="6" y={mapY(1000) + 3} className="ml-svg-label">10³</text>
        <text x="12" y={mapY(1) + 3} className="ml-svg-label">1</text>
        <text x="4" y={mapY(0.001) + 3} className="ml-svg-label">10⁻³</text>
        {clipping && <line x1="30" y1={mapY(2)} x2="340" y2={mapY(2)} stroke="var(--ok)" strokeDasharray="3 3" strokeOpacity="0.65" />}
        {showLstm && <polyline points={lstmPts} fill="none" stroke="var(--ok)" strokeWidth="1.5" strokeDasharray="4 3" />}
        <polyline points={rnnPts} className="ml-fit" />
      </svg>

      <div className="ml-stats" aria-live="polite">
        <span>regime <strong>{data.regime}</strong></span>
        <span>RNN ‖∂hₜ/∂h₀‖ <strong>{fmt(data.finalRnn)}</strong></span>
        {showLstm && <span>LSTM cell <strong>{fmt(data.finalLstm)}</strong></span>}
      </div>
    </div>
  );
}

// ------------------------------------------------ 04. Scaled Self-Attention
export function AttentionLab() {
  const [dk, setDk] = useState(16);
  const [scaled, setScaled] = useState(true);
  const [causal, setCausal] = useState(false);
  const [selected, setSelected] = useState(2); // "sways"
  const data = useMemo(() => attentionLab({ dk, scaled, causal }), [dk, scaled, causal]);
  const n = ATTN_TOKENS.length;
  const row = data.weights[selected];

  const tokX = (i) => 34 + (i / (n - 1)) * 292;

  return (
    <div className="res-panel" data-clearing="">
      <p className="res-panel-hint">Click any query token · compare BERT bidirectional vs GPT causal mask &amp; √dₖ scaling</p>
      <div className="res-controls" role="group" aria-label="Attention dimension and mask">
        {[4, 16, 64].map((d) => (
          <button key={d} type="button" className={`res-pill${dk === d ? ' is-on' : ''}`} aria-pressed={dk === d} onClick={() => setDk(d)}>
            dₖ = {d}
          </button>
        ))}
        <button type="button" className={`res-pill is-toggle${scaled ? ' is-on' : ''}`} aria-pressed={scaled} onClick={() => setScaled((v) => !v)}>
          {scaled ? '[x] ÷ √dₖ' : '[ ] unscaled'}
        </button>
        <button type="button" className={`res-pill${causal ? ' is-on' : ''}`} aria-pressed={causal} onClick={() => setCausal((v) => !v)}>
          {causal ? 'GPT causal mask' : 'BERT bidirectional'}
        </button>
      </div>

      <div className="res-controls" role="group" aria-label="Query token selector">
        {ATTN_TOKENS.map((tok, i) => (
          <button
            key={tok}
            type="button"
            className={`res-pill${selected === i ? ' is-on' : ''}`}
            aria-pressed={selected === i}
            onClick={() => setSelected(i)}
          >
            {tok}
          </button>
        ))}
      </div>

      <svg className="ml-svg" viewBox="0 0 360 212" role="img" aria-label="Self-attention arcs and 6 by 6 attention weight matrix">
        {/* Top attention arcs from selected query token */}
        {ATTN_TOKENS.map((tok, j) => {
          const w = row[j];
          const x1 = tokX(selected);
          const x2 = tokX(j);
          const mx = (x1 + x2) / 2;
          const arcY = 74 - Math.abs(j - selected) * 11 - (j === selected ? 18 : 0);
          return (
            <g key={tok}>
              {w > 0.01 && (
                <path
                  d={`M ${x1} 76 Q ${mx} ${arcY} ${x2} 76`}
                  fill="none"
                  stroke={j === selected ? 'var(--accent)' : 'var(--signal)'}
                  strokeWidth={0.8 + w * 4.2}
                  strokeOpacity={0.22 + w * 0.78}
                />
              )}
              <text
                x={x2}
                y="90"
                textAnchor="middle"
                className={`ml-svg-tok${j === selected ? ' is-on' : ''}`}
              >
                {tok}
              </text>
            </g>
          );
        })}

        {/* Bottom 6x6 attention heatmap */}
        {data.weights.map((wRow, r) =>
          wRow.map((val, c) => {
            const x = 114 + c * 22;
            const y = 104 + r * 16;
            const masked = causal && c > r;
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width="20"
                  height="14"
                  fill={masked ? 'none' : 'var(--signal)'}
                  fillOpacity={masked ? 0 : Math.max(0.05, val)}
                  stroke={r === selected ? 'var(--accent)' : 'var(--line)'}
                  strokeWidth={r === selected ? 0.9 : 0.5}
                />
                {masked && <text x={x + 10} y={y + 10} textAnchor="middle" className="ml-svg-label">·</text>}
              </g>
            );
          })
        )}
        {ATTN_TOKENS.map((tok, r) => (
          <text key={tok} x="108" y={114 + r * 16} textAnchor="end" className="ml-svg-label">{tok}</text>
        ))}
      </svg>

      <div className="ml-stats" aria-live="polite">
        <span>query <strong>&quot;{ATTN_TOKENS[selected]}&quot;</strong></span>
        <span>entropy H <strong>{data.entropies[selected].toFixed(2)} bits</strong></span>
        <span>peak weight <strong>{(Math.max(...row) * 100).toFixed(0)}%</strong></span>
      </div>
    </div>
  );
}

// ------------------------------------------------ 05. Forward Diffusion q(z_t | x)
export function DiffusionLab() {
  const [t, setT] = useState(250);
  const [schedule, setSchedule] = useState('cosine');
  const data = useMemo(() => diffusionLab({ t, schedule }), [t, schedule]);

  const mapPx = (x) => 96 + x * 68;
  const mapPy = (y) => 98 - y * 68;
  const mapCx = (step) => 206 + (step / 1000) * 138;
  const mapCy = (val) => 168 - val * 136;

  const sigPts = data.curve.map((p) => `${mapCx(p.t).toFixed(1)},${mapCy(p.signal).toFixed(1)}`).join(' ');
  const noiPts = data.curve.map((p) => `${mapCx(p.t).toFixed(1)},${mapCy(p.noise).toFixed(1)}`).join(' ');

  return (
    <div className="res-panel" data-clearing="">
      <p className="res-panel-hint">Interactive forward kernel zₜ = √ᾱₜ·x₀ + √(1−ᾱₜ)·ε · drag timestep t</p>
      <div className="res-controls" role="group" aria-label="Diffusion noise schedule">
        {['cosine', 'linear'].map((s) => (
          <button key={s} type="button" className={`res-pill${schedule === s ? ' is-on' : ''}`} aria-pressed={schedule === s} onClick={() => setSchedule(s)}>
            {s} schedule
          </button>
        ))}
      </div>
      <div className="ml-sliders">
        <label className="ml-slider">
          <span>timestep t: <strong>{t} / 1000</strong></span>
          <input type="range" min={0} max={1000} step={25} value={t} onChange={(e) => setT(Number(e.target.value))} />
        </label>
      </div>

      <svg className="ml-svg" viewBox="0 0 360 194" role="img" aria-label="2D spiral dissolving into Gaussian noise alongside signal and noise schedule curves">
        {/* Left: 2D particle manifold */}
        <circle cx="96" cy="98" r="68" fill="none" className="ml-axis" strokeDasharray="3 3" />
        {data.points.map((p, i) => (
          <circle
            key={i}
            cx={mapPx(p.x)}
            cy={mapPy(p.y)}
            r="2.2"
            fill={i % 2 === 0 ? 'var(--signal)' : 'var(--accent)'}
            fillOpacity={0.55 + 0.4 * data.signal}
          />
        ))}
        <text x="96" y="186" textAnchor="middle" className="ml-svg-label">q(zₜ | x₀)</text>

        {/* Right: sqrt(alpha_bar) vs sqrt(1 - alpha_bar) */}
        <line x1="206" y1="168" x2="344" y2="168" className="ml-axis" />
        <line x1="206" y1="32" x2="206" y2="168" className="ml-axis" />
        <polyline points={sigPts} className="ml-fit" />
        <polyline points={noiPts} fill="none" stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="4 3" />
        <line x1={mapCx(t)} y1="32" x2={mapCx(t)} y2="168" stroke="var(--ok)" strokeWidth="1" strokeDasharray="2 2" />
        <text x="275" y="186" textAnchor="middle" className="ml-svg-label">√ᾱₜ (solid) · √(1−ᾱₜ) (dash)</text>
      </svg>

      <div className="ml-stats" aria-live="polite">
        <span>√ᾱₜ <strong>{data.signal.toFixed(3)}</strong></span>
        <span>√(1−ᾱₜ) <strong>{data.noise.toFixed(3)}</strong></span>
        <span>SNR <strong>{data.snrDb} dB</strong></span>
      </div>
    </div>
  );
}
