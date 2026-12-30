import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Refusal } from '../../../src/errors/refusal.js';
import { BoardByItself } from './board-by-itself.js';
import { HeldSeconds, SilentDisk, Stopwatch } from './silent-disk.js';

// A disk that does not answer, or git on it that takes too long, beside a board by itself. A slash between two
// words offers a choice in a step, unless there is a backslash before it.

const its = (world: TFlowWorld) => world.its(BoardByItself);
const disk = (world: TFlowWorld) => world.its(SilentDisk);

Given('the disk of {string} says nothing at all any more', (world: TFlowWorld, id: string) =>
  disk(world).saysNothing(id),
);

Given('the disk of {string} answers with an error from now on', (world: TFlowWorld, id: string) =>
  disk(world).answersWithAnError(id),
);

Given(
  'the disk of {string} answers nobody for the next {float} seconds',
  (world: TFlowWorld, id: string, seconds: number) => disk(world).answersIn(id, seconds),
);

Given(
  'git takes too long over a worktree of {string} {int} times out of {int}',
  (world: TFlowWorld, id: string, times: number, outOf: number) =>
    disk(world).gitTakesTooLong(id, (nth) => (nth - 1) % outOf < times),
);

Given(
  'git takes too long over a worktree of {string}, each time',
  (world: TFlowWorld, id: string) => disk(world).gitTakesTooLong(id, () => true),
);

Given(
  'git takes too long over a worktree of {string}, and the folder {string} is moved to {string} meanwhile',
  async (world: TFlowWorld, id: string, folder: string, to: string) => {
    expect((await its(world).onBoard(id)).record.root).toBe(await its(world).path(folder));
    await disk(world).goesMeanwhile(id, to);
  },
);

Then('git was asked {int} times in all', (world: TFlowWorld, times: number) => {
  expect(disk(world).asked).toBe(times);
});

// While it may only be slow

/** What came of the changes that somebody was to make in two repositories. */
class Changes {
  readonly came = new Map<string, 'allowed' | Refusal>();
}

When(
  'T-Flow looks again how each repository stands, and somebody is to change something in each',
  (world: TFlowWorld) =>
    world.its(Stopwatch).times(async () => {
      const { repositories } = await its(world).board();
      await repositories.lookAtAll();
      for (const repository of repositories.all) {
        const came = await repositories.mustBeReady(repository).then(
          () => 'allowed' as const,
          (error: unknown) => {
            if (error instanceof Refusal) return error;
            throw error;
          },
        );
        world.its(Changes).came.set(repository.id, came);
      }
    }),
);

Then(
  'that is refused in {string}, with the code {string}, and allowed in {string}',
  (world: TFlowWorld, one: string, code: string, other: string) => {
    const { came } = world.its(Changes);
    expect(came.get(one)).toMatchObject({ code });
    expect(came.get(other)).toBe('allowed');
    expect(came.size).toBe(2);
  },
);

Then('it all took less than {int} seconds', (world: TFlowWorld, seconds: number) => {
  expect(world.its(Stopwatch).seconds).toBeLessThan(seconds);
});

/** Whether an agent may be started, as the last door before Claude is told. */
class Asked {
  answers: { isSo: boolean; at: number }[] = [];
}

const permitted = async (world: TFlowWorld, title: string) => {
  await disk(world).permits(title);
  return true;
};

When(
  'it is asked whether an agent may work on {string}, and whether {string} is ready',
  async (world: TFlowWorld, title: string, id: string) => {
    const { repositories } = await its(world).board();
    const asked = [permitted(world, title), repositories.isReady(id)];
    const answers = asked.map(async (one) => ({ isSo: await one, at: performance.now() }));
    world.its(Asked).answers = await Promise.all(answers);
  },
);

Then('both are so, and neither was said before the disk answered', (world: TFlowWorld) => {
  const { answers } = world.its(Asked);
  expect(answers.map(({ isSo }) => isSo)).toEqual([true, true]);
  for (const { at } of answers) expect(at).toBeGreaterThanOrEqual(disk(world).answersAt);
});

When(
  'it is asked whether an agent may work on {string}',
  async (world: TFlowWorld, title: string) => {
    world.its(Asked).answers = [{ isSo: await permitted(world, title), at: performance.now() }];
  },
);

Then('it may', (world: TFlowWorld) => {
  expect(world.its(Asked).answers.map(({ isSo }) => isSo)).toEqual([true]);
});

Then(
  '{string} of the board is ready, though its disk may only be slow',
  async (world: TFlowWorld, id: string) => {
    const { standing, mayOnlyBeSlow } = await its(world).onBoard(id);
    expect({ standing, mayOnlyBeSlow }).toEqual({ standing: 'ready', mayOnlyBeSlow: true });
  },
);

// Once it is taken to be gone. No scenario waits for that: the clock is held, and passes as it says.

When(
  'T-Flow looks again, and once more after {int} hours in which nobody looked',
  async (world: TFlowWorld, hours: number) => {
    const clock = world.its(HeldSeconds);
    await its(world).lookAgain();
    clock.pass(hours * 3_600);
    await its(world).lookAgain();
  },
);

When(
  'T-Flow looks {int} times more, every {int} seconds',
  async (world: TFlowWorld, times: number, seconds: number) => {
    for (let look = 0; look < times; look += 1) {
      world.its(HeldSeconds).pass(seconds);
      await its(world).lookAgain();
    }
  },
);

/** The repository was moved: the disk that T-Flow asks is the one that it was on. */
class NextServer {
  id = '';
}

Given(
  'where {string} was, the disk says nothing at all to the next server',
  (world: TFlowWorld, id: string) => {
    world.its(NextServer).id = id;
  },
);

When('the next server starts in {string}', (world: TFlowWorld, folder: string) =>
  its(world).nextServerStartsIn(folder, disk(world).hasNoWordFor(world.its(NextServer).id)),
);

When(
  'the disk says that nothing is there any more, and T-Flow looks again how each repository stands',
  async (world: TFlowWorld) => {
    disk(world).answersNow();
    await its(world).lookAgain();
  },
);
