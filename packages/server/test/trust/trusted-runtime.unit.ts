import { describe, expect, test } from 'vitest';
import { PuppetRuntime } from '../../src/agents/puppet/puppet-runtime.js';
import { Refusal } from '../../src/errors/refusal.js';
import { type Permit, TrustedRuntime } from '../../src/trust/trusted-runtime.js';
import { NumberedIds } from '../fakes/numbered-ids.js';
import { RecordingListener } from '../fakes/recording-listener.js';

const assignment = {
  work: 'work-1',
  title: 'Bump Node to 22',
  worktree: '/repo/.t-flow/worktrees/tf-bump-node-to-22',
  model: null,
  usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
  introduction: { text: 'You take over this work.', holdsOutsideText: false },
};

/** Lets nobody in, until it is told to. */
class SwitchedPermit implements Permit {
  isOn = false;

  toWrite(): void {
    if (!this.isOn) throw new Refusal('not_trusted', 'Not yet.');
  }

  async toWorkOn(): Promise<void> {
    this.toWrite();
  }
}

/** A runtime of puppets in a repository that nobody has trusted yet. */
function untrusted() {
  const permit = new SwitchedPermit();
  const puppets = new PuppetRuntime(new NumberedIds());
  return { permit, puppets, runtime: new TrustedRuntime(puppets, permit) };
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
    expect((await runtime.models(null)).models.length).toBeGreaterThan(0);
  });

  test('starts them once the repository is trusted', async () => {
    const { runtime, puppets, permit } = untrusted();
    permit.isOn = true;

    await runtime.start(assignment, new RecordingListener());

    expect(puppets.agentOf('work-1')).toBeDefined();
  });
});
