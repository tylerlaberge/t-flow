import type { ErrorCode } from '@t-flow/contract';

/**
 * T-Flow says no. The code tells a caller why, in a word it can act on, and the message tells a
 * person. Thrown wherever a rule is broken, and turned into an answer in one place.
 */
export class Refusal extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    /** Each thing wrong with the input, when there are several. */
    readonly issues: string[] = [],
    /** `cause`: the error behind it, where T-Flow did not foresee that one. */
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'Refusal';
  }
}
