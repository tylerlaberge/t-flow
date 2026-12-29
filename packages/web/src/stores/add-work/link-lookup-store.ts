import type { LinkPreview, LinkRepository } from '@t-flow/contract';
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
  /** The branch that work from it would get. `null`: that is not known, or not known yet. */
  branch: string | null = null;

  private preview: LinkPreview | null = null;
  private cancel: (() => void) | null = null;
  private asked = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'link'>,
    private readonly clock: Pick<Clock, 'after'>,
    /** The id of the repository the work is for, if that has to be said. */
    private readonly goesTo: () => string | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The link that work can start from. `null`: none was typed, or it is still being looked at. */
  get found(): DrawnLink | null {
    return this.preview && drawnLink(this.preview);
  }

  /** The repository it is an issue or a request of. `null`: it names none, or is still looked at. */
  get repository(): LinkRepository | null {
    return this.preview?.repository ?? null;
  }

  write(text: string): void {
    this.typed = text;
    this.preview = null;
    this.stop();
    this.forgetAnswer();
    if (text.trim() !== '') this.cancel = this.clock.after(PAUSE_BEFORE_LOOKUP, this.lookUp);
  }

  /**
   * Looks again at what was looked at: the work goes to another repository now, which may have the branch
   * already, or the board has one more. What the link is stays known meanwhile, whatever comes of it:
   * where the work goes depends on that.
   */
  again(): void {
    if (this.typed.trim() === '' || this.cancel !== null) return;
    this.forgetAnswer();
    void this.lookUp();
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
    this.cancel = null;
    const asked = this.asked;
    try {
      const preview = await this.api.link(this.typed.trim(), this.goesTo());
      if (asked === this.asked) this.answered(preview);
    } catch (error) {
      if (asked === this.asked) this.refused(error);
    }
  };

  private answered(preview: LinkPreview): void {
    this.preview = preview;
    this.branch = preview.branch;
  }

  private refused(error: unknown): void {
    this.problem = error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
  }

  /** Whatever was answered, and whatever is still to be, is not about this any more. */
  private forgetAnswer(): void {
    this.asked += 1;
    this.branch = null;
    this.problem = null;
  }
}
