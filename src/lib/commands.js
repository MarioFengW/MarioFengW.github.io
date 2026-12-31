// Pure command engine for the terminal Command Palette (`/` or Cmd/Ctrl+K).
// Zero DOM dependencies so every command and filter is cleanly unit-tested.
import { experience, profile, projects } from '../data/content';

export const PALETTE_OPEN_EVENT = 'palette:open';

export const COMMANDS = [
  { id: 'about', label: 'about', desc: 'Jump to About & live Guadalajara weather', group: 'navigate' },
  { id: 'expertise', label: 'expertise', desc: 'Jump to ML, Full-Stack & Cloud pipeline', group: 'navigate' },
  { id: 'experience', label: 'experience', desc: 'Jump to Experience timeline', group: 'navigate' },
  { id: 'projects', label: 'projects', desc: 'Jump to Selected projects', group: 'navigate' },
  { id: 'research', label: 'research', desc: 'Open interactive ML & Research Notebook (/research)', group: 'navigate' },
  { id: 'contact', label: 'contact', desc: 'Jump to Get in touch & mail composer', group: 'navigate' },
  { id: 'ls projects', label: 'ls projects', desc: 'Print all shipped projects & roles here', group: 'shell' },
  { id: 'cat multiview', label: 'cat multiview', desc: 'Print MultiView IoT research results', group: 'shell' },
  { id: 'whoami', label: 'whoami', desc: 'Print bio, location & availability', group: 'shell' },
  { id: 'llms', label: 'llms', desc: 'Open agent-readable llms.txt', group: 'action' },
  { id: 'theme', label: 'theme', desc: 'Toggle dark / light theme', group: 'action' },
  { id: 'ascii', label: 'ascii', desc: 'Pause / play ASCII background animation', group: 'action' },
  { id: 'copy', label: 'copy', desc: `Copy ${profile.email} to clipboard`, group: 'action' },
  { id: 'resume', label: 'resume', desc: 'Open Resume PDF in a new tab', group: 'action' },
  { id: 'help', label: 'help', desc: 'List available commands', group: 'shell' },
  { id: 'clear', label: 'clear', desc: 'Clear terminal output', group: 'shell' },
];

/** Filter commands by query against id, label or description. */
export function filterCommands(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return COMMANDS;
  return COMMANDS.filter(
    (cmd) =>
      cmd.id.includes(q) ||
      cmd.label.includes(q) ||
      cmd.desc.toLowerCase().includes(q)
  );
}

/** Execute a command string against action callbacks. Returns `{ output, close, clear }`. */
export function runCommand(raw, actions = {}) {
  const input = String(raw || '').trim().toLowerCase();
  if (!input) return { output: [] };

  const navMap = {
    about: '#about',
    expertise: '#expertise',
    experience: '#experience',
    projects: '#projects',
    contact: '#contact',
  };

  if (navMap[input]) {
    actions.navigateSection?.(navMap[input]);
    return { output: [`jumping to ${navMap[input]}...`], close: true };
  }
  if (input === 'research' || input === 'ml' || input === 'open research') {
    actions.navigatePage?.('/research/');
    return { output: ['opening /research/...'], close: true };
  }
  if (input === 'llms' || input === 'llms.txt') {
    actions.openExternal?.('/llms.txt');
    return { output: ['opening /llms.txt...'], close: true };
  }
  if (input === 'theme' || input === 'toggle theme') {
    const next = actions.toggleTheme?.();
    return { output: [`theme switched to ${next || 'toggled'}`] };
  }
  if (input === 'ascii' || input === 'pause' || input === 'play') {
    const paused = actions.toggleAscii?.();
    return { output: [`ascii background ${paused ? 'paused' : 'playing'}`] };
  }
  if (input === 'copy' || input === 'copy email') {
    actions.copyEmail?.();
    return { output: [`copied ${profile.email}`] };
  }
  if (input === 'resume' || input === 'open resume') {
    actions.openResume?.();
    return { output: [`opening ${profile.resume}...`], close: true };
  }
  if (input === 'whoami') {
    return {
      output: [
        `${profile.name} — ${profile.role}`,
        profile.summary,
        `status: ${profile.status}`,
      ],
    };
  }
  if (input === 'ls' || input === 'ls projects') {
    return {
      output: projects.map((p, i) => `${i + 1}. ${p.title.padEnd(20)} ${p.role || p.context}`),
    };
  }
  if (input === 'cat multiview') {
    const mv = experience[0];
    return {
      output: [
        `${mv.title} (${mv.period})`,
        mv.description,
      ],
    };
  }
  if (input === 'clear') {
    return { output: [], clear: true };
  }
  if (input === 'help' || input === '?') {
    return {
      output: [
        'navigate : about · expertise · experience · projects · research · contact',
        'shell    : ls projects · cat multiview · whoami · clear',
        'actions  : theme · ascii · copy · resume · llms',
      ],
    };
  }
  return {
    output: [`command not found: ${input} (type 'help' to list commands)`],
  };
}
