import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { PuppetRuntime } from '../../../src/agents/puppet/puppet-runtime.js';
import { Refusal } from '../../../src/errors/refusal.js';
import { type Permit, TrustedRuntime } from '../../../src/trust/trusted-runtime.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingListener } from '../../fakes/recording-listener.js';

// The last door before Claude, with puppets behind it in the place of Claude's agents.

const ASSIGNMENT = {
  work: 'work-1',
  title: 'Bump Node to 22',
  worktree: '/repo/.t-flow/worktrees/tf-bump-node-to-22',
  model: null,
  usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
  introduction: { text: 'You take over this work.', holdsOutsideText: false },
};

class Door implements Permit {
  isTrusted = false;
  /** What the last call to Claude was refused with, if it was. */
  refusal: unknown = null;
  readonly puppets = new PuppetRuntime(new NumberedIds());
  readonly runtime = new TrustedRuntime(this.puppets, this);

  constructor(world: TFlowWorld) {
    // A text that nobody writes would be waited for for ever.
    void world.closing.add(async () => this.end.abort());
  }

  private readonly end = new AbortController();

  toWrite(): void {
    if (!this.isTrusted) throw new Refusal('not_trusted', 'Not yet.');
  }

  async toWorkOn(): Promise<void> {
    this.toWrite();
  }

  async lets(call: Promise<unknown>): Promise<void> {
    await call.catch((error: unknown) => {
      this.refusal = error;
    });
  }

  /** The puppet that writes waits for its text, so nothing waits for it here. */
  async writes(text: string): Promise<void> {
    const written = this.lets(this.runtime.write({ text, model: null }, this.end.signal));
    await Promise.race([written, new Promise((resolve) => setImmediate(resolve))]);
  }
}

Given('a repository that the human does not trust', (world: TFlowWorld) => {
  world.its(Door).isTrusted = false;
});

Given('a repository that the human trusts', (world: TFlowWorld) => {
  world.its(Door).isTrusted = true;
});

When('an agent is to be started in it', (world: TFlowWorld) => {
  const door = world.its(Door);
  return door.lets(door.runtime.start(ASSIGNMENT, new RecordingListener()));
});

When('an agent from before is to be picked up in it', (world: TFlowWorld) => {
  const door = world.its(Door);
  return door.lets(door.runtime.resume(ASSIGNMENT, 'puppet:work-1', new RecordingListener()));
});

When('Claude is to write a flow, asked {string}', (world: TFlowWorld, text: string) =>
  world.its(Door).writes(text),
);

Then('that is refused, since the repository is not trusted', (world: TFlowWorld) => {
  const { refusal } = world.its(Door);
  expect(refusal).toBeInstanceOf(Refusal);
  expect(refusal).toMatchObject({ code: 'not_trusted' });
});

Then('there is no agent in it', (world: TFlowWorld) => {
  expect(world.its(Door).puppets.agentOf(ASSIGNMENT.work)).toBeUndefined();
});

Then('there is an agent in it', (world: TFlowWorld) => {
  expect(world.its(Door).refusal).toBeNull();
  expect(world.its(Door).puppets.agentOf(ASSIGNMENT.work)).toBeDefined();
});

Then('Claude was asked for nothing', (world: TFlowWorld) => {
  expect(world.its(Door).puppets.writer.asked).toEqual([]);
});

Then('Claude was asked {string}', (world: TFlowWorld, text: string) => {
  expect(world.its(Door).puppets.writer.asked).toEqual([text]);
});

Then('T-Flow says that agents could run', async (world: TFlowWorld) => {
  expect((await world.its(Door).runtime.check()).ok).toBe(true);
});

Then('T-Flow names the models that they could run with', async (world: TFlowWorld) => {
  const { models } = await world.its(Door).runtime.models(null);
  expect(models.length).toBeGreaterThan(0);
});
