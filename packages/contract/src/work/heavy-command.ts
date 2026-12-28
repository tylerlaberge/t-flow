/** A command of the kind the settings let only so many run of at once, such as a test suite. */
export interface HeavyCommand {
  /** As it was called: `npm test`. */
  command: string;
  state: 'running' | 'waiting';
}

/** How many heavy commands run and wait, over all agents. */
export interface HeavyCount {
  /** How many may run at once. */
  limit: number;
  running: number;
  waiting: number;
}
