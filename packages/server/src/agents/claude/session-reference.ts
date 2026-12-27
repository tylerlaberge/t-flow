import type { Usage } from '@t-flow/contract';
import { z } from 'zod';

const Count = z.object({ inputTokens: z.number(), outputTokens: z.number(), costUsd: z.number() });

const Stored = z.object({ session: z.uuid(), kept: z.array(Count) });

/**
 * What T-Flow stores of a Claude agent to pick it up again: the id of its Claude Code session,
 * and the counts Claude Code may have kept of what the session's processes spent, one of which
 * its next process goes on from.
 */
export class SessionReference {
  constructor(
    readonly session: string,
    readonly kept: readonly Usage[],
  ) {}

  /** Reads a stored reference. `null`: it is not one of Claude's, as after a change of runtime. */
  static read(stored: string): SessionReference | null {
    try {
      const { session, kept } = Stored.parse(JSON.parse(stored));
      return new SessionReference(session, kept);
    } catch {
      return null;
    }
  }

  toString(): string {
    return JSON.stringify({ session: this.session, kept: this.kept });
  }
}
