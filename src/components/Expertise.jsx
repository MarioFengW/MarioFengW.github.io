import React, { useCallback, useEffect, useRef, useState } from 'react';
import { expertise } from '../data/content';
import useScrollLinked from '../hooks/useScrollLinked';
import useReducedMotion from '../hooks/useReducedMotion';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { STAGE_SHAPES } from '../lib/stages';
import AsciiFlow from './AsciiFlow';
import NebulaBar, { paintNebulaBar } from './NebulaBar';
import SectionHeading from './SectionHeading';

const PIPELINE_LINE = ['data', ...expertise.map((item) => item.node)].map((node) => `[ ${node} ]`).join(' ----> ');
const PIPELINE_COMPACT = ['data', ...expertise.map((item) => item.node)].map((node) => `[ ${node} ]`).join(' -> ');
const BAR_WIDTH = 24;
const COMPACT_QUERY = '(max-width: 860px), (pointer: coarse)';

/** How far through a pinned track (0..1) a section whose box is `rect` is. */
export function pinProgress(top, height, viewport) {
  const travel = height - viewport;
  if (travel <= 0) return 0;
  return Math.min(1, Math.max(0, -top / travel));
}

function readCompact() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COMPACT_QUERY).matches
  );
}

/**
 * Horizontal scrollytelling: on desktop the section pins while vertical scroll
 * slides the three areas sideways along the pipeline; on phones and touch
 * screens (<= 860px or coarse pointer) the steps are a native scroll-snap
 * carousel instead, with no tall pinned track to scroll through. Clickable
 * stage tabs jump to an area in both modes. The step that is in front gives
 * the page nebula its shape (clusters, layers, containers). Under reduced
 * motion the steps simply stack, with no pin and no sideways travel.
 *
 * The progress bar is painted through its ref (paintNebulaBar), so its 32 steps
 * per pass do not re-render the whole section.
 */
export default function Expertise() {
  const [active, setActive] = useState(0);
  const [compact, setCompact] = useState(readCompact);
  const reducedMotion = useReducedMotion();
  const pinRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const activeRef = useRef(0);
  const stepRef = useRef(-1);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(COMPACT_QUERY);
    const sync = () => setCompact(mq.matches);
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const syncProgress = useCallback((p) => {
    const clamped = Math.min(1, Math.max(0, p));
    const best = Math.round(clamped * (expertise.length - 1));
    if (best !== activeRef.current) {
      activeRef.current = best;
      setActive(best);
    }
    const step = Math.round(clamped * 32);
    if (step !== stepRef.current) {
      stepRef.current = step;
      paintNebulaBar(barRef.current, step / 32, BAR_WIDTH);
    }
  }, []);

  useEffect(() => {
    if ((compact || reducedMotion) && trackRef.current) trackRef.current.style.removeProperty('transform');
  }, [compact, reducedMotion]);

  // Desktop: vertical scroll drives the pinned track.
  const update = useCallback(
    (pin) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = pin.getBoundingClientRect();
      const p = pinProgress(rect.top, rect.height, window.innerHeight);
      // Travel until the last step sits where the first one started. offsetLeft is
      // in the track's own (unzoomed) pixels, the same space as translateX; reading
      // it right after the rect above costs no extra layout.
      const steps = track.children;
      const distance = steps.length > 1 ? Math.max(0, steps[steps.length - 1].offsetLeft - steps[0].offsetLeft) : 0;
      track.style.transform = `translateX(${-p * distance}px)`;
      syncProgress(p);
    },
    [syncProgress]
  );
  useScrollLinked(pinRef, update, { enabled: !reducedMotion && !compact });

  // Mobile native horizontal scroll-snap listener
  useEffect(() => {
    if (!compact || reducedMotion) return undefined;
    const track = trackRef.current;
    if (!track) return undefined;
    let rafId = 0;
    const onHorizontalScroll = () => {
      rafId = 0;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const p = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
      syncProgress(p);
    };
    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(onHorizontalScroll);
    };
    onHorizontalScroll();
    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [compact, reducedMotion, syncProgress]);

  const jumpToStage = useCallback(
    (index) => {
      const behavior = reducedMotion ? 'auto' : 'smooth';
      if (compact || reducedMotion) {
        const track = trackRef.current;
        const card = track && track.children[index];
        if (card) {
          if (compact && typeof track.scrollTo === 'function') {
            track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior });
          } else {
            card.scrollIntoView({ behavior, block: 'nearest', inline: 'start' });
          }
        }
        syncProgress(expertise.length > 1 ? index / (expertise.length - 1) : 0);
        return;
      }
      const pin = pinRef.current;
      if (!pin) return;
      const rect = pin.getBoundingClientRect();
      const travel = Math.max(0, rect.height - window.innerHeight);
      const frac = expertise.length > 1 ? index / (expertise.length - 1) : 0;
      const targetY = window.scrollY + rect.top + frac * travel;
      window.scrollTo({ top: targetY, behavior });
    },
    [compact, reducedMotion, syncProgress]
  );

  const current = expertise[active];
  const MONET_STAGES = ['nympheas', 'horizons', 'mistLanterns'];
  useNebulaFocus('expertise', {
    key: `expertise-${active}`,
    shape: STAGE_SHAPES[active],
    monet: MONET_STAGES[active],
    label: `[ ${current.node} ] ${current.shape}`,
  });

  return (
    <section id="expertise" className="stages">
      <SectionHeading title="What I work on" />
      <div className="stage-pin" ref={pinRef} style={{ '--steps': expertise.length }}>
        <div className="stage-viewport">
          <div className="stage-nav" data-clearing="">
            <AsciiFlow className="stage-pipeline" lines={[compact ? PIPELINE_COMPACT : PIPELINE_LINE]} />
            <div className="stage-tabs" role="group" aria-label="Expertise areas">
              {expertise.map((item, index) => (
                <button
                  key={item.node}
                  type="button"
                  className={`stage-tab${index === active ? ' is-active' : ''}`}
                  aria-pressed={index === active}
                  onClick={() => jumpToStage(index)}
                >
                  [ {item.node} ]
                </button>
              ))}
            </div>
          </div>
          <ol className="stage-steps" ref={trackRef}>
            {expertise.map((item, index) => (
              <li
                className={`stage-step${index === active ? ' is-active' : ''}`}
                key={item.title}
                data-index={index}
                data-clearing=""
              >
                <h3 className="stage-step-title">{item.title}</h3>
                <p className="stage-step-desc">{item.description}</p>
                <ul className="stage-step-evidence">
                  {item.evidence.map((line) => (
                    <li key={line}>
                      <span aria-hidden="true">&gt; </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <p className="stage-step-stack">{item.tag}</p>
              </li>
            ))}
          </ol>
          <p className="stage-progress" data-clearing="">
            <span className="stage-progress-node">[ {current.node} ]</span>
            <NebulaBar ref={barRef} progress={0} width={BAR_WIDTH} />
          </p>
        </div>
      </div>
    </section>
  );
}
