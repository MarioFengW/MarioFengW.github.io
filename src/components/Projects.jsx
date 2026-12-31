import React, { useCallback, useEffect, useRef, useState } from 'react';
import { academicLinks, community, courseworkGroups, projects } from '../data/content';
import { stackCover, stackDepth } from '../lib/scrollMath';
import useScrollLinked from '../hooks/useScrollLinked';
import useReducedMotion from '../hooks/useReducedMotion';
import useNebulaFocus from '../hooks/useNebulaFocus';
import { PROJECT_SHAPES } from '../lib/stages';
import AsciiFlow from './AsciiFlow';
import SectionHeading from './SectionHeading';

const COMPACT_QUERY = '(max-width: 860px)';

export function slugify(title) {
  return title.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/** "view source" for repositories, "visit site" for live products. */
export function ctaLabel(link) {
  return /^https:\/\/github\.com\//.test(link) ? 'view source' : 'visit site';
}

function finePointer() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function readCompact() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COMPACT_QUERY).matches
  );
}

/**
 * Projects as a sticky stack: each card pins under the header and the next one
 * slides over it; the covered card recedes (shrinks, dims) in step with the
 * scroll. Under reduced motion the stack stays, without the depth effect. On
 * phones (<= 860px) the cards flow normally (no sticky, no depth), so a tall
 * card never covers the previous card's links; the card on top still shapes
 * the nebula and runs its diagram at double speed.
 *
 * One scroll handler reads every card rect once per frame and uses it for both
 * the card on top and the depth effect; card nodes are cached on mount.
 * Each diagram scans in once when its card enters the screen (one-shot
 * IntersectionObserver), so it never stays half-clipped when scrolling stops.
 * Without JavaScript the diagrams are simply visible.
 */
export default function Projects() {
  // The hovered card's diagram runs at double speed (fine pointers only).
  const [hovered, setHovered] = useState(null);
  // The card on top of the stack: the last one whose top has reached the upper
  // part of the screen. It (or the hovered card) gives the page nebula its shape.
  const [onTop, setOnTop] = useState(0);
  const [compact, setCompact] = useState(readCompact);
  const onTopRef = useRef(0);
  const stackRef = useRef(null);
  const cardsRef = useRef([]);
  const reducedMotion = useReducedMotion();
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const compactRef = useRef(compact);
  compactRef.current = compact;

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

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return undefined;
    cardsRef.current = [...stack.querySelectorAll('.project-card')].map((card) => ({
      card,
      inner: card.querySelector('.project-inner'),
      shade: card.querySelector('.project-shade'),
    }));

    // One-shot crisp reveal for ASCII diagrams (never freezes half-clipped mid-scroll)
    if (reducedMotion || !('IntersectionObserver' in window)) {
      cardsRef.current.forEach(({ card }) => card.setAttribute('data-revealed', 'true'));
      return undefined;
    }
    stack.setAttribute('data-reveal', '');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    cardsRef.current.forEach(({ card }) => observer.observe(card));
    return () => {
      observer.disconnect();
      stack.removeAttribute('data-reveal');
    };
  }, [reducedMotion]);

  const onScroll = useCallback((stack) => {
    const nodes = cardsRef.current.length
      ? cardsRef.current
      : [...stack.querySelectorAll('.project-card')].map((card) => ({
          card,
          inner: card.querySelector('.project-inner'),
          shade: card.querySelector('.project-shade'),
        }));

    // Read every rect first, then write: no layout thrashing.
    const rects = nodes.map(({ card }) => card.getBoundingClientRect());
    const line = window.innerHeight * 0.45;
    let top = 0;
    for (let i = 0; i < rects.length; i++) {
      if (rects[i].top <= line) top = i;
    }
    if (top !== onTopRef.current) {
      onTopRef.current = top;
      setOnTop(top);
    }

    if (reducedRef.current || compactRef.current) return;
    for (let i = 0; i < nodes.length; i++) {
      const { scale, shade } = stackDepth(stackCover(rects[i], rects[i + 1]));
      if (nodes[i].inner) nodes[i].inner.style.transform = `scale(${scale})`;
      if (nodes[i].shade) nodes[i].shade.style.opacity = String(shade);
    }
  }, []);

  useScrollLinked(stackRef, onScroll);

  const hoveredIndex = projects.findIndex((project) => project.title === hovered);
  const focusIndex = hoveredIndex >= 0 ? hoveredIndex : onTop;
  const focusProject = projects[focusIndex];
  const MONET_PROJECTS = ['reflections', 'duet', 'cathedral', 'sail', 'harbor', 'bridge'];
  useNebulaFocus('projects', {
    key: `project-${focusIndex}`,
    shape: PROJECT_SHAPES[focusIndex % PROJECT_SHAPES.length],
    monet: MONET_PROJECTS[focusIndex % MONET_PROJECTS.length],
    label: `[ ${slugify(focusProject.title)} ] ${focusProject.shape}`,
  });

  // The media queries resolve after the first render: clear any depth already applied.
  useEffect(() => {
    if ((!reducedMotion && !compact) || !stackRef.current) return;
    stackRef.current.querySelectorAll('.project-inner').forEach((inner) => inner.style.removeProperty('transform'));
    stackRef.current.querySelectorAll('.project-shade').forEach((shade) => shade.style.removeProperty('opacity'));
  }, [reducedMotion, compact]);

  return (
    <section id="projects">
      <SectionHeading title="Selected projects" />
      <ol className="project-stack" ref={stackRef}>
        {projects.map((project, index) => {
          const slug = slugify(project.title);
          const isActive = index === focusIndex;
          return (
            <li
              className={`project-card${isActive ? ' is-active' : ''}`}
              key={project.title}
              style={{ '--i': index }}
            >
              <article
                className="project-inner"
                data-clearing=""
                aria-labelledby={`project-${slug}`}
                onPointerEnter={() => finePointer() && setHovered(project.title)}
                onPointerLeave={() => setHovered(null)}
              >
                <span className="project-shade" aria-hidden="true" />
                <header className="project-top">
                  <span className="project-count">
                    {index + 1}/{projects.length}
                  </span>
                  <span className="project-path">./{slug}</span>
                  <span className="project-period">{project.period}</span>
                </header>
                <div className="project-body">
                  <div className="project-main">
                    <h3 className="project-title" id={`project-${slug}`}>{project.title}</h3>
                    <p className="project-context">{project.context}</p>
                    {project.metric && <p className="project-metric">{project.metric}</p>}
                    {project.diagram && (
                      <AsciiFlow
                        lines={project.diagram}
                        fast={hovered === project.title || (compact && onTop === index)}
                      />
                    )}
                  </div>
                  <div className="project-detail">
                    <p className="project-desc">{project.description}</p>
                    {project.role && (
                      <p className="project-role">
                        <span className="project-role-key">role:</span> {project.role}
                      </p>
                    )}
                    {project.stack && (
                      <ul className="stack" aria-label="Tech stack">
                        {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
                      </ul>
                    )}
                    <a className="project-cta" href={project.link} target="_blank" rel="noopener noreferrer">
                      <span className="sr-only">{project.title}: </span>
                      {ctaLabel(project.link)} <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>

      <div className="coursework-block" data-clearing="">
        <h3 className="coursework-heading">Coursework &amp; community</h3>
        {courseworkGroups.map((group) => (
          <div key={group.institution} className="coursework-group">
            <h4 className="coursework-group-title">{group.institution}</h4>
            <ul className="coursework-list">
              {group.items.map((item) => (
                <li key={item.title} className="coursework-row">
                  {item.link ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer">
                      <span className="coursework-title">
                        {item.title} <span aria-hidden="true">↗</span>
                      </span>
                      <span className="coursework-course">{item.course}</span>
                      <span className="coursework-detail">{item.detail}</span>
                      <span className="coursework-stack">{item.stack}</span>
                    </a>
                  ) : (
                    <div className="coursework-static">
                      <span className="coursework-title">{item.title}</span>
                      <span className="coursework-course">{item.course}</span>
                      <span className="coursework-detail">{item.detail}</span>
                      <span className="coursework-stack">{item.stack}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="coursework-group">
          <h4 className="coursework-group-title">Leadership &amp; community</h4>
          <ul className="community-list">
            {community.map((item) => (
              <li key={item.org} className="community-row">
                <span className="community-org">{item.org}</span>
                <span className="community-role">{item.role} · {item.period}</span>
                <span className="community-detail">{item.detail}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="academic-links">
          {academicLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              data-no-transition={link.internal ? '' : undefined}
              target={link.internal ? undefined : '_blank'}
              rel={link.internal ? undefined : 'noopener noreferrer'}
            >
              <span aria-hidden="true">&gt;</span> {link.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
