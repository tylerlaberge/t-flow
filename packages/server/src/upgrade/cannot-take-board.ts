import { CannotStart } from '../errors/cannot-start.js';

/** What the developer is told first, whatever kept an old board from moving. */
export const STILL_THERE = 'The board of this repository is still in .git/t-flow, as it was';

/** Why the board of an earlier version is not to be had. */
export class CannotTakeBoard extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CannotTakeBoard';
  }
}

/** What to tell the developer when their old board could not be moved, for this reason. */
export function toldOf(error: unknown): CannotStart {
  if (error instanceof CannotStart) return error;
  const why = error instanceof Error ? error.message : String(error);
  return new CannotStart(
    [
      `${STILL_THERE}: ${error instanceof CannotTakeBoard ? why : `it could not be moved: ${why}`}.`,
      '',
      'Nothing of it is lost. T-Flow moves it once that is put right, when you start it here again.',
    ].join('\n'),
  );
}
