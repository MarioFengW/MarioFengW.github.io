import { describe, expect, it, vi } from 'vitest';
import { CARD_LINES, COMMANDS, filterCommands, runCommand } from './commands';

describe('commands', () => {
  it('filters commands by label, id, or description', () => {
    expect(filterCommands('')).toHaveLength(COMMANDS.length);
    expect(filterCommands('multiview').some((c) => c.id === 'multiview')).toBe(true);
    expect(filterCommands('CLIPBOARD').some((c) => c.id === 'copy')).toBe(true);
    expect(filterCommands('nonexistent-xyz')).toEqual([]);
  });

  it('executes navigation, shell, and action commands cleanly', () => {
    const actions = {
      navigateSection: vi.fn(),
      navigatePage: vi.fn(),
      toggleTheme: vi.fn(() => 'light'),
      toggleAscii: vi.fn(() => true),
      copyEmail: vi.fn(),
      openResume: vi.fn(),
    };

    expect(runCommand('', actions).output).toEqual([]);
    expect(runCommand('projects', actions)).toMatchObject({ close: true });
    expect(actions.navigateSection).toHaveBeenCalledWith('#projects');

    expect(runCommand('notes', actions)).toMatchObject({ close: true });
    expect(actions.navigatePage).toHaveBeenCalledWith('/notes');

    expect(runCommand('multiview', actions)).toMatchObject({ close: true });
    expect(actions.navigatePage).toHaveBeenCalledWith('/research/multiview');

    expect(runCommand('theme', actions).output[0]).toContain('light');
    expect(runCommand('ascii', actions).output[0]).toContain('paused');
    expect(runCommand('copy', actions).output[0]).toContain('mario.fengw@gmail.com');
    expect(runCommand('resume', actions)).toMatchObject({ close: true });
    expect(actions.openResume).toHaveBeenCalled();

    expect(runCommand('whoami').output[0]).toContain('Mario Feng Wu');
    expect(runCommand('ls projects').output).toHaveLength(4);
    expect(runCommand('cat multiview').output.join(' ')).toContain('82.56%');
    expect(runCommand('card').output.slice(0, CARD_LINES.length)).toEqual(CARD_LINES);
    expect(runCommand('help').output.length).toBeGreaterThan(2);
    expect(runCommand('clear')).toMatchObject({ clear: true });
    expect(runCommand('sudo rm -rf').output[0]).toContain('command not found');
  });
});
