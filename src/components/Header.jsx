import React, { useEffect, useRef, useState } from 'react';
import ScrollMeter from './ScrollMeter';
import ThemeToggle from './ThemeToggle';
import MotionToggle from './MotionToggle';
import { openCommandPalette } from './CommandPalette';

export const navItems = ['about', 'expertise', 'experience', 'projects', 'notes', 'contact'];

/**
 * Tracks which section is in the reading zone (a band just under the header).
 * Also observes `#top` (Hero) and resets to `null` at scrollY = 0 so returning
 * to the top never leaves `expertise` or another link stuck with `aria-current`.
 */
export function useActiveSection(ids) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const clearAtTop = () => {
      if (window.scrollY < 48) setActive(null);
    };
    window.addEventListener('scroll', clearAtTop, { passive: true });

    if (!('IntersectionObserver' in window)) {
      return () => window.removeEventListener('scroll', clearAtTop);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setActive(entry.target.id === 'top' ? null : entry.target.id);
        });
      },
      // Thin band ~30% down the viewport so one section wins cleanly.
      { rootMargin: '-30% 0px -69% 0px' }
    );

    const hero = document.getElementById('top');
    if (hero) observer.observe(hero);
    ids.forEach((id) => {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', clearAtTop);
    };
  }, [ids]);

  return active;
}

export default function Header({ subpage = false }) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection(navItems);
  const headerRef = useRef(null);
  const prefix = subpage ? '/' : '';

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <header className="site-nav" ref={headerRef}>
      <div className="nav-inner">
        <a className="nav-mark" href={subpage ? '/' : '#top'} data-no-transition={subpage ? '' : undefined}>
          <span className="nav-prompt" aria-hidden="true">~/</span>mario-feng-wu
          <span className="caret" aria-hidden="true">_</span>
        </a>
        <ScrollMeter />
        <MotionToggle />
        <ThemeToggle />
        <button
          type="button"
          className="palette-trigger"
          aria-label="Open command palette"
          title="Command palette (/ or Cmd+K)"
          onClick={openCommandPalette}
        >
          <span aria-hidden="true">[ / ]</span>
        </button>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? '[ close ]' : '[ menu ]'}
        </button>
        <nav id="primary-nav" className={`links${open ? ' is-open' : ''}`} aria-label="Primary">
          <ul>
            {navItems.map((item, index) => (
              <li key={item} style={{ '--i': index }}>
                <a
                  href={`${prefix}#${item}`}
                  data-no-transition={subpage ? '' : undefined}
                  onClick={() => setOpen(false)}
                  aria-current={!subpage && active === item ? 'location' : undefined}
                >
                  <span className="link-label">{item}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
