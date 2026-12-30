import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { CannotStart } from '../../../src/errors/cannot-start.js';
import { ServerThatRuns } from './server-that-runs.js';

// A start that asks the T-Flow that runs to open a repository.

const OPENED_NONE = { repository: null, told: [] };

Given(
  'a T-Flow that runs, and answers after {int} milliseconds that it opened no repository',
  async (world: TFlowWorld, after: number) => {
    await world.its(ServerThatRuns).answers({ status: 200, body: OPENED_NONE, after });
  },
);

Given(
  'a T-Flow that runs, and refuses all with {string}',
  async (world: TFlowWorld, message: string) => {
    const body = { error: { message } };
    await world.its(ServerThatRuns).answers({ status: 409, body, after: 0 });
  },
);

Given('a T-Flow that ran, and has ended', async (world: TFlowWorld) => {
  const end = await world.its(ServerThatRuns).answers({ status: 200, body: OPENED_NONE, after: 0 });
  await end();
});

/** That is `fetch`. It is seen to give up here: the server is asked by it first. */
Given(
  'whatever Node usually asks with gives up after {int} milliseconds',
  async (world: TFlowWorld, patience: number) => {
    const ask = globalThis.fetch;
    vi.stubGlobal('fetch', (url: URL | string, how: RequestInit = {}) =>
      ask(url, { ...how, signal: AbortSignal.timeout(patience) }),
    );
    await world.closing.add(() => {
      vi.unstubAllGlobals();
    });
    await expect(fetch(world.its(ServerThatRuns).server.url)).rejects.toThrow(/timeout/);
  },
);

When('it is asked to open {string}', (world: TFlowWorld, directory: string) =>
  world.its(ServerThatRuns).open(directory),
);

When('it is asked to open no repository', (world: TFlowWorld) =>
  world.its(ServerThatRuns).open(null),
);

Then(
  'it has answered that it opened no repository, and has nothing to tell',
  (world: TFlowWorld) => {
    const { opened, failure } = world.its(ServerThatRuns);
    expect(failure).toBeNull();
    expect(opened).toEqual(OPENED_NONE);
  },
);

Then('it was sent just this: {string}', (world: TFlowWorld, request: string) => {
  expect(world.its(ServerThatRuns).heard).toEqual([request]);
});

Then('the start fails with {string}', (world: TFlowWorld, words: string) => {
  const { failure } = world.its(ServerThatRuns);
  expect(failure).toBeInstanceOf(CannotStart);
  expect(failure).toMatchObject({ message: words });
});

Then('the start fails, and says that T-Flow did not answer', (world: TFlowWorld) => {
  const { failure, server } = world.its(ServerThatRuns);
  expect(failure).toBeInstanceOf(CannotStart);
  expect(failure).toMatchObject({
    message: expect.stringContaining(`T-Flow at ${server.url} did not answer`),
  });
});

Then('it does not count as one that answers', async (world: TFlowWorld) => {
  expect(await world.its(ServerThatRuns).server.answers()).toBe(false);
});
