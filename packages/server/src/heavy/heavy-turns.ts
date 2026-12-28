import type { HeavyCommand, HeavyCount } from '@t-flow/contract';
import type { HeavySetting } from '../settings/settings.js';

/** A heavy command that has asked for its turn, until it ends. */
interface Asking extends HeavyCommand {
  work: string;
  /** Tells the command that its turn has come. */
  begin(): void;
}

/** A command's place among the others. */
export interface Turn {
  /** True until its turn comes. */
  readonly isWaiting: boolean;
  /** The command has ended, or its agent gave up on it. */
  leave(): void;
}

/**
 * Whose turn it is to run a heavy command. Only so many run at once, over all agents, and one at a
 * time for each agent. The others wait, and go in the order they asked. Nothing here is stored: a
 * command holds its place for as long as it stays connected to this server.
 */
export class HeavyTurns {
  private readonly asked: Asking[] = [];
  private isOver = false;
  private tell: (works: string[]) => void = () => {};

  constructor(private readonly setting: HeavySetting | null) {}

  /** Says each time which pieces of work have heavy commands that moved. */
  follow(told: (works: string[]) => void): void {
    this.tell = told;
  }

  /** Asks for a turn, which may come at once. */
  ask(work: string, command: string, begin: () => void): Turn {
    const asking: Asking = { work, command, state: 'waiting', begin };
    this.asked.push(asking);
    this.handOut();
    this.tell(this.works);
    return {
      get isWaiting() {
        return asking.state === 'waiting';
      },
      leave: () => this.leave(asking),
    };
  }

  /** The heavy commands of one piece of work, in the order they were asked for. */
  of(work: string): HeavyCommand[] {
    return this.asked
      .filter((asking) => asking.work === work)
      .map(({ command, state }) => ({ command, state }));
  }

  /** How many run and wait. `null`: the settings name no heavy command. */
  get count(): HeavyCount | null {
    if (this.setting === null) return null;
    const { running } = this;
    return { limit: this.setting.limit, running, waiting: this.asked.length - running };
  }

  /** Hands out no more turns, and tells no more. The server stops: whoever waits goes without. */
  close(): void {
    this.isOver = true;
    this.tell = () => {};
  }

  private leave(asking: Asking): void {
    const place = this.asked.indexOf(asking);
    if (place === -1) return;
    const { works } = this;
    this.asked.splice(place, 1);
    this.handOut();
    this.tell(works);
  }

  private handOut(): void {
    if (this.isOver) return;
    const limit = this.setting?.limit ?? Number.POSITIVE_INFINITY;
    for (const next of this.asked) {
      if (this.running >= limit) return;
      if (next.state === 'running' || this.hasOneRunning(next.work)) continue;
      next.state = 'running';
      next.begin();
    }
  }

  private hasOneRunning(work: string): boolean {
    return this.asked.some((asking) => asking.work === work && asking.state === 'running');
  }

  private get running(): number {
    return this.asked.filter((asking) => asking.state === 'running').length;
  }

  private get works(): string[] {
    return [...new Set(this.asked.map((asking) => asking.work))];
  }
}
