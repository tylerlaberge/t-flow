import { describe, expect, test } from 'vitest';
import { PuppetRuntime } from '../../src/agents/puppet/puppet-runtime.js';
import { Refusal } from '../../src/errors/refusal.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { Trust } from '../../src/trust/trust.js';
import { TrustRepository } from '../../src/trust/trust.repository.js';
import { TrustedRuntime } from '../../src/trust/trusted-runtime.js';
import { NumberedIds } from '../fakes/numbered-ids.js';
import { RecordingListener } from '../fakes/recording-listener.js';
import { TickingClock } from '../fakes/ticking-clock.js';

const assignment = {
  work: 'work-1',
  title: 'Bump Node to 22',
  worktree: '/repo/.t-flow/worktrees/tf-bump-node-to-22',
  model: null,
  usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
};

/** A runtime of puppets in a repository that nobody has trusted yet. */
function untrusted() {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS);
  const trusts = new TrustRepository(database);
  const trust = new Trust(trusts, { gitFolder: '/repo/.git' }, new TickingClock());
  const puppets = new PuppetRuntime(new NumberedIds());
  return { trusts, trust, puppets, runtime: new TrustedRuntime(puppets, trust) };
}

describe('a runtime in a repository that is not trusted', () => {
  test('starts no agent and picks none up, whoever asks', async () => {
    const { runtime, puppets } = untrusted();
    const listener = new RecordingListener();

    await expect(runtime.start(assignment, listener)).rejects.toThrow(Refusal);
    await expect(runtime.resume(assignment, 'puppet', listener)).rejects.toThrow(Refusal);

    expect(puppets.agentOf('work-1')).toBeUndefined();
  });

  test('has nothing written: Claude is not asked', async () => {
    const { runtime, puppets } = untrusted();
    const { signal } = new AbortController();

    await expect(runtime.write({ text: 'Write a flow.', model: null }, signal)).rejects.toThrow(
      Refusal,
    );

    expect(puppets.writer.asked).toEqual([]);
  });

  test('says whether agents could run, and with which models', async () => {
    const { runtime } = untrusted();

    expect((await runtime.check()).ok).toBe(true);
    expect((await runtime.models()).models.length).toBeGreaterThan(0);
  });

  test('starts them once the repository is trusted', async () => {
    const { runtime, puppets, trust } = untrusted();
    trust.give();

    await runtime.start(assignment, new RecordingListener());

    expect(puppets.agentOf('work-1')).toBeDefined();
  });
});

describe('trust', () => {
  test('is of the repository at its place on the disk: a copy elsewhere asks again', () => {
    const { trust, trusts } = untrusted();
    trust.give();
    trust.give();

    const copy = new Trust(trusts, { gitFolder: '/copy/.git' }, new TickingClock());

    expect(trust.isGiven).toBe(true);
    expect(copy.isGiven).toBe(false);
  });
});
