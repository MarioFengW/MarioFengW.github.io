import React, { useCallback, useEffect, useRef, useState } from 'react';
import { filterCommands, PALETTE_OPEN_EVENT, runCommand } from '../lib/commands';
import { applyTheme, nextTheme } from '../lib/theme';
import { isPaused, setPaused } from '../lib/nebulaFocus';
import { profile } from '../data/content';

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/** Dispatch a custom event to open the Command Palette from any button. */
export function openCommandPalette() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(PALETTE_OPEN_EVENT));
}

/**
 * Terminal Command Palette (`/` or Cmd/Ctrl+K): power-user navigation and shell
 * commands (`ls projects`, `cat multiview`, `whoami`, `card`, `theme`, `ascii`,
 * `copy`, `resume`) without adding any friction for regular visitors.
 */
export default function CommandPalette({ subpage = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);

  const matches = filterCommands(query);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !open && !isEditableTarget(event.target)) {
        event.preventDefault();
        setOpen(true);
        return;
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(PALETTE_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(PALETTE_OPEN_EVENT, onOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const execute = useCallback((cmdString) => {
      const actions = {
        navigateSection: (hash) => {
          const target = !subpage ? document.querySelector(hash) : null;
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.history.pushState(null, '', hash);
          } else {
            window.location.assign(`/${hash}`);
          }
        },
        navigatePage: (path) => {
          window.location.assign(path);
        },
        openExternal: (path) => {
          window.open(path, '_blank', 'noopener,noreferrer');
        },
        toggleTheme: () => {
          const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
          const next = nextTheme(current);
          applyTheme(next);
          return next;
        },
        toggleAscii: () => {
          const next = !isPaused();
          setPaused(next);
          return next;
        },
        copyEmail: () => {
          navigator.clipboard?.writeText(profile.email).catch(() => {});
        },
        openResume: () => {
          window.open(profile.resume, '_blank', 'noopener,noreferrer');
        },
      };

      const res = runCommand(cmdString, actions);
      if (res.clear) {
        setHistory([]);
      } else if (res.output?.length) {
        setHistory((prev) => [...prev.slice(-3), { cmd: cmdString.trim(), lines: res.output }]);
      }
      setQuery('');
      if (res.close) setOpen(false);
    }, [subpage]);

  const onInputKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (matches.length) setActiveIndex((i) => (i + 1) % matches.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (matches.length) setActiveIndex((i) => (i - 1 + matches.length) % matches.length);
    } else if (event.key === 'Tab' && matches[activeIndex]) {
      event.preventDefault();
      setQuery(matches[activeIndex].id);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = query.trim() ? (matches.length === 1 ? matches[0].id : query.trim()) : matches[activeIndex]?.id;
      if (chosen) execute(chosen);
    }
  };

  if (!open) return null;

  return (
    <div
      className="palette-backdrop"
      role="presentation"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="palette-head">
          <span className="palette-prompt" aria-hidden="true">$</span>
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="type a command (help, ls projects, cat multiview, theme...)"
            aria-label="Command input"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="palette-close" onClick={() => setOpen(false)}>
            [ esc ]
          </button>
        </div>

        {history.length > 0 && (
          <div className="palette-log" aria-live="polite">
            {history.map((entry, idx) => (
              <div className="palette-entry" key={`${entry.cmd}-${idx}`}>
                <p className="palette-entry-cmd">
                  <span aria-hidden="true">$ </span>
                  {entry.cmd}
                </p>
                <pre className="palette-entry-out">{entry.lines.join('\n')}</pre>
              </div>
            ))}
          </div>
        )}

        <ul className="palette-list" role="listbox" aria-label="Available commands">
          {matches.slice(0, 8).map((cmd, index) => (
            <li key={cmd.id} role="option" aria-selected={index === activeIndex}>
              <button
                type="button"
                className={`palette-item${index === activeIndex ? ' is-active' : ''}`}
                onClick={() => execute(cmd.id)}
                onPointerEnter={() => setActiveIndex(index)}
              >
                <span className="palette-item-cmd">{cmd.label}</span>
                <span className="palette-item-desc">{cmd.desc}</span>
                <span className="palette-item-group">{cmd.group}</span>
              </button>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="palette-empty">
              press Enter to run `{query.trim()}` or type `help`
            </li>
          )}
        </ul>

        <p className="palette-foot">
          <span>↑↓ navigate</span>
          <span>tab complete</span>
          <span>↵ run</span>
          <span>esc close</span>
        </p>
      </div>
    </div>
  );
}
