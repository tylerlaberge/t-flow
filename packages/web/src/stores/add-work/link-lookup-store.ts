import type { LinkPreview } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clock } from '../../services/time/clock';
import { type DrawnLink, drawnLink } from '../links/work-links';

/** How long to wait after a key before asking the server what the link is. */
const PAUSE_BEFORE_LOOKUP = 250;

/**
 * The link work would be started from: what the human typed, and what T-Flow makes of it. The server is
 * asked once the typing pauses, and only the answer to the last thing typed counts.
 */
export class LinkLookupStore {
  /** The link, as typed. */
  typed = '';
  /** Why no work can start from it, in the server's words. */
  problem: string | null = null;

  private preview: LinkPreview | null = null;
  private cancel: (() => void) | null = null;
  private asked = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'link'>,
    private readonly clock: Pick<Clock, 'after'>,
    /** The id of the repository the work is for, if that has to be said. */
    private readonly repository: () => string | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The link that work can start from. `null`: none was typed, or it is still being looked at. */
  get found(): DrawnLink | null {
    return this.preview && drawnLink(this.preview);
  }

  /** The branch that work from it would get. */
  get branch(): string | null {
    return this.preview?.branch ?? null;
  }

  write(text: string): void {
    this.typed = text;
    this.answered(null, null);
    this.stop();
    this.asked += 1;
    if (text.trim() !== '') this.cancel = this.clock.after(PAUSE_BEFORE_LOOKUP, this.lookUp);
  }

  /** Looks again at what is typed: another repository may have the branch already. */
  again(): void {
    this.write(this.typed);
  }

  /** Forgets what was typed and found, for a form that opens afresh. */
  clear(): void {
    this.write('');
  }

  stop(): void {
    this.cancel?.();
    this.cancel = null;
  }

  private lookUp = async (): Promise<void> => {
    const asked = this.asked;
    try {
      const preview = await this.api.link(this.typed.trim(), this.repository());
      if (asked === this.asked) this.answered(preview, null);
    } catch (error) {
      const problem =
        error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
      if (asked === this.asked) this.answered(null, problem);
    }
  };

  private answered(preview: LinkPreview | null, problem: string | null): void {
    this.preview = preview;
    this.problem = problem;
  }
}
