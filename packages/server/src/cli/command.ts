import type { Commands } from '../system/commands.js';
import type { Terminal } from './terminal.js';

/** How a command ends: with an exit code, or by staying up to serve. */
export type Outcome = number | 'serving';

/** Where a command was run, and what it speaks and acts through. */
export interface CommandSetting {
  /** The folder the command was run in. */
  directory: string;
  /** The environment it was run in. */
  environment: Readonly<Record<string, string | undefined>>;
  /** The home of whoever ran it. */
  userHome: string;
  terminal: Terminal;
  commands: Commands;
}

export const NOT_RUNNING = 'T-Flow is not running here.';

/** The line, always one of its own, that gives the address with the key. */
export const openAt = (address: string) => `Open it at ${address}`;
