import type { Session } from '@t-flow/contract';
import type { EntryRepository } from './entry.repository.js';
import type { Mailbox } from './mailbox.js';

/** The session of a piece of work as the API shows it: its transcript, and the messages not read yet. */
export class Sessions {
  constructor(
    private readonly entries: EntryRepository,
    private readonly mailbox: Mailbox,
  ) {}

  /** The whole session, or only the lines written after the one numbered `after`. */
  of(work: string, after = 0): Session {
    return { entries: this.entries.ofWork(work, after), queued: this.mailbox.queuedOf(work) };
  }
}
