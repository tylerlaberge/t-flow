import type { IssuePreview } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clock } from '../../services/time/clock';

/** How long to wait after a key before asking GitHub for the issue. */
const PAUSE_BEFORE_LOOKUP = 250;

/**
 * The issue work would be added from: what the human typed, and what GitHub says of it. The
 * issue is looked up once the typing pauses, and only the answer to the last thing typed counts.
 */
export class IssueLookupStore {
  /** The issue's link or number, as typed. */
  typed = '';
  preview: IssuePreview | null = null;
  /** Why the issue cannot be read, in the server's words. */
  problem: string | null = null;
  isLookingUp = false;

  private cancel: (() => void) | null = null;
  private asked = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'issue'>,
    private readonly clock: Pick<Clock, 'after'>,
    /** The id of the repository whose issue a number is, if that has to be said. */
    private readonly repository: () => string | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  write(text: string): void {
    this.typed = text;
    this.preview = null;
    this.problem = null;
    this.stop();
    this.asked += 1;
    this.isLookingUp = text.trim() !== '';
    if (this.isLookingUp) this.cancel = this.clock.after(PAUSE_BEFORE_LOOKUP, this.lookUp);
  }

  /** Looks again for what is typed: the same number is another issue in another repository. */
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
      const preview = await this.api.issue(this.typed.trim(), this.repository());
      if (asked === this.asked) this.found(preview, null);
    } catch (error) {
      const problem = error instanceof ApiRefusal ? error.message : 'GitHub could not be asked.';
      if (asked === this.asked) this.found(null, problem);
    }
  };

  private found(preview: IssuePreview | null, problem: string | null): void {
    this.preview = preview;
    this.problem = problem;
    this.isLookingUp = false;
  }
}
