import type { AgentPermissions } from '@t-flow/contract';

/** Each setting in a sentence, for a pointer resting on it. */
const IN_WORDS: Record<AgentPermissions, string> = {
  auto: "Agents do what Claude Code's auto mode finds safe, and ask you when it cannot decide",
  'accept-edits':
    'Agents edit the files of their own worktree, and ask you before a command that changes something',
  ask: 'Agents ask you before they change anything',
  bypass:
    'Agents run with no permission checks: they do anything on this machine without asking you',
};

/** What agents may do without asking the human, as the status bar shows it. */
export class PermissionsReading {
  constructor(
    /** The setting by its name, as the settings file writes it: `accept-edits`. */
    readonly name: AgentPermissions,
  ) {}

  get inWords(): string {
    return IN_WORDS[this.name];
  }

  /** True when nothing an agent does is checked, which the human should have before their eyes. */
  get isWarning(): boolean {
    return this.name === 'bypass';
  }
}
