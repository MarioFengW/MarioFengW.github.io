import React, { useCallback, useEffect, useRef, useState } from 'react';
import { experience } from '../data/content';
import { timelineProgress } from '../lib/scrollMath';
import useScrollLinked from '../hooks/useScrollLinked';
import { EXPERIENCE_SHAPES } from '../lib/stages';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { invalidateClearings } from './PageNebula';
import SectionHeading from './SectionHeading';

function finePointer() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Career as a timeline: the rail fills as you scroll through it and each
 * milestone lights up once the line reaches it. Entries open as an accordion
 * (pure CSS grid-rows transition; closed panels are inert). Behind it, the
 * page's nebula takes the shape of the role in focus: the hovered entry (fine
 * pointers), otherwise the open one.
 *
 * Scroll work:
 * - Caches .exp-item / .exp-node DOM pairs once on mount (no per-scroll querySelectorAll).
 * - Writes `data-passed` only when a milestone changes side of the line.
 * - Toggling an entry tells the page nebula to re-read its clearings on the next
 *   frame (and again when the grid-rows transition ends), without a scroll.
 */
export default function Experience() {
  const [openIndex, setOpenIndex] = useState(0);
  const [hoverIndex, setHoverIndex] = useState(null);
  const focus = hoverIndex ?? (openIndex >= 0 ? openIndex : 0);
  const MONET_EXPERIENCE = ['currents', 'mistLanternsRight', 'ripples', 'vine'];
  useNebulaFocus('experience', {
    key: `experience-${focus}`,
    shape: EXPERIENCE_SHAPES[focus],
    monet: MONET_EXPERIENCE[focus],
    label: `[ ${experience[focus].organization.toLowerCase()} ] ${experience[focus].shape}`,
  });
  const timelineRef = useRef(null);
  const progressRef = useRef(null);
  const packetRef = useRef(null);
  const passedRef = useRef([]);
  const entriesRef = useRef([]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    entriesRef.current = [...timeline.querySelectorAll('.exp-item')].map((item) => ({
      item,
      node: item.querySelector('.exp-node'),
    }));
  }, []);

  const toggle = (index) => {
    setOpenIndex((current) => (current === index ? -1 : index));
    requestAnimationFrame(invalidateClearings);
  };

  const update = useCallback((timeline) => {
    // Cached on mount by the effect above, which runs before useScrollLinked's.
    const entries = entriesRef.current;

    // Batch all layout reads first
    const rect = timeline.getBoundingClientRect();
    const progress = timelineProgress(rect.top, rect.height, window.innerHeight);
    const reach = rect.top + progress * rect.height;
    const nodeCenters = entries.map(({ node }) => {
      if (!node) return Infinity;
      const r = node.getBoundingClientRect();
      return r.top + r.height / 2;
    });

    // Batch all writes second (zero forced reflow inside loop)
    if (progressRef.current) progressRef.current.style.transform = `scaleY(${progress})`;
    // A packet of light rides the tip of the line.
    if (packetRef.current) packetRef.current.style.transform = `translateY(${reach - rect.top}px)`;

    entries.forEach(({ item, node }, index) => {
      const passed = nodeCenters[index] <= reach;
      if (passedRef.current[index] !== passed) {
        item.toggleAttribute('data-passed', passed);
        // A milestone pings once as it is reached. The CSS animation (off under
        // reduced motion) restarts by re-adding the class; this reflow only runs
        // on the frame a milestone is crossed.
        if (passed && passedRef.current[index] === false && node) {
          node.classList.remove('is-ping');
          void node.offsetWidth;
          node.classList.add('is-ping');
        }
        passedRef.current[index] = passed;
      }
    });
  }, []);

  useScrollLinked(timelineRef, update);

  return (
    <section id="experience" className="exp-section">
      <SectionHeading title="Experience" />
      <div className="exp-timeline" ref={timelineRef} data-clearing="">
        <span className="exp-rail" aria-hidden="true">
          <span className="exp-progress" ref={progressRef} />
          <span className="exp-packet" ref={packetRef}>*</span>
        </span>
        <ol className="exp-log">
          {experience.map((item, index) => {
            const isOpen = openIndex === index;
            const panelId = `experience-panel-${index}`;
            return (
              <li
                className={`exp-item${isOpen ? ' is-open' : ''}`}
                key={`${item.period}-${item.title}`}
                onPointerEnter={() => finePointer() && setHoverIndex(index)}
                onPointerLeave={() => setHoverIndex(null)}
              >
                <h3 className="exp-heading">
                  <button
                    type="button"
                    className="exp-header"
                    onClick={() => toggle(index)}
                    aria-controls={panelId}
                    aria-expanded={isOpen}
                  >
                    <span className="exp-node" aria-hidden="true" />
                    <span className="exp-title">
                      {item.title} <span className="exp-at">@ {item.organization}</span>
                    </span>
                    {item.metric && <span className="exp-metric">{item.metric}</span>}
                    <span className="exp-period">{item.period}</span>
                    <span className="exp-icon" aria-hidden="true">{isOpen ? '[-]' : '[+]'}</span>
                  </button>
                </h3>
                <div className="exp-panel" id={panelId} role="region" aria-label={item.title} inert={isOpen ? undefined : ''}>
                  <div className="exp-panel-inner">
                    <div className="exp-meta">
                      {item.location && <span>{item.location}</span>}
                      {item.link && (
                        <a href={item.link} target="_blank" rel="noopener noreferrer">
                          {item.linkLabel || item.link} <span aria-hidden="true">↗</span>
                        </a>
                      )}
                    </div>
                    <p className="exp-desc">{item.description}</p>
                    {item.stack && (
                      <ul className="stack" aria-label="Tech stack">
                        {item.stack.map((tech) => <li key={tech}>{tech}</li>)}
                      </ul>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
