import type { Brought, ProjectTrust } from '@t-flow/contract';
import type { Inventory } from './inventory.js';
import type { Trust } from './trust.js';

/**
 * The question the app asks before any agent runs: whether the human trusts the repository, with
 * what it brings. The answer lets the board begin, as a start does where they said so before.
 */
export class TrustQuestion {
  private lastTaken: Brought | null = null;

  constructor(
    private readonly trust: Trust,
    private readonly inventory: Inventory,
    /** Takes up what an earlier server left on the board. */
    private readonly begin: () => Promise<void>,
  ) {}

  /** The question as it stands, with what the repository brought when it was last read. */
  get state(): ProjectTrust {
    return this.trust.isGiven
      ? { isGiven: true, brings: null }
      : { isGiven: false, brings: this.lastTaken };
  }

  /** Reads anew what the repository brings, for as long as the question is open. */
  async read(): Promise<void> {
    if (!this.trust.isGiven) this.lastTaken = await this.inventory.take();
  }

  /** The human trusts the repository. Saying so again changes nothing. */
  async answer(): Promise<void> {
    if (this.trust.isGiven) return;
    this.trust.give();
    await this.begin();
  }
}
