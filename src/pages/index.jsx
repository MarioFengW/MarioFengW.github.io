import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import WorkIndex from '../components/WorkIndex';
import PageTransition from '../components/PageTransition';
import BootScreen from '../components/BootScreen';
import PageNebula from '../components/PageNebula';
import CommandPalette from '../components/CommandPalette';
import Timeline from '../components/Timeline';
import { BlocksCanvas, useSteps } from '../components/Blocks';
import Leaves from '../components/Leaves';
import { Branches } from '../components/WillowField';
import { scenes } from '../lib/blocks';
import { notes, startOf } from '../lib/notes';
import { certificates, experience, profile, socials } from '../data/content';

// Each note opens with the state that shows its idea best.
const SHOWN = { 'gradient-descent': { rate: 1.5 }, ridge: { degree: 9, lambda: 0.1 }, neighbours: { k: 7 }, trees: { depth: 4 }, 'gmm-em': { round: 9 }, components: { angle: 30 }, diffusion: { time: 200, schedule: 'cosine' }, bits: { bits: 3 }, reward: { rounds: 12, gamma: 0.95 } };
const STATES = notes.map((note) => ({ ...startOf(note), ...SHOWN[note.id] }));

/** The sky belongs to the opening screen, so it stops once that screen is gone. */
function useOpeningVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const hero = document.getElementById('top');
    if (!hero || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);
  return visible;
}

/** One job: a figure, a number and one line. The rest opens on request. */
function Job({ organization, period, title, short, big, figure, points, stack, page }) {
  const [step, , ref] = useSteps(scenes[figure].steps.length, 2.6, true);
  return (
    <li ref={ref}>
      <BlocksCanvas name={figure} step={step} />
      <div className="pf-jobtext">
        <h3>{organization.replace('Tecnológico', 'Tec')}</h3>
        <p className="pf-when">{title.replace(' — ', ': ')}<br />{period}</p>
        <p className="pf-jobbig"><strong>{big[0]}</strong> {big[1]}</p>
        <p>{short}</p>
        <details>
          <summary>What I did</summary>
          <ul>{points.map((point) => <li key={point}>{point}</li>)}</ul>
          <p className="pf-stack">{stack.join(', ')}</p>
        </details>
        {page && <p><a href={page} data-no-transition="">See the project</a></p>}
      </div>
    </li>
  );
}

/** The notes, one at a time: a figure, its idea and a square for each of the others. */
function Ideas() {
  const [step, choose, ref] = useSteps(notes.length, 4, true);
  const { id, title, hint } = notes[step];
  return (
    <section id="notes" className="pf-section" aria-labelledby="h-notes" ref={ref}>
      <h2 id="h-notes">Notes</h2>
      <p className="pf-lead">{notes.length} ideas from machine learning, each with something to move.</p>
      <div className="pf-ideas">
        <div className="pf-idea">
          <h3>{title}</h3>
          <p>{hint}</p>
          <p><a href={`/research/#${id}`} data-no-transition="">Open this note</a></p>
          <div className="pf-dots" role="group" aria-label="Choose a note">
            {notes.map((n, i) => <button key={n.id} type="button" aria-label={n.title} title={n.title} aria-pressed={i === step} onClick={() => choose(i)} />)}
          </div>
        </div>
        <BlocksCanvas scene={notes[step]} step={STATES[step]} />
      </div>
    </section>
  );
}

export default function HomePage() {
  const opening = useOpeningVisible();
  return (
    <>
      {/* Skip link must act instantly, so it opts out of the section transition. */}
      <a className="skip-link" href="#projects" data-no-transition="">Skip to content</a>
      {opening && <PageNebula />}
      <PageTransition />
      <Header />
      <main>
        <Hero />
        <div className="pf">
          <Leaves />
          <WorkIndex />

          <Branches tip={0.4} />
          <section id="experience" className="pf-section" aria-labelledby="h-exp">
            <h2 id="h-exp">Experience</h2>
            <Timeline />
            <ol className="pf-jobs">
              {experience.map((job) => <Job key={job.title} {...job} />)}
            </ol>
            <h3 className="pf-sub">Certificates</h3>
            <ul className="pf-certs">{certificates.map(([name, from]) => <li key={name}><strong>{name}</strong>{from}</li>)}</ul>
          </section>

          <Ideas />
          <Branches tip={0.66} />

          <section id="contact" className="pf-section pf-contact" aria-labelledby="h-contact">
            <h2 id="h-contact">{profile.status}.</h2>
            <p className="pf-lead">{profile.intro}</p>
            <a className="pf-mail" href={`mailto:${profile.email}`}>{profile.email}</a>
            <ul className="pf-links">
              {socials.filter((s) => s.label !== 'email').map((s) => (
                <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
              ))}
              <li><a href={profile.resume} target="_blank" rel="noopener noreferrer">resume</a></li>
            </ul>
          </section>
        </div>
      </main>
      <CommandPalette />
      <BootScreen />
    </>
  );
}

const TITLE = 'Mario Feng Wu · AI/ML Engineer';
const DESCRIPTION =
  'Portfolio of Mario Feng Wu, a computer science student building machine-learning models and the full-stack, cloud-deployed products around them.';
const URL = 'https://mariofengw.github.io/';
const OG_IMAGE = `${URL}og-image.png`;

export function Head() {
  return (
    <>
      <title>{TITLE}</title>
      <meta name="description" content={DESCRIPTION} />
      <meta name="theme-color" content="#000000" />
      <meta name="color-scheme" content="dark light" />
      <link rel="canonical" href={URL} />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={TITLE} />
      <meta property="og:description" content={DESCRIPTION} />
      <meta property="og:url" content={URL} />
      <meta property="og:image" content={OG_IMAGE} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Mario Feng Wu — AI/ML Engineer portfolio with twilight ASCII willow" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={TITLE} />
      <meta name="twitter:description" content={DESCRIPTION} />
      <meta name="twitter:image" content={OG_IMAGE} />
    </>
  );
}
