import type { ServerEvent } from '@t-flow/contract';
import type { LinkStore } from '../link/link-store';
import type { Hold } from '../repositories/repositories-store';

/**
 * The link to the server as one piece of work has it. While the work is on hold nothing can be done
 * to it, whether or not a server is there to do it.
 */
export class WorkLink {
  constructor(
    private readonly link: Pick<LinkStore, 'canAct' | 'whenLinked' | 'hear'>,
    private readonly hold: () => Hold | null,
  ) {}

  get canAct(): boolean {
    return this.link.canAct && this.hold() === null;
  }

  whenLinked(run: () => void): () => void {
    return this.link.whenLinked(run);
  }

  hear(hearer: (event: ServerEvent) => void): () => void {
    return this.link.hear(hearer);
  }
}
