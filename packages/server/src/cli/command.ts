import type { Commands } from '../system/commands.js';
import type { Terminal } from './terminal.js';

/** How a command ends: with an exit code, or by staying up to serve. */
export type Outcome = number | 'serving';

/** Where a command was run, and what it speaks and acts through. */
export interface CommandSetting {
  /** The folder the command was run in. */
  directory: string;
  terminal: Terminal;
  commands: Commands;
}

export const NOT_RUNNING = 'T-Flow is not running here.';
