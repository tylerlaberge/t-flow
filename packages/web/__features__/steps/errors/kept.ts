import type { ServerError } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { expect } from 'vitest';

/** A place in the code of T-Flow, as a stack has it: `at Git.change (file:///…/workspace/git.js:52:21)`. */
export const PLACE_IN_THE_CODE = /\n {4}at .+\/server\/dist\/.+\.js:\d+:\d+/;

/** The one error that T-Flow keeps, as its API has it. */
export async function onlyErrorOf(world: TFlowWorld): Promise<ServerError> {
  const { api } = await world.tFlow();
  const { errors } = await api.errors();
  const [error, ...others] = errors;
  if (error === undefined || others.length > 0)
    throw new Error(`T-Flow keeps ${errors.length} errors, and not one.`);
  return error;
}

export async function clipboardHas(world: TFlowWorld, text: string): Promise<void> {
  const app = await world.app();
  await expect.poll(() => app.clipboard()).toBe(text);
}

/** Has the page told of these errors, in place of those that T-Flow keeps. */
export async function saysOfErrors(
  world: TFlowWorld,
  errors: ServerError[],
  dropped: number,
): Promise<void> {
  const { page } = await world.app();
  await page.route('**/api/errors', (route) => route.fulfill({ json: { errors, dropped } }));
}
