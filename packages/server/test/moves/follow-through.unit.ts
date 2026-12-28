import { describe, expect, test } from 'vitest';
import { FollowThrough } from '../../src/moves/follow-through.js';
import { type AgentOrder, FollowUps } from '../../src/work/follow-ups.js';

const instruction = { text: 'Go on.', holdsOutsideText: false };

/** What two moves leave to be done, in these repositories, with these of them ready. */
function followThrough(
  ready: readonly string[],
  carryOut: (order: AgentOrder) => Promise<void>,
  putOff: (order: AgentOrder) => Promise<void> = async () => {},
) {
  const place = { tools: { worktrees: { release: async () => {} } } };
  return new FollowThrough(
    { carryOut, putOff },
    { find: () => place as never, isReady: async (id) => ready.includes(id) },
    { discard: async () => {} },
    { error: () => {} },
  );
}

const telling = (...works: string[]) =>
  new Map(
    works.map((work): [string, FollowUps] => {
      const followUps = new FollowUps();
      followUps.add({ kind: 'instruct', work, instruction });
      followUps.add({ kind: 'dismiss', work });
      return [work, followUps];
    }),
  );

describe('what a move leaves to be done', () => {
  test('starts no agent where the repository is not there, and still ends one', async () => {
    const orders: string[] = [];
    const follow = followThrough(['ready'], async ({ kind, work }) => {
      orders.push(`${work}: ${kind}`);
    });

    await follow.carryOut(telling('ready', 'gone'));

    expect(orders.sort()).toEqual(['gone: dismiss', 'ready: dismiss', 'ready: instruct']);
  });

  test('has what an agent could not be told put off, and not dropped', async () => {
    const putOff: string[] = [];
    const follow = followThrough(
      ['ready'],
      async () => {},
      async ({ kind, work }) => void putOff.push(`${work}: ${kind}`),
    );

    await follow.carryOut(telling('ready', 'gone'));

    expect(putOff).toEqual(['gone: instruct']);
  });

  test('is done in each repository by itself: one that hangs keeps nobody else waiting', async () => {
    const orders: string[] = [];
    const follow = followThrough(['asked', 'hangs', 'other'], async ({ kind, work }) => {
      if (work === 'hangs') return new Promise(() => {});
      orders.push(`${work}: ${kind}`);
    });
    const began = performance.now();

    await follow.carryOut(telling('asked', 'hangs', 'other'));

    expect(orders).toHaveLength(4);
    expect(performance.now() - began).toBeLessThan(6_000);
  }, 10_000);
});
