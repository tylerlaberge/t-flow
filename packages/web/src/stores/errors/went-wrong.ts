import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';

/**
 * What went wrong with something that the human asked for, until they ask again: why, in the server's words,
 * and for an error that T-Flow did not foresee all that it knows of it.
 */
export class WentWrong {
  /** Why. `null`: nothing went wrong. */
  reason: string | null = null;
  /** Each thing wrong with what was sent, when there are several. */
  issues: string[] = [];
  /** What the error said, and where in T-Flow it came from. `null`: T-Flow said no, and that is all. */
  details: string | null = null;
  /** Whether the details are in view. */
  isUnfolded = false;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  take(error: unknown): void {
    this.clear();
    if (error instanceof ApiRefusal) {
      this.reason = error.message;
      this.issues = error.issues;
      this.details = error.details;
    } else {
      this.reason = 'The server could not be reached.';
    }
  }

  clear(): void {
    this.reason = null;
    this.issues = [];
    this.details = null;
    this.isUnfolded = false;
  }

  toggle(): void {
    this.isUnfolded = !this.isUnfolded;
  }
}
