import type { ServerError, ServerErrors } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** A place in the code of T-Flow, as a stack has it: `at Git.change (file:///…/workspace/git.js:52:21)`. */
export const PLACE_IN_THE_CODE = /\n {4}at .+\/server\/dist\/.+\.js:\d+:\d+/;

/** The errors that T-Flow keeps, as the app gets them. */
export class KeptErrors {
  constructor(private readonly world: TFlowWorld) {}

  async all(): Promise<ServerErrors> {
    const { api } = await this.world.tFlow();
    return api.errors();
  }

  /** The one error there is. */
  async only(): Promise<ServerError> {
    const { errors } = await this.all();
    const [error, ...others] = errors;
    if (error === undefined || others.length > 0)
      throw new Error(`T-Flow keeps ${errors.length} errors, and not one.`);
    return error;
  }
}
