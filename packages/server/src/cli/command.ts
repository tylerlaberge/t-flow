import { CannotStart } from '../errors/cannot-start.js';
import type { Commands } from '../system/commands.js';
import { Repository } from '../workspace/repository.js';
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

/** The line that says that the app asks first, before anything happens in the repository. */
export const NOT_TRUSTED_YET =
  'This repository is not trusted yet: the app asks you before any agent runs in it.';

export const NOT_RUNNING = 'T-Flow is not running here.';

/**
 * The repository a command was typed in, for one that does as well without. `null`: it was typed in
 * none, or in one that git will not look at.
 */
export async function repositoryAt(setting: CommandSetting): Promise<Repository | null> {
  try {
    return await Repository.find(setting.commands, setting.directory);
  } catch (error) {
    if (error instanceof CannotStart) return null;
    throw error;
  }
}

/** The line, always one of its own, that gives the address with the key. */
export const openAt = (address: string) => `Open it at ${address}`;
