import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import WorkStage from '../components/WorkStage';
import PageTransition from '../components/PageTransition';
import BootScreen from '../components/BootScreen';
import PageNebula from '../components/PageNebula';
import CommandPalette from '../components/CommandPalette';
import Path from '../components/Path';
import Ideas from '../components/Ideas';
import { Meadow } from '../components/WillowField';
import Leaves from '../components/Leaves';
import Opening, { Windblown } from '../components/Opening';
import { notes } from '../lib/notes';
import { certificates, profile, socials } from '../data/content';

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
          <WorkStage />

          <section id="experience" className="pf-section" aria-labelledby="h-exp">
            <Opening shape="left" id="h-exp" title="Experience" line="One square is one month. The latest comes first." />
            <Path />
            <ul className="pf-certs" aria-label="Certificates">{certificates.map(([name, from]) => <li key={name}><strong>{name}</strong>{from}</li>)}</ul>
          </section>

          <section id="notes" className="pf-section" aria-labelledby="h-notes">
            <Opening shape="arch" id="h-notes" title="Notes" line={`${notes.length} ideas from machine learning, each with a figure that you can move.`} />
            <Ideas />
          </section>

          <section id="contact" className="pf-section pf-contact" aria-labelledby="h-contact">
            <Opening shape="right" id="h-contact" title="Contact" line={`${profile.status}.`} />
            <a className="pf-mail" href={`mailto:${profile.email}`}><Windblown>{profile.email}</Windblown></a>
            <div className="ct">
              <p className="pf-lead">{profile.intro}</p>
              <ul className="pf-links">
                {socials.filter((s) => s.label !== 'email').map((s) => (
                  <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
                ))}
                <li><a href={profile.resume} target="_blank" rel="noopener noreferrer">resume</a></li>
              </ul>
            </div>
          </section>
          <Meadow />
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
